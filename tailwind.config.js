/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Estilo Command: a paleta fria (ciano/céu/verde-água/índigo) vira o violeta da identidade em
        // TODAS as telas de uma vez. Cores de estado (emerald, amber, rose) ficam como estão.
        cyan: {
          50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc',
          500: '#a855f7', 600: '#8C04EC', 700: '#7a03cc', 800: '#5f0299', 900: '#470273', 950: '#2a0147',
        },
        sky: {
          50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc',
          500: '#a855f7', 600: '#8C04EC', 700: '#7a03cc', 800: '#5f0299', 900: '#470273', 950: '#2a0147',
        },
        teal: {
          50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc',
          500: '#a855f7', 600: '#8C04EC', 700: '#7a03cc', 800: '#5f0299', 900: '#470273', 950: '#2a0147',
        },
        indigo: {
          50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc',
          500: '#a855f7', 600: '#8C04EC', 700: '#7a03cc', 800: '#5f0299', 900: '#470273', 950: '#2a0147',
        },
        // Escala de cinzas neutra (sem azul/violeta) para slate/gray/zinc/neutral/stone: fundo apenas
        // escuro e texto cinza, igual em todas as famílias de cinza.
        slate: {
          50: '#f5f5f7', 100: '#ebebee', 200: '#e4e5ea', 300: '#cbcdd4', 400: '#a1a3ad',
          500: '#787a84', 600: '#4b4b53', 700: '#2b2b30', 800: '#1f1f23', 900: '#151517', 950: '#0a0a0c',
        },
        gray: {
          50: '#f5f5f7', 100: '#ebebee', 200: '#e4e5ea', 300: '#cbcdd4', 400: '#a1a3ad',
          500: '#787a84', 600: '#4b4b53', 700: '#2b2b30', 800: '#1f1f23', 900: '#151517', 950: '#0a0a0c',
        },
        zinc: {
          50: '#f5f5f7', 100: '#ebebee', 200: '#e4e5ea', 300: '#cbcdd4', 400: '#a1a3ad',
          500: '#787a84', 600: '#4b4b53', 700: '#2b2b30', 800: '#1f1f23', 900: '#151517', 950: '#0a0a0c',
        },
        neutral: {
          50: '#f5f5f7', 100: '#ebebee', 200: '#e4e5ea', 300: '#cbcdd4', 400: '#a1a3ad',
          500: '#787a84', 600: '#4b4b53', 700: '#2b2b30', 800: '#1f1f23', 900: '#151517', 950: '#0a0a0c',
        },
        stone: {
          50: '#f5f5f7', 100: '#ebebee', 200: '#e4e5ea', 300: '#cbcdd4', 400: '#a1a3ad',
          500: '#787a84', 600: '#4b4b53', 700: '#2b2b30', 800: '#1f1f23', 900: '#151517', 950: '#0a0a0c',
        },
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
        tyto: {
          violet: "#8C04EC",
          "violet-hover": "#9F1FF2",
          amber: "#F0B429",
          bg: "#0b0b0d",
          surface: "#161618",
          border: "#34343a",
          muted: "#6B6178",
          "muted-alt": "#8D84A0",
          text: "#F4F2F7",
          elevated: "#1f1f23",
          subtle: "#D9D3E0",
        },
      },
      fontFamily: {
        sans: 'var(--font-sans)',
        heading: ['"Chakra Petch"', "sans-serif"],
        body: ['"Hanken Grotesk"', "sans-serif"],
        mono: 'var(--font-mono)',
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
  plugins: [require("tailwindcss-animate")],
}
