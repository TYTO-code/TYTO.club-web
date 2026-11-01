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
`revokeRex`, `findSittingRex`) e o toggle em `Members.tsx`. `DominatiumCentral.tsx` já diz "Central
do Rex" no título. O link do Navbar continua "Dominatium" — correto, é o nome da instituição, não
do cargo.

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
| Votação de exclusão de Conselheiro (reino encolhe) | ✅ Implementado |
| Impeachment de Conselheiro | ✅ Implementado (v1 — ver nota) |
| Eleição de Rex | ✅ Implementado |
| Concessão de Rex | ✅ Ligado à UI (toggle em `Members.tsx`) |
| Registro de mandato (Rex e Conselheiro) | ✅ Implementado (v1 — ver nota) |
| Renúncia de Conselheiro | ✅ Implementado |
| Fomento à prosperidade empresarial do reino | 🟡 §9º-§12º implementados; §5º-§8º/§14º bloqueados (sem detecção automática de tendência) |
| IPR — Índice de Prosperidade Régia | ✅ ARR + IPT agregados (`/polis-ranking`) — IPT v1, não ratificado |
| Análise de Empresas e Projetos (Tier/IPT v1, painel do Conselheiro) | ✅ Implementado (`CompanyAnalysisPanel.tsx`) |
| Duração do mandato do Rex (1 ano) | ✅ Implementado (aviso reativo + decisão do Conselho, v1) |
| Mandato de Voto (Conselho → Rex) | ✅ Implementado (v1 — decisão já combinada fora do app) |
| Relatório de Atividade do Conselho | ✅ Implementado |
| Reserva de Dinheiro Real | ✅ Pronto (v1 — só rastreio, decisão explícita) |
| Guarda Pretoriana | ✅ Implementado (v1) |
| Colônias e Metrópoles | ⚪ Deliberadamente fora de escopo (decisão do dono do produto) |
| Parceria Inter-Reino | 🔴 Não implementado |

## Rex / Dominatium (Carta Art. II)

- [x] Nomenclatura decidida — ver nota no topo.
- [x] `grantRex`/`revokeRex`/`findSittingRex` ligados ao `Members.tsx`.
- [x] **Eleição de Rex.** `openRexElection()` em `electionService.ts`, terceiro `EleicaoType`
  (`'rex'`), reaproveitando toda a máquina de `eleicoes` já existente (candidatura, cédula secreta,
  `evaluateConselhoRound1` — vence quem tiver mais votos, sem exigência de maioria, empate →
  sorteio, exatamente a regra do Art. II). Candidatura restrita a Conselheiros em exercício;
  votantes = mesmos Conselheiros. Botão "Abrir eleição de Rex" no Painel do Conselheiro. **v1 — não
  distingue eleição anual obrigatória de reposição por vacância**: toda eleição resolvida abre um
  mandato novo de 1 ano; o app não rastreia "restante do mandato" pra reposições no meio do ano.
