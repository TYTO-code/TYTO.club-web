# Checklist — Desbloqueios de Reino, Conselho Régio, Rex e Dominatium

> Documento de pedido/rastreio, não de implementação. Mesmo espírito de
> `docs/checklist/DESBLOQUEIOS_TRIBUNO.md`, cobrindo a camada institucional acima da Polis:
> `CARTA_INSTITUCIONAL.md` Art. I-IV/VI-IX, `docs/ADMINISTRACAO_REINO.md`, `docs/DOMINATIUM.md`,
> `docs/REGISTRO_REX.md`, `docs/REGISTRO_CONSELHEIROS.md`, `docs/GUARDA_PRETORIANA.md`,
> `docs/COLONIAS_E_METROPOLES.md`.

## ⚠️ Nota de nomenclatura — decidida

**Decisão: o cargo se chama Rex.** O campo em `users/{uid}.dominatium: boolean`
(`src/types/userProfile.ts`) continua com esse nome — renomear o campo em produção é uma migração
de dado maior do que o pedido justificava —, mas toda UI/código novo escrito a partir de agora usa
"Rex" (não "Representante do Dominatium"). Ver `src/services/conselhoService.ts` (`grantRex`,
`revokeRex`, `findSittingRex`) e o toggle em `Members.tsx`. UI antiga (`DominatiumCentral.tsx`,
título da página, link do Navbar "Dominatium") ainda não foi migrada pro nome novo — não fazia parte
deste pedido, mas fica registrado aqui pra próxima rodada.

## 🐛 Bug em produção — corrigido

- [x] **`economic_disputes` não tinha bloco em `firestore.rules`.** Adicionado
  (`match /economic_disputes/{disputeId}`, mesmo padrão de `disputes`) — `openEconomicDispute()` e
  `castEconomicDisputeVote()` voltaram a funcionar.

## 🧟 Código morto — resolvido

- [x] **`grantDominatium`/`revokeDominatium` (renomeadas `grantRex`/`revokeRex`) agora têm UI.**
  Toggle "Rex — Representante no Dominatium" em `Members.tsx`, ao lado do de Conselheiro, com a
  mesma trava (só elegível sendo Conselheiro em exercício) e a mesma unicidade por país (conceder um
  novo Rex revoga automaticamente o titular anterior, via `findSittingRex`).

## Status geral

| Conceito | Status |
|---|---|
| Mint Régio (Pote Régio + solicitação + aprovação/veto do Representante) | ✅ Implementado |
| Alertas institucionais (escassez do Ledger, descompasso territorial) | ✅ Implementado (só o alerta — ver Art. IV abaixo pro descompasso que encolhe) |
| Contestação de Emissão (disputa econômica) | ✅ Corrigido — regras adicionadas |
| Eleição de Conselheiro (reino cresce) | ✅ Implementado |
| Votação de exclusão de Conselheiro (reino encolhe) | 🟡 Detectado/exibido, sem ação |
| Impeachment de Conselheiro | 🔴 Não implementado |
| Eleição de Rex | 🔴 Não implementado |
| Concessão de Rex | ✅ Ligado à UI (toggle em `Members.tsx`) |
| Registro de mandato (Rex e Conselheiro) | 🔴 Não implementado (ambos) |
| Fomento à prosperidade empresarial do reino | 🟡 Só exibição read-only; nada acionável |
| IPR — Índice de Prosperidade Régia | 🔴 Não implementado |
| Relatório de Atividade do Conselho | 🔴 Não implementado |
| Reserva de Dinheiro Real | 🔴 Não implementado |
| Guarda Pretoriana | 🔴 Não implementado (só texto decorativo) |
| Colônias e Metrópoles | 🔴 Não implementado |
| Parceria Inter-Reino | 🔴 Não implementado |

## Rex / Dominatium (Carta Art. II)

- [x] Nomenclatura decidida — ver nota no topo.
- [x] `grantRex`/`revokeRex`/`findSittingRex` ligados ao `Members.tsx`.
- [ ] **Construir a Eleição de Rex.** `src/types/eleicao.ts` só tem `EleicaoType = 'tribuno' |
  'conselho'` — falta o terceiro tipo, descrito na Carta como "a mesma forma que elegeria um
  Conselheiro para uma cadeira nova", votada internamente pelo próprio Conselho (não pelos membros).
- [ ] Duração do mandato (1 ano, reeleição obrigatória) — nenhum controle de prazo/expiração existe
  hoje pra nenhum cargo eletivo; decidir se isso é um job agendado (ver
  `docs/BACKEND_REQUEST_LOAN_AUTOCOLLECT.md` pro precedente de "este repo não tem Cloud Functions")
  ou checagem reativa como as demais (`resolveEleicaoIfDue`).
- [ ] Renúncia do Rex — hoje só existe o `revokeDominatium` genérico (e nem esse está ligado a UI).
- [ ] Prestação de contas semestral do Rex ao Conselho.
- [ ] Registro de mandato (`docs/REGISTRO_REX.md`) — nenhuma coleção/histórico guarda posse, fim,
  motivo, relatórios entregues ou contagem de reeleições. Hoje uma troca de Representante é só um
  boolean sendo sobrescrito, sem rastro do titular anterior.
- [ ] Mandato de Voto — mecanismo do Conselho instruir o próprio Representante antes de uma votação
  do Dominatium. Não existe.
- [ ] Emenda constitucional (voto 2/3, janela de 30 dias) — não existe fluxo de proposta de emenda
  em lugar nenhum.
- [ ] Avocação e julgamento de casos, como mecanismo geral — hoje só existe o caso específico de
  disputa econômica; não há um "docket" genérico de casos que o Dominatium possa avocar.
- [ ] Parceria Inter-Reino (`docs/DOMINATIUM.md` Art. 4) — zero ocorrências no código.

