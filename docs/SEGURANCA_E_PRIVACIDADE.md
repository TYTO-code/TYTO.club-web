# Segurança de conexão e privacidade do TYTO.club

Levantamento feito em 28/09/2026. O objetivo é aplicar o máximo de proteção de forma automática: o membro não
configura nada.

## 1. Inventário

### Hospedagem
- `club.tytocode.com.br` resolve para `82.25.72.241` e `2a02:4780:13:1997::…`, faixas da **Hostinger**
  (servidor LiteSpeed, compatível com `.htaccess`).
- **Não há CDN na frente do club**: não aparece nenhum IP da Cloudflare, e o domínio resolve para um único IP.
  O `tytocode.com.br` (landing) resolve para vários IPs da Hostinger, o que sugere o CDN da própria Hostinger.
- O repositório não tinha nenhuma configuração de hospedagem. O `firebase.json` só cobre regras e índices do
  Firestore. Por isso o redirecionamento de HTTPS, o fallback de SPA e os cabeçalhos dependiam de um `.htaccess`
  feito à mão (se existir) no servidor.

### Serviços que o navegador do membro acessa
| Origem | Para quê | Situação |
|---|---|---|
| `identitytoolkit.googleapis.com`, `securetoken.googleapis.com`, `www.googleapis.com` | Firebase Auth | necessário |
| `apis.google.com` + `https://<authDomain>` | login com Google (popup + iframe do Firebase) | necessário |
| `firestore.googleapis.com` | Firestore | necessário |
| `VITE_API_URL` | TYTO.club-API (inclui Duelos e e-mail desde 2026-10 — `TYTO-duel`/`TYTO-email` não rodam mais separados) | necessário |
| `github.com/shadcn.png` | avatar padrão do perfil | **removido**: vazava o IP de quem abria o perfil para o GitHub |
| URLs de foto de perfil digitadas pelo membro | foto | ver "Decisões pendentes" |

**Sem analytics.** O Firebase Analytics era configurado (`measurementId`), mas `getAnalytics()` nunca era chamado.
Tirei o `measurementId` da configuração. Não há Google Analytics, Tag Manager, Sentry, Hotjar, Clarity nem pixel de
terceiros. Não há fontes externas: as fontes vêm do próprio bundle.

O antigo `src/api/clickup/tasks/route.ts` (que lia `VITE_CLICKUP_API_TOKEN` e chamaria o ClickUp direto do
navegador, expondo o token) foi removido. A integração com o ClickUp agora passa só pela TYTO.club-API, que guarda o
token cifrado (ver `docs/CLICKUP_MISSOES.md` na TYTO.club-API).

### Onde o IP do membro é capturado
- **`POST /api/email/password-reset`** (módulo de e-mail, hoje dentro da `TYTO.club-API` — era o `TYTO-email`
  separado quando este levantamento foi feito): guardava um SHA-256 truncado do IP e do e-mail em
  `mail_rate/{hash}`, sem sal e sem expiração. Um IPv4 sem sal se reverte por força bruta (são só 2³² valores),
  então na prática o IP ficava guardado para sempre. **Corrigido** (ver seção 2) — a correção veio junto na
  migração para o monólito.
- **Resto da `TYTO.club-API`** (incluindo Duelos): nenhum código lê `req.ip` nem `X-Forwarded-For` fora da rota
  acima, e não há logger de requisições (morgan etc.).
- **Fora do código**: logs de acesso da Hostinger, logs de requisição do Cloud Run/Cloud Functions (campo
  `httpRequest.remoteIp`) e logs da Railway. Ver o checklist.

## 2. O que foi feito no código

### TYTO.club
- **`security/headers.ts` + plugin no `vite.config.ts`**: todo `npm run build` gera `dist/.htaccess` com:
  - redirecionamento 301 de HTTP para HTTPS (também respeita `X-Forwarded-Proto`, para funcionar atrás de CDN);
  - fallback de SPA (rotas como `/duelos` caem no `index.html`);
  - `Strict-Transport-Security: max-age=31536000; includeSubDomains`, **sem `preload`** por enquanto (ver 3.3);
  - uma **Content-Security-Policy** restritiva. O `connect-src` é montado a partir das variáveis `VITE_*_URL`, então
    só as origens que o bundle de fato chama ficam liberadas. Também inclui `frame-ancestors 'none'`,
    `object-src 'none'`, `base-uri 'self'`, `form-action 'self'` e `upgrade-insecure-requests`;
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin`;
  - `Permissions-Policy` negando câmera, microfone, geolocalização, pagamento, USB, sensores e Topics API;
  - `Cross-Origin-Opener-Policy: same-origin-allow-popups`, que protege a janela sem quebrar o popup do login com
    Google;
  - `index.html` sem cache, para que uma CSP nova valha no próximo acesso.
- **Por que `strict-origin` e não `no-referrer`**: a restrição da API key do Firebase por site (checklist 3.4)
  confere o cabeçalho `Referer`. Com `no-referrer`, o login deixaria de funcionar. `strict-origin` envia só
  `https://club.tytocode.com.br/`, nunca o caminho da página, e nada quando a navegação sai de HTTPS para HTTP.
