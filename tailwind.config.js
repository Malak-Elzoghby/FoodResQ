export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#166534', 700: '#14532d', 50: '#f0fdf4' },
        emerald: { DEFAULT: '#10B981' },
        mint: '#DCFCE7',
        ink: '#1F2937',
        mist: '#F8FAFC',
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'],
        sans: ['Figtree', 'system-ui', 'sans-serif'],
      },
      boxShadow: { soft: '0 1px 2px rgba(22,101,52,.06), 0 8px 24px -12px rgba(22,101,52,.18)' },
    },
  },
  plugins: [],
}
