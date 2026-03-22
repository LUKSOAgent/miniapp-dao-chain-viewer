import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      screens: {
        xs: '480px',
      },
      colors: {
        lukso: '#FE005B',
        ethereum: '#627EEA',
        base: '#0052FF',
        dark: {
          bg: '#0A0A0F',
          card: '#12121A',
          border: '#1E1E2E',
        },
      },
      animation: {
        'gradient': 'gradient 15s ease infinite',
        'shimmer': 'shimmer 2s infinite',
        'pulse-glow': 'pulse-glow 3s ease-in-out infinite',
        'float': 'float 4s ease-in-out infinite',
        'shimmer-text': 'shimmer-text 3s linear infinite',
        'live-pulse': 'live-pulse 2s ease-in-out infinite',
        'slide-in': 'slide-in-from-top 0.4s ease-out',
      },
      keyframes: {
        gradient: {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'pulse-glow': {
          '0%, 100%': {
            boxShadow: '0 0 20px rgba(254, 0, 91, 0.1), 0 0 60px rgba(254, 0, 91, 0.05)',
          },
          '50%': {
            boxShadow: '0 0 30px rgba(254, 0, 91, 0.2), 0 0 80px rgba(254, 0, 91, 0.1)',
          },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        'shimmer-text': {
          '0%': { backgroundPosition: '-200% center' },
          '100%': { backgroundPosition: '200% center' },
        },
        'live-pulse': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.5', transform: 'scale(1.5)' },
        },
        'slide-in-from-top': {
          '0%': { opacity: '0', transform: 'translateY(-16px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
      },
    },
  },
  plugins: [],
}

export default config
