# Deploy completo da plataforma TYTO — passo a passo

Este guia leva do zero a tudo no ar, na ordem em que as peças dependem umas das outras. Cada passo diz **o que
fazer, como conferir e o que fazer se falhar**.

> **Leia antes.** Foi escrito a partir do código e dos READMEs de cada repositório. **Nenhum deploy foi executado
> por quem escreveu** (o ambiente de desenvolvimento não alcança Hostinger, Railway nem o Firebase de produção).
> Comandos e variáveis foram conferidos no código; nomes de botões e limites das plataformas mudam — confira na
> documentação delas quando divergir. O que **não** está coberto: os repositórios `Hefesto-*` e `Maetro-Agent`
> (outro projeto).

## 1. Mapa: o que existe e onde roda

| Peça | Repositório | Tecnologia | Onde roda (hoje) | Fala com |
|---|---|---|---|---|
| **Site** | `TYTO.club` | React + Vite (estático) | Hostinger (LiteSpeed/Apache, `.htaccess`) | Firebase, API, Ponte |
| **API** | `TYTO.club-API` | Node 20 + Express | Railway (ou outro host Node) | Firestore, Resend, Mercúrio, ClickUp |
| **Atena** (bot) | `Athena-Oracle-Bot` | Python 3.12 + discord.py | Railway/Render (Docker) | Discord, Firestore (leitura), Postgres |
| **Ponte Discord** | `tyto-discord-bridge` | Node ≥ 22.12 | Railway | Discord, Firebase Auth |
| **Mercúrio** (leads) | `Mercurio` | Python 3.11 + FastAPI + Postgres | Railway | Postgres, Receita Federal |
| **Dados/Auth** | — | Firebase (Auth + Firestore) | Google | — |

> `TYTO-duel` (Duelos), `TYTO-email` (e-mail) e `Elections-Services` (Eleições) continuam existindo como
> repositórios mas foram incorporados ao `TYTO.club-API` (`/api/duels`, `/api/email`, `/api/eleicoes` — ver
> CLAUDE.md da API) e **não rodam mais separados** (decisão "mono-serviço por ora", 2026-10) — por isso não
> aparecem como peças implantadas na tabela acima.

```
 navegador ─► Site (Hostinger) ─► Firebase Auth / Firestore (regras!)
     │            ├─► TYTO.club-API ─► Firestore ─► (Mercúrio API ─► Postgres ◄─ coletor)
     │            │                 └─► Resend (e-mail)
     │            └─► Ponte Discord ─► Discord
 Atena (bot) ─► Discord ; lê Firestore (somente leitura) ; Postgres próprio
```

## 2. Ordem de publicação (e por quê)

1. **Firebase** (projeto, Auth, regras e índices) — tudo depende dele.
2. **Mercúrio** — a API precisa de URL e chave dele (sem elas, só as rotas de leads respondem 503).
3. **TYTO.club-API** (já inclui Duelos, e-mail e Eleições).
4. **Ponte Discord** — o site precisa da URL para compilar.
5. **Site** (por último dos serviços: o `build` embute as URLs e a política de segurança).
6. **Atena** — independente; pode ir em paralelo a partir do passo 2.
7. **Migração de patentes** dos dados (com tudo já no ar) e **testes de fumaça**.

Regra de ouro: **mudança de schema ou de regras vai antes de quem as usa** (banco → serviço → site).

## 3. Segredos e chaves (gere uma vez, guarde num gerenciador de senhas — nunca no repositório)

