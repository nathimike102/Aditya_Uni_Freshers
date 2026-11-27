/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        night: { DEFAULT: '#160A26', deep: '#0D0618', soft: '#24123B', line: '#3A2556' },
        mist: '#B9A9D9',
        cream: { DEFAULT: '#FFF3E3', dim: '#F3E3CC' },
        signal: { DEFAULT: '#FF4530', light: '#FF7A66', dark: '#D92E1B' },
        gold: '#FFC83D',
        ink: { DEFAULT: '#1A0F2B', soft: '#56466E', faint: '#8B7DA3' },
      },
      fontFamily: {
        sans: ['Archivo', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        narrow: ['"Archivo Narrow"', 'Archivo', 'sans-serif'],
        hand: ['Caveat', 'Segoe Print', 'cursive'],
      },
      maxWidth: { prose: '62ch' },
    },
  },
  plugins: [],
};
