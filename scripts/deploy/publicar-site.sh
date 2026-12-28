#!/usr/bin/env bash
# Publica o site (club.tytocode.com.br) sem GitHub Actions.
#
# Faz o mesmo que .github/workflows/deploy-site.yml: testes, build com as VITE_* de produção,
# conferência do dist (CSP, API no bundle, nada sensível), marcador com o SHA, envio para a
# Hostinger e conferência de que o site no ar é o build novo.
#
# Uso:
#   scripts/deploy/publicar-site.sh build    [arquivo-env]   # testes + build + conferência (dist/ pronto)
#   scripts/deploy/publicar-site.sh enviar                   # envia dist/ por FTPS (precisa de lftp)
#   scripts/deploy/publicar-site.sh enviar-hostinger         # envia dist/ pela URL de upload da Hostinger
#   scripts/deploy/publicar-site.sh conferir                 # confere que o site no ar é o dist/ atual
#   scripts/deploy/publicar-site.sh tudo     [arquivo-env]   # build + enviar + conferir
#
# arquivo-env (padrão .env.production.local, ignorado pelo git) traz as VITE_* de produção:
#   VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID,
#   VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID, VITE_FIREBASE_APP_ID,
#   VITE_API_URL (https://), e opcionais VITE_FIREBASE_APPCHECK_SITE_KEY, VITE_BRIDGE_URL.
#   Nenhuma é segredo (vão no bundle). Os valores atuais podem ser lidos do próprio site no ar.
#
# Envio por FTPS (credenciais da conta FTP do hPanel, só por variável de ambiente, nunca em arquivo):
#   HOSTINGER_FTP_HOST, HOSTINGER_FTP_USER, HOSTINGER_FTP_PASSWORD
#   HOSTINGER_FTP_DIR (padrão domains/tytocode.com.br/public_html/club/)
#
# Sem FTP (`enviar-hostinger`): gere uma URL de upload temporária da Hostinger para tytocode.com.br
# (API ou conector, operação hosting_files_generate-upload-url) e exporte, sem gravar em arquivo:
#   HOSTINGER_UPLOAD_URL (campo url), HOSTINGER_AUTH_KEY (auth_key), HOSTINGER_REST_AUTH_KEY (rest_auth_key)
# A rede precisa alcançar o host dessa URL (hoje srv1897-files.hstgr.io).
#
# Para reverter: `git checkout <commit bom>` e rode build + envio de novo.
# Obs.: a CDN da Hostinger recomprime PNGs, então imagens no ar podem diferir em bytes do dist/.
set -euo pipefail

BASE_URL="${SITE_URL:-https://club.tytocode.com.br}"
RAIZ="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$RAIZ"

obrigatorias=(VITE_FIREBASE_API_KEY VITE_FIREBASE_AUTH_DOMAIN VITE_FIREBASE_PROJECT_ID
  VITE_FIREBASE_STORAGE_BUCKET VITE_FIREBASE_MESSAGING_SENDER_ID VITE_FIREBASE_APP_ID VITE_API_URL)

carregar_env() {
  local arq="${1:-.env.production.local}"
  [ -f "$arq" ] || { echo "erro: não achei $arq (VITE_* de produção)"; exit 1; }
  set -a; # shellcheck disable=SC1090
  . "$arq"; set +a
  local faltando=""
  for v in "${obrigatorias[@]}"; do [ -n "${!v:-}" ] || faltando="$faltando $v"; done
  [ -z "$faltando" ] || { echo "erro: faltam$faltando em $arq"; exit 1; }
  case "$VITE_API_URL" in https://*) ;; *) echo "erro: VITE_API_URL precisa ser https://"; exit 1 ;; esac
}

build() {
  carregar_env "${1:-}"
  [ -z "$(git status --porcelain -- src public security index.html package.json package-lock.json)" ] \
    || { echo "erro: há mudanças não commitadas no código; publique só o que está na main"; exit 1; }
  npm ci
  npm test
  npm run build
  conferir_dist
  git rev-parse HEAD > dist/deploy-marker.txt
  echo "build pronto: $(cat dist/deploy-marker.txt) ($(du -sh dist | cut -f1), $(find dist -type f | wc -l) arquivos)"
}

conferir_dist() {
  test -f dist/index.html
  test -f dist/.htaccess || { echo "erro: dist/.htaccess não foi gerado"; exit 1; }
  grep -q "Content-Security-Policy" dist/.htaccess
  local origem
  origem=$(printf '%s' "$VITE_API_URL" | sed -E 's#^(https://[^/]+).*#\1#')
  grep -rqF "$origem" dist/assets || { echo "erro: VITE_API_URL não entrou no bundle"; exit 1; }
  grep -qF "$origem" dist/.htaccess || { echo "erro: VITE_API_URL não entrou na CSP"; exit 1; }
  local achados
  achados=$(find dist \( -name '*.map' -o -name '.env*' -o -name '.git*' -o -name 'node_modules' \) -print)
  [ -z "$achados" ] || { echo "erro: arquivos que não podem ir para produção:"; echo "$achados"; exit 1; }
}

