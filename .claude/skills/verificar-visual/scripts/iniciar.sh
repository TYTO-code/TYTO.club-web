#!/usr/bin/env bash
# Sobe os emuladores (Auth + Firestore) e o Vite apontando para eles. Rode da raiz do repositório.
# Saída: PIDs em $TMPDIR/tyto-visual/*.pid (use parar.sh). Porta do site: 5199.
set -euo pipefail
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RAIZ="$(cd "$AQUI/../../../.." && pwd)"
TMP="${TMPDIR:-/tmp}/tyto-visual"; mkdir -p "$TMP"; cd "$RAIZ"

firebase emulators:start --only auth,firestore --project demo-tyto --config "$AQUI/emulador.json" \
  > "$TMP/emu.log" 2>&1 & echo $! > "$TMP/emu.pid"

VITE_USE_FIREBASE_EMULATOR=true VITE_FIREBASE_PROJECT_ID=demo-tyto VITE_FIREBASE_API_KEY=demo \
VITE_FIREBASE_AUTH_DOMAIN=demo-tyto.firebaseapp.com VITE_FIREBASE_APP_ID=demo \
VITE_FIREBASE_STORAGE_BUCKET=demo-tyto.appspot.com VITE_FIREBASE_MESSAGING_SENDER_ID=0 \
VITE_API_URL=http://localhost:3001 \
  npx vite --port 5199 --strictPort > "$TMP/vite.log" 2>&1 & echo $! > "$TMP/vite.pid"

for i in $(seq 1 60); do
  curl -fs http://127.0.0.1:8080 >/dev/null 2>&1 && curl -fs http://127.0.0.1:9099 >/dev/null 2>&1 && curl -fs http://localhost:5199 >/dev/null 2>&1 && { echo "pronto: site http://localhost:5199, emuladores 9099/8080"; exit 0; }
  sleep 1
done
echo "não subiu em 60s — veja $TMP/emu.log e $TMP/vite.log" >&2; exit 1
