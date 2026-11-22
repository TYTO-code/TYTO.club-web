# Remoção de conta (Rex propõe, Conselho decide)

Documento técnico do fluxo. A decisão institucional (quem propõe, quem vota, maioria) é a mesma do
impeachment de Conselheiro; este texto descreve o que o sistema faz quando a remoção é aprovada.

## Gatilho

1. O **Rex** do reino propõe a remoção na Central do Rex (`MemberRemovalRequestPanel`), com justificativa.
   Cria `member_removal_requests/{id}` com `status: 'voting'` e o roster de Conselheiros do reino
   congelado (o alvo, se for Conselheiro, fica de fora).
2. O **Conselho** vota em `MemberRemovalVotingPanel` (`remover` ou `manter`), 7 dias de prazo.
3. Decide a maioria do roster inteiro; se ninguém cruzar a maioria, vale a maioria dos votos dados quando
   todos votarem ou o prazo vencer (empate mantém a conta).

Sem a aprovação do Conselho, nada acontece com a conta.

## O que acontece quando o voto aprova (`resolution: 'removido'`)

**Passo 1 — no site, uma transação só** (`settleMemberRemoval`, `src/services/memberRemovalService.ts`):
- Os **Dracmas da conta vão para o Pote Régio do reino** (`national_pots/{país}`) por uma entrada
  `TRANSFER` no Ledger (`origem = uid`, `destino = POT:{país}`, `sourceRef: member_removal`).
- `users/{uid}.dracmas` e `public_users/{uid}.dracmas` descem o mesmo valor.
- A conta é suspensa (`suspended: true`, `suspendedReason: 'remocao_conselho'`) e perde `conselheiro`,
  `admin` e `dominatium`; mandatos de Conselheiro/Rex são encerrados.
- A solicitação vira `status: 'resolved'`.

Tudo isso é atômico: ou o dinheiro foi para o Pote **e** a conta foi suspensa **e** a votação fechou, ou
nada mudou.

**Passo 2 — na TYTO.club-API** (`POST /api/member-removals/:id/purge`, chamado pelo site logo depois):
1. desativa o login e revoga as sessões;
2. transação: se ainda sobrou saldo (entrou algo depois do voto), outra `TRANSFER` para o Pote; apaga
   `users/{uid}`, `public_users/{uid}` e `email_preferences/{uid}`; tira o uid de `project_stats.members`;
   grava a lápide `deleted_accounts/{uid}` (sem nome nem e-mail);
3. apaga tokens de push, links de notas e notificações do membro;
4. apaga o login no Firebase Auth;
5. marca `purgedAt` na solicitação.

## O que é apagado e o que fica

| Apagado | Fica (trilha de auditoria) |
|---|---|
| Login (Firebase Auth) | `ledger`, `ledger_seals`, `transactions` |
| `users/{uid}`, `public_users/{uid}` | `member_removal_requests/{id}` (a decisão) |
| `email_preferences`, `push_tokens`, `study_links`, `notifications` do membro | mandatos, votos, duelos, missões, `user_missions`, disputas |
| participação em projetos (`project_stats.members`) | `deleted_accounts/{uid}` (lápide) |

O Ledger nunca é editado nem apagado. O auditor continua fechando: conta sem documento conta como saldo 0,
e o saldo já foi para o Pote.

## Falhas e como retomar

- **Passo 1 falhou**: nada mudou; a votação segue aberta e resolve no próximo voto ou ao abrir o painel.
- **Dinheiro movido, exclusão falhou** (API fora do ar, aba fechada, erro no meio): a conta fica **suspensa**
  e sem saldo, nada se perde. Os painéis do Conselheiro e do Rex mostram "Aprovadas, exclusão pendente" com
  o botão **Concluir remoção**, que mostra a simulação antes de apagar.
- **Exclusão parou no meio**: `purgedAt` só é gravado no fim; rodar de novo continua de onde parou
  (o que já foi apagado é pulado). Rodar numa conta já concluída não faz nada.
- **Bloqueios** (nada é apagado, a simulação avisa): o membro lidera um projeto (transfira a liderança),
  é Tribuno em exercício (encerre o mandato) ou tem saldo negativo.
- Um token antigo ainda válido não recria o perfil: a API (`bootstrap`) e `firestore.rules` recusam uid
  com lápide.

Limpeza manual (remoções aprovadas antes de 22/11/2026, quando a aprovação só suspendia): botão
"Concluir remoção" ou, na API, `npm run limpar-contas-removidas` (simula; `--apply --request <id> --uid <uid>`).