- **Firebase App Check (opcional)**: `src/services/firebase.ts` liga o App Check com reCAPTCHA Enterprise quando
  `VITE_FIREBASE_APPCHECK_SITE_KEY` está definida, e a CSP libera os domínios do reCAPTCHA só nesse caso. Sem a
  variável, nada muda.
- O avatar padrão agora é local (`/logocirculo2.png`).
- **Teste feito**: com a CSP gerada aplicada, `/login` e `/hierarquia` renderizam sem nenhuma violação de CSP no
  Chromium. **Não testado aqui**: o login com Google e as leituras do Firestore, porque exigem um projeto Firebase
  real. Teste os dois no primeiro deploy (seção 4).

### TYTO-email (módulo de e-mail, hoje dentro da TYTO.club-API)
- A chave de rate limit do reset de senha agora é um **HMAC-SHA256 com o segredo `RATE_LIMIT_PEPPER`**, então
  `mail_rate` não guarda nada que permita recuperar o IP ou o e-mail.
- Cada documento de `mail_rate` ganha `expiresAt`, usado pela política de TTL do Firestore para apagar a chave
  depois que a janela de 1 hora acaba.
- O IP nunca é gravado em claro nem enviado para log.

## 3. Checklist manual

### 3.1 Deploy do TYTO.club (Hostinger)
1. No ambiente de build, defina as variáveis de produção (`VITE_API_URL`,
   `VITE_FIREBASE_*`) **antes** do `npm run build`. A CSP é calculada a partir delas: se
   uma URL faltar, o navegador bloqueia as chamadas para aquele serviço.
2. Envie o conteúdo de `dist/` **incluindo o `.htaccess`**. Arquivos que começam com ponto costumam ficar ocultos
   no gerenciador de arquivos e em alguns clientes FTP. Se o servidor já tinha um `.htaccess` feito à mão, compare
   antes de sobrescrever.
3. hPanel da Hostinger: confirme que o SSL do `club.tytocode.com.br` está ativo (seção de SSL do site). O
   redirecionamento para HTTPS já vem do `.htaccess`.
4. **TLS mínimo 1.2 / 1.3**: não encontrei na Hostinger um ajuste documentado de versão mínima de TLS para
   hospedagem compartilhada. Confirme com o suporte. Se não houver, o caminho é a Cloudflare (3.2), onde esse
   ajuste existe.

### 3.2 Colocar a Cloudflare na frente (TLS mínimo, ECH e esconder o IP da origem)
Recomendado, porque é o único jeito de ter ECH e controle de versão de TLS nesta hospedagem:
1. Crie a conta na Cloudflare e adicione o domínio `tytocode.com.br`. Ela importa os registros DNS; confira se
   todos vieram (club, www, duelos, registros de e-mail do Resend, MX).
2. Registro.br → domínio `tytocode.com.br` → servidores DNS → troque pelos dois nameservers que a Cloudflare
   indicar. A propagação pode levar horas.
3. Na Cloudflare, deixe o registro do `club` como **Proxied** (nuvem laranja).
4. **SSL/TLS → Overview**: modo **Full (strict)**. A Hostinger já tem certificado válido, e qualquer modo abaixo
   deste deixa o trecho Cloudflare → Hostinger sem verificação.
5. **SSL/TLS → Edge Certificates**:
   - **Always Use HTTPS**: ligado;
   - **Minimum TLS Version**: 1.2;
   - **TLS 1.3**: ligado;
   - **HSTS**: deixe desligado aqui. O `.htaccess` já envia o cabeçalho, e configurar nos dois lugares só cria
     divergência.
6. **ECH (Encrypted Client Hello)**: a Cloudflare suporta ECH na borda. Procure a opção de Encrypted ClientHello
   no painel da zona (em SSL/TLS). Se ela não aparecer para o seu plano, o ECH é controlado pela própria
   Cloudflare e pode já estar ativo ou não estar disponível; o teste da seção 4 mostra o estado real.
