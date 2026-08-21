/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Deep space background ramp
        void: {
          950: '#04060a',
          900: '#070b12',
          850: '#0a0f17',
          800: '#0d131c',
          700: '#121a26',
          600: '#1a2433',
          500: '#243044',
        },
        // Ice-blue / cyan accent
        ice: {
          50: '#e6f7fb',
          100: '#c2ecf3',
          200: '#8fd9e8',
          300: '#57c2db',
          400: '#2fa9c8',
          500: '#1a8aab',
          600: '#136d88',
          700: '#0f5469',
          800: '#0c3f50',
          900: '#082a38',
        },
        // Status semantics
        nominal: {
          DEFAULT: '#3ee08f',
          dark: '#1a7a4a',
          glow: 'rgba(62,224,143,0.35)',
        },
        warning: {
          DEFAULT: '#ffb547',
          dark: '#9a6a1f',
          glow: 'rgba(255,181,71,0.35)',
        },
        critical: {
          DEFAULT: '#ff4d5e',
          dark: '#8a1f2a',
          glow: 'rgba(255,77,94,0.4)',
        },
        // Hull metal tones
        hull: {
          light: '#c9ccd1',
          mid: '#8a8f97',
          dark: '#4a4f57',
          gold: '#d4a64a',
        },
      },
      fontFamily: {
        mono: ['"JetBrains Mono"', '"Fira Code"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '0.9rem' }],
      },
      boxShadow: {
        'glow-ice': '0 0 12px rgba(47,169,200,0.25)',
        'glow-nominal': '0 0 12px rgba(62,224,143,0.3)',
        'glow-warning': '0 0 12px rgba(255,181,71,0.3)',
        'glow-critical': '0 0 14px rgba(255,77,94,0.4)',
        'inset-line': 'inset 0 0 0 1px rgba(47,169,200,0.12)',
      },
      animation: {
        'pulse-slow': 'pulse 2.5s cubic-bezier(0.4,0,0.6,1) infinite',
        'scan': 'scan 6s linear infinite',
        'flicker': 'flicker 3s linear infinite',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        flicker: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },
    },
  },
  plugins: [],
};
