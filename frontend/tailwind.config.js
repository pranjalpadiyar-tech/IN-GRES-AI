/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#17365D', // Deep Navy Blue
          dark: '#0F2440',
          light: '#234C80',
          subtle: '#EEF4FA',
        },
        secondary: {
          DEFAULT: '#2563EB', // Professional Blue
          dark: '#1D4ED8',
          light: '#3B82F6',
          subtle: '#EFF6FF',
        },
        background: '#F8FAFC', // Soft Off-White
        surface: {
          DEFAULT: '#FFFFFF', // White
          elevated: '#F1F5F9', // Subtle Slate
          subtle: '#F8FAFC',
          border: '#E2E8F0', // Light Gray
          hover: '#F8FAFC',
        },
        ink: {
          primary: '#1E293B', // Dark Slate
          secondary: '#64748B', // Muted Slate
          muted: '#94A3B8', // Light Slate / placeholder
          light: '#F8FAFC',
          water: '#2563EB',
          success: '#16A34A',
          warning: '#D97706',
          error: '#DC2626',
        },
        water: {
          DEFAULT: '#2563EB', // Professional Blue
          navy: '#17365D', // Deep Navy
          cyan: '#0284C7',
          light: '#EFF6FF',
          border: '#BFDBFE',
        },
        status: {
          success: '#16A34A',
          warning: '#D97706',
          error: '#DC2626',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Fira Code', 'monospace'],
      },
      boxShadow: {
        'subtle': '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        'card': '0 1px 3px 0 rgba(0, 0, 0, 0.08), 0 1px 2px -1px rgba(0, 0, 0, 0.05)',
        'elevated': '0 4px 6px -1px rgba(0, 0, 0, 0.07), 0 2px 4px -2px rgba(0, 0, 0, 0.04)',
        'floating': '0 10px 15px -3px rgba(0, 0, 0, 0.08), 0 4px 6px -4px rgba(0, 0, 0, 0.03)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out forwards',
        'fade-up': 'fadeUp 0.3s ease-out forwards',
        'pulse-subtle': 'pulseSubtle 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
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
          '50%': { opacity: '0.5' },
        },
      },
    },
  },
  plugins: [],
};
