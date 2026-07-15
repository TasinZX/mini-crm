/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      colors: {
        accent: '#6366F1',
        surface: '#FFFFFF',
        border: '#E5E7EB',
        primary: '#18181B'
      }
    }
  },
  plugins: []
};
