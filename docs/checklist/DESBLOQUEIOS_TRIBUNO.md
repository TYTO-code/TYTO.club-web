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
| 6 | Reserva de Dinheiro Real (Art. 8º §3º) | ✅ Pronto (v1 — só rastreio, decisão explícita) |
| 7 | Prestação de contas semestral (Art. 7º) | ✅ Pronto |
| 8 | IPP — Índice de Prosperidade da Polis (Art. 9º) | 🟡 Placar parcial pronto (`/polis-ranking`) — 3/6 sub-índices reais (40/100 peso) |
| 9 | Fomento à prosperidade empresarial local (Art. 11º) | ✅ Pronto |
| — | Território Projeto→Polis (bloqueio raiz) | ✅ Resolvido (`usePolisProjects.ts`) |
| — | Análise de Empresas e Projetos (Tier/IPT v1, não ratificado) | ✅ Pronto (`CompanyAnalysisPanel.tsx`) |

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
- [x] **IPP, sub-índice de Prosperidade Empresarial** — soma dos Tiers dos Projetos atribuídos à
  Polis (`docs/ADMINISTRACAO_POLIS.md` Art. 9º §4º) — resolvido, ver seção "Análise de Empresas e
  Projetos" abaixo.
- **Fomento local** — Investimento/Destaque/Parceria só fazem sentido sobre empresas que a Polis já
  sabe serem suas.

Essa é uma decisão de modelo de dados que precisa vir de quem já tem visão do resto do sistema de
Empresas/Projetos (`docs/EMPRESAS.md`) — não é algo que o painel do Tribuno decide sozinho, porque
afeta o Conselho Régio e o resto do reino também.

## Reserva de Dinheiro Real (Art. 8º §3º)

- [x] **Implementado — decisão explícita do dono do produto: só rastreio, sem repasse real.**
  `reservaDinheiroRealService.ts` (`reserva_dinheiro_real` + `reserva_requests`) — saldo em reais
  ajustado manualmente por admin (não há integração de pagamento nem alimentação automática pela
  Holding), pedido do Tribuno → aprovação/negação do Conselho → registro de comprovante depois do
  repasse acontecer fora do app. UI em `PolisReservaPanel.tsx` (Tribuno) e
  `ReservaDinheiroRealPanel.tsx` (Conselheiro).
- [ ] Se algum dia a integração de pagamento de verdade for decidida, isso é necessariamente um
  pedido pro backend externo (fora deste repositório, ver `CLAUDE.md`) — o Firestore/client SDK não
  resolve isso sozinho. O ARR agregado por Projeto (pra calcular acesso proporcional, Art. 12º §3º)
  também não existe no Firestore deste repo.

## Prestação de contas semestral (Art. 7º)

Implementado em `src/services/polisSemesterReportService.ts` + `src/components/tribuno/PolisSemesterReportPanel.tsx`:

- [x] Agregação automática por semestre calendário (Jan–Jun / Jul–Dez): orçamento usado,
  missões/eventos criados (com contagem de integração), mediações (com contagem de revertidas),
  solicitações ao Conselho e nomeações de responsável operacional — tudo consultado direto do
  Firestore, sem redação manual (§2º).
- [x] Resumo de contexto opcional (§3º) — textarea livre do Tribuno antes de enviar.
- [x] Versão pública anonimizada (§6º) resolvida por construção: o relatório só guarda números
  agregados, nunca `partiesUids`/`partiesNames` das mediações — não precisou de uma segunda view,
  é seguro deixar `polis_semester_reports` legível por qualquer autenticado.
- [x] Um envio por Polis por semestre — id determinístico (`polisId_anoHsemestre`) e
  `allow update: if false` impedem reenvio do mesmo período.
