#!/usr/bin/env node
/*
 * update-1.0.2.mjs — обновление PWA «В дорогу» 1.0.1 → 1.0.2.
 * Запуск:  node update-1.0.2.mjs   (в корне проекта, рядом с package.json)
 *
 * 1. iOS: viewport-fit=cover, 100dvh, safe-area отступы шапки и таб-бара.
 * 2. Рыболовные иконки: удочка (Снасти), червяк (Еда рыб), парусник (завершение),
 *    логотип «камыши и река» + PNG-иконки на сплошном фоне #1c4532.
 * 3. Погода: одно поле «Куда едем» (debounce 400 мс, Enter/blur → первый результат,
 *    мгновенное сохранение в базу и отправка в GitHub).
 * 4. CSV: Название;Категория;Место хранения;Количество;Комментарий (экспорт и импорт).
 * 5. Версия 1.0.2.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = process.cwd();
if (!fs.existsSync(path.join(ROOT, 'package.json')) || !fs.existsSync(path.join(ROOT, 'src'))) {
  console.error('Запустите update-1.0.2.mjs в корне проекта «В дорогу» (там, где package.json и src/).');
  process.exit(1);
}

let count = 0;
function write(rel, content) {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const text = content.replace(/^\n/, '');
  fs.writeFileSync(full, text.endsWith('\n') ? text : text + '\n', 'utf8');
  count++;
  console.log('  ~ ' + rel);
}
function writeJson(rel, obj) {
  write(rel, JSON.stringify(obj, null, 2));
}

console.log('\nВ дорогу — обновление до 1.0.2 (рыболовный релиз)\n');

/* ═══════════════ package.json (мердж: версия 1.0.2) ═══════════════ */
const FALLBACK_PKG = {
  name: 'v-dorogu',
  private: true,
  version: '1.0.2',
  type: 'module',
  scripts: {
    icons: 'node scripts/generate-icons.mjs',
    predev: 'npm run icons',
    dev: 'vite',
    prebuild: 'npm run icons',
    build: 'tsc --noEmit && vite build',
    preview: 'vite preview'
  },
  dependencies: {
    '@fontsource/golos-text': '^5.1.0',
    '@fontsource/unbounded': '^5.1.0',
    'idb-keyval': '^6.2.1',
    'lucide-react': '^0.451.0',
    'qrcode.react': '^4.1.0',
    react: '^18.3.1',
    'react-dom': '^18.3.1'
  },
  devDependencies: {
    '@types/react': '^18.3.11',
    '@types/react-dom': '^18.3.1',
    '@vitejs/plugin-react': '^4.3.2',
    autoprefixer: '^10.4.20',
    postcss: '^8.4.47',
    tailwindcss: '^3.4.13',
    typescript: '^5.6.2',
    vite: '^5.4.8',
    'vite-plugin-pwa': '^0.20.5',
    'workbox-window': '^7.1.0'
  }
};
let pkg;
try {
  pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
} catch {
  pkg = FALLBACK_PKG;
}
pkg.version = '1.0.2';
writeJson('package.json', pkg);

/* ═══════════════ index.html (iOS viewport / standalone) ═══════════════ */
write('index.html', `
<!doctype html>
<html lang="ru" data-theme="light">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>В дорогу — семейные сборы</title>
<meta name="description" content="Семейный чек-лист сборов на рыбалку и выезды на природу: каталог вещей, ответственные, архив поездок и погода на даты выезда." />
<meta name="theme-color" content="#152D20" />
<link rel="icon" href="/trip/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/trip/icon-192.png" type="image/png" sizes="192x192" />
<link rel="apple-touch-icon" href="/trip/apple-touch-icon.png" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-title" content="В дорогу" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<script>
try {
var t = localStorage.getItem('vd:theme');
if (t === 'dark' || t === 'light') document.documentElement.dataset.theme = t;
else if (window.matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.dataset.theme = 'dark';
} catch (e) {}
</script>
</head>
<body>
<div id="root"></div>
<script type="module" src="/src/main.tsx"></script>
</body>
</html>
`);

/* ═══════════════ src/index.css (100dvh + цвет фона без пустой полосы) ═══════════════ */
write('src/index.css', `
@tailwind base;
@tailwind components;
@tailwind utilities;
:root {
--c-paper-50: 251 249 243;
--c-paper-100: 243 239 228;
--c-paper-200: 228 221 203;
--c-paper-300: 207 197 172;
--c-paper-400: 179 167 139;
--c-pine-50: 239 245 240;
--c-pine-100: 223 234 225;
--c-pine-200: 195 216 201;
--c-pine-300: 147 180 159;
--c-pine-400: 92 143 110;
--c-pine-500: 53 112 78;
--c-pine-600: 44 90 63;
--c-pine-700: 35 74 52;
--c-pine-800: 26 56 38;
--c-pine-900: 18 41 28;
--c-pine-950: 11 31 20;
--c-trail-100: 253 240 210;
--c-trail-300: 247 200 96;
--c-trail-500: 224 138 0;
--c-trail-600: 178 106 0;
--c-trail-700: 138 82 0;
--c-surface: 255 255 255;
--c-mute-1: 107 117 102;
--c-mute-2: 85 96 82;
--c-mute-3: 61 71 57;
--c-ok-soft: 228 245 210;
--c-ok-ink: 47 93 20;
--c-ok-mid: 76 138 31;
--c-danger-soft: 252 227 230;
--c-danger-ink: 168 16 42;
--c-danger-mid: 216 30 63;
--c-info-soft: 220 234 251;
--c-info-ink: 20 72 127;
--c-info-mid: 30 111 191;
--u-blue-soft: 227 235 253;   --u-blue-ink: 27 58 158;    --u-blue-base: 37 99 235;
--u-pink-soft: 252 228 240;   --u-pink-ink: 157 20 78;    --u-pink-base: 219 39 119;
--u-green-soft: 220 245 227;  --u-green-ink: 19 105 52;   --u-green-base: 22 163 74;
--u-amber-soft: 253 240 210;  --u-amber-ink: 138 82 0;    --u-amber-base: 224 138 0;
--u-violet-soft: 235 230 254; --u-violet-ink: 88 32 176;  --u-violet-base: 139 92 246;
--u-cyan-soft: 207 240 246;   --u-cyan-ink: 12 92 112;    --u-cyan-base: 6 182 212;
--u-red-soft: 253 226 226;    --u-red-ink: 153 22 22;     --u-red-base: 225 45 45;
--u-lime-soft: 232 247 203;   --u-lime-ink: 63 98 18;     --u-lime-base: 132 204 22;
--frame: 12 31 21;
--hero-a: 18 41 28;
--hero-b: 35 74 52;
--hero-c: 44 90 63;
--glow-a: 245 158 11;
--glow-b: 37 99 235;
--strike: 122 163 138;
--scroll-thumb: 195 216 201;
--scroll-hover: 53 112 78;
}
html[data-theme='dark'] {
--c-paper-50: 14 22 19;
--c-paper-100: 21 31 26;
--c-paper-200: 34 48 40;
--c-paper-300: 51 68 58;
--c-paper-400: 74 93 81;
--c-pine-50: 22 48 31;
--c-pine-100: 27 58 42;
--c-pine-200: 36 82 59;
--c-pine-300: 47 108 76;
--c-pine-400: 62 155 107;
--c-pine-500: 87 194 136;
--c-pine-600: 42 127 80;
--c-pine-700: 34 104 66;
--c-pine-800: 211 228 211;
--c-pine-900: 230 240 230;
--c-pine-950: 242 248 242;
--c-trail-100: 51 39 14;
--c-trail-300: 255 194 77;
--c-trail-500: 245 158 11;
--c-trail-600: 255 178 36;
--c-trail-700: 255 208 138;
--c-surface: 24 35 29;
--c-mute-1: 143 163 150;
--c-mute-2: 169 188 175;
--c-mute-3: 198 214 201;
--c-ok-soft: 30 48 20;
--c-ok-ink: 181 228 140;
--c-ok-mid: 143 209 79;
--c-danger-soft: 59 22 32;
--c-danger-ink: 255 143 163;
--c-danger-mid: 244 63 94;
--c-info-soft: 16 40 61;
--c-info-ink: 124 196 245;
--c-info-mid: 56 163 240;
--u-blue-soft: 22 35 61;    --u-blue-ink: 158 190 250;  --u-blue-base: 76 141 246;
--u-pink-soft: 55 22 40;    --u-pink-ink: 249 168 212;  --u-pink-base: 236 72 153;
--u-green-soft: 20 48 30;   --u-green-ink: 134 230 165; --u-green-base: 34 197 94;
--u-amber-soft: 51 39 14;   --u-amber-ink: 255 205 120; --u-amber-base: 245 158 11;
--u-violet-soft: 38 28 66;  --u-violet-ink: 196 176 253;--u-violet-base: 139 92 246;
--u-cyan-soft: 14 44 54;    --u-cyan-ink: 126 224 240;  --u-cyan-base: 34 211 238;
--u-red-soft: 58 22 24;     --u-red-ink: 255 160 160;   --u-red-base: 248 80 80;
--u-lime-soft: 33 48 16;    --u-lime-ink: 190 242 130;  --u-lime-base: 163 230 53;
--frame: 6 11 9;
--hero-a: 10 30 24;
--hero-b: 20 64 46;
--hero-c: 31 107 69;
--glow-a: 245 158 11;
--glow-b: 56 189 248;
--strike: 78 143 107;
--scroll-thumb: 51 68 58;
--scroll-hover: 87 194 136;
}
@layer base {
/* iOS: динамическая высота вьюпорта + тёплый фон под safe-area, чтобы снизу не было пустой полосы. */
html, body, #root { height: 100%; min-height: 100dvh; background-color: #f4f1ea; }
html[data-theme='dark'], html[data-theme='dark'] body, html[data-theme='dark'] #root { background-color: #0e1613; }
body {
@apply bg-paper-50 font-sans text-pine-950 antialiased;
overscroll-behavior: none;
-webkit-tap-highlight-color: transparent;
}
* { -webkit-tap-highlight-color: transparent; }
:focus-visible { @apply outline-none ring-2 ring-pine-500 ring-offset-2 ring-offset-paper-50; }
input, textarea, select, button { font: inherit; }
input[type='date'] { min-width: 0; }
}
@layer utilities {
.frame-bg { background: rgb(var(--frame)); }
.hero-bg { background: linear-gradient(135deg, rgb(var(--hero-a)), rgb(var(--hero-b)) 55%, rgb(var(--hero-c))); }
.brand-chip { background: linear-gradient(135deg, rgb(var(--hero-b)), rgb(var(--hero-c))); }
.glow-a { background: radial-gradient(closest-side, rgb(var(--glow-a) / 0.28), transparent); }
.glow-b { background: radial-gradient(closest-side, rgb(var(--glow-b) / 0.22), transparent); }
.topo {
background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='280' height='280' viewBox='0 0 280 280' fill='none' stroke='%23ffffff' stroke-opacity='0.06' stroke-width='1.3'%3E%3Cpath d='M0 34c46-16 92 14 140 2s94-26 140-8'/%3E%3Cpath d='M0 78c46-16 92 14 140 2s94-26 140-8'/%3E%3Cpath d='M0 122c46-16 92 14 140 2s94-26 140-8'/%3E%3Cpath d='M0 166c46-16 92 14 140 2s94-26 140-8'/%3E%3Cpath d='M0 210c46-16 92 14 140 2s94-26 140-8'/%3E%3Cpath d='M0 254c46-16 92 14 140 2s94-26 140-8'/%3E%3Cpath d='M196 150c16-12 40-8 48 8s-6 36-26 36-40-30-22-44z'/%3E%3Cpath d='M204 160c10-8 26-5 31 5s-4 24-17 24-26-20-14-29z'/%3E%3C/svg%3E");
}
.grain::before {
content: '';
position: absolute;
inset: 0;
pointer-events: none;
background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.05'/%3E%3C/svg%3E");
}
.nice-scroll { scrollbar-width: thin; scrollbar-color: rgb(var(--scroll-thumb)) transparent; }
.nice-scroll::-webkit-scrollbar { width: 5px; height: 5px; }
.nice-scroll::-webkit-scrollbar-track { background: transparent; margin: 6px 0; }
.nice-scroll::-webkit-scrollbar-thumb { background: rgb(var(--scroll-thumb)); border-radius: 99px; }
.nice-scroll::-webkit-scrollbar-thumb:hover { background: rgb(var(--scroll-hover)); }
.no-scrollbar { scrollbar-width: none; }
.no-scrollbar::-webkit-scrollbar { display: none; }
.pb-safe { padding-bottom: max(env(safe-area-inset-bottom), 8px); }
.pt-safe { padding-top: max(env(safe-area-inset-top), 12px); }
.strike { position: relative; }
.strike::after {
content: '';
position: absolute;
left: -2px; right: -2px; top: 55%;
height: 2px;
border-radius: 2px;
background: rgb(var(--strike));
transform: scaleX(0);
transform-origin: left center;
transition: transform 0.3s ease 0.05s;
}
.is-packed .strike::after { transform: scaleX(1); }
.theme-fade * { transition: background-color 0.3s ease, border-color 0.3s ease, color 0.3s ease; }
}
@keyframes vd-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
@keyframes vd-pop { 0% { transform: scale(0.4); } 70% { transform: scale(1.25); } 100% { transform: scale(1); } }
@keyframes vd-toast { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
@keyframes vd-wave { 0%, 100% { transform: rotate(-8deg); } 50% { transform: rotate(10deg); } }
@keyframes vd-shine { to { transform: translateX(100%); } }
.anim-rise { animation: vd-rise 0.42s cubic-bezier(0.22, 1, 0.36, 1) both; }
.anim-pop { animation: vd-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1); }
.anim-toast { animation: vd-toast 0.3s cubic-bezier(0.22, 1, 0.36, 1); }
.anim-wave { animation: vd-wave 1s ease-in-out infinite; transform-origin: bottom left; }
.shine::after {
content: '';
position: absolute;
inset: 0;
background: linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.35) 50%, transparent 70%);
transform: translateX(-100%);
animation: vd-shine 2.6s infinite;
}
@media (prefers-reduced-motion: reduce) {
*, *::before, *::after {
animation-duration: 0.01ms !important;
animation-iteration-count: 1 !important;
transition-duration: 0.01ms !important;
}
}
`);

/* ═══════════════ vite.config.ts (манифест с новыми иконками) ═══════════════ */
write('vite.config.ts', `
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
export default defineConfig({
base: '/trip/',
plugins: [
react(),
VitePWA({
registerType: 'autoUpdate',
includeAssets: ['favicon.svg', 'icon.svg', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'],
manifest: {
name: 'В дорогу — семейные сборы',
short_name: 'В дорогу',
description: 'Семейный чек-лист сборов на рыбалку и выезды на природу: каталог вещей, ответственные, архив поездок и погода.',
lang: 'ru',
dir: 'ltr',
start_url: '/trip/',
scope: '/trip/',
id: '/trip/',
display: 'standalone',
orientation: 'portrait',
background_color: '#1c4532',
theme_color: '#152D20',
categories: ['travel', 'productivity', 'lifestyle'],
icons: [
{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
{ src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' }
]
},
workbox: {
globPatterns: ['**/*.{js,css,html,svg,png,woff,woff2}'],
navigateFallback: '/trip/index.html',
cleanupOutdatedCaches: true,
clientsClaim: true,
skipWaiting: true,
maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
runtimeCaching: [
{
urlPattern: /^https:\\/\\/api\\.open-meteo\\.com\\/.*/i,
handler: 'NetworkFirst',
options: {
cacheName: 'open-meteo-forecast',
networkTimeoutSeconds: 6,
expiration: { maxEntries: 60, maxAgeSeconds: 86400 },
cacheableResponse: { statuses: [0, 200] }
}
},
{
urlPattern: /^https:\\/\\/geocoding-api\\.open-meteo\\.com\\/.*/i,
handler: 'NetworkFirst',
options: {
cacheName: 'open-meteo-geocoding',
networkTimeoutSeconds: 6,
expiration: { maxEntries: 80, maxAgeSeconds: 604800 },
cacheableResponse: { statuses: [0, 200] }
}
},
{
urlPattern: /^https:\\/\\/api\\.github\\.com\\/.*/i,
handler: 'NetworkOnly'
}
]
},
devOptions: { enabled: false }
})
],
server: { host: true, port: 5173 }
});
`);

/* ═══════════════ .gitignore (новые имена генерируемых иконок) ═══════════════ */
write('.gitignore', `
node_modules
dist
dev-dist
.DS_Store
public/icon-192.png
public/icon-512.png
public/maskable-512x512.png
public/apple-touch-icon.png
`);

