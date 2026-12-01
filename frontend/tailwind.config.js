/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        cream: { 50: '#FFF9EF', 100: '#FBEEDB', 200: '#F4E1C4', 300: '#EACDA4' },
        choco: { 950: '#1A0C06', 900: '#2A140C', 800: '#3A1E13', 700: '#4F2C1E', 500: '#7A5443', 300: '#B39484' },
        glaze: { 100: '#FDE3EC', 300: '#F799B9', 400: '#F2689A', 500: '#E8457A', 600: '#C92E62' },
        flame: { 100: '#FFE6D2', 300: '#FFB27A', 400: '#FF8A3D', 500: '#F2711C', 600: '#D9541A' },
        dough: { 100: '#FDF0D5', 300: '#F6CC7E', 400: '#F1B653', 500: '#E39B2D', 600: '#C27F17' },
        mint: { 100: '#DDF4E8', 500: '#2E9E6B', 600: '#22825A' },
      },
      fontFamily: {
        sans: ['Rubik', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        sticker: '0 4px 0 0 #2A140C',
        'sticker-sm': '0 2px 0 0 #2A140C',
        'sticker-lg': '0 6px 0 0 #2A140C',
      },
      keyframes: {
        'pop-in': { '0%': { transform: 'scale(.6)', opacity: 0 }, '70%': { transform: 'scale(1.08)' }, '100%': { transform: 'scale(1)', opacity: 1 } },
        'rise': { '0%': { transform: 'translateY(12px)', opacity: 0 }, '100%': { transform: 'translateY(0)', opacity: 1 } },
        'wiggle': { '0%,100%': { transform: 'rotate(-4deg)' }, '50%': { transform: 'rotate(4deg)' } },
        'flicker': { '0%,100%': { transform: 'scaleY(1)', opacity: 1 }, '50%': { transform: 'scaleY(1.08)', opacity: .9 } },
        'sheet-up': { '0%': { transform: 'translateY(100%)' }, '100%': { transform: 'translateY(0)' } },
        'fade': { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
      },
      animation: {
        'pop-in': 'pop-in .35s cubic-bezier(.34,1.56,.64,1) both',
        rise: 'rise .4s ease-out both',
        wiggle: 'wiggle 2.4s ease-in-out infinite',
        flicker: 'flicker 1.6s ease-in-out infinite',
        'sheet-up': 'sheet-up .28s cubic-bezier(.2,.9,.3,1) both',
        fade: 'fade .2s ease-out both',
      },
    },
  },
  plugins: [],
};
