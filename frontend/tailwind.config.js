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
          elevated: '#191b19',
          border: '#2a2d2b',
          hover: '#222624',
        },
        ink: {
          primary: '#e0e0d7',
          secondary: '#9b9b9b',
          muted: '#616162',
          water: '#65d8e8',
          success: '#69c99a',
          warning: '#e7b66b',
          error: '#ef7777',
        },
        water: {
          DEFAULT: '#65d8e8',
          glow: 'rgba(101, 216, 232, 0.15)',
          deep: '#0b1f33',
          navy: '#1769aa',
          cyan: '#16b8c4',
        },
        status: {
          success: '#69c99a',
          warning: '#e7b66b',
          error: '#ef7777',
        },
      },
      fontFamily: {
        serif: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out forwards',
        'fade-up': 'fade-up 0.6s cubic-bezier(0.16, 1, 0.3, 1) both',
        'pulse-subtle': 'pulseSubtle 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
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
