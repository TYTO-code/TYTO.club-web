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

Duas features construídas nesta sessão (a partir da Carta Institucional) alteram `dracmas`
**sem passar pelo backend**, direto do navegador via `runTransaction` do Firestore:

| Fluxo | Onde | Mecanismo |
|---|---|---|
| Penalidade de disputa de missão | `src/services/disputeService.ts` → `castDisputeVote` | Se o Conselho confirma que a conclusão foi indevida, `increment(-rewardDracmas)` é aplicado direto em `users/{acusado}.dracmas` (junto com `-1000 XP` de penalidade + o XP da própria missão) |
| Bônus do Dux Vecturium | `src/services/duxMentoriaService.ts` → `payoutMentoriaIfCompleted` | Ao detectar que uma missão mentorada foi concluída, `increment(+40% de rewardDracmas)` é aplicado direto em `users/{duxUid}.dracmas` |

Essas duas escritas são reais e imediatas (o saldo muda de fato), mas **não geram nenhum registro
no `getTransactions()` do backend** — do ponto de vista do extrato que o membro vê em
`EconomyPanel.tsx`, esse dinheiro simplesmente aparece ou desaparece sem explicação.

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

## Resumo — o que aparece no histórico do membro e o que não aparece

| Origem da mudança de saldo | Passa pelo backend? | Aparece em "Histórico Recente" (EconomyPanel)? |
|---|---|---|
| Taxa mensal | Sim | Sim |
| Doação entre membros | Sim | Sim |
| Pagar pedido / comprar oferta no Marketplace | Sim | Sim |
| Reserva ao criar missão com recompensa | Sim | Sim (`mission_pool`) |
| Recompensa ao concluir missão | Sim | Sim (`mission_reward`) |
| Penalidade de disputa de missão | Não | **Não** |
| Bônus do Dux Vecturium | Não | **Não** |

## Inconsistência conhecida (não corrigida neste documento)

Os dois fluxos da seção 3 são as únicas mutações de saldo desta plataforma que não deixam nenhum
rastro auditável visível ao usuário. Isso não impede o funcionamento (o saldo muda corretamente),
mas quebra a expectativa de que "todo Ð que entra ou sai aparece no extrato" — um membro penalizado
numa disputa, ou um Dux recebendo bônus, veria o número mudar sem nenhuma linha correspondente no
histórico. Registrado aqui como fato observado, não como algo já resolvido.
