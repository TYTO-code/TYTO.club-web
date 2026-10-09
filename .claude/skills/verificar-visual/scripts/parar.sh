#!/usr/bin/env bash
# Derruba o que iniciar.sh subiu (por PID, nunca por nome de processo).
TMP="${TMPDIR:-/tmp}/tyto-visual"
for n in vite emu; do
  [ -f "$TMP/$n.pid" ] && kill "$(cat "$TMP/$n.pid")" 2>/dev/null; rm -f "$TMP/$n.pid"
done
echo parado
