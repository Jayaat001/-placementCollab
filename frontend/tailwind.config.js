/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0B1B3F",
          950: "#050D21",
          900: "#07122B",
          800: "#0B1B3F",
          700: "#13285A",
          600: "#1C3675",
          500: "#2A4A92",
        },
        primary: {
          DEFAULT: "#2554E8",
          50: "#EEF3FE",
          100: "#DCE6FD",
          200: "#B9CCFB",
          300: "#8DACF7",
          400: "#5B84F0",
          500: "#2554E8",
          600: "#1D45CC",
          700: "#1838A6",
          800: "#152F85",
          900: "#132966",
        },
        lavender: {
          DEFAULT: "#EDE9FE",
          50: "#F6F4FF",
          100: "#EDE9FE",
          200: "#DDD6FE",
          300: "#C4B5FD",
          500: "#8B6CF0",
          600: "#6D4FD8",
          700: "#5B3CC4",
        },
        canvas: "#F4F6FA",
        surface: "#FFFFFF",
        line: {
          DEFAULT: "#E4E8EF",
          strong: "#CDD4DF",
        },
        ink: {
          DEFAULT: "#0F172A",
          muted: "#475569",
          subtle: "#64748B",
          faint: "#94A3B8",
        },
      },
      fontFamily: {
        sans: ["Inter Variable", "Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
      },
      fontSize: {
        "2xs": ["0.6875rem", { lineHeight: "1rem" }],
        display: ["3.5rem", { lineHeight: "1.05", letterSpacing: "-0.035em", fontWeight: "750" }],
      },
      letterSpacing: {
        tightish: "-0.011em",
        heading: "-0.022em",
      },
      borderRadius: {
        card: "14px",
        xl2: "18px",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(15, 23, 42, 0.05)",
        card: "0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.03), 0 4px 12px -2px rgba(15, 23, 42, 0.04)",
        "card-hover": "0 1px 2px rgba(15, 23, 42, 0.05), 0 6px 16px -4px rgba(15, 23, 42, 0.10), 0 12px 32px -8px rgba(15, 23, 42, 0.10)",
        pop: "0 4px 6px -2px rgba(11, 27, 63, 0.06), 0 16px 40px -6px rgba(11, 27, 63, 0.22)",
        "inner-line": "inset 0 0 0 1px rgba(15, 23, 42, 0.06)",
        focus: "0 0 0 3px rgba(37, 84, 232, 0.22)",
      },
      keyframes: {
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "fade-up": { from: { opacity: "0", transform: "translateY(6px)" }, to: { opacity: "1", transform: "translateY(0)" } },
        "scale-in": { from: { opacity: "0", transform: "scale(0.97)" }, to: { opacity: "1", transform: "scale(1)" } },
        "slide-in-left": { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(0)" } },
        "slide-in-right": { from: { transform: "translateX(100%)" }, to: { transform: "translateX(0)" } },
      },
      animation: {
        "fade-in": "fade-in 160ms ease-out",
        "fade-up": "fade-up 220ms ease-out",
        "scale-in": "scale-in 160ms ease-out",
        "slide-in-left": "slide-in-left 220ms cubic-bezier(0.22, 1, 0.36, 1)",
        "slide-in-right": "slide-in-right 240ms cubic-bezier(0.22, 1, 0.36, 1)",
      },
    },
  },
  plugins: [],
};
