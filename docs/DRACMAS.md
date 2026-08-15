# Dracmas — como funciona hoje

> Documento de estado atual (levantado a partir do código-fonte, não um design proposto). Reflete
> o comportamento em vigor neste repositório na data em que foi escrito. Se o backend externo
> mudar (ele não vive neste repositório — ver `CLAUDE.md`), parte disto pode ficar desatualizado
> sem que o frontend mude.

## Onde o saldo mora

`users/{uid}.dracmas: number` é o único campo de saldo — não existe carteira separada, sub-conta
ou saldo "reservado" visível. É lido em tempo real via `onSnapshot` (`App.tsx`, `Navbars`,
`EconomyPanel` recebe como prop) em toda a aplicação.

**Ponto central:** existem **dois caminhos completamente separados** que alteram esse campo hoje —
um passa pelo backend externo (auditado, aparece no histórico), outro escreve direto no Firestore
pelo cliente (não auditado, não aparece em lugar nenhum). Isso não é um design deliberado; é o
resultado de features novas terem sido construídas sem acesso ao backend (ver `CLAUDE.md` e
`docs/FEATURES_CARTA_INSTITUCIONAL.md`).

## 1. Caminho oficial — backend externo (`src/services/economyService.ts`)

Todas as chamadas abaixo são `fetch` autenticado (`Authorization: Bearer <ID token>`) para
`${VITE_API_URL}/api/economy/*`. O código-fonte desse backend **não existe neste repositório** —
o que segue é o contrato observado no lado do cliente, não uma leitura da implementação real.

| Função | Endpoint | Quem chama | O que faz |
|---|---|---|---|
| `transferDracmas(toUserId, amount)` | `POST /transfer` | `DonateModal.tsx` (doação livre entre membros); `Marketplace.jsx` (`handlePayForRequest`, `handlePurchaseOffer`) | Move Dracmas de quem chama para `toUserId` |
| `purchaseItem(itemId, price)` | `POST /purchase` | não usado por nenhuma tela ativa no momento (função exportada, sem chamador encontrado) | Debita `price` da conta de quem chama |
| `applyMonthlyFee()` | `POST /monthly-fee` | `App.tsx`, uma vez por login | Cobra a taxa mensal recorrente |
| `getTransactions()` | `GET /transactions` | `useTransactions.ts` → `EconomyPanel.tsx` ("Histórico Recente") | Lista o extrato — `type` pode ser `transfer`, `purchase`, `maintenance_fee`, `mission_reward` ou `mission_pool` |
| `createMissionWithRewardPool(...)` (`missionService.ts`) | `POST /api/missions` | `AdminPanel.tsx` (aba Missões), `CreateMissionModal.tsx` (líder de projeto) | Reserva `rewardDracmas` **da carteira de quem cria a missão** — a resposta traz `remainingBalance` já descontado |
| `acceptMission(missionId)` / `completeContract(contractId)` (`missionService.ts`) | `POST /api/missions/...` | `MissionBoard.tsx`, `ActiveContracts.tsx` | Ao concluir, credita `rewardDracmas` (e `rewardXp`) de volta para quem executou |

Pontos que valem atenção:

- **A recompensa de uma missão sai da carteira de quem cria, não é "impressa do nada"** — criar
  uma missão com recompensa é uma reserva imediata, não uma promessa futura.
- `applyMonthlyFee()` já retorna um campo `reason` (`before_charge_day` | `already_charged` |
  `first_month` | `zero_balance`), mas **o cliente nunca lê esse campo** — `App.tsx` só loga um
  `console.error` se a chamada inteira falhar. Um saldo zerado no dia da cobrança não gera nenhum
  aviso visível hoje além do que a suspensão automática (seção 4) acaba causando como efeito
  colateral.
- `MONTHLY_FEE = 100` e `CHARGE_DAY = 8` (`src/constants/economy.ts`).

## 2. Marketplace (`src/pages/Marketplace.jsx`)

O Marketplace não tem moeda própria — ele só decide **quando** chamar `transferDracmas` e guarda o
*estado* do pedido/oferta em `marketplaceListings`/`marketplacePurchases` (status, quem comprou,
próxima cobrança). O dinheiro em si sempre atravessa o mesmo backend da seção 1. Assinaturas
mensais (`billingCadence: 'monthly'`) recobram via nova chamada de `transferDracmas` a cada ciclo,
não por um job automático — depende de alguém (o comprador) revisitar a tela e pagar de novo.

## 3. Caminho direto — transação no Firestore pelo cliente

Duas features construídas a partir da Carta Institucional alteram `dracmas` **sem passar pelo
backend**, direto do navegador via `runTransaction` do Firestore. Desde a criação do Ledger da CMT
(ver `docs/LEDGER_CMT.md`), as duas também gravam uma entrada imutável em `ledger/{transactionId}`
— **dentro da mesma transação** que move o saldo, então nunca ficam fora de sincronia entre si:

| Fluxo | Onde | Mecanismo | Entrada no Ledger |
|---|---|---|---|
| Penalidade de disputa de missão | `src/services/disputeService.ts` → `castDisputeVote` | Se o Conselho confirma que a conclusão foi indevida, `increment(-rewardDracmas)` é aplicado direto em `users/{acusado}.dracmas` (junto com `-1000 XP` de penalidade + o XP da própria missão) | `BURN`, `origin` = acusado, `destination` = `SYSTEM:BURN`, `authorizedBy` = o Conselheiro cujo voto resolveu a disputa |
| Bônus do Dux Vecturium | `src/services/duxMentoriaService.ts` → `markMentoriaAwaitingPayout` + `approveMentoriaPayout` | Ao detectar que uma missão mentorada foi concluída, o mentorado só marca a mentoria como `concluida_pendente_pagamento` — o crédito de fato (`increment(+40% de rewardDracmas)` em `users/{duxUid}.dracmas`) só acontece quando um admin/Conselheiro aprova pela aba "CMT" do `AdminPanel.tsx`, porque as regras reais do Firestore só deixam admin tocar em `dracmas`, mesmo o próprio dono não pode | `REWARD`, `origin` = `SYSTEM:MINT`, `destination` = o Dux, `authorizedBy` = o admin que aprovou |

