# Features necessárias para implementar a Carta Institucional

> Companion de `CARTA_INSTITUCIONAL.md`. Isto é um levantamento de escopo, não um plano de
> implementação artigo-a-artigo — cada fase abaixo merece seu próprio planejamento antes de
> começar a codificar, no mesmo formato usado para as features de Mercador/Suspensão/Disputa já
> implementadas nesta base de código.

## 1. Modelo de dados novo

| Coleção/campo | Para quê |
|---|---|
| `users/{uid}.polisId` | Hoje só existe `countryCode`; falta granularidade de cidade. |
| `polis/{polisId}` | `{ name, countryCode, tribunoUid, createdAt }` |
| `admins/{uid}` (extensão) | Já existe com `countryCode` (do sistema de disputas); precisa de `termStartedAt` (desempate por tempo de mandato, Art. IV) e `status`. |
| `eleicoes/{id}` | Documento genérico de eleição — candidatos, votos, quórum, status (`candidatura` → `votacao` → `segundo_turno` → `resolvida`), tipo (`conselho_assento`, `conselho_exclusao`, `tribuno`). |
| `dominatium_votos/{id}` | Moções do Dominatium com peso por país e resultado. |
| `dux_mentorias/{id}` | `{ duxUid, mentoradoUid, missionId, status }` — pendente de confirmação → confirmada → concluída/contestada. |
| `guarda_pretoriana/{uid}` | Registro central de quem integra a Guarda e por qual país foi indicado. |
| `guarda_intervencoes/{id}` | Log de toda intervenção: quem solicitou, base da decisão, ação tomada. |
| Contador de membros por país | Necessário para a fórmula de assentos (Art. III) **e** o peso do Dominatium (Art. II). Sem Cloud Functions neste repo, a via viável é `getCountFromServer()` (agregação nativa do SDK do Firestore) calculada sob demanda, não um contador mantido em tempo real. |

## 2. Motor de eleição genérico — o maior item novo

Candidatura, cédula secreta, quórum, maioria simples/qualificada, segundo turno, empate (sorteio
ou critério de tempo de mandato), impedimento (recusal) — isso é usado por **três** eleições
diferentes (assento/exclusão de Conselheiro, Tribuno, e indiretamente a escolha do representante
no Dominatium). Deve ser **um** serviço parametrizável (`electionService.ts`, seguindo o mesmo
padrão de `runTransaction` já usado em `disputeService.ts`), não três implementações separadas.

## 3. Risco técnico real: sigilo do voto

O padrão que já usamos para votação (`votes: { uid: escolha }` dentro do próprio documento,
apurado via transação no cliente) **não é secreto de verdade** — qualquer pessoa com permissão de
leitura do documento vê quem votou em quê. Sigilo real exigiria apurar os votos num backend que o
cliente não consegue ler diretamente (Cloud Function ou o backend externo, que está fora do
alcance deste repositório). Alternativas client-only são aproximações, não sigilo genuíno.
**Decisão a tomar antes de implementar o Art. IV/V**: sigilo "de interface" (não exibido, mas
auditável nos dados brutos) versus sigilo real (exige infraestrutura de backend que hoje não
temos).

## 4. Peso ponderado do Dominatium

Lógica pura (`√membros`, teto de 49%, redistribuição proporcional) depende inteiramente do
contador de membros por país (item 1) estar atualizado antes de qualquer moção abrir — se o
contador estiver desatualizado, o peso calculado fica errado silenciosamente.

## 5. UI por instituição

- **Conselho Nacional**: estender a aba "Conselho" que já existe no `AdminPanel.tsx` para abrir
  eleição de assento, votar, ver composição atual, indicar/remover Tribuno.
- **Polis**: página nova (`/polis/:id`) com Tribuno, membros, missões locais.
- **Tribuno**: fluxo de candidatura + votação (1º/2º turno) pelos Conselheiros.
- **Dux Vecturium**: buscar membro → ver missões em que está inscrito → registrar mentoria →
  aguardar confirmação do mentorado.
- **Guarda Pretoriana**: solicitar atuação (autoridade competente), registrar intervenção, log
  auditável pelo Dominatium.
- **Dominatium**: lista de representantes, pesos calculados, abrir/votar moções, resultado.

## 6. Integração com o que já existe nesta base de código

- O sistema de disputa de missão (Conselheiro = qualquer admin com `countryCode`, construído antes
  desta Carta) é o embrião do Conselho Nacional — precisa migrar de "qualquer admin" para
  "Conselheiros eleitos de fato" sob o Art. III/IV.
- O split de recompensa do Dux (Art. VI) não pode ser injetado no fluxo de conclusão de missão
  normal, porque esse fluxo roda no backend externo (fora deste repositório). A via viável é o
  mesmo padrão usado na penalidade de disputa: reagir à recompensa já creditada em `users/{uid}`
  (via `onSnapshot`, como já fizemos para a suspensão por saldo negativo) e aplicar o bônus de
  40%/40% numa transação separada.
- `createNotificationsForUsers` (já existe) cobre abertura de eleição, resultado, pedido de
  confirmação de mentoria e notificação de intervenção da Guarda — sem mudanças necessárias.
- Elegibilidade por patente (Comandante+, Centurião+) precisa de uma função utilitária única,
  compartilhada com `tierValidation.ts`, para não duplicar a escada de tiers em cada verificação.

## 7. Regras do Firestore

Nenhuma das coleções novas tem regra real de elegibilidade/quórum/impedimento ainda. Precisa de
helpers tipo `isEligibleForConselho(uid)` (lê `users/{uid}.xp`/tier) e `isSittingConselheiro(uid,
countryCode)` para as novas coleções não dependerem só de checagem client-side.

## Ordem de implementação sugerida

1. Contador de membros por país + fórmula de assentos (base de tudo o resto).
2. Motor de eleição genérico + Conselho Nacional substituindo o esquema admin-hoc atual.
3. Tribuno + Polis.
4. Dominatium (peso + moções).
5. Dux Vecturium.
6. Guarda Pretoriana.

Cada fase acima é do tamanho (ou maior) do que o pacote Mercador+Suspensão+Disputa já implementado
nesta sessão — recomenda-se planejar (e aprovar) uma fase de cada vez, não tudo de uma vez.
