/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          50:  "#ecfeff",
          100: "#cffafe",
          500: "#22d3ee",
          600: "#06b6d4",
          700: "#0891b2",
        },
        surface:  "#0d0d0d",
        card:     "#1c1c1e",
        "card-2": "#242426",
        "border-dark": "#2c2c2e",
      },
    },
  },
  plugins: [],
};
