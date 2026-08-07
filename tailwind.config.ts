import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "#0A4BFF",
          foreground: "#FFFFFF"
        },
        secondary: {
          DEFAULT: "#1D74FF",
          foreground: "#FFFFFF"
        },
        accent: {
          DEFAULT: "#0B1F44",
          foreground: "#FFFFFF"
        },
        muted: {
          DEFAULT: "#F4F7FB",
          foreground: "#5B677A"
        },
        card: {
          DEFAULT: "#FFFFFF",
          foreground: "#0B1F44"
        }
      },
      borderRadius: {
        lg: "0.5rem",
        md: "0.375rem",
        sm: "0.25rem"
      },
      boxShadow: {
        soft: "0 18px 60px rgba(11, 31, 68, 0.10)"
      }
    }
  },
  plugins: [animate]
};

export default config;
