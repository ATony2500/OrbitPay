import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // OrbitPay design system
        navy: {
          50: '#e8f0fe',
          100: '#c5d6fc',
          200: '#9db8f8',
          300: '#7499f4',
          400: '#4f7ef1',
          500: '#2a63ed',
          600: '#1a4fc9',
          700: '#0f3ba6',
          800: '#092882',
          900: '#03175f',
          950: '#000d3b',
        },
        electric: {
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
        },
        violet: {
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
        },
        surface: {
          DEFAULT: '#0f172a',
          card: '#1e293b',
          border: '#334155',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'orbit-gradient': 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
      },
    },
  },
  plugins: [],
};

export default config;
