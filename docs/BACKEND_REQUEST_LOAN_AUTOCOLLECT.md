# Pedido ao Backend — Cobrança Automática de Empréstimos na Data Acordada

> Documento de pedido, não de implementação. O front-end (`src/services/nationalLoanService.ts`,
> `src/components/CMTPanel.tsx`) já funciona sem isto — um Conselheiro/Representante confirma o
> repagamento manualmente hoje. Nada aqui bloqueia o Simulador de Crédito Nacional
> (`docs/CREDITO_NACIONAL.md`); é uma melhoria de automação.

## O que já funciona hoje (sem o Backend)

- Conceder um empréstimo (`approveLoan`) e confirmar um repagamento (`repayLoan`) já são transações
  completas do lado do cliente — Ledger (`GRANT`/`TRANSFER`), saldo do membro e saldo do Pote
  Nacional todos atualizados atomicamente, sob autoridade de um admin (Conselheiro/Representante).
- O membro pode sinalizar "já tenho o valor" (`repaymentRequestedAt`) a qualquer momento antes ou no
  vencimento — isso só notifica quem pode liquidar, não move dinheiro sozinho.
- A fila "Repagamentos a Confirmar" (`CMTPanel.tsx`) já mostra todo empréstimo `active`, então um
  Conselheiro/Representante pode confirmar mesmo sem o membro ter clicado em nada.

## O que falta

Este projeto **não tem Cloud Functions nem nenhum job agendado** — por isso, nada dispara sozinho
na Data Acordada (`national_loans/{id}.dueDate`). Hoje, um empréstimo vencido só fica "vencido" na
tela de quem abrir a fila (cálculo no cliente, `dueDate < now`), nunca é cobrado automaticamente, e
não existe nenhuma política de inadimplência aplicada.

## Pedido concreto

Um job agendado (cron/Cloud Scheduler), rodando com Admin SDK (que ignora `firestore.rules`), que
diariamente:

1. Busca `national_loans` com `status == 'active'` e `dueDate <= hoje`.
2. Pra cada um, verifica `users/{borrowerUid}.dracmas >= totalDue`:
   - **Se sim**: executa exatamente a mesma lógica de `repayLoan()` em
     `src/services/nationalLoanService.ts` (debita o tomador, credita `national_pots.balance` com o
     total, grava `TRANSFER` no Ledger com `sourceRef: { type: 'loan', id }`, marca `status: 'repaid'`).
   - **Se não**: marca o empréstimo com algum estado de inadimplência (o schema atual
     (`src/types/nationalLoan.ts`) não tem esse status ainda — sugerido `'defaulted'`, mas a
     **política** em si — o que acontece com um membro inadimplente — é uma decisão institucional
     do Conselho/Dominatium, não algo que o front-end decide sozinho) e notifica os Conselheiros do
     país.

## Por que isso importa

Sem isso, "Data Acordada" é só uma etiqueta informativa — a cobrança de verdade depende sempre de
alguém abrir a fila e clicar. Isso é aceitável pro volume esperado hoje (poucos empréstimos, times
pequenos), mas não escala pra uma comunidade grande com muitos créditos de proteção simultâneos.