/* ═══════════════ scripts/generate-icons.mjs (камыши и река, чистый JS PNG) ═══════════════ */
write('scripts/generate-icons.mjs', `
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'public');
mkdirSync(outDir, { recursive: true });
const CRC_TABLE = (() => {
const t = new Int32Array(256);
for (let n = 0; n < 256; n++) {
let c = n;
for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
t[n] = c;
}
return t;
})();
function crc32(buf) {
let c = 0xffffffff;
for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
const len = Buffer.alloc(4);
len.writeUInt32BE(data.length, 0);
const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
const crc = Buffer.alloc(4);
crc.writeUInt32BE(crc32(body), 0);
return Buffer.concat([len, body, crc]);
}
function encodePNG(size, rgba) {
const stride = size * 4 + 1;
const raw = Buffer.alloc(stride * size);
for (let y = 0; y < size; y++) {
raw[y * stride] = 0;
rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(size, 0);
ihdr.writeUInt32BE(size, 4);
ihdr[8] = 8;
ihdr[9] = 6;
return Buffer.concat([
Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
chunk('IHDR', ihdr),
chunk('IDAT', deflateSync(raw, { level: 9 })),
chunk('IEND', Buffer.alloc(0))
]);
}
/* Логотип 1.0.2: берег реки с камышами. Фон сплошной #1c4532, линии светлые #F6F2E8. */
const BG = [28, 69, 50];
const INK = [246, 242, 232];
const cubic = (p0, p1, p2, p3, n = 20) => {
const pts = [];
for (let i = 0; i <= n; i++) {
const t = i / n;
const a = (1 - t) * (1 - t) * (1 - t);
const b = 3 * (1 - t) * (1 - t) * t;
const c = 3 * (1 - t) * t * t;
const d = t * t * t;
pts.push([
a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0],
a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]
]);
}
return pts;
};
const seg = (a, b) => [a, b];
const wave = (y) => {
const pts = [];
for (let x = 36; x <= 60.001; x += 0.8) pts.push([x, y - 1.6 * Math.sin(((x - 36) * Math.PI) / 8)]);
return pts;
};
/* Геометрия в пространстве 64x64 (совпадает с SVG-логотипом). w — половина толщины штриха. */
const SHAPES = [
{ pts: cubic([16, 57], [16.4, 46], [17, 34], [17.4, 24]), w: 1.3 },
{ pts: seg([17.6, 21], [18, 12]), w: 3.25 },
{ pts: seg([18, 10], [18.3, 5]), w: 1.0 },
{ pts: cubic([27, 57], [27.4, 50], [27.8, 44], [28.2, 36]), w: 1.3 },
{ pts: seg([28.4, 33], [28.8, 25]), w: 2.75 },
{ pts: seg([28.9, 23], [29.2, 18]), w: 1.0 },
{ pts: cubic([16.5, 55], [11, 50], [8.5, 44], [9, 36]), w: 1.1 },
{ pts: cubic([27.5, 55], [32, 51], [34, 46], [33.5, 40]), w: 1.1 },
{ pts: cubic([5, 57.5], [14, 55.5], [24, 55.5], [33, 57.5]), w: 1.2 },
{ pts: wave(34), w: 1.2 },
{ pts: wave(43), w: 1.2 },
{ pts: wave(52), w: 1.2 }
];
const NORM = SHAPES.map((s) => {
const pts = s.pts.map((p) => [p[0] / 64, p[1] / 64]);
let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
for (const p of pts) {
minX = Math.min(minX, p[0]); minY = Math.min(minY, p[1]);
maxX = Math.max(maxX, p[0]); maxY = Math.max(maxY, p[1]);
}
const w = s.w / 64;
return { pts, w, minX: minX - w, minY: minY - w, maxX: maxX + w, maxY: maxY + w };
});
function distSqToSegment(px, py, ax, ay, bx, by) {
const dx = bx - ax;
const dy = by - ay;
const len2 = dx * dx + dy * dy;
let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
t = t < 0 ? 0 : t > 1 ? 1 : t;
const qx = ax + dx * t - px;
const qy = ay + dy * t - py;
return qx * qx + qy * qy;
}
function inkAt(u, v) {
for (const s of NORM) {
if (u < s.minX || u > s.maxX || v < s.minY || v > s.maxY) continue;
const r2 = s.w * s.w;
const pts = s.pts;
for (let i = 0; i < pts.length - 1; i++) {
if (distSqToSegment(u, v, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]) <= r2) return true;
}
}
return false;
}
function render(size, opts) {
const maskable = Boolean(opts && opts.maskable);
const zoom = maskable ? 0.8 : 1;
const buf = Buffer.alloc(size * size * 4);
const ss = 2;
for (let y = 0; y < size; y++) {
for (let x = 0; x < size; x++) {
let hits = 0;
for (let sy = 0; sy < ss; sy++) {
for (let sx = 0; sx < ss; sx++) {
const px = x + (sx + 0.5) / ss;
const py = y + (sy + 0.5) / ss;
const u = (px / size - 0.5) / zoom + 0.5;
const v = (py / size - 0.5) / zoom + 0.5;
if (inkAt(u, v)) hits++;
}
}
const t = hits / (ss * ss);
const i = (y * size + x) * 4;
buf[i] = Math.round(BG[0] + (INK[0] - BG[0]) * t);
buf[i + 1] = Math.round(BG[1] + (INK[1] - BG[1]) * t);
buf[i + 2] = Math.round(BG[2] + (INK[2] - BG[2]) * t);
buf[i + 3] = 255;
}
}
return encodePNG(size, buf);
}
const targets = [
['apple-touch-icon.png', 180, { maskable: true }],
['icon-192.png', 192, null],
['icon-512.png', 512, null],
['maskable-512x512.png', 512, { maskable: true }]
];
for (const t of targets) {
writeFileSync(resolve(outDir, t[0]), render(t[1], t[2]));
console.log('  icon: public/' + t[0] + ' (' + t[1] + 'x' + t[1] + ')');
}
`);

/* ═══════════════ public/favicon.svg и public/icon.svg (камыши и река) ═══════════════ */
write('public/favicon.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
<rect width="64" height="64" rx="14" fill="#1c4532"/>
<g stroke="#F6F2E8" stroke-linecap="round" fill="none">
<path d="M16 57C16.4 46 17 34 17.4 24" stroke-width="2.6"/>
<path d="M17.6 21L18 12" stroke-width="6.5"/>
<path d="M18 10L18.3 5" stroke-width="2"/>
<path d="M27 57C27.4 50 27.8 44 28.2 36" stroke-width="2.6"/>
<path d="M28.4 33L28.8 25" stroke-width="5.5"/>
<path d="M28.9 23L29.2 18" stroke-width="2"/>
<path d="M16.5 55C11 50 8.5 44 9 36" stroke-width="2.2"/>
<path d="M27.5 55C32 51 34 46 33.5 40" stroke-width="2.2"/>
<path d="M5 57.5C14 55.5 24 55.5 33 57.5" stroke-width="2.4"/>
<path d="M36 34q4 -3.2 8 0t8 0t8 0" stroke-width="2.4"/>
<path d="M36 43q4 -3.2 8 0t8 0t8 0" stroke-width="2.4"/>
<path d="M36 52q4 -3.2 8 0t8 0t8 0" stroke-width="2.4"/>
</g>
</svg>
`);
write('public/icon.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="512" height="512">
<rect width="64" height="64" fill="#1c4532"/>
<g stroke="#F6F2E8" stroke-linecap="round" fill="none">
<path d="M16 57C16.4 46 17 34 17.4 24" stroke-width="2.6"/>
<path d="M17.6 21L18 12" stroke-width="6.5"/>
<path d="M18 10L18.3 5" stroke-width="2"/>
<path d="M27 57C27.4 50 27.8 44 28.2 36" stroke-width="2.6"/>
<path d="M28.4 33L28.8 25" stroke-width="5.5"/>
<path d="M28.9 23L29.2 18" stroke-width="2"/>
<path d="M16.5 55C11 50 8.5 44 9 36" stroke-width="2.2"/>
<path d="M27.5 55C32 51 34 46 33.5 40" stroke-width="2.2"/>
<path d="M5 57.5C14 55.5 24 55.5 33 57.5" stroke-width="2.4"/>
<path d="M36 34q4 -3.2 8 0t8 0t8 0" stroke-width="2.4"/>
<path d="M36 43q4 -3.2 8 0t8 0t8 0" stroke-width="2.4"/>
<path d="M36 52q4 -3.2 8 0t8 0t8 0" stroke-width="2.4"/>
</g>
</svg>
`);

/* ═══════════════ src/types.ts (Item.quantity для CSV) ═══════════════ */
write('src/types.ts', `
export type ColorKey = 'blue' | 'pink' | 'green' | 'amber' | 'violet' | 'cyan' | 'red' | 'lime';
export type ThemeMode = 'light' | 'dark';
export type Tab = 'catalog' | 'pack' | 'settings';
export interface Category { id: string; name: string; icon: string; color: ColorKey; }
export interface Item {
id: string;
name: string;
category: string;
location: string;
note: string;
quantity?: number;
toTake: boolean;
assignedTo: string | null;
packed: boolean;
packedBy: string | null;
}
export interface User { id: string; name: string; color: ColorKey; }
export interface TripConfig {
destination: string;
lat: number | null;
lon: number | null;
dateFrom: string;
dateTo: string;
}
export interface CatalogFile { items: Item[]; categories: Category[]; trip?: TripConfig; }
export interface UsersFile { users: User[]; }
export interface TripItemSnapshot { id: string; name: string; category: string; location: string; note?: string; }
export interface Trip {
id: string;
title: string;
dateFrom: string;
dateTo: string;
comment: string;
itemIds: string[];
destination?: string;
snapshot?: TripItemSnapshot[];
}
export interface HistoryFile { trips: Trip[]; }
export type AppEvent = { id: string; timestamp: number; user: string } & (
| { action: 'item/add'; payload: { item: Item } }
| { action: 'item/update'; payload: { id: string; patch: Partial<Pick<Item, 'name' | 'category' | 'location' | 'note'>> } }
| { action: 'item/delete'; payload: { id: string } }
| { action: 'item/take'; payload: { id: string; toTake: boolean } }
| { action: 'item/assign'; payload: { id: string; assignedTo: string | null } }
| { action: 'item/pack'; payload: { id: string; packed: boolean; packedBy: string | null; assignedTo?: string | null } }
| { action: 'category/add'; payload: { category: Category } }
| { action: 'category/update'; payload: { id: string; patch: Partial<Omit<Category, 'id'>> } }
| { action: 'category/delete'; payload: { id: string; moveTo: string | null } }
| { action: 'category/restore'; payload: { category: Category; itemIds: string[] } }
| { action: 'category/reorder'; payload: { ids: string[] } }
| { action: 'user/add'; payload: { user: User } }
| { action: 'trip/set'; payload: { patch: Partial<TripConfig> } }
);
export type EventAction = AppEvent['action'];
export type EventPayload<A extends EventAction> = Extract<AppEvent, { action: A }>['payload'];
export type Draft = { [A in EventAction]: { action: A; payload: EventPayload<A> } }[EventAction];
export interface BaseSnapshot { catalog: CatalogFile; users: User[]; }
export interface Derived { items: Item[]; categories: Category[]; users: User[]; trip: TripConfig; }
export interface GitHubConfig { owner: string; repo: string; token: string; }
export type FileResult =
| { kind: 'ok'; text: string; sha: string; etag: string | null }
| { kind: 'not-modified' }
| { kind: 'missing' };
export interface RemoteEntry { name: string; path: string; sha: string; }
export interface HttpCacheEntry { etag: string | null; text: string; sha: string; }
export interface PendingCompaction {
catalog: CatalogFile;
users: User[];
history: HistoryFile;
createdAt: number;
}
export type SyncPhase = 'idle' | 'syncing' | 'error' | 'offline' | 'local';
export interface SyncState {
phase: SyncPhase;
lastSync: number | null;
error: string | null;
needsInit: boolean;
repoLabel: string | null;
}
export interface GeoPlace {
id: number;
name: string;
admin1?: string;
country?: string;
latitude: number;
longitude: number;
}
export type WeatherSource = 'forecast' | 'climate';
export interface DayWeather {
date: string;
code: number;
day: number;
night: number;
precip: number;
wind: number;
source: WeatherSource;
}
export interface WeatherBundle {
days: DayWeather[];
fetchedAt: number;
label: string;
lat: number | null;
lon: number | null;
}
export interface WeatherState extends WeatherBundle {
loading: boolean;
error: string | null;
fromCache: boolean;
}
export type ToastKind = 'success' | 'info' | 'warn' | 'danger';
export interface Toast { id: string; kind: ToastKind; text: string; undo?: Draft[]; }
export type SheetState =
| { type: 'item'; id?: string; presetCategory?: string; presetName?: string }
| { type: 'assign'; id: string }
| { type: 'category'; id?: string }
| { type: 'category-delete'; id: string }
| { type: 'archive' }
| { type: 'finish' }
| { type: 'sync' }
| { type: 'invite' }
| { type: 'profile' }
| { type: 'bulk-category'; ids: string[] }
| { type: 'confirm'; title: string; text: string; confirmLabel: string; danger?: boolean; onConfirm: () => void };
export type CatalogSort = 'category' | 'name' | 'take' | 'location';
export interface SavedView {
id: string;
name: string;
query: string;
category: string;
location: string;
sort: CatalogSort;
}
`);

/* ═══════════════ src/theme.ts (иконки удочки/червяка в пикере) ═══════════════ */
write('src/theme.ts', `
import type { ColorKey, ThemeMode } from './types';
export const COLOR_KEYS: ColorKey[] = ['blue', 'pink', 'green', 'amber', 'violet', 'cyan', 'red', 'lime'];
export const COLOR_NAMES: Record<ColorKey, string> = {
blue: 'Синий',
pink: 'Розовый',
green: 'Зелёный',
amber: 'Янтарный',
violet: 'Фиолетовый',
cyan: 'Бирюзовый',
red: 'Красный',
lime: 'Лаймовый'
};
export const palette = (key: ColorKey) => ({
bg: 'rgb(var(--u-' + key + '-soft))',
fg: 'rgb(var(--u-' + key + '-ink))',
dot: 'rgb(var(--u-' + key + '-base))'
});
export const CATEGORY_ICONS = [
'rod', 'worm', 'fish', 'sailboat', 'tent', 'utensils',
'zap', 'cross', 'shirt', 'backpack', 'paw', 'book',
'camera', 'bike', 'wrench', 'gift', 'music', 'flame',
'umbrella', 'compass', 'flashlight', 'smile', 'droplet', 'tag'
];
export const LOCATION_ICONS: Record<string, string> = {
'Дом': 'home',
'Гараж': 'car',
'Дача': 'trees',
'Кладовка': 'warehouse',
'Работа': 'building',
'Багажник': 'luggage'
};
export const BASE_LOCATIONS = ['Дом', 'Гараж', 'Дача'];
export const THEME_META: Record<ThemeMode, string> = { light: '#152D20', dark: '#0E1613' };
export function applyTheme(mode: ThemeMode): void {
document.documentElement.dataset.theme = mode;
const meta = document.querySelector('meta[name="theme-color"]');
if (meta) meta.setAttribute('content', THEME_META[mode]);
try {
localStorage.setItem('vd:theme', mode);
} catch {
/* приватный режим */
}
}
export function initialTheme(): ThemeMode {
return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}
`);

/* ═══════════════ src/defaults.ts (Снасти → удочка, Еда рыб → червяк) ═══════════════ */
write('src/defaults.ts', `
import type { CatalogFile, Category, Trip, TripConfig, User } from './types';
import { addDays, todayISO } from './utils/format';
export const BASE_CATEGORIES: Category[] = [
{ id: 'tackle', name: 'Снасти', icon: 'rod', color: 'blue' },
{ id: 'camp', name: 'Быт', icon: 'tent', color: 'green' },
{ id: 'clothes', name: 'Одежда', icon: 'shirt', color: 'cyan' },
{ id: 'food', name: 'Провиант', icon: 'utensils', color: 'amber' },
{ id: 'bait', name: 'Еда рыб', icon: 'worm', color: 'lime' },
{ id: 'misc', name: 'Разное', icon: 'tag', color: 'violet' }
];
/* Ближайшие выходные: суббота–воскресенье. Если сегодня вс — текущие выходные (вч–сегодня). */
export function defaultTrip(): TripConfig {
const dow = new Date().getDay();
const toSat = dow === 0 ? -1 : (6 - dow + 7) % 7;
const from = addDays(todayISO(), toSat);
return { destination: '', lat: null, lon: null, dateFrom: from, dateTo: addDays(from, 1) };
}
export function makeInitial(): { catalog: CatalogFile; users: User[]; trips: Trip[] } {
return {
catalog: { items: [], categories: BASE_CATEGORIES.map((c) => ({ ...c })), trip: defaultTrip() },
users: [],
trips: []
};
}
`);

/* ═══════════════ src/utils/csv.ts (Название;Категория;Место;Количество;Комментарий) ═══════════════ */
write('src/utils/csv.ts', `
import type { Category, Item } from '../types';
import { uid } from './format';
const HEADER = ['Название', 'Категория', 'Место хранения', 'Количество', 'Комментарий'];
/* Кавычки экранируют всё: переносы строк, точки с запятой и сами кавычки внутри комментария. */
const esc = (v: string): string => '"' + String(v ?? '').replace(/"/g, '""') + '"';
export function buildCsv(items: Item[], categories: Category[]): string {
const nameOf = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Без категории';
const rows = items.map((i) =>
[i.name, nameOf(i.category), i.location, String(i.quantity ?? 1), i.note ?? ''].map((v) => esc(String(v ?? ''))).join(';')
);
return '\\uFEFF' + [HEADER.join(';'), ...rows].join('\\r\\n');
}
export function downloadCsv(filename: string, content: string): void {
const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
const url = URL.createObjectURL(blob);
const a = document.createElement('a');
a.href = url;
a.download = filename;
document.body.appendChild(a);
a.click();
a.remove();
setTimeout(() => URL.revokeObjectURL(url), 1500);
}
export function parseCsv(text: string): string[][] {
const src = text.replace(/^\\uFEFF/, '');
const rows: string[][] = [];
let row: string[] = [];
let cur = '';
let quoted = false;
for (let i = 0; i < src.length; i++) {
const ch = src[i];
if (quoted) {
if (ch === '"') {
if (src[i + 1] === '"') { cur += '"'; i++; }
else quoted = false;
} else cur += ch;
} else if (ch === '"') quoted = true;
else if (ch === ',' || ch === ';') { row.push(cur); cur = ''; }
else if (ch === '\\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
else if (ch !== '\\r') cur += ch;
}
if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
return rows.filter((r) => r.some((c) => c.trim() !== ''));
}
export interface CsvImport { items: Item[]; newCategories: Category[]; skipped: number; }
const ROTATION: Category['color'][] = ['cyan', 'violet', 'amber', 'lime', 'red', 'blue', 'pink', 'green'];
export function csvToItems(text: string, categories: Category[]): CsvImport {
const rows = parseCsv(text);
if (!rows.length) return { items: [], newCategories: [], skipped: 0 };
const head = rows[0].map((h) => h.trim().toLowerCase());
const idxOf = (...names: string[]) => {
for (const n of names) {
const i = head.indexOf(n);
if (i >= 0) return i;
}
return -1;
};
const hasHeader = idxOf('название', 'name') >= 0;
const iCat = hasHeader ? idxOf('категория', 'category') : 0;
const iName = hasHeader ? idxOf('название', 'name') : 1;
const iLoc = hasHeader ? idxOf('место хранения', 'storage', 'место') : 2;
const iQty = hasHeader ? idxOf('количество', 'кол-во', 'qty', 'quantity') : -1;
const iNote = hasHeader ? idxOf('комментарий', 'заметка', 'note', 'comment') : -1;
const cell = (r: string[], i: number) => (i >= 0 ? String(r[i] ?? '').trim() : '');
const byName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
const newCategories: Category[] = [];
const catId = (name: string): string => {
const clean = name || 'Без категории';
const key = clean.toLowerCase();
const found = byName.get(key);
if (found) return found;
const id = uid();
newCategories.push({ id, name: clean, icon: 'tag', color: ROTATION[newCategories.length % ROTATION.length] });
byName.set(key, id);
return id;
};
let skipped = 0;
const items: Item[] = [];
for (const r of hasHeader ? rows.slice(1) : rows) {
const name = cell(r, iName);
if (!name) { skipped++; continue; }
const qtyRaw = parseInt(cell(r, iQty).replace(',', '.'), 10);
const quantity = Number.isFinite(qtyRaw) && qtyRaw > 0 ? qtyRaw : 1;
items.push({
id: uid(),
name,
category: catId(cell(r, iCat)),
location: cell(r, iLoc) || 'Дом',
note: cell(r, iNote),
quantity,
toTake: false,
assignedTo: null,
packed: false,
packedBy: null
});
}
return { items, newCategories, skipped };
}
`);

