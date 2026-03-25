/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        upwork: {
          green: '#14a800',
          dark: '#0f172a',
          card: '#1e293b',
          border: '#334155',
          muted: '#64748b',
          text: '#f8fafc',
        },
      },
    },
  },
  plugins: [],
};
