/** @type {import('tailwindcss').Config} */
module.exports = {
  // content: ["./src/**/*.{js,jsx,ts,tsx}"],
  content: ["./*.{html,js}", "./src/**/*.{html,js}"],
  theme: {
    extend: {
      animation: {
        fadeIn: "fadeIn 1s ease-in-out",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
      colors: {
        customGray: "#f0f2f5",
        customBlue: "#31708f",
      },
      screens: {
        xs: "480px", // Custom breakpoint for 480px
        xxxl: "1800px"
      },
    },
  },
  plugins: [],
};
