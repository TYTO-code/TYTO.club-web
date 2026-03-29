/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Cores personalizadas para o TYTO.club
        tyto: {
          dark: '#020617',
          cyan: '#06b6d4',
          orange: '#f97316',
        }
      },
    },
  },
  plugins: [],
}
