const healthcare = {
  50: '#eff9f6',
  100: '#def2ec',
  200: '#b8e4d9',
  300: '#91d4c5',
  400: '#66bba9',
  500: '#168574',
  600: '#087363',
  700: '#096353',
  800: '#115244',
  900: '#164437',
  950: '#0a2d25',
};

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx,ts,tsx}'
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif']
      },
      colors: {
        sky: healthcare,
        blue: healthcare,
        cyan: healthcare,
        primary: {
          DEFAULT: '#0b927d',
          dark: '#087363',
          light: '#66bba9'
        },
        accent: {
          DEFAULT: '#168574',
          dark: '#096353',
          light: '#91d4c5'
        },
        success: '#146738',
        danger: '#a62030',
        warning: '#855500'
      },
      boxShadow: {
        soft: '0 2px 10px rgba(0,0,0,0.08)'
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem'
      },
      animation: {
        'float-slow': 'float 8s ease-in-out infinite',
        'float-medium': 'float 6s ease-in-out infinite',
        'float-fast': 'float 4s ease-in-out infinite',
        'pulse-slow': 'pulse-glow 4s ease-in-out infinite',
        'pulse-medium': 'pulse-glow 3s ease-in-out infinite',
        'pulse-fast': 'pulse-glow 2s ease-in-out infinite',
        'bounce-slow': 'bounce 3s infinite',
        'bounce-medium': 'bounce 2s infinite 0.2s',
        'bounce-fast': 'bounce 2s infinite 0.4s',
        'wave': 'wave 8s ease-in-out infinite',
        'heartbeat': 'heartbeat 1.5s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-20px) rotate(5deg)' },
        },
        'pulse-glow': {
          '0%, 100%': { opacity: '0.3', transform: 'scale(1)' },
          '50%': { opacity: '0.6', transform: 'scale(1.1)' },
        },
        wave: {
          '0%, 100%': { d: 'path("M0,60 C360,120 720,0 1080,60 C1260,90 1380,90 1440,60 L1440,120 L0,120 Z")' },
          '50%': { d: 'path("M0,80 C360,20 720,100 1080,40 C1260,20 1380,60 1440,80 L1440,120 L0,120 Z")' },
        },
        heartbeat: {
          '0%, 100%': { transform: 'scale(1)' },
          '14%': { transform: 'scale(1.3)' },
          '28%': { transform: 'scale(1)' },
          '42%': { transform: 'scale(1.3)' },
          '70%': { transform: 'scale(1)' },
        }
      }
    }
  },
  darkMode: 'class',
  plugins: []
};
