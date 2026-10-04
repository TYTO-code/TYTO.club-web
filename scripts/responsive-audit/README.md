# Auditoria de responsividade

Loga com um usuário de teste nos emuladores do Firebase, percorre todas as rotas em vários
tamanhos de tela e aponta (1) rolagem horizontal da página, (2) elementos que passam da borda da
tela e (3) conteúdo cortado por `overflow: hidden`. A API REST é simulada (dados de exemplo).

```bash
# 1. emuladores (Auth + Firestore) com a config deste diretório
firebase emulators:start --config scripts/responsive-audit/firebase.emu.json --only auth,firestore --project demo-tyto &

# 2. dev server apontando para os emuladores
VITE_USE_FIREBASE_EMULATOR=true VITE_FIREBASE_API_KEY=x VITE_FIREBASE_AUTH_DOMAIN=demo-tyto.firebaseapp.com \
  VITE_FIREBASE_PROJECT_ID=demo-tyto VITE_FIREBASE_APP_ID=x npx vite --port 5199 --host 127.0.0.1 &

# 3. usuário de teste (teste@tyto.club / senha1234) e auditoria
node scripts/responsive-audit/seed.cjs
npm i --no-save playwright-core            # usa o Chromium já instalado (PLAYWRIGHT_BROWSERS_PATH)
VIEWS=320x640,375x740,768x1024,1280x800 node scripts/responsive-audit/audit.cjs            # só relatório
node scripts/responsive-audit/audit.cjs "/,/members" shots                                  # + screenshots (375 e 768)
```

Falsos positivos conhecidos: brilhos decorativos dentro de seções com `overflow-hidden` e os
rótulos `sr-only` da navbar (cortados de propósito).
