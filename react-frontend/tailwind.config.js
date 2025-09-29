// tailwind.config.js
module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}", // <--- Cette ligne est cruciale
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}