/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Obsidian & Vibrant Aqua Palette from develop-in-gres-ai-platform
        ocean: {
          bg: '#080909',          // Obsidian Carbon Background
          surface: '#111312',     // Dark Surface
          card: '#191b19',        // Elevated Card Background
          elevated: '#202421',    // Elevated Interactive Surface
          border: 'rgba(255, 255, 255, 0.08)', // Subtle border
          accent: '#65d8e8',      // Vibrant Cyan / Aqua Highlight
          aqua: '#65d8e8',
          deep: '#080909',
          'aqua-glow': 'rgba(101, 216, 232, 0.25)',
          'light-ray': 'rgba(101, 216, 232, 0.08)',
        },
        primary: {
          DEFAULT: '#65d8e8',
          dark: '#38b7c7',
          light: '#88e4f0',
          navy: '#080909',
          deep: '#111312',
          subtle: 'rgba(101, 216, 232, 0.15)',
        },
        secondary: {
          DEFAULT: '#e0e0d7',
          dark: '#9b9b9b',
          light: '#f3f3ec',
          subtle: 'rgba(224, 224, 215, 0.12)',
        },
        background: '#080909',
        surface: {
          DEFAULT: '#111312',
          card: '#191b19',
          elevated: '#202421',
          subtle: '#080909',
          border: 'rgba(255, 255, 255, 0.08)',
          hover: '#202421',
        },
        ink: {
          primary: '#f3f3ec',     // Primary Display Typography
          secondary: '#9b9b9b',   // Secondary Typography
          muted: '#616162',       // Dimmed Muted Text
          text: '#e0e0d7',        // Body Text
          light: '#ffffff',
          water: '#65d8e8',
          success: '#69c99a',
          warning: '#e7b66b',
          error: '#ef7777',
        },
        water: {
          DEFAULT: '#65d8e8',
          navy: '#080909',
          cyan: '#65d8e8',
          light: 'rgba(101, 216, 232, 0.12)',
          border: 'rgba(255, 255, 255, 0.08)',
        },
        status: {
          success: '#69c99a',
          warning: '#e7b66b',
          error: '#ef7777',
        },
      },
      fontFamily: {
        serif: ['"DM Serif Display"', '"Fraunces"', 'Georgia', 'serif'],
        display: ['"DM Serif Display"', '"Space Grotesk"', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.4)',
        'card': '0 4px 20px -2px rgba(0, 0, 0, 0.5), 0 0 1px 1px rgba(255, 255, 255, 0.05)',
        'elevated': '0 12px 32px -4px rgba(0, 0, 0, 0.65), 0 0 1px 1px rgba(101, 216, 232, 0.15)',
        'floating': '0 20px 48px -8px rgba(0, 0, 0, 0.75), 0 0 1px 1px rgba(255, 255, 255, 0.08)',
        'aqua': '0 0 25px -4px rgba(101, 216, 232, 0.25)',
      },
      animation: {
        'fade-in': 'fadeIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'fade-up': 'fadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) both',
        'pulse-subtle': 'pulseSubtle 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pulseSubtle: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
};
