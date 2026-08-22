/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        space: {
          950: '#020408',
          900: '#050d1a',
          800: '#0a1628',
          700: '#0f2040',
          600: '#162d55',
        },
        cyan: {
          400: '#22d3ee',
          500: '#06b6d4',
        },
        risk: {
          safe:     '#22c55e',
          low:      '#84cc16',
          moderate: '#f59e0b',
          high:     '#f97316',
          critical: '#ef4444',
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'glow': 'glow 2s ease-in-out infinite',
        'scan': 'scan 3s linear infinite',
        'float': 'float 4s ease-in-out infinite',
      },
      keyframes: {
        glow: {
          '0%,100%': { boxShadow: '0 0 8px #22d3ee55, 0 0 16px #22d3ee33' },
          '50%': { boxShadow: '0 0 20px #22d3ee88, 0 0 40px #22d3ee55' },
        },
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}
