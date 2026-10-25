/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'emerald-green': '#006A4E',
        'warm-amber': '#D97706',
        primary: '#006A4E',
        'on-primary': '#FFFFFF',
        'primary-container': '#E8F4EC',
        'on-primary-container': '#003828',
        secondary: '#D97706',
        'on-secondary': '#2A2A2A',
        surface: '#F8FAFC',
        'surface-container-lowest': '#FFFFFF',
        'surface-container': '#EFF1F3',
        'surface-container-high': '#E0E3E5',
        'on-surface': '#191C1E',
        'on-surface-variant': '#444749',
        outline: '#747779',
        'outline-variant': '#E0E3E5',
        error: '#BA1A1A',
      },
      fontFamily: {
        headline: ['"PT Serif"', 'serif'],
        title: ['"PT Sans"', 'sans-serif'],
        body: ['"PT Sans"', 'sans-serif'],
        bengali: ['"Noto Serif Bengali"', 'serif'],
      },
    },
  },
  plugins: [],
};
