/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#060c18',
          900: '#0b1324',
          800: '#111c33',
          700: '#1a2947',
        }
      }
    },
  },
  plugins: [],
}