/* ═══════════════ src/api/weather.ts (геокодинг count=5) ═══════════════ */
write('src/api/weather.ts', `
import type { DayWeather, GeoPlace, TripConfig, WeatherBundle } from '../types';
import { addDays, clamp, daySpan, hashStr, mulberry32, parseISO, todayISO } from '../utils/format';
const FORECAST_DAYS_AHEAD = 15;
const FORECAST_DAYS_BACK = 5;
export const MAX_FORECAST_CARDS = 14;
export async function geocode(query: string, signal?: AbortSignal): Promise<GeoPlace[]> {
const q = query.trim();
if (q.length < 2) return [];
const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=5&language=ru&format=json';
const res = await fetch(url, { signal });
if (!res.ok) throw new Error('Геокодинг Open-Meteo недоступен');
const json = (await res.json()) as { results?: GeoPlace[] };
return json.results ?? [];
}
export const placeLabel = (p: GeoPlace): string =>
[p.name, p.admin1 && p.admin1 !== p.name ? p.admin1 : null, p.country].filter(Boolean).join(', ');
function climateDay(lat: number, date: string, seed: number): DayWeather {
const d = parseISO(date);
const doy = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86400000);
const rnd = mulberry32(hashStr(date + '|' + lat.toFixed(2) + '|' + seed));
const seasonal = 12 * Math.cos((2 * Math.PI * (doy - 196)) / 365);
const mean = 30 - 0.5 * Math.abs(lat) + seasonal;
const day = Math.round(mean + 3 + (rnd() * 4 - 2));
const night = Math.round(mean - 4 + (rnd() * 4 - 2));
const r = rnd();
let code: number;
if (day <= -1) code = r < 0.45 ? 71 : r < 0.72 ? 3 : r < 0.9 ? 2 : 0;
else if (day <= 6) code = r < 0.3 ? 61 : r < 0.5 ? 71 : r < 0.78 ? 3 : 2;
else code = r < 0.28 ? 61 : r < 0.52 ? 3 : r < 0.78 ? 2 : 0;
const wet = code >= 51;
return {
date,
code,
day,
night,
precip: wet ? 55 + Math.round(rnd() * 35) : Math.round(rnd() * 15),
wind: 2 + Math.round(rnd() * 7),
source: 'climate'
};
}
interface ApiDaily {
time: string[];
weather_code: number[];
temperature_2m_max: number[];
temperature_2m_min: number[];
precipitation_probability_max: (number | null)[];
wind_speed_10m_max: number[];
}
export async function fetchWeather(trip: TripConfig, signal?: AbortSignal): Promise<WeatherBundle> {
const total = daySpan(trip.dateFrom, trip.dateTo);
const count = Math.min(total, MAX_FORECAST_CARDS);
const dates = Array.from({ length: count }, (_, i) => addDays(trip.dateFrom, i));
const lat = trip.lat;
const lon = trip.lon;
const label = trip.destination || 'Маршрут не выбран';
const fetchedAt = Date.now();
if (lat === null || lon === null) {
return { days: dates.map((d) => climateDay(58, d, 1)), fetchedAt, label, lat, lon };
}
const today = todayISO();
const horizonEnd = addDays(today, FORECAST_DAYS_AHEAD);
const horizonStart = addDays(today, -FORECAST_DAYS_BACK);
const from = trip.dateFrom > horizonStart ? trip.dateFrom : horizonStart;
const to = trip.dateTo < horizonEnd ? trip.dateTo : horizonEnd;
const byDate = new Map<string, DayWeather>();
if (from <= to) {
const url =
'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
'&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max' +
'&timezone=auto&start_date=' + from + '&end_date=' + to;
const res = await fetch(url, { signal });
if (!res.ok) throw new Error('Open-Meteo не отдал прогноз');
const json = (await res.json()) as { daily?: ApiDaily };
const d = json.daily;
if (d && d.time && d.time.length) {
d.time.forEach((date, i) => {
byDate.set(date, {
date,
code: d.weather_code[i] ?? 3,
day: Math.round(d.temperature_2m_max[i] ?? 0),
night: Math.round(d.temperature_2m_min[i] ?? 0),
precip: Math.round(d.precipitation_probability_max?.[i] ?? 0),
wind: Math.round(d.wind_speed_10m_max?.[i] ?? 0),
source: 'forecast'
});
});
}
}
const days = dates.map((date) => byDate.get(date) ?? climateDay(lat, date, 7));
return { days, fetchedAt, label, lat, lon };
}
export interface WeatherLook { icon: string; label: string; tone: 'sun' | 'cloud' | 'rain' | 'snow' | 'storm' | 'fog'; }
export function weatherLook(code: number): WeatherLook {
if (code === 0) return { icon: 'sun', label: 'ясно', tone: 'sun' };
if (code <= 2) return { icon: 'cloudSun', label: 'переменная облачность', tone: 'sun' };
if (code === 3) return { icon: 'cloud', label: 'пасмурно', tone: 'cloud' };
if (code === 45 || code === 48) return { icon: 'fog', label: 'туман', tone: 'fog' };
if (code >= 51 && code <= 57) return { icon: 'drizzle', label: 'морось', tone: 'rain' };
if (code >= 61 && code <= 67) return { icon: 'rain', label: 'дождь', tone: 'rain' };
if (code >= 71 && code <= 77) return { icon: 'snow', label: 'снег', tone: 'snow' };
if (code >= 80 && code <= 82) return { icon: 'rain', label: 'ливни', tone: 'rain' };
if (code === 85 || code === 86) return { icon: 'snow', label: 'снегопад', tone: 'snow' };
if (code >= 95) return { icon: 'storm', label: 'гроза', tone: 'storm' };
return { icon: 'cloud', label: 'облачно', tone: 'cloud' };
}
export const climateShare = (days: DayWeather[]): number =>
days.length ? clamp(days.filter((d) => d.source === 'climate').length / days.length, 0, 1) : 0;
`);

/* ═══════════════ src/components/FishingIcons.tsx (удочка, червяк, логотип-камыши) ═══════════════ */
write('src/components/FishingIcons.tsx', `
import React from 'react';
interface FishingIconProps {
size?: number;
className?: string;
style?: React.CSSProperties;
strokeWidth?: number;
'aria-hidden'?: boolean | 'true' | 'false';
}
const svgBase = (size: number, className?: string, style?: React.CSSProperties, ariaHidden?: boolean | 'true' | 'false') => ({
width: size,
height: size,
viewBox: '0 0 24 24',
fill: 'none',
stroke: 'currentColor',
strokeLinecap: 'round' as const,
strokeLinejoin: 'round' as const,
className,
style,
'aria-hidden': ariaHidden ?? ('true' as const)
});
/* Удочка с леской и поплавком — линейный стиль Lucide, strokeWidth 2. */
export function FishingRodIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(size, className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M3 21C7 16 12 9 20 3" />
<circle cx="7.6" cy="17.4" r="1.6" />
<path d="M20 3v7.3" />
<circle cx="20" cy="12.4" r="2.1" />
<path d="M20 14.5v3" />
<path d="M15.5 20.5q2.1 -1.6 4.2 0t4.2 0" />
</svg>
);
}
/* Червяк — приманка, единый линейный стиль, strokeWidth 2. */
export function WormIcon({ size = 24, className, style, strokeWidth = 2, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(size, className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M4 17.5C4 14 6 12 9 12h6c2.5 0 4.5-2 4.5-4.5S17.5 3 15 3" />
<path d="M10.8 10.9v2.2" />
<path d="M13.2 10.9v2.2" />
</svg>
);
}
/* Логотип «В дорогу» 1.0.2: два камыша с початками на берегу слева, волны реки справа. */
export function ReedLogo({ size = 24, className, style, strokeWidth = 1.8, ...rest }: FishingIconProps) {
return (
<svg {...svgBase(size, className, style, rest['aria-hidden'])} strokeWidth={strokeWidth}>
<path d="M7 21C7.2 16.5 7.5 12 7.8 8.5" />
<path d="M8 7.5L8.2 4.5" strokeWidth={3.4} />
<path d="M8.3 3.5L8.5 1.8" strokeWidth={1.4} />
<path d="M12 21C12.2 18 12.4 15.5 12.6 13" />
<path d="M12.7 12L12.9 9" strokeWidth={2.9} />
<path d="M13 8L13.2 6.4" strokeWidth={1.4} />
<path d="M7.2 20C4.8 17.5 3.8 15 4.2 12" strokeWidth={1.6} />
<path d="M15 9q1.9 -1.5 3.8 0t3.8 0" />
<path d="M15 14q1.9 -1.5 3.8 0t3.8 0" />
<path d="M15 19q1.9 -1.5 3.8 0t3.8 0" />
</svg>
);
}
`);

