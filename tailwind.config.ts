import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          950: "#08080A",
          900: "#0D0D10",
          800: "#141418",
          700: "#1C1C22",
          600: "#26262E",
        },
        bone: {
          50: "#F6F4EF",
          100: "#EDE9DF",
          300: "#A8A39A",
          500: "#74706A",
        },
        signal: {
          // Mesh-inspired warm yellow
          400: "#FACC15",
          500: "#F5BD0A",
          600: "#D49E04",
        },
        loss: "#E76F51",
        win: "#7BC47F",
      },
      fontFamily: {
        display: ["var(--font-display)", "ui-serif", "Georgia", "serif"],
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      letterSpacing: {
        tightest: "-0.04em",
      },
    },
  },
  plugins: [],
};

export default config;
