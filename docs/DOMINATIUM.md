# Dominatium — Central do Representante

> Documento de design + implementação (não é aspiracional — tudo aqui existe no código nesta data).
> Complementa `docs/CARTA_INSTITUCIONAL.md` (o racional institucional, Art. II) e
> `docs/LEDGER_CMT.md` (o Ledger e o Pote Nacional que o Dominatium fiscaliza).

## Por que isto existe

A Carta Institucional (Art. II) descreve o Dominatium como o órgão que resolve conflitos entre
países, fiscaliza emissões nacionais e representa cada país por um peso de voto não-linear. Até
este retrofit, a única aprovação de gasto do Pote Nacional era `isAdmin()` — **qualquer**
admin/Conselheiro podia mintar direto pro Pote e criar missões nacionais gastando o Pote, sem
nenhum fluxo de aprovação. Este trabalho não implementa o motor de votação completo da Carta (não
há eleição de Representante nem tally automático de maioria de 2/3 para emendas), mas fecha o
primeiro elo que faltava: **uma missão nacional agora precisa ser proposta e aprovada**, não
apenas criada e gasta.

## 1. Papéis e como se chega a "Representante"

- `users/{uid}.conselheiro` — assento no Conselho Nacional do país (Art. III). Concedido junto com
  `admin` no mesmo ato (`conselhoService.grantConselheiro`).
- `users/{uid}.dominatium` — assento de **Representante do país no Dominatium** (Art. II). Sempre
  um Conselheiro em exercício; um único Representante por país
  (`conselhoService.grantDominatium` revoga o anterior do mesmo país antes de conceder). Revogado
  automaticamente se o Conselheiro perder o assento (`revokeConselheiro` zera as duas flags).
- Concessão/revogação das duas flags é feita pelo `AdminPanel` (aba "Conselho") e só é possível por
  quem já é admin — reforçado em `firestore.rules` (ver seção 4).

## 2. Fluxo de Mint Nacional (proposta → aprovação/veto)

Antes: `CMTPanel` mintava direto pro Pote e criava a missão na hora. Agora, "Nova Missão Nacional"
**propõe**; o gasto de fato só acontece se o Representante aprovar.

`src/services/nationalMintRequestService.ts`:

1. **`proposeNationalMintRequest(input)`** — qualquer Conselheiro do painel CMT propõe. Numa única
   transação: valida `rewardDracmas` inteiro > 0 e `justification` não-vazia, confere saldo
   **disponível** do Pote (`balance - reserved >= rewardDracmas`), soma o valor em
   `national_pots/{cc}.reserved` (trava a verba pra não ser prometida duas vezes em propostas
   concorrentes) e cria `national_mint_requests/{id}` com `status: 'pending_approval'`. Notifica
   todos os Representantes (`dominatium == true`) daquele país.
2. **`approveNationalMintRequest(requestId, representativeUid)`** — o "Mint Nacional" de fato.
   Dentro de uma transação: grava uma entrada `TRANSFER` no Ledger
   (`POT:{cc} → MISSION:{requestId}`, `authorizedBy: representativeUid`) e debita
   `balance`/`reserved` do Pote no mesmo valor. **Não é um `MINT`** — o Dracma já existia desde que
   entrou no Pote; o que muda de mãos é a custódia institucional. Fora da transação (best-effort):
   chama `spendFromNationalPot` no backend externo pra criar a missão real; se isso falhar, a
   aprovação já registrada no Ledger permanece válida — a emissão foi autorizada, a criação técnica
   da missão pode ser reprocessada depois. Notifica o proponente e (informativamente) os demais
   Representantes globais.
3. **`vetoNationalMintRequest(requestId, representativeUid, vetoReason)`** — exige justificativa;
   libera a reserva de volta ao Pote (`reserved -= rewardDracmas`, `balance` intocado) e marca
   `status: 'vetoed'`. Notifica o proponente.

Todas as decisões exigem `representativeUid` — mas note a limitação na seção 5: a regra do
Firestore hoje confia em `isAdmin()`, não valida que quem decide é o Representante *daquele país
específico*.

## 3. Peso de voto, disputas econômicas e alertas institucionais

`src/utils/councilFormulas.ts` implementa as fórmulas do Art. II:

- `calculateDominatiumWeights` — peso bruto = √(membros ativos), trava anti-concentração em 49% do
  total (excedente redistribuído proporcionalmente aos demais países).
- `calculateDominatiumQuorum` — metade + um dos representantes convocados, por cabeça.
- `calculateDominatiumWeightThreshold` — maioria simples (`ordinaria`) ou 2/3 (`constitucional`)
  sobre o **peso**, não por cabeça.

**Direito de contestação** (`src/services/economicDisputeService.ts`): um Representante pode abrir
uma disputa (`openEconomicDispute`) contra uma emissão de **outro** país que julgue arriscar
inflação/falta de lastro. O país-alvo e quem abriu não votam. Cada voto
(`castEconomicDisputeVote`) recalcula o peso acumulado; ao atingir quórum + maioria de peso, a
disputa resolve como `resolved_uphold` (problema confirmado) ou `resolved_dismiss` (mantida — e é
o resultado padrão em caso de empate após todos votarem, "status quo prevalece"). Tudo dentro de
uma `runTransaction`, então votos concorrentes nunca perdem uma escrita.

`InstitutionalAlerts` também mostra, sem exigir decisão do Representante:

