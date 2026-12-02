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
        brand: {
          primary: '#0F6B4F',      // Deep emerald green
          secondary: '#2E8B68',    // Secondary green
          mint: '#E8F6EF',         // Soft mint secondary background
          mintDark: '#D2ECE0',     // Slightly deeper mint
          bg: '#F7F9F8',           // Background
          dark: '#10231C',         // Dark navy/green typography
          muted: '#66756F',        // Secondary text
          card: '#FFFFFF',
          border: '#E5EBE8',
          hover: '#0A523C',
        },
        financial: {
          positive: '#198754',
          positiveBg: '#E8F8F0',
          negative: '#D94B4B',
          negativeBg: '#FDF0F0',
          warning: '#D99A2B',
          warningBg: '#FEF8EC',
          info: '#1A73E8',
          infoBg: '#E8F0FE',
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'soft': '0 2px 10px rgba(16, 35, 28, 0.04), 0 8px 30px rgba(16, 35, 28, 0.05)',
        'card': '0 4px 20px -2px rgba(16, 35, 28, 0.06)',
        'card-hover': '0 12px 30px -4px rgba(15, 107, 79, 0.12)',
        'premium': '0 20px 40px -15px rgba(15, 107, 79, 0.25)',
        'modal': '0 25px 60px -15px rgba(16, 35, 28, 0.25)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      }
    },
  },
  plugins: [],
}