| Segredo | Gerar com | Vai em |
|---|---|---|
| Chave de serviço do Mercúrio | `openssl rand -base64 32` | `MERCURIO_SERVICE_KEY` no Mercúrio **e** na API (a mesma) |
| Chave do cofre do Mercúrio | `python -m leadgen_core gerar-chave` (no Mercúrio) | `MERCURIO_CHAVE_COFRE` (API e coletor do Mercúrio) |
| Senhas dos logins do Mercúrio (3) | `openssl rand -base64 24` | `SENHA_USUARIO_API/HARNESS/LEITURA` |
| Chave AES do ClickUp | `openssl rand -base64 32` | `CLICKUP_ENCRYPTION_KEY` (API) |
| Chave interna da Atena | `openssl rand -hex 32` | `ATHENA_SERVICE_KEY` (API; protege `/api/internal/*`) |
| Segredo do webhook ClickUp (Atena) | `openssl rand -hex 32` | `ORACULO_CLICKUP_WEBHOOK_SECRET` |
| Chave da API do Resend | painel do Resend | `RESEND_API_KEY` (API) |
| Pepper do rate limit de e-mail | `openssl rand -hex 32` | `RATE_LIMIT_PEPPER` (API) |
| Conta de serviço **de escrita** do Firebase | Console → Contas de serviço | API — inclui Duelos, e-mail e Eleições (`FIREBASE_*`) |
| Conta de serviço **somente leitura** | IAM → papel `roles/datastore.viewer` | Atena |

> `VITE_*` vai para o navegador de todo mundo. Nunca ponha segredo de verdade em variável `VITE_*`.

## 4. Passo 1 — Firebase

1. **Projeto**: use o projeto Firebase de produção (o mesmo `VITE_FIREBASE_PROJECT_ID` do site).
2. **Auth**: ative o provedor Google (e e-mail/senha, se usado). Em *Domínios autorizados* adicione o domínio do
   site e o de `EMAIL_APP_URL` da API.
3. **Firestore**: crie o banco na região que for usar.
4. **Regras e índices** (a partir do repositório `TYTO.club`, com `firebase login` feito):
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes --project <id-do-projeto>
   ```
   Estas regras aceitam os nomes novos **e** os antigos de patente, então são seguras antes ou depois da migração.
   **Publique-as antes do site novo**: sem elas, o cadastro de conta nova com patente `Neófito` é negado e
   Mestre de Armas, Desafiante Legionário e Senhor da Guerra→Omni não publicam serviço no Marketplace.
5. **Contas de serviço**: gere a chave **de escrita** (API, incluindo Duelos, e-mail e Eleições) e a **somente
   leitura** (Atena).
6. **Conferir**: no Console, *Firestore → Regras* mostra a data do deploy; *Índices* sem "criando".
7. **TTL do rate limit de e-mail** — Console do Google Cloud → Firestore → *Time-to-live*, coleção `mail_rate`,
   campo `expiresAt` (sem ela, cada chave de rate limit fica para sempre em vez de expirar depois de 1h).

## 5. Passo 2 — Mercúrio (leads)

Siga **`docs/RAILWAY.md` do repositório `Mercurio`** (Postgres, API, coletor sob demanda, variáveis). Ao fim você
terá: a **URL interna/pública da API do Mercúrio** (→ `MERCURIO_API_URL`), a **chave de serviço** e a URL do banco
de **leitura** (→ `MERCURIO_DATABASE_URL` da API da TYTO). Migrações vão com `preparar-banco` no pre-deploy.

## 6. Passo 3 — TYTO.club-API

Repositório `TYTO.club-API`. Em um serviço Railway ligado ao repositório:

- **Build**: `npm install` (o `start` roda TypeScript via `tsx`; não há build separado de produção).
- **Start**: `npm start`.
- **Variáveis**:

  | Variável | Valor |
  |---|---|
  | `PORT` | a Railway define |
  | `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | da conta de serviço **de escrita** (a chave privada com `\n` literais) |
  | `CORS_ORIGIN`, `FRONTEND_URL` | o domínio do site (ex.: `https://club.tytocode.com.br`) |
  | `PUBLIC_API_URL` | a URL pública https desta API (webhook do ClickUp) |
  | `CLICKUP_ENCRYPTION_KEY` | chave AES gerada acima |
  | `ATHENA_SERVICE_KEY` | chave interna gerada acima |
  | `MERCURIO_API_URL`, `MERCURIO_SERVICE_KEY`, `MERCURIO_DATABASE_URL` | do passo do Mercúrio |
  | `LOAN_AUTOCOLLECT_ENABLED` / `_INTERVAL_HOURS` | `false` até decidirem ligar a cobrança automática |
  | `RESEND_API_KEY`, `RATE_LIMIT_PEPPER` | chaves de e-mail geradas acima |
  | `MAIL_FROM` | ex.: `TYTO.club <nao-responda@tyto.club>` |
  | `EMAIL_APP_URL` | URL pública do site (link nos e-mails) |
  | `NOTIFICATION_EMAILS_PER_HOUR` | opcional, padrão 10 |
  | `MAIL_SWEEP_ENABLED` / `_INTERVAL_MINUTES` | opcional — a varredura de e-mail vem **ligada** por padrão |