/* ═══════════════ src/components/ui.tsx (реестр иконок + rod/worm/fish/sailboat) ═══════════════ */
write('src/components/ui.tsx', `
import React, { useEffect, useState } from 'react';
import {
AlertTriangle, Backpack, Bike, BookOpen, Building2, Camera, Car, Check, CheckCheck,
CheckCircle2, ChevronDown, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain,
CloudSnow, CloudSun, Compass, Cross, Droplet, Fish, Flag, Flame, Flashlight, Gift, Home,
Info, Loader2, Luggage, MapPin, Music, PawPrint, Sailboat, Shirt, Smile, Sun, Tag, Tent, Trees,
Umbrella, Utensils, Warehouse, Wrench, X, Zap
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ColorKey, Toast, User } from '../types';
import { COLOR_NAMES, palette } from '../theme';
import { cx } from '../utils/format';
import { FishingRodIcon, WormIcon } from './FishingIcons';
type IconComponent = React.ComponentType<{
size?: number; className?: string; style?: React.CSSProperties; 'aria-hidden'?: boolean | 'true' | 'false';
}>;
const ICONS: Record<string, IconComponent> = {
rod: FishingRodIcon, worm: WormIcon, fish: Fish, sailboat: Sailboat,
tent: Tent, utensils: Utensils, zap: Zap, cross: Cross, shirt: Shirt, backpack: Backpack,
paw: PawPrint, book: BookOpen, camera: Camera, bike: Bike, wrench: Wrench, gift: Gift,
music: Music, flame: Flame, umbrella: Umbrella, compass: Compass, flashlight: Flashlight,
smile: Smile, droplet: Droplet, tag: Tag,
home: Home, car: Car, trees: Trees, warehouse: Warehouse, building: Building2, luggage: Luggage,
sun: Sun, cloudSun: CloudSun, cloud: Cloud, rain: CloudRain, snow: CloudSnow,
drizzle: CloudDrizzle, storm: CloudLightning, fog: CloudFog, pin: MapPin
};
export function Icon({ name, size = 18, className, style }: {
name: string; size?: number; className?: string; style?: React.CSSProperties;
}) {
const C = ICONS[name] ?? Tag;
return <C size={size} className={className} style={style} aria-hidden="true" />;
}
export function Spinner({ size = 16, className }: { size?: number; className?: string }) {
return <Loader2 size={size} className={cx('animate-spin', className)} aria-hidden="true" />;
}
export function Avatar({ user, size = 26, ring }: { user: User; size?: number; ring?: boolean }) {
const p = palette(user.color);
return (
<span
className="grid shrink-0 select-none place-items-center rounded-full font-bold text-white"
style={{
width: size,
height: size,
background: p.fg,
fontSize: Math.round(size * 0.44),
boxShadow: ring ? '0 0 0 2px ' + p.dot : undefined
}}
>
{user.name.slice(0, 1).toUpperCase()}
</span>
);
}
export function ColorPicker({ value, onChange }: { value: ColorKey; onChange: (c: ColorKey) => void }) {
const keys: ColorKey[] = ['blue', 'pink', 'green', 'amber', 'violet', 'cyan', 'red', 'lime'];
return (
<div className="flex flex-wrap gap-2.5">
{keys.map((k) => {
const p = palette(k);
const on = value === k;
return (
<button
key={k}
type="button"
aria-label={'Цвет ' + COLOR_NAMES[k]}
title={COLOR_NAMES[k]}
aria-pressed={on}
onClick={() => onChange(k)}
className="grid h-10 w-10 place-items-center rounded-full text-white transition active:scale-90"
style={{
background: p.dot,
boxShadow: on ? '0 0 0 2px rgb(var(--c-paper-50)), 0 0 0 4px ' + p.dot : undefined
}}
>
{on && <Check size={18} strokeWidth={3} className="anim-pop" />}
</button>
);
})}
</div>
);
}
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
variant?: 'primary' | 'outline' | 'ghost' | 'danger' | 'soft';
size?: 'sm' | 'md' | 'lg';
icon?: LucideIcon;
block?: boolean;
};
export function Btn({ variant = 'primary', size = 'md', icon: I, block, className, children, ...rest }: BtnProps) {
const base = 'inline-flex items-center justify-center gap-2 rounded-xl font-bold transition active:scale-[.98] disabled:cursor-not-allowed disabled:active:scale-100';
const sizes = { sm: 'h-9 px-3 text-[12px]', md: 'h-11 px-4 text-[14px]', lg: 'h-12 px-4 text-[15px]' };
const variants = {
primary: 'bg-pine-600 text-white shadow-lg shadow-pine-600/25 hover:bg-pine-500 disabled:bg-paper-200 disabled:text-mute-1 disabled:shadow-none',
outline: 'border-2 border-pine-600 text-pine-500 hover:bg-pine-50 disabled:border-paper-200 disabled:text-mute-1',
ghost: 'text-pine-500 hover:bg-pine-50 disabled:text-mute-1',
danger: 'bg-danger-mid text-white shadow-lg shadow-danger-mid/25 hover:brightness-110',
soft: 'border-2 border-paper-200 bg-surface text-pine-800 hover:border-pine-300 disabled:text-mute-1'
};
return (
<button className={cx(base, sizes[size], variants[variant], block && 'w-full', className)} {...rest}>
{I && <I size={size === 'sm' ? 14 : 17} />}
{children}
</button>
);
}
export function IconBtn({ icon: I, label, onClick, active, tone = 'plain' }: {
icon: LucideIcon; label: string; onClick: () => void; active?: boolean; tone?: 'plain' | 'danger';
}) {
return (
<button
type="button"
aria-label={label}
title={label}
onClick={onClick}
className={cx(
'grid h-9 w-9 shrink-0 place-items-center rounded-lg transition active:scale-90',
tone === 'danger'
? 'text-mute-1 hover:bg-danger-soft hover:text-danger-ink'
: 'text-mute-1 hover:bg-paper-100 hover:text-pine-500',
active && 'bg-pine-100 text-pine-500'
)}
>
<I size={16} />
</button>
);
}
export function Chip({ active, onClick, children, count, icon }: {
active?: boolean; onClick: () => void; children: React.ReactNode; count?: number; icon?: string;
}) {
return (
<button
type="button"
aria-pressed={active}
onClick={onClick}
className={cx(
'flex h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 text-[12px] font-bold transition active:scale-95',
active
? 'border-pine-600 bg-pine-600 text-white shadow-md shadow-pine-600/25'
: 'border-paper-200 bg-surface text-mute-3 hover:border-pine-300'
)}
>
{icon && <Icon name={icon} size={13} />}
{children}
{count !== undefined && <span className={active ? 'text-white/70' : 'text-mute-1'}>{count}</span>}
</button>
);
}
export function HashChip({ active, label, icon, count, fg, dot, onClick }: {
active: boolean; label: string; icon: string; count: number; fg: string; dot: string; onClick: () => void;
}) {
return (
<button
type="button"
aria-pressed={active}
aria-label={'Хештег ' + label + ': ' + count}
onClick={onClick}
style={active ? { background: fg } : undefined}
className={cx(
'flex h-8 shrink-0 items-center gap-1 rounded-full border-2 px-2.5 text-[12px] font-bold transition active:scale-95',
active
? 'border-transparent text-white shadow-sm'
: count > 0
? 'border-paper-200 bg-surface text-mute-3 hover:border-pine-300'
: 'border-paper-200 bg-surface/50 text-mute-1'
)}
>
<span style={{ color: active ? 'rgba(255,255,255,.7)' : dot }}>#</span>
<Icon name={icon} size={12} style={{ color: active ? 'rgba(255,255,255,.92)' : dot }} />
<span>{label}</span>
<span className={cx('text-[10px]', active ? 'text-white/70' : 'text-mute-1')}>{count}</span>
</button>
);
}
export function Switch({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
return (
<button
type="button"
role="switch"
aria-checked={checked}
aria-label={label}
onClick={(e) => { e.stopPropagation(); onChange(); }}
className="grid h-11 w-12 shrink-0 place-items-center"
>
<span className={cx('relative h-6 w-11 rounded-full transition-colors duration-200', checked ? 'bg-pine-600' : 'bg-paper-300')}>
<span className={cx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200', checked && 'translate-x-5')} />
</span>
</button>
);
}
export function Segmented<T extends string>({ options, value, onChange, accent }: {
options: { value: T; label: string; count?: number }[];
value: T;
onChange: (v: T) => void;
accent?: React.CSSProperties;
}) {
return (
<div className="flex rounded-full bg-paper-200/80 p-1" role="tablist">
{options.map((o) => {
const on = o.value === value;
return (
<button
key={o.value}
role="tab"
aria-selected={on}
onClick={() => onChange(o.value)}
style={on ? accent : undefined}
className={cx(
'flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-bold transition active:scale-95',
on && !accent ? 'bg-surface text-pine-800 shadow-sm' : !on ? 'text-mute-2' : ''
)}
>
{o.label}
{o.count !== undefined && <span className={cx('text-[11px]', on ? 'opacity-70' : 'text-mute-1')}>{o.count}</span>}
</button>
);
})}
</div>
);
}
export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
return (
<div>
<label className="mb-1.5 block text-xs font-bold text-mute-2">
{label}
{hint && <span className="ml-1 font-medium text-mute-1">· {hint}</span>}
</label>
{children}
</div>
);
}
const inputBase =
'w-full rounded-xl border-2 border-paper-200 bg-surface px-3.5 text-[15px] font-medium text-pine-950 placeholder:text-mute-1 outline-none transition focus:border-pine-500';
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
function Input({ className, ...rest }, ref) {
return <input ref={ref} className={cx(inputBase, 'h-12', className)} {...rest} />;
}
);
export function Textarea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
return <textarea className={cx(inputBase, 'resize-none py-2.5 text-[14px] leading-relaxed', className)} {...rest} />;
}
export function Select({ className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement>) {
return (
<select className={cx(inputBase, 'h-11 appearance-none pr-8 text-[13px] font-bold', className)} {...rest}>
{children}
</select>
);
}
export function SectionTitle({ icon: I, children, right }: {
icon: LucideIcon; children: React.ReactNode; right?: React.ReactNode;
}) {
return (
<div className="flex items-center gap-2 px-1">
<h3 className="flex flex-1 items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
<I size={13} />
{children}
</h3>
{right}
</div>
);
}
export function EmptyState({ icon: I, title, text, action, onAction, action2, onAction2 }: {
icon: LucideIcon; title: string; text: string;
action?: string; onAction?: () => void; action2?: string; onAction2?: () => void;
}) {
return (
<div className="anim-rise flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-paper-300 bg-paper-100/60 px-6 py-8 text-center">
<span className="grid h-14 w-14 place-items-center rounded-full bg-pine-100 text-pine-500"><I size={26} /></span>
<p className="font-display text-sm font-bold text-pine-900">{title}</p>
<p className="max-w-[260px] text-xs leading-relaxed text-mute-2">{text}</p>
{action && onAction && <Btn size="sm" className="mt-2 rounded-full" onClick={onAction}>{action}</Btn>}
{action2 && onAction2 && (
<button onClick={onAction2} className="text-xs font-bold text-pine-500 underline underline-offset-2">{action2}</button>
)}
</div>
);
}
export function NoteChip({ open, onClick }: { open: boolean; onClick: () => void }) {
return (
<button
type="button"
aria-expanded={open}
aria-label="Показать заметку к вещи"
onClick={(e) => { e.stopPropagation(); onClick(); }}
className={cx(
'flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold transition active:scale-95',
open ? 'bg-trail-500 text-[#1c1917]' : 'bg-trail-100 text-trail-700 hover:brightness-105'
)}
>
<Icon name="tag" size={11} />
заметка
<ChevronDown size={10} className={cx('transition-transform duration-200', open && 'rotate-180')} />
</button>
);
}
export function NotePanel({ text, onEdit }: { text: string; onEdit?: () => void }) {
return (
<div className="anim-rise mt-2 flex items-start gap-2 rounded-xl border-l-2 border-trail-500 bg-paper-100 px-3 py-2">
<Icon name="tag" size={14} className="mt-0.5 shrink-0 text-trail-600" />
<p className="min-w-0 flex-1 text-xs leading-relaxed text-mute-3">{text}</p>
{onEdit && <button onClick={onEdit} className="shrink-0 text-[11px] font-bold text-pine-500 underline underline-offset-2">Изменить</button>}
</div>
);
}
export function ProgressTrail({ packed, total, done }: { packed: number; total: number; done: boolean }) {
const pct = total ? Math.round((packed / total) * 100) : 0;
return (
<div className="relative mt-2.5 h-3 rounded-full bg-paper-200">
<div
className={cx('relative h-full overflow-hidden rounded-full transition-[width] duration-500 ease-out', pct > 0 && pct < 100 && 'shine')}
style={{ width: pct + '%', background: 'linear-gradient(90deg, rgb(var(--c-pine-600)), rgb(var(--c-pine-500)) 55%, #84CC16)' }}
/>
{[25, 50, 75].map((t) => (
<span key={t} className="absolute inset-y-0 w-px bg-paper-50/70" style={{ left: t + '%' }} />
))}
<Flag size={15} className={cx('absolute -top-[17px] right-0', done ? 'anim-wave text-trail-500' : 'text-pine-300')} />
</div>
);
}
export function Sheet({ open, onClose, title, children }: {
open: boolean; onClose: () => void; title: string; children: React.ReactNode;
}) {
const [mounted, setMounted] = useState(open);
const [shown, setShown] = useState(false);
useEffect(() => {
if (open) {
setMounted(true);
let r2 = 0;
const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setShown(true)); });
return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
}
setShown(false);
const t = window.setTimeout(() => setMounted(false), 280);
return () => window.clearTimeout(t);
}, [open]);
useEffect(() => {
if (!open) return;
const h = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
window.addEventListener('keydown', h);
return () => window.removeEventListener('keydown', h);
}, [open, onClose]);
if (!mounted) return null;
return (
<div className="absolute inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
<div
onClick={onClose}
className={cx('absolute inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity duration-300', shown ? 'opacity-100' : 'opacity-0')}
/>
<div className={cx(
'absolute bottom-0 left-0 right-0 flex max-h-[88%] flex-col rounded-t-[1.8rem] bg-paper-50 shadow-2xl transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)]',
shown ? 'translate-y-0' : 'translate-y-full'
)}>
<div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-paper-300" />
<div className="flex shrink-0 items-center justify-between px-5 pb-1 pt-3">
<h2 className="font-display text-base font-bold text-pine-950">{title}</h2>
<button onClick={onClose} aria-label="Закрыть" className="grid h-9 w-9 place-items-center rounded-full bg-paper-100 text-mute-2 transition hover:bg-paper-200 active:scale-90">
<X size={16} />
</button>
</div>
<div className="nice-scroll overflow-y-auto px-5 pb-[max(env(safe-area-inset-bottom),24px)] pt-2">{children}</div>
</div>
</div>
);
}
export function Toasts({ toasts, onDismiss, onUndo }: {
toasts: Toast[]; onDismiss: (id: string) => void; onUndo: (t: Toast) => void;
}) {
const icons = { success: CheckCircle2, info: Info, warn: AlertTriangle, danger: AlertTriangle };
const colors = { success: 'text-ok-mid', info: 'text-info-mid', warn: 'text-trail-600', danger: 'text-danger-mid' };
return (
<div className="pointer-events-none absolute left-3 right-3 z-40 flex flex-col gap-2" style={{ bottom: 'calc(88px + env(safe-area-inset-bottom))' }}>
{toasts.map((t) => {
const I = icons[t.kind];
return (
<div key={t.id} role="status" aria-live="polite" className="anim-toast pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-paper-200 bg-surface px-3.5 py-3 shadow-2xl">
<I size={19} className={cx('shrink-0', colors[t.kind])} />
<p className="min-w-0 flex-1 text-[13px] font-semibold text-pine-950">{t.text}</p>
{t.undo && (
<button onClick={() => onUndo(t)} className="shrink-0 rounded-lg px-2 py-1 text-[13px] font-bold text-trail-700 transition hover:bg-trail-100 active:scale-95">
Отменить
</button>
)}
<button onClick={() => onDismiss(t.id)} aria-label="Закрыть уведомление" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-mute-1 transition hover:bg-paper-100">
<X size={14} />
</button>
</div>
);
})}
</div>
);
}
export function Row({ children, className }: { children: React.ReactNode; className?: string }) {
return <div className={cx('flex items-center gap-2.5 rounded-xl bg-paper-100 p-3', className)}>{children}</div>;
}
`);

/* ═══════════════ src/components/Chrome.tsx (safe-area + логотип-камыши) ═══════════════ */
write('src/components/Chrome.tsx', `
import { useEffect, useState } from 'react';
import { Backpack, CloudOff, Download, Moon, Package, RefreshCw, Settings, Sun, WifiOff } from 'lucide-react';
import { useApp } from '../store';
import { Avatar, IconBtn, Spinner } from './ui';
import { ReedLogo } from './FishingIcons';
import { cx, things } from '../utils/format';
import { palette } from '../theme';
import type { Tab } from '../types';
export function TopBar() {
const { me, theme, setTheme, openSheet, sync, pending, online, gh, syncNow } = useApp();
const p = me ? palette(me.color) : null;
const syncing = sync.phase === 'syncing';
return (
<header className="relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur">
<div className="flex min-w-0 items-center gap-2.5">
<span className="brand-chip grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white shadow-md shadow-pine-600/30">
<ReedLogo size={21} />
</span>
<div className="min-w-0 leading-none">
<p className="font-display text-[15px] font-bold tracking-tight text-pine-950">В дорогу</p>
<p className="mt-1 truncate text-[10px] font-semibold uppercase tracking-[0.16em] text-pine-400">сборы всей семьёй</p>
</div>
</div>
<div className="flex shrink-0 items-center gap-1">
<button
onClick={() => (gh ? void syncNow() : openSheet({ type: 'sync' }))}
aria-label={gh ? 'Обновить данные' : 'Подключить GitHub'}
title={gh ? 'Синхронизация · в очереди ' + pending : 'Локальный режим · подключить GitHub'}
className={cx(
'relative grid h-9 w-9 place-items-center rounded-lg transition active:scale-90',
sync.phase === 'error' ? 'bg-danger-soft text-danger-ink' : gh ? 'bg-pine-100 text-pine-500' : 'bg-paper-100 text-mute-2'
)}
>
{syncing ? <Spinner size={16} /> : !online ? <WifiOff size={16} /> : gh ? <RefreshCw size={16} /> : <CloudOff size={16} />}
{pending > 0 && (
<span className="absolute -right-1 -top-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-trail-500 px-1 text-[9px] font-bold text-[#1c1917] ring-2 ring-paper-50">
{pending}
</span>
)}
</button>
<IconBtn
icon={theme === 'dark' ? Sun : Moon}
label={theme === 'dark' ? 'Светлая тема' : 'Тёмная тема'}
onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
/>
<button
onClick={() => openSheet({ type: 'profile' })}
aria-label="Сменить участника"
className="flex h-9 items-center gap-1.5 rounded-full pl-1 pr-2.5 text-[13px] font-bold transition active:scale-95"
style={p ? { background: p.bg, color: p.fg } : { background: 'rgb(var(--c-paper-100))', color: 'rgb(var(--c-mute-3))' }}
>
{me ? <Avatar user={me} size={24} /> : <span className="grid h-6 w-6 place-items-center rounded-full bg-paper-300 text-[10px]">?</span>}
<span className="max-w-[64px] truncate">{me?.name ?? 'Профиль'}</span>
</button>
</div>
</header>
);
}
export function BottomNav() {
const { tab, setTab, items } = useApp();
const taken = items.filter((i) => i.toTake);
const left = taken.filter((i) => !i.packed).length;
const done = taken.length > 0 && left === 0;
const tabs: { id: Tab; label: string; icon: typeof Package }[] = [
{ id: 'catalog', label: 'Каталог', icon: Package },
{ id: 'pack', label: 'Сборы', icon: Backpack },
{ id: 'settings', label: 'Настройки', icon: Settings }
];
return (
<nav className="relative z-30 border-t border-paper-200 bg-paper-50/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur" aria-label="Основная навигация">
<div className="grid grid-cols-3">
{tabs.map((t) => {
const on = tab === t.id;
const I = t.icon;
return (
<button key={t.id} onClick={() => setTab(t.id)} aria-current={on ? 'page' : undefined} className="group flex h-[64px] flex-col items-center justify-center gap-1">
<span className={cx(
'relative grid h-8 w-14 place-items-center rounded-full transition-all duration-300',
on ? 'bg-pine-600 text-white shadow-md shadow-pine-600/30' : 'text-mute-1 group-hover:text-pine-500'
)}>
<I size={20} />
{t.id === 'pack' && taken.length > 0 && (
<span className={cx(
'absolute -right-0.5 -top-1 grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[10px] font-bold ring-2 ring-paper-50',
done ? 'bg-ok-mid text-white' : 'bg-trail-500 text-[#1c1917]'
)}>
{done ? '✓' : left}
</span>
)}
</span>
<span className={cx('text-[11px] font-bold leading-none transition-colors', on ? 'text-pine-800' : 'text-mute-1 group-hover:text-pine-500')}>
{t.label}
</span>
</button>
);
})}
</div>
</nav>
);
}
export function StatusStrip() {
const { online, sync, gh, pending, openSheet } = useApp();
const [installEvent, setInstallEvent] = useState<{ prompt: () => void } | null>(null);
useEffect(() => {
const handler = (e: Event) => {
e.preventDefault();
setInstallEvent(e as unknown as { prompt: () => void });
};
window.addEventListener('beforeinstallprompt', handler);
return () => window.removeEventListener('beforeinstallprompt', handler);
}, []);
const messages: string[] = [];
if (!online) messages.push('Офлайн — всё работает, изменения копятся локально');
if (online && sync.phase === 'error' && sync.error) messages.push(sync.error);
if (online && gh && pending > 0 && sync.phase !== 'syncing') messages.push('В очереди ' + things(pending) + ' — отправим автоматически');
if (sync.needsInit) messages.push('Репозиторий пуст — инициализируйте структуру');
if (!messages.length && !installEvent) return null;
return (
<div className="relative z-20 space-y-1 px-4 pt-2">
{messages.map((m) => (
<button
key={m}
onClick={() => openSheet({ type: 'sync' })}
className={cx(
'anim-rise flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-[11px] font-bold',
sync.phase === 'error' ? 'border-danger-mid/40 bg-danger-soft text-danger-ink' : 'border-trail-500/40 bg-trail-100 text-trail-700'
)}
>
<WifiOff size={14} className="shrink-0" />
<span className="min-w-0 flex-1">{m}</span>
</button>
))}
{installEvent && (
<button
onClick={() => { installEvent.prompt(); setInstallEvent(null); }}
className="anim-rise flex w-full items-center gap-2 rounded-xl border border-pine-200 bg-pine-50 px-3 py-2 text-left text-[11px] font-bold text-pine-800"
>
<Download size={14} className="shrink-0 text-pine-500" />
Установить «В дорогу» на телефон — работает без интернета
</button>
)}
</div>
);
}
`);