7. Com a Cloudflare na frente, o IP que chega à Hostinger passa a ser o da Cloudflare. Os logs de acesso da
   Hostinger deixam de ter o IP do membro, e o IP real só fica na Cloudflare (sujeito à retenção de logs dela).

### 3.3 HSTS preload (só depois de validar)
O `includeSubDomains` do club vale para `*.club.tytocode.com.br`. A lista de preload exige o cabeçalho no domínio
raiz (`tytocode.com.br`) com `includeSubDomains; preload` e **max-age de pelo menos 1 ano**, e aplica HTTPS
obrigatório a **todos** os subdomínios de `tytocode.com.br` em todos os navegadores. Sair da lista leva meses.
1. Confirme que todo subdomínio que existe hoje responde em HTTPS com certificado válido (club, www, duelos e
   qualquer outro, inclusive os internos).
2. Deixe o HSTS sem preload rodando por algumas semanas sem nenhum problema.
3. Adicione `preload` ao cabeçalho do **domínio raiz** (site `TYTO.code`) e troque o valor em
   `security/headers.ts` deste repo.
4. Envie o domínio em https://hstspreload.org.

### 3.4 Firebase e Google Cloud
1. **Domínios autorizados** — Firebase Console → Authentication → Settings → Authorized domains: deixe só
   `club.tytocode.com.br`, o `<projeto>.firebaseapp.com` (usado pelo iframe do login) e `localhost` se for usar em
   dev. Remova o resto.
2. **Proteção contra enumeração de e-mail** — Firebase Console → Authentication → Settings → User actions: ative
   *Email enumeration protection*.
3. **Restrição da API key** — Google Cloud Console → APIs & Services → Credentials → a *Browser key* criada pelo
   Firebase:
   - Application restrictions: **Websites**, com `https://club.tytocode.com.br/*` (e `http://localhost:5173/*` se
     usar em dev);
   - API restrictions: só as APIs que o app usa (Identity Toolkit, Token Service, Cloud Firestore e, se ligar o
     App Check, Firebase App Check e reCAPTCHA Enterprise).
4. **App Check**:
   1. Google Cloud Console → Security → reCAPTCHA: crie uma chave de site do tipo **Website** para
      `club.tytocode.com.br`.
   2. Firebase Console → App Check → Apps: registre o app web com **reCAPTCHA Enterprise** e essa chave.
   3. Defina `VITE_FIREBASE_APPCHECK_SITE_KEY` no build e publique.
   4. Firebase Console → App Check → APIs: acompanhe as métricas por alguns dias. Quando quase todo o tráfego
      aparecer como verificado, clique em **Enforce** para o Cloud Firestore (e para o Authentication, se a opção
      estiver disponível no projeto).
   5. O Admin SDK (TYTO.club-API, que inclui Duelos e e-mail) não passa pelo App Check, então o backend continua
      funcionando.
5. **Analytics** — Firebase Console → Project settings → Integrations → Google Analytics: se aparecer vinculado,
   desvincule. O código não usa.
6. **TTL do rate limit de e-mail** — Google Cloud Console → Firestore → Time-to-live: crie a política para a
   coleção `mail_rate`, campo `expiresAt`.
7. **Segredo do rate limit de e-mail**: `RATE_LIMIT_PEPPER` (valor aleatório longo, ex. `openssl rand -hex 32`),
   hoje como variável de ambiente na `TYTO.club-API` na Railway — não é mais `firebase functions:secrets:set`
   (esse passo valia quando o e-mail era `TYTO-email`, uma Cloud Function à parte; ver `docs/DEPLOY.md`).
8. **Logs com IP** — o passo de "Cloud Run/`emailApi`" valia só enquanto o e-mail era uma Cloud Function; hoje a
   rota `/api/email/password-reset` é só mais uma rota da `TYTO.club-API` na Railway, e os logs de acesso dela
   caem no mesmo lugar do resto da API (ver item 9).
9. **Outros logs de acesso** — Hostinger e Railway guardam logs de acesso com IP. Verifique no painel de cada uma a
   retenção e se é possível reduzi-la ou desligar o log de acesso.

### 3.5 Cookies e tokens
O app não cria cookies. O Firebase Auth web guarda a sessão (ID token de 1 hora e refresh token) no **IndexedDB**
do navegador, e as chamadas à API usam o ID token no cabeçalho `Authorization`. Por isso `Secure`, `HttpOnly` e
`SameSite` não se aplicam: não há cookie de sessão. O que protege esse token é a CSP, que bloqueia script de
terceiros e injeção. Ter um cookie `HttpOnly` exigiria trocar a arquitetura para *session cookies* do Firebase
emitidos pelo backend. É possível, mas é uma mudança grande de login e da API, não um ajuste de configuração.

