import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './src/app/**/*.{js,ts,jsx,tsx}',
    './src/components/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        khmer: ['var(--font-khmer)', 'var(--font-sans)', 'ui-sans-serif', 'sans-serif'],
      },
      boxShadow: {
        card: '0 20px 50px rgba(15, 23, 42, 0.08)',
      },
      colors: {
        brand: {
          50: '#f4ffe9',
          100: '#e4ffd0',
          200: '#c7ffa0',
          300: '#a6ff66',
          400: '#8bf233',
          500: '#76e026',
          600: '#56b81a',
          700: '#3f8d17',
          800: '#326f18',
          900: '#1f4310',
          950: '#071006',
        },
      },
    },
  },
  plugins: [],
};

export default config;