- [x] **IPP do semestre embutido no relatório (§5º)** — `computeSemesterStats` agora também calcula
  e retorna um placar de IPP calculado só com os dados daquele período específico (diferente do
  ranking público em `usePolisIPPRanking.ts`, que usa mediações acumuladas de todo o histórico),
  gravado como `ipp` no documento imutável do relatório — snapshot congelado no momento do envio.
  Exibido tanto na prévia do período em andamento quanto no histórico (`PolisSemesterReportPanel.tsx`).
- [x] **Registro de mandato — "relatórios entregues"** (`docs/REGISTRO_TRIBUNOS.md`) — resolvido em
  conjunto com o mesmo gap de Rex/Conselheiro: `MandateHistoryPanel.tsx` agora soma quantos
  relatórios semestrais caíram dentro da janela de cada mandato.

## IPP — Índice de Prosperidade da Polis (Art. 9º)

Implementado em `src/utils/polisIPP.ts` + `src/hooks/usePolisIPPRanking.ts` + página pública
`/polis-ranking` (`src/pages/PolisRanking.tsx`) — placar **parcial**, propositalmente honesto sobre
o que falta em vez de estimar com proxy:

- [x] Qualidade da mediação (% não revertida por contestação) — calculado a partir de
  `polis_mediations`. Peso 15/100.
- [x] Pontualidade da prestação de contas — agora que a Prestação de Contas (Art. 7º) existe:
  100 se o relatório do último semestre encerrado foi enviado, 0 se não, indisponível só se a Polis
  ainda não completou seu primeiro semestre. Peso 5/100.
- [x] **Prosperidade empresarial** — soma dos Tiers dos Projetos atribuídos à Polis (via
  `utils/companyTier.ts`, IPT v1 **não ratificado**), dividida pelos membros ativos, normalizada
  0-100. Wireado em `usePolisIPPRanking.ts`. Projeto sem métricas financeiras suficientes conta
  Tier 1 (piso) na soma, não é excluído. Peso 20/100. **Total coberto: 40/100.** Não incluído ainda
  no snapshot do relatório semestral (`polisSemesterReportService.ts`) — é medida de estado atual,
  não "do período", ver comentário no código.
- [ ] Engajamento — a criação de missões/eventos locais existe (`polis_missions`), mas não a
  **participação** (quem de fato completou) — essa parte depende do backend externo de missões.
- [ ] PIB per capita da Polis — falta "valor de contratos fechados" e "Dracmas ganhos por missão",
  que vivem no backend externo; o orçamento usado (parte c da fórmula) é só 1 dos 3 componentes.
- [ ] Crescimento de XP per capita — precisa de um snapshot histórico de XP por membro no início e
  fim do período; não existe hoje (`users.xp` é só o valor atual, sem histórico).

## Análise de Empresas e Projetos (novo, fora do Art. 10º original)

- [x] **IPT/Tier v1, não ratificado** (`src/utils/companyTier.ts`) — âncoras absolutas fixas (ARR,
  crescimento, retenção, ROI, LTV:CAC, runway), diferente do IPT relativo já existente em
  `src/utils/ipt.ts` (usado só no ranking admin do CMT Dashboard). Mapeia pros 8 Tiers oficiais
  (Taberna→Império) de `docs/EMPRESAS.md` Art. 9º §2º. Não dispara bônus real ainda.
- [x] **`CompanyAnalysisPanel.tsx`** (componente compartilhado, `src/components/`) — lista os
  Projetos do território com Tier, IPT, breakdown por sub-índice, métricas brutas (ARR, MRR,
  crescimento, retenção, churn, CAC/LTV, ROI, runway) e um mini-gráfico de tendência (MRR
  histórico). Montado no Painel do Tribuno (`PolisProjectsPanel.tsx`, escala Polis) e no Painel do
  Conselheiro (`ConselheiroPanel.tsx`, escala reino).
- [x] **Fonte de dados: Firestore com fallback pro backend externo** (decisão explícita do dono do
  produto) — `useCountryProjects.ts`/`usePolisProjects.ts` agora também leem os campos financeiros
  já presentes em `project_stats` (sempre disponível); `useEnrichedProjectFinancials.ts` sobrepõe
  os campos mais completos do backend externo de Projetos (`getProjects()`) quando ele estiver
  acessível, sem quebrar se não estiver.
