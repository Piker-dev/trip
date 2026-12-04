const v = (n) => 'rgb(var(--c-' + n + ') / <alpha-value>)';
const scale = (p, keys) => Object.fromEntries(keys.map((k) => [k, v(p + '-' + k)]));
export default {
content: ['./index.html', './src/**/*.{ts,tsx}'],
/* Тема приложения переключается атрибутом data-theme — dark:.variant работает от него. */
darkMode: ['class', '[data-theme="dark"]'],
theme: {
extend: {
/* 13 = 3.25rem (52px) — компактная круглая кнопка «+» в каталоге. */
spacing: { 13: '3.25rem' },
fontFamily: {
display: ['Unbounded', 'system-ui', 'sans-serif'],
sans: ['"Golos Text"', 'system-ui', 'sans-serif']
},
colors: {
paper: scale('paper', [50, 100, 200, 300, 400]),
pine: scale('pine', [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]),
trail: scale('trail', [100, 300, 500, 600, 700]),
surface: v('surface'),
mute: scale('mute', [1, 2, 3]),
ok: scale('ok', ['soft', 'ink', 'mid']),
danger: scale('danger', ['soft', 'ink', 'mid']),
info: scale('info', ['soft', 'ink', 'mid'])
},
boxShadow: {
card: '0 1px 2px rgb(var(--c-pine-950) / 0.06), 0 8px 24px -18px rgb(var(--c-pine-950) / 0.28)'
}
}
},
plugins: []
};
