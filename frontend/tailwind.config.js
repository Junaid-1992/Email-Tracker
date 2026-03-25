/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        upwork: {
          green: '#14a800',
          dark: '#001e00',
          mid: '#0d2600',
        },
      },
    },
  },
  plugins: [],
};