## Conselho Régio (Carta Art. III/IV)

- [ ] **Votação de exclusão quando o reino encolhe** (Art. IV) — o descompasso já é detectado e
  exibido (`InstitutionalAlerts.tsx`), mas não existe botão, serviço ou regra que realmente abra
  essa votação. Hoje só o caso de crescimento (abrir eleição pra cadeira nova) tem ação de verdade
  no `AdminPanel.tsx`.
- [ ] **Impeachment de Conselheiro** — não existe em nenhuma camada (tipo, serviço, UI, regra).
  Inclui a contenção de abuso (3× "Manter" na mesma pessoa escala pro Rex julgar).
- [ ] Renúncia de Conselheiro como fluxo dele mesmo — hoje só existe `revokeConselheiro`, uma ação
  de admin via checkbox em `Members.tsx`, não uma auto-renúncia que dispara vacância automaticamente.
- [ ] Vacância total do Conselho (interinidade do Dominatium + voto popular) — não existe detecção
  nem fluxo.
- [ ] Registro de mandato (`docs/REGISTRO_CONSELHEIROS.md`) — mesmo problema do Rex: nenhuma
  coleção guarda o histórico de mandatos, só o boolean atual.
- [ ] Contestação de julgamento de disputa perante o Dominatium (2ª instância) — a 1ª instância
  (Conselho vota disputa de missão) existe (`disputeService.ts`); não existe recurso pro Dominatium.
- [ ] Resolução de conflito entre duas Polis do mesmo reino (Art. 4º §3º de
  `docs/ADMINISTRACAO_REINO.md`) — não encontrado implementado.

## Fomento à Prosperidade Empresarial do Reino (Art. 7º)

Tudo abaixo está descrito na Carta e no Art. 7º de `docs/ADMINISTRACAO_REINO.md`, mas só existe
como número read-only em `cmt-dashboard/ProjectInvestmentPanel.tsx` — nenhuma dessas é uma ação que
um Conselheiro possa de fato disparar hoje:

- [ ] Investimento Direto do Pote Régio numa empresa (proposta + aprovação + ledger).
- [ ] Plano de recuperação de projeto malsucedido / substituição de líder técnico.
- [ ] Mentor Empresarial.
- [ ] Destaque Régio.
- [ ] Parceria Reconhecida.
- [ ] Bônus de Desempenho de Caixa (Art. 7º §14).

Nota: **Fomento local da Polis (Art. 11º de `docs/ADMINISTRACAO_POLIS.md`) foi explicitamente
descrito, no checklist do Tribuno, como espelhando estas mesmas ferramentas em escala menor** — ou
seja, construir a versão de reino primeiro é o caminho natural antes de tentar a versão de Polis.

## IPR — Índice de Prosperidade Régia (Art. 8º)

- [ ] Não implementado. Mesmo formato do IPP da Polis (`docs/ADMINISTRACAO_POLIS.md` Art. 9º), em
  escala de reino — compartilha o mesmo bloqueio de fundo já mapeado no checklist do Tribuno
  (Projeto sem vínculo de território) pro sub-índice de prosperidade empresarial.
- [ ] Bônus de Desempenho Régio (Art. 8º §6º) e Contador de Emancipação (Art. 8º §5º, depende de
  Colônias existirem) — dependem do índice existir primeiro.

## Relatório de Atividade do Conselho (Art. 9º)

- [ ] Não implementado. Precisa agregar: orçamento usado, missões régias, disputas resolvidas,
  investimentos, e (quando existir) impeachments/exclusões do período — mesmo princípio da
  Prestação de Contas já usado no Tribuno.

## Reserva de Dinheiro Real (Art. 12º)

- [ ] Confirmado: não existe em nenhuma camada do app, nem aqui em escala de reino nem na Polis.
  Único traço no código inteiro é uma linha de roadmap em `TribunoPanel.tsx`. Ver
  `docs/checklist/DESBLOQUEIOS_TRIBUNO.md` pro detalhamento — o pedido concreto (decidir onde o
  dinheiro real vive e como uma aprovação no app dispara um repasse de verdade) é o mesmo nos dois
  níveis.

## Guarda Pretoriana (Carta Art. VII)

- [ ] Não implementado. O único traço é uma entrada de texto decorativo em
  `src/types/specialRoles.ts`/`SpecialRoles.tsx` — uma página de vitrine pré-Carta, com conteúdo que
  nem bate com as regras atuais do Conselho (ex.: descreve "eleição interna bienal" pro Conselheiro
  Superior, que não existe mais). Falta: registro central de membros da Guarda, fluxo de
  acionamento (sempre via Conselho, nunca direto do Tribuno — Art. V/VII), e o pagamento em Dracmas
  do Pote Régio quando acionada.

## Colônias e Metrópoles (Carta Art. I)

- [ ] Não implementado — zero ocorrências no código pro documento inteiro: votação de independência,
  Dividendo de Emancipação, Contador de Emancipação, marcos de crescimento, separação de Pote entre
  Colônia e Metrópole.
- [ ] Pré-requisito de qualquer trabalho aqui: decidir se vale a pena, já que reino/Polis (2 níveis)
  cobre o uso atual — Colônia é um 3º nível intermediário que hoje não tem nenhuma comunidade grande
  o suficiente pra precisar dele.

## Pergunta em aberto pro dono do produto

1. ~~Nome do cargo~~ — decidida: Rex.
2. **Prioridade** — dado que Fomento Régio (Art. 7º) é pré-requisito natural pra Fomento local da
   Polis (Art. 11º, já mapeado no outro checklist com o bloqueio de território agora resolvido), faz
   sentido tratar os dois como uma única iniciativa, não dois checklists separados que nunca se
   encontram.
