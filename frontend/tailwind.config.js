/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        background: '#0F172A',
        surface: {
          light: '#1E293B',
          DEFAULT: '#141E33',
          dark: '#0A0F1D',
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
          glow: 'rgba(168, 85, 247, 0.25)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        'neon': '0 0 25px rgba(163, 230, 53, 0.35)',
        'purple-glow': '0 0 35px rgba(168, 85, 247, 0.3)',
      },
    },
  },
  plugins: [],
}
