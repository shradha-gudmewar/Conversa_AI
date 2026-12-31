import type { Config } from 'tailwindcss'

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#14213D',
          light: '#1E3158',
          dark: '#0D172B',
        },
        secondary: {
          DEFAULT: '#2563EB',
          hover: '#1D4ED8',
          soft: '#DBEAFE',
        },
        canvas: '#EAF2FF',
        surface: '#FFFFFF',
        accent: {
          DEFAULT: '#16A085',
          hover: '#128770',
          soft: '#CCFBF1',
        },
        borderline: '#DCE6F5',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 24px -4px rgba(20, 33, 61, 0.06), 0 1px 3px rgba(20, 33, 61, 0.04)',
        elevated: '0 12px 32px -6px rgba(20, 33, 61, 0.12)',
        glow: '0 0 0 10px rgba(37, 99, 235, 0.18)',
        orb: '0 0 60px rgba(37, 99, 235, 0.45)',
      },
      keyframes: {
        pulseRing: {
          '0%': { transform: 'scale(0.95)', opacity: '0.65' },
          '50%': { transform: 'scale(1.08)', opacity: '0.25' },
          '100%': { transform: 'scale(0.95)', opacity: '0.65' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        eqBar: {
          '0%, 100%': { height: '20%' },
          '50%': { height: '100%' },
        },
      },
      animation: {
        'pulse-ring': 'pulseRing 2.6s ease-in-out infinite',
        'float-slow': 'floatSlow 4s ease-in-out infinite',
        'eq-bar': 'eqBar 0.9s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}

export default config
