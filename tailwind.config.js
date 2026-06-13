/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        sand: {
          50: "#fbf7ef",
          100: "#f4ead8",
          500: "#c69455",
          700: "#8a5d2e",
          900: "#422d18"
        }
      }
    }
  },
  plugins: []
};
