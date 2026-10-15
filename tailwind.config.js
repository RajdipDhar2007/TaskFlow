/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./src/**/*.{js,jsx,ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        base: {
          950: '#07070b',
          900: '#0c0c14',
          850: '#111119',
          800: '#16161f',
          700: '#1e1e2a',
          600: '#28283a',
          500: '#3a3a52',
        },
        // Values reference CSS variables (see src/lib/theme.js + index.css)
        // so the whole palette re-colors live when the user changes their
        // accent color in Settings, instead of being baked in at build time.
        accent: {
          DEFAULT: 'rgb(var(--accent-500) / <alpha-value>)',
          50: 'rgb(var(--accent-50) / <alpha-value>)',
          100: 'rgb(var(--accent-100) / <alpha-value>)',
          200: 'rgb(var(--accent-200) / <alpha-value>)',
          300: 'rgb(var(--accent-300) / <alpha-value>)',
          400: 'rgb(var(--accent-400) / <alpha-value>)',
          500: 'rgb(var(--accent-500) / <alpha-value>)',
          600: 'rgb(var(--accent-600) / <alpha-value>)',
          700: 'rgb(var(--accent-700) / <alpha-value>)',
          800: 'rgb(var(--accent-800) / <alpha-value>)',
          900: 'rgb(var(--accent-900) / <alpha-value>)',
        },
        gold: {
          DEFAULT: '#f4c95d',
          light: '#ffe9ad',
          dark: '#c9962f',
        },
        success: '#3ddc97',
        warning: '#f4b740',
        danger: '#ff5c7c',
      },
      fontFamily: {
        sans: ['"Inter"', '"Segoe UI"', 'system-ui', 'sans-serif'],
        display: ['"Sora"', '"Inter"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        glow: '0 0 40px -10px rgb(var(--accent-500) / 0.55)',
        card: '0 8px 30px -12px rgba(0,0,0,0.45)',
        'card-hover': '0 16px 45px -14px rgba(0,0,0,0.55)',
        gold: '0 0 24px -6px rgba(244,201,93,0.65)',
      },
      backgroundImage: {
        'grain': "radial-gradient(circle at 20% 20%, rgb(var(--accent-500) / 0.14), transparent 40%), radial-gradient(circle at 80% 0%, rgb(var(--accent-400) / 0.10), transparent 40%), radial-gradient(circle at 50% 100%, rgba(255,92,124,0.08), transparent 45%)",
        'gold-shine': 'linear-gradient(110deg, #c9962f 20%, #f4c95d 35%, #ffe9ad 45%, #f4c95d 55%, #c9962f 80%)',
      },
      keyframes: {
        shine: {
          '0%': { backgroundPosition: '0% 50%' },
          '100%': { backgroundPosition: '200% 50%' },
        },
        floaty: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        popIn: {
          '0%': { transform: 'scale(0.85)', opacity: 0 },
          '100%': { transform: 'scale(1)', opacity: 1 },
        },
        pulseRing: {
          '0%': { boxShadow: '0 0 0 0 rgba(124,92,255,0.5)' },
          '100%': { boxShadow: '0 0 0 14px rgba(124,92,255,0)' },
        },
      },
      animation: {
        shine: 'shine 3s linear infinite',
        floaty: 'floaty 4s ease-in-out infinite',
        popIn: 'popIn 0.25s cubic-bezier(.2,1.3,.4,1)',
        pulseRing: 'pulseRing 1.6s cubic-bezier(0,0,.2,1) infinite',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