- **Conferir**:
  ```bash
  curl -s https://<api>/api/health          # 200
  npm test                                   # antes de publicar
  ```
  Logado no site como Conselheiro, a página `/leads` deve listar projetos (503 = falta variável do Mercúrio).
  No log do processo deve aparecer `[mail] Listeners de e-mail ativos.` — sem isso, nenhum e-mail de notificação/
  boas-vindas/suspensão sai (a API sobe mesmo assim, mas o e-mail fica mudo).
- **Agendador de seleções de lead** (20 dias): um *cron* diário que chama
  `POST /api/internal/leads/expirar-selecoes` com o cabeçalho `x-service-key: $ATHENA_SERVICE_KEY` (receita no
  `docs/RAILWAY.md` do Mercúrio, §5).
- Verifique o domínio `tyto.club` no **Resend** (registros DNS) antes de gerar a API key — sem isso, o envio falha
  e o e-mail fica em `retry`/`error` na fila (`mail` no Firestore).

## 7. Passo 4 — Ponte Discord

> Duelos, e-mail e Eleições de Tribuno/Conselho Régio não têm passo próprio aqui — são todos módulos da
> `TYTO.club-API` (passo 3), lendo o mesmo Firestore que ela já usa. Os repositórios `TYTO-duel`, `TYTO-email`
> e `Elections-Services` continuam existindo, mas foram desligados do deploy.

### 7.1 Ponte Discord
Build `npm run build`, start `npm start` (Node ≥ 22.12). **Uma instância só.** Variáveis: `DISCORD_TOKEN` (bot
**dedicado**, não o da Atena), `DISCORD_GUILD_ID`, `FIREBASE_PROJECT_ID`, `BRIDGE_ALLOWED_UIDS`, `ALLOWED_CHANNEL_IDS`,
`ALLOWED_ORIGINS` (domínio do site + a URL pública da ponte). URL → `VITE_BRIDGE_URL` (a política de segurança do
site já libera `https://` e `wss://` dela). Conferir no primeiro uso que a call chega a `voice.state: ready`
(a voz usa UDP de saída).

## 8. Passo 5 — Site (Hostinger)

**Caminho padrão: GitHub Actions** (`.github/workflows/deploy-site.yml`). Os valores ficam no GitHub, em
*Settings → Secrets and variables → Actions*:

- **Variables**: as 7 `VITE_*` obrigatórias (`VITE_FIREBASE_API_KEY`, `_AUTH_DOMAIN`, `_PROJECT_ID`,
  `_STORAGE_BUCKET`, `_MESSAGING_SENDER_ID`, `_APP_ID`, `VITE_API_URL` com `https://`) e, se usar,
  `VITE_FIREBASE_APPCHECK_SITE_KEY` e `VITE_BRIDGE_URL`. Não são segredo: vão no bundle.
- **Secrets**: `HOSTINGER_FTP_HOST`, `HOSTINGER_FTP_USER`, `HOSTINGER_FTP_PASSWORD` — de uma conta FTP criada no
  hPanel (*Arquivos → Contas FTP*) só para a pasta `public_html/club` (raiz de `club.tytocode.com.br`).
