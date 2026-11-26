/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0c0714',
        surface: {
          light: '#221332',
          DEFAULT: '#160c22',
          dark: '#09050f',
        },
        deepPurple: {
          DEFAULT: '#250d30',
          light: '#371547',
          dark: '#190822',
          border: '#4b1f61',
        },
        neon: {
          DEFAULT: '#A3E635',
          hover: '#84CC16',
          glow: 'rgba(163, 230, 53, 0.25)',
        },
        brandPurple: {
          DEFAULT: '#A855F7',
          dark: '#7E22CE',
          light: '#C084FC',
          glow: 'rgba(168, 85, 247, 0.28)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'neon': '0 0 25px rgba(163, 230, 53, 0.35)',
        'purple-glow': '0 0 35px rgba(168, 85, 247, 0.32)',
        'deep-purple': '0 10px 40px -10px rgba(37, 13, 48, 0.9)',
      },
    },
  },
  plugins: [],
}
