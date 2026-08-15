# Eleições — Tribuno e Conselho Nacional

> Documento de design + implementação (não é aspiracional — tudo aqui existe no código nesta data).
> Complementa `docs/CARTA_INSTITUCIONAL.md` (Art. III/IV/V, o racional institucional) e
> `docs/FEATURES_CARTA_INSTITUCIONAL.md` (que já previa este trabalho como "o maior item novo" —
> seção 2, "motor de eleição genérico").

## Por que isto existe

Até este retrofit, `Polis.tribunoUid` nunca era escrito por ninguém (`AdminPanel.tsx` tinha um
comentário literal esperando "o motor de eleição de Tribuno existir") e a cadeira de Conselheiro só
era concedida manualmente por um admin em `Members.tsx` — não havia candidatura nem votação para
nenhum dos dois cargos, então um membro elegível simplesmente não tinha como se candidatar a
Tribuno. Este trabalho implementa o **motor de eleição genérico** que a Carta já previa: um único
serviço parametrizável (`type: 'tribuno' | 'conselho'`), não duas implementações separadas.

Escopo desta fase (deliberadamente recortado — ver "Limitações"): só candidatura + eleição para uma
vaga **nova/vacante**. Destituição de um Tribuno já em exercício e a votação de exclusão de
Conselheiro quando o país encolhe (Art. IV) ficam para uma fase seguinte.

## 1. Modelo de dados — `eleicoes/{id}`

`src/types/eleicao.ts`. Uma coleção genérica para os dois cargos, não duas:

```
{
  type: 'tribuno' | 'conselho',
  countryCode, polisId?, polisName?,        // polisId só existe pra 'tribuno'
  status: 'candidatura_votacao' | 'segundo_turno' | 'resolvida' | 'empate_pendente_sorteio',
  round: 1 | 2,
  openedByUid, openedByName, openedAt, closesAt,
  eligibleVoterUids: string[],              // Conselheiros do país, congelado na abertura
  candidates: { [uid]: { uid, name, tier, nominatedByUid?, nominatedByName?, registeredAt } },
  votesRound1: { [voterUid]: candidateUid | 'abster-se' },
  votesRound2?: { [voterUid]: candidateUid | 'abster-se' },
  round2CandidateUids?: string[],
  tiedCandidateUids?: string[],
  resolution?: { winnerUid, winnerName, decidedBy },
  resolvedAt?, resolvedByUid?, drawnBy?, drawnAt?, drawSeed?,
}
```

`candidates`/`votesRound1`/`votesRound2` são mapas keyed por uid (não arrays) de propósito: é isso
que permite ao `firestore.rules` restringir cada ator a escrever só a **própria** chave via diff de
mapa (`request.resource.data.candidates.diff(resource.data.candidates).affectedKeys()`), sem
precisar de uma transação de servidor para arbitrar concorrência. `eligibleVoterUids` cumpre o
mesmo papel duplo que `disputes.notifiedCouncilorUids` já cumpria: é ao mesmo tempo o roster de
votantes e parte da ACL de leitura/voto.

## 2. Motor de apuração — `src/utils/eleicaoEngine.ts`

Função pura, sem import do Firestore, para que a mesma lógica sirva tanto a resolução antecipada
(dentro de `castVote`) quanto a resolução por prazo vencido (`resolveEleicaoIfDue`) sem duplicar
regra de negócio. Os dois cargos têm regras de apuração **diferentes**, lidas literalmente da Carta:

- **Tribuno, 1º turno (Art. V)** — precisa de **mais de 50% dos votos não-abstidos** pra vencer sem
  2º turno. Sem maioria, abre 2º turno só entre os 2 mais votados (ou todos os empatados no corte).
- **Conselho, 1º turno (Art. IV)** — vence quem tiver **mais votos**, sem exigência de maioria; só
  um empate exato no 1º lugar aciona 2º turno.
- **2º turno (Art. IV/V, texto idêntico nos dois artigos)** — vence quem tiver mais votos; empate
  persistente vira sorteio.

