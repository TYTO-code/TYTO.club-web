# Checklist — Desbloqueios do Painel do Tribuno

> Documento de pedido/rastreio, não de implementação. Cobre o painel de gestão do Tribuno
> (`docs/ADMINISTRACAO_POLIS.md` Art. 10º) — o que já está pronto e o que falta pra fechar o
> restante. Mesmo espírito de `docs/BACKEND_REQUEST_LOAN_AUTOCOLLECT.md`: descreve a lacuna e o
> pedido concreto, não prescreve a solução técnica final.

## Status geral

| # | Componente (Art. 10º) | Status |
|---|---|---|
| 1 | Orçamento (Art. 1º) | ✅ Pronto |
| 2 | Roster + nomeação de responsável operacional (Art. 2º) | ✅ Pronto |
| 3 | Missões e eventos locais (Art. 3º) | ✅ Pronto |
| 4 | Mediação de conflitos (Art. 4º) | ✅ Pronto |
| 5 | Solicitações ao Conselho Régio (Art. 5º) | ✅ Pronto |
| 6 | Reserva de Dinheiro Real (Art. 8º §3º) | 🔴 Bloqueado (dinheiro real em si) |
| 7 | Prestação de contas semestral (Art. 7º) | 🟡 Desbloqueado, não construído |
| 8 | IPP — Índice de Prosperidade da Polis (Art. 9º) | 🟡 Placar parcial pronto (`/polis-ranking`) — 1/6 sub-índices reais |
| 9 | Fomento à prosperidade empresarial local (Art. 11º) | 🟡 Território resolvido; falta a ferramenta em si |
| — | Território Projeto→Polis (bloqueio raiz) | ✅ Resolvido (`usePolisProjects.ts`) |

## Bloqueio raiz comum — Projeto sem Polis

