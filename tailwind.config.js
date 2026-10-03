/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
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
        tyto: {
          violet: "#8C04EC",
          "violet-hover": "#9F1FF2",
          amber: "#F0B429",
          bg: "#0D0A12",
          surface: "#17121F",
          border: "#332B41",
          muted: "#6B6178",
          "muted-alt": "#8D84A0",
          text: "#F4F2F7",
          elevated: "#221C2E",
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
