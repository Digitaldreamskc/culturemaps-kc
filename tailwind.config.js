/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        paper: '#f6f1e8',
        ink: '#1e1a17',
        pine: '#0f5c56',
        clay: '#b5522a',
        mist: '#e4d9c8',
        foam: '#fffdf8',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(30, 26, 23, 0.04), 0 16px 40px rgba(30, 26, 23, 0.07)',
      },
    },
  },
  plugins: [],
};