/* ═══════════════ src/components/TripWeather.tsx (одно умное поле «Куда едем») ═══════════════ */
write('src/components/TripWeather.tsx', `
import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, Droplet, MapPin, Pencil, RefreshCw, Search } from 'lucide-react';
import { useApp } from '../store';
import { MAX_FORECAST_CARDS, geocode, placeLabel, weatherLook } from '../api/weather';
import type { GeoPlace, TripConfig } from '../types';
import { Avatar, Icon, Spinner } from './ui';
import { ReedLogo } from './FishingIcons';
import { cx, dayLabel, daySpan, fmtRange, fmtTemp, plural, weekday } from '../utils/format';
const TONE_COLOR: Record<string, string> = {
sun: '#FFC24D', cloud: '#CBD5E1', rain: '#7DD3FC', snow: '#BAE6FD', storm: '#F9A8D4', fog: '#D6D3D1'
};
export function TripWeather({ onSearchThing }: { onSearchThing: (q: string) => void }) {
const { trip, setTripConfig, weather, refreshWeather, items, users } = useApp();
const [edit, setEdit] = useState(false);
/* draft === null → показываем сохранённое trip.destination; иначе пользователь редактирует. */
const [draft, setDraft] = useState<string | null>(null);
const [results, setResults] = useState<GeoPlace[]>([]);
const [searching, setSearching] = useState(false);
const [searchError, setSearchError] = useState<string | null>(null);
const abortRef = useRef<AbortController | null>(null);
const lastQuery = useRef('');
const commitLock = useRef(false);
const taken = items.filter((i) => i.toTake);
const days = daySpan(trip.dateFrom, trip.dateTo);
const first = weather.days[0];
const wetDays = weather.days.filter((d) => d.precip >= 50).length;
const minNight = weather.days.length ? Math.min(...weather.days.map((d) => d.night)) : 0;
const maxDay = weather.days.length ? Math.max(...weather.days.map((d) => d.day)) : 0;
const climateOnly = weather.days.length > 0 && weather.days.every((d) => d.source === 'climate');
const extra = Math.max(0, days - MAX_FORECAST_CARDS);
const unassigned = taken.filter((i) => !i.assignedTo).length;
const value = draft ?? trip.destination;
/* Debounce 400 мс: геокодинг Open-Meteo по введённому названию. */
useEffect(() => {
const q = (draft ?? '').trim();
if (draft === null || q.length < 2) { setResults([]); setSearchError(null); return; }
const t = window.setTimeout(async () => {
abortRef.current?.abort();
const ctrl = new AbortController();
abortRef.current = ctrl;
setSearching(true);
setSearchError(null);
try {
const found = await geocode(q, ctrl.signal);
if (ctrl.signal.aborted) return;
lastQuery.current = q;
setResults(found);
} catch {
if (!ctrl.signal.aborted) setSearchError('Геокодинг недоступен — название можно сохранить вручную.');
} finally {
if (!ctrl.signal.aborted) setSearching(false);
}
}, 400);
return () => window.clearTimeout(t);
}, [draft]);
/* Единая точка сохранения: база + мгновенная отправка в GitHub (store) + прогноз для новых координат. */
const commit = (patch: Partial<TripConfig>) => {
abortRef.current?.abort();
setDraft(null);
setResults([]);
setSearchError(null);
setSearching(false);
setTripConfig(patch);
refreshWeather({ ...trip, ...patch });
};
const commitPlace = (r: GeoPlace) => {
commit({ destination: placeLabel(r), lat: r.latitude, lon: r.longitude });
};
/* Enter / blur без клика по подсказке: берём первый результат геокодинга для введённого названия. */
const commitTyped = async () => {
if (draft === null || commitLock.current) return;
const q = draft.trim();
if (!q) { commit({ destination: '', lat: null, lon: null }); return; }
if (q === trip.destination) { setDraft(null); setResults([]); return; }
commitLock.current = true;
try {
let found = lastQuery.current === q ? results : [];
if (!found.length) {
setSearching(true);
try { found = await geocode(q); } catch { found = []; }
setSearching(false);
}
const firstResult = found[0];
if (firstResult) commitPlace(firstResult);
else commit({ destination: q, lat: null, lon: null });
} finally {
commitLock.current = false;
}
};
const hints: { icon: string; text: string; q: string }[] = [];
if (weather.days.length) {
if (minNight <= -5) hints.push({ icon: 'snow', text: 'Ночью до ' + fmtTemp(minNight) + ' — тёплые спальники', q: 'спальник' });
if (wetDays >= 2) hints.push({ icon: 'rain', text: 'Осадки ' + wetDays + ' ' + plural(wetDays, 'день', 'дня', 'дней') + ' — тент и дождевики', q: 'тент' });
if (maxDay >= 20) hints.push({ icon: 'sun', text: 'Днём до ' + fmtTemp(maxDay) + ' — вода и SPF', q: 'вода' });
}
return (
<div className="px-4 pt-3">
<div className="grain topo hero-bg relative overflow-hidden rounded-3xl p-4 text-white shadow-xl shadow-black/25">
<div className="glow-a pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full blur-2xl" />
<div className="glow-b pointer-events-none absolute -bottom-16 -left-10 h-36 w-36 rounded-full blur-2xl" />
<ReedLogo size={110} className="pointer-events-none absolute -bottom-6 -right-3 text-white/10" />
<div className="relative">
<div className="flex items-start justify-between gap-2">
<div className="min-w-0">
<p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
<Icon name="cloudSun" size={13} />
Поездка и погода
</p>
<h1 className="mt-1 font-display text-lg font-bold leading-tight">{trip.destination || 'Куда дальше?'}</h1>
</div>
{first && !weather.loading && (
<span className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1.5 text-[12px] font-bold">
<Icon name={weatherLook(first.code).icon} size={16} style={{ color: TONE_COLOR[weatherLook(first.code).tone] }} />
{fmtTemp(first.day)}
<span className="font-semibold text-white/60">{fmtTemp(first.night)}</span>
</span>
)}
</div>
<p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-medium text-white/85">
<Calendar size={13} />
{fmtRange(trip.dateFrom, trip.dateTo)}
<span className="text-white/45">•</span>
{days} {plural(days, 'день', 'дня', 'дней')}
{wetDays > 0 && (
<span className="flex items-center gap-1 rounded-full bg-sky-400/25 px-2 py-0.5 text-[10px] font-bold text-sky-100">
<Droplet size={10} />осадки {wetDays} дн.
</span>
)}
{weather.fromCache && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white/80">офлайн-кэш</span>}
{climateOnly && <span className="rounded-full bg-trail-500/25 px-2 py-0.5 text-[10px] font-bold text-trail-300">климат-оценка</span>}
</p>
<div className="mt-2 flex flex-wrap gap-1.5">
{users.map((u) => {
const assigned = taken.filter((i) => i.assignedTo === u.id);
if (!assigned.length) return null;
const packed = assigned.filter((i) => i.packed).length;
return (
<span key={u.id} className="flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-2 text-[11px] font-semibold text-white/90">
<Avatar user={u} size={16} />
{u.name}
<b className={packed === assigned.length ? 'text-lime-300' : 'text-trail-300'}>{packed}/{assigned.length}</b>
</span>
);
})}
{unassigned > 0 && (
<span className="flex items-center gap-1 rounded-full bg-trail-500/25 px-2 py-1 text-[11px] font-bold text-trail-300">
ничьи · {unassigned}
</span>
)}
</div>
<div className="nice-scroll -mx-4 mt-3 flex snap-x gap-2 overflow-x-auto px-4 pb-1.5 pt-2" style={{ scrollPaddingLeft: 16 }}>
{weather.loading && !weather.days.length
? Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-[108px] w-[74px] shrink-0 animate-pulse rounded-xl bg-white/10" />)
: weather.days.map((d, i) => {
const look = weatherLook(d.code);
return (
<div
key={d.date}
className={cx(
'relative flex w-[74px] shrink-0 snap-start flex-col items-center rounded-xl border px-1.5 pb-2 pt-2.5',
i === 0 ? 'border-trail-300/70 bg-white/15' : 'border-white/10 bg-white/10'
)}
>
{i === 0 && <span className="absolute -top-2 rounded-full bg-trail-500 px-1.5 text-[8px] font-bold uppercase tracking-wide text-[#1c1917]">старт</span>}
<span className="text-[10px] font-bold uppercase text-white/60">{weekday(d.date)}</span>
<span className="text-[11px] font-semibold text-white/90">{dayLabel(d.date)}</span>
<Icon name={look.icon} size={22} style={{ color: TONE_COLOR[look.tone] }} className="my-1.5" />
<span className="font-display text-[13px] font-bold">{fmtTemp(d.day)}</span>
<span className="mt-0.5 text-[10px] font-semibold text-white/60">{fmtTemp(d.night)}</span>
{d.precip >= 30 && (
<span className="mt-1 flex items-center gap-0.5 text-[9px] font-bold text-sky-200">
<Droplet size={9} />{d.precip}%
</span>
)}
{d.source === 'climate' && <span className="mt-0.5 text-[8px] font-bold uppercase text-white/45">оценка</span>}
</div>
);
})}
{!weather.loading && extra > 0 && (
<div className="flex w-[74px] shrink-0 items-center justify-center rounded-xl border border-dashed border-white/25 text-center text-[10px] font-bold text-white/70">
+{extra} дн. далее
</div>
)}
</div>
{weather.error && <p className="mt-1 text-[10px] font-semibold text-trail-300">{weather.error}</p>}
<button
onClick={() => setEdit((v) => !v)}
aria-expanded={edit}
className="mt-1 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 text-xs font-bold text-white/90 transition hover:bg-white/20 active:scale-[.98]"
>
<Pencil size={13} />
{edit ? 'Свернуть маршрут' : 'Изменить маршрут и даты'}
<ChevronDown size={14} className={cx('transition-transform duration-300', edit && 'rotate-180')} />
</button>
{edit && (
<div className="anim-rise mt-2.5 space-y-2.5">
<div>
<label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">Куда едем</label>
<div className="relative">
<MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60" />
<input
value={value}
onChange={(e) => setDraft(e.target.value)}
onKeyDown={(e) => {
if (e.key === 'Enter') {
e.preventDefault();
if (results.length > 0) commitPlace(results[0]);
else void commitTyped();
} else if (e.key === 'Escape') {
setDraft(null);
setResults([]);
setSearchError(null);
}
}}
onBlur={() => void commitTyped()}
placeholder="Сочи, Карелия, Волга…"
aria-label="Куда едем — город или регион"
autoComplete="off"
enterKeyHint="search"
className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 pl-9 pr-9 text-[14px] font-semibold text-white placeholder:text-white/45 outline-none transition focus:border-trail-300"
/>
{searching && <Spinner size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70" />}
</div>
{searchError && <p className="mt-1 text-[10px] font-semibold text-trail-300">{searchError}</p>}
{draft !== null && results.length > 0 && (
<div className="nice-scroll mt-1.5 max-h-44 space-y-1 overflow-y-auto">
{results.map((r) => (
<button
key={r.id}
onMouseDown={(e) => e.preventDefault()}
onClick={() => commitPlace(r)}
className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-2.5 py-2 text-left text-[12px] font-semibold text-white transition hover:bg-white/20"
>
<MapPin size={13} className="shrink-0 text-trail-300" />
<span className="min-w-0 flex-1 truncate">{placeLabel(r)}</span>
<span className="shrink-0 text-[10px] text-white/60">{r.latitude.toFixed(1)}, {r.longitude.toFixed(1)}</span>
</button>
))}
</div>
)}
<p className="mt-1 text-[10px] leading-snug text-white/60">
Выберите город из списка — координаты и прогноз подтянутся сразу. Или просто нажмите Enter: возьмём первый найденный вариант.
</p>
</div>
<div className="grid grid-cols-2 gap-2">
<div>
<label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">С</label>
<input
type="date"
value={trip.dateFrom}
onChange={(e) => {
const v = e.target.value || trip.dateFrom;
setTripConfig({ dateFrom: v, dateTo: v > trip.dateTo ? v : trip.dateTo });
}}
aria-label="Дата начала поездки"
className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 px-2.5 text-[13px] font-semibold text-white outline-none transition focus:border-trail-300"
/>
</div>
<div>
<label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">По</label>
<input
type="date"
value={trip.dateTo}
onChange={(e) => {
const v = e.target.value || trip.dateTo;
setTripConfig({ dateTo: v < trip.dateFrom ? trip.dateFrom : v });
}}
aria-label="Дата конца поездки"
className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 px-2.5 text-[13px] font-semibold text-white outline-none transition focus:border-trail-300"
/>
</div>
</div>
{hints.length > 0 && (
<div className="flex flex-wrap gap-1.5">
{hints.slice(0, 2).map((h) => (
<button key={h.q} onClick={() => onSearchThing(h.q)} className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-2 text-[11px] font-bold text-white transition hover:bg-white/20 active:scale-95">
<Icon name={h.icon} size={13} className="text-trail-300" />
{h.text}
</button>
))}
</div>
)}
<div className="flex items-center justify-between gap-2">
<p className="text-[10px] leading-snug text-white/60">Open-Meteo · без ключей. Прогноз кэшируется для леса без связи.</p>
<button
onClick={() => refreshWeather()}
disabled={weather.loading}
className="flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-[11px] font-bold text-white transition hover:bg-white/20 active:scale-95 disabled:opacity-60"
>
<RefreshCw size={13} className={weather.loading ? 'animate-spin' : ''} />
Обновить
</button>
</div>
</div>
)}
</div>
</div>
</div>
);
}
`);