- [x] **Resolvido.** `src/hooks/usePolisProjects.ts` deriva o território direto do que
  `docs/EMPRESAS.md` Art. 7º §1º já mandava: "o Projeto é territorialmente atribuído à Polis do seu
  líder técnico" — não precisou de campo novo nenhum, só cruzar `project_stats.members` (papel
  `leader`) com `users/{uid}.polisId`. Muda sozinho quando o líder muda de Polis (§2º), sem escrita
  adicional. Exposto no Painel do Tribuno via `components/tribuno/PolisProjectsPanel.tsx` ("Empresas
  da Polis").

Isso resolve a *ligação* Projeto→Polis, mas **não** resolve, sozinho, os três itens abaixo — cada um
ainda precisa de mais alguma coisa própria:

- **Reserva de Dinheiro Real** — o acesso de uma Polis é proporcional ao ARR agregado dos Projetos
  atribuídos a ela (`docs/ADMINISTRACAO_REINO.md` Art. 12º §3º).
- **IPP, sub-índice de Prosperidade Empresarial** — soma dos Tiers dos Projetos atribuídos à Polis
  (`docs/ADMINISTRACAO_POLIS.md` Art. 9º §4º).
- **Fomento local** — Investimento/Destaque/Parceria só fazem sentido sobre empresas que a Polis já
  sabe serem suas.

Essa é uma decisão de modelo de dados que precisa vir de quem já tem visão do resto do sistema de
Empresas/Projetos (`docs/EMPRESAS.md`) — não é algo que o painel do Tribuno decide sozinho, porque
afeta o Conselho Régio e o resto do reino também.

## Reserva de Dinheiro Real (Art. 8º §3º)

- [x] Território Projeto→Polis (bloqueio raiz acima) — resolvido.
- [ ] Ainda falta o ARR agregado por Projeto em si (Art. 12º §3º usa isso, não só quantidade de
  Projetos) — não existe no Firestore deste repo; provavelmente vive no backend externo.
- [ ] Definir e implementar a movimentação de dinheiro real em si — **hoje não existe em nenhuma
  parte do app**, nem em escala de reino (`docs/ADMINISTRACAO_REINO.md` Art. 12º é só texto
  institucional, sem contrapartida em código). Isso inclui decidir onde o dinheiro de fato vive
  (conta bancária real, gateway de pagamento) e como uma aprovação no app dispara um repasse real —
  isso é necessariamente um pedido pro backend externo (fora deste repositório, ver `CLAUDE.md`),
  não algo que o Firestore/client SDK resolve sozinho.
- [ ] Confirmar se o backend em produção (`tytoclub-api-production.up.railway.app`) já implementa
  algo disso — sem acesso ao código desse serviço, não dá pra saber a partir daqui. Se ele já tiver
  rotas relacionadas, o trabalho do lado do front muda de "esperar o backend" pra "consumir o que já
  existe".

## Prestação de contas semestral (Art. 7º)

Diferente dos outros dois, **este não está mais bloqueado** — Orçamento, Missões locais, Mediações e
Solicitações ao Conselho já existem como fonte de dados (todos em Firestore, consultáveis
diretamente). Falta só construir a agregação e a tela:

- [ ] Agregar por semestre: orçamento usado, missões/eventos criados, mediações (com contagem de
  revertidas), solicitações ao Conselho e seus desfechos.
- [ ] Decidir o texto livre de "resumo de contexto" (Art. 7º §3º) — campo opcional preenchido pelo
  Tribuno.
- [ ] Decidir a versão pública anonimizada dos registros de mediação (Art. 7º §6º) — hoje
  `polis_mediations` só é legível por Tribuno/partes envolvidas/admin; o relatório público precisa
  de uma view que omita `partiesUids`/`partiesNames` e mantenha resumo/resolução.

## IPP — Índice de Prosperidade da Polis (Art. 9º)

Implementado em `src/utils/polisIPP.ts` + `src/hooks/usePolisIPPRanking.ts` + página pública
`/polis-ranking` (`src/pages/PolisRanking.tsx`) — placar **parcial**, propositalmente honesto sobre
o que falta em vez de estimar com proxy:

- [x] Qualidade da mediação (% não revertida por contestação) — **único sub-índice com dado real
  hoje**, calculado a partir de `polis_mediations`. Peso 15/100 coberto.
- [ ] Engajamento — a criação de missões/eventos locais existe (`polis_missions`), mas não a
  **participação** (quem de fato completou) — essa parte depende do backend externo de missões.
- [ ] PIB per capita da Polis — falta "valor de contratos fechados" e "Dracmas ganhos por missão",
  que vivem no backend externo; o orçamento usado (parte c da fórmula) é só 1 dos 3 componentes.
- [ ] Crescimento de XP per capita — precisa de um snapshot histórico de XP por membro no início e
  fim do período; não existe hoje (`users.xp` é só o valor atual, sem histórico).
- [ ] Pontualidade da prestação de contas — depende do Art. 7º acima existir primeiro.
- [ ] Prosperidade empresarial — **o bloqueio de território (Projeto→Polis) já foi resolvido**
  (`usePolisProjects.ts`), mas falta o **Tier de cada Projeto** em si (`docs/EMPRESAS.md` Art. 9º,
  derivado do IPT/`docs/CMT_DASHBOARD.md`) — esse dado não é lido por nenhum hook ainda; hoje o
  Painel do Tribuno só lista quais empresas pertencem à Polis, sem somar Tier.

- [ ] Decidir se vale publicar um IPP **parcial** (só com os sub-índices disponíveis, pesos
  redistribuídos) antes dos 6 existirem, ou esperar todos — impacto direto no Bônus de Desempenho da
  Polis (Art. 9º §7º-§9º), que hoje não tem fórmula fixada pelo Conselho Régio de qualquer forma.

## Fomento à prosperidade empresarial local (Art. 11º)

- [x] Território Projeto→Polis (bloqueio raiz acima) — resolvido, já dá pra saber quais empresas a
  Polis tem hoje (`PolisProjectsPanel.tsx`).
- [ ] Implementar a versão de **reino** primeiro — Investimento Direto, Destaque Régio e Parceria
  Reconhecida (`docs/ADMINISTRACAO_REINO.md` Art. 7º §9º-§12º) não existem em nenhuma parte deste
  repo hoje. A versão de Polis (Art. 11º) é explicitamente descrita como espelhando essas
  ferramentas em escala menor — não faz sentido construir a cópia sem o original existir, porque
  não há um padrão já validado pra seguir.

## Pergunta em aberto pro dono do produto — resolvida

~~Três dos quatro bloqueios acima passam pela mesma resposta: quem decide e implementa o campo
Projeto→Polis...~~ Resolvida: não precisava de campo novo — `docs/EMPRESAS.md` Art. 7º §1º já
definia o território como derivado do líder técnico, só faltava alguém ler o código e implementar a
derivação (`usePolisProjects.ts`). O que resta agora é mais raso: Tier de Projeto (pro IPP), ARR
agregado (pra Reserva de Dinheiro Real) e a ferramenta de Fomento em si (reino primeiro, Polis
depois) — nenhum deles depende mais de decisão de modelagem, só de construir.
