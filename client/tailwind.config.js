const c = (v) => `rgb(var(--${v}) / <alpha-value>)`;
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: { bg: c('bg'), surface: c('surface'), ink: c('ink'), muted: c('muted'), line: c('line'), brand: c('brand'), accent: c('accent'), magic: c('pink'), navy: '#0E1330' },
    fontFamily: { display: ['"Bricolage Grotesque"', 'system-ui', 'sans-serif'], sans: ['Figtree', 'system-ui', 'sans-serif'] },
    boxShadow: { soft: '0 1px 2px rgb(40 20 90 / .05), 0 10px 30px -14px rgb(80 40 160 / .22)', glow: '0 8px 30px -8px rgb(168 85 247 / .55)' },
  } },
  plugins: [],
};
