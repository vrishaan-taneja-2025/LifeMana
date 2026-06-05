/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#070a13",
        panel: "#101626",
        panelSoft: "#172033",
        line: "#26334f",
        mint: "#62e6b8",
        amber: "#f5bf4f",
        coral: "#ff7474",
        sky: "#6eb6ff"
      },
      boxShadow: {
        glow: "0 0 36px rgba(98, 230, 184, 0.16)"
      }
    }
  },
  plugins: []
};
