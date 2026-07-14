/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // High-contrast accessible color scheme
        background: '#0B0F19',
        card: '#151C2C',
        primary: '#3B82F6', // Clear blue
        accent: '#F59E0B',  // Vivid warning amber
        success: '#10B981', // Safe green
        danger: '#EF4444',  // Alarm red
        text: '#F9FAFB',
        textMuted: '#9CA3AF'
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