- **Escassez do Ledger** (`scarcityAlertService.checkAndNotifyScarcity`) — notifica todos os
  Representantes na primeira vez que a oferta cruza 90/95/99% do teto monetário (idempotente via
  `ledger_meta/scarcityAlerts`, disparado ao vivo por quem abrir a Central, não por um job).
- **Redimensionamento territorial** (`useTerritorialMismatch`, Art. IV) — compara
  `assentos(país) = ⌈membros/10⌉` contra o número real de Conselheiros assentados; sinaliza
  descompasso pra cima (nova eleição) ou pra baixo (votação de exclusão).

## 4. Onde isto vive na UI

| Peça | Arquivo |
|---|---|
| Página (rota `/dominatium`) | `src/pages/DominatiumCentral.tsx` |
| Peso de voto + saldo do Pote do próprio país | `src/components/dominatium/MandateHeader.tsx` |
| Fila de aprovação/veto do próprio país | `src/components/dominatium/MintApprovalQueue.tsx` |
| Feed de transparência global + abrir disputa | `src/components/dominatium/GlobalMintFeed.tsx` |
| Alertas (disputas a votar, escassez, território) | `src/components/dominatium/InstitutionalAlerts.tsx` |
| Modais de auditoria/disputa | `src/components/modals/LedgerEntryDetailModal.tsx`, `EconomicDisputeModal.tsx` |
| Propor missão nacional (lado do Conselheiro) | `src/components/CMTPanel.tsx`, aba "CMT" do `AdminPanel.tsx` |
| Hooks de leitura ao vivo | `useCountryDominatiumWeights`, `useNationalPots`, `useLedgerEntries`, `usePendingMintRequests`, `useGlobalMintFeed`, `useEconomicDisputes`, `useTerritorialMismatch`, `useDominatiumRepresentatives` |

A rota `/dominatium` (`src/App.tsx`) exige apenas autenticação + conta não-Mercador
(`RequireMemberAccount`), igual às demais páginas internas — não há um gate de rota específico
para "só quem é Representante". O link na navbar (`src/components/navbars.tsx`) só aparece quando
`userData.dominatium === true`; qualquer membro que acesse a URL diretamente vê a página (peso de
voto vazio, Pote do próprio país, feed global), mas não consegue aprovar/vetar/votar porque não
está em nenhum `notifiedRepresentativeUids` nem tem `representativeUid` populado com um assento
real — a decisão final de autorização, de qualquer forma, é sempre reforçada em `firestore.rules`.

## 5. `firestore.rules`

- **`users/{userId}`** — `dominatium` foi adicionado a `restrictedFieldTransitionOk`, junto com
  `admin`/`conselheiro`/`duxVecturium`: ninguém pode virar esse campo em si mesmo ou em outra
  pessoa pelo cliente, exceto um admin já existente (efeito colateral: como conceder Representante
  exige ser admin, e o próprio ato de virar `dominatium: true` não concede `admin` sozinho — quem
  recebe o assento já precisa ser Conselheiro/admin de antemão, reforçando o texto do Art. II).
- **`national_mint_requests/{requestId}`** — leitura aberta a qualquer autenticado (mesma lógica de
  transparência do Ledger/Pote); criação exige admin + `proposedByUid == auth.uid` + valores
  mínimos válidos (`rewardDracmas > 0`, `justification` não-vazia) + `status == 'pending_approval'`;
  decisão (`update`) exige admin, sem validação de que o decisor é o Representante daquele país
  específico especificamente — ver limitação abaixo.
- **`economic_disputes/{disputeId}`** — leitura restrita a quem tem parte no processo (admin, quem
  abriu, ou quem foi convocado a votar — mesmo padrão de `disputes`); criação exige admin +
  `raisedByUid == auth.uid` + `status == 'pending'`; voto (`update`) exige admin **e** que o
  chamador esteja em `notifiedRepresentativeUids` daquele documento.
- **`national_pots/{countryCode}`** e **`ledger`/`ledger_meta`** — inalterados (já exigiam
  `isAdmin()`); a proposta de mint escreve em `national_pots/{cc}.reserved` na mesma transação que
  cria a solicitação, e passa porque quem propõe já é admin.

## Limitações (leia antes de assumir que o Dominatium é um motor de votação completo)

1. **Não há eleição de Representante** — a cadeira é concedida manualmente por um admin existente
   (`AdminPanel`), não escolhida pelo próprio Conselho Nacional como o Art. II descreve.
2. **`isAdmin()` como stand-in em toda decisão individual** — aprovar/vetar um Mint Nacional exige
   só ser admin, não especificamente o Representante daquele país. Isto é uma extensão deliberada
   do mesmo stand-in já documentado em `docs/LEDGER_CMT.md` seção 3 para `mintToNationalPot`.
3. **Emendas constitucionais (maioria de 2/3) não têm um fluxo próprio** — `castEconomicDisputeVote`
   já sabe calcular o threshold de `'constitucional'`, mas nenhuma tela hoje cria uma disputa desse
   `kind`; todo fluxo atual de disputa econômica nasce como `'ordinaria'`.
4. **Sem paginação/streaming pesado no feed global** — `useGlobalMintFeed` lê as últimas 100
   entradas do Ledger e filtra client-side por `POT:` — não é "todo mint desde sempre", é "os mints
   recentes que couberam no lote" (mesma ressalva já no código-fonte do hook).
5. **`spendFromNationalPot` continua dependendo de um endpoint do backend externo que ainda não
   existe** (ver `docs/LEDGER_CMT.md`) — a aprovação em si já commita no Ledger; só a criação
   técnica da missão pode falhar silenciosamente (logada no console, não bloqueia a aprovação).
