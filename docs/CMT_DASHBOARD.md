# Dashboard de Visibilidade da CMT

> Documento de design + implementação (não é aspiracional — tudo aqui existe no código nesta data,
> exceto a seção "Pendência de Backend", marcada como tal). Complementa `docs/LEDGER_CMT.md`
> (Ledger, Pote Nacional, teto de 7B) e `docs/DOMINATIUM.md` (Mint Nacional, disputas econômicas).

## Por que isto existe

A CMT tinha um painel de **ação** (`CMTPanel.tsx`: mintar, propor missão, aprovar pagamento) mas
nenhum painel de **visibilidade** — nenhum lugar que mostrasse, num relance, se a política
monetária está saudável. Este dashboard cobre isso: uma nova aba "Visibilidade" no `AdminPanel.tsx`
(aba "Terminal de Comando"), só leitura, ao lado da aba operacional "CMT".

## 1. Oferta Monetária — `SupplyHeadroomPanel.tsx`

- **Headroom** — `calculateHeadroom(totalIssued, cap)` em `src/utils/economicIndex.ts`: `cap - totalIssued`, nunca negativo.
- **Composição em 4 baldes** (`calculateMonetaryComposition`):
  - **Circulante** — soma de `users.dracmas` de todo membro não-suspenso/não-Mercador (`useMonetaryComposition.ts`, `onSnapshot` na coleção `users`, mesmo padrão de `useCountryMemberCounts.ts`). **Inclui saldo emitido pelo backend externo**, fora do Ledger.
  - **Reserva** — soma de `national_pots.balance` (tesouro institucional por país).
  - **Bloqueado** — soma de `national_pots.reserved` (aprovações de Mint Nacional pendentes).
  - **Queimado** — soma de entradas `ledger` com `destination === SYSTEM:BURN` (`getBurnLedgerEntries` em `ledgerService.ts`), com detalhamento por entrada auditável.
- **Drill-down**: cada balde abre um `BreakdownModal.tsx` genérico; "Queimado" permite abrir cada entrada individual no `LedgerEntryDetailModal.tsx` já existente.
- **Divergência esperada do total vs. o teto de 7B**: Circulante inclui Dracmas que nunca passaram pelo Ledger (missões/mensalidade/Marketplace do backend externo — ver `docs/DRACMAS.md`), então a soma dos 4 baldes normalmente **não bate** com `ledger_meta/supply.totalIssued`. Isto é esperado, não um bug — mostrado explicitamente na UI.

## 2. Saúde Econômica — `EconomicHealthPanel.tsx`

Todas as fórmulas em `src/utils/economicIndex.ts`, marcadas como **v1 — proposta defensável, não
fórmula ratificada pela Carta** (mesmo espírito de `MAX_MISSION_REWARD_XP` em `constants/economy.ts`):

- **Velocidade da Moeda** — `calculateVelocity(volume, circulante)` = volume do Ledger nos últimos 30 dias (`useLedgerWindow.ts`, `getLedgerEntriesSince`) dividido pela oferta circulante atual. **Escopo Ledger-only** — não inclui volume de missões/Marketplace/mensalidade do backend externo (o único endpoint que cobriria isso, `getTransactions()`, é escopado ao próprio usuário logado, não um feed global — confirmado ao investigar `economyService.ts`).
- **TYTO Economic Index (TEI)** — `calculateTEI(...)`, média ponderada de 4 sub-scores 0-100 (mesmo método de normalização do IPT em `src/utils/ipt.ts`):
  ```
  TEI = 0.30 * headroomScore        // 1 - totalIssued/cap
      + 0.25 * distribuicaoScore    // 100 - concentração dos top 1% holders
      + 0.25 * equilibrioScore      // 100 - desvio médio |potShare - memberShare| entre países
      + 0.20 * velocidadeScore      // proximidade de uma faixa-alvo de velocidade (padrão: 1.0)
  ```
- **Inflação Interna** — `calculateInflationTrend(history)`: variação % do custo médio de missão (`avgMissionRewardDracmas`) entre o snapshot mais antigo e o mais recente disponíveis. **Depende do histórico do Backend** (ver seção 6) — sem pelo menos 2 pontos, devolve `null` e a UI mostra "—", nunca um número inventado.
- **Concentração Monetária** — `calculateConcentration(holders)`: % do total circulante nos top 1%/5%/10% maiores saldos (`users.dracmas`, mesma lista já lida pra "Circulante"). Clicável → `BreakdownModal` com os 10 maiores detentores.

## 3. Monitoramento Territorial — `TerritorialLiquidityPanel.tsx`

- `calculateTerritorialBalance(pots, memberCounts)` — % do total dos Potes vs. % dos membros ativos por país, com sinalização de desproporção acima de 15 pontos percentuais. **Extraído do cálculo que já existia inline em `CMTPanel.tsx`** — agora as duas telas chamam a mesma função, sem lógica duplicada.
- Dois gráficos `recharts`: barra horizontal do saldo absoluto por país ("Mapa de Liquidez") e barras pareadas de % orçamento vs. % população ("Equilíbrio").

## 4. Centro de Alertas Críticos — `CriticalAlertsCenter.tsx`

Todos os alertas são objetos `MonetaryAlert` (`src/utils/monetaryAlerts.ts`), renderizados com o
componente `AlertCard` compartilhado (`src/components/shared/AlertCard.tsx`, **extraído de
`InstitutionalAlerts.tsx`**, que agora também o usa pros seus próprios alertas de escassez e
redimensionamento territorial):

