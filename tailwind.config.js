/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          dark: '#0B130E',
          black: '#121814',
          charcoal: '#1E2621',
          forest: '#0E3E28',
          green: '#107C41',
          emerald: '#16A34A',
          lightGreen: '#E8F5E9',
          accent: '#22C55E',
        },
        risk: {
          low: '#10B981',
          medium: '#F59E0B',
          high: '#F97316',
          critical: '#EF4444',
        }
      }
    },
  },
  plugins: [],
}