Essas duas escritas são reais e imediatas (o saldo muda de fato) e **agora aparecem no Ledger da
CMT** (aba "CMT" do `AdminPanel.tsx` → Extrato Recente), mas **continuam sem gerar nenhum registro
no `getTransactions()` do backend** — do ponto de vista do extrato que o membro vê em
`EconomyPanel.tsx` ("Histórico Recente"), esse dinheiro ainda aparece ou desaparece sem explicação.
O Ledger é auditável só por admins hoje (não há uma tela de extrato pessoal pro membro comum).

## 4. Suspensão automática por saldo negativo (`src/App.tsx`)

Reativo, não uma verificação agendada: toda vez que o `onSnapshot` do próprio usuário loga um
`dracmas < 0` e `suspended` ainda não é `true`, o cliente escreve `suspended: true` no próprio
documento, na hora. Isso dispara igualmente por **qualquer** uma das cinco fontes de mutação acima
(taxa mensal, doação, compra, penalidade de disputa, ou — indiretamente — nunca pelo bônus do Dux,
que só soma). Reversão é manual, só por admin, na aba "Suspensos" do `AdminPanel.tsx`. Ver
`docs/CARTA_INSTITUCIONAL.md` para o racional institucional dessa regra.

## 5. Leitura passiva: conquistas por saldo

`src/constants/achievementsList.ts` define 4 conquistas que apenas **leem** o saldo atual — não
concedem nem descontam Dracmas:

| Conquista | Limiar |
|---|---|
| Primeiros Passos | ≥ 100 |
| Os Primeiros 1.000 Dracmas | ≥ 1.000 |
| Magnata dos Dracmas | ≥ 10.000 |
| Império de Dracmas | ≥ 50.000 |

## 6. A coleção `transactions` do Firestore existe, mas está vazia de escritas do frontend

`firestore.rules` define uma coleção `transactions` com `create`/`read`/`update` liberados para
qualquer usuário autenticado. **Nenhum código deste repositório escreve nela** — nem o fluxo
antigo (que usa o extrato do backend via `getTransactions()`), nem os fluxos novos da seção 3.
Ou é escrita exclusivamente pelo backend externo via Admin SDK (que ignora regras do Firestore),
ou é uma coleção vestigial. Não dá para confirmar qual das duas a partir deste repositório.

## 7. Ledger da CMT (Casa da Moeda da TYTO)

Não confundir com a coleção `transactions` da seção 6 (vestigial, sem escritas conhecidas) — o
Ledger é uma coleção nova e separada, `ledger/{transactionId}`. Desde a Carta Institucional, existe
um livro-razão imutável que registra
MINT/BURN/TRANSFER/REWARD/TAX/REFUND com schema obrigatório (origem, destino, valor, tipo,
justificativa, responsável) e um teto monetário de 7.000.000.000 DRC. Cobre hoje: penalidades de
disputa (seção 3), bônus de Dux aprovados (seção 3) e emissões pro Pote Nacional. **Não** cobre — e
não tem como cobrir a partir deste repositório — os fluxos da seção 1 (backend externo). Ver
`docs/LEDGER_CMT.md` para o desenho completo (schema, invariantes, Pote Nacional, reconstrução de
saldo).

## Resumo — o que aparece em cada rastro auditável

| Origem da mudança de saldo | Passa pelo backend? | Aparece em "Histórico Recente" (EconomyPanel)? | Aparece no Ledger da CMT? |
|---|---|---|---|
| Taxa mensal | Sim | Sim | Não |
| Doação entre membros | Sim | Sim | Não |
| Pagar pedido / comprar oferta no Marketplace | Sim | Sim | Não |
| Reserva ao criar missão com recompensa | Sim | Sim (`mission_pool`) | Não |
| Recompensa ao concluir missão | Sim | Sim (`mission_reward`) | Não |
| Penalidade de disputa de missão | Não | Não | **Sim** (`BURN`) |
| Bônus do Dux Vecturium (aprovado pela CMT) | Não | Não | **Sim** (`REWARD`) |
| Emissão pro Pote Nacional | Não | Não | **Sim** (`MINT`) |

## Inconsistência conhecida (parcialmente corrigida pelo Ledger)

Nenhuma das oito linhas acima aparece nos dois lugares ao mesmo tempo — o Ledger da CMT e o extrato
do backend (`getTransactions()`) são auditorias paralelas e não se cruzam. Isso ainda quebra a
expectativa de "todo Ð que entra ou sai aparece num único extrato": um membro seguiria vendo o
número mudar por disputa/Dux sem nenhuma linha em `EconomyPanel.tsx`, e um admin auditando o Ledger
não veria nada dos fluxos do backend. A ferramenta de "Reconstrução de Saldo" na aba CMT do
`AdminPanel.tsx` deixa essa divergência explícita em vez de escondê-la — mostra o saldo reconstruído
só do Ledger ao lado do saldo real, com a diferença sendo exatamente o quanto se moveu fora dele.
