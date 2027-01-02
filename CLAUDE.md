# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

TYTO.club is a community gamification platform (Portuguese-first UI): users hold XP-based ranks, earn "Dracmas" (internal currency) by completing missions, unlock achievements, and can lead/join projects. Frontend is React 19 + TypeScript + Vite + Tailwind CSS, backed by Firebase (Auth + Firestore).

## Commands

```bash
npm install       # install dependencies
npm run dev       # start Vite dev server (http://localhost:5173)
npm run build     # tsc -b (typecheck, no emit) && vite build
npm run lint      # eslint .
npm run preview   # preview the production build
npm test          # run the unit test suite once (Vitest)
npm run test:watch # run the unit test suite in watch mode
```

Unit tests (Vitest, config in `vitest.config.ts`) cover pure logic only — `src/utils/*.ts` and `src/constants/tiers.ts` — co-located as `*.test.ts` next to the file they test (e.g. `src/utils/companyTier.test.ts`). Nothing exercises React components, hooks, or Firebase yet; write new tests the same way, targeting pure functions extracted from components/services rather than mocking Firestore.

Required env vars live in `.env` (see `.env.example`): `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, and `VITE_API_URL` (see below) — this now covers e-mail, duelos and Tribuno/Conselho Régio elections too (`src/services/emailService.ts`, `src/services/duelService.ts`, `src/services/eleicoesApi.ts`), since `TYTO-email`'s Cloud Function, `TYTO-duel`'s service, and the `eleicoes-service` Spring Boot backend were all folded into `TYTO.club-API` (2026-10 "mono-serviço por ora" decision) and `VITE_EMAIL_API_URL`/`VITE_DUEL_API_URL`/`VITE_ELEICOES_API_URL`/`VITE_ELEICOES_API_KEY` no longer exist — auth for all of them is the same Firebase ID token Bearer as the rest of the site, not a shared API key. Optional: `VITE_FIREBASE_APPCHECK_SITE_KEY` (reCAPTCHA Enterprise key; turns on Firebase App Check). Optional: `VITE_BRIDGE_URL` (public URL of the separately-deployed `tyto-discord-bridge` service; shows the "Discord" button in the navbar, which opens `DiscordBridgeModal` for text and voice — state lives in `src/hooks/useDiscordBridge.ts`, mounted in `Navbars` so a call survives closing the modal; WebSocket/mic/player code in `src/services/discordBridge/`). The bridge authenticates the Firebase ID token and only lets UIDs on its `BRIDGE_ALLOWED_UIDS` allowlist in; the CSP `connect-src` (derived from this var) must include both `https://` and `wss://` of the bridge, and `Permissions-Policy` must allow `microphone=(self)` — both are handled in `security/headers.ts`.

`npm run build` also emits `dist/.htaccess` (HTTPS redirect, HSTS, CSP and other security headers, SPA fallback) from `security/headers.ts`. The CSP's `connect-src` is derived from the `VITE_*_URL` vars at build time, so a new external origin the frontend calls must come through one of those vars or be added in `security/headers.ts` — otherwise the browser blocks it in production. See `docs/SEGURANCA_E_PRIVACIDADE.md`.

`firestore.rules`'s `users`/`public_users` write rules are an **allowlist**, not a blocklist: `selfEditableUserFields()`/`allowedUserCreateFields()`/`selfEditablePublicUserFields()` list exactly the fields the owner may write (self-create/self-update); any other field — existing or new — is denied by default, so a field added to `EditProfileModal.tsx`/`CustomSidebar.tsx`/`Configuracoes.tsx` needs to be added to the matching list in the same change. `scripts/security/verificar-controle-acesso.mjs` (run via `firebase emulators:exec --only auth,firestore --project demo-tyto "node scripts/security/verificar-controle-acesso.mjs"`) is the regression test for this — reproduces the Guarda Pretoriana pentest PoC plus the broader scan done to verify it, and asserts legitimate self-edits still work. Since 2026-11-28 (bateria de invasão C1/A1/A2) `missions` and `user_missions` take no client writes (create/accept/complete only through the API), the Tribuno's Investimento Local goes through `POST /api/polis/:polisId/investments` (no client credit to `users.dracmas`), and in a popular-vote election a voter writes only their own ballot — the same script covers these. See `docs/SEGURANCA_E_PRIVACIDADE.md` §6 for what's fixed and what's still pending (notably: `users/{uid}` read access and `project_stats` self-declared project leadership).

**Auditoria de código com IA** (`.github/workflows/auditoria-ia.yml`, `.github/auditoria-ia/`): a cada PR o Claude lê o diff e deixa um comentário (segurança, bugs, dívida técnica, regras do projeto, incluindo a de estilo); só comenta, nunca bloqueia. Regras e lembretes deste repositório em `config.json`; o resto é igual na API e no app. Segredo `AUDITORIA_IA_ANTHROPIC_KEY`; desenho e custo em `TYTO.club-API/docs/AUDITORIA_IA.md`.

**Bateria de invasão** (procedimento padrão de todo projeto da TYTO, só contra cópia local): `docs/seguranca/BATERIA_DE_INVASAO.md`. Parte genérica (segredos com histórico, dependências, semgrep com regras locais) em `scripts/security/bateria/rodar-bateria.sh <repo>`; ataques às regras em `scripts/security/bateria/ataques-firestore.mjs` (emulador); ataques à API em `TYTO.club-API/scripts/security/rodar-ataques-api.sh`. Correção de segurança vem com o ataque virando regressão.

## Deploy

Passo a passo completo (ordem, variáveis, conferências, reversão): `docs/DEPLOY.md`.

**Publicar sem GitHub Actions** (quando o `deploy-site` não roda): `scripts/deploy/publicar-site.sh` faz testes, build, envio (FTPS ou URL de upload da Hostinger) e confere o site no ar; instruções no topo do script.

## Architecture

### Two separate data-access paths — don't confuse them

