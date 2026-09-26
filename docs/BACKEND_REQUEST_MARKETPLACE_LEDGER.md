# Pedido ao Backend — Ledger no pagamento pessoa-a-pessoa do Marketplace

> **Status: implementado** na `TYTO.club-API`. O frontend manda
> `{ toUserId, amount, context: 'marketplace', listingId }` em `transferDracmas()` a partir de
> `src/pages/Marketplace.jsx`; a API confere o anúncio em `marketplaceListings` (destinatário, preço
> e, num pedido, se quem paga é o solicitante) e grava a entrada `TRANSFER` no Ledger na mesma
> transação da transferência. O motivo gravado usa o `resourceName` lido do anúncio, e não um nome
> enviado pelo cliente. A resposta traz também o `ledgerTransactionId`. O texto abaixo é o pedido
> original.

> Documento de pedido, não de implementação. O front-end (`src/pages/Marketplace.jsx`,
> `src/components/marketplace/CheckoutModal.tsx`) já está pronto para o dia em que isto existir —
> nada aqui bloqueia o funcionamento atual do Marketplace, que continua processando pagamentos
> normalmente sem esta mudança.

## O que já funciona hoje (sem o Backend)

- Um pagamento comum do Marketplace (pedido pago, oferta comprada) chama `POST /api/economy/transfer`
  (`transferDracmas()` em `src/services/economyService.ts`), que já move os Dracmas de verdade e
  devolve `{ transactionId, amount, senderBalance, receiverBalance }` — o checkout usa isso pra
  montar um recibo (`CheckoutModal.tsx`) e notificar o vendedor.
- Quando o pagamento é feito com o **Pote Nacional** (Conselheiro propõe, Representante do
  Dominatium aprova), a entrada correspondente **já é gravada na coleção `ledger`** pelo próprio
  cliente, porque quem grava é sempre um admin — ver `docs/DOMINATIUM.md` e
  `src/services/nationalMintRequestService.ts` (`approveNationalMintRequest`).

## O que falta

Um pagamento pessoa-a-pessoa comum (comprador não é admin) **não pode** gravar na coleção `ledger`
do lado do cliente — `firestore.rules` exige `isAdmin()` pra qualquer `create` em `ledger/{transactionId}`,
e isso é proposital (é o que garante que nenhuma Pólis ou Conselho consegue emitir/mover moeda "no
Ledger" por conta própria). Por isso, hoje, **transações normais do Marketplace ficam fora do Ledger
Central** — só aparecem no histórico do backend (`getTransactions()`), não no extrato auditável nem
no Dashboard de Visibilidade da CMT.

## Pedido concreto

Quando `POST /api/economy/transfer` liquidar uma transferência **originada de um pagamento do
Marketplace** (o front-end já pode mandar um campo indicando isso no corpo da requisição, ex.
`{ toUserId, amount, context: 'marketplace', listingId }` — hoje o corpo só tem `{ toUserId, amount }`,
esse campo extra pode ser adicionado sem quebrar nada), o Backend deveria também escrever um
documento na coleção `ledger` do Firestore, usando o Admin SDK (que ignora `firestore.rules`), com
este formato — mesmo schema de `src/types/ledger.ts`:

```ts
{
  transactionId: string;   // mesmo ID sequencial LDG-000000001 já usado pelo Ledger — ver "Sequência" abaixo
  sequence: number;
  timestamp: Timestamp;    // hora do servidor, não do cliente
  origin: string;          // uid de quem pagou
  destination: string;     // uid de quem recebeu
  amount: number;          // sempre positivo
  type: 'TRANSFER';
  reason: string;          // ex.: `Marketplace: ${listingName}`
  authorizedBy: string;    // o próprio uid do comprador, já que a autorização aqui é o próprio ato de pagar
  sourceRef: { type: 'marketplace', id: listingId };
}
```

### Sequência

O contador (`ledger_meta/counter.value`) e a oferta total (`ledger_meta/supply.totalIssued`) também
precisam ser atualizados pelo Backend na mesma escrita — ver `writeLedgerEntry()` em
`src/services/ledgerService.ts` pra copiar exatamente a lógica (o `transactionId` é sequencial a
partir desse contador; como `origin` não é `SYSTEM:MINT` nem `destination` é `SYSTEM:BURN`, este tipo
de entrada **não** deve mexer em `totalIssued` — é só transferência entre contas já existentes).

## Por que isso importa

Sem isso, `reconstructBalance()` e o Dashboard de Visibilidade da CMT (`docs/CMT_DASHBOARD.md`)
continuam divergindo do saldo real de todo mundo, porque a maior parte do volume do Marketplace
segue invisível ao Ledger — a mesma limitação já documentada em `docs/DRACMAS.md` e
`docs/LEDGER_CMT.md`. Isso não bloqueia nenhuma funcionalidade hoje, só a auditoria completa.
