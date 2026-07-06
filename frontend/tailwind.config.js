/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        dark: {
          950: "#08060c",
          900: "#0e0c15",
          800: "#171422",
          700: "#221e31",
          600: "#322d46",
        },
        accent: {
          glow: "#c084fc",
          purple: "#9333ea",
          indigo: "#6366f1",
          cyan: "#06b6d4",
          emerald: "#10b981",
          rose: "#f43f5e",
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Outfit', 'sans-serif'],
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(31, 38, 135, 0.37)',
        'glass-glow': '0 8px 32px 0 rgba(139, 92, 246, 0.15)',
      }
    },
  },
  plugins: [],
}