- **Escassez** — reusa o mesmo limiar (`supplyRatio >= 0.9`) já usado em `InstitutionalAlerts.tsx`/`scarcityAlertService.ts`, computado direto no container (`CMTVisibilityDashboard.tsx`).
- **Emissão Excessiva** — `detectExcessiveEmission`: projeta, a partir do ritmo de `national_mint_requests` aprovados nos últimos 30 dias, em quantos dias o headroom se esgotaria; alerta se for menos de 60 dias (placeholder documentado, ajustável).
- **Déficit de Liquidez** — `detectLiquidityDeficit`: circulante médio por membro ativo abaixo de 50 Ð (placeholder documentado); risco de travar o Marketplace.
- **Movimentação suspeita: fora de escopo** — decisão explícita do usuário ao aprovar o plano. Nenhum motor de detecção de fraude foi construído.

## 5. Integração com Projetos — `ProjectInvestmentPanel.tsx`

"Axios" (nome usado no pedido original) **é o IPT já existente** (`src/utils/ipt.ts`, Índice de
Progresso do Projeto) — confirmado com o usuário antes de implementar, pra não duplicar um sistema
que já existe sob outro nome. Este painel:

- Ranqueia os 8 projetos com maior IPT (que já pondera ROI em 15% do score) lado a lado com ARR, puxando `useProjectStats()`/`getProjects()` já existentes.
- Mostra, sem ligar as duas coisas causalmente, o total aprovado em Mint Nacional (`getApprovedNationalMintRequests`) ao lado do ARR agregado dos projetos — **correlação, não um novo fluxo de dinheiro**.
- **Não existe hoje** (e não foi construído aqui) nenhum mecanismo real de "Pote Nacional investe X Dracmas neste projeto específico, com ROI rastreado sobre esse aporte" — o Pote financia missões, não projetos diretamente. Se a comunidade quiser isso de verdade, é uma feature institucional nova (nova coleção, novo serviço, novas regras), do tamanho do que foi feito pro Dominatium — não cabe no escopo de "dashboard".

## 6. Pendência de Backend — histórico econômico

TEI em tendência, Inflação Interna e Velocidade histórica exigem uma série temporal que o Firestore
client-side não tem hoje (sem Cloud Functions neste projeto pra agendar snapshots). Por decisão do
usuário, **não foi construída nenhuma gambiarra client-side** pra isso — a pendência fica formalizada
aqui, no mesmo formato que este repositório já usa pro endpoint pendente `spendFromNationalPot`
(ver `docs/LEDGER_CMT.md` seção 3):

- **Endpoint solicitado:** `GET /api/economy/monetary-snapshots?days=90`
- **Formato de cada item da série diária:**
  ```ts
  {
    date: string;                       // "YYYY-MM-DD"
    totalIssued: number;
    totalBurned: number;
    circulating: number;
    reserveTotal: number;
    lockedTotal: number;
    avgMissionRewardDracmas: number;
    concentrationTop1PctShare: number;
  }
  ```
- **Cadência sugerida:** um job agendado (cron/Cloud Scheduler) gravando um snapshot por dia, no mesmo lugar onde já vivem `/api/economy/*` e `/api/national-pots/*`.
- **Contrato já implementado do lado do front-end:** `getMonetarySnapshots()` em `src/services/economyService.ts` + `useEconomicHistory.ts`. Enquanto o endpoint não existir, a chamada falha e `hasBackendSupport` vira `false` — a `EconomicHealthPanel` mostra os 4 KPIs do instante atual normalmente e substitui o gráfico de tendência por um aviso explícito, nunca por dado inventado.

## Onde cada peça vive

| Peça | Arquivo |
|---|---|
| Fórmulas puras (headroom, composição, concentração, velocidade, TEI, inflação, equilíbrio territorial) | `src/utils/economicIndex.ts` |
| Detectores de alerta | `src/utils/monetaryAlerts.ts` |
| Composição da oferta (dados) | `src/hooks/useMonetaryComposition.ts` |
| Janela de volume do Ledger | `src/hooks/useLedgerWindow.ts`, `getLedgerEntriesSince`/`getBurnLedgerEntries` em `ledgerService.ts` |
| Histórico do Backend (pendente) | `src/hooks/useEconomicHistory.ts`, `getMonetarySnapshots` em `economyService.ts` |
| Mint Nacional aprovado (dados) | `src/hooks/useApprovedNationalMintRequests.ts`, `getApprovedNationalMintRequests` em `nationalMintRequestService.ts` |
| Painéis da UI | `src/components/cmt-dashboard/*.tsx` |
| Cartão de alerta compartilhado | `src/components/shared/AlertCard.tsx` |
| Integração na aba "Visibilidade" | `src/components/AdminPanel.tsx` |

## Limitações (leia antes de assumir que os números "fecham")

1. **Composição não bate 1:1 com o teto de 7B** — Circulante inclui saldo emitido fora da CMT (ver seção 1). Mesma ressalva de escopo já usada em `docs/DRACMAS.md`/`docs/LEDGER_CMT.md`.
2. **Sem tendência até o Backend implementar o endpoint da seção 6** — TEI/Inflação Interna/Velocidade históricos ficam em branco, só o instante atual funciona.
3. **Velocidade cobre só o volume que passa pelo Ledger** — missões, mensalidade e Marketplace ficam fora (mesmo escopo do resto do Ledger).
4. **TEI é uma proposta v1**, não uma fórmula da Carta Institucional — pesos e faixa-alvo de velocidade são ajustáveis em `economicIndex.ts` sem mexer no resto.
5. **Sem detecção de movimentação suspeita** — fora de escopo por decisão do usuário.
6. **"Axios vs. DRC" é o IPT/ROI já existente**, não um novo mecanismo de investimento rastreado do Pote Nacional em projetos — ver seção 5.