**Resolução antecipada — só quando é matematicamente segura.** Um voto ainda em andamento não pode
resolver a eleição com base em ">50% dos votos já lançados", porque esse denominador muda a cada
voto/abstenção seguinte (diferente de `disputes`, cujo `notified.length` é fixo desde a abertura).
`evaluateTribunoRound1` só resolve cedo quando um candidato cruza **metade do roster inteiro de
votantes elegíveis** (limiar inultrapassável, não importa como os votos restantes se distribuam) —
uma verificação mais conservadora que a regra literal da Carta, aplicada com o denominador final só
quando o turno realmente fecha. `evaluateConselhoRound1`/`evaluateRound2` nunca resolvem antes do
prazo, exceto quando todo o roster elegível já votou (nesse instante o resultado já está travado,
mesmo antes de `closesAt`).

Regra de bom senso não escrita na Carta: uma eleição com um único candidato resolve pra ele quando
o turno fecha, sem exigir maioria — não existe 2º turno com zero opositores.

## 3. Fluxo — `src/services/electionService.ts`

1. **`openTribunoElection`/`openConselhoElection`** — disparado manualmente por um Conselheiro/admin
   (não há cron neste repo, ver Limitações). Congela `eligibleVoterUids`
   (`findSittingConselheiros`, `conselhoService.ts`), cria o documento em `candidatura_votacao`/turno
   1, e notifica dois públicos: os membros elegíveis (candidatos em potencial, com o convite a se
   candidatar) e os próprios Conselheiros votantes. Tribuno é restrito à Polis; Conselho alcança
   qualquer membro elegível do país inteiro.
2. **`registerCandidacy`** — autocandidatura, ou indicação por um Conselheiro votante (só Tribuno,
   Art. V — Conselho não tem via de indicação na Carta). Escreve via caminho pontilhado
   (`candidates.${uid}`), nunca sobrescrevendo o mapa inteiro.
3. **`castVote`** — um voto por Conselheiro por turno, não pode ser trocado; um Conselheiro que é
   ele mesmo candidato se abstém por impedimento (Art. IV/V). Pode resolver a eleição na mesma
   transação em que o voto é lançado (ver seção 2).
4. **`resolveEleicaoIfDue`** — dispara a apuração quando `closesAt` já passou. Chamado reativamente
   (mesmo idioma de `useTerritorialMismatch`/`useProtectionCreditEligibility`): a página `/eleicoes`
   e o painel admin tentam essa chamada sempre que carregam uma eleição vencida. **Restrito a
   admin** — se um candidato comum disparasse essa escrita, a eleição ficaria travada sem ninguém
   com permissão de aplicar o vencedor (ver Limitações).
5. **`triggerPublicDraw`** — sorteio de empate persistente no 2º turno, admin-only.
6. **`applyEleicaoResolution`** (interna, best-effort pós-transação, mesmo padrão de
   `approveNationalMintRequest` → `spendFromNationalPot`) — aplica o vencedor reaproveitando funções
   já existentes: `assignTribuno` (nova, `polisService.ts`, só `updateDoc(polis.tribunoUid)`) ou
   `grantConselheiro` (já existente, `conselhoService.ts` — não duplicada). Depois notifica.

## 4. Onde isto vive na UI

| Peça | Arquivo |
|---|---|
| Página (rota `/eleicoes`) | `src/pages/Eleicoes.tsx` |
| Candidatura, indicação, voto, resultados | mesmo arquivo — sem subcomponentes de rota própria |
| Abrir eleição de Tribuno (Polis sem titular) | `AdminPanel.tsx`, painel "Polis (Art. I / Art. V)" |
| Abrir eleição de Conselheiro (cadeira vaga) | `AdminPanel.tsx`, tabela "Composição do Conselho Nacional" |
| Hooks de leitura ao vivo | `useEleicoesForCountry`, `useEleicao` (`src/hooks/useEleicoes.ts`) |
| Elegibilidade por patente | `isEligibleForTribuno`/`isEligibleForConselho` (`src/utils/tierValidation.ts`) |

O link `/eleicoes` na navbar (`src/components/navbars.tsx`) é **não-restrito** — qualquer membro
autenticado não-Mercador o vê, diferente de `/dominatium` (só aparece se `dominatium === true`),
porque candidatos elegíveis não são necessariamente Conselheiros/admins.

## 5. `firestore.rules`

