# Ledger da CMT (Casa da Moeda da TYTO)

> Documento de design + implementação (não é aspiracional — tudo aqui existe no código nesta data).
> Complementa `docs/DRACMAS.md` (que documenta TODOS os caminhos que movem Dracmas hoje, inclusive
> os que ficam fora do Ledger) e `docs/CARTA_INSTITUCIONAL.md` (o racional institucional do Pote
> Nacional e do Dominatium).

## Por que isto existe

A Carta Institucional pediu um serviço de Ledger que "registre, valide e proteja a imutabilidade de
todas as transações de Dracmas", com um saldo "sempre reconstruível a partir do seu histórico".
**Isso só é possível para o que passa por código que vive neste repositório.** Missões, mensalidade
e Marketplace são processados por um backend externo (fora deste repositório — ver `CLAUDE.md`) via
Firebase Admin SDK, que ignora regras do Firestore e não tem como ser instrumentado a partir daqui.

Por isso o Ledger é **honesto sobre seu próprio escopo**, não um "livro-razão total": ele é
autoritativo e completo para tudo que ele cobre, e explícito sobre o que não cobre. Ver a seção
"Limitações" no final.

## 1. Parâmetros fundamentais e regras de ouro

Implementados em `src/services/ledgerService.ts`:

- **Teto monetário** — `MONETARY_CAP = 7.000.000.000 DRC`. O pedido original fala em três baldes
  (Circulação + Reserva + Bloqueado); isso foi simplificado para um único contador agregado
  (`ledger_meta/supply.totalIssued` = tudo que já foi MINTado menos tudo que já foi BURNado), porque
  hoje não existe uma forma real de separar saldo "bloqueado" de "circulante" por conta. O teto é
  verificado **dentro da mesma transação Firestore** que grava a entrada — uma emissão que
  ultrapassaria o teto é rejeitada antes de qualquer escrita acontecer, não sinalizada depois.
- **Imutabilidade** — `firestore.rules` nega `update`/`delete` em `ledger/{transactionId}`
  incondicionalmente. Correção de erro é sempre uma nova entrada (`REFUND`, com `refundOf`
  apontando pro `transactionId` original), nunca uma edição do passado.
- **Exclusividade de emissão** — a oferta total só se move quando `origin` é o sentinela
  `SYSTEM:MINT` (emissão) ou `destination` é `SYSTEM:BURN` (destruição) — nunca pelo campo `type`
  isoladamente. Só um admin (Conselheiro) pode gravar qualquer entrada no Ledger
  (`allow create: if isAdmin()`), então nenhuma Polis ou Conselho consegue emitir moeda sozinho.
- **Justificativa obrigatória** — `reason` e `authorizedBy` são exigidos tanto pela regra do
  Firestore quanto por `writeLedgerEntry()` no cliente (que lança erro antes mesmo de tentar
  escrever se qualquer um dos dois estiver vazio).

## 2. Schema de cada registro (`ledger/{transactionId}`)

| Campo | Tipo | Descrição |
|---|---|---|
| `transactionId` | string | `LDG-000000001`, `LDG-000000002`, ... — sequencial, gerado a partir de `ledger_meta/counter` dentro da própria transação |
| `sequence` | number | O número puro por trás do `transactionId`, pra ordenação/paginação |
| `timestamp` | Firestore Timestamp | `serverTimestamp()` — nunca a hora do cliente |
| `origin` | string | uid de quem perde o valor, `SYSTEM:MINT`, ou `POT:{countryCode}` |
| `destination` | string | uid de quem ganha o valor, `SYSTEM:BURN`, ou `POT:{countryCode}` |
| `amount` | number | sempre positivo — a direção vem de `origin`/`destination`, não do sinal |
| `type` | `'MINT' \| 'BURN' \| 'TRANSFER' \| 'REWARD' \| 'TAX' \| 'REFUND'` | classificação semântica |
| `reason` | string | justificativa econômica, obrigatória e não-vazia |
| `authorizedBy` | string | uid de quem autorizou (o Conselheiro/admin que agiu) |
| `refundOf?` | string | presente só em entradas `REFUND`, aponta pro `transactionId` estornado |

`src/types/ledger.ts` define os tipos + os sentinelas `SYSTEM_MINT`/`SYSTEM_BURN`/`potAccountId()`.

## 3. Protocolo de governança territorial (Potes Nacionais)

`src/services/nationalPotService.ts` + coleção `national_pots/{countryCode}`:

- **`mintToNationalPot(countryCode, amount, reason, authorizedBy)`** — cria Dracmas novos direto no
  tesouro de um país (`origin: SYSTEM:MINT`, `destination: POT:{countryCode}`, `type: 'MINT'`).
  Hoje qualquer admin/Conselheiro pode aprovar — é um **stand-in deliberado** pra "aprovação do
  Representante do País no Dominatium" (Art. II da Carta), porque o motor de voto do Dominatium
  ainda não existe. Quando existir, este é o ponto de integração natural: trocar o gate de
  `isAdmin()` por uma verificação de que o Dominatium aprovou aquela emissão específica.
