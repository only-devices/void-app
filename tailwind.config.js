/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Plaid Color Palette
        mint: {
          100: 'rgb(239,255,250)',
          200: 'rgb(216,254,243)',
          300: 'rgb(182,251,233)',
          400: 'rgb(66,240,205)',
          450: 'rgb(16,209,183)',
          500: 'rgb(11,162,153)',
          600: 'rgb(8,129,129)',
          700: 'rgb(5,86,92)',
          800: 'rgb(3,64,73)',
          900: 'rgb(1,46,55)',
          1000: 'rgb(0,29,36)',
        },
        'sky-blue': {
          100: 'rgb(229,252,255)',
          200: 'rgb(204,248,255)',
          300: 'rgb(154,237,254)',
          400: 'rgb(81,210,251)',
          450: 'rgb(13,173,242)',
          500: 'rgb(14,148,216)',
          600: 'rgb(11,123,188)',
          700: 'rgb(7,87,141)',
          800: 'rgb(4,60,103)',
          900: 'rgb(2,41,75)',
          1000: 'rgb(0,23,46)',
        },
        'royal-purple': {
          100: 'rgb(245,245,255)',
          200: 'rgb(230,230,255)',
          300: 'rgb(204,204,255)',
          400: 'rgb(163,163,255)',
          450: 'rgb(139,139,249)',
          500: 'rgb(115,115,237)',
          600: 'rgb(94,94,217)',
          700: 'rgb(68,68,167)',
          800: 'rgb(43,43,130)',
          900: 'rgb(28,28,105)',
          1000: 'rgb(13,13,63)',
        },
        'piggy-bank': {
          100: 'rgb(252,240,255)',
          200: 'rgb(249,219,255)',
          300: 'rgb(245,194,255)',
          400: 'rgb(238,153,255)',
          450: 'rgb(229,116,251)',
          500: 'rgb(212,90,237)',
          600: 'rgb(187,51,215)',
          700: 'rgb(143,41,163)',
          800: 'rgb(103,24,119)',
          900: 'rgb(63,8,73)',
          1000: 'rgb(42,1,50)',
        },
        'gold-standard': {
          100: 'rgb(255,251,240)',
          200: 'rgb(255,246,216)',
          300: 'rgb(255,237,163)',
          400: 'rgb(251,222,81)',
          450: 'rgb(235,203,0)',
          500: 'rgb(163,147,0)',
          600: 'rgb(128,119,0)',
          700: 'rgb(97,94,0)',
          800: 'rgb(77,77,0)',
          900: 'rgb(54,56,0)',
          1000: 'rgb(33,36,0)',
        },
        'credit-lime': {
          100: 'rgb(247,255,240)',
          200: 'rgb(232,254,215)',
          300: 'rgb(210,251,182)',
          400: 'rgb(124,240,66)',
          450: 'rgb(70,218,16)',
          500: 'rgb(41,162,11)',
          600: 'rgb(24,129,8)',
          700: 'rgb(11,92,5)',
          800: 'rgb(3,73,3)',
          900: 'rgb(1,55,3)',
          1000: 'rgb(0,36,2)',
        },
      },
      fontFamily: {
        'plaid-sans': ['Inter', 'system-ui', 'sans-serif'], // Plaid Sans alternative
        'cern': ['system-ui', '-apple-system', 'sans-serif'], // Cern alternative
        'bowery': ['Georgia', 'Times', 'serif'], // Bowery Street alternative for numbers
      },
      animation: {
        'guilloche': 'guilloche 8s linear infinite',
        'shimmer': 'shimmer 2s ease-in-out infinite alternate',
      },
      keyframes: {
        guilloche: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        shimmer: {
          '0%': { opacity: '0.5' },
          '100%': { opacity: '1' },
        },
      },
      backgroundImage: {
        'holographic': 'linear-gradient(45deg, rgb(163,163,255), rgb(81,210,251), rgb(66,240,205), rgb(238,153,255))',
        'currency-pattern': 'radial-gradient(circle at 30% 70%, rgba(163,163,255,0.1) 0%, transparent 50%), radial-gradient(circle at 70% 30%, rgba(81,210,251,0.1) 0%, transparent 50%)',
      },
    },
  },
  plugins: [],
}