- **`national_pots`/`national_mint_requests`** ganharam `isDominatiumFor(countryCode)` numa sessão
  anterior; `eleicoes` reaproveita esse mesmo helper indiretamente via `isAdmin()` (todo Conselheiro
  neste código é sempre admin, ver `conselhoService.grantConselheiro`).
- **`create`** — só admin, schema mínimo (`type`, `countryCode`, `status` inicial, `round == 1`,
  mapas vazios, `closesAt is timestamp`).
- **Candidatura (`update` nº 1)** — usa diff de mapa pra restringir cada ator à própria chave:
  autocandidatura exige pertencer à Polis/país certo + tier mínimo (listas de tiers repetidas na
  regra, já que `firestore.rules` não importa `tierValidation.ts` — mesmo padrão já usado por
  `marketplace_services`); indicação exige estar em `eligibleVoterUids` e só vale pra Tribuno.
- **Voto (`update` nº 2)** — **não** usa diff de mapa por chave (ver por quê na seção 2: a resolução
  antecipada precisa poder gravar `status`/`resolution` na mesma escrita que o voto, e as duas
  restrições juntas — "só a própria chave" e "esses campos extras também" — não cabem no mesmo
  diff). Em vez disso, confia no ator autorizado (Conselheiro votante, sempre admin) dentro de uma
  lista fechada de campos permitidos — mesmo modelo de confiança que `disputes` já usa hoje sem
  nenhuma restrição de campo.
- **Resolução por prazo (`update` nº 3)** — só admin, só depois de `request.time > closesAt`
  (tempo do servidor, não forjável pelo cliente). A apuração em si não é revalidada nas regras (não
  há Cloud Function pra recontar os votos brutos) — só QUEM e QUANDO.
- **Sorteio (`update` nº 4)** — só admin, só a partir de `empate_pendente_sorteio`.

## Limitações (leia antes de assumir que isto é o motor de votação completo da Carta)

1. **Sigilo de voto é só de interface, não real** — `docs/FEATURES_CARTA_INSTITUCIONAL.md` §3 já
   apontava isso: qualquer Conselheiro com permissão de leitura do documento (todo `eligibleVoterUids`
   tem) consegue ver o mapa de votos bruto via devtools/rede, mesmo a UI nunca exibindo quem votou
   em quê antes da resolução. Sigilo real exigiria apuração fora do alcance do cliente — este repo
   não tem backend pra isso.
2. **Sorteio público não é à prova de um admin malicioso** — `triggerPublicDraw` roda
   `Math.random()` no navegador de quem aciona; "auditável" aqui significa que o conjunto de
   empatados, o autor e o horário ficam gravados no documento, não que a aleatoriedade seja
   criptograficamente verificável por terceiros.
3. **Sem fechamento automático no prazo exato** — não há cron neste repo. `closesAt` só é apurado
   quando alguém (a página `/eleicoes` ou `AdminPanel`) abre a tela e o efeito de resolução lazy
   dispara — mesmo idioma já documentado em `useTerritorialMismatch.ts`/
   `docs/BACKEND_REQUEST_LOAN_AUTOCOLLECT.md`. Uma eleição pode ficar "vencida, mas ainda aberta"
   por horas se nenhum admin visitar essas telas nesse intervalo.
4. **Destituição e votação de exclusão não existem** — só cobre vaga nova/vacante (ver "Por que isto
   existe"). `EleicaoType` foi mantido só com `'tribuno' | 'conselho'` de propósito, pra uma fase
   futura poder estender sem mexer nas regras/lógica já existentes.
5. **`Members.tsx` ganhou um efeito colateral real, não só uma correção cosmética** — o filtro
   "Comandante ou superior" usava um label (`'Comandante'`) que não existe em `CLAN_TIERS`
   (`checkAccess` caía no fallback `nível 1` e nunca filtrava ninguém). Ao centralizar
   `CONSELHO_MIN_TIER = 'Comandante de Linha'` em `tierValidation.ts` pra reutilizar aqui, esse
   filtro em `Members.tsx` passou a valer de verdade pela primeira vez.
6. **Indicação de Tribuno não exige consentimento prévio do indicado** — a Carta descreve a
   indicação por Conselheiro como um ato unilateral; o indicado só é notificado depois de já constar
   como candidato, não convidado a aceitar antes.
