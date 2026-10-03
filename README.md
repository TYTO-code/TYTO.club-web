# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is enabled on this template. See [this documentation](https://react.dev/learn/react-compiler) for more information.

Note: This will impact Vite dev & build performances.

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
# TYTO.club

## Desenvolvimento com repositórios separados (GitHub Codespaces)

Este frontend consome uma API externa (`economyService`, `projectService`, `userService`,
`missionService`, `vagaService`, `nationalPotService`, `polisMissionService`, ...) que **não
vive neste repositório**. Em desenvolvimento, cada API roda em seu próprio repositório e em
seu próprio GitHub Codespace, separado do Codespace deste frontend.

Passo a passo:

1. Abra este repositório em um Codespace (`.devcontainer/devcontainer.json` já configura
   Node 22 e faz `npm install` automaticamente). A porta `5173` (Vite) é encaminhada
   automaticamente.
2. Abra o repositório de cada API em outro Codespace e inicie o servidor dela (porta padrão
   `3001`, ou a que o serviço específico usar — ver `VAGAS_API`/`MISSIONS_API` se divergirem).
3. No Codespace da API, aba **Ports**: copie a URL pública gerada para a porta do serviço
   (`https://<nome-do-codespace-da-api>-3001.app.github.dev`) e marque a visibilidade como
   **Public** (ou configure autenticação/CORS adequados se mantiver **Private**).
4. No Codespace deste frontend, copie `.env.example` para `.env` e defina `VITE_API_URL` com
   essa URL pública da API. Rode `npm run dev` (ou reinicie, se já estava rodando — o Vite só
   lê `.env` na inicialização).
5. No lado da API, garanta que o CORS aceite a origem pública deste frontend
   (`https://<nome-do-codespace-do-frontend>-5173.app.github.dev`); caso contrário as
   requisições do browser serão bloqueadas mesmo com a porta pública.

Rodando tudo localmente (fora de Codespaces), `VITE_API_URL=http://localhost:3001` continua
funcionando normalmente, desde que a API esteja rodando nessa porta na sua máquina.
