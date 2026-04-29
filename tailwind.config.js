/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        'bbbs-blue':         '#003087',
        'bbbs-blue-mid':     '#0052CC',
        'bbbs-blue-light':   '#E8F0F9',
        'bbbs-orange':       '#F37021',
        'bbbs-orange-light': '#FFF0E6',
      },
    },
  },
  plugins: [],
}
