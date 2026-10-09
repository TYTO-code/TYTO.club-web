#!/usr/bin/env bash
# Gate do harness: barra `git commit`/`git push` se o typecheck (tsc -b) ou os testes (Vitest) falharem.
# Sem node_modules libera com aviso. Contrato PreToolUse: imprime JSON allow/deny e sempre sai com 0.
set -uo pipefail
cd "${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"

if [ ! -d node_modules ]; then
  echo '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"allow","permissionDecisionReason":"Gate: sem node_modules nesta máquina — typecheck e testes pulados. Rode npx tsc -b e npm test antes de considerar a mudança segura."}}'
  exit 0
fi

LOG="$(mktemp)"
if npx tsc -b > "$LOG" 2>&1 && npm test --silent >> "$LOG" 2>&1; then
  echo '{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"allow"}}'
  rm -f "$LOG"; exit 0
fi

TAIL=$(tail -n 40 "$LOG" | sed 's/\\/\\\\/g; s/"/\\"/g' | tr '\n' ' ')
rm -f "$LOG"
cat <<EOT
{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"deny","permissionDecisionReason":"Gate: typecheck/testes falharam em TYTO.club — commit/push bloqueado. Últimas linhas: ${TAIL}"}}
EOT
exit 0
