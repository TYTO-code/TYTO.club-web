---
description: Remoção de conta aprovada pelo Conselho — Dracmas vão ao Pote Régio pelo Ledger e a API apaga a conta
paths:
  - "src/services/memberRemovalService.ts"
  - "src/services/memberRemovalApi.ts"
  - "src/utils/memberRemoval*.ts"
  - "src/hooks/useMemberRemovalRequests.ts"
  - "src/components/council/MemberRemovalVotingPanel.tsx"
  - "src/components/council/PendingPurgeList.tsx"
  - "src/components/dominatium/MemberRemovalRequestPanel.tsx"
  - "src/types/memberRemovalRequest.ts"
  - "firestore.rules"
---

Você está mexendo na **remoção de conta**. Fluxo completo: `docs/REMOCAO_DE_CONTA.md`. Invariantes:

1. **Só depois do voto.** Nada muda na conta sem `resolution: 'removido'` decidido pelo Conselho.
2. **Dinheiro primeiro, na mesma transação do voto.** O saldo vai para o Pote Régio do reino
   (`national_pots/{país}`) por `TRANSFER` no Ledger, junto com a suspensão e o fechamento da votação.
   `users.dracmas` e `public_users.dracmas` descem juntos. Nunca mexer em saldo sem entrada no Ledger.
3. **Quem apaga é a API** (`POST /api/member-removals/:id/purge`): login, `users`, `public_users` e dados
   pessoais. O navegador não apaga ninguém do Firebase Auth.
4. **A auditoria fica.** Nunca apagar `ledger`, `ledger_seals`, `transactions`, a solicitação, mandatos,
   votos, duelos, missões ou disputas.
5. **Falha = suspensa, nunca perdida.** Se a API falhar, a conta fica suspensa e sem saldo, e
   `PendingPurgeList` oferece "Concluir remoção" (com simulação). Não esconda esse estado.
6. **Lápide.** `deleted_accounts/{uid}` impede recriar `users`/`public_users`; a regra está em
   `firestore.rules` e tem caso em `scripts/security/verificar-controle-acesso.mjs`.

Mudou o que é apagado ou preservado? Mude junto `TYTO.club-API/src/domain/accountRemoval.ts`,
`docs/REMOCAO_DE_CONTA.md` e a regra equivalente na API (`.claude/rules/remocao-de-conta.md`).