## 4. Como testar
| Item | Como testar | Esperado |
|---|---|---|
| Cabeçalhos | https://securityheaders.com/?q=club.tytocode.com.br | nota A (A+ depois do preload) |
| CSP | DevTools → Console, navegando pelo app logado (login com Google, perfil, duelos, economia) | nenhum `Refused to …` |
| HTTPS | `curl -sI http://club.tytocode.com.br/duelos` | `301` com `Location: https://…/duelos` |
| HSTS | `curl -sI https://club.tytocode.com.br/ \| grep -i strict` | `max-age=31536000; includeSubDomains` |
| TLS | https://www.ssllabs.com/ssltest/analyze.html?d=club.tytocode.com.br | sem TLS 1.0/1.1, TLS 1.3 presente, nota A ou A+ |
| ECH | abrir https://crypto.cloudflare.com/cdn-cgi/trace num navegador com ECH ativo (Chrome ou Firefox recentes, com DNS over HTTPS ligado) | linha `sni=encrypted`. Isso prova que o navegador usa ECH com a Cloudflare; para o club, confira depois da migração da 3.2 |
| Preload | https://hstspreload.org/?domain=tytocode.com.br | elegível, depois de 3.3 |
| App Check | Firebase Console → App Check → APIs → métricas | tráfego majoritariamente verificado antes do Enforce |
| TTL | Firestore → `mail_rate` um dia depois de um reset de senha | documento apagado |

## 5. Limites (o que isto não resolve)
- **ECH esconde o nome do site acessado (SNI), não o IP de destino.** Quem observa a rede ainda vê que o membro se
  conectou a um IP da Cloudflare, só não vê qual site daquele IP. O DNS também precisa ser cifrado (DNS over HTTPS)
  para o nome não vazar na consulta de DNS; isso depende do navegador ou do sistema do membro.
- **Nada disto protege contra monitoramento dentro da máquina do usuário.** Malware, extensões de navegador,
  software de monitoramento corporativo, certificado raiz instalado por empresa ou escola (que permite
  inspecionar TLS) e alguém com acesso físico ao aparelho enxergam tudo o que o navegador enxerga.
- **HTTPS e HSTS protegem o transporte, não o que os servidores fazem com os dados.** Hostinger, Cloudflare,
  Google/Firebase e Railway ainda recebem e processam requisições; o que ficou fora do nosso controle está nos
  logs e na retenção de cada provedor.
- **O HSTS só vale depois da primeira visita**, a não ser que o domínio entre na lista de preload.
- **App Check com reCAPTCHA Enterprise envia sinais do navegador ao Google** para avaliar o risco. É uma troca:
  mais proteção contra abuso da API, menos privacidade frente ao Google.
- **`style-src 'unsafe-inline'`**: necessário porque o `react-hot-toast` injeta `<style>` em runtime. Scripts
  continuam sem `unsafe-inline`.

## 6. Decisões pendentes

> **17/11/2026 — bateria de invasão**: a primeira execução do procedimento padrão
> ([`seguranca/BATERIA_DE_INVASAO.md`](seguranca/BATERIA_DE_INVASAO.md)) mostrou que as pendências de
> `project_stats`, `missions` e `user_missions` abaixo, encadeadas com `POST /api/missions/contracts/:id/complete`,
> criam XP e Dracmas do nada (CRÍTICO), e achou outras novas (Tribuno emitindo Dracmas sem Ledger, voto
> popular que grava o resultado…). Relatório: [`seguranca/relatorios/2026-11-17-site-e-api.md`](seguranca/relatorios/2026-11-17-site-e-api.md).
- **Foto de perfil por URL externa**: o perfil aceita uma URL digitada pelo membro, e por isso a CSP libera
  `img-src https:`. Quem abre o perfil de outro membro faz o navegador buscar essa URL, e o dono do servidor vê o
  IP de quem viu o perfil (é assim que funciona um pixel de rastreamento). Aceitar só upload (já suportado, vira
  `data:`) permitiria fechar o `img-src` em `'self' data: blob:` mais o domínio de avatar do Google.
