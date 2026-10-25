/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        background: '#080909',
        surface: {
          DEFAULT: '#111312',
          elevated: '#191B19',
          border: '#242725',
          hover: '#222624',
        },
        ink: {
          primary: '#E0E0D7',
          secondary: '#9B9B9B',
          muted: '#616162',
        },
        water: {
          DEFAULT: '#65D8E8',
          glow: 'rgba(101, 216, 232, 0.15)',
          deep: '#0B1F33',
          navy: '#1769AA',
        },
        status: {
          success: '#69C99A',
          warning: '#E7B66B',
          error: '#EF7777',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'pulse-subtle': 'pulseSubtle 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '0.9' },
          '50%': { opacity: '0.4' },
        },
      },
    },
  },
  plugins: [],
};
