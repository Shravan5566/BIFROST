/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#FFFFFF',
        surface: '#F8FAFC',
        border: '#E2E8F0',
        ink: {
          DEFAULT: '#0F172A',
          secondary: '#475569',
        },
        semantic: {
          emerald: '#059669',
          cyan: '#0284C7',
          amber: '#D97706',
          crimson: '#DC2626',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
        display: ['Bricolage Grotesque', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
        serif: ['DM Serif Display', 'Georgia', 'serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        devanagari: ['Noto Sans Devanagari', 'Inter', 'sans-serif'],
      },
      backgroundImage: {
        'bifrost-spectral': 'linear-gradient(135deg, #059669 0%, #0284C7 52%, #F59E0B 100%)',
      },
    },
  },
  plugins: [],
};
