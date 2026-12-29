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
      colors: {
        ink: {
          50: "#f5f6f8",
          100: "#e8eaef",
          200: "#d0d5de",
          300: "#b0b7c4",
          400: "#929baa",
          500: "#6e7788",
          600: "#555e6e",
          700: "#3e4654",
          800: "#191f2b",
          900: "#11151d",
          950: "#090b10",
        },
        accent: {
          50: "#f3f5ff",
          100: "#e4e9ff",
          200: "#c9d2ff",
          300: "#adb9ff",
          400: "#8b9eff",
          500: "#6f84f2",
          600: "#5466d4",
          700: "#4252b0",
          800: "#353f86",
          900: "#2c345f",
        },
      },
      fontFamily: {
        sans: [
          "var(--font-sans)",
          "PingFang TC",
          "Noto Sans TC",
          "system-ui",
          "sans-serif",
        ],
        display: [
          "var(--font-sans)",
          "PingFang TC",
          "Noto Sans TC",
          "system-ui",
          "sans-serif",
        ],
        mono: [
          "var(--font-mono)",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace",
        ],
      },
      borderRadius: {
        btn: "8px",
        field: "8px",
        card: "12px",
        container: "12px",
        modal: "12px",
      },
      boxShadow: {
        soft: "0 1px 1px rgba(9, 11, 16, 0.04), 0 8px 20px rgba(9, 11, 16, 0.05)",
        panel: "0 0 0 1px rgba(255, 255, 255, 0.06), 0 12px 32px rgba(9, 11, 16, 0.28)",
        lift: "0 8px 20px rgba(9, 11, 16, 0.08)",
        glass: "inset 0 1px 0 rgba(255, 255, 255, 0.12), 0 10px 30px rgba(9, 11, 16, 0.22)",
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(6px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeOut: {
          "0%": { opacity: "1" },
          "100%": { opacity: "0" },
        },
        rise: {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        modalIn: {
          "0%": { opacity: "0", transform: "translateY(8px) scale(0.98)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
        typingDot: {
          "0%, 60%, 100%": { opacity: "0.35", transform: "translateY(0)" },
          "30%": { opacity: "1", transform: "translateY(-2px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        ambientDrift: {
          "0%, 100%": { opacity: "0.55", transform: "translate3d(0, 0, 0)" },
          "50%": { opacity: "1", transform: "translate3d(0, 8px, 0)" },
        },
      },
      animation: {
        fadeUp: "fadeUp 0.4s cubic-bezier(0.22, 1, 0.36, 1) both",
        fadeOut: "fadeOut 0.3s ease-in forwards",
        rise: "rise 0.5s cubic-bezier(0.22, 1, 0.36, 1) both",
        modalIn: "modalIn 0.28s cubic-bezier(0.22, 1, 0.36, 1) both",
        pulseSoft: "pulseSoft 1.6s ease-in-out infinite",
        typingDot: "typingDot 1.05s ease-in-out infinite",
        shimmer: "shimmer 1.4s linear infinite",
      },
    },
  },
  plugins: [],
};

export default config;
