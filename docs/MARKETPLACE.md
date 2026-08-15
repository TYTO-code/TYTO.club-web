# Marketplace & Checkout

> Documento de design + implementação (não é aspiracional — tudo aqui existe no código nesta data,
> exceto a seção "Pendência de Backend", que aponta pro documento dedicado). Complementa
> `docs/DOMINATIUM.md` (Pote Nacional, aprovação do Representante) e `docs/DRACMAS.md` (todos os
> caminhos que movem Dracmas hoje).

## Por que isto existe

O objetivo real por trás do Marketplace não é uma "vaquinha" entre membros — é incentivar membros a
ganhar Dracmas para financiar os próprios projetos **comprando recursos que a própria TYTO posta**
(ex.: servidores, ferramentas de suporte). Isso já era coberto pelo fluxo de Oferta (`OFFER`); o que
faltava era deixar a vitrine mais clara sobre o tipo de recurso e construir um checkout de verdade
(confirmação → saldo → taxa → destino → pagar → recibo → notificação), além de permitir que um
Conselheiro pague com o Pote Nacional do país, sujeito à aprovação do Representante do Dominatium.

## 1. Vitrine — taxonomia de recurso

`src/types/marketplace.ts` define `MarketplaceResourceKind = 'service' | 'digital_product' | 'license'`,
exibido como badge em cada card e como filtro na barra de busca. Documentos antigos sem o campo são
tratados como `'service'` (`resourceKindOf()` em `Marketplace.jsx`). A `resourceCategory` livre que
já existia (Infraestrutura, Suporte, etc.) continua como sub-classificação.

**Assinaturas**: `billingCadence`/`paidUntil` já existiam; agora o texto do card mostra
"Próxima cobrança: DD/MM/AAAA" (em vez de "Ativa até") e um bloco "Minhas Assinaturas" no topo lista
todas as assinaturas mensais ativas do membro, com o nome do item denormalizado em
`marketplacePurchases.listingName` no momento da compra.

## 2. Checkout — `src/components/marketplace/CheckoutModal.tsx`

Substitui o pagamento instantâneo por um fluxo de 2 passos, reusado em "pagar pedido" e
"comprar/assinar oferta":

1. **Confirmar** — subtotal + "Taxa da CMT" (`MARKETPLACE_FEE_PERCENT` em `src/constants/economy.ts`,
   hoje `0`, sempre exibida como placeholder documentado — mesmo padrão de `MAX_MISSION_REWARD_XP`)
   + total; destino (nome + "Membro" — único tipo alcançável hoje, o app não tem carteira de
   Equipe/Polis); bloqueio de saldo insuficiente antes de qualquer chamada de rede.
2. **Resultado** — no caminho normal, chama `transferDracmas()` (`economyService.ts`) e monta um
   recibo com o `transactionId` que a própria resposta já devolve, e dispara
   `createNotificationsForUsers()` pro vendedor. No caminho Pote Nacional, mostra "aguardando
   aprovação do Representante" (ver seção 3).

`marketplacePurchases`/`marketplaceListings` passam a gravar `transactionId` no documento, pra o
recibo ficar consultável depois.

## 3. Pagamento com o Pote Nacional (governança)

Um Conselheiro (`userData.conselheiro === true`) vê, no Passo 1 do checkout, um toggle "Pagar com o
Pote Nacional" — só habilitado se o Pote do próprio país tiver saldo disponível suficiente
(`useNationalPots`). Ativar o toggle troca o botão "Pagar" por "Propor ao Representante" e:

- `src/services/nationalMintRequestService.ts` → `proposeNationalMarketplacePurchase()` — mesmo
  mecanismo transacional de `proposeNationalMintRequest` (reserva em `national_pots.reserved`),
  reaproveitando o schema existente de `national_mint_requests` (`missionTitle`/`missionDescription`
  viram o nome/descrição do item), marcado com `kind: 'marketplace_purchase'`.
- `approveNationalMintRequest()` ramifica por `kind`: pra compras de Marketplace, a entrada do
  Ledger é `TRANSFER` de `POT:{cc}` **direto pro uid do vendedor** (não o sentinela `MISSION:{id}`),
  e `users/{sellerId}.dracmas` é creditado na mesma transação — mesmo padrão de
  `disputeService.ts`/`duxMentoriaService.ts`. Não depende de nenhum endpoint de backend.
- `src/components/dominatium/MintApprovalQueue.tsx` rotula a decisão como "Aprovar Compra" (em vez
  de "Aprovar Emissão") quando `kind === 'marketplace_purchase'`, e omite o badge de teto de XP
  (não se aplica a uma compra).

## Pendência de Backend

Pagamentos pessoa-a-pessoa comuns (não financiados pelo Pote) **não são gravados no Ledger
Central** — o comprador não é admin, e `ledger` só aceita `create` de admin (proposital). O pedido
formal ao time de Backend está em `docs/BACKEND_REQUEST_MARKETPLACE_LEDGER.md`.

## Onde cada peça vive

| Peça | Arquivo |
|---|---|
| Tipos do Marketplace | `src/types/marketplace.ts` |
| Página / orquestração | `src/pages/Marketplace.jsx` |
| Modal de criação de anúncio | `src/components/marketplace/CreateListingModal.tsx` |
| Checkout (confirmação + recibo + Pote Nacional) | `src/components/marketplace/CheckoutModal.tsx` |
| Taxa de operação (placeholder) | `src/constants/economy.ts` (`MARKETPLACE_FEE_PERCENT`) |
| Compra via Pote Nacional (propor/aprovar) | `src/services/nationalMintRequestService.ts`, `src/types/nationalMintRequest.ts` |
| Fila de aprovação do Representante | `src/components/dominatium/MintApprovalQueue.tsx` |

## Limitações

1. **Sem Ledger em pagamentos pessoa-a-pessoa** — ver "Pendência de Backend" acima.
2. **Destino sempre "Membro"** — o checkout já nasce genérico o bastante pra rotular Equipe/Conta
   Institucional no futuro, mas o app não tem carteira de Equipe/Polis hoje; não implementado.
3. **Taxa da CMT em 0%** — nenhum valor institucional foi fixado ainda; a linha já aparece no
   checkout pra quando o Dominatium decidir um valor.
4. **Financiamento de projetos tipo "vaquinha" e reportar fraude ficaram fora de escopo**, por
   decisão explícita do usuário — não confundir com a listagem normal de Oferta, que já cobre o caso
   de uso real (TYTO vende recursos, membros compram com Dracmas ganhos).
