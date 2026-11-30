import plugin from 'tailwindcss/plugin';
import { paletteBaseStyles, tailwindPaletteColors } from './src/config/themePalettes';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Famílias que seguem o tema ativo (slate/gray/…, cyan/sky/teal/indigo, violet, purple,
        // white, black, tyto-*): leem variáveis --pal-* cujo padrão é o hex do estilo Command; um
        // tema sobrescreve tons em src/config/themePalettes.ts. Cores de estado ficam fixas.
        ...tailwindPaletteColors(),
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
        heading: ['"Chakra Petch"', "sans-serif"],
        body: ['"Hanken Grotesk"', "sans-serif"],
        mono: 'var(--font-mono)',
        // Dracmas: fonte do tema (Oxanium; Cinzel no Medieval) com algarismos tabulares.
        dracma: ['var(--font-dracma)', { fontFeatureSettings: '"tnum", "lnum"' }],
      },
      keyframes: {
        "hero-rise": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "hero-rise": "hero-rise 0.6s ease-out both",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    plugin(({ addBase }) => addBase(paletteBaseStyles())),
  ],
}