/* ═══════════════ src/store.tsx (мгновенный trip/set + парусник в тосте) ═══════════════ */
write('src/store.tsx', `
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type {
AppEvent, BaseSnapshot, CatalogFile, Category, ColorKey, Derived, Draft, GitHubConfig,
HttpCacheEntry, Item, PendingCompaction, SavedView, SheetState, SyncState, Tab, ThemeMode,
Toast, ToastKind, Trip, TripConfig, User, WeatherState
} from './types';
import { defaultTrip, makeInitial } from './defaults';
import { takeInviteFromUrl } from './utils/invite';
import { applyEvents, createEvent, dedupe, eventFileName } from './utils/events';
import { db, weatherKey } from './utils/storage';
import { compactRepo, GitHubError, initRepo, putFile, readRepo, verify } from './api/github';
import { fetchWeather } from './api/weather';
import { buildCsv, csvToItems, downloadCsv } from './utils/csv';
import { BASE_LOCATIONS, applyTheme, initialTheme } from './theme';
import { addDays, things, todayISO, uid } from './utils/format';
import { burst } from './utils/confetti';
interface EmitOptions { toast?: string; kind?: ToastKind; undo?: Draft[]; immediate?: boolean; }
interface Ctx extends Derived {
ready: boolean;
trips: Trip[];
me: User | null;
locations: string[];
tab: Tab;
setTab: (t: Tab) => void;
theme: ThemeMode;
setTheme: (t: ThemeMode) => void;
sheet: SheetState | null;
sheetKey: number;
openSheet: (s: SheetState) => void;
closeSheet: () => void;
toasts: Toast[];
dismissToast: (id: string) => void;
undoToast: (t: Toast) => void;
categoryOf: (id: string) => Category;
userOf: (id: string | null) => User | undefined;
online: boolean;
gh: GitHubConfig | null;
sync: SyncState;
pending: number;
syncNow: () => Promise<void>;
connect: (cfg: GitHubConfig) => Promise<void>;
disconnect: () => void;
initRepository: () => Promise<void>;
weather: WeatherState;
refreshWeather: (override?: TripConfig) => void;
setTripConfig: (patch: Partial<TripConfig>) => void;
addItem: (data: Pick<Item, 'name' | 'category' | 'location' | 'note' | 'toTake'>) => void;
updateItem: (id: string, patch: Partial<Pick<Item, 'name' | 'category' | 'location' | 'note' | 'toTake'>>) => void;
deleteItem: (id: string) => void;
setTake: (id: string, value: boolean) => void;
assign: (id: string, userId: string | null) => void;
setPacked: (id: string, value: boolean) => void;
bulkTake: (ids: string[], value: boolean) => void;
bulkPack: (ids: string[]) => void;
bulkDelete: (ids: string[]) => void;
bulkCategory: (ids: string[], categoryId: string) => void;
addCategory: (data: Omit<Category, 'id'>) => string;
updateCategory: (id: string, patch: Partial<Omit<Category, 'id'>>) => void;
deleteCategory: (id: string, moveTo: string | null) => void;
reorderCategories: (ids: string[]) => void;
addUser: (name: string, color: ColorKey) => void;
setMe: (id: string) => void;
finishTrip: (title: string, comment: string) => Promise<void>;
loadTrip: (trip: Trip) => void;
deleteTrip: (id: string) => void;
exportCsv: () => void;
importCsv: (file: File) => Promise<void>;
views: SavedView[];
saveView: (v: Omit<SavedView, 'id'>) => void;
deleteView: (id: string) => void;
confettiHost: RefObject<HTMLDivElement>;
}
const AppCtx = createContext<Ctx | null>(null);
export const useApp = (): Ctx => {
const ctx = useContext(AppCtx);
if (!ctx) throw new Error('useApp вне AppProvider');
return ctx;
};
const EMPTY_WEATHER: WeatherState = {
days: [], fetchedAt: 0, label: '', lat: null, lon: null,
loading: true, error: null, fromCache: false
};
export function AppProvider({ children }: { children: React.ReactNode }) {
const initial = useMemo(makeInitial, []);
const [base, setBase] = useState<BaseSnapshot>({ catalog: initial.catalog, users: initial.users });
const [remote, setRemote] = useState<AppEvent[]>([]);
const [queue, setQueue] = useState<AppEvent[]>([]);
const [trips, setTrips] = useState<Trip[]>(initial.trips);
const [meId, setMeId] = useState<string | null>(null);
const [gh, setGh] = useState<GitHubConfig | null>(null);
const [ready, setReady] = useState(false);
const [tab, setTab] = useState<Tab>('pack');
const [theme, setThemeState] = useState<ThemeMode>(initialTheme);
const [sheet, setSheet] = useState<SheetState | null>(null);
const [sheetKey, setSheetKey] = useState(0);
const [toasts, setToasts] = useState<Toast[]>([]);
const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);
const [sync, setSync] = useState<SyncState>({ phase: 'local', lastSync: null, error: null, needsInit: false, repoLabel: null });
const [weather, setWeather] = useState<WeatherState>(EMPTY_WEATHER);
const [views, setViews] = useState<SavedView[]>([]);
const httpRef = useRef<Record<string, HttpCacheEntry>>({});
const eventCacheRef = useRef<Record<string, AppEvent>>({});
const queueRef = useRef<AppEvent[]>([]);
const ghRef = useRef<GitHubConfig | null>(null);
const tripRef = useRef<TripConfig>(initial.catalog.trip ?? defaultTrip());
const syncingRef = useRef(false);
const pushTimer = useRef<number | undefined>(undefined);
const toastTimers = useRef<Record<string, number>>({});
const confettiHost = useRef<HTMLDivElement>(null);
const prevDone = useRef(false);
const wxTicket = useRef(0);
/* Приглашение из #invite=...: читаем один раз при первом рендере и сразу чистим URL. */
const inviteRef = useRef<GitHubConfig | null>(null);
const inviteChecked = useRef(false);
if (!inviteChecked.current) {
inviteChecked.current = true;
inviteRef.current = takeInviteFromUrl();
}
const inviteGreeted = useRef(false);
const derived = useMemo(() => applyEvents(base, dedupe([...remote, ...queue])), [base, remote, queue]);
const me = derived.users.find((u) => u.id === meId) ?? null;
queueRef.current = queue;
ghRef.current = gh;
tripRef.current = derived.trip;
const categoryOf = useCallback(
(id: string): Category =>
derived.categories.find((c) => c.id === id) ?? { id: 'misc', name: 'Разное', icon: 'tag', color: 'violet' },
[derived.categories]
);
const userOf = useCallback(
(id: string | null) => (id ? derived.users.find((u) => u.id === id) : undefined),
[derived.users]
);
const locations = useMemo(() => {
const set = new Set<string>(BASE_LOCATIONS);
derived.items.forEach((i) => { if (i.location) set.add(i.location); });
return [...set];
}, [derived.items]);
/* ── загрузка из IndexedDB ── */
useEffect(() => {
let alive = true;
(async () => {
const seeded = await db.loadSeeded();
const [b, r, q, t, m, g, http, ev, v, ls] = await Promise.all([
db.loadBase(), db.loadRemote(), db.loadQueue(), db.loadTrips(), db.loadMe(),
db.loadGitHub(), db.loadHttp(), db.loadEventCache(), db.loadViews(), db.loadLastSync()
]);
if (!alive) return;
if (seeded && b) {
setBase(b);
setRemote(r);
setQueue(q);
setTrips(t);
setMeId(m);
} else {
await db.saveSeeded(true);
await db.saveBase({ catalog: initial.catalog, users: initial.users });
await db.saveTrips(initial.trips);
}
const invite = inviteRef.current;
if (invite) {
httpRef.current = {};
eventCacheRef.current = {};
} else {
httpRef.current = http;
eventCacheRef.current = ev;
}
const effectiveGh = invite ?? g;
setViews(v);
setGh(effectiveGh);
setSync((s) => ({
...s,
phase: effectiveGh ? 'idle' : 'local',
lastSync: invite ? null : ls,
repoLabel: effectiveGh ? effectiveGh.owner + '/' + effectiveGh.repo : null
}));
setReady(true);
})();
return () => { alive = false; };
}, [initial]);
/* ── персистентность ── */
useEffect(() => { if (ready) void db.saveBase(base); }, [ready, base]);
useEffect(() => { if (ready) void db.saveRemote(remote); }, [ready, remote]);
useEffect(() => { if (ready) void db.saveQueue(queue); }, [ready, queue]);
useEffect(() => { if (ready) void db.saveTrips(trips); }, [ready, trips]);
useEffect(() => { if (ready) void db.saveMe(meId); }, [ready, meId]);
useEffect(() => { if (ready) void db.saveGitHub(gh); }, [ready, gh]);
useEffect(() => { if (ready) void db.saveViews(views); }, [ready, views]);
/* ── тема ── */
const setTheme = useCallback((mode: ThemeMode) => { setThemeState(mode); applyTheme(mode); }, []);
useEffect(() => { applyTheme(theme); }, [theme]);
/* ── сеть ── */
useEffect(() => {
const up = () => setOnline(true);
const down = () => setOnline(false);
window.addEventListener('online', up);
window.addEventListener('offline', down);
return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
}, []);
/* ── тосты ── */
const dismissToast = useCallback((id: string) => {
setToasts((list) => list.filter((t) => t.id !== id));
window.clearTimeout(toastTimers.current[id]);
delete toastTimers.current[id];
}, []);
const pushToast = useCallback((text: string, kind: ToastKind = 'info', undo?: Draft[]) => {
const id = uid();
setToasts((list) => [...list.slice(-2), { id, text, kind, undo }]);
toastTimers.current[id] = window.setTimeout(() => dismissToast(id), undo ? 6500 : 4200);
}, [dismissToast]);
useEffect(() => {
const timers = toastTimers.current;
return () => { Object.values(timers).forEach((t) => window.clearTimeout(t)); };
}, []);
/* ── шторки ── */
const openSheet = useCallback((s: SheetState) => { setSheet(s); setSheetKey((k) => k + 1); }, []);
const closeSheet = useCallback(() => setSheet(null), []);
/* ── семейное приглашение: тост + выбор профиля (синхронизация стартует эффектом ниже) ── */
useEffect(() => {
if (!ready || !inviteRef.current || inviteGreeted.current) return;
inviteGreeted.current = true;
pushToast('Семейный доступ подключён! Выберите или создайте профиль', 'success');
openSheet({ type: 'profile' });
}, [ready, openSheet, pushToast]);
/* ── синхронизация ── */
const syncNow = useCallback(async () => {
const cfg = ghRef.current;
if (!cfg) { setSync((s) => ({ ...s, phase: 'local' })); return; }
if (syncingRef.current) return;
if (!navigator.onLine) {
setSync((s) => ({ ...s, phase: 'offline', error: 'Нет сети — изменения копятся локально.' }));
return;
}
syncingRef.current = true;
setSync((s) => ({ ...s, phase: 'syncing', error: null }));
try {
const pendingCompaction = await db.loadCompaction();
if (pendingCompaction) {
await compactRepo(cfg, pendingCompaction);
await db.saveCompaction(null);
httpRef.current = {};
eventCacheRef.current = {};
setQueue([]);
setRemote([]);
}
for (const ev of [...queueRef.current]) {
await putFile(cfg, eventFileName(ev), JSON.stringify(ev, null, 2), undefined, 'В дорогу: ' + ev.action);
setQueue((cur) => cur.filter((x) => x.id !== ev.id));
setRemote((cur) => dedupe([...cur, ev]));
}
const snap = await readRepo(cfg, httpRef.current, eventCacheRef.current);
httpRef.current = snap.http;
eventCacheRef.current = snap.eventCache;
void db.saveHttp(snap.http);
void db.saveEventCache(snap.eventCache);
if (!snap.hasCatalog) {
setSync((s) => ({ ...s, phase: 'idle', needsInit: true, repoLabel: cfg.owner + '/' + cfg.repo }));
} else {
setBase(snap.base);
setTrips(snap.trips);
setRemote(snap.events);
const stamp = Date.now();
void db.saveLastSync(stamp);
setSync({ phase: 'idle', lastSync: stamp, error: null, needsInit: false, repoLabel: cfg.owner + '/' + cfg.repo });
}
} catch (e) {
const message = e instanceof GitHubError ? e.message : 'Не удалось синхронизироваться. Попробуйте ещё раз.';
setSync((s) => ({ ...s, phase: 'error', error: message }));
} finally {
syncingRef.current = false;
}
}, []);
const schedulePush = useCallback(() => {
window.clearTimeout(pushTimer.current);
pushTimer.current = window.setTimeout(() => { void syncNow(); }, 700);
}, [syncNow]);
const emit = useCallback((drafts: Draft[], opts: EmitOptions = {}) => {
if (!drafts.length) return;
const author = meId ?? 'local';
const events = drafts.map((d) => createEvent(author, d));
/* Синхронно обновляем ref и локальную базу, чтобы немедленный syncNow увидел событие. */
queueRef.current = [...queueRef.current, ...events];
setQueue(queueRef.current);
void db.saveQueue(queueRef.current);
if (opts.toast) pushToast(opts.toast, opts.kind ?? 'success', opts.undo);
if (ghRef.current) {
if (opts.immediate) {
window.clearTimeout(pushTimer.current);
void syncNow();
schedulePush();
} else {
schedulePush();
}
}
}, [meId, pushToast, schedulePush, syncNow]);
const undoToast = useCallback((t: Toast) => {
if (t.undo) emit(t.undo, { toast: 'Действие отменено', kind: 'info' });
dismissToast(t.id);
}, [dismissToast, emit]);
/* ── автопроверка каждые 15 секунд на «Сборах» ── */
useEffect(() => {
if (!ready || !gh || tab !== 'pack' || !online) return;
const id = window.setInterval(() => { void syncNow(); }, 15000);
return () => window.clearInterval(id);
}, [ready, gh, tab, online, syncNow]);
useEffect(() => { if (ready && gh) void syncNow(); }, [ready, gh, syncNow]);
useEffect(() => {
const onVisible = () => { if (document.visibilityState === 'visible' && ghRef.current) void syncNow(); };
const onOnline = () => { if (ghRef.current) void syncNow(); };
document.addEventListener('visibilitychange', onVisible);
window.addEventListener('online', onOnline);
return () => {
document.removeEventListener('visibilitychange', onVisible);
window.removeEventListener('online', onOnline);
};
}, [syncNow]);
/* ── погода: кэш → сеть; override позволяет мгновенно загрузить прогноз для новых координат ── */
const tripKey = derived.trip.destination + '|' + derived.trip.lat + '|' + derived.trip.lon + '|' + derived.trip.dateFrom + '|' + derived.trip.dateTo;
const loadWeather = useCallback(async (override?: TripConfig) => {
const cfg = override ?? tripRef.current;
const key = weatherKey(cfg.lat, cfg.lon, cfg.dateFrom, cfg.dateTo);
const cache = await db.loadWeather();
const cached = cache[key];
if (cached) setWeather({ ...cached, loading: true, error: null, fromCache: true });
else setWeather((w) => ({ ...w, loading: true, error: null, fromCache: false }));
const ticket = ++wxTicket.current;
try {
const bundle = await fetchWeather(cfg);
if (ticket !== wxTicket.current) return;
setWeather({ ...bundle, loading: false, error: null, fromCache: false });
const next = { ...(await db.loadWeather()), [key]: bundle };
await db.saveWeather(Object.fromEntries(Object.entries(next).slice(-12)));
} catch {
if (ticket !== wxTicket.current) return;
if (cached) {
setWeather({ ...cached, loading: false, error: 'Показан сохранённый прогноз — сети нет.', fromCache: true });
} else {
const offline = await fetchWeather({ ...cfg, lat: null, lon: null }).catch(() => null);
if (offline && ticket === wxTicket.current) {
setWeather({ ...offline, loading: false, error: 'Прогноз недоступен — климатическая оценка.', fromCache: false });
} else if (ticket === wxTicket.current) {
setWeather((w) => ({ ...w, loading: false, error: 'Прогноз недоступен.', fromCache: false }));
}
}
}
}, []);
useEffect(() => {
if (!ready) return;
const t = window.setTimeout(() => { void loadWeather(); }, 450);
return () => window.clearTimeout(t);
}, [ready, tripKey, loadWeather]);
const refreshWeather = useCallback((override?: TripConfig) => { void loadWeather(override); }, [loadWeather]);
/* ── вещи ── */
const snapshotOf = useCallback((id: string): Draft[] => {
const item = derived.items.find((i) => i.id === id);
return item ? [{ action: 'item/add', payload: { item } }] : [];
}, [derived.items]);
const addItem: Ctx['addItem'] = useCallback((data) => {
const item: Item = { id: uid(), ...data, assignedTo: null, packed: false, packedBy: null };
emit([{ action: 'item/add', payload: { item } }], {
toast: '«' + item.name + '» добавлена в базу',
undo: [{ action: 'item/delete', payload: { id: item.id } }]
});
}, [emit]);
const updateItem: Ctx['updateItem'] = useCallback((id, patch) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
const toTake = patch.toTake;
const rest = { ...patch };
delete rest.toTake;
const drafts: Draft[] = [];
if (Object.keys(rest).length) drafts.push({ action: 'item/update', payload: { id, patch: rest } });
if (toTake !== undefined && toTake !== item.toTake) drafts.push({ action: 'item/take', payload: { id, toTake } });
if (!drafts.length) return;
emit(drafts, { toast: 'Вещь обновлена', undo: [{ action: 'item/add', payload: { item } }] });
}, [derived.items, emit]);
const deleteItem: Ctx['deleteItem'] = useCallback((id) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
emit([{ action: 'item/delete', payload: { id } }], {
toast: '«' + item.name + '» удалена',
kind: 'warn',
undo: [{ action: 'item/add', payload: { item } }]
});
}, [derived.items, emit]);
const setTake: Ctx['setTake'] = useCallback((id, value) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
emit([{ action: 'item/take', payload: { id, toTake: value } }], {
toast: value ? '«' + item.name + '» — в поездку' : '«' + item.name + '» убрали из поездки',
kind: value ? 'success' : 'info',
undo: [{ action: 'item/add', payload: { item } }]
});
}, [derived.items, emit]);
const assign: Ctx['assign'] = useCallback((id, userId) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
const name = userId ? derived.users.find((u) => u.id === userId)?.name : null;
emit([{ action: 'item/assign', payload: { id, assignedTo: userId } }], {
toast: name ? '«' + item.name + '» → ' + name : '«' + item.name + '» теперь ничья',
undo: [{ action: 'item/add', payload: { item } }]
});
}, [derived.items, derived.users, emit]);
const setPacked: Ctx['setPacked'] = useCallback((id, value) => {
const item = derived.items.find((i) => i.id === id);
if (!item) return;
const author = meId ?? 'local';
emit([{
action: 'item/pack',
payload: {
id,
packed: value,
packedBy: value ? author : null,
assignedTo: value ? (item.assignedTo ?? author) : item.assignedTo
}
}], {
toast: value
? (me?.name ?? 'Кто-то') + ' взял(а) «' + item.name + '»'
: '«' + item.name + '» снова в сборах',
kind: value ? 'success' : 'info',
undo: [{ action: 'item/add', payload: { item } }]
});
}, [derived.items, emit, me, meId]);
const bulkTake: Ctx['bulkTake'] = useCallback((ids, value) => {
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => ({ action: 'item/take', payload: { id, toTake: value } }) as Draft), {
toast: value ? 'В поездку: ' + things(ids.length) : 'Убрано из поездки: ' + things(ids.length),
undo: before
});
}, [emit, snapshotOf]);
const bulkPack: Ctx['bulkPack'] = useCallback((ids) => {
const author = meId ?? 'local';
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => {
const item = derived.items.find((i) => i.id === id);
return {
action: 'item/pack',
payload: { id, packed: true, packedBy: author, assignedTo: item?.assignedTo ?? author }
} as Draft;
}), {
toast: (me?.name ?? 'Вы') + ': взято ' + things(ids.length),
undo: before
});
}, [derived.items, emit, me, meId, snapshotOf]);
const bulkDelete: Ctx['bulkDelete'] = useCallback((ids) => {
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => ({ action: 'item/delete', payload: { id } }) as Draft), {
toast: 'Удалено: ' + things(ids.length),
kind: 'warn',
undo: before
});
}, [emit, snapshotOf]);
const bulkCategory: Ctx['bulkCategory'] = useCallback((ids, categoryId) => {
const before = ids.flatMap(snapshotOf);
emit(ids.map((id) => ({ action: 'item/update', payload: { id, patch: { category: categoryId } } }) as Draft), {
toast: 'Перенесено: ' + things(ids.length),
undo: before
});
}, [emit, snapshotOf]);
/* ── категории ── */
const addCategory: Ctx['addCategory'] = useCallback((data) => {
const category: Category = { id: uid(), ...data };
emit([{ action: 'category/add', payload: { category } }], {
toast: 'Категория «' + category.name + '» добавлена',
undo: [{ action: 'category/delete', payload: { id: category.id, moveTo: null } }]
});
return category.id;
}, [emit]);
const updateCategory: Ctx['updateCategory'] = useCallback((id, patch) => {
const before = derived.categories.find((c) => c.id === id);
emit([{ action: 'category/update', payload: { id, patch } }], {
toast: 'Категория обновлена',
undo: before ? [{ action: 'category/add', payload: { category: before } }] : undefined
});
}, [derived.categories, emit]);
const deleteCategory: Ctx['deleteCategory'] = useCallback((id, moveTo) => {
const category = derived.categories.find((c) => c.id === id);
if (!category) return;
const affected = derived.items.filter((i) => i.category === id).map((i) => i.id);
emit([{ action: 'category/delete', payload: { id, moveTo } }], {
toast: affected.length
? 'Категория удалена · перенесено ' + things(affected.length)
: 'Категория удалена',
kind: 'warn',
undo: [{ action: 'category/restore', payload: { category, itemIds: affected } }]
});
}, [derived.categories, derived.items, emit]);
const reorderCategories: Ctx['reorderCategories'] = useCallback((ids) => {
emit([{ action: 'category/reorder', payload: { ids } }], {
toast: 'Порядок категорий сохранён',
undo: [{ action: 'category/reorder', payload: { ids: derived.categories.map((c) => c.id) } }]
});
}, [derived.categories, emit]);
/* ── участники ── */
const addUser: Ctx['addUser'] = useCallback((name, color) => {
const user: User = { id: uid(), name, color };
emit([{ action: 'user/add', payload: { user } }], { toast: name + ' — теперь в команде!' });
setMeId(user.id);
}, [emit]);
const setMe = useCallback((id: string) => {
setMeId(id);
const u = derived.users.find((x) => x.id === id);
pushToast('Вы — ' + (u?.name ?? 'участник'), 'info');
}, [derived.users, pushToast]);
/* immediate: true — событие сразу пишется в базу и улетает в GitHub, фоновая синхронизация его не затрёт. */
const setTripConfig: Ctx['setTripConfig'] = useCallback((patch) => {
emit([{ action: 'trip/set', payload: { patch } }], { immediate: true });
}, [emit]);
/* ── завершение поездки + компакция ── */
const finishTrip: Ctx['finishTrip'] = useCallback(async (title, comment) => {
const taken = derived.items.filter((i) => i.toTake);
const trip: Trip = {
id: uid(),
title,
dateFrom: derived.trip.dateFrom,
dateTo: derived.trip.dateTo,
comment,
destination: derived.trip.destination,
itemIds: taken.map((i) => i.id),
snapshot: taken.map((i) => ({ id: i.id, name: i.name, category: i.category, location: i.location, note: i.note }))
};
const compacted: CatalogFile = {
items: derived.items.map((i) => ({ ...i, toTake: false, assignedTo: null, packed: false, packedBy: null })),
categories: derived.categories,
trip: { ...derived.trip, dateFrom: addDays(todayISO(), 14), dateTo: addDays(todayISO(), 16) }
};
const nextTrips = [trip, ...trips];
setBase({ catalog: compacted, users: derived.users });
setRemote([]);
setQueue([]);
setTrips(nextTrips);
burst(confettiHost.current);
pushToast('«' + title + '» — в архиве. Сборы очищены', 'success');
const payload: PendingCompaction = {
catalog: compacted,
users: derived.users,
history: { trips: nextTrips },
createdAt: Date.now()
};
const cfg = ghRef.current;
if (cfg && navigator.onLine) {
setSync((s) => ({ ...s, phase: 'syncing' }));
try {
await compactRepo(cfg, payload);
httpRef.current = {};
eventCacheRef.current = {};
await db.saveHttp({});
await db.saveEventCache({});
const stamp = Date.now();
void db.saveLastSync(stamp);
setSync({ phase: 'idle', lastSync: stamp, error: null, needsInit: false, repoLabel: cfg.owner + '/' + cfg.repo });
} catch (e) {
await db.saveCompaction(payload);
setSync((s) => ({ ...s, phase: 'error', error: e instanceof GitHubError ? e.message : 'Компакция отложена до связи.' }));
}
} else if (cfg) {
await db.saveCompaction(payload);
setSync((s) => ({ ...s, phase: 'offline', error: 'Компакция отправится, когда появится сеть.' }));
}
}, [derived, trips, pushToast]);
const loadTrip: Ctx['loadTrip'] = useCallback((trip) => {
const drafts: Draft[] = [];
const undo: Draft[] = [];
const source = trip.snapshot && trip.snapshot.length
? trip.snapshot
: trip.itemIds
.map((id) => derived.items.find((i) => i.id === id))
.filter((i): i is Item => Boolean(i))
.map((i) => ({ id: i.id, name: i.name, category: i.category, location: i.location, note: i.note }));
for (const snap of source) {
const existing = derived.items.find(
(i) => i.id === snap.id || i.name.toLowerCase() === snap.name.toLowerCase()
);
if (existing) {
undo.push({ action: 'item/add', payload: { item: existing } });
drafts.push({
action: 'item/add',
payload: { item: { ...existing, toTake: true, packed: false, packedBy: null, assignedTo: null } }
});
} else {
const catId = derived.categories.some((c) => c.id === snap.category) ? snap.category : derived.categories[0].id;
const item: Item = {
id: snap.id || uid(),
name: snap.name,
category: catId,
location: snap.location || 'Дом',
note: snap.note ?? '',
toTake: true,
assignedTo: null,
packed: false,
packedBy: null
};
drafts.push({ action: 'item/add', payload: { item } });
undo.push({ action: 'item/delete', payload: { id: item.id } });
}
}
if (trip.destination) drafts.push({ action: 'trip/set', payload: { patch: { destination: trip.destination } } });
emit(drafts, { toast: 'Загружено ' + things(source.length) + ' — распределяйте!', undo });
setTab('pack');
}, [derived.categories, derived.items, emit]);
const deleteTrip: Ctx['deleteTrip'] = useCallback((id) => {
const trip = trips.find((t) => t.id === id);
setTrips((list) => list.filter((t) => t.id !== id));
if (trip) pushToast('«' + trip.title + '» удалена из архива', 'warn');
}, [trips, pushToast]);
/* ── CSV ── */
const exportCsv = useCallback(() => {
downloadCsv('v-dorogu-katalog.csv', buildCsv(derived.items, derived.categories));
pushToast('CSV сохранён · ' + things(derived.items.length), 'success');
}, [derived.items, derived.categories, pushToast]);
const importCsv: Ctx['importCsv'] = useCallback(async (file) => {
const text = await file.text();
const parsed = csvToItems(text, derived.categories);
if (!parsed.items.length) { pushToast('В файле не найдено вещей', 'danger'); return; }
const drafts: Draft[] = [
...parsed.newCategories.map((c) => ({ action: 'category/add', payload: { category: c } }) as Draft),
...parsed.items.map((i) => ({ action: 'item/add', payload: { item: i } }) as Draft)
];
emit(drafts, {
toast: 'Импортировано ' + things(parsed.items.length) +
(parsed.newCategories.length ? ' · новых категорий: ' + parsed.newCategories.length : ''),
undo: parsed.items.map((i) => ({ action: 'item/delete', payload: { id: i.id } }) as Draft)
});
setTab('catalog');
}, [derived.categories, emit, pushToast]);
/* ── GitHub ── */
const connect: Ctx['connect'] = useCallback(async (cfg) => {
const info = await verify(cfg);
setGh(cfg);
setSync({ phase: 'idle', lastSync: null, error: null, needsInit: false, repoLabel: info.fullName });
pushToast('Репозиторий ' + info.fullName + ' подключён', 'success');
setSheet({ type: 'profile' });
setSheetKey((k) => k + 1);
}, [pushToast]);
const disconnect = useCallback(() => {
setGh(null);
httpRef.current = {};
setSync({ phase: 'local', lastSync: null, error: null, needsInit: false, repoLabel: null });
pushToast('GitHub отключён — работаем локально', 'info');
}, [pushToast]);
const initRepository = useCallback(async () => {
const cfg = ghRef.current;
if (!cfg) return;
setSync((s) => ({ ...s, phase: 'syncing', error: null }));
try {
await initRepo(cfg, { catalog: { ...derived }, users: derived.users }, trips);
httpRef.current = {};
pushToast('Репозиторий инициализирован', 'success');
await syncNow();
} catch (e) {
setSync((s) => ({ ...s, phase: 'error', error: e instanceof GitHubError ? e.message : 'Не удалось инициализировать.' }));
}
}, [derived, trips, pushToast, syncNow]);
/* ── сохранённые виды ── */
const saveView: Ctx['saveView'] = useCallback((v) => {
const view: SavedView = { id: uid(), ...v };
setViews((list) => [...list, view]);
pushToast('Вид «' + view.name + '» сохранён', 'success');
}, [pushToast]);
const deleteView = useCallback((id: string) => setViews((list) => list.filter((v) => v.id !== id)), []);
/* ── конфетти при 100 %: парусник вместо рюкзака ── */
const taken = derived.items.filter((i) => i.toTake);
const packedCount = taken.filter((i) => i.packed).length;
const done = taken.length > 0 && packedCount === taken.length;
useEffect(() => {
if (done && !prevDone.current) {
burst(confettiHost.current);
pushToast('⛵ Всё собрано! ' + (derived.trip.destination || 'Маршрут').split(',')[0] + ' ждёт.', 'success');
}
prevDone.current = done;
}, [done, derived.trip.destination, pushToast]);
const value: Ctx = {
...derived,
ready, trips, me, locations,
tab, setTab,
theme, setTheme,
sheet, sheetKey, openSheet, closeSheet,
toasts, dismissToast, undoToast,
categoryOf, userOf,
online, gh, sync, pending: queue.length, syncNow, connect, disconnect, initRepository,
weather, refreshWeather, setTripConfig,
addItem, updateItem, deleteItem, setTake, assign, setPacked,
bulkTake, bulkPack, bulkDelete, bulkCategory,
addCategory, updateCategory, deleteCategory, reorderCategories,
addUser, setMe,
finishTrip, loadTrip, deleteTrip,
exportCsv, importCsv,
views, saveView, deleteView,
confettiHost
};
return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
`);