- [x] Seletores de Projeto em `FomentoRegioPanel.tsx` e `PolisFomentoPanel.tsx` agora mostram Tier +
  IPT na própria opção — dá contexto de saúde do Projeto antes de decidir investir/destacar/etc.
- [x] **Cadastro de clientes** (`ProjectDashboard.tsx`, aba "Negócios") — adicionar já existia;
  agora também dá pra **remover** um cliente cadastrado (reescreve o array sem o índice removido,
  já que `arrayRemove` exige match exato do objeto). Clientes ativos (`status !== 'Prospect'`) agora
  também **pesam no IPT** — novo sub-índice "carteira de clientes" (10 clientes ativos = 100
  pontos), peso 18/100, pesos dos demais sub-índices reduzidos proporcionalmente pra caber (soma
  continua 1.0). Pedido explícito do dono do produto.
- [x] **Bug corrigido — "todo Projeto mostrava o mesmo IPT"**: o badge "IPT" do header do
  `/project-dashboard` não usava `utils/companyTier.ts` — usava uma fórmula à parte
  (`calculatedTytoPowerIndex`) que misturava dado **global** (total de usuários da plataforma,
  contratos do próprio usuário logado — nenhum dos dois escopado ao Projeto) com um fallback fixo
  (`72000`) sempre que o Projeto não tinha missão vinculada, então todo Projeto sem missão mostrava
  o mesmo número. Removida; o header agora usa o IPT real (`calculateProjectIpt`), o mesmo do
  ranking do Conselheiro/Tribuno — os dois "IPT" do app eram números diferentes atrás do mesmo nome.

- [ ] Decidir se vale publicar um IPP **parcial** (só com os sub-índices disponíveis, pesos
  redistribuídos) antes dos 6 existirem, ou esperar todos — impacto direto no Bônus de Desempenho da
  Polis (Art. 9º §7º-§9º), que hoje não tem fórmula fixada pelo Conselho Régio de qualquer forma.

## Fomento à prosperidade empresarial local (Art. 11º)

- [x] Território Projeto→Polis (bloqueio raiz acima) — resolvido, já dá pra saber quais empresas a
  Polis tem hoje (`PolisProjectsPanel.tsx`).
- [x] **Implementado** — `polisFomentoService.ts` + `PolisFomentoPanel.tsx`, espelhando a versão de
  reino agora que ela existe (ver checklist de Reino/Conselho/Rex):
  - Investimento Local (§2º) — poder exclusivo do Tribuno dentro do orçamento já concedido, sem
    aprovação do Conselho (diferente da versão de reino, que precisa do Rex).
  - Destaque Local (§3º).
  - Parceria Local (§4º) — exige consentimento dos dois líderes técnicos.
  - Regras do Firestore precisaram de duas extensões novas: o Tribuno grava uma entrada `GRANT` no
    Ledger saindo do próprio orçamento (`isTribunoInvestingOwnPolisLedgerEntry`), e credita
    `dracmas` na carteira do líder técnico do Projeto — só se esse líder pertencer à própria Polis
    do Tribuno (`isTribunoCreditingOwnPolisLeader`).

## Pergunta em aberto pro dono do produto — resolvida

~~Três dos quatro bloqueios acima passam pela mesma resposta: quem decide e implementa o campo
Projeto→Polis...~~ Resolvida: não precisava de campo novo — `docs/EMPRESAS.md` Art. 7º §1º já
definia o território como derivado do líder técnico, só faltava alguém ler o código e implementar a
derivação (`usePolisProjects.ts`). O que resta agora é mais raso: Tier de Projeto (pro IPP), ARR
agregado (pra Reserva de Dinheiro Real) e a ferramenta de Fomento em si (reino primeiro, Polis
depois) — nenhum deles depende mais de decisão de modelagem, só de construir.
