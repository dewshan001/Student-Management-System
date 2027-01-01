import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: [
          "var(--font-plus-jakarta)",
          "var(--font-inter)",
          "system-ui",
          "sans-serif",
        ],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      colors: {
        canvas: "#F6F3EC",
        navy: {
          50: "#EEF2F9",
          100: "#D9E2F2",
          200: "#B3C5E5",
          500: "#284B8C",
          600: "#1D3A70",
          700: "#152B56",
          800: "#0F1E3C",
          900: "#0A152B",
          950: "#070E1D",
        },
        ivory: {
          50: "#FCFBF8",
          100: "#F6F3EC",
          200: "#EBE5D8",
          300: "#DDD5C4",
        },
        gold: {
          50: "#FBF6EA",
          100: "#F4E7C8",
          400: "#DFB864",
          500: "#C59639",
          600: "#A67A26",
          700: "#845E1A",
        },
        brand: {
          50: "#EEF2FF",
          100: "#E0E7FF",
          200: "#C7D2FE",
          300: "#A5B4FC",
          400: "#818CF8",
          500: "#6366F1",
          600: "#4F46E5",
          700: "#4338CA",
          800: "#3730A3",
          900: "#312E81",
        },
      },
      boxShadow: {
        card: "0 10px 28px -14px rgba(15, 30, 60, 0.12), 0 1px 3px rgba(15, 30, 60, 0.05)",
        "card-hover":
          "0 18px 36px -14px rgba(29, 58, 112, 0.18), 0 4px 12px -4px rgba(15, 30, 60, 0.08)",
        glass:
          "0 12px 36px -12px rgba(15, 30, 60, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.92)",
      },
      keyframes: {
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-up": {
          "0%": { opacity: "0", transform: "translateY(10px) scale(0.985)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "toast-in": {
          "0%": { opacity: "0", transform: "translateX(16px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.18s ease-out",
        "slide-up": "slide-up 0.24s cubic-bezier(0.16, 1, 0.3, 1)",
        "toast-in": "toast-in 0.22s cubic-bezier(0.16, 1, 0.3, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
