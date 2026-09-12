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
        },
      },
      fontFamily: {
        heading: ['"Chakra Petch"', "sans-serif"],
        body: ['"Hanken Grotesk"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
