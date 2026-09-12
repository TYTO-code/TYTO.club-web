/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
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
        sans: ['"Hanken Grotesk"', "system-ui", "sans-serif"],
        heading: ['"Chakra Petch"', "sans-serif"],
        body: ['"Hanken Grotesk"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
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