- [x] **Duração do mandato (1 ano)** — `RexMandateDurationBanner.tsx` no Painel do Conselheiro:
  checagem reativa (mesmo padrão de `resolveEleicaoIfDue`, sem Cloud Function), mostra um aviso
  quando o mandato do Rex em exercício completa 365 dias, com dois botões — "Iniciar nova eleição"
  (`openRexElection()`) ou "Manter o Rex atual" (`acknowledgeMandateDuration`, reinicia o aviso por
  mais 1 ano). **Decisão explícita do dono do produto**: o app nunca força a reeleição sozinho, só
  sinaliza e deixa o Conselho decidir — diverge da leitura literal do Art. II ("nova eleição é
  obrigatória... nunca por inércia"), documentado aqui como divergência consciente, não descuido.
- [x] Renúncia do Rex — botão dedicado no Painel do Conselheiro (ao lado da renúncia de Conselheiro),
  chama `revokeRex(uid, 'renuncia')`.
- [x] Prestação de contas semestral do Rex ao Conselho — incorporada ao mesmo
  `ReinoSemesterReportPanel.tsx`/`reinoSemesterReportService.ts` do Art. 9º: conta quantos mints,
  disputas econômicas e casos plenários o Rex decidiu/votou no semestre (contagem de volume, não o
  conteúdo do voto — mesmo princípio de sigilo já usado no Registro de Conselheiro).
- [x] ~~Registro de mandato~~ — já coberto pela coleção `mandates` unificada (ver "Conselho Régio"
  abaixo) — este bullet estava desatualizado.
- [x] **Emenda Constitucional e Avocação de Casos** — `dominatiumCaseService.ts`
  (`dominatium_cases`) + `DominatiumCasesPanel.tsx` na Central do Rex. Um mecanismo só, dois
  `kind`: emenda (30 dias, 2/3 do peso) e caso avocado (7 dias, maioria simples do peso) —
  reaproveita as mesmas fórmulas de peso/quórum já usadas em `economic_disputes`
  (`calculateDominatiumWeights`/`Quorum`/`WeightThreshold`).
- [x] **Mandato de Voto** — `VoteMandatePanel.tsx` (Painel do Conselheiro), coleção
  `vote_mandates`. **Decisão explícita do dono do produto**: a deliberação em si acontece fora do
  app (o Conselho tem um grupo de WhatsApp e decide em conjunto lá) — o painel só registra o
  resultado já combinado, opcionalmente referenciando um voto específico em `dominatium_cases`.
  Visibilidade restrita ao Rex em exercício (regra do Firestore usa `isDominatiumFor`, nunca
  `isAdmin()` — neste app todo Conselheiro já é admin, então `isAdmin()` vazaria pra todo o
  Conselho, não só o Rex) e a quem escreveu (registro pessoal).
- [ ] Parceria Inter-Reino (`docs/DOMINATIUM.md` Art. 4) — deliberadamente fora desta rodada: é a
  cadeia de consentimento mais complexa de tudo que ficou nesta lista (2 Rex co-propõem + 2 líderes
  técnicos + 2 Conselhos + voto plenário), pra um cenário que hoje provavelmente não tem uso real
  (poucos reinos cadastrados). `openDominatiumCase`/`castDominatiumCaseVote` já dão a base de voto
  plenário que essa feature usaria por baixo, se algum dia for construída.

## Conselho Régio (Carta Art. III/IV)

- [x] **Votação de exclusão quando o reino encolhe** (Art. IV) — `conselhoExclusionService.ts`
  (`conselho_exclusion_votes`), botão "Abrir votação de exclusão" em `CouncilCompositionPanel.tsx`
  ao lado do de eleição, cédula secreta-na-interface em `ExclusionVotingPanel.tsx` no Painel do
  Conselheiro. Quórum reaproveita `calculateDominatiumQuorum` (metade+um, mesma regra do Art. II/IV).
  Desempate por "menor tempo de mandato" via novo campo `users.conselheiroSince` (gravado a cada
  `grantConselheiro`) — Conselheiros concedidos antes desta feature não têm o campo; tratados como o
  mandato mais antigo possível no desempate (não penalizados pela ausência do dado, documentado no
  código). Resolve assim que todo o roster vota, ou por prazo de 7 dias (mesmo padrão reativo de
  `resolveEleicaoIfDue` — sem Cloud Functions, dispara quando um Conselheiro abre a página).
- [x] **Impeachment de Conselheiro** — `conselhoImpeachmentService.ts` (`conselho_impeachments`),
  `ImpeachmentPanel.tsx`: proposta com justificativa, impedimento do alvo, cédula secreta de 3 vias
  (Remover/Manter/Abster), resolução por >50% do roster inteiro assim que cruzado (não só dos votos
  lançados — regra própria desta votação, diferente da exclusão). Contenção de abuso: 3 "Manter"
  seguidos contra o mesmo alvo em 5 meses notifica o Rex e bloqueia nova proposta contra ele até
  decisão. **v1 — o Rex só tem 2 das 5 saídas previstas na Carta** (arquivar / avocar ao Dominatium);
  advertência formal, suspensão de 3 meses do proponente e remoção do proponente (sujeita a
  ratificação do Dominatium) ficam pendentes — exigiriam rastrear penalidade por membro, fora do
  escopo desta rodada.
- [x] **Renúncia de Conselheiro** — `renounceConselheiro()` em `conselhoService.ts`, botão
  "Renunciar" no card "Meu status" do Painel do Conselheiro. Efeito imediato, notifica Conselho e
  Rex.
- [x] **Vacância total do Conselho** — `openConselhoPopularElection()`/`ratifyPopularElection()`
  em `electionService.ts`, detectada e acionada em `VacanciaTotalPanel.tsx`. Fica no **AdminPanel**,
  não no Painel do Conselheiro — por definição, ninguém tem `conselheiro == true` no país afetado
  pra acessar aquela página. Voto popular reaproveita a mesma coleção `eleicoes` (`type: 'conselho',
  popularVote: true`), com roster de votantes/candidatos ampliado pra todo membro elegível do país,
  e um novo status `aguardando_ratificacao` que qualquer admin decide (ratificar/reprovar) antes da
  posse. **v1 — não implementa "candidato reprovado fica impedido de se candidatar por 3 meses"**
  (item 4) — reabrir o processo depois de uma reprovação é manual.
- [x] **Registro de mandato** (`docs/REGISTRO_CONSELHEIROS.md` / `docs/REGISTRO_REX.md`) —
  coleção `mandates` (`mandateService.ts`), aberta/fechada automaticamente por
  `grantConselheiro`/`revokeConselheiro`/`grantRex`/`revokeRex`/exclusão/impeachment. Exibido em
  `MandateHistoryPanel.tsx`, agora também com a contagem de relatórios semestrais entregues dentro
  da janela de cada mandato (soma `polis_semester_reports`/`reino_semester_reports` por
  `polisId`/`countryCode` do mandato — mesmo componente cobre Tribuno, Conselheiro e Rex). **v1 —
  não cobre "participação em votos" nem "acúmulo com outro cargo"** (§ do regulamento) — exigiria
  instrumentar toda função de voto já existente no app; documentado como lacuna conhecida.
- [x] **Contestação de julgamento de disputa perante o Dominatium (2ª instância)** — a 1ª instância
  (Conselho vota disputa de missão) já existia (`disputeService.ts`); reaproveita o mecanismo
  genérico de `dominatium_cases` (kind `'case'`, `sourceDisputeId` novo campo de rastreio) — a
  seção "Recurso de disputa de missão" em `DominatiumCasesPanel.tsx` (Central do Rex) lista
  disputas resolvidas ainda não recorridas, qualquer Rex clica "Contestar" pra abrir o voto
  plenário (7 dias, maioria simples). A regra "sem quórum → decisão original prevalece" já é o
  comportamento padrão de `dominatium_cases`. **v1 — não cobre** o rastreio de "Conselho
  repetidamente revertido é sinalizado para auditoria" (não há contagem/alerta agregado por país).
- [x] **Resolução de conflito entre duas Polis do mesmo reino** (Art. 4º §3º de
  `docs/ADMINISTRACAO_REINO.md`) — coleção `reino_polis_conflicts` (`polisConflictService.ts`),
  registro direto pelo Conselho (sem votação própria — o julgamento já é do Conselho como corpo),
  imutável (`allow update, delete: if false`). UI em `PolisConflictPanel.tsx` (Painel do
  Conselheiro): seletor das duas Polis do próprio país (via `usePolisList.ts`, filtrado
  client-side por `countryCode`), resumo + resolução em texto livre, histórico listado abaixo.

## Fomento à Prosperidade Empresarial do Reino (Art. 7º)

Implementado em `fomentoRegioService.ts` + `FomentoRegioPanel.tsx` (Painel do Conselheiro), com
território Projeto→País derivado por `useCountryProjects.ts` (mesmo princípio do
`usePolisProjects.ts` do Tribuno). Logo acima, `CompanyAnalysisPanel.tsx` agora dá visibilidade
(Tier v1, IPT, métricas brutas, tendência) antes de decidir — os seletores de Projeto do formulário
abaixo também mostram Tier + IPT na própria opção:

- [x] Investimento Direto (§9º) — proposto pelo Conselho, aprovado/vetado pelo Rex, credita a
  carteira do líder técnico (Projetos não têm carteira própria neste app), registrado no Ledger.
- [x] Mentoria Empresarial (§10º) — designação pelo Conselho, exige consentimento do líder técnico,
  limite de 3 mentorias simultâneas por mentor.
- [x] Destaque Régio (§11º).
- [x] Parceria Reconhecida (§12º) — exige consentimento dos dois líderes técnicos.
- [ ] **Bloqueados — Plano de recuperação/substituição de líder (§5º-§8º) e Bônus de Desempenho de
  Caixa (§14º)**: ambos dependem de detectar automaticamente "IPT ou ARR caiu/cresceu por 2
  períodos de avaliação consecutivos". Agora existe IPT v1 (`utils/companyTier.ts`) e o histórico
  bruto (`financialsHistory`/`productMetricsHistory`) já é visível pro Conselheiro/Rex em
  `CompanyAnalysisPanel.tsx` (mini-gráfico de tendência de MRR) — mas a **detecção automática de 2
  períodos consecutivos** (que dispararia estes dois mecanismos) ainda não existe; hoje é o
  Conselheiro que precisa olhar o gráfico e decidir manualmente. Escopo maior que o resto deste
  artigo, fora desta rodada.

Nota: **Fomento local da Polis (Art. 11º de `docs/ADMINISTRACAO_POLIS.md`) agora tem um padrão
pronto pra espelhar** — ver checklist do Tribuno.

## IPR — Índice de Prosperidade Régia (Art. 8º)

- [x] Implementado em `useReinoIPR.ts`, seção "Índice de Prosperidade Régia" na mesma página
  `/polis-ranking` — soma ARR agregado (`financials.arr`) **e** IPT agregado (`utils/companyTier.ts`,
  v1 **não ratificado** — `docs/CMT_DASHBOARD.md`, referenciado por toda a Carta como origem oficial
  do IPT, nunca foi escrito neste repositório, daí a proposta própria). Os dois exibidos separados,
  nunca somados num único número (unidades diferentes — score 0-100 vs. Reais — a soma literal do
  §1º não teria leitura útil). Exibido como comparativo lado a lado (não ranking competitivo, por
  explícita instrução do Art. 8º §2º).
- [ ] Alerta de queda por 2 semestres consecutivos (§4º) e Bônus de Desempenho Régio por crescimento
  (§6º) — ambos exigem comparar IPR semestre a semestre; não implementados nesta rodada (a fórmula
  do bônus também não foi fixada pelo Dominatium ainda, então não pagaria de qualquer forma, §7º).
- [ ] Contador de Emancipação (§5º) — depende de Colônias existirem.

## Relatório de Atividade do Conselho (Art. 9º)

- [x] Implementado em `reinoSemesterReportService.ts` + `ReinoSemesterReportPanel.tsx` (Painel do
  Conselheiro) — agrega por semestre: Tribunos nomeados (via novo campo `mandates.role == 'tribuno'`,
  aberto por `assignTribuno`), disputas de missão julgadas/revertidas, uso do Pote Régio (Ledger) e
  mint aprovado. Mesma trava de um-envio-por-período de `polisSemesterReportService.ts`.
- [ ] **v1 — não cobre "participação de cada Conselheiro em votações"** (§1º) — mesma lacuna já
  documentada no Registro de Mandato (não instrumenta as funções de voto existentes).
- [ ] Bônus: como efeito colateral, o Tribuno agora também tem Registro de Mandato
  (`docs/REGISTRO_TRIBUNOS.md`) — `assignTribuno()` abre o mandato; **não existe ainda nenhum fluxo
  de destituição/renúncia de Tribuno**, então o registro nunca fecha sozinho.

## Reserva de Dinheiro Real (Art. 12º)

- [x] **Implementado — decisão explícita: só rastreio, sem repasse real.** Um único sistema serve
  os dois níveis (reino e Polis, já que o pedido da Polis "é o mesmo pedido ao Conselho" por texto
  do Art. 8º §3º de `docs/ADMINISTRACAO_POLIS.md`): saldo em reais por país
  (`reserva_dinheiro_real/{countryCode}`), ajustado manualmente por admin; pedidos
  (`reserva_requests`) com `polisId` opcional pra diferenciar pedido de Polis vs. de reino direto;
  aprovação/negação pelo Conselho; comprovante de gasto registrado depois do repasse real
  acontecer fora do app. Ver `docs/checklist/DESBLOQUEIOS_TRIBUNO.md` pro lado do Tribuno.

## Guarda Pretoriana (Carta Art. VII)

- [x] Implementado em `guardaPretorianaService.ts` (`guarda_pretoriana_members` +
  `guarda_requests`). Mudança institucional (2026): composição deixou de ser "indicação pelo
  Conselho → ratificação do Dominatium" em duas etapas — agora só o Rex (Dominatium) do reino
  nomeia e destitui, direto, pelo seu painel na Central do Rex (`AppointmentsPanel.tsx`, seção
  "Nomeações"); `GuardaPretorianaPanel.tsx` no Painel do Conselheiro mantém só o acionamento
  (Composição virou lista somente leitura). Acionamento: por incidente ativo (contenção imediata,
  sem aprovação prévia, Art. 4º §1º/§4º) ou solicitação padrão (exige aprovação); registro de ações
  tomadas e resultado (§6º) — inalterado.
- [x] **Ponto de entrada amplo pro acionamento** — botão "Reportar incidente" (`ReportIncidentModal.tsx`)
  na Navbar, visível a qualquer membro autenticado (não só dentro do Painel do Conselheiro), abrindo
  incidente ativo (contenção imediata) ou solicitação padrão — as regras do Firestore já permitiam
  isso (Art. 4º §1º), faltava só a UI.
- [x] **Custo em Dracmas do Pote Régio (§7º) agora debita de fato** — `resolveGuardaRequest` roda
  numa transação que verifica saldo disponível e escreve uma entrada `BURN` no Ledger (destrói os
  Dracmas, não transfere pra ninguém — é o custo da operação), origem `POT:{countryCode}`.
- [x] A entrada de texto decorativo pré-Carta em `specialRoles.ts` (`howToJoin` do cargo "Conselheiro
  Superior", que citava "eleição interna bienal", já desatualizada) foi corrigida pra refletir o
  fluxo real (eleição sem cadência fixa, via Regimento de Eleições).

## Colônias e Metrópoles (Carta Art. I) — deliberadamente fora de escopo

- [x] **Decisão do dono do produto: não construir agora.** Reino/Polis (2 níveis) cobre o uso atual;
  Colônia seria um 3º nível intermediário sem nenhuma comunidade grande o suficiente pra precisar
  dele hoje. Votação de independência, Dividendo de Emancipação, Contador de Emancipação, marcos de
  crescimento e separação de Pote entre Colônia e Metrópole seguem só como texto institucional em
  `docs/COLONIAS_E_METROPOLES.md`, sem contrapartida em código — e não deveriam ganhar uma até que
  exista demanda real.

## Pergunta em aberto pro dono do produto

1. ~~Nome do cargo~~ — decidida: Rex.
2. **Prioridade** — dado que Fomento Régio (Art. 7º) é pré-requisito natural pra Fomento local da
   Polis (Art. 11º, já mapeado no outro checklist com o bloqueio de território agora resolvido), faz
   sentido tratar os dois como uma única iniciativa, não dois checklists separados que nunca se
   encontram.
