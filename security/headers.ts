/**
 * Cabeçalhos de segurança do site, gerados no build a partir das variáveis
 * VITE_* — assim a Content-Security-Policy libera exatamente as origens que
 * o bundle vai chamar, e nada além disso.
 *
 * Hoje o site roda na Hostinger (LiteSpeed/Apache), por isso a saída é um
 * `.htaccess` em `dist/`. Ver docs/SEGURANCA_E_PRIVACIDADE.md.
 */

type Env = Record<string, string | undefined>;

/** Origem (esquema + host + porta) de uma URL, ou null se vazia/inválida. */
function origem(url: string | undefined): string | null {
  if (!url?.trim()) return null;
  try {
    return new URL(url.trim()).origin;
  } catch {
    return null;
  }
}

/**
 * Origem HTTP e a do WebSocket correspondente. `connect-src 'https://x'` NÃO
 * cobre `wss://x`: sem as duas, o navegador bloqueia o WebSocket da ponte.
 */
function origemComWebSocket(url: string | undefined): string[] {
  const http = origem(url);
  if (!http) return [];
  return [http, http.replace(/^http/, "ws")];
}

function lista(valores: (string | null | undefined)[]): string {
  return [...new Set(valores.filter((v): v is string => Boolean(v)))].join(" ");
}

export function contentSecurityPolicy(env: Env): string {
  const authDomain = env.VITE_FIREBASE_AUTH_DOMAIN?.trim();
  const appCheck = Boolean(env.VITE_FIREBASE_APPCHECK_SITE_KEY?.trim());

  const recaptchaScripts = appCheck
    ? ["https://www.google.com/recaptcha/", "https://www.gstatic.com/recaptcha/"]
    : [];
  const recaptchaFrames = appCheck
    ? ["https://www.google.com/recaptcha/", "https://recaptcha.google.com/recaptcha/"]
    : [];

  const diretivas: Record<string, string> = {
    "default-src": "'self'",
    // apis.google.com: o Firebase Auth carrega o gapi para o login com Google.
    "script-src": lista(["'self'", "https://apis.google.com", ...recaptchaScripts]),
    // 'unsafe-inline' só em estilos: react-hot-toast injeta <style> em runtime.
    // fonts.googleapis.com: o index.html carrega Chakra Petch / Cinzel / Hanken Grotesk / JetBrains Mono / Oxanium.
    "style-src": "'self' 'unsafe-inline' https://fonts.googleapis.com",
    // https: porque a foto de perfil aceita URL externa digitada pelo membro
    // (ver "Decisões pendentes" no doc). data:/blob: cobrem fotos enviadas.
    "img-src": "'self' data: blob: https:",
    "font-src": "'self' data: https://fonts.gstatic.com",
    // O áudio da ponte do Discord toca num <audio> ligado a um MediaStream.
    "media-src": "'self' blob: mediastream:",
    "connect-src": lista([
      "'self'",
      origem(env.VITE_API_URL),
      ...origemComWebSocket(env.VITE_BRIDGE_URL),
      "https://identitytoolkit.googleapis.com",
      "https://securetoken.googleapis.com",
      "https://www.googleapis.com",
      "https://firestore.googleapis.com",
      appCheck ? "https://content-firebaseappcheck.googleapis.com" : null,
      appCheck ? "https://www.google.com" : null,
    ]),
    // O Firebase Auth usa um iframe em https://<authDomain>/__/auth/iframe.
    // Players da página de Vídeos (URL montada pela TYTO.club-API, `src/utils/roleVideos.ts`):
    // youtube-nocookie (padrão), youtube.com (links antigos) e Vimeo.
    "frame-src": lista([
      authDomain ? `https://${authDomain}` : null,
      "https://www.youtube.com",
      "https://www.youtube-nocookie.com",
      "https://player.vimeo.com",
      ...recaptchaFrames,
    ]),
    "object-src": "'none'",
    "base-uri": "'self'",
    "form-action": "'self'",
    "frame-ancestors": "'none'",
    "upgrade-insecure-requests": "",
  };

  return Object.entries(diretivas)
    .map(([nome, valor]) => (valor ? `${nome} ${valor}` : nome))
    .join("; ");
}

export const PERMISSIONS_POLICY = [
  "accelerometer=()",
  "autoplay=()",
  "camera=()",
  "display-capture=()",
  "geolocation=()",
  "gyroscope=()",
  "magnetometer=()",
  // A ponte com o Discord usa o microfone: liberado só para o próprio site, nunca para iframes de terceiros.
  "microphone=(self)",
  "midi=()",
  "payment=()",
  "usb=()",
  "browsing-topics=()",
].join(", ");

/**
 * HSTS de 1 ano. `preload` fica de fora de propósito: só entra depois de
 * validar que TODOS os subdomínios de tytocode.com.br respondem em HTTPS
 * (ver checklist no doc). O preload não se desfaz rápido.
 */
export const HSTS = "max-age=31536000; includeSubDomains";

function aspas(valor: string): string {
  return `"${valor.replace(/"/g, '\\"')}"`;
}

/** `.htaccess` para Hostinger (LiteSpeed/Apache com mod_rewrite e mod_headers). */
export function htaccess(env: Env): string {
  const cabecalhos: [string, string][] = [
    ["Strict-Transport-Security", HSTS],
    ["Content-Security-Policy", contentSecurityPolicy(env)],
    ["X-Content-Type-Options", "nosniff"],
    ["X-Frame-Options", "DENY"],
    ["Referrer-Policy", "strict-origin"],
    ["Permissions-Policy", PERMISSIONS_POLICY],
    ["Cross-Origin-Opener-Policy", "same-origin-allow-popups"],
  ];

  return `# Gerado por security/headers.ts no build — não edite em dist/.
Options -Indexes
ServerSignature Off

<IfModule mod_rewrite.c>
  RewriteEngine On

  # 1. Força HTTPS. X-Forwarded-Proto cobre o caso de um CDN/proxy terminando TLS.
  RewriteCond %{HTTPS} !=on
  RewriteCond %{HTTP:X-Forwarded-Proto} !=https
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

  # 2. SPA: rotas do React (ex.: /duelos) caem no index.html.
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^ index.html [L]
</IfModule>

<IfModule mod_headers.c>
${cabecalhos.map(([nome, valor]) => `  Header always set ${nome} ${aspas(valor)}`).join("\n")}
  Header always unset X-Powered-By
  Header unset X-Powered-By

  # index.html nunca em cache: um deploy novo (e uma CSP nova) vale na hora.
  <FilesMatch "^index\\.html$">
    Header set Cache-Control "no-cache"
  </FilesMatch>

  # Camadas do avatar: a versão está no caminho (/avatar/v1/…, /avatar/anime/v1/…), então podem ficar em cache longo.
  <If "%{REQUEST_URI} =~ m#^/avatar/(anime/)?v[0-9]+/#">
    Header set Cache-Control "public, max-age=31536000, immutable"
  </If>
</IfModule>
`;
}
