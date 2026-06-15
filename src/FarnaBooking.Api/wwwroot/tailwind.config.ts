import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#00A596',
        'primary-dark': '#008A82',
        'primary-light': '#E6F7F6',
        ink: '#1A1A1A',
        muted: '#6B7280',
        border: '#E5E7EB',
        error: '#DC2626',
        'error-light': '#FEF2F2',
      },
      borderRadius: { card: '12px' },
      fontFamily: { sans: ['"Source Sans 3"', 'system-ui', 'sans-serif'] },
    },
  },
  plugins: [],
} satisfies Config;
