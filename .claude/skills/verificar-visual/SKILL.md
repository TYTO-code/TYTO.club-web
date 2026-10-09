---
name: verificar-visual
description: Verifica uma tela do site de verdade — sobe emuladores do Firebase e o Vite, entra com um usuário de teste, abre as rotas em desktop e celular, tira screenshots e reporta erros de console e rolagem horizontal. Use depois de mexer em página, modal, navbar ou qualquer layout, antes de dizer que "está pronto".
author: Dayvid Santana
created: 2026-10-09
---

# Verificação visual

`npm run build` e `npm test` não enxergam layout quebrado, modal que não abre nem estouro no celular.
Esta skill roda o site de verdade, contra emuladores locais (nunca o Firebase real), com scripts
versionados em `scripts/`.

Pré-requisitos: `firebase` (CLI, com Java para o emulador do Firestore), Chromium do Playwright em
`/opt/pw-browsers`, e o pacote `playwright-core` acessível via `NODE_PATH` (ex.: `npm i --prefix
$TMPDIR/pw playwright-core` e `NODE_PATH=$TMPDIR/pw/node_modules`).

1. **Subir** (da raiz do repositório): `bash .claude/skills/verificar-visual/scripts/iniciar.sh`.
   Liga Auth (9099) e Firestore (8080) com as `firestore.rules` do repositório, e o Vite na 5199 com
   `VITE_USE_FIREBASE_EMULATOR=true` (o site só aceita o emulador em modo dev).
2. **Capturar:**
   `NODE_PATH=... node .claude/skills/verificar-visual/scripts/capturar.cjs /rota1 /rota2 --out DIR`
   - cria (ou reaproveita) o usuário `teste@tyto.club` com `semear.cjs` — admin e conselheiro por padrão;
     para outro perfil rode antes `node scripts/semear.cjs --tier Escudeiro --xp 400 --no-admin --no-conselheiro`
     (e ajuste o e-mail com `--email`);
   - a API REST (`localhost:3001`) é **simulada**: chamadas de entrada já vêm com resposta vazia; para
     uma tela que lista dados passe `--mock mocks.json` (`{"/api/missions": [...]}` — o valor vira o
     `data` da resposta; se já tiver `success`, vai como está). Chamada sem mock aparece como
     `API sem mock` no relatório;
   - hosts externos são bloqueados (fonts, analytics) — a tela precisa funcionar sem eles;
   - saída: uma linha por rota e viewport (`ok` / `PROBLEMA`), erros de página e de console, e o
     caminho do PNG. Código de saída 2 se houver problema.
3. **Olhe os PNGs** (Read mostra imagem). O script acha estouro horizontal e erro; só você acha
   "feio", texto cortado, contraste, tradução faltando. Para estados que exigem clique (modal, aba),
   escreva um script curto ao lado, reaproveitando o login de `capturar.cjs`.
4. **Parar:** `bash .claude/skills/verificar-visual/scripts/parar.sh` (mata por PID).

Seed de dados no Firestore: `semear.cjs` mostra como gravar documentos pela REST do emulador com
`Authorization: Bearer owner` (ignora as regras). Para testar as regras, entre como usuário comum e
confira que a leitura/escrita é negada.

Armadilhas já vistas: navegar com chamada de entrada em voo gera "Failed to fetch" falso (o script
espera 2 s após o login); o CORS do mock precisa liberar `Authorization` (já liberado); `pkill -f` pode
matar o próprio shell — use os PID files.