- **Direct Firestore (client SDK)**: most reads and some writes (e.g. achievements) go straight from the browser to Firestore via `src/services/firebase.ts` (`db`, `auth`). Realtime data (e.g. the current user's doc) is subscribed with `onSnapshot`.
- **External REST backend**: `economyService.ts`, `projectService.ts`, `userService.ts`, `missionService.ts`, `duelService.ts`, `emailService.ts`, and `eleicoesApi.ts` call HTTP endpoints (`/api/economy/*`, `/api/projects`, `/api/users`, `/api/missions`, `/api/duels`, `/api/email/*`, `/api/eleicoes`) at `VITE_API_URL` (defaults to `http://localhost:3001`, see `src/services/api.ts`), authenticated with a Firebase ID token as a Bearer header. **This backend does not live in this repo** — a `server/` Express app existed here previously and was removed in commit `4ec6c6a` ("migração inicial do frontend com API"); `express`/`cors`/`firebase-admin` remain in `package.json` as leftover deps but are unused by the current frontend code. When working on economy/projects/users/missions/duels/email/eleições features, the backend must be running separately (or these calls will fail against `localhost:3001`). Duelos, e-mail and eleições used to be their own deployed services (`TYTO-duel`, its own `VITE_DUEL_API_URL`; `TYTO-email`, a Firebase Cloud Function, its own `VITE_EMAIL_API_URL`; `Elections-Services`, a Spring Boot backend, its own `VITE_ELEICOES_API_URL`/`VITE_ELEICOES_API_KEY`) — those repos still exist but were folded into `TYTO.club-API` and taken off Railway/Firebase (2026-10 "mono-serviço por ora" decision); `duelService.ts`/`emailService.ts`/`eleicoesApi.ts` now just call `VITE_API_URL`/`api/duels`/`api/email`/`api/eleicoes` like everything else here.

### App bootstrap & routing (`src/App.tsx`)

- Firebase `onAuthStateChanged` drives a single `user` state; while logged in, the user's Firestore doc (`users/{uid}`) is subscribed via `onSnapshot` into `userData`, which is threaded down as a prop to pages (not context).
- `useAchievementEngine(user, userData)` runs globally on every auth/userData change to grant achievements (see below).
- `applyMonthlyFee()` fires once per login to charge the recurring Dracma fee via the external backend.
- All routes except `/login`, `/hierarquia` and `/mapa` (and the other public ones listed in `App.tsx`) redirect to `/login` when `user` is null — auth gating is done per-`<Route>` in `App.tsx`, not via a wrapper component.

### Conquistas (só a API concede)

Catálogo de 18 conquistas de entrega real (decisão de 20/12/2026, no lugar das antigas): `src/constants/achievementsList.ts` (id, categoria, ícone lucide) e textos pt/en/es em `src/content/achievements.ts` (teste confere os três idiomas). Quem decide e grava `users/{uid}.unlockedAchievements` é a `TYTO.club-API` (`POST /api/achievements/sync`, que relê os fatos pelo ID token); o site só pede a avaliação (`useAchievementSync` em `App.tsx`: ao entrar e ao voltar ao foco, no máximo a cada 5 min, `src/services/achievementService.ts`) e o painel (`AchievementsPanel`, no Domus) lê o campo pelo `onSnapshot` de `userData`: ganhas em destaque, as demais esmaecidas com o que falta. O campo não está em `selfEditableUserFields`; `verificar-controle-acesso.mjs` tenta forjá-lo. Ids antigos guardados na conta não aparecem. Conquista nova entra na API (`src/domain/achievements.ts`) primeiro e aqui depois. O motor de conquistas de lojista (`useMerchantAchievementEngine`) continua separado.

### Tiers & economy

`src/constants/tiers.ts` é a **fonte única** da escala de patentes: `TIER_BASE_XP = 400` e `TIER_MULTIPLIER = 4`; Neófito começa em 0, Escudeiro em 400 e cada patamar vale 4× o anterior (`tierMinXp(n) = 400 × 4^(n−2)`), 19 patamares até Omni (Kyrios, Invictus, Dominus e Renovek no topo). `CLAN_TIERS`, `getUserTier`/`getNextTier`, `getEffectiveTier` (a patente é irrevogável: vale a maior entre a do XP e a registrada) e a página de hierarquia derivam dessas constantes. A regra tem quatro cópias que mudam juntas (site, `TYTO.club-API`, bot Atena, `Elections-Services`) — ver `.claude/rules/escala-de-patentes.md`; `docs/XP.md` é a fonte institucional e `src/constants/tiers.docs.test.ts` falha se a tabela dele divergir de `CLAN_TIERS`; `node scripts/checar-patentes.mjs` confere as outras cópias (API, Atena, Elections, regras do Firestore). Textos e benefícios por patente: `hierarchyData` em `src/config/locales.ts` e `src/utils/tierBenefits.ts` (o `registry.ts` guarda só categorias de missão). Economy types/config are in `src/constants/economy.ts` and `src/types/economy.ts`; transactions are recorded server-side and read via `economyService.getTransactions()`.

### Projects & access control

Projects have a `members: { [uid]: 'leader' | 'partner' | 'contributor' }` map (see `src/config/projectCodex.ts`). `firestore.rules` derives permissions from this map plus the `users/{uid}.admin == true` flag for global admins (same check as the backend's `requireAdmin`) — project reads require membership or admin, writes require leader/admin, and project-scoped missions are additionally region-locked via `targetCountries` vs. the user's `countryCode`.

### Developer Tools page (`src/pages/DeveloperTools.tsx`)

A generic registry pattern: the `DEV_TOOLS` array (id, name, description, icon, `Component`) drives search, the card grid, and the sidebar — adding a tool means creating a self-contained component in `src/components/dev-tools/` (built from the shared kit in `DevToolsUI.tsx`: `ToolPanel`, `CopyButton`, `ErrorBanner`/`SuccessBanner`/`InfoBanner`, shared input/button class strings) and appending one entry to `DEV_TOOLS`. No routing changes needed per tool.

### Painéis em seções (`src/components/PanelSections.tsx`)

`ConselheiroPanel`, `TribunoPanel` e `DominatiumCentral` (Rex) dividem o conteúdo em seções acessadas por botões, em vez de uma rolagem única. Painel novo com muitas áreas usa o mesmo componente.

### Missões do Conselho (`/conselho` → Missões)

Abertura do painel do Conselheiro (02/01/2027): os problemas do reino como uma lista, separada do quadro de missões comum, para cada
Conselheiro escolher e resolver sozinho (`CouncilMissionsPanel`, `src/components/council-missions/`). Mostra quem já está em cada missão
com o contato do perfil, as que esperam confirmação e como está cada projeto (sem dados do ClickUp = "sem dados", nunca "em dia"). Lista,
urgência, XP (2.500 por missão confirmada) e permissões vêm da `TYTO.club-API` (`/api/council-missions`,
`src/services/councilMissionService.ts`); `src/utils/councilMissions.ts` só lê e agrupa. Textos pt/en/es em
`src/content/councilMissions.ts`. O líder pede ao Conselho e confirma entregas em Meus projetos → Visão geral (`ProjectCouncilPanel`). Dali
o Conselheiro também traz clientes, para um projeto ou para a soft house (`softhouse-XX`), com o mesmo `ProjectClientsPanel`.

### Pendências de voto (Conselho e Rex)

A segunda seção de `/conselho` e a primeira de `/dominatium` é "Pendências" (`PendingVotesInbox`): tudo o que o usuário ainda precisa votar ou decidir, vindo de `GET /api/pending-votes` da `TYTO.club-API` (que decide o que entra: roster congelado, voto já dado, prazo, impedimento por participação no Projeto). A caixa não vota — cada item leva à seção onde o voto já acontece (`PENDING_VOTE_TARGETS` em `src/utils/pendingVotes.ts`). O menu mostra o contador (`usePendingVotes`, uma requisição compartilhada, atualiza a cada minuto e no foco). Fluxo de voto novo: some na API (`domain/pendingVotes.ts`) e no mapa de destinos aqui.

### Trilhas do herói (`/trilhas`)

Uma trilha por área (Web, Mobile, Dados/DBA, Infra/DevOps, IA, Segurança), doze etapas da jornada (vêm da API; as
cinco originais são Chamado, Travessia, Provação, Conquista e Mestre). Nenhuma etapa é bloqueada: o membro conclui na ordem
que quiser. A tela de uma trilha é uma árvore de habilidades (`SkillTree`, SVG; posições em `src/utils/skillTree.ts`): um nó por etapa, ramos Preparação/Provação/Retorno; o nó escolhido abre o checklist da etapa; "pontos" = itens marcados. Quando a trilha tem catálogo de habilidades (API: `skills`/`skillBranches`, hoje Web e Mobile), a aba "Habilidades" mostra um grafo flutuante estilo Obsidian (`SkillForceGraph`, física pura em `src/utils/forceGraph.ts`: nós se repelem, ligações são molas, arrastar um nó faz os vizinhos reagirem; fundo arrastável e zoom) e o membro marca o que domina (`PUT .../skills/:id`); sem ordem nem bloqueio. Em `/trilhas`, acima dos cartões, o mapa geral (`SkillMap`, layout puro em `src/utils/skillMap.ts`) mostra as seis trilhas em leque com os ramos ao redor e o total de habilidades marcadas; tocar num ramo abre a trilha na aba Habilidades. Autodeclarada (decisão de 11/12/2026, que revoga o checklist validado de
10/12): o membro marca os itens da etapa aberta e a conclui; link de evidência e observação são opcionais e ninguém precisa
confirmar (sem fila em "Pendências"). Não dá XP nem Dracmas. Catálogo e textos pt/en/es vêm da `TYTO.club-API`
(`/api/hero-trails`, `src/services/heroTrailService.ts`); aqui só os rótulos da tela (`src/content/heroTrails.ts`) e lógica de
exibição pura (`src/utils/heroTrails.ts`). Itens escritos por nós; o roadmap.sh entra só como link (os termos dele proíbem
copiar o conteúdo). O perfil do membro (`MemberDetailModal`) mostra as etapas concluídas (`HeroTrailBadges`). `hero_trails`
não tem regra no `firestore.rules` (fechada ao cliente).

### Missões da comunidade (Tiers de XP)

`docs/XP.md` Art. 3º §2º-B: Conselheiro, Rex (`dominatium`) ou admin cria missão pública escolhendo um Tier
(1.000 · 2.500 · 5.000 · 10.000 · 15.000 XP) em `CreateMissionModal` — o XP não é digitado e não se edita.
Quem decide cargo e XP é a `TYTO.club-API` (`communityTier` no `POST /api/missions`); a tabela tem cópia em
`src/constants/communityMissionTiers.ts` (teste confere com o XP.md). A conclusão não é autodeclarada: o membro
envia (`ActiveContracts` mostra "aguardando confirmação"/motivo da recusa) e um Conselheiro/Rex/admin que não
seja quem concluiu confirma ou recusa em `/missions#confirmar-missoes` (`CommunityMissionReviewPanel`), que
também aparece em "Pendências".

### Remoção de conta (Rex propõe, Conselho decide)

O Rex propõe em `MemberRemovalRequestPanel` (Dominatium), também para contas das Colônias sem Conselheiros que o reino dele administra (`useRemovalTargets`; quem decide é a API), o Conselho vota em `MemberRemovalVotingPanel` (`src/services/memberRemovalService.ts`). Aprovada, a transação do voto suspende a conta e repassa o saldo ao Pote Régio pelo Ledger; em seguida o site chama `POST /api/member-removals/:id/purge` da `TYTO.club-API`, que **apaga de fato** login (Auth), `users`/`public_users` e dados pessoais e grava a lápide `deleted_accounts/{uid}` (as regras barram recriar o perfil). Ledger, transações e a decisão ficam (auditoria). Se a API falhar, a conta fica suspensa e `PendingPurgeList` mostra "Concluir remoção" (com simulação antes). Antes de 2026-11-22 a aprovação só suspendia; remoções antigas se limpam por esse botão ou pelo script `npm run limpar-contas-removidas` da API. Fluxo, falhas e o que fica: `docs/REMOCAO_DE_CONTA.md`; invariantes em `.claude/rules/remocao-de-conta.md`.

### Destituição e renúncia de Tribuno

Regra em `docs/TRIBUNO.md` ("Processo de destituição", "Renúncia"). Em `/conselho` → Território, `TribunoRemovalPanel` lista as Pólis com Tribuno: um Conselheiro do reino propõe com justificativa, o Conselho vota em cédula secreta (remover/manter/abster, 7 dias, >50% decide, empate mantém) e a votação entra em "Pendências"; o painel também mostra as votações em que o reino do Conselheiro decide por uma Colônia (`realm`). A não-renovação ainda não existe (a API recusa). No `/tribuno`, `TribunoMandateCard` mostra votação aberta contra o Tribuno e oferece a renúncia. Quem grava tudo é a `TYTO.club-API` (`/api/tribuno`, `src/services/tribunoRemovalService.ts`): `tribuno_removals` (público, só diz quem já votou e o resultado; a contagem nunca sai), cédulas em `tribuno_removal_ballots` (sem acesso do cliente) e `tribuno_resignations`; o efeito zera `polis.tribunoUid` (com `tribunoVacancy`) e encerra o mandato. Sai só o cargo, nunca o membro. Colônia sem Conselho próprio: decide o Conselho da Metrópole. Vacância automática por mudança de Pólis ainda não existe.

### Impeachment e exclusão de Conselheiro

Abrir, votar e apurar passam pela `TYTO.club-API` (`/api/conselho/impeachments` e `/exclusions`, `src/services/councilApi.ts`); `conselho_impeachments` e `conselho_exclusion_votes` não aceitam escrita do cliente em `firestore.rules` (exceção: a decisão do Rex sobre abuso, `abuseResolution*`). A API monta o roster, relê cargos, só abre exclusão com Conselheiros acima dos assentos e aplica a remoção (`conselheiro/admin/dominatium=false`, mandatos encerrados). O app Android vota pelas mesmas rotas. Regressão: `verificar-controle-acesso.mjs`.

### Votações de governança: só pela API

Abrir, votar e apurar o caso do Dominatium (`dominatiumCaseService.ts`), a contestação econômica (`economicDisputeService.ts`),
o encerramento de Projeto (`projectClosureService.ts`), a remoção de conta (`memberRemovalService.ts`), a emissão do Pote Nacional (`nationalMintRequestService.ts`, `/api/national-mint`: Conselheiro propõe missão ou compra do Marketplace, Rex do reino aprova ou veta; a missão nasce no servidor) os empréstimos do Pote (`nationalLoanService.ts`, `/api/national-loans`: pedir, aprovar, vetar e quitar pela API) o orçamento da Pólis (`polisPotService.ts`, `/api/polis/budget-requests`: o Pote paga pelo Ledger) a missão local do Tribuno (`polisMissionService.ts`, `/api/polis/:polisId/missions`: débito do orçamento, Ledger e missão na mesma transação) e o investimento direto do Pote em projeto (`fomentoRegioService.ts`, `/api/project-investments`: Conselheiro propõe, Rex do reino decide) e a emissão da CMT e o custo da Guarda no Pote (`nationalPotService.ts`/`guardaPretorianaService.ts`, `/api/national-pots/:cc/mint` e `/api/guarda/requests/:id/resolve`) e a venda de projeto e o bônus do Dux (`projectSaleService.ts`/`duxMentoriaService.ts`, `/api/project-sales` e `/api/dux-mentorias`: só admin aprova, valor relido no servidor) são chamadas à
`TYTO.club-API` (`governanceApi.ts`, `councilApi.ts`); `firestore.rules` só deixa o cliente ler essas coleções (e
`conselho_impeachments`/`conselho_exclusion_votes`, salvo a decisão do Rex sobre abuso). Votação nova entra na API primeiro, depois aqui, e a tentativa de
forjá-la vira caso em `verificar-controle-acesso.mjs`. Ordem de deploy: API → site → `firestore.rules`.

### Leads (Mercúrio)

`/leads` (`src/pages/Leads.tsx`, `src/services/leadsService.ts`) fala só com a `TYTO.club-API`, que repassa ao serviço Mercúrio. A página mostra contatos mascarados (revelar é uma ação registrada e limitada no backend) e perfis de busca agnósticos de setor (`alvo` + `filtros`); líder escolhe do catálogo, Conselheiro/admin define. O front não decide acesso: a API e o Firestore decidem. A lista mostra a cidade do lead (filtro por cidade) e o perfil novo já vem com os sinais da Receita marcados (`suggestedSignals`, peso sugerido pelo Mercúrio), para a nota separar os leads.

### Onboarding do membro novo

Boas-vindas → duas perguntas → tour com spotlight (Driver.js) → checklist de ativação no Domus, mais dicas
de primeira visita e o menu de ajuda "?" (Refazer tour, tutoriais em `/tutoriais`). Só para
contas novas (a `TYTO.club-API` decide, `/api/onboarding`); ativação = perfil completo + primeira missão
aceita, conferidas pela API. Textos em `src/content/onboarding.ts`, estrutura em `src/data/onboarding.ts`,
regras puras em `src/utils/onboarding.ts`, telas em `src/components/onboarding/`, estado em
`useOnboarding`. Alvo do tour = `data-onboarding="..."`. Fluxo, métricas e como resetar: `docs/ONBOARDING.md`.

### Vídeos por cargo (`/videos`)

Cada vídeo (link YouTube/Vimeo, sem upload) tem um público: Todos, Tribunos, Conselheiros ou Rex, em **escada**
(Rex vê o de Conselheiro, que vê o de Tribuno, que vê o de Todos; admin vê tudo — decisão de 30/11/2026). Só
Conselheiros (Rex e admin inclusos) cadastram e definem o público, de qualquer vídeo que enxergam
(`VideoManagementPanel`, `/conselho` → Comunidade). Tudo pela `TYTO.club-API` (`/api/videos`,
`src/services/roleVideoService.ts`), que relê o cargo (`users/{uid}` e `polis.tribunoUid`) e nunca entrega vídeo nem
link fora do alcance; `role_videos` e a antiga `explainer_videos` são fechadas ao cliente em `firestore.rules`.
`src/utils/roleVideos.ts` só tem rótulos e leitura defensiva da resposta. Vídeo restrito deve ser "Não listado" no
YouTube (quem vê pode repassar o link). Regressão: `npm run e2e:videos-bateria` na API e a bateria de regras.

### Meus assistentes (`/configuracoes`)

`AssistantsPanel` (`src/components/assistants/`) deixa o membro conectar um assistente virtual externo dele aos dados da TYTO: nome, acessos (`perfil`, `tasks`, `projetos`, `gemeo`) e validade; o token sai uma vez (copiar na hora), com girar e revogar. Tudo pela `TYTO.club-API` (`/api/assistants`, `src/services/memberAssistantService.ts`), que guarda só o hash e decide o que a ponte `/api/bridge` entrega (sempre só o que o papel do dono permite, sem dado por pessoa). `src/utils/assistants.ts` tem só rótulos e leitura defensiva; textos pt/en/es em `src/content/assistants.ts` (teste confere). Doc da ponte: `TYTO.club-API/docs/ASSISTENTES.md`.

### Links de notas (`/study`)

O painel "Links de Notas" (`src/components/study/StudyLinksPanel.tsx`) guarda atalhos para notas do membro no GitHub, Notion, Obsidian (Publish ou `obsidian://` do cofre local), Google Docs etc., com tags no formato do Obsidian. Fica na conta, via `TYTO.club-API` (`/api/study-links`, `src/services/studyLinkService.ts`) — quem valida URL, deduz plataforma e decide privacidade é a API; `src/utils/studyLinks.ts` tem só a prévia da plataforma, a leitura de frontmatter/#tags de uma nota colada (nada é enviado), filtro e autocomplete. A "Central de Notas" e os snippets continuam só no `localStorage`.

### Países

A lista fixa é `COUNTRY_OPTIONS` (`src/constants/countries.ts`); países cadastrados por Conselheiros ficam em `countries/{código}` (junto com `reinos/{código}` como Colônia da Metrópole dele) e entram nas telas por `useCountryOptions()` (`src/hooks/useCountryOptions.ts`) — **telas novas usam o hook, não `COUNTRY_OPTIONS` direto**. País novo nasce como Colônia junto com a primeira Pólis, em `/conselho` → Pólis → "A cidade fica num país que ainda não está cadastrado" (Conselheiro de reino pleno ou admin, que escolhe a Metrópole); quem grava é a `TYTO.club-API` (`POST /api/countries`, `src/services/countryService.ts`), que decide permissão e Metrópole (Art. 2º §5º). No formulário, o Conselheiro busca a cidade ("Nova Délhi", "Pequim") e o site preenche código ISO, nome do país, cidade e coordenadas sem geocodificador externo: lista mundial embutida (`src/data/worldCities.ts`, ≥100 mil hab. + capitais, gerada por `scripts/gerar-cidades-mundo.mjs`, que também gera o `assets/data/world_cities.tsv` do app; busca pura em `src/utils/worldCities.ts`, componente `WorldCitySearch`); os campos seguem editáveis. Fluxo e regras: `docs/COLONIAS_E_METROPOLES.md` (final); regressão: `scripts/security/verificar-pais-novo.mjs`. Ao incluir país na lista fixa, inclua também em `isFixedCountryCode` (`firestore.rules`), em `COUNTRY_CENTROIDS` e em `scripts/gerar-cidades.mjs`.

### Mapa das Pólis (`/mapa-polis`)

Globo de pontos em canvas 2D, sem biblioteca (`src/components/map/PolisGlobe.tsx`; a matemática — projeção, pontilhado dos continentes, arcos, acerto de clique — é pura e testada em `src/utils/globe.ts`). Cada ponto é uma Pólis com pelo menos um membro (`usePolisPresence`: contagem agregada de `users` por `polisId`, sem baixar perfis). A Pólis é a **cidade**: o Conselheiro escolhe a cidade ao criá-la (`PolisCreateForm` + `CityPicker`; lista embutida em `src/data/cities.ts`, gerada por `scripts/gerar-cidades.mjs`, GeoNames CC BY 4.0, carregada sob demanda) e grava `cityName`/`lat`/`lng`; Pólis antigas são localizadas pelo botão "localizar" (`PolisLocation`). Sem coordenadas o ponto cai perto do centro do país (provisório). Selecionar uma Pólis abre o cartão (`PolisCard`, `usePolisCard`). Linhas por projeto em comum (17/12/2026): duas Pólis se ligam quando membros delas estão num mesmo Projeto ativo/planejado — a API recalcula só quando um projeto ou a Pólis de um membro muda e guarda só pares de ids e contagens em `map_project_links/current` (`useMapEffects` escuta o documento por `onSnapshot` e `projectLinkEffects` em `src/utils/mapFx.ts` desenha: linha ciano permanente, as 12 mais fortes; sem a regra publicada, cai em `GET /api/polis/project-links` uma vez). Efeitos no globo (pulso de missão concluída, linha de desafio entre Pólis) vêm de `map_pulses`/`map_connections` (`useMapEffects`), escritos só pelo servidor (`TYTO.club-API`, que também espelha os duelos — módulo incorporado de `TYTO-duel`); a atividade da org no GitHub acende a Pólis do autor via `map_code_events` (webhook na API, login pelo `githubUrl` do perfil; commit = tique ciano, PR = farol violeta/âmbar, review = selo verde/arco, issue = faíscas, release = anel, sequência = chama, CI = tremor vermelho→verde) e Dracmas emitidos sobem como moedas via `map_emissions`; o motor é `src/utils/mapFx.ts` + `src/components/map/fx/`. Camada "Clientes por equipe": `map_clients` (o líder do projeto divulga cidade a cidade em `ProjectMapClients`; sem nome de cliente; criar = opt-in), lógica pura em `src/utils/mapTeams.ts` (cor da equipe, ponto repartido, `ignite` de cliente novo). Versão pública em `/mapa` (`MapaPublico.tsx`, sem login): só pontos e linhas entre eles (cidades com projeto em comum, 17/12/2026), vindos de `GET /api/public/mapa` da API, que arredonda para ~1° e deduplica **no servidor** (`coarsePoints`, `coarseLinks`: sem contagem e sem ligar ponto a ele mesmo); o site nunca recebe posição exata nem contagem. A máscara terra/mar é `src/data/landMask.ts`, gerada por `scripts/gerar-mascara-terrestre.mjs` a partir do Natural Earth — não edite à mão. **Conceito, fases e decisões em aberto: `docs/MAPA_DAS_POLIS.md`** (leia antes de mexer); regras em `.claude/rules/mapa-das-polis.md`; passo a passo na skill `evoluir-mapa`; revisor `mapa-reviewer`.

**Doar ao Pote Régio**: a ação só existe no mapa. Ao selecionar uma Pólis em `/mapa-polis`, `PotDonationPanel` (abaixo do `PolisCard`) oferece "Doar ao Pote de <país da Pólis>" — só para reino com Pote ou o do próprio membro (`kingdomAcceptsDonation`, mesma regra da API). Quem valida e grava é a `TYTO.club-API` (`POST /api/economy/pots/:cc/donations`, idempotente por `requestId`); o histórico (com nome de quem doou) vem de `GET` no mesmo caminho (`PotDonationHistory`). Não há botão de doação no painel de Dracmas nem reinos na lista de "Enviar Dracmas" (decisão de 22/11/2026).

### Meus projetos (`/project-dashboard`)

Página de cada projeto do membro (20/12/2026, no lugar do antigo Dashboard de projetos), em abas: Visão geral, Entregas, Pessoas, Perspectiva, Atena, Clientes e Gestão (`src/pages/ProjectRoom.tsx`, componentes em `src/components/project-room/`, um `.css` por componente). Tudo vem do "retrato do projeto" da `TYTO.club-API` (`GET /api/gerente/projetos/:id/retrato`, `src/services/projectRoomService.ts`): saúde, progresso, mudanças da semana, entregas do ClickUp, pessoas, perspectiva em faixa (sem histórico mínimo = "insuficiente") e recomendações da Atena como código + números, traduzidas em `src/content/projectRoom.ts` (pt/en/es). A API decide o que cada papel vê (líder nunca vê "quem está parado"); a leitura é defensiva em `src/utils/projectRetrato.ts` (código desconhecido não aparece). A Atena só sugere e avisa. Clientes (`/api/projects/:id/clients`) são do projeto: o líder (ou admin) cadastra, a equipe vê e o Conselheiro do reino traz e acompanha os dele, sem aprovação (a API manda `canCreate`/`canEdit`); histórico de interações só em texto leve, anexo como link `https://` externo (`src/utils/projectClients.ts`). A aba Gestão (líder, sócio ou admin) reúne status, membros, métricas/IPT, ClickUp, logo, produtos, vendedores e clientes no mapa (`src/utils/projectManage.ts`). Com o ClickUp conectado, o líder vê ali as **propostas de missão** da Atena (`MissionProposalsPanel`, `GET/POST /api/gerente/projetos/:id/propostas`): digita o pote e a Atena cria a missão como sugeriu, com um botão (ou ajusta antes).

### Marcos dos projetos

O líder e o Conselho combinam marco, prazo e prêmio (02/01/2027): aba Marcos em Meus projetos (`ProjectMilestonesPanel`), seção Projetos em `/conselho`
(`RealmMilestonesPanel`, todos os projetos do reino, quem precisa de atenção primeiro) e fila do Rex em `/dominatium` → Aprovações
(`RexMilestonesQueue`, com as Colônias), em `src/components/milestones/`. O prêmio sai do Pote Régio: reservado quando os dois aceitam, aprovado pelo Rex e pago
ao líder técnico quando um Conselheiro confere. Quem decide permissão, situação e pagamento é a `TYTO.club-API` (`src/services/milestoneService.ts`; cada marco
vem com `actions`, o que o usuário pode fazer); `src/utils/projectMilestones.ts` só lê e ordena. Textos pt/en/es em `src/content/projectMilestones.ts`.

### Prêmio mensal de cargo

Conselheiro (200 Ð), Tribuno (100 Ð) e Rex (250 Ð) recebem do Pote Régio na virada do mês (02/01/2027): quem calcula, confere a ação do mês e paga é a
`TYTO.club-API` (`/api/office-prizes`, `src/services/officePrizeService.ts`). `OfficePrizeCard` (`src/components/office-prize/`) fica na Visão geral de
`/conselho` e `/tribuno` e no Mandato de `/dominatium`; `OfficePrizeHistory` (aberto a todo membro) aparece também na doação do mapa. Leitura e escolha da
mensagem em `src/utils/officePrize.ts`, textos pt/en/es em `src/content/officePrize.ts`. Regra: ADMINISTRACAO_REINO.md Art. 13º. Votação nova
precisa entrar na tabela `ROUTE_ACTS` da API para contar como ação do cargo.

### Produtos (`/produtos`)

Página pública (sem login) com o catálogo dos produtos da TYTO, no visual das páginas públicas (`SiteNav`, tokens `tyto-*`). A lista é estática em `src/data/products.ts` (texto para quem está de fora: sem nome de repositório nem detalhe de infraestrutura); agrupamento, contagem e validação de link são puros em `src/utils/products.ts`. Produto novo = uma entrada em `PRODUCTS`. Abaixo do catálogo fixo vem "Feito pelos projetos": produtos que o líder de cada projeto cadastra na aba **Gestão** de Meus projetos (`ProjectProductsPanel`, `src/services/projectProductService.ts`) e marca como públicos; a página lê `GET /api/public/produtos` (sem login) e, se a API falhar, só essa seção some. Quem pode cadastrar (líder, sócio ou admin; o card mostra quem cadastrou e quem editou) e o que vira público decide a `TYTO.club-API` (`project_products`); `src/utils/projectProducts.ts` só converte o formulário e lê a resposta.

### O que é a TYTO (`/sobre`)

Página pública (sem login) que explica a TYTO para quem chega: missões, XP e patentes, Dracmas, projetos, Pólis/reinos e governo eleito, para quem é, o que não é e como entrar (`/candidatura`). Quem abre `/` sem conta vai ao `/login` (decisão de 05/12/2026; de 04/12 a 05/12 ia para cá), que tem o botão "O que é a TYTO?"; está também no `SiteNav`. Textos pt/en/es em `src/content/about.ts` (idioma do navegador), sem número cravado: quantidade e nomes das patentes vêm de `CLAN_TIERS` (`src/utils/about.ts`, testado).

### App mobile (`/app`)

Página de download do app Android, só para quem está logado (`src/pages/AppDownload.tsx`). A versão vem de `GET /api/app/update` e o arquivo de `GET /api/app/update/apk-link` (link assinado, pedido na hora do clique) da `TYTO.club-API` — o repositório do app é privado e o token fica no servidor; o site nunca guarda o link. Leitura da resposta e checagem do link (`https` apenas) são puras em `src/utils/appDownload.ts`.

### Avatar opcional (`src/components/avatar/`)

O membro pode montar um avatar no "Editar Perfil" (botão "Montar avatar"): uma **pessoa de corpo inteiro, de frente, em traço de anime** (contorno, olhos grandes com brilho, cabelo em mechas, sombra cel; não é personagem de fantasia), com tipo de corpo, tom de pele, cabelo, barba, roupa de cima e de baixo (com cor), calçado, acessório e insígnia. Sem avatar aparece a foto e, sem foto, as iniciais (`MemberAvatar` decide e mostra o busto — use-o em qualquer lista ou perfil novo; o corpo inteiro é `AvatarImage framing="full"`, no editor e no `MemberDetailModal`). O desenho é SVG em camadas no navegador: cada camada é um arquivo em `public/avatar/v2/` (viewBox `0 0 400 800`, cabeça ampliada a partir do pescoço, `<g id="layer">`, cabelo com `back`/`front`, usados via `<use>`; roupa e calçado têm um arquivo por tipo de corpo), gerado por `scripts/gerar-avatares.mjs` — não edite à mão; cores são variáveis CSS (`--avatar-skin`, `--avatar-hair`, `--avatar-top`, `--avatar-bottom`), sem arquivo. Animação simples de respiração (`.avatar-idle` em `base.scss`, respeita `prefers-reduced-motion`). A `TYTO.club-API` (`/api/avatar`) guarda só o JSON (um id por encaixe) e decide o que está liberado pela patente; `src/utils/avatar.ts` tem ordem das camadas, paletas e caminhos (pura, testada). Id novo entra na API (`src/domain/avatar.ts`), no gerador e aqui juntos. Listas pedem em lote (`useMemberAvatars`, uma requisição por leva). **Pintura por IA** (opcional, desligada): as mesmas escolhas desenhadas com camadas pintadas geradas por IA e recortadas por `scripts/avatar-anime/recortar.py`, ligadas por `src/data/avatarAnimeManifest.json` (`enabled`), tingidas no navegador; cenário animado em `AvatarScene` — ver `docs/AVATAR_ANIME.md`.

### Pet do membro (`src/modules/pets`, `/pet`)

O membro copia o prompt da TYTO (texto em `content.ts`, pt/en/es, botão "Copiar"), cola na IA de imagem **dele** junto com a
descrição do personagem e traz a imagem de volta: a TYTO não chama IA nenhuma. O site tira o fundo liso (`sheet.ts`, puro e
testado), usa o mesmo recorte em todos os quadros, monta a folha (células 192 × 208, WebP ≤ 650 KB — `normalize.ts`, só canvas),
mostra a prévia do loop (`PetLoop`, troca `background-position`; parado com `prefers-reduced-motion`) e envia para
`/api/pets` (`api.ts`). Quem guarda, valida tipo/tamanho e decide a revisão (`PET_REVIEW_REQUIRED`) é a API; pet pendente só o dono vê.
Estilo: um `.css` por componente. Ainda não aparece no perfil, na navbar nem no app.

### i18n

`src/hooks/useTranslation.tsx` provides a `LanguageProvider`/`useTranslation` pair resolving `pt`/`en` from the user's `locale` field (fallback: browser language, default `en`). Strings live in `src/config/locales.ts`.

### Sounds (`src/audio/`)

Efeitos sonoros sintetizados com a Web Audio API (sem arquivos). `soundManager.ts` é o motor (singleton; `AudioContext` só nasce no primeiro som, depois de um gesto do usuário); **desligado por padrão**, configurável em `/configuracoes` (ligar, volume, sons de interface e **silenciar cada som individualmente** — `mutedSounds`; a regra de quem toca é a função pura `isSoundAllowed` em `src/audio/rules.ts`). Os sons são "pacotes" (`packs/`): cada evento (`SoundName` em `types.ts`) é uma receita sintetizada **ou** `{ url }` para um arquivo em `public/sounds/` — trocar o pacote não mexe em nenhuma tela. As telas só chamam `playSound('success')` (ou `useSound().play`). `SoundProvider` (em `main.tsx`) liga hover/clique em `button`/`a[href]`/etc. e abre/fecha de overlays `.fixed.inset-0` (modais) globalmente; um overlay com `data-sound-silent` (ex.: o de `AlertModalProvider`, que toca o próprio som por tipo) é ignorado.

### Plano de fundo do membro (`/configuracoes`)

`BackgroundPicker` deixa o membro escolher o fundo das páginas: cor sólida (`src/data/backgrounds.ts`) ou uma imagem do próprio aparelho (a galeria de imagens do site saiu em 18/12/2026; quem tinha uma escolhida volta ao fundo do tema), com "Escurecer" (véu 0–90%). A escolha vai para a conta pela `TYTO.club-API` (`PUT /api/users/me/background`, `src/services/userBackgroundService.ts`; a API valida e grava `users/{uid}.background`) e volta pelo `onSnapshot` de `App.tsx`, que aplica com `useUserBackground` (`data-user-bg` + `--user-bg-*` no `<html>`; CSS no fim de `src/styles/base.scss`, vale em `body` e `.bg-neon-abyss` e vence o salão do Tema Medieval). A imagem do aparelho **nunca sai do navegador**: é redimensionada/regravada em canvas e fica no IndexedDB (`src/services/deviceBackgroundStore.ts`); a conta guarda só `kind: 'device'`, e em outro aparelho sem a imagem vale o fundo do tema. Lógica pura e testada em `src/utils/userBackground.ts`.

### Tutoriais e tours (`/tutoriais`)

O botão "Ver tutoriais" de `/configuracoes` leva a `/tutoriais` (`src/pages/Tutoriais.tsx`): grade de cards, um por
tutorial. O primeiro (`overview`) abre o guia geral de 11 passos (`TutorialModal`, `src/data/tutorial.ts`); os outros
navegam para a tela da funcionalidade com `?tour=<id>` e o `TutorialTourRunner` (montado em `App.tsx`, Driver.js, o
mesmo visual `tyto-tour` do onboarding) roda o tour e tira o parâmetro da URL. Estrutura em `src/data/tutorials.ts`
(`TUTORIALS`: rota, passos, alvo `data-tutorial="..."` no elemento da tela), textos pt/en/es em
`src/content/tutorials.ts`, regras puras em `src/utils/tutorials.ts`. `click: true` faz o "Próximo" clicar no alvo só
para ABRIR formulário ou modal (nunca confirmar: o tour não envia Dracmas nem aceita missão); `action: 'open-profile'`
abre o editor de perfil pelo `useOnboarding` (no celular a foto fica dentro do menu). Passo sem alvo visível aparece
centralizado. Não grava nada (sem "tutorial visto"). Tutorial novo = entrada em `TUTORIALS` + `data-tutorial` nas telas
+ texto nos três idiomas (`src/utils/tutorials.test.ts` confere); mexeu numa tela com `data-tutorial`, mantenha o atributo.
`/configuracoes#tutorial` (link antigo) redireciona para `/tutoriais`.

### Efeito de missão concluída

Ao finalizar um contrato no Domus (`ActiveContracts`; o botão do modal da missão ou o do cartão), `playMissionCompleteFx` (`src/components/MissionCompleteFx.ts`, camada `fixed` própria) toca anéis de onda de choque na cor do tema, faíscas e uma tremidinha leve do modal (só missão grande), e depois as moedas Ð voam até o saldo (`data-fx="wallet-balance"` no `EconomyPanel`), que pulsa a cada uma. Sem confete (decisão de 29/12/2026). Missão pequena usa a versão enxuta; limiares e matemática em `src/utils/missionCompleteFx.ts` (testado). Com "reduzir movimento" cai no aviso de antes. O pulso do mapa (`drawPulse`) não mudou: halo/anéis simples.

### Modais: rolagem e trava da página

Todo modal é um overlay `fixed inset-0` (que captura cliques). `src/styles/base.scss` faz esse overlay rolar sozinho quando o conteúdo é maior que a tela (`overflow-y: auto` + `margin-block: auto` nos filhos, para não cortar o topo), e `ModalScrollLock` (`src/hooks/useModalScrollLock.tsx`, em `main.tsx`) observa o DOM e trava a rolagem da página (`overflow: hidden` em `html`/`body`, com compensação da barra de rolagem) enquanto houver algum. Modais novos não precisam de nada especial — só usar `fixed inset-0`. Fundos decorativos fixos devem ter `pointer-events-none`, senão contam como modal e travam a página.

### Visual style

Dark "cyberpunk" theme used consistently across pages: near-black backgrounds (`#020617`/`#05000d`), semi-transparent bordered cards (`bg-white/[0.03] border-white/10`), violet/cyan/emerald/rose accent colors, uppercase tracked-letter-spacing labels, `font-black` headings.

**Temas** (`src/config/themes.ts`, escolhidos em `/configuracoes`, aplicados por `useTheme` como `data-theme` no `<html>`): as famílias do Tailwind `slate/gray/zinc/neutral/stone`, `cyan/sky/teal/indigo`, `violet`, `purple`, `white`, `black` e `tyto-*` leem variáveis `--pal-*` (`src/config/themePalettes.ts`, testado) — o padrão é o hex do estilo Command, e um tema sobrescreve tons em `THEME_PALETTE_OVERRIDES` (hoje só o Medieval). Por isso **não use hex cravado** (`bg-[#0a0a0c]`, `text-[#8C04EC]`) em tela nova: use a classe da família (`bg-slate-950`, `text-tyto-violet`), senão a cor não troca com o tema. Em SCSS, opacidade em cor de destaque é `a($c-cyan, 0.4)`, não `rgba()`. O que não é cor (fundo do castelo, títulos em Cinzel, painéis HUD) fica no bloco "Tema Medieval nas telas" de `src/styles/base.scss`. Cores de estado (emerald/amber/rose/red) são fixas em todos os temas.

**Barra do topo no Medieval** (18/12/2026): em `/configuracoes`, com o Tema Medieval, o membro escolhe a Navbar: Ferro forjado (padrão; página aberta em brasa) ou Brasão e estandarte (barra de pedra, página aberta vira estandarte com a coruja); o estilo Madeira foi removido (26/12/2026). Fica só no navegador (`tyto:medieval-nav`, `data-medieval-nav` no `<html>`, via `useTheme`); estilos em `src/components/navbars.css`, lógica pura em `src/utils/medievalNav.ts`. A página aberta é o link com `aria-current="page"` (`isActiveNavPath`): link novo na Navbar leva `{...current('/rota')}`.

**Bandeiras dos projetos no Domus** (18/12/2026, no lugar do "Bem-vindo"): `ProjectBanners` mostra os projetos em que o membro está (`project_stats.members`, até 6 + "mais N"), com a logo do projeto (`project_stats.logoUrl`, só `https://`, o líder define em `/configuracoes` → "Logos dos seus projetos" (`ProjectLogoEditor`, um por projeto que lidera)) ou as iniciais. No Medieval são estandartes (vermelho = líder, azul = sócio, verde = colaborador); nos outros temas, círculos com borda metálica. Sem projeto, volta o "Bem-vindo". Lógica pura em `src/utils/projectBanners.ts`.

**Valores em Dracmas** usam `font-dracma` (token `fonts.dracma` do tema → `--font-dracma`: Oxanium, futurista e com algarismos de largura fixa; Cinzel no Medieval), nunca `font-mono`. O jeito padrão é `<DracmaAmount>` (`src/components/dracmas/`), que mostra o número e a moeda de ouro `<DrachmaCoin size>` (SVG com relevo e brilho; sem serrilhado nem escovado abaixo de 28 px) no lugar do símbolo Ð em texto; ícone de moeda avulso também usa `<DrachmaCoin>`, não o `Coins` do lucide; texto solto com `formatDracmas()` em destaque leva a classe `font-dracma`.

## Harness (`.claude/`)

`rules/` (instruções por caminho: `escala-de-patentes`, `modais-e-layout`, `mapa-das-polis`, `remocao-de-conta`), `agents/site-reviewer.md` e `agents/mapa-reviewer.md`, `skills/evoluir-mapa` (como evoluir o mapa), (revisor — use depois de mexer em constants, services, `firestore.rules` ou telas), `skills/verificar-visual` (sobe emuladores + Vite, entra com usuário de teste, captura desktop/celular e reporta erros — **use antes de dar uma tela por pronta**; scripts versionados em `scripts/`). Hooks: `gate-testes.sh` (`tsc -b` + `npm test` antes de commit/push; libera com aviso sem `node_modules`), `bloquear-segredos.py` (barra commit com segredo ou e-mail pessoal — o repositório pode ficar público; teste: `python3 .claude/hooks/test_bloquear_segredos.py`) e `require-skill-author.py`.

## Note on root-level docs

There are many pre-existing `*.md` files at the repo root (`DOCUMENTATION.md`, `FLOWS.md`, `ARCHITECTURE_SUMMARY.md`, `HOOKS_GUIDE.md`, etc.). Some describe an earlier/aspirational architecture (e.g. a Next.js `app/api/` layout and a `server/` directory) that no longer matches the current code — verify against actual source before relying on them.