- **Regras do Firestore**:
  - **[RESOLVIDO 13/10/2026]** `marketplaceListings` (update restrito às transições que a tela realmente faz) e
    `missionWatchers` (só `arrayUnion` do próprio uid) — já corrigidos em commits anteriores a este.
  - **[RESOLVIDO 13/10/2026 — ver abaixo]** `users/{uid}` e `public_users/{uid}`: o dono podia gravar `tier`,
    `dracmas`, `admin`, `conselheiro`, `dominatium`, `tribuno`, `duxVecturium`, `role`, `saldo`,
    `clickupUserId`, `xp`, `level`, `countryCode`, `polisId`, `accountType` e `suspended` no próprio documento, e
    criar a própria conta já com qualquer um desses campos. Este era o achado do laudo da Guarda Pretoriana
    (03/07/2026, "Relatório de Vulnerabilidades", A01:2025 Broken Access Control — PoC: alterar `name`+`tier` de
    qualquer `users/{id}` via update parcial no canal de escrita do Firebase); a varredura feita para confirmá-lo
    achou os demais campos (a lista antiga era uma *blocklist* dos óbvios, não uma *allowlist*). Corrigido
    trocando as duas listas por *allowlist* (`selfEditableUserFields`/`allowedUserCreateFields` em
    `firestore.rules`) — só os campos que as telas de fato gravam continuam graváveis pelo dono; qualquer campo
    novo, existente ou não previsto fica negado por padrão até entrar na lista. Teste de regressão (ataques
    barrados + edições legítimas continuam passando): `scripts/security/verificar-controle-acesso.mjs`. De
    quebra, achamos e corrigimos um bug separado (não era de segurança): `suspendedTransitionOk()` lançava erro de
    avaliação para qualquer membro sem o campo `suspended` (a maioria), derrubando até a edição do próprio nome.
  - **PENDENTE** `users/{userId}` ainda pode ser **lido** por qualquer usuário logado, incluindo e-mail,
    `discordId`, `whatsapp` e dados de suspensão de outros membros, e a coleção inteira pode ser listada. Existe
    `public_users` para a visão pública; restringir a leitura de `users` ao próprio dono e aos admins exige antes
    revisar as telas/serviços que hoje leem `users` de terceiros direto do cliente (rosters de Conselheiro/Rex em
    `conselhoImpeachmentService.ts`, `nationalLoanService.ts`, `electionService.ts`, `dominatiumCaseService.ts`,
    `fomentoRegioService.ts`), para não quebrá-los.
  - **PENDENTE (achado novo, fora do laudo)** `project_stats/{id}`: `allow create` aceita que qualquer usuário
    autenticado se autodeclare `members: {próprioUid: 'leader'}` no mesmo write que cria o documento — não há
    nenhuma fonte no Firestore que confirme a liderança antes da criação (o app de fato usa isso para a
    criação tardia de `project_stats` de projetos conhecidos, ver `ProjectDashboard.tsx`). Na prática, qualquer
    membro pode "virar líder" de um `statsId` inventado e, a partir daí, criar missões públicas com `rewardXp`/
    `rewardDracmas` arbitrários nesse projeto (a regra de `missions` só confere `getProjectRole` do projeto que o
    próprio atacante acabou de forjar). Corrigir exige decidir como a liderança de projeto passa a ter uma fonte
    de verdade no Firestore (hoje só existe em `src/config/projectCodex.ts`, um arquivo do bundle do cliente, sem
    valor de segurança) — não deu para resolver dentro desta mudança sem arriscar quebrar a criação tardia de
    `project_stats` dos projetos legítimos.
    **Atualização 28/11/2026 (bateria de invasão, achado C1):** a criação de `project_stats` continua aberta, mas
    deixou de pagar: `missions` e `user_missions` não aceitam mais escrita do cliente (só a API cria missão,
    aceita e conclui contrato) e a API só paga missão com pool financiado no Ledger (`MISSION:{id}`), nunca o
    criador e, em missão de projeto, o XP do Tier do projeto (que só admin grava). Um projeto forjado hoje só
    permite gastar os próprios Dracmas num pool que outra pessoa conclui por 50 XP (Tier 1).
  - **CORRIGIDO 28/11/2026 (bateria de invasão, A1 e A2):** o Tribuno não credita mais carteira pelo cliente
    (Investimento Local é `POST /api/polis/:polisId/investments` na API, com débito do orçamento e Ledger), e no
    voto popular o eleitor grava só a própria cédula (`status`/`resolution` só admin). Regressão em
    `scripts/security/verificar-controle-acesso.mjs` e, na API, `npm run e2e:dracmas-bateria`.
  - **Menores, ainda pendentes**: `ledger_meta/counter` aceita escrita de qualquer usuário autenticado (só um
    contador monotônico, comentário já assume o risco); `marketplacePurchases` aceita `create`
    com `status` já `'COMPLETED'` declarado pelo próprio cliente, sem checagem server-side.
