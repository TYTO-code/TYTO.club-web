# Simulador de Crédito Nacional

> Documento de design + implementação (não é aspiracional — tudo aqui existe no código nesta data,
> exceto a seção "Pendência de Backend", que aponta pro documento dedicado). Complementa
> `docs/DOMINATIUM.md` (Pote Nacional, aprovação do Representante) e `docs/LEDGER_CMT.md` (Ledger).

## Por que isto existe

Um saldo negativo suspende a conta automaticamente (`App.tsx`), e a única forma de reverter isso
era um admin reativar manualmente. Não existia nenhum mecanismo de crédito, dívida ou juros. Este
sistema cria dois produtos de crédito com o Pote Nacional como credor exclusivo: **Crédito de
Proteção** (isento de juros, cobre a taxa mensal, evita a suspensão) e **Financiamento de Projeto**
(com juros, limite calculado por IPT do projeto + XP do proponente).

## Modelo de dados — `national_loans/{loanId}`

`src/types/nationalLoan.ts`. Diferença deliberada do padrão `national_mint_requests`
(`docs/DOMINATIUM.md`): lá quem propõe já é Conselheiro/admin, então a mesma transação já reserva
no Pote. Aqui **quem propõe é o próprio membro** (não-admin) — a proposta só cria o documento
(`firestore.rules`: `create` exige só `borrowerUid == request.auth.uid`, nada de `isAdmin()`); o
Pote só é tocado na **aprovação** (sempre admin), que checa saldo disponível e credita tudo numa
única transação.

## 1. Crédito de Proteção (Modo de Emergência)

`src/components/credito/EmergencyModePanel.tsx` + `useProtectionCreditEligibility.ts`: quando
`userData.dracmas < MONTHLY_FEE` (100 Ð) e não há pedido em aberto, mostra o alerta exato pedido —
*"Atenção: Seu saldo está próximo de zero. Ative o Crédito de Proteção do Pote Nacional para evitar
a eliminação automática e garantir sua permanência no clube."* — com botão de solicitar.

`proposeProtectionCredit()` (`nationalLoanService.ts`) cria o pedido (sempre
`PROTECTION_CREDIT_AMOUNT` = a própria `MONTHLY_FEE`, juros 0%, 30 dias de prazo — todos em
`constants/economy.ts`) e notifica **todos os Conselheiros do país** com severidade `critical`
(não só o Representante — é urgente e de baixo valor). Fila de aprovação: "Créditos de Proteção
Pendentes" em `CMTPanel.tsx`.

## 2. Financiamento de Projeto (Modo Investidor)

`src/components/credito/InvestorModePanel.tsx` + `src/utils/loanEngine.ts`. Só aparece se o membro
lidera algum projeto. Fórmulas (v1 — proposta, não ratificada pela Carta):

```
xpTierFactor = (tier atual do proponente - 1) / (nº de tiers - 1)   // CLAN_TIERS, tiers.ts
iptFactor = IPT do projeto / 100                                     // calculateIPTScores, ipt.ts
limite = PROJECT_LOAN_BASE_LIMIT · (0.6·iptFactor + 0.4·xpTierFactor)
limite = Conselheiro? limite · (1 + PROJECT_LOAN_CONSELHEIRO_LIMIT_BONUS) : limite
limite = min(limite, saldo disponível do Pote)

taxa = PROJECT_LOAN_INTEREST_RATE_PERCENT · (Conselheiro? PROJECT_LOAN_CONSELHEIRO_INTEREST_DISCOUNT : 1)
```

Pesos 0.6 IPT / 0.4 XP: o desempenho técnico do projeto pesa mais que a confiança pessoal, porque é
o projeto que precisa gerar valor pra pagar (Eixo 3, "garantia"). Todas as constantes em
`constants/economy.ts`, mesmo espírito de `MAX_MISSION_REWARD_XP` — placeholders documentados,
ajustáveis sem mexer em regras.

**Simulador de parcelas**: `simulateInstallmentPreview()` mostra uma prévia visual de 1-6 meses,
**só decisão-suporte** — o empréstimo de fato é sempre principal+juros com uma única Data Acordada
(ver "Limitações"). A linha exigida no pedido original aparece exatamente:
*"Valor solicitado: X | Juros: Y | Total a retornar ao Pote: Z | Data de Vencimento: DD/MM"*.

`proposeProjectLoan()` notifica o(s) Representante(s) do Dominatium do país (soma maior → mesmo
nível institucional que já aprova Mint Nacional/compras via Pote). Fila de aprovação:
`src/components/dominatium/LoanApprovalQueue.tsx`, dentro de `DominatiumCentral.tsx`.

## 3. Aprovação e Ledger

`approveLoan()` (`nationalLoanService.ts`) serve os dois tipos — a transação já lê
principal/juros/total do próprio documento: grava `GRANT` no Ledger (`POT:{cc} → borrowerUid`, tipo
novo, ver abaixo), credita `users/{borrowerUid}.dracmas` e debita `national_pots.balance`, tudo numa
transação. `vetoLoan()` só marca `vetoed` (não tinha reservado nada no Pote, então não precisa
liberar reserva — mais simples que `vetoNationalMintRequest`).

## 4. Repagamento

Botão "Já tenho o valor" (lado do membro) só grava `repaymentRequestedAt` — regra de
`national_loans` permite o próprio tomador tocar SÓ esse campo, nada mais. `repayLoan()` (sempre
admin, fila "Repagamentos a Confirmar" em `CMTPanel.tsx`) confere saldo do tomador, debita o total
(principal+juros), credita `national_pots.balance` com o total inteiro e grava `TRANSFER` no
Ledger — é assim que **"os juros retornam integralmente ao Pote"** acontece: o principal volta e o
juro é ganho líquido do país.

## Ledger — tipo `GRANT`

`LedgerEntryType` (`src/types/ledger.ts`) ganhou `'GRANT'`, e `firestore.rules` passou a aceitar
esse valor na lista de `type` da regra de `ledger`. Repagamento continua `TRANSFER` (é só uma
movimentação de volta, não uma nova concessão).

## Eixos

| Eixo | Onde |
|---|---|
| 1 — XP | `xpTierFactor` no limite de Financiamento de Projeto |
| 2 — Cargos | Conselheiro: desconto nos juros + bônus no limite; só Conselheiro (Proteção)/Representante (Projeto) aprovam |
| 3 — IPT/Função | `iptFactor` no limite — o desempenho técnico como "garantia" |

## Pendência de Backend

Ver `docs/BACKEND_REQUEST_LOAN_AUTOCOLLECT.md` — cobrança automática de verdade na Data Acordada
exige um job agendado que este projeto não tem como rodar sozinho (sem Cloud Functions).

## Limitações

1. **Sem cobrança automática na Data Acordada** — só um alerta reativo + confirmação manual de
   admin (ver Pendência de Backend acima).
2. **Repagamento sempre exige um clique de admin** — mesma restrição de `national_pots`/`ledger`
   (só admin escreve), mesmo padrão de todo o resto desta sessão.
3. **Uma única Data Acordada, não N parcelas rastreadas** — o "simulador de parcelas" é só uma
   prévia visual; rastrear parcelas de verdade multiplicaria por N a necessidade de confirmação de
   admin.
4. **Fórmulas de limite/juros são v1**, não fixadas pela Carta — ajustáveis em `constants/economy.ts`.
5. **Crédito de Proteção não é 100% instantâneo** — o pedido é self-service, mas a concessão exige
   um Conselheiro clicar "Aprovar" (notificado com severidade crítica pra minimizar a espera).
