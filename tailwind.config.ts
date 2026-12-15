import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#FAFAFA",
        surface: "#FFFFFF",
        subtle: "#F3F4F6",
        "text-main": "#1A1A1A",
        "text-muted": "#6B7280",
        "accent-amber": "#F59E0B",
        "accent-blue": "#3B82F6",
        "accent-violet": "#8B5CF6",
        "accent-rose": "#E11D48",
        "accent-emerald": "#10B981",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
