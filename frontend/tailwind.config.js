/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0B1B3F",
          900: "#07122B",
          800: "#0B1B3F",
          700: "#13285A",
          600: "#1C3675",
        },
        primary: {
          DEFAULT: "#2554E8",
          50: "#EEF3FE",
          100: "#DCE6FD",
          200: "#B9CCFB",
          500: "#2554E8",
          600: "#1D45CC",
          700: "#1838A6",
        },
        lavender: {
          DEFAULT: "#EDE9FE",
          100: "#EDE9FE",
          600: "#6D4FD8",
          700: "#5B3CC4",
        },
        canvas: "#F5F7FB",
        surface: "#FFFFFF",
        ink: {
          DEFAULT: "#0F172A",
          muted: "#475569",
          subtle: "#64748B",
        },
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      borderRadius: {
        card: "14px",
      },
      boxShadow: {
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 4px 16px rgba(15, 23, 42, 0.05)",
        "card-hover": "0 2px 4px rgba(15, 23, 42, 0.06), 0 10px 28px rgba(15, 23, 42, 0.08)",
        pop: "0 12px 40px rgba(11, 27, 63, 0.18)",
      },
    },
  },
  plugins: [],
};