- **Proporcionalidade** — monitorada, não bloqueada. A aba "CMT" do `AdminPanel.tsx` mostra, por
  país, o % do total dos Potes vs. o % dos membros ativos da comunidade (via
  `useCountryMemberCounts`), e sinaliza com um aviso quando a diferença passa de 15 pontos
  percentuais. Não impede a emissão — só torna a discrepância visível pra quem audita.
- **Gasto do Pote** (`spendFromNationalPot`) — cria uma missão de escopo nacional financiada pelo
  Pote em vez da carteira pessoal de quem cria. Este é o único pedaço do sistema que **depende de um
  endpoint do backend externo que ainda não existe** (`POST /api/national-pots/:countryCode/missions`)
  — por decisão explícita do usuário, o front-end foi construído por inteiro assumindo que esse
  contrato já está pronto do lado do servidor (mesmo padrão já usado pra outras features
  backend-dependentes neste repositório, ex.: Vagas). Até o backend existir, o formulário "Nova
  Missão Nacional" na aba CMT retorna erro de rede/HTTP ao ser enviado.

## 4. Auditoria e integridade

- **Consistência total** — as duas mutações client-side que existiam soltas antes do Ledger
  (penalidade de disputa e bônus de Dux) agora gravam sua entrada `BURN`/`REWARD` **na mesma
  transação Firestore** que move `users.dracmas`, então as duas nunca podem divergir uma da outra
  (ou as duas commitam, ou nenhuma). Ver `docs/DRACMAS.md` seção 3 pros detalhes de cada fluxo.
- **Reconstrução de saldo** — `reconstructBalance(uid)` em `ledgerService.ts` soma toda entrada onde
  `destination == uid` (crédito) e subtrai toda onde `origin == uid` (débito). Exposto na aba "CMT"
  como ferramenta de reconciliação: mostra o saldo reconstruído ao lado do saldo real
  (`users.dracmas`), com a diferença sendo — por definição — tudo que se moveu fora do Ledger (hoje,
  qualquer coisa vinda do backend externo).
- **Alertas de risco** — o teto monetário é reforçado **na escrita**, não por um alerta a posteriori:
  uma operação que ultrapassaria 7 bilhões é rejeitada antes de committar (`writeLedgerEntry` lança
  erro, a transação inteira aborta). A aba "CMT" também mostra uma barra de progresso da oferta
  total vs. o teto, com aviso visual a partir de 70% e cor de alerta a partir de 90%. Corrida
  (double-spend) entre duas emissões concorrentes é prevenida pela mesma transação atômica do
  Firestore que já lê e escreve `ledger_meta/supply` — uma das duas sempre vai re-tentar contra o
  valor atualizado.

## Onde cada peça vive

| Peça | Arquivo |
|---|---|
| Núcleo do Ledger (ler meta, escrever entrada, reconstruir saldo) | `src/services/ledgerService.ts` |
| Tipos | `src/types/ledger.ts` |
| Retrofit da penalidade de disputa | `src/services/disputeService.ts` (`castDisputeVote`) |
| Redesenho do bônus de Dux (fila + aprovação) | `src/services/duxMentoriaService.ts` (`markMentoriaAwaitingPayout`, `approveMentoriaPayout`) |
| Pote Nacional (mint direto + gasto via backend) | `src/services/nationalPotService.ts` |
| Hooks de leitura ao vivo | `src/hooks/useNationalPots.ts`, `useLedgerEntries.ts`, `usePendingMentoriaPayouts.ts` |
| Painel administrativo (aba "CMT") | `src/components/CMTPanel.tsx`, integrado em `AdminPanel.tsx` |
| Regras do Firestore | `firestore.rules` — `match /ledger`, `/ledger_meta`, `/national_pots` |

## Limitações (leia antes de assumir que o Ledger é "tudo")

1. **Não cobre missões, mensalidade, Marketplace ou doações** — todos passam pelo backend externo
   via Admin SDK, que não escreve no Ledger nem pode ser instrumentado a partir deste repositório.
   `reconstructBalance()` sempre vai divergir do saldo real por causa disso — isso é esperado, não
   um bug.
2. **`spendFromNationalPot` chama um endpoint que ainda não existe** — front-end pronto, backend
   pendente (ver seção 3).
3. **O Dominatium ainda não existe como motor de votação** — `mintToNationalPot` usa `isAdmin()`
   como aprovação, um stand-in até o voto real do Representante do País existir.
4. **Sem tela de extrato pessoal** — o Ledger é auditável só pela aba "CMT" do `AdminPanel.tsx`
   (admin-only). Um membro comum não vê "suas" entradas do Ledger em lugar nenhum hoje.
