import path from "path";
import { fileURLToPath } from "url";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { htaccess } from "./security/headers";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** Gera dist/.htaccess com HTTPS, HSTS, CSP e demais cabeçalhos de segurança. */
function securityHeaders(env: Record<string, string>): Plugin {
  return {
    name: "tyto-security-headers",
    apply: "build",
    generateBundle() {
      this.emitFile({ type: "asset", fileName: ".htaccess", source: htaccess(env) });
    },
  };
}
// Em GitHub Codespaces o frontend e cada API rodam em Codespaces (containers) separados,
// cada um exposto por um domínio público próprio (`https://<codespace>-<porta>.app.github.dev`).
// Por isso não há mais proxy de `/api` para um backend local: os services em src/services/*
// já montam URLs absolutas a partir de VITE_API_URL (ver .env.example). O servidor Vite só
// precisa aceitar conexões de fora do container e reconhecer o host forwarded do Codespaces.
const isCodespaces = process.env.CODESPACES === "true";

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: true,
    allowedHosts: [".app.github.dev"],
    hmr: isCodespaces
      ? {
          clientPort: 443,
        }
      : undefined,
  },
  plugins: [
    react({
      babel: {
        plugins: [['babel-plugin-react-compiler']],
      },
    }),
    securityHeaders(loadEnv(mode, process.cwd(), "VITE_")),
  ],
}));