- Opcionais: `HOSTINGER_FTP_DIR` (padrão `domains/tytocode.com.br/public_html/club/`, a pasta do site vista da raiz da conta FTP), `HOSTINGER_FTP_PROTOCOL` (padrão `ftps`) e
  `HOSTINGER_AUTO_DEPLOY=false` para **não** publicar a cada merge (aí só por *Actions → deploy-site → Run
  workflow*). Com as variáveis e os segredos cadastrados, todo merge na `main` publica sozinho.

O workflow roda os testes, o build, confere que o `.htaccess` (CSP) saiu com a URL da API, guarda o `dist/` como
artefato por 30 dias (para reverter) e envia por FTP; no fim confere o site no ar (200, CSP presente, rota interna).
O envio só adiciona/atualiza arquivos e apaga os que ele mesmo subiu antes; arquivos antigos da pasta ficam.

**Caminho manual** (sem GitHub):

1. Crie o `.env` de produção a partir de `.env.example` com **todas** as URLs dos passos anteriores:
   `VITE_FIREBASE_*`, `VITE_API_URL`, `VITE_BRIDGE_URL` (opcional), `VITE_FIREBASE_APPCHECK_SITE_KEY` (opcional).
2. Antes de compilar:
   ```bash
   npm ci
   npm test
   node scripts/checar-patentes.mjs          # escala coerente nas 4 cópias + regras
   npm run build                             # tsc -b && vite build → dist/ (inclui dist/.htaccess)
   ```
3. Envie **todo o conteúdo de `dist/`** para a pasta pública do domínio na Hostinger — **inclusive o `.htaccess`**
   (arquivo oculto: sem ele não há HTTPS forçado, fallback do SPA nem cabeçalhos de segurança).
4. A política de segurança (CSP) é gerada das variáveis `VITE_*_URL`. Uma origem nova que o site chame **tem** de
   vir por uma delas (ou ser adicionada em `security/headers.ts`); senão o navegador bloqueia em produção.
5. **Conferir**: abrir o domínio (cadeado), criar uma conta de teste (entra como **Neófito**), recarregar uma
   rota interna (ex.: `/leads` — se der 404, o `.htaccess` não subiu), e ver o console do navegador sem erros de CSP.

## 9. Passo 6 — Atena (bot Discord)

Repositório `Athena-Oracle-Bot` (Docker, Python 3.12). Serviço Railway/Render com o `Dockerfile`; **Postgres** do
mesmo provedor.

- **Variáveis mínimas**: `ORACULO_ENV=production`, `ORACULO_DISCORD_TOKEN`, `ORACULO_DATABASE_URL`
  (`postgresql+asyncpg://…`), `ORACULO_CLICKUP_WEBHOOK_SECRET`; plataforma de membros: `ORACULO_FIREBASE_PROJECT_ID`
  + `ORACULO_FIREBASE_CREDENTIALS_JSON` (conta **somente leitura**); opcionais: Redis, SMTP, backup, Google.
- **Antes de subir**: `make verificar` (recusa configuração de produção incompleta) e `make migrate` (Alembic
  `upgrade head`; **uma só cabeça**).
- **No servidor Discord**: crie os **19 papéis** com os nomes exatos da escala (`Neófito` … `Omni`); o bot ignora
  emojis, acento e maiúsculas, mas o **nome** tem de existir. O papel do bot precisa estar **acima** deles.
- **Conferir**: `/health` do serviço (o `Dockerfile` já tem `HEALTHCHECK`) e o comando `/ajuda` no Discord
  (lista os comandos e o seu acesso); `/ranking` mostra o ranking por XP.

## 10. Passo 7 — Migração de patentes dos dados (única vez)

