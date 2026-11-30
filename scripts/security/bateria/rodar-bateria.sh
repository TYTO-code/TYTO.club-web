#!/usr/bin/env bash
# Bateria de invasão — parte GENÉRICA (serve para qualquer repositório da TYTO):
#   1. segredos (arquivos versionados + histórico do git)
#   2. dependências com vulnerabilidade conhecida (npm / pip / maven, detectado pelo repositório)
#   3. revisão estática com regras locais (semgrep-tyto.yml)
#   4. regras do Firestore com "allow ... if true" (se houver firestore.rules)
# Os testes de AUTORIZAÇÃO (ataques de verdade) são específicos de cada sistema e ficam no próprio
# repositório — ver docs/seguranca/BATERIA_DE_INVASAO.md §4.
#
# Uso: scripts/security/bateria/rodar-bateria.sh <repo> [pasta de saída]
# Só lê o repositório e consulta bancos públicos de vulnerabilidade; não ataca nenhum sistema.
set -uo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "${1:?informe o caminho do repositório}" && pwd)"
NOME="$(basename "$REPO")"
SAIDA="${2:-$PWD/relatorio-bateria/$NOME}"
mkdir -p "$SAIDA"
RESUMO="$SAIDA/resumo.md"
echo "# Bateria — $NOME ($(date -u +%Y-%m-%dT%H:%MZ), commit $(git -C "$REPO" rev-parse --short HEAD))" > "$RESUMO"

etapa() { echo; echo "== $1"; echo -e "\n## $1\n" >> "$RESUMO"; }
registra() { echo "$1" | tee -a "$RESUMO"; }

etapa "1. Segredos"
BATERIA_SAIDA="$SAIDA/segredos.json" node "$AQUI/varrer-segredos.mjs" "$REPO" --historico > "$SAIDA/segredos.txt" 2>&1
registra "- $(tail -n 1 "$SAIDA/segredos.txt") Detalhe (mascarado): segredos.txt"

etapa "2. Dependências"
if [ -f "$REPO/package-lock.json" ]; then
  (cd "$REPO" && npm audit --json > "$SAIDA/npm-audit.json" 2>/dev/null)
  node -e '
    const j = require(process.argv[1]); const v = j.metadata?.vulnerabilities ?? {};
    const prod = Object.values(j.vulnerabilities ?? {}).filter(x => !x.isDirect || true);
    console.log(`- npm audit: crítica ${v.critical ?? 0}, alta ${v.high ?? 0}, moderada ${v.moderate ?? 0}, baixa ${v.low ?? 0}`);
    for (const [nome, x] of Object.entries(j.vulnerabilities ?? {})) if (["critical","high"].includes(x.severity))
      console.log(`  - ${x.severity.toUpperCase()} ${nome} ${x.range} — ${[].concat(x.via).map(y => typeof y === "string" ? y : y.title).join("; ")} (correção: ${x.fixAvailable ? (x.fixAvailable === true ? "npm audit fix" : `atualizar ${x.fixAvailable.name}@${x.fixAvailable.version}${x.fixAvailable.isSemVerMajor ? " (major)" : ""}`) : "sem correção publicada"})`);
  ' "$SAIDA/npm-audit.json" | tee -a "$RESUMO"
  (cd "$REPO" && npm audit --omit=dev --json > "$SAIDA/npm-audit-prod.json" 2>/dev/null)
  node -e 'const v=require(process.argv[1]).metadata?.vulnerabilities??{};console.log(`- só dependências de produção (--omit=dev): crítica ${v.critical??0}, alta ${v.high??0}, moderada ${v.moderate??0}`)' "$SAIDA/npm-audit-prod.json" | tee -a "$RESUMO"
fi
if ls "$REPO"/requirements*.txt "$REPO"/pyproject.toml >/dev/null 2>&1; then
  if command -v pip-audit >/dev/null; then
    if [ -f "$REPO/pyproject.toml" ]; then ALVO_PY="$REPO"; else ALVO_PY="-r $REPO/requirements.txt"; fi
    pip-audit $ALVO_PY --format json -o "$SAIDA/pip-audit.json" > "$SAIDA/pip-audit.txt" 2>&1
    registra "- pip-audit: $(tail -n 1 "$SAIDA/pip-audit.txt")"
  else
    registra "- Python: pip-audit não instalado (pip install pip-audit) — PULADO"
  fi
fi
if [ -f "$REPO/pom.xml" ]; then
  registra "- Maven: rode \`mvn org.owasp:dependency-check-maven:check\` (baixa a base NVD, demora) ou ative o Dependabot — não automatizado aqui"
fi

etapa "3. Revisão estática (semgrep, regras locais)"
if command -v semgrep >/dev/null; then
  semgrep --config "$AQUI/semgrep-tyto.yml" --metrics=off --quiet --json \
    --exclude node_modules --exclude dist --exclude '*.test.*' --exclude tests --exclude scripts/security \
    "$REPO" > "$SAIDA/semgrep.json" 2>/dev/null
  node -e '
    const j = require(process.argv[1]); const por = {};
    for (const r of j.results) (por[r.check_id.replace(/^.*\./, "")] ??= []).push(`${r.path.replace(process.argv[2] + "/", "")}:${r.start.line}`);
    console.log(`- ${j.results.length} ponto(s) para revisar`);
    for (const [id, l] of Object.entries(por)) console.log(`  - ${id} (${l.length}): ${l.slice(0, 6).join(", ")}${l.length > 6 ? ", …" : ""}`);
  ' "$SAIDA/semgrep.json" "$REPO" | tee -a "$RESUMO"
else
  registra "- semgrep não instalado (pip install semgrep) — PULADO"
fi

etapa "4. Regras do Firestore"
if [ -f "$REPO/firestore.rules" ]; then
  ABERTAS=$(grep -nE "allow [a-z, ]+: *if +true" "$REPO/firestore.rules" || true)
  registra "- regras 'if true': $( [ -n "$ABERTAS" ] && echo "$ABERTAS" | wc -l || echo 0) (cada uma precisa de justificativa no comentário)"
  [ -n "$ABERTAS" ] && echo "$ABERTAS" | sed 's/^/  - linha /' | tee -a "$RESUMO"
  registra "- ataques às regras: firebase emulators:exec --only auth,firestore --project demo-tyto \"node scripts/security/bateria/ataques-firestore.mjs\""
else
  registra "- sem firestore.rules — PULADO"
fi

echo; echo "Resumo: $RESUMO"
