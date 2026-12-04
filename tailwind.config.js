/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          caramel: '#9E5316',
          'caramel-hover': '#864511',
          'caramel-light': '#D6883B',
          'caramel-soft': '#FDF6EE',
          espresso: '#26190B',
          navy: '#111827',
          'navy-light': '#1E293B',
          cream: '#F8F7F4',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
}
