/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        naranja: '#F26522', marino: '#1B2A4A', turquesa: '#14B8A6', morado: '#7C5CFC',
        verde: '#22A06B', ambar: '#F5A524', rojo: '#E5484D', fondo: '#F7F8FA',
        txt: '#1F2937', txt2: '#6B7280',
      },
      fontFamily: { sans: ['Inter', 'system-ui', 'sans-serif'] },
      boxShadow: { card: '0 4px 16px rgba(0,0,0,0.06)' },
      borderRadius: { card: '16px' },
    },
  },
  plugins: [],
}
