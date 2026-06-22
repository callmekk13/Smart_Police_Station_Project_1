/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        police: {
          dark: '#0B132B',       // Deep Navy
          navy: '#1C2541',       // Medium Navy
          steel: '#3A506B',      // Steel Blue
          light: '#5BC0BE',      // Cool Cyan
          gold: '#FFD700',       // Gold accent
          goldhover: '#E6C200',  // Hover gold
          card: '#1F2A44',       // Card background
        }
      }
    },
  },
  plugins: [],
}
