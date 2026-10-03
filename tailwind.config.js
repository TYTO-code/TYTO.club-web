/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Cores semânticas, resolvidas a partir das custom properties que o
      // ThemeProvider escreve em runtime (ver src/hooks/useTheme.tsx e
      // src/config/themes.ts). O padrão `rgb(var(--x) / <alpha-value>)`
      // preserva opacidade nas classes, ex. `bg-surface/40`, `border-border/10`
      // — mesmo uso que o app já faz hoje com `bg-white/5`, `bg-slate-900/40`.
      //
      // Nenhuma tela usa essas classes ainda; isto é só a infraestrutura.
      // `primary`/`primary-foreground` existem como alias de `accent`/
      // `on-accent` pra compatibilidade com os componentes em
      // src/components/ui/ (escritos no padrão shadcn, que esperam esses nomes).
      colors: {
        background: 'rgb(var(--color-background) / <alpha-value>)',
        surface: 'rgb(var(--color-surface) / <alpha-value>)',
        border: 'rgb(var(--color-border) / <alpha-value>)',
        foreground: {
          DEFAULT: 'rgb(var(--color-text-primary) / <alpha-value>)',
          muted: 'rgb(var(--color-text-secondary) / <alpha-value>)',
          subtle: 'rgb(var(--color-text-muted) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--color-accent) / <alpha-value>)',
          secondary: 'rgb(var(--color-accent-secondary) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--color-accent) / <alpha-value>)',
          foreground: 'rgb(var(--color-on-accent) / <alpha-value>)',
        },
        success: 'rgb(var(--color-success) / <alpha-value>)',
        warning: 'rgb(var(--color-warning) / <alpha-value>)',
        danger: 'rgb(var(--color-danger) / <alpha-value>)',
        info: 'rgb(var(--color-info) / <alpha-value>)',
      },
      fontFamily: {
        sans: 'var(--font-sans)',
        heading: 'var(--font-heading)',
        mono: 'var(--font-mono)',
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