/* ═══════════════ src/screens/PackScreen.tsx (Sailboat в состоянии «Готово») ═══════════════ */
write('src/screens/PackScreen.tsx', `
import { useMemo, useRef, useState } from 'react';
import {
Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, MapPin, Plus, Sailboat, Tag, UserCheck, Users, X
} from 'lucide-react';
import { useApp } from '../store';
import { LOCATION_ICONS, palette } from '../theme';
import { Btn, EmptyState, HashChip, ProgressTrail, Segmented } from '../components/ui';
import { PackRow } from '../components/ItemRow';
import { TripWeather } from '../components/TripWeather';
import { useFlip } from '../utils/useFlip';
import { cx, plural, things } from '../utils/format';
import type { Item } from '../types';
type PackFilter = 'all' | 'mine' | 'none';
export function PackScreen({ onSearchThing }: { onSearchThing: (q: string) => void }) {
const { items, categories, users, me, locations, trips, categoryOf, setPacked, bulkPack, openSheet } = useApp();
const [filter, setFilter] = useState<PackFilter>('all');
const [tagCats, setTagCats] = useState<string[]>([]);
const [tagLocs, setTagLocs] = useState<string[]>([]);
const [collapsedPacked, setCollapsedPacked] = useState(false);
const [noteOpen, setNoteOpen] = useState<string | null>(null);
const scrollRaf = useRef(0);
const taken = items.filter((i) => i.toTake);
const packedTotal = taken.filter((i) => i.packed).length;
const total = taken.length;
const done = total > 0 && packedTotal === total;
const activeCats = tagCats.filter((id) => categories.some((c) => c.id === id));
const hashOn = activeCats.length > 0 || tagLocs.length > 0;
const catOk = (cat: string) => !activeCats.length || activeCats.includes(cat);
const locOk = (loc: string) => !tagLocs.length || tagLocs.includes(loc);
const segOk = (i: Item) => (filter === 'all' ? true : filter === 'mine' ? i.assignedTo === me?.id : !i.assignedTo);
const hashBase = taken.filter((i) => catOk(i.category) && locOk(i.location));
const counts = {
all: hashBase.length,
mine: hashBase.filter((i) => i.assignedTo === me?.id).length,
none: hashBase.filter((i) => !i.assignedTo).length
};
const catOrder = (id: string) => {
const i = categories.findIndex((c) => c.id === id);
return i < 0 ? 999 : i;
};
const active = useMemo(
() => hashBase
.filter((i) => !i.packed && segOk(i))
.sort((a, b) =>
Number(Boolean(a.assignedTo)) - Number(Boolean(b.assignedTo)) ||
catOrder(a.category) - catOrder(b.category) ||
a.name.localeCompare(b.name, 'ru')
),
[hashBase, filter, me, categories]
);
const packedList = useMemo(
() => hashBase.filter((i) => i.packed && segOk(i)).sort((a, b) => catOrder(a.category) - catOrder(b.category)),
[hashBase, filter, me, categories]
);
const shown = active.length + packedList.length;
const cleared = hashOn && shown > 0 && active.length === 0;
const tagLabel = [...activeCats.map((id) => '#' + categoryOf(id).name), ...tagLocs.map((l) => '#' + l)].join(' + ');
const flipKey = active.map((i) => i.id).join('|') + '#' +
(collapsedPacked ? '' : packedList.map((i) => i.id).join('|')) + '#' +
(noteOpen ?? '') + '#' + activeCats.join(',') + '#' + tagLocs.join(',');
const flip = useFlip(flipKey);
const onScroll = () => {
if (scrollRaf.current) return;
scrollRaf.current = requestAnimationFrame(() => { scrollRaf.current = 0; flip.measure(); });
};
const clearTags = () => { setTagCats([]); setTagLocs([]); };
const toggleCat = (id: string) => setTagCats((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
const toggleLoc = (l: string) => setTagLocs((s) => (s.includes(l) ? s.filter((x) => x !== l) : [...s, l]));
const catCount = (id: string) => taken.filter((i) => i.category === id && segOk(i) && locOk(i.location)).length;
const locCount = (l: string) => taken.filter((i) => i.location === l && segOk(i) && catOk(i.category)).length;
return (
<div onScroll={onScroll}>
<div className="flex gap-2 px-4 pt-3">
<button onClick={() => openSheet({ type: 'archive' })} className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border-2 border-paper-200 bg-surface text-[13px] font-bold text-pine-800 transition hover:border-pine-300 active:scale-[.97]">
<Archive size={16} />Архив поездок
<span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-pine-100 px-1 text-[10px] font-bold text-pine-500">{trips.length}</span>
</button>
<button
onClick={() => total > 0 && openSheet({ type: 'finish' })}
disabled={total === 0}
className={cx('flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] font-bold text-white transition active:scale-[.97]',
total === 0 ? 'cursor-not-allowed bg-paper-300 text-mute-1' : done ? 'bg-ok-mid shadow-md ring-2 ring-ok-mid/40' : 'bg-pine-600 shadow-md shadow-pine-600/25')}
>
{done ? <CheckCheck size={15} /> : <Flag size={15} />}Завершить поездку
</button>
</div>
<TripWeather onSearchThing={onSearchThing} />
<div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-2.5 backdrop-blur">
<div className="flex items-end justify-between gap-2">
<div className="flex items-baseline gap-2">
<span className="text-[11px] font-bold uppercase tracking-wider text-mute-2">Взяли:</span>
<span className="font-display text-[22px] font-bold leading-none text-pine-800">
{packedTotal}<span className="text-sm font-semibold text-mute-1"> / {total}</span>
</span>
</div>
{total === 0 ? (
<span className="rounded-full bg-paper-100 px-2.5 py-1 text-xs font-bold text-mute-1">список пуст</span>
) : done ? (
<span className="flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-xs font-bold text-ok-ink"><Sailboat size={13} />Готово!</span>
) : (
<span className="rounded-full bg-trail-100 px-2.5 py-1 text-xs font-bold text-trail-700">осталось {total - packedTotal}</span>
)}
</div>
<ProgressTrail packed={packedTotal} total={total} done={done} />
<div className="mt-2.5">
<Segmented<PackFilter>
value={filter}
onChange={setFilter}
options={[
{ value: 'all', label: 'Все', count: counts.all },
{ value: 'mine', label: 'Мои', count: counts.mine },
{ value: 'none', label: 'Ничьи', count: counts.none }
]}
accent={filter === 'mine' && me ? { background: palette(me.color).bg, color: palette(me.color).fg } : undefined}
/>
</div>
{total > 0 && (
<div className="mt-2 space-y-1.5">
<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги категорий">
<Tag size={13} className="shrink-0 text-mute-1" />
<div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
{categories.map((c) => {
const p = palette(c.color);
return (
<HashChip key={c.id} active={activeCats.includes(c.id)} label={c.name} icon={c.icon}
count={catCount(c.id)} fg={p.fg} dot={p.dot} onClick={() => toggleCat(c.id)} />
);
})}
</div>
</div>
<div className="flex items-center gap-1.5" role="group" aria-label="Хештеги мест хранения">
<MapPin size={13} className="shrink-0 text-mute-1" />
<div className="no-scrollbar -mr-4 flex gap-1.5 overflow-x-auto pr-4">
{locations.map((l) => (
<HashChip key={l} active={tagLocs.includes(l)} label={l} icon={LOCATION_ICONS[l] ?? 'pin'}
count={locCount(l)} fg="rgb(var(--c-pine-600))" dot="rgb(var(--c-pine-500))" onClick={() => toggleLoc(l)} />
))}
</div>
</div>
</div>
)}
{hashOn && (
<div className={cx('anim-rise mt-2 flex items-center gap-1.5 rounded-xl border px-2 py-1.5',
cleared ? 'border-ok-mid/40 bg-ok-soft' : 'border-pine-200 bg-pine-50')}>
{cleared ? <CheckCheck size={13} className="shrink-0 text-ok-mid" /> : <Filter size={13} className="shrink-0 text-pine-500" />}
<p className={cx('min-w-0 flex-1 truncate text-[11px] font-bold', cleared ? 'text-ok-ink' : 'text-pine-800')}>
{tagLabel} · {cleared ? 'всё собрано' : 'собрано ' + packedList.length + ' из ' + shown}
</p>
{active.length > 0 && (
<button onClick={() => bulkPack(active.map((i) => i.id))} className="flex h-7 shrink-0 items-center gap-1 rounded-lg bg-pine-600 px-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-pine-500 active:scale-95">
<CheckCheck size={12} />Взять все {active.length}
</button>
)}
<button onClick={clearTags} aria-label="Сбросить хештеги" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-mute-2 transition hover:bg-paper-200 active:scale-90">
<X size={13} />
</button>
</div>
)}
{done && !hashOn && (
<div className="anim-rise mt-2 flex items-center gap-2 rounded-xl bg-ok-soft px-3 py-2 text-xs font-bold text-ok-ink">
<Sailboat size={15} className="shrink-0 text-ok-mid" />Всё собрано — маршрут ждёт! Завершите поездку, чтобы сохранить список в архив.
</div>
)}
</div>
<div ref={flip.box} className="space-y-2 px-4 pt-3">
{total === 0 && (
<EmptyState icon={Backpack} title="Сборы очищены"
text="Начните новую поездку: загрузите готовый список из архива или отметьте вещи в каталоге."
action="Открыть архив" onAction={() => openSheet({ type: 'archive' })}
action2="Отметить вещи в каталоге" onAction2={() => onSearchThing('')} />
)}
{total > 0 && shown === 0 && hashOn && (
<EmptyState icon={Filter} title="Под эти хештеги ничего нет"
text={'В сборах нет вещей с фильтром ' + tagLabel + '. Сбросьте хештеги или выберите другие.'}
action="Сбросить хештеги" onAction={clearTags}
action2="Показать все вещи" onAction2={() => { clearTags(); setFilter('all'); }} />
)}
{total > 0 && shown === 0 && !hashOn && (
filter === 'mine'
? <EmptyState icon={UserCheck} title="Тебе ничего не назначено" text="Возьми что-нибудь на себя: нажми на бейдж «Ничья» у любой вещи." action="Показать все" onAction={() => setFilter('all')} />
: <EmptyState icon={Users} title="Все вещи разобраны 🙌" text="Ничьих больше нет — семья распределила всё." action="Показать все" onAction={() => setFilter('all')} />
)}
{active.length > 0 && (
<>
<p data-flip="__hdr" className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-pine-500">
Осталось собрать · {active.length}{hashOn ? ' под фильтр' : ''}
</p>
{active.map((item, i) => (
<PackRow key={item.id} item={item} category={categoryOf(item.category)} users={users} index={i}
noteOpen={noteOpen === item.id}
onNote={() => setNoteOpen((v) => (v === item.id ? null : item.id))}
onToggle={() => setPacked(item.id, !item.packed)}
onBadge={() => openSheet({ type: 'assign', id: item.id })}
onEditNote={() => openSheet({ type: 'item', id: item.id })} />
))}
</>
)}
{active.length === 0 && packedList.length > 0 && !done && (filter !== 'all' || hashOn) && (
<p className="px-1 pt-1 text-xs font-semibold text-mute-1">В этом фильтре всё уже собрано ↓</p>
)}
{packedList.length > 0 && (
<>
<button data-flip="__div" onClick={() => setCollapsedPacked((v) => !v)} aria-expanded={!collapsedPacked}
className="flex w-full items-center gap-2 px-1 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-mute-2 transition hover:text-pine-500">
<CheckCheck size={15} className="text-ok-mid" />Собрано · {packedList.length}
<span className="h-px flex-1 bg-paper-300" />
<ChevronDown size={15} className={cx('transition-transform duration-300', collapsedPacked && '-rotate-90')} />
</button>
{!collapsedPacked && packedList.map((item, i) => (
<PackRow key={item.id} item={item} category={categoryOf(item.category)} users={users} index={i}
noteOpen={noteOpen === item.id}
onNote={() => setNoteOpen((v) => (v === item.id ? null : item.id))}
onToggle={() => setPacked(item.id, !item.packed)}
onBadge={() => openSheet({ type: 'assign', id: item.id })}
onEditNote={() => openSheet({ type: 'item', id: item.id })} />
))}
</>
)}
<Btn variant="ghost" size="sm" icon={Plus} className="mx-auto mt-3 flex rounded-full" onClick={() => onSearchThing('__new__')}>
Добавить вещь в базу
</Btn>
{total > 0 && (
<p className="pb-1 text-center text-[11px] font-medium text-mute-1">
{things(total)} в поездке · {users.length} {plural(users.length, 'участник', 'участника', 'участников')} · события синхронизируются без конфликтов
</p>
)}
</div>
</div>
);
}
`);