Os dados antigos no Firestore ainda podem ter nomes antigos (`Iniciante`, `Desafiante`, `Comandante de Linha`,
`Elite`, `Barão`, `Dominador`). Todos os serviços **leem** esses nomes (apelidos), então o sistema funciona antes da
migração; ela só limpa a base e permite remover os apelidos depois. **É irrevogável na prática: faça com cuidado.**

```bash
cd TYTO.club-API
# credenciais de ESCRITA no ambiente (FIREBASE_*), nunca num arquivo versionado
npm run migrar-patentes              # SIMULA (padrão): lista o que mudaria, não grava
# conferir a lista; só depois:
npm run migrar-patentes -- --apply   # grava
```

Garantias: nunca rebaixa ninguém (patente = a maior entre a do XP e a registrada) e nunca desconta XP. Faça
**backup/exportação do Firestore** antes (Console → Firestore → Importar/Exportar). Conferir depois: rodar a
simulação de novo (deve listar 0 mudanças) e rodar `node scripts/checar-patentes.mjs`.
*(Runbook completo: skill `migrar-patentes` no repositório da API.)*

## 11. Testes de fumaça (depois de tudo no ar)

| # | Teste | Esperado |
|---|---|---|
| 1 | Criar conta nova no site | entra como **Neófito**, 50 Ð, XP 0; e-mail de boas-vindas chega |
| 2 | Ver `/hierarquia` | 19 patentes, Escudeiro em 400 XP |
| 3 | Concluir uma missão | XP e Dracmas no extrato (passa pela API) |
| 4 | `/leads` como Conselheiro | projetos listados; "Executar agora" visível; faixa do coletor coerente |
| 5 | `/duelos` | lista carrega, criar um desafio funciona (Duelos incorporado à API) |
| 6 | Pedir redefinição de senha | e-mail chega (API + Resend) |
| 7 | `/eleicoes` | lista carrega (chama `/api/eleicoes` na TYTO.club-API, autenticado) |
| 8 | Botão Discord (quem estiver na lista) | conecta à ponte |
| 9 | `/ranking` no Discord e o papel de patente de um membro de teste | a mesma patente que o site mostra |
| 10 | Membro com patente alta publica serviço no Marketplace | permitido (Veterano ou acima) |

## 12. Reverter (se algo der errado)

- **Site**: reenvie o `dist/` anterior (guarde cada build em uma pasta datada).
- **Serviços Railway**: *Deployments → Redeploy* da versão anterior.
- **Regras do Firestore**: o Console mantém o histórico (*Regras → Histórico*) e permite restaurar a anterior.
- **Mercúrio**: migrações são aditivas (novas colunas/tabelas); reverter o código antigo continua funcionando com o
  banco novo.
- **Patentes**: não há "desfazer" da migração; por isso a simulação e o backup antes.

## 13. Pendências conhecidas (não bloqueiam o deploy)

- Nenhuma coleta rodou ainda com dados reais da Receita Federal nem com sites reais (Mercúrio): confira a primeira.
- Mercúrio: contato ainda pode ser revelado sem ter selecionado o lead antes.
- Regras do Firestore: a criação do próprio documento `users/{uid}` aceita `dracmas` e `xp` sem teto (só a
  patente é restrita); `public_users` já limita (`dracmas ≤ 50`, `xp = 0`). Vale restringir também em `users`.
- Cobrança automática de empréstimos (`LOAN_AUTOCOLLECT_ENABLED`) segue desligada por padrão.
- O `start` da API roda TypeScript via `tsx`; funciona, mas um build separado (`dist/`) seria mais enxuto.
- A API roda num único processo: os listeners de e-mail (`jobs/mailListeners.ts`) e a fila de entrega em memória
  não são compartilhados entre réplicas. Rodar mais de uma instância da API ao mesmo tempo duplicaria o
  processamento de e-mail (a notificação em si não duplica — `mail/{id}` tem id determinístico — mas cada réplica
  tentaria entregar o mesmo e-mail). Enquanto for um único processo, sem problema.
