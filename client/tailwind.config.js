/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["DM Sans", "system-ui", "sans-serif"],
        display: ["Outfit", "system-ui", "sans-serif"],
      },
      colors: {
        surface: { DEFAULT: "rgb(var(--bg) / <alpha-value>)", raised: "rgb(var(--card) / <alpha-value>)", border: "rgb(var(--line) / <alpha-value>)" },
        accent: { DEFAULT: "#6d5ce8", muted: "#a99cff" },
        ink: "rgb(var(--ink) / <alpha-value>)",
        slate: { 100: "rgb(var(--s100) / <alpha-value>)", 200: "rgb(var(--s200) / <alpha-value>)", 300: "rgb(var(--s300) / <alpha-value>)", 400: "rgb(var(--s400) / <alpha-value>)", 500: "rgb(var(--s500) / <alpha-value>)", 600: "rgb(var(--s600) / <alpha-value>)", 700: "rgb(var(--s700) / <alpha-value>)", 800: "rgb(var(--s800) / <alpha-value>)", 900: "rgb(var(--s900) / <alpha-value>)" },
        income: "rgb(var(--income) / <alpha-value>)",
        expense: "rgb(var(--expense) / <alpha-value>)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        skeleton: {
          "0%, 100%": { opacity: "0.35" },
          "50%": { opacity: "0.7" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.32s ease-out both",
        skeleton: "skeleton 1.15s ease-in-out infinite",
        shimmer: "shimmer 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

