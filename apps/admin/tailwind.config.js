/** @type {import('tailwindcss').Config} */
module.exports = {
  purge: {
    content: [
      "./index.html",
      "./src/**/*.{vue,js,ts,jsx,tsx}",
      "./src/views/**/*.{vue,js,ts,jsx,tsx}",
    ],
    options: {
      safelist: [],
    },
  },
  theme: {
    extend: {},
  },
  plugins: [],
};
