/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Deep Ocean Research Primary Palette
        ocean: {
          bg: '#061827',          // Midnight navy primary background
          surface: '#0A2638',     // Deep ocean blue secondary background/surfaces
          card: 'rgba(10, 38, 56, 0.78)',
          elevated: '#0f3249',    // Hover & elevated cards
          border: '#244254',      // Structural border
          accent: '#087EA4',      // Accent blue
          aqua: '#36BBD0',        // Aqua / Turquoise highlight
          'aqua-glow': 'rgba(54, 187, 208, 0.20)',
          'light-ray': 'rgba(54, 187, 208, 0.08)',
        },
        primary: {
          DEFAULT: '#087EA4',     // Accent blue
          dark: '#066280',
          light: '#36BBD0',
          navy: '#061827',
          deep: '#0A2638',
          subtle: 'rgba(8, 126, 164, 0.18)',
        },
        secondary: {
          DEFAULT: '#36BBD0',     // Aqua accent
          dark: '#087EA4',
          light: '#67E8F9',
          subtle: 'rgba(54, 187, 208, 0.14)',
        },
        background: '#061827',     // Midnight Navy
        surface: {
          DEFAULT: '#0A2638',     // Deep Ocean Blue
          elevated: '#0f3249',    // Slightly elevated surface
          subtle: '#061827',      // Deepest midnight surface
          border: '#244254',      // Muted slate border
          hover: '#133e5b',
        },
        ink: {
          primary: '#F1F5F9',     // Clean white/light slate text
          secondary: '#A8BBC8',   // Muted slate-aqua text
          muted: '#628197',       // Dimmed ocean slate
          light: '#F8FAFC',
          water: '#36BBD0',
          success: '#10B981',
          warning: '#F59E0B',
          error: '#EF4444',
        },
        water: {
          DEFAULT: '#36BBD0',
          navy: '#061827',
          cyan: '#087EA4',
          light: 'rgba(54, 187, 208, 0.12)',
          border: '#244254',
        },
        status: {
          success: '#10B981',
          warning: '#F59E0B',
          error: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.3)',
        'card': '0 2px 8px -1px rgba(2, 10, 18, 0.5), 0 1px 3px -1px rgba(2, 10, 18, 0.3)',
        'elevated': '0 8px 20px -3px rgba(2, 10, 18, 0.6), 0 4px 8px -2px rgba(2, 10, 18, 0.4)',
        'floating': '0 16px 32px -4px rgba(2, 10, 18, 0.7), 0 8px 16px -4px rgba(2, 10, 18, 0.5)',
        'aqua': '0 0 15px -3px rgba(54, 187, 208, 0.25)',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out forwards',
        'fade-up': 'fadeUp 0.3s ease-out forwards',
        'pulse-subtle': 'pulseSubtle 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'wave-drift': 'waveDrift 16s ease-in-out infinite alternate',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        waveDrift: {
          '0%': { transform: 'translateY(0px) scale(1)' },
          '100%': { transform: 'translateY(-10px) scale(1.02)' },
        },
      },
    },
  },
  plugins: [],
};
