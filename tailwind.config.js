/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // Portal brand purple. Numeric shades so the dark-theme generator understands them.
      colors: {
        brand: {
          50: '#faf5fb',  // tint: table head, filter bar
          100: '#f5e6f7', // soft: selected, icon tiles
          200: '#e6cce6', // line: borders
          600: '#800080', // brand: buttons, links, active
          700: '#660066', // hover
          900: '#5c005c', // deep: headings on tinted areas
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', 'serif'],
      },
    },
  },
  plugins: [],
}