enviar() {
  : "${HOSTINGER_FTP_HOST:?defina HOSTINGER_FTP_HOST}" "${HOSTINGER_FTP_USER:?}" "${HOSTINGER_FTP_PASSWORD:?}"
  local dir="${HOSTINGER_FTP_DIR:-domains/tytocode.com.br/public_html/club/}"
  command -v lftp >/dev/null || { echo "erro: instale lftp (apt install lftp / brew install lftp)"; exit 1; }
  test -f dist/deploy-marker.txt || { echo "erro: rode o build antes"; exit 1; }
  # Sem --delete: assets antigos ficam (abas abertas com o index antigo continuam funcionando).
  # O marcador e o index.html vão por último, para o site só "virar" quando tudo já subiu.
  LFTP_PASSWORD="$HOSTINGER_FTP_PASSWORD" lftp -u "$HOSTINGER_FTP_USER" --env-password "$HOSTINGER_FTP_HOST" <<EOF
set ftp:ssl-force true
set ssl:verify-certificate yes
mirror --reverse --only-newer --parallel=4 \
  --exclude-glob .git* --exclude-glob .env* --exclude-glob *.map \
  --exclude-glob index.html --exclude-glob deploy-marker.txt \
  dist/ $dir
put -O $dir dist/index.html
put -O $dir dist/deploy-marker.txt
bye
EOF
}

enviar_hostinger() {
  : "${HOSTINGER_UPLOAD_URL:?defina HOSTINGER_UPLOAD_URL}" "${HOSTINGER_AUTH_KEY:?}" "${HOSTINGER_REST_AUTH_KEY:?}"
  test -f dist/deploy-marker.txt || { echo "erro: rode o build antes"; exit 1; }
  export -f subir_arquivo
  (
    cd dist
    find . -type f ! -name index.html ! -name .htaccess ! -name deploy-marker.txt -print0 |
      xargs -0 -P 4 -I{} bash -c 'subir_arquivo "$1"' _ {} ||
      { echo "erro: envio incompleto; index.html não foi trocado"; exit 1; }
    for f in .htaccess index.html deploy-marker.txt; do subir_arquivo "$f"; done
    echo "enviados $(find . -type f | wc -l) arquivos"
  )
}

# Upload retomável (TUS) de um arquivo do dist/ para public_html/club/.
subir_arquivo() {
  local f="${1#./}" size url c tentativa
  local h=(-H "X-Auth: $HOSTINGER_AUTH_KEY" -H "X-Auth-Rest: $HOSTINGER_REST_AUTH_KEY" -H "Tus-Resumable: 1.0.0")
  size=$(wc -c <"$f" | tr -d ' ')
  url="$HOSTINGER_UPLOAD_URL/club/${f// /%20}?override=true"
  for tentativa in 1 2 3; do
    c=$(curl -s -m 180 -o /dev/null -w '%{http_code}' -X POST "$url" "${h[@]}" -H "Upload-Length: $size" -H "Upload-Offset: 0")
    if [ "$c" = 201 ]; then
      c=$(curl -s -m 300 -o /dev/null -w '%{http_code}' -X PATCH "$url" "${h[@]}" \
        -H "Content-Type: application/offset+octet-stream" -H "Upload-Offset: 0" --data-binary "@$f")
      [ "$c" = 204 ] && return 0
    fi
    sleep 2
  done
  echo "falhou: $f (HTTP $c)"; return 1
}

conferir() {
  test -f dist/index.html || { echo "erro: sem dist/ para comparar"; exit 1; }
  local esperado code a c
  esperado=$(cat dist/deploy-marker.txt 2>/dev/null || git rev-parse HEAD)
  sleep "${ESPERA:-3}"
  echo "marcador no ar: $(curl -s "$BASE_URL/deploy-marker.txt?t=$(date +%s)" | head -c 45)"
  echo "esperado:       $esperado"
  code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/"); echo "HTTP / → $code"; [ "$code" = 200 ]
  curl -sI "$BASE_URL/" | grep -qi '^content-security-policy:' || { echo "erro: sem CSP no ar"; exit 1; }
  code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/hierarquia"); echo "HTTP /hierarquia → $code"; [ "$code" = 200 ]
  curl -s -H 'Cache-Control: no-cache' "$BASE_URL/?v=$esperado" -o /tmp/ao-vivo.html
  for a in $(grep -oE 'assets/[^"]+\.(js|css)' dist/index.html | sort -u); do
    grep -q "$a" /tmp/ao-vivo.html || { echo "erro: o site no ar NÃO usa $a (versão antiga? pasta errada?)"; exit 1; }
    c=$(curl -s -o /dev/null -w '%{http_code}' "$BASE_URL/$a"); [ "$c" = 200 ] || { echo "erro: $a → HTTP $c"; exit 1; }
    echo "ok $a"
  done
  echo "site no ar = build $esperado"
}

case "${1:-}" in
  build) build "${2:-}" ;;
  enviar) enviar ;;
  enviar-hostinger) enviar_hostinger ;;
  conferir) conferir ;;
  tudo) build "${2:-}"; enviar; ESPERA=8 conferir ;;
  *) sed -n '2,37p' "$0"; exit 1 ;;
esac
