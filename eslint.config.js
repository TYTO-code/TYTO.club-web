import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      // Convenção: `_nome` marca parâmetro/variável não usado de propósito.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      // Dívida conhecida: o doc do usuário (`userData`) e os docs de projeto circulam como `any`
      // desde o App.tsx. Tipar isso é um refactor próprio; até lá, aviso em vez de erro.
      '@typescript-eslint/no-explicit-any': 'warn',
      // Regras do React Compiler (eslint-plugin-react-hooks 7). O projeto não usa o compilador;
      // são sugestões de refactor (setState em efeito etc.), não bugs. Aviso até serem revistas.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      // Só afeta o fast refresh em dev (arquivos que exportam Provider + hook).
      'react-refresh/only-export-components': 'warn',
    },
  },
])
