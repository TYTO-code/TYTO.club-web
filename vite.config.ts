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

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001', // 👈 Alterado de localhost para 127.0.0.1
        changeOrigin: true,
        secure: false,
      },
    },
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