/* ═══════════════ src/screens/SettingsScreen.tsx (CSV-формат + подвал 1.0.2) ═══════════════ */
write('src/screens/SettingsScreen.tsx', `
import { useRef, useState } from 'react';
import {
Archive, Download, Flag, Github, GripVertical, Moon, Package, Palette, Pencil,
QrCode, Sun, Tag, Trash2, Upload, Users
} from 'lucide-react';
import { useApp } from '../store';
import type { ThemeMode } from '../types';
import { palette } from '../theme';
import { Avatar, Btn, Icon, IconBtn, SectionTitle, Segmented } from '../components/ui';
import { cx, fmtAgo, things } from '../utils/format';
export function SettingsScreen() {
const {
items, categories, users, me, trips, locations, theme, setTheme,
gh, sync, pending, online, openSheet, setMe, reorderCategories,
exportCsv, importCsv
} = useApp();
const fileRef = useRef<HTMLInputElement>(null);
const [dragId, setDragId] = useState<string | null>(null);
const [order, setOrder] = useState<string[] | null>(null);
const shownCategories = order
? (order.map((id) => categories.find((c) => c.id === id)).filter(Boolean) as typeof categories)
: categories;
const startDrag = (id: string) => { setDragId(id); setOrder(categories.map((c) => c.id)); };
const moveDrag = (overId: string) => {
if (!dragId || !order || dragId === overId) return;
const next = [...order];
const from = next.indexOf(dragId);
const to = next.indexOf(overId);
if (from < 0 || to < 0) return;
next.splice(to, 0, ...next.splice(from, 1));
setOrder(next);
};
const endDrag = () => {
if (order && dragId) {
const changed = order.some((id, i) => id !== categories[i]?.id);
if (changed) reorderCategories(order);
}
setDragId(null);
setOrder(null);
};
return (
<div className="space-y-5 px-4 pt-4">
<h1 className="font-display text-lg font-bold text-pine-950">Настройки</h1>
<section className="space-y-2">
<SectionTitle icon={Palette}>Оформление</SectionTitle>
<div className="rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">
<Segmented<ThemeMode>
value={theme}
onChange={setTheme}
options={[{ value: 'light', label: 'Светлая тема' }, { value: 'dark', label: 'Тёмная тема' }]}
/>
<div className="mt-2.5 flex items-center gap-2 text-[11px] font-semibold text-mute-2">
{theme === 'light' ? <Sun size={14} className="text-trail-600" /> : <Moon size={14} className="text-info-mid" />}
{theme === 'light'
? 'Глубокий хвойный текст на тёплой бумаге — читается на ярком солнце.'
: 'Ночной лагерь: тёмный фон и светлый текст для вечерних сборов.'}
</div>
</div>
</section>
<section className="space-y-2">
<SectionTitle icon={Github}>Синхронизация с GitHub</SectionTitle>
<button onClick={() => openSheet({ type: 'sync' })} className="flex w-full items-center gap-3 rounded-2xl border border-paper-200 bg-surface p-3 text-left shadow-card transition active:scale-[.98]">
<span className={cx('grid h-10 w-10 shrink-0 place-items-center rounded-xl', gh ? 'bg-pine-600 text-white' : 'bg-paper-100 text-mute-2')}>
<Github size={19} />
</span>
<span className="min-w-0 flex-1">
<span className="block truncate text-sm font-bold text-pine-950">{gh ? gh.owner + '/' + gh.repo : 'Локальный режим'}</span>
<span className="block text-xs font-semibold text-mute-2">
{gh ? fmtAgo(sync.lastSync) + ' · в очереди ' + pending + (online ? '' : ' · офлайн') : 'Подключить закрытый репозиторий семьи'}
</span>
</span>
{sync.phase === 'error' && <span className="shrink-0 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-bold text-danger-ink">ошибка</span>}
</button>
{gh && (
<Btn block variant="outline" icon={QrCode} onClick={() => openSheet({ type: 'invite' })}>
Пригласить семью (Ссылка и QR)
</Btn>
)}
</section>
<section className="space-y-2">
<SectionTitle icon={Users}>Кто сейчас собирается</SectionTitle>
{users.length === 0 && (
<p className="rounded-xl bg-paper-100 p-3 text-xs leading-relaxed text-mute-2">
Пока никого нет. Создайте первый профиль — имя и цвет появятся на галочках «Взяли» и в фильтре «Мои».
</p>
)}
{users.map((u) => {
const on = me?.id === u.id;
const assigned = items.filter((i) => i.toTake && i.assignedTo === u.id).length;
const packed = items.filter((i) => i.toTake && i.packedBy === u.id).length;
return (
<button key={u.id} onClick={() => setMe(u.id)}
className={cx('flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[.98]',
on ? 'border-pine-500 bg-pine-50' : 'border-paper-200 bg-surface hover:border-pine-200')}>
<Avatar user={u} size={40} ring />
<span className="min-w-0 flex-1">
<span className="block truncate text-[15px] font-bold text-pine-950">{u.name}</span>
<span className="block text-[11px] font-semibold text-mute-2">назначено {assigned} · собрано {packed}</span>
</span>
<span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2 text-[11px] font-bold',
on ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 text-transparent')}>✓</span>
</button>
);
})}
<Btn block variant="outline" onClick={() => openSheet({ type: 'profile' })}>Создать свой профиль</Btn>
</section>
<section className="space-y-2">
<SectionTitle icon={Tag} right={<span className="text-[10px] font-bold text-mute-1">перетащите за ручку</span>}>
Категории вещей
</SectionTitle>
<div className="space-y-2">
{shownCategories.map((c) => {
const p = palette(c.color);
const count = items.filter((i) => i.category === c.id).length;
return (
<div key={c.id}
data-cat-id={c.id}
onDragOver={(e) => { e.preventDefault(); moveDrag(c.id); }}
onDrop={endDrag}
className={cx('flex items-center gap-2 rounded-2xl border bg-surface p-2.5 shadow-card transition',
dragId === c.id ? 'border-pine-500 opacity-70' : 'border-paper-200')}>
<span
draggable
onDragStart={() => startDrag(c.id)}
onDragEnd={endDrag}
onTouchStart={() => startDrag(c.id)}
onTouchMove={(e) => {
const t = e.touches[0];
const el = document.elementFromPoint(t.clientX, t.clientY)?.closest('[data-cat-id]');
const id = el?.getAttribute('data-cat-id');
if (id) moveDrag(id);
}}
onTouchEnd={endDrag}
className="grid h-9 w-6 shrink-0 cursor-grab place-items-center text-mute-1 active:cursor-grabbing"
aria-label={'Переместить ' + c.name}
>
<GripVertical size={15} />
</span>
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: p.bg, color: p.fg }}>
<Icon name={c.icon} size={19} />
</span>
<div className="min-w-0 flex-1">
<p className="truncate text-[14px] font-bold text-pine-950">{c.name}</p>
<p className="text-[11px] font-semibold text-mute-2">{things(count)} в базе</p>
</div>
<IconBtn icon={Pencil} label={'Изменить ' + c.name} onClick={() => openSheet({ type: 'category', id: c.id })} />
<IconBtn icon={Trash2} label={'Удалить ' + c.name} tone="danger" onClick={() => openSheet({ type: 'category-delete', id: c.id })} />
</div>
);
})}
</div>
<Btn block variant="outline" onClick={() => openSheet({ type: 'category' })}>Добавить категорию</Btn>
<p className="px-1 text-[11px] leading-relaxed text-mute-1">
Новую категорию можно создать и прямо в форме вещи — кнопка «Своя». Удаление переносит вещи в другую категорию, а не теряет их.
Места хранения: {locations.join(', ')} — новое место вводится в карточке вещи.
</p>
</section>
<section className="space-y-2">
<SectionTitle icon={Archive}>История поездок</SectionTitle>
<button onClick={() => openSheet({ type: 'archive' })} className="flex w-full items-center gap-3 rounded-2xl border border-paper-200 bg-surface p-3 text-left shadow-card transition active:scale-[.98]">
<span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-pine-100 text-pine-500"><Archive size={19} /></span>
<span className="min-w-0 flex-1">
<span className="block text-sm font-bold text-pine-950">Архив поездок · {trips.length}</span>
<span className="block text-xs font-semibold text-mute-2">выводы и списки для повторных сборов</span>
</span>
</button>
<Btn block icon={Flag} disabled={!items.some((i) => i.toTake)} onClick={() => openSheet({ type: 'finish' })}>Завершить поездку</Btn>
</section>
<section className="space-y-2">
<SectionTitle icon={Package}>База вещей · CSV</SectionTitle>
<div className="space-y-2 rounded-2xl border border-paper-200 bg-surface p-3 shadow-card">
<Btn block icon={Download} onClick={exportCsv}>Экспорт в CSV</Btn>
<Btn block variant="outline" icon={Upload} onClick={() => fileRef.current?.click()}>Импорт из CSV</Btn>
<input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden"
onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void importCsv(f); }} />
<p className="text-center text-[11px] font-semibold text-mute-2">{things(items.length)} · UTF-8 BOM для Excel</p>
<details className="rounded-lg bg-paper-100 px-3 py-2 text-xs text-mute-2">
<summary className="cursor-pointer select-none font-bold text-pine-500">Формат файла</summary>
<code className="mt-1.5 block break-all rounded-md bg-surface p-2 text-[10px] leading-relaxed text-pine-800">Название;Категория;Место хранения;Количество;Комментарий</code>
<p className="mt-1.5 leading-relaxed">
Комментарий выгружается из заметки вещи; переносы строк и «;» внутри комментария экранируются кавычками.
При импорте колонка «Комментарий» сохраняется в карточку. Неизвестные категории создаются автоматически.
Разделители «;» и «,» понимаются оба, старый формат без комментария тоже читается.
</p>
</details>
</div>
</section>
<section className="space-y-2">
<SectionTitle icon={Palette}>Как это устроено</SectionTitle>
<div className="rounded-2xl border border-paper-200 bg-surface p-3.5 text-xs leading-relaxed text-mute-3 shadow-card">
<ul className="space-y-2">
{[
'Event sourcing: каждое действие — отдельный файл в events/, общие JSON никто не перезаписывает.',
'Чтение применяет события по времени поверх базы — результат одинаков на всех устройствах.',
'«Пригласить семью»: ссылка и QR подключают другой телефон к репозиторию за один тап.',
'«Куда едем»: одно поле — город из списка или Enter, координаты и прогноз сохраняются сразу в базу и GitHub.',
'Хештеги категорий и мест хранения: «#Гараж» показывает, что забрать именно оттуда, «Взять все» закрывает локацию одним тапом.',
'Собранное вычёркивается и плавно уходит вниз — наверху только оставшаяся работа.',
'Заметка раскрывается прямо в строке, в том числе у собранных вещей.',
'Прогноз Open-Meteo кэшируется: в лесу без связи видно последнюю загруженную погоду.',
'IndexedDB хранит каталог, историю, прогноз и очередь событий — приложение полностью работает без интернета.',
'Каждое разрушающее действие можно отменить в уведомлении.'
].map((t) => (
<li key={t} className="flex items-start gap-2">
<span className="mt-0.5 shrink-0 font-bold text-ok-mid">✓</span>
{t}
</li>
))}
</ul>
</div>
</section>
<p className="flex items-center justify-center gap-1.5 pb-2 pt-1 text-[11px] font-semibold text-mute-1">
В дорогу · PWA 1.0.2 · офлайн-первый семейный чек-лист
</p>
</div>
);
}
`);

/* ═══════════════ README.md (документация 1.0.2) ═══════════════ */
write('README.md', `
# В дорогу — PWA семейных сборов · 1.0.2
React 18 + TypeScript + Vite + Tailwind (локальная сборка) + lucide-react + vite-plugin-pwa + idb-keyval + qrcode.react.
Шрифты Unbounded и Golos Text self-hosted через @fontsource — работают офлайн.
## Что нового в 1.0.2
- iOS: viewport-fit=cover, высота 100dvh, тёплый фон под safe-area (нет пустой полосы снизу),
  шапка с отступом под часы/Dynamic Island, таб-бар с отступом под home-indicator.
- Рыболовная тема: «Снасти» — кастомная удочка с леской и поплавком, «Еда рыб» — червяк,
  состояние «Всё собрано — маршрут ждёт!» — парусник (Sailboat).
- Логотип: берег реки с камышами (два стебля с початками слева, волны справа) на фоне #1c4532;
  PNG-иконки icon-192.png, icon-512.png, apple-touch-icon.png (180) без прозрачности.
- Погода: одно поле «Куда едем» — debounce 400 мс, список городов Open-Meteo (count=5),
  Enter/blur берёт первый результат; координаты сразу пишутся в базу и улетают в GitHub.
- CSV: Название;Категория;Место хранения;Количество;Комментарий — экспорт и импорт,
  переносы строк и «;» в комментариях экранируются кавычками.
## Запуск
npm install
npm run dev            # http://localhost:5173/trip/
npm run build
npm run preview
Иконки PWA генерируются скриптом scripts/generate-icons.mjs без внешних зависимостей
и запускаются автоматически перед dev и build.
## Семейный доступ в один клик
Настройки -> Синхронизация с GitHub -> «Пригласить семью (Ссылка и QR)».
Ссылка имеет вид https://ваш-домен/trip/#invite=base64(owner, repo, token) — UTF-8-безопасное кодирование.
При открытии ссылки приложение сохраняет конфиг, очищает хэш из URL,
запускает синхронизацию и открывает выбор профиля.
Внимание: ссылка содержит PAT — делитесь ею только внутри семьи.
## GitHub-синхронизация без конфликтов
Настройки -> Синхронизация с GitHub: укажите owner, repo и fine-grained PAT
(Contents: Read and write) на закрытый репозиторий, например user/trip-data.
Структура репозитория:
catalog.json   { "items": [...], "categories": [...], "trip": {...} }
users.json     { "users": [{ id, name, color }] }
history.json   { "trips": [{ id, title, dateFrom, dateTo, comment, itemIds }] }
events/{timestamp}_{user}_{id}.json   — по одному событию на файл
Каждое действие пишется локально в IndexedDB и уходит отдельным файлом в events/.
Изменения маршрута (trip/set) отправляются немедленно — фоновая синхронизация их не затирает.
Чтение применяет события по времени поверх базы; автопроверка каждые 15 секунд на «Сборах».
Завершение поездки сжимает каталог, пишет архив и очищает events/.
## Погода
Open-Meteo без ключей: геокодинг + дневной прогноз. Даты вне горизонта прогноза
помечаются как климатическая оценка. Последний прогноз кэшируется в IndexedDB.
## CSV
Экспорт: Название;Категория;Место хранения;Количество;Комментарий с UTF-8 BOM для Excel.
Импорт понимает точку с запятой и запятую, читает комментарий и количество,
создаёт неизвестные категории автоматически.
## Деплой на GitHub Pages
base: '/trip/' уже задан. Публикуйте содержимое dist/ в ветку gh-pages.
`);

/* ═══════════════ удаление старых горных PNG (манифест больше их не использует) ═══════════════ */
fs.rmSync(path.join(ROOT, 'public', 'pwa-192x192.png'), { force: true });
fs.rmSync(path.join(ROOT, 'public', 'pwa-512x512.png'), { force: true });
console.log('  − public/pwa-192x192.png, public/pwa-512x512.png (старые иконки-горы удалены)');

/* ═══════════════ генерация новых PNG-иконок (чистый JS, без бинарных зависимостей) ═══════════════ */
console.log('\nГенерация иконок «камыши и река» (#1c4532, без прозрачности):');
const gen = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-icons.mjs')], { stdio: 'inherit' });
if (gen.status !== 0) {
  console.error('Не удалось сгенерировать иконки. Запустите вручную: node scripts/generate-icons.mjs');
  process.exit(1);
}

/* ═══════════════ контрольные проверки ═══════════════ */
const warnings = [];
function scan(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) scan(full);
    else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      const text = fs.readFileSync(full, 'utf8');
      if (/\bh-screen\b|\bmin-h-screen\b/.test(text)) warnings.push(path.relative(ROOT, full) + ' — остался h-screen/min-h-screen');
      if (/from ['"]\.\.?\/seed['"]/.test(text) || /\bresetDemo\b/.test(text)) warnings.push(path.relative(ROOT, full) + ' — ссылка на seed/resetDemo');
    }
  }
}
scan(path.join(ROOT, 'src'));
if (warnings.length) {
  console.warn('\n⚠ Проверьте вручную:');
  warnings.forEach((w) => console.warn('   ' + w));
}

/* ═══════════════ финал ═══════════════ */
console.log('\n────────────────────────────────────────');
console.log('Готово: обновлено файлов — ' + count + ', иконки перегенерированы');
console.log('Версия: 1.0.2');
console.log('────────────────────────────────────────');
console.log('\nДальше:');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('\nСборка:');
console.log('  npm run build');
console.log('\nПроверка на iPhone:');
console.log('  Добавьте PWA на экран «Домой» и откройте — шапка не уходит под Dynamic Island,');
console.log('  снизу нет пустой полосы, таб-бар поднят над home-indicator.');
console.log('  Для обновления иконки на «Домой» может понадобиться переустановить PWA.\n');