/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Editorial Monograph × Premium Oceanic Palette
        ocean: {
          bg: '#071923',          // Primary background
          surface: '#0B222D',     // Secondary background
          card: '#102A35',        // Card background
          elevated: '#143543',    // Hover & elevated cards
          border: 'rgba(255, 255, 255, 0.10)', // Subtle border
          accent: '#36C9BD',      // Accent colour
          aqua: '#36C9BD',        // Aqua / Turquoise highlight
          deep: '#071923',
          'aqua-glow': 'rgba(54, 201, 189, 0.20)',
          'light-ray': 'rgba(54, 201, 189, 0.08)',
        },
        primary: {
          DEFAULT: '#36C9BD',     // Accent colour
          dark: '#249E94',
          light: '#5EE0D5',
          navy: '#071923',
          deep: '#0B222D',
          subtle: 'rgba(54, 201, 189, 0.15)',
        },
        secondary: {
          DEFAULT: '#36C9BD',
          dark: '#249E94',
          light: '#5EE0D5',
          subtle: 'rgba(54, 201, 189, 0.12)',
        },
        background: '#071923',     // Primary background
        surface: {
          DEFAULT: '#0B222D',     // Secondary background
          card: '#102A35',        // Card background
          elevated: '#143543',    // Elevated surface
          subtle: '#071923',      // Deepest background
          border: 'rgba(255, 255, 255, 0.10)', // Subtle border
          hover: '#143543',
        },
        ink: {
          primary: '#F4F1E8',     // Primary typography (ivory / off-white)
          secondary: '#A7B6B8',   // Secondary typography (muted slate-aqua)
          muted: '#768B8E',       // Dimmed slate
          light: '#FAF8F3',
          water: '#36C9BD',
          success: '#10B981',
          warning: '#F59E0B',
          error: '#EF4444',
        },
        water: {
          DEFAULT: '#36C9BD',
          navy: '#071923',
          cyan: '#36C9BD',
          light: 'rgba(54, 201, 189, 0.12)',
          border: 'rgba(255, 255, 255, 0.10)',
        },
        status: {
          success: '#10B981',
          warning: '#F59E0B',
          error: '#EF4444',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Sora', 'sans-serif'],
        editorial: ['"DM Serif Display"', 'serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.4)',
        'card': '0 4px 20px -2px rgba(2, 8, 14, 0.5), 0 0 1px 1px rgba(255, 255, 255, 0.05)',
        'elevated': '0 12px 32px -4px rgba(2, 8, 14, 0.65), 0 0 1px 1px rgba(54, 201, 189, 0.15)',
        'floating': '0 20px 48px -8px rgba(2, 8, 14, 0.75), 0 0 1px 1px rgba(255, 255, 255, 0.08)',
        'aqua': '0 0 25px -4px rgba(54, 201, 189, 0.25)',
      },
      animation: {
        'fade-in': 'fadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'fade-up': 'fadeUp 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'pulse-subtle': 'pulseSubtle 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'wave-drift': 'waveDrift 18s ease-in-out infinite alternate',
        'editorial-reveal': 'editorialReveal 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
        waveDrift: {
          '0%': { transform: 'translateY(0px) scale(1)' },
          '100%': { transform: 'translateY(-12px) scale(1.02)' },
        },
        editorialReveal: {
          '0%': { opacity: '0', transform: 'translateY(24px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
    },
  },
  plugins: [],
};
