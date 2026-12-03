#!/usr/bin/env node
/*
 * setup.mjs — генератор проекта PWA «В дорогу».
 * Запуск:  node setup.mjs
 * Создаёт все папки и файлы проекта в текущей директории.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
let count = 0;

function write(rel, content) {
  const full = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  const text = content.replace(/^\n/, '');
  fs.writeFileSync(full, text.endsWith('\n') ? text : text + '\n', 'utf8');
  count++;
  console.log('  + ' + rel);
}

function writeJson(rel, obj) {
  write(rel, JSON.stringify(obj, null, 2));
}

console.log('\nВ дорогу — генерация проекта\n');

/* ═══════════════ package.json ═══════════════ */
writeJson('package.json', {
  name: 'v-dorogu',
  private: true,
  version: '1.0.0',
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
});

/* ═══════════════ tsconfig.json ═══════════════ */
writeJson('tsconfig.json', {
  compilerOptions: {
    target: 'ES2020',
    useDefineForClassFields: true,
    lib: ['ES2020', 'DOM', 'DOM.Iterable'],
    module: 'ESNext',
    skipLibCheck: true,
    moduleResolution: 'bundler',
    resolveJsonModule: true,
    isolatedModules: true,
    noEmit: true,
    jsx: 'react-jsx',
    strict: true,
    noUnusedLocals: false,
    noUnusedParameters: false,
    noFallthroughCasesInSwitch: true,
    types: ['vite/client']
  },
  include: ['src']
});

/* ═══════════════ vite.config.ts ═══════════════ */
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
      includeAssets: ['favicon.svg', 'icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'В дорогу — семейные сборы',
        short_name: 'В дорогу',
        description: 'Семейный чек-лист сборов в поездку или поход: каталог вещей, ответственные, архив поездок и погода.',
        lang: 'ru',
        dir: 'ltr',
        start_url: '/trip/',
        scope: '/trip/',
        id: '/trip/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0C1F15',
        theme_color: '#152D20',
        categories: ['travel', 'productivity', 'lifestyle'],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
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

/* ═══════════════ tailwind.config.js ═══════════════ */
write('tailwind.config.js', `
const v = (n) => 'rgb(var(--c-' + n + ') / <alpha-value>)';
const scale = (p, keys) => Object.fromEntries(keys.map((k) => [k, v(p + '-' + k)]));

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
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
`);

/* ═══════════════ postcss.config.js ═══════════════ */
write('postcss.config.js', `
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {}
  }
};
`);

/* ═══════════════ index.html ═══════════════ */
write('index.html', `
<!doctype html>
<html lang="ru" data-theme="light">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <title>В дорогу — семейные сборы</title>
    <meta name="description" content="Семейный чек-лист сборов в поездку или поход: каталог вещей, ответственные, архив поездок и погода на даты выезда." />
    <meta name="theme-color" content="#152D20" />
    <link rel="icon" href="/trip/favicon.svg" type="image/svg+xml" />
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

/* ═══════════════ .gitignore ═══════════════ */
write('.gitignore', `
node_modules
dist
dev-dist
.DS_Store
public/pwa-192x192.png
public/pwa-512x512.png
public/maskable-512x512.png
public/apple-touch-icon.png
`);

/* ═══════════════ README.md ═══════════════ */
write('README.md', `
# В дорогу — PWA семейных сборов

React 18 + TypeScript + Vite + Tailwind (локальная сборка) + lucide-react + vite-plugin-pwa + idb-keyval.
Шрифты Unbounded и Golos Text self-hosted через @fontsource — работают офлайн.

## Запуск

    npm install
    npm run dev            # http://localhost:5173/trip/
    npm run build
    npm run preview

Иконки PWA генерируются скриптом scripts/generate-icons.mjs без внешних зависимостей
и запускаются автоматически перед dev и build.

## GitHub-синхронизация без конфликтов

Настройки -> Синхронизация с GitHub: укажите owner, repo и fine-grained PAT
(Contents: Read and write) на закрытый репозиторий, например user/trip-data.

Структура репозитория:

    catalog.json   { "items": [...], "categories": [...], "trip": {...} }
    users.json     { "users": [{ id, name, color }] }
    history.json   { "trips": [{ id, title, dateFrom, dateTo, comment, itemIds }] }
    events/{timestamp}_{user}_{id}.json   — по одному событию на файл

Каждое действие пишется локально в IndexedDB и уходит отдельным файлом в events/.
Общие файлы не перезаписываются — одновременные сборы не затирают друг друга.
Чтение применяет события по времени поверх базы; кнопка Обновить и автопроверка
каждые 15 секунд на вкладке Сборы. Завершение поездки сжимает каталог, пишет архив
и очищает events/.

## Погода

Open-Meteo без ключей: геокодинг + дневной прогноз. Даты вне горизонта прогноза
помечаются как климатическая оценка. Последний прогноз кэшируется в IndexedDB.

## CSV

Экспорт: Категория,Название,Место хранения с UTF-8 BOM для Excel.
Импорт понимает запятую и точку с запятой, создаёт неизвестные категории автоматически.

## Деплой на GitHub Pages

base: '/trip/' уже задан. Публикуйте содержимое dist/ в ветку gh-pages.
`);

/* ═══════════════ scripts/generate-icons.mjs ═══════════════ */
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

const BG_TOP = [28, 59, 42];
const BG_BOTTOM = [10, 27, 18];
const GROUND_TOP = [21, 48, 33];
const GROUND_BOTTOM = [12, 31, 21];
const SUN = [245, 158, 11];
const MT_BACK = [122, 163, 138];
const MT_FRONT = [246, 242, 232];
const SNOW = [255, 255, 255];
const TRAIL = [132, 204, 22];

const mix = (a, b, t) => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t)
];
const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const peak = (u, v, ax, ay, hw, by) => v >= ay && v <= by && Math.abs(u - ax) <= (hw * (v - ay)) / (by - ay);

function sample(u, v) {
  let c = mix(BG_TOP, BG_BOTTOM, clamp01(v));
  const dx = u - 0.74;
  const dy = v - 0.235;
  if (dx * dx + dy * dy <= 0.093 * 0.093) c = SUN;
  if (v >= 0.8) c = mix(GROUND_TOP, GROUND_BOTTOM, clamp01((v - 0.8) / 0.2));
  if (peak(u, v, 0.665, 0.4, 0.3, 0.8)) c = MT_BACK;
  if (peak(u, v, 0.36, 0.28, 0.34, 0.8)) c = v <= 0.355 ? SNOW : MT_FRONT;
  if (v >= 0.862 && v <= 0.884 && (u * 13) % 1 < 0.55) c = TRAIL;
  return c;
}

function render(size, opts) {
  const maskable = Boolean(opts && opts.maskable);
  const radius = (opts && opts.radius) || 0;
  const buf = Buffer.alloc(size * size * 4);
  const zoom = maskable ? 0.82 : 1;
  const r = radius * size;
  const ss = 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const px = x + (sx + 0.5) / ss;
          const py = y + (sy + 0.5) / ss;
          const u = (px / size - 0.5) / zoom + 0.5;
          const v = (py / size - 0.5) / zoom + 0.5;
          const c = sample(u, v);
          acc[0] += c[0];
          acc[1] += c[1];
          acc[2] += c[2];
        }
      }
      const n = ss * ss;
      let alpha = 255;
      if (r > 0) {
        const cx = Math.min(Math.max(x + 0.5, r), size - r);
        const cy = Math.min(Math.max(y + 0.5, r), size - r);
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        alpha = Math.round(255 * clamp01(r - d + 0.5));
      }
      const i = (y * size + x) * 4;
      buf[i] = Math.round(acc[0] / n);
      buf[i + 1] = Math.round(acc[1] / n);
      buf[i + 2] = Math.round(acc[2] / n);
      buf[i + 3] = alpha;
    }
  }
  return encodePNG(size, buf);
}

const targets = [
  ['pwa-192x192.png', 192, { radius: 0.22 }],
  ['pwa-512x512.png', 512, { radius: 0.22 }],
  ['maskable-512x512.png', 512, { maskable: true }],
  ['apple-touch-icon.png', 180, { maskable: true }]
];

for (const t of targets) {
  writeFileSync(resolve(outDir, t[0]), render(t[1], t[2]));
  console.log('  icon: public/' + t[0] + ' (' + t[1] + 'x' + t[1] + ')');
}
`);

/* ═══════════════ public/favicon.svg ═══════════════ */
write('public/favicon.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1C3B2A"/><stop offset="1" stop-color="#0A1B12"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="14" fill="url(#g)"/>
  <circle cx="47" cy="15" r="6" fill="#F59E0B"/>
  <path d="M42.5 25.6 61 51.2H24z" fill="#7AA38A"/>
  <path d="M23 17.9 44.8 51.2H1.2z" fill="#F6F2E8"/>
  <path d="M23 17.9 27.8 25.2h-9.6z" fill="#fff"/>
  <rect x="0" y="51.2" width="64" height="12.8" fill="#152D20"/>
  <g fill="#84CC16">
    <rect x="4" y="55.2" width="6" height="2.4" rx="1.2"/>
    <rect x="14" y="55.2" width="6" height="2.4" rx="1.2"/>
    <rect x="24" y="55.2" width="6" height="2.4" rx="1.2"/>
    <rect x="34" y="55.2" width="6" height="2.4" rx="1.2"/>
    <rect x="44" y="55.2" width="6" height="2.4" rx="1.2"/>
    <rect x="54" y="55.2" width="6" height="2.4" rx="1.2"/>
  </g>
</svg>
`);

/* ═══════════════ public/icon.svg ═══════════════ */
write('public/icon.svg', `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1C3B2A"/><stop offset="1" stop-color="#0A1B12"/>
    </linearGradient>
    <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#153021"/><stop offset="1" stop-color="#0C1F15"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g fill="none" stroke="#FFFFFF" stroke-opacity="0.06" stroke-width="4">
    <path d="M0 96c92-32 184 28 280 4s188-52 232-16"/>
    <path d="M0 176c92-32 184 28 280 4s188-52 232-16"/>
    <path d="M0 256c92-32 184 28 280 4s188-52 232-16"/>
  </g>
  <circle cx="379" cy="120" r="48" fill="#F59E0B"/>
  <path d="M340 205 494 410H186z" fill="#7AA38A"/>
  <path d="M184 143 358 410H10z" fill="#F6F2E8"/>
  <path d="M184 143 214 182h-60z" fill="#FFFFFF"/>
  <rect x="0" y="410" width="512" height="102" fill="url(#gr)"/>
  <g fill="#84CC16">
    <rect x="24" y="441" width="46" height="11" rx="5.5"/>
    <rect x="102" y="441" width="46" height="11" rx="5.5"/>
    <rect x="180" y="441" width="46" height="11" rx="5.5"/>
    <rect x="258" y="441" width="46" height="11" rx="5.5"/>
    <rect x="336" y="441" width="46" height="11" rx="5.5"/>
    <rect x="414" y="441" width="46" height="11" rx="5.5"/>
  </g>
</svg>
`);

/* ═══════════════ src/vite-env.d.ts ═══════════════ */
write('src/vite-env.d.ts', `
/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
`);

/* ═══════════════ src/main.tsx ═══════════════ */
write('src/main.tsx', `
import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/unbounded/600.css';
import '@fontsource/unbounded/700.css';
import '@fontsource/golos-text/400.css';
import '@fontsource/golos-text/500.css';
import '@fontsource/golos-text/600.css';
import '@fontsource/golos-text/700.css';
import './index.css';
import App from './App';
import { registerSW } from 'virtual:pwa-register';

registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`);

/* ═══════════════ src/index.css ═══════════════ */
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
  html, body, #root { height: 100%; }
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

/* ═══════════════ src/types.ts ═══════════════ */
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

/* ═══════════════ src/theme.ts ═══════════════ */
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
  'tent', 'utensils', 'zap', 'cross', 'shirt', 'backpack', 'paw', 'book',
  'camera', 'bike', 'wrench', 'gift', 'music', 'flame', 'umbrella', 'compass',
  'flashlight', 'smile', 'droplet', 'tag'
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

/* ═══════════════ src/utils/format.ts ═══════════════ */
write('src/utils/format.ts', `
export const uid = (): string => 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const cx = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(' ');

export const plural = (n: number, one: string, few: string, many: string): string => {
  const m = Math.abs(n) % 100;
  const k = m % 10;
  if (m > 10 && m < 20) return many;
  if (k === 1) return one;
  if (k > 1 && k < 5) return few;
  return many;
};

export const things = (n: number): string => n + ' ' + plural(n, 'вещь', 'вещи', 'вещей');

const WD = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const MON_SHORT = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const MON_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

export const parseISO = (s: string): Date => {
  const parts = String(s).split('-').map(Number);
  return new Date(parts[0] || 1970, (parts[1] || 1) - 1, parts[2] || 1, 12, 0, 0, 0);
};

export const toISO = (d: Date): string =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export const todayISO = (): string => toISO(new Date());

export const addDays = (iso: string, n: number): string => {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export const daySpan = (from: string, to: string): number =>
  Math.max(1, Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 86400000) + 1);

export const weekday = (iso: string): string => WD[parseISO(iso).getDay()];
export const dayLabel = (iso: string): string => parseISO(iso).getDate() + ' ' + MON_SHORT[parseISO(iso).getMonth()];

export const fmtRange = (from: string, to: string, withYear = false): string => {
  const a = parseISO(from);
  const b = parseISO(to);
  const y = withYear ? ' ' + b.getFullYear() : '';
  if (from === to) return a.getDate() + ' ' + MON_GEN[a.getMonth()] + y;
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear())
    return a.getDate() + '–' + b.getDate() + ' ' + MON_GEN[a.getMonth()] + y;
  return a.getDate() + ' ' + MON_GEN[a.getMonth()] + ' – ' + b.getDate() + ' ' + MON_GEN[b.getMonth()] + y;
};

export const fmtTemp = (t: number): string => (t > 0 ? '+' : '') + Math.round(t) + '°';

export const fmtAgo = (ts: number | null): string => {
  if (!ts) return 'ещё не синхронизировано';
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 45) return 'только что';
  const m = Math.round(s / 60);
  if (m < 60) return m + ' ' + plural(m, 'минуту', 'минуты', 'минут') + ' назад';
  const h = Math.round(m / 60);
  if (h < 24) return h + ' ' + plural(h, 'час', 'часа', 'часов') + ' назад';
  const d = Math.round(h / 24);
  return d + ' ' + plural(d, 'день', 'дня', 'дней') + ' назад';
};

export const hashStr = (s: string): number => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h;
};

export const mulberry32 = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const reducedMotion = (): boolean =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
`);

/* ═══════════════ src/seed.ts ═══════════════ */
write('src/seed.ts', `
import type { CatalogFile, Category, Item, Trip, TripConfig, User } from './types';
import { addDays, todayISO } from './utils/format';

export const SEED_CATEGORIES: Category[] = [
  { id: 'camp', name: 'Лагерь', icon: 'tent', color: 'green' },
  { id: 'kitchen', name: 'Кухня', icon: 'utensils', color: 'amber' },
  { id: 'tech', name: 'Электроника', icon: 'zap', color: 'violet' },
  { id: 'med', name: 'Аптечка', icon: 'cross', color: 'red' },
  { id: 'clothes', name: 'Одежда', icon: 'shirt', color: 'cyan' }
];

export const SEED_USERS: User[] = [
  { id: 'u-alex', name: 'Алекс', color: 'blue' },
  { id: 'u-masha', name: 'Маша', color: 'pink' },
  { id: 'u-sestra', name: 'Сестра', color: 'green' }
];

type Row = [string, string, string, string, boolean, string | null, boolean, string | null];

const ROWS: Row[] = [
  ['Палатка 4-местная', 'camp', 'Гараж', 'Колышки — в боковом кармане, зимние — в отдельном мешочке. Проверить дуги перед выездом.', true, 'u-alex', true, 'u-alex'],
  ['Спальники ×4', 'camp', 'Дача', 'Комфорт до −10°. Детский — синий, не перепутать. После поездки сушить.', true, 'u-masha', true, 'u-masha'],
  ['Пенки-карематы ×4', 'camp', 'Гараж', 'Тонкие пенки мёрзли в Хибины — берём два слоя на каждого.', true, 'u-sestra', false, null],
  ['Тент от дождя 3×3', 'camp', 'Гараж', 'Стропа и растяжки — с ним. Вешать над входом, не над костром.', true, null, false, null],
  ['Стулья складные ×4', 'camp', 'Дача', 'В этот раз идём налегке.', false, null, false, null],
  ['Гитара', 'camp', 'Дом', '', false, null, false, null],
  ['Горелка + газ ×2', 'kitchen', 'Гараж', 'Зимняя смесь! Обычный газ на морозе не горит. Проверить пьезоподжиг.', true, 'u-alex', false, null],
  ['Котелки 2 и 3 л', 'kitchen', 'Дача', '3 л — минимум на четверых, вывод со сплава по Угре.', true, 'u-masha', false, null],
  ['Раскладка на 3 дня', 'kitchen', 'Дом', 'Меню — в заметках. Завтраки быстрые, ужины горячие.', true, 'u-masha', false, null],
  ['Вода 5 л + фильтр', 'kitchen', 'Дом', 'Набрать перед выездом, фильтр промыть.', true, null, false, null],
  ['Термос 1 л', 'kitchen', 'Дом', 'Чай на переходах. Крышку-кружку не забыть.', true, null, false, null],
  ['Повербанк 20 000 мА·ч', 'tech', 'Дом', 'Зарядить до 100%. Кабели: USB-C ×2, micro-USB.', true, 'u-alex', true, 'u-alex'],
  ['Фонарики налобные ×4', 'tech', 'Дом', 'Запасные батарейки в аптечке. Красный режим — чтобы не слепить.', true, 'u-sestra', true, 'u-sestra'],
  ['Рации (пара)', 'tech', 'Гараж', '', false, null, false, null],
  ['Аптечка походная', 'med', 'Дом', 'Обновить пластыри и бинт, добавить обезболивающее и антигистамин.', true, 'u-masha', false, null],
  ['Репеллент + SPF 50', 'med', 'Дом', 'Даже зимой SPF на снег обязателен.', true, null, false, null],
  ['Тёплые носки ×4 пары', 'clothes', 'Дом', 'Запасные носки — то, чего вечно не хватает.', true, 'u-sestra', false, null],
  ['Гамаши + кошки', 'clothes', 'Гараж', 'Пригодились в мае в Хибинах — на лёд обязательно.', true, 'u-alex', false, null],
  ['Пуховки ×4', 'clothes', 'Дом', '', true, null, false, null],
  ['Складная пила', 'camp', 'Гараж', 'Забыли на Волге — дров не напилить.', false, null, false, null]
];

export function seedItems(): Item[] {
  return ROWS.map((r, i) => ({
    id: 'i' + (i + 1),
    name: r[0],
    category: r[1],
    location: r[2],
    note: r[3],
    toTake: r[4],
    assignedTo: r[5],
    packed: r[6],
    packedBy: r[7]
  }));
}

export function seedTrip(): TripConfig {
  const t = todayISO();
  return {
    destination: 'Карелия, Ладожские шхеры',
    lat: 61.72,
    lon: 30.69,
    dateFrom: addDays(t, 3),
    dateTo: addDays(t, 5)
  };
}

export function seedHistory(items: Item[]): Trip[] {
  const t = todayISO();
  const pick = (names: string[]) =>
    names.map((n) => items.find((i) => i.name === n)).filter((i): i is Item => Boolean(i));
  const snap = (list: Item[]) =>
    list.map((i) => ({ id: i.id, name: i.name, category: i.category, location: i.location, note: i.note }));

  const a = pick(['Палатка 4-местная', 'Спальники ×4', 'Пенки-карематы ×4', 'Тент от дождя 3×3', 'Горелка + газ ×2', 'Котелки 2 и 3 л', 'Раскладка на 3 дня', 'Вода 5 л + фильтр', 'Повербанк 20 000 мА·ч', 'Фонарики налобные ×4', 'Аптечка походная', 'Репеллент + SPF 50']);
  const b = pick(['Палатка 4-местная', 'Спальники ×4', 'Стулья складные ×4', 'Тент от дождя 3×3', 'Горелка + газ ×2', 'Котелки 2 и 3 л', 'Термос 1 л', 'Повербанк 20 000 мА·ч', 'Фонарики налобные ×4', 'Аптечка походная', 'Тёплые носки ×4 пары']);
  const c = pick(['Палатка 4-местная', 'Спальники ×4', 'Пенки-карематы ×4', 'Гамаши + кошки', 'Горелка + газ ×2', 'Котелки 2 и 3 л', 'Раскладка на 3 дня', 'Термос 1 л', 'Повербанк 20 000 мА·ч', 'Фонарики налобные ×4', 'Аптечка походная', 'Пуховки ×4']);

  return [
    {
      id: 't-ugra',
      title: 'Сплав по Угре',
      destination: 'Калужская область, Угра',
      dateFrom: addDays(t, -46),
      dateTo: addDays(t, -44),
      comment: 'Гермомешки спасли телефоны на пороге — теперь берём всегда. Забыли репеллент: комары съели нас на стоянке. Котелок 3 л — минимум на четверых, маленький не берите.',
      itemIds: a.map((i) => i.id),
      snapshot: snap(a)
    },
    {
      id: 't-volga',
      title: 'Выходные на Волге',
      destination: 'Самарская Лука',
      dateFrom: addDays(t, -92),
      dateTo: addDays(t, -90),
      comment: 'Палатка выдержала ночной ливень — тент обязателен даже при «ясно». Термосы — лучшее решение осени. Не хватило складной пилы для дров и запасных носков.',
      itemIds: b.map((i) => i.id),
      snapshot: snap(b)
    },
    {
      id: 't-khibiny',
      title: 'Майские в Хибины',
      destination: 'Хибины, Кировск',
      dateFrom: addDays(t, -206),
      dateTo: addDays(t, -203),
      comment: 'Снег на перевалах даже в мае: гамаши и кошки пригодились. Пенки тонкие — мёрзли ночами. Газ кончился на второй день: на холод берите 3 баллона и зимнюю смесь.',
      itemIds: c.map((i) => i.id),
      snapshot: snap(c)
    }
  ];
}

export function makeSeed(): { catalog: CatalogFile; users: User[]; trips: Trip[] } {
  const items = seedItems();
  return {
    catalog: { items, categories: SEED_CATEGORIES.map((c) => ({ ...c })), trip: seedTrip() },
    users: SEED_USERS.map((u) => ({ ...u })),
    trips: seedHistory(items)
  };
}
`);

/* ═══════════════ src/utils/storage.ts ═══════════════ */
write('src/utils/storage.ts', `
import { createStore, del, get, set } from 'idb-keyval';
import type {
  AppEvent, BaseSnapshot, GitHubConfig, HttpCacheEntry, PendingCompaction,
  SavedView, Trip, WeatherBundle
} from '../types';

const memory = new Map<string, unknown>();
let store: ReturnType<typeof createStore> | null = null;
let idbOk = true;

try {
  store = createStore('v-dorogu', 'kv');
} catch {
  idbOk = false;
}

async function read<T>(key: string, fallback: T): Promise<T> {
  if (!idbOk || !store) return (memory.get(key) as T) ?? fallback;
  try {
    const v = await get<T>(key, store);
    return v === undefined ? fallback : v;
  } catch {
    idbOk = false;
    return (memory.get(key) as T) ?? fallback;
  }
}

async function write<T>(key: string, value: T): Promise<void> {
  memory.set(key, value);
  if (!idbOk || !store) return;
  try {
    await set(key, value, store);
  } catch {
    idbOk = false;
  }
}

async function remove(key: string): Promise<void> {
  memory.delete(key);
  if (!idbOk || !store) return;
  try {
    await del(key, store);
  } catch {
    idbOk = false;
  }
}

export const K = {
  base: 'vd:base',
  remote: 'vd:remoteEvents',
  queue: 'vd:queue',
  trips: 'vd:trips',
  me: 'vd:me',
  gh: 'vd:github',
  http: 'vd:httpCache',
  events: 'vd:eventCache',
  weather: 'vd:weather',
  views: 'vd:views',
  compaction: 'vd:pendingCompaction',
  lastSync: 'vd:lastSync',
  seeded: 'vd:seeded'
} as const;

export const db = {
  loadBase: () => read<BaseSnapshot | null>(K.base, null),
  saveBase: (v: BaseSnapshot) => write(K.base, v),
  loadRemote: () => read<AppEvent[]>(K.remote, []),
  saveRemote: (v: AppEvent[]) => write(K.remote, v),
  loadQueue: () => read<AppEvent[]>(K.queue, []),
  saveQueue: (v: AppEvent[]) => write(K.queue, v),
  loadTrips: () => read<Trip[]>(K.trips, []),
  saveTrips: (v: Trip[]) => write(K.trips, v),
  loadMe: () => read<string | null>(K.me, null),
  saveMe: (v: string | null) => write(K.me, v),
  loadGitHub: () => read<GitHubConfig | null>(K.gh, null),
  saveGitHub: (v: GitHubConfig | null) => (v ? write(K.gh, v) : remove(K.gh)),
  loadHttp: () => read<Record<string, HttpCacheEntry>>(K.http, {}),
  saveHttp: (v: Record<string, HttpCacheEntry>) => write(K.http, v),
  loadEventCache: () => read<Record<string, AppEvent>>(K.events, {}),
  saveEventCache: (v: Record<string, AppEvent>) => write(K.events, v),
  loadWeather: () => read<Record<string, WeatherBundle>>(K.weather, {}),
  saveWeather: (v: Record<string, WeatherBundle>) => write(K.weather, v),
  loadViews: () => read<SavedView[]>(K.views, []),
  saveViews: (v: SavedView[]) => write(K.views, v),
  loadCompaction: () => read<PendingCompaction | null>(K.compaction, null),
  saveCompaction: (v: PendingCompaction | null) => (v ? write(K.compaction, v) : remove(K.compaction)),
  loadLastSync: () => read<number | null>(K.lastSync, null),
  saveLastSync: (v: number | null) => write(K.lastSync, v),
  loadSeeded: () => read<boolean>(K.seeded, false),
  saveSeeded: (v: boolean) => write(K.seeded, v)
};

export const weatherKey = (lat: number | null, lon: number | null, from: string, to: string): string =>
  (lat ?? 'na') + ',' + (lon ?? 'na') + '|' + from + '|' + to;
`);

/* ═══════════════ src/utils/events.ts ═══════════════ */
write('src/utils/events.ts', `
import type { AppEvent, BaseSnapshot, Derived, Draft, Item } from '../types';
import { seedTrip } from '../seed';
import { uid } from './format';

export function createEvent(user: string, draft: Draft): AppEvent {
  return { id: uid(), timestamp: Date.now(), user, ...draft } as AppEvent;
}

export function dedupe(events: AppEvent[]): AppEvent[] {
  const map = new Map<string, AppEvent>();
  for (const e of events) if (!map.has(e.id)) map.set(e.id, e);
  return [...map.values()];
}

export function sortEvents(events: AppEvent[]): AppEvent[] {
  return [...events].sort((a, b) => a.timestamp - b.timestamp || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

const cloneItem = (i: Item): Item => ({ ...i });

export function applyEvents(base: BaseSnapshot, events: AppEvent[]): Derived {
  let items: Item[] = base.catalog.items.map(cloneItem);
  let categories = base.catalog.categories.map((c) => ({ ...c }));
  const users = base.users.map((u) => ({ ...u }));
  let trip = base.catalog.trip ? { ...base.catalog.trip } : seedTrip();

  const find = (id: string) => items.find((i) => i.id === id);

  for (const e of sortEvents(dedupe(events))) {
    switch (e.action) {
      case 'item/add': {
        const item = cloneItem(e.payload.item);
        const idx = items.findIndex((i) => i.id === item.id);
        if (idx >= 0) items[idx] = item;
        else items = [item, ...items];
        break;
      }
      case 'item/update': {
        const it = find(e.payload.id);
        if (it) Object.assign(it, e.payload.patch);
        break;
      }
      case 'item/delete': {
        items = items.filter((i) => i.id !== e.payload.id);
        break;
      }
      case 'item/take': {
        const it = find(e.payload.id);
        if (it) {
          it.toTake = e.payload.toTake;
          if (!it.toTake) {
            it.packed = false;
            it.packedBy = null;
            it.assignedTo = null;
          }
        }
        break;
      }
      case 'item/assign': {
        const it = find(e.payload.id);
        if (it) it.assignedTo = e.payload.assignedTo;
        break;
      }
      case 'item/pack': {
        const it = find(e.payload.id);
        if (it) {
          it.packed = e.payload.packed;
          it.packedBy = e.payload.packed ? e.payload.packedBy : null;
          if (e.payload.assignedTo !== undefined) it.assignedTo = e.payload.assignedTo;
        }
        break;
      }
      case 'category/add': {
        const c = e.payload.category;
        const idx = categories.findIndex((x) => x.id === c.id);
        if (idx >= 0) categories[idx] = { ...c };
        else categories = [...categories, { ...c }];
        break;
      }
      case 'category/update': {
        categories = categories.map((c) => (c.id === e.payload.id ? { ...c, ...e.payload.patch } : c));
        break;
      }
      case 'category/delete': {
        const rest = categories.filter((c) => c.id !== e.payload.id);
        const target = e.payload.moveTo && rest.some((c) => c.id === e.payload.moveTo)
          ? e.payload.moveTo
          : rest[0]?.id ?? '';
        items = items.map((i) => (i.category === e.payload.id ? { ...i, category: target } : i));
        categories = rest;
        break;
      }
      case 'category/restore': {
        const c = e.payload.category;
        if (!categories.some((x) => x.id === c.id)) categories = [...categories, { ...c }];
        const ids = new Set(e.payload.itemIds);
        items = items.map((i) => (ids.has(i.id) ? { ...i, category: c.id } : i));
        break;
      }
      case 'category/reorder': {
        const order = e.payload.ids;
        categories = [...categories].sort((a, b) => {
          const ia = order.indexOf(a.id);
          const ib = order.indexOf(b.id);
          return (ia < 0 ? 999 : ia) - (ib < 0 ? 999 : ib);
        });
        break;
      }
      case 'user/add': {
        const u = e.payload.user;
        const idx = users.findIndex((x) => x.id === u.id);
        if (idx >= 0) users[idx] = { ...u };
        else users.push({ ...u });
        break;
      }
      case 'trip/set': {
        trip = { ...trip, ...e.payload.patch };
        break;
      }
    }
  }

  if (!categories.length) {
    categories = [{ id: 'misc', name: 'Без категории', icon: 'tag', color: 'cyan' }];
    items = items.map((i) => ({ ...i, category: 'misc' }));
  }

  return { items, categories, users, trip };
}

export const eventFileName = (e: AppEvent): string =>
  'events/' + e.timestamp + '_' + e.user + '_' + e.id + '.json';
`);

/* ═══════════════ src/utils/csv.ts ═══════════════ */
write('src/utils/csv.ts', `
import type { Category, Item } from '../types';
import { uid } from './format';

const HEADER = ['Категория', 'Название', 'Место хранения'];

const esc = (v: string): string => '"' + String(v ?? '').replace(/"/g, '""') + '"';

export function buildCsv(items: Item[], categories: Category[]): string {
  const nameOf = (id: string) => categories.find((c) => c.id === id)?.name ?? 'Без категории';
  const rows = items.map((i) => [nameOf(i.category), i.name, i.location].map(esc).join(','));
  return '\\uFEFF' + [HEADER.join(','), ...rows].join('\\r\\n');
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
  const iNote = hasHeader ? idxOf('заметка', 'note') : -1;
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
    items.push({
      id: uid(),
      name,
      category: catId(cell(r, iCat)),
      location: cell(r, iLoc) || 'Дом',
      note: cell(r, iNote),
      toTake: false,
      assignedTo: null,
      packed: false,
      packedBy: null
    });
  }
  return { items, newCategories, skipped };
}
`);

/* ═══════════════ src/utils/useFlip.ts ═══════════════ */
write('src/utils/useFlip.ts', `
import { useLayoutEffect, useRef } from 'react';
import { reducedMotion } from './format';

export function useFlip(key: string) {
  const box = useRef<HTMLDivElement | null>(null);
  const tops = useRef<Map<string, number>>(new Map());

  const measure = () => {
    const map = new Map<string, number>();
    box.current?.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      map.set(el.dataset.flip as string, el.getBoundingClientRect().top);
    });
    tops.current = map;
  };

  useLayoutEffect(() => {
    if (!box.current) return;
    const next = new Map<string, number>();
    box.current.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
      const id = el.dataset.flip as string;
      const top = el.getBoundingClientRect().top;
      next.set(id, top);
      const prev = tops.current.get(id);
      if (prev !== undefined && !reducedMotion()) {
        const dy = prev - top;
        if (Math.abs(dy) > 6) {
          el.animate(
            [{ transform: 'translateY(' + dy + 'px)' }, { transform: 'translateY(0px)' }],
            { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' }
          );
        }
      }
    });
    tops.current = next;
  }, [key]);

  return { box, measure };
}
`);

/* ═══════════════ src/utils/confetti.ts ═══════════════ */
write('src/utils/confetti.ts', `
import { reducedMotion } from './format';

const PALETTE = ['#2563EB', '#DB2777', '#16A34A', '#F59E0B', '#84CC16', '#8B5CF6', '#E11D48', '#06B6D4'];

export function burst(host: HTMLElement | null): void {
  if (!host || reducedMotion()) return;
  for (let i = 0; i < 32; i++) {
    const piece = document.createElement('i');
    piece.style.cssText =
      'position:absolute;left:50%;top:34%;width:' + (6 + Math.random() * 5) + 'px;' +
      'height:' + (9 + Math.random() * 6) + 'px;background:' + PALETTE[i % PALETTE.length] + ';border-radius:2px;';
    host.appendChild(piece);
    const angle = Math.random() * Math.PI * 2;
    const velocity = 70 + Math.random() * 150;
    const dx = Math.cos(angle) * velocity;
    const up = -(60 + Math.random() * 140);
    const rot = Math.random() * 720 - 360;
    const anim = piece.animate(
      [
        { transform: 'translate(-50%,-50%) rotate(0deg)', opacity: 1 },
        { transform: 'translate(calc(-50% + ' + dx * 0.8 + 'px), calc(-50% + ' + up + 'px)) rotate(' + rot * 0.6 + 'deg)', opacity: 1, offset: 0.4 },
        { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + (up + 340) + 'px)) rotate(' + rot + 'deg)', opacity: 0 }
      ],
      { duration: 1000 + Math.random() * 700, easing: 'cubic-bezier(.16,.8,.32,1)' }
    );
    anim.onfinish = () => piece.remove();
  }
}
`);

/* ═══════════════ src/api/github.ts ═══════════════ */
write('src/api/github.ts', `
import type {
  AppEvent, BaseSnapshot, CatalogFile, FileResult, GitHubConfig, HistoryFile,
  HttpCacheEntry, PendingCompaction, RemoteEntry, Trip, User, UsersFile
} from '../types';
import { dedupe } from '../utils/events';

const API = 'https://api.github.com';
const TIMEOUT = 15000;

export class GitHubError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'GitHubError';
  }
}

const headers = (cfg: GitHubConfig): HeadersInit => ({
  Authorization: 'Bearer ' + cfg.token.trim(),
  Accept: 'application/vnd.github+json',
  'X-GitHub-Api-Version': '2022-11-28'
});

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) bin += String.fromCharCode(...bytes.subarray(i, i + step));
  return btoa(bin);
}

function fromBase64(b64: string): string {
  const bin = atob(b64.replace(/\\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function humanError(status: number, body: string): string {
  if (status === 401) return 'Токен не принят (401). Проверьте Personal Access Token.';
  if (status === 403) return 'Доступ запрещён или исчерпан лимит API (403). Подождите минуту.';
  if (status === 404) return 'Репозиторий или файл не найден (404). Проверьте owner/repo и права токена.';
  if (status === 409) return 'Конфликт записи (409). Нажмите «Обновить» и повторите.';
  if (status === 422) return 'GitHub отклонил запрос (422). Проверьте название репозитория.';
  return 'GitHub ответил ' + status + '. ' + body.slice(0, 140);
}

async function request(cfg: GitHubConfig, p: string, init: RequestInit = {}, extra: HeadersInit = {}): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT);
  try {
    return await fetch(API + p, {
      ...init,
      signal: ctrl.signal,
      headers: { ...headers(cfg), ...extra, ...(init.headers ?? {}) }
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new GitHubError('GitHub не ответил за 15 секунд.', 0);
    throw new GitHubError('Нет связи с GitHub. События останутся в очереди.', 0);
  } finally {
    clearTimeout(timer);
  }
}

export async function verify(cfg: GitHubConfig): Promise<{ fullName: string; isPrivate: boolean; canPush: boolean }> {
  const res = await request(cfg, '/repos/' + cfg.owner + '/' + cfg.repo);
  const text = await res.text();
  if (!res.ok) throw new GitHubError(humanError(res.status, text), res.status);
  const json = JSON.parse(text) as { full_name: string; private: boolean; permissions?: { push?: boolean } };
  return { fullName: json.full_name, isPrivate: json.private, canPush: json.permissions?.push !== false };
}

export async function getFile(cfg: GitHubConfig, p: string, etag?: string | null): Promise<FileResult> {
  const res = await request(
    cfg,
    '/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + encodeURI(p),
    { method: 'GET' },
    etag ? { 'If-None-Match': etag } : {}
  );
  if (res.status === 304) return { kind: 'not-modified' };
  if (res.status === 404) return { kind: 'missing' };
  const text = await res.text();
  if (!res.ok) throw new GitHubError(humanError(res.status, text), res.status);
  const json = JSON.parse(text) as { content?: string; sha: string };
  if (!json.content) return { kind: 'missing' };
  return { kind: 'ok', text: fromBase64(json.content), sha: json.sha, etag: res.headers.get('ETag') };
}

export async function putFile(cfg: GitHubConfig, p: string, content: string, sha: string | undefined, message: string): Promise<void> {
  const res = await request(cfg, '/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + encodeURI(p), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: toBase64(content), ...(sha ? { sha } : {}) })
  });
  if (res.ok) return;
  const text = await res.text();
  throw new GitHubError(humanError(res.status, text), res.status);
}

export async function deleteFile(cfg: GitHubConfig, p: string, sha: string, message: string): Promise<void> {
  const res = await request(cfg, '/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + encodeURI(p), {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sha })
  });
  if (res.ok || res.status === 404) return;
  const text = await res.text();
  throw new GitHubError(humanError(res.status, text), res.status);
}

export async function listFolder(cfg: GitHubConfig, p: string): Promise<RemoteEntry[]> {
  const res = await request(cfg, '/repos/' + cfg.owner + '/' + cfg.repo + '/contents/' + encodeURI(p));
  if (res.status === 404) return [];
  const text = await res.text();
  if (!res.ok) throw new GitHubError(humanError(res.status, text), res.status);
  const json = JSON.parse(text);
  if (!Array.isArray(json)) return [];
  return json
    .filter((e: { type: string }) => e.type === 'file')
    .map((e: { name: string; path: string; sha: string }) => ({ name: e.name, path: e.path, sha: e.sha }));
}

const parseCatalog = (text: string): CatalogFile => {
  const json = JSON.parse(text) as Partial<CatalogFile>;
  return {
    items: Array.isArray(json.items) ? json.items : [],
    categories: Array.isArray(json.categories) ? json.categories : [],
    ...(json.trip ? { trip: json.trip } : {})
  };
};

const parseUsers = (text: string): User[] => {
  const json = JSON.parse(text) as Partial<UsersFile>;
  return Array.isArray(json.users) ? json.users : [];
};

const parseHistory = (text: string): Trip[] => {
  const json = JSON.parse(text) as Partial<HistoryFile>;
  return Array.isArray(json.trips) ? json.trips : [];
};

export interface RepoSnapshot {
  base: BaseSnapshot;
  trips: Trip[];
  events: AppEvent[];
  eventFiles: RemoteEntry[];
  hasCatalog: boolean;
  http: Record<string, HttpCacheEntry>;
  eventCache: Record<string, AppEvent>;
}

export async function readRepo(
  cfg: GitHubConfig,
  httpCache: Record<string, HttpCacheEntry>,
  eventCache: Record<string, AppEvent>
): Promise<RepoSnapshot> {
  const http = { ...httpCache };
  const cache = { ...eventCache };

  const readCached = async (p: string): Promise<string | null> => {
    const res = await getFile(cfg, p, http[p]?.etag ?? null);
    if (res.kind === 'not-modified') return http[p]?.text ?? null;
    if (res.kind === 'missing') { delete http[p]; return null; }
    http[p] = { etag: res.etag, text: res.text, sha: res.sha };
    return res.text;
  };

  const [catText, usrText, histText, eventFiles] = await Promise.all([
    readCached('catalog.json'),
    readCached('users.json'),
    readCached('history.json'),
    listFolder(cfg, 'events')
  ]);

  const live = new Set(eventFiles.map((f) => f.path));
  for (const key of Object.keys(cache)) if (!live.has(key)) delete cache[key];

  const missing = eventFiles.filter((f) => !cache[f.path]);
  for (let i = 0; i < missing.length; i += 4) {
    await Promise.all(
      missing.slice(i, i + 4).map(async (f) => {
        const res = await getFile(cfg, f.path);
        if (res.kind === 'ok') {
          try { cache[f.path] = JSON.parse(res.text) as AppEvent; } catch { /* битый файл пропускаем */ }
        }
      })
    );
  }

  const events = eventFiles.map((f) => cache[f.path]).filter(Boolean);

  return {
    base: {
      catalog: catText ? parseCatalog(catText) : { items: [], categories: [] },
      users: usrText ? parseUsers(usrText) : []
    },
    trips: histText ? parseHistory(histText) : [],
    events: dedupe(events),
    eventFiles,
    hasCatalog: Boolean(catText),
    http,
    eventCache: cache
  };
}

export async function initRepo(cfg: GitHubConfig, base: BaseSnapshot, trips: Trip[]): Promise<void> {
  const [cat, usr, hist] = await Promise.all([
    getFile(cfg, 'catalog.json'),
    getFile(cfg, 'users.json'),
    getFile(cfg, 'history.json')
  ]);
  const shaOf = (r: FileResult) => (r.kind === 'ok' ? r.sha : undefined);
  await putFile(cfg, 'catalog.json', JSON.stringify(base.catalog, null, 2), shaOf(cat), 'В дорогу: инициализация каталога');
  await putFile(cfg, 'users.json', JSON.stringify({ users: base.users }, null, 2), shaOf(usr), 'В дорогу: участники семьи');
  await putFile(cfg, 'history.json', JSON.stringify({ trips }, null, 2), shaOf(hist), 'В дорогу: архив поездок');
}

export async function compactRepo(cfg: GitHubConfig, payload: PendingCompaction): Promise<void> {
  const [cat, usr, hist] = await Promise.all([
    getFile(cfg, 'catalog.json'),
    getFile(cfg, 'users.json'),
    getFile(cfg, 'history.json')
  ]);
  const shaOf = (r: FileResult) => (r.kind === 'ok' ? r.sha : undefined);
  await putFile(cfg, 'catalog.json', JSON.stringify(payload.catalog, null, 2), shaOf(cat), 'В дорогу: каталог после поездки');
  await putFile(cfg, 'users.json', JSON.stringify({ users: payload.users }, null, 2), shaOf(usr), 'В дорогу: участники');
  await putFile(cfg, 'history.json', JSON.stringify(payload.history, null, 2), shaOf(hist), 'В дорогу: поездка в архив');

  const files = await listFolder(cfg, 'events');
  for (const f of files) {
    await deleteFile(cfg, f.path, f.sha, 'В дорогу: очистка применённых событий');
  }
}
`);

/* ═══════════════ src/api/weather.ts ═══════════════ */
write('src/api/weather.ts', `
import type { DayWeather, GeoPlace, TripConfig, WeatherBundle } from '../types';
import { addDays, clamp, daySpan, hashStr, mulberry32, parseISO, todayISO } from '../utils/format';

const FORECAST_DAYS_AHEAD = 15;
const FORECAST_DAYS_BACK = 5;
export const MAX_FORECAST_CARDS = 14;

export async function geocode(query: string, signal?: AbortSignal): Promise<GeoPlace[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const url = 'https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=6&language=ru&format=json';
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

/* ═══════════════ pack.mjs (упаковка проекта в ZIP) ═══════════════ */
write('pack.mjs', `
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { deflateRawSync } from 'node:zlib';

const ROOT = 'trip';
const OUT = 'v-dorogu-pwa.zip';
const SKIP_DIRS = new Set(['node_modules', 'dist', 'dev-dist', '.git', '.github', '.idea', '.vscode', '.cache']);
const SKIP_FILES = new Set(['.DS_Store', 'Thumbs.db']);

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const dosDateTime = (d = new Date()) => ({
  time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
  date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
});

const cwd = process.cwd();
if (!existsSync(join(cwd, 'package.json'))) {
  console.error('Запустите скрипт в корне проекта (там, где package.json).');
  process.exit(1);
}

const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(join(dir, entry.name));
    } else if (entry.isFile()) {
      if (SKIP_FILES.has(entry.name)) continue;
      if (entry.name.endsWith('.zip')) continue;
      const full = join(dir, entry.name);
      files.push({ rel: relative(cwd, full).split(sep).join('/'), full });
    }
  }
}
walk(cwd);
files.sort((a, b) => a.rel.localeCompare(b.rel));

function buildZip(entries) {
  const chunks = [];
  const central = [];
  const dt = dosDateTime();
  let offset = 0;

  for (const f of entries) {
    const data = readFileSync(f.full);
    const crc = crc32(data);
    const deflated = deflateRawSync(data, { level: 9 });
    const method = deflated.length < data.length ? 8 : 0;
    const payload = method === 8 ? deflated : data;
    const nameBuf = Buffer.from(ROOT + '/' + f.rel, 'utf8');

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0, 6);
    lh.writeUInt16LE(method, 8);
    lh.writeUInt16LE(dt.time, 10);
    lh.writeUInt16LE(dt.date, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(payload.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    chunks.push(lh, nameBuf, payload);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 8);
    cd.writeUInt16LE(method, 10);
    cd.writeUInt16LE(dt.time, 12);
    cd.writeUInt16LE(dt.date, 14);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(payload.length, 20);
    cd.writeUInt32LE(data.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);
    central.push(Buffer.concat([cd, nameBuf]));

    offset += lh.length + nameBuf.length + payload.length;
  }

  const cdBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...chunks, cdBuf, eocd]);
}

const zip = buildZip(files);
writeFileSync(OUT, zip);
console.log('Создан ' + OUT + ' — файлов: ' + files.length + ', размер: ' + (zip.length / 1024).toFixed(1) + ' КБ');
`);

/* ═══════════════ src/store.tsx ═══════════════ */
write('src/store.tsx', `
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type {
  AppEvent, BaseSnapshot, CatalogFile, Category, ColorKey, Derived, Draft, GitHubConfig,
  HttpCacheEntry, Item, PendingCompaction, SavedView, SheetState, SyncState, Tab, ThemeMode,
  Toast, ToastKind, Trip, TripConfig, User, WeatherState
} from './types';
import { makeSeed } from './seed';
import { applyEvents, createEvent, dedupe, eventFileName } from './utils/events';
import { db, weatherKey } from './utils/storage';
import { compactRepo, GitHubError, initRepo, putFile, readRepo, verify } from './api/github';
import { fetchWeather } from './api/weather';
import { buildCsv, csvToItems, downloadCsv } from './utils/csv';
import { BASE_LOCATIONS, applyTheme, initialTheme } from './theme';
import { addDays, things, todayISO, uid } from './utils/format';
import { burst } from './utils/confetti';

interface EmitOptions { toast?: string; kind?: ToastKind; undo?: Draft[]; }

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
  refreshWeather: () => void;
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
  resetDemo: () => void;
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
  const seed = useMemo(makeSeed, []);
  const [base, setBase] = useState<BaseSnapshot>({ catalog: seed.catalog, users: seed.users });
  const [remote, setRemote] = useState<AppEvent[]>([]);
  const [queue, setQueue] = useState<AppEvent[]>([]);
  const [trips, setTrips] = useState<Trip[]>(seed.trips);
  const [meId, setMeId] = useState<string | null>('u-masha');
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
  const tripRef = useRef<TripConfig>(seed.catalog.trip ?? seedTripFallback());
  const syncingRef = useRef(false);
  const pushTimer = useRef<number | undefined>(undefined);
  const toastTimers = useRef<Record<string, number>>({});
  const confettiHost = useRef<HTMLDivElement>(null);
  const prevDone = useRef(false);
  const wxTicket = useRef(0);

  function seedTripFallback(): TripConfig {
    return { destination: '', lat: null, lon: null, dateFrom: todayISO(), dateTo: addDays(todayISO(), 2) };
  }

  const derived = useMemo(() => applyEvents(base, dedupe([...remote, ...queue])), [base, remote, queue]);
  const me = derived.users.find((u) => u.id === meId) ?? null;

  queueRef.current = queue;
  ghRef.current = gh;
  tripRef.current = derived.trip;

  const categoryOf = useCallback(
    (id: string): Category =>
      derived.categories.find((c) => c.id === id) ?? { id: 'misc', name: 'Без категории', icon: 'tag', color: 'cyan' },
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
        await db.saveBase({ catalog: seed.catalog, users: seed.users });
        await db.saveTrips(seed.trips);
      }
      httpRef.current = http;
      eventCacheRef.current = ev;
      setViews(v);
      setGh(g);
      setSync((s) => ({ ...s, phase: g ? 'idle' : 'local', lastSync: ls, repoLabel: g ? g.owner + '/' + g.repo : null }));
      setReady(true);
    })();
    return () => { alive = false; };
  }, [seed]);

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
    setQueue((cur) => [...cur, ...events]);
    if (opts.toast) pushToast(opts.toast, opts.kind ?? 'success', opts.undo);
    if (ghRef.current) schedulePush();
  }, [meId, pushToast, schedulePush]);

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

  /* ── погода: кэш → сеть ── */
  const tripKey = derived.trip.destination + '|' + derived.trip.lat + '|' + derived.trip.lon + '|' + derived.trip.dateFrom + '|' + derived.trip.dateTo;

  const loadWeather = useCallback(async () => {
    const cfg = tripRef.current;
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

  const refreshWeather = useCallback(() => { void loadWeather(); }, [loadWeather]);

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

  const setTripConfig: Ctx['setTripConfig'] = useCallback((patch) => {
    emit([{ action: 'trip/set', payload: { patch } }]);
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

  const resetDemo = useCallback(() => {
    const fresh = makeSeed();
    setBase({ catalog: fresh.catalog, users: fresh.users });
    setRemote([]);
    setQueue([]);
    setTrips(fresh.trips);
    setMeId('u-masha');
    httpRef.current = {};
    eventCacheRef.current = {};
    void db.saveHttp({});
    void db.saveEventCache({});
    void db.saveCompaction(null);
    pushToast('Демо-данные восстановлены', 'info');
  }, [pushToast]);

  /* ── конфетти при 100 % ── */
  const taken = derived.items.filter((i) => i.toTake);
  const packedCount = taken.filter((i) => i.packed).length;
  const done = taken.length > 0 && packedCount === taken.length;
  useEffect(() => {
    if (done && !prevDone.current) {
      burst(confettiHost.current);
      pushToast('🎒 Всё собрано! ' + (derived.trip.destination || 'Маршрут').split(',')[0] + ' ждёт.', 'success');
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
    exportCsv, importCsv, resetDemo,
    views, saveView, deleteView,
    confettiHost
  };

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}
`);

/* ═══════════════ src/components/ui.tsx ═══════════════ */
write('src/components/ui.tsx', `
import React, { useEffect, useState } from 'react';
import {
  AlertTriangle, Backpack, Bike, BookOpen, Building2, Camera, Car, Check, CheckCheck,
  CheckCircle2, ChevronDown, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain,
  CloudSnow, CloudSun, Compass, Cross, Droplet, Flag, Flame, Flashlight, Gift, Home,
  Info, Loader2, Luggage, MapPin, Music, PawPrint, Shirt, Smile, Sun, Tag, Tent, Trees,
  Umbrella, Utensils, Warehouse, Wrench, X, Zap
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ColorKey, Toast, User } from '../types';
import { COLOR_NAMES, palette } from '../theme';
import { cx } from '../utils/format';

const ICONS: Record<string, LucideIcon> = {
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

/* ═══════════════ src/components/Chrome.tsx ═══════════════ */
write('src/components/Chrome.tsx', `
import { useEffect, useState } from 'react';
import { Backpack, CloudOff, Download, Mountain, Moon, Package, RefreshCw, Settings, Sun, WifiOff } from 'lucide-react';
import { useApp } from '../store';
import { Avatar, IconBtn, Spinner } from './ui';
import { cx, things } from '../utils/format';
import { palette } from '../theme';
import type { Tab } from '../types';

export function TopBar() {
  const { me, theme, setTheme, openSheet, sync, pending, online, gh, syncNow } = useApp();
  const p = me ? palette(me.color) : null;
  const syncing = sync.phase === 'syncing';

  return (
    <header className="relative z-30 flex items-center justify-between gap-2 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-safe backdrop-blur">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="brand-chip grid h-9 w-9 shrink-0 place-items-center rounded-xl text-white shadow-md shadow-pine-600/30">
          <Mountain size={19} />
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
    <nav className="relative z-30 border-t border-paper-200 bg-paper-50/95 pb-safe backdrop-blur" aria-label="Основная навигация">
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

/* ═══════════════ src/components/ItemRow.tsx ═══════════════ */
write('src/components/ItemRow.tsx', `
import { Check, ChevronRight, Pencil, UserPlus } from 'lucide-react';
import type { Category, Item, User } from '../types';
import { LOCATION_ICONS, palette } from '../theme';
import { Avatar, Icon, NoteChip, NotePanel, Switch } from './ui';
import { cx } from '../utils/format';

export function LocationChip({ location }: { location: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-paper-100 px-1.5 py-0.5 text-[11px] font-semibold text-mute-3">
      <Icon name={LOCATION_ICONS[location] ?? 'pin'} size={11} />
      {location}
    </span>
  );
}

function AssigneeBadge({ item, users, onTap }: { item: Item; users: User[]; onTap: () => void }) {
  const find = (id: string | null) => (id ? users.find((u) => u.id === id) : undefined);

  if (item.packed) {
    const u = find(item.packedBy) ?? find(item.assignedTo);
    const p = u ? palette(u.color) : palette('green');
    return (
      <button
        onClick={onTap}
        aria-label={'Взял(а): ' + (u?.name ?? '—')}
        className="flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold text-white shadow-sm transition active:scale-95"
        style={{ background: p.fg }}
      >
        <Check size={13} strokeWidth={3.5} className="anim-pop" />
        {u?.name ?? 'Взято'}
      </button>
    );
  }

  const u = find(item.assignedTo);
  if (u) {
    const p = palette(u.color);
    return (
      <button
        onClick={onTap}
        aria-label={'Ответственный ' + u.name + '. Переназначить'}
        className="flex h-9 shrink-0 items-center gap-1.5 rounded-full pl-1 pr-3 text-xs font-bold transition active:scale-95"
        style={{ background: p.bg, color: p.fg }}
      >
        <Avatar user={u} size={24} />
        {u.name}
      </button>
    );
  }

  return (
    <button
      onClick={onTap}
      aria-label="Ничья. Назначить ответственного"
      className="flex h-9 shrink-0 items-center gap-1 rounded-full border-2 border-dashed border-paper-400 px-3 text-xs font-bold text-mute-2 transition hover:border-trail-500 hover:text-trail-700 active:scale-95"
    >
      <UserPlus size={13} />
      Ничья
    </button>
  );
}

export function PackRow({ item, category, users, index, noteOpen, onNote, onToggle, onBadge, onEditNote }: {
  item: Item; category: Category; users: User[]; index: number; noteOpen: boolean;
  onNote: () => void; onToggle: () => void; onBadge: () => void; onEditNote: () => void;
}) {
  const cp = palette(category.color);
  return (
    <div
      data-flip={item.id}
      style={{ animationDelay: Math.min(index * 32, 260) + 'ms' }}
      className={cx(
        'anim-rise rounded-2xl border p-2.5 transition-colors duration-300',
        item.packed ? 'is-packed border-transparent bg-paper-100/70' : 'border-paper-200 bg-surface shadow-card'
      )}
    >
      <div className="flex items-center gap-3">
        <button
          onClick={onToggle}
          aria-pressed={item.packed}
          aria-label={'Взяли: ' + item.name}
          className={cx(
            'grid h-11 w-11 shrink-0 place-items-center rounded-2xl border-2 transition-all duration-200 active:scale-90',
            item.packed
              ? 'border-pine-600 bg-pine-600 text-white shadow-md shadow-pine-600/30'
              : 'border-paper-300 bg-surface text-transparent hover:border-pine-400'
          )}
        >
          <Check size={22} strokeWidth={3} className={item.packed ? 'anim-pop' : ''} />
        </button>

        <div className="min-w-0 flex-1">
          <p className={cx('truncate text-[15px] font-semibold leading-tight transition-colors', item.packed ? 'text-pine-400' : 'text-pine-950')}>
            <span className="strike">{item.name}</span>
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-1 gap-y-1 text-[11px] font-medium text-mute-2">
            <Icon name={category.icon} size={12} style={{ color: cp.dot }} />
            <span>{category.name}</span>
            <span className="text-paper-400">•</span>
            <LocationChip location={item.location} />
            {item.note && <NoteChip open={noteOpen} onClick={onNote} />}
          </div>
        </div>

        <AssigneeBadge item={item} users={users} onTap={onBadge} />
      </div>
      {noteOpen && item.note && <NotePanel text={item.note} onEdit={onEditNote} />}
    </div>
  );
}

export function CatalogRow({ item, category, index, noteOpen, onNote, onEdit, onToggleTake, selectMode, selected, onSelect }: {
  item: Item; category: Category; index: number; noteOpen: boolean; onNote: () => void;
  onEdit: () => void; onToggleTake: () => void; selectMode: boolean; selected: boolean; onSelect: () => void;
}) {
  const cp = palette(category.color);
  return (
    <div
      style={{ animationDelay: Math.min(index * 26, 220) + 'ms' }}
      className={cx(
        'anim-rise rounded-2xl border p-2.5 transition-colors',
        selected ? 'border-pine-500 bg-pine-50' : item.toTake ? 'border-paper-200 bg-surface shadow-card' : 'border-transparent bg-paper-100/60'
      )}
    >
      <div className="flex items-center gap-2.5">
        {selectMode ? (
          <button
            onClick={onSelect}
            aria-pressed={selected}
            aria-label={'Выбрать ' + item.name}
            className={cx(
              'grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 transition active:scale-90',
              selected ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 bg-surface text-transparent'
            )}
          >
            <Check size={18} strokeWidth={3} />
          </button>
        ) : (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: cp.bg, color: cp.fg }}>
            <Icon name={category.icon} size={19} />
          </span>
        )}

        <div className="min-w-0 flex-1">
          <button onClick={selectMode ? onSelect : onEdit} className="block w-full text-left" aria-label={'Открыть ' + item.name}>
            <p className={cx('truncate text-[15px] font-semibold leading-tight', item.toTake ? 'text-pine-950' : 'text-mute-2')}>{item.name}</p>
          </button>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-mute-2">
            <LocationChip location={item.location} />
            {item.note && <NoteChip open={noteOpen} onClick={onNote} />}
          </div>
        </div>

        {!selectMode && (
          <>
            <button onClick={onEdit} aria-label={'Редактировать ' + item.name} className="grid h-9 w-8 shrink-0 place-items-center rounded-lg text-mute-1 transition hover:bg-paper-100 hover:text-pine-500 active:scale-90">
              <Pencil size={15} />
            </button>
            <div className="flex shrink-0 flex-col items-center">
              <Switch checked={item.toTake} onChange={onToggleTake} label={'Взять в поездку: ' + item.name} />
              <span className={cx('-mt-1 text-[9px] font-bold uppercase tracking-wide', item.toTake ? 'text-pine-500' : 'text-mute-1')}>
                {item.toTake ? 'в поездке' : 'взять'}
              </span>
            </div>
          </>
        )}
        {selectMode && <ChevronRight size={16} className="shrink-0 text-mute-1" />}
      </div>
      {noteOpen && item.note && <NotePanel text={item.note} onEdit={onEdit} />}
    </div>
  );
}
`);

/* ═══════════════ src/components/TripWeather.tsx ═══════════════ */
write('src/components/TripWeather.tsx', `
import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronDown, Droplet, MapPin, Mountain, Pencil, RefreshCw, Search } from 'lucide-react';
import { useApp } from '../store';
import { MAX_FORECAST_CARDS, geocode, placeLabel, weatherLook } from '../api/weather';
import type { GeoPlace } from '../types';
import { Avatar, Icon, Spinner } from './ui';
import { cx, dayLabel, daySpan, fmtRange, fmtTemp, plural, weekday } from '../utils/format';

const TONE_COLOR: Record<string, string> = {
  sun: '#FFC24D', cloud: '#CBD5E1', rain: '#7DD3FC', snow: '#BAE6FD', storm: '#F9A8D4', fog: '#D6D3D1'
};

export function TripWeather({ onSearchThing }: { onSearchThing: (q: string) => void }) {
  const { trip, setTripConfig, weather, refreshWeather, items, users } = useApp();
  const [edit, setEdit] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeoPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const taken = items.filter((i) => i.toTake);
  const days = daySpan(trip.dateFrom, trip.dateTo);
  const first = weather.days[0];
  const wetDays = weather.days.filter((d) => d.precip >= 50).length;
  const minNight = weather.days.length ? Math.min(...weather.days.map((d) => d.night)) : 0;
  const maxDay = weather.days.length ? Math.max(...weather.days.map((d) => d.day)) : 0;
  const climateOnly = weather.days.length > 0 && weather.days.every((d) => d.source === 'climate');
  const extra = Math.max(0, days - MAX_FORECAST_CARDS);
  const unassigned = taken.filter((i) => !i.assignedTo).length;

  useEffect(() => {
    if (query.trim().length < 2) { setResults([]); setSearchError(null); return; }
    const t = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      setSearching(true);
      setSearchError(null);
      try {
        setResults(await geocode(query, ctrl.signal));
      } catch {
        if (!ctrl.signal.aborted) setSearchError('Геокодинг недоступен — название можно оставить вручную.');
      } finally {
        if (!ctrl.signal.aborted) setSearching(false);
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [query]);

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
        <Mountain size={110} className="pointer-events-none absolute -bottom-6 -right-3 text-white/10" />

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
                    value={trip.destination}
                    onChange={(e) => setTripConfig({ destination: e.target.value })}
                    placeholder="Карелия, Хибины, Волга…"
                    aria-label="Город или регион назначения"
                    className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 pl-9 pr-3 text-[14px] font-semibold text-white placeholder:text-white/45 outline-none transition focus:border-trail-300"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-white/70">Найти точку прогноза</label>
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Сортавала, Кировск, Самарская Лука…"
                    aria-label="Поиск города для прогноза"
                    className="h-11 w-full rounded-xl border-2 border-white/20 bg-white/10 pl-9 pr-9 text-[14px] font-semibold text-white placeholder:text-white/45 outline-none transition focus:border-trail-300"
                  />
                  {searching && <Spinner size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70" />}
                </div>
                {searchError && <p className="mt-1 text-[10px] font-semibold text-trail-300">{searchError}</p>}
                {results.length > 0 && (
                  <div className="nice-scroll mt-1.5 max-h-40 space-y-1 overflow-y-auto">
                    {results.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => {
                          setTripConfig({ destination: placeLabel(r), lat: r.latitude, lon: r.longitude });
                          setQuery('');
                          setResults([]);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg bg-white/10 px-2.5 py-2 text-left text-[12px] font-semibold text-white transition hover:bg-white/20"
                      >
                        <MapPin size={13} className="shrink-0 text-trail-300" />
                        <span className="min-w-0 flex-1 truncate">{placeLabel(r)}</span>
                        <span className="shrink-0 text-[10px] text-white/60">{r.latitude.toFixed(1)}, {r.longitude.toFixed(1)}</span>
                      </button>
                    ))}
                  </div>
                )}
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
                  onClick={refreshWeather}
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

/* ═══════════════ src/components/sheets.tsx ═══════════════ */
write('src/components/sheets.tsx', `
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  AlertTriangle, Archive, Calendar, Check, CheckCheck, Download, Flag, FolderGit2,
  Github, KeyRound, Plus, Trash2, UserCheck, UserPlus, X
} from 'lucide-react';
import { useApp } from '../store';
import type { ColorKey, SheetState } from '../types';
import { CATEGORY_ICONS, COLOR_NAMES, palette } from '../theme';
import { Avatar, Btn, ColorPicker, Field, Icon, Input, Row, Sheet, Spinner, Switch, Textarea } from './ui';
import { cx, fmtAgo, fmtRange, things } from '../utils/format';
import { LocationChip } from './ItemRow';

function ItemSheet({ state }: { state: Extract<SheetState, { type: 'item' }> }) {
  const { items, categories, locations, addItem, updateItem, deleteItem, addCategory, closeSheet, openSheet } = useApp();
  const initial = state.id ? items.find((i) => i.id === state.id) ?? null : null;
  const [name, setName] = useState(initial?.name ?? state.presetName ?? '');
  const [category, setCategory] = useState(initial?.category ?? state.presetCategory ?? categories[0]?.id ?? '');
  const [location, setLocation] = useState(initial?.location ?? 'Дом');
  const [note, setNote] = useState(initial?.note ?? '');
  const [toTake, setToTake] = useState(initial?.toTake ?? true);
  const [newCat, setNewCat] = useState(false);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('tag');
  const [catColor, setCatColor] = useState<ColorKey>('cyan');

  const valid = name.trim().length > 0 && Boolean(category);
  const dupCat = categories.some((c) => c.name.toLowerCase() === catName.trim().toLowerCase());
  const cp = palette(catColor);

  const submit = () => {
    if (!valid) return;
    const payload = { name: name.trim(), category, location: location.trim() || 'Дом', note: note.trim(), toTake };
    if (initial) updateItem(initial.id, payload);
    else addItem(payload);
    closeSheet();
  };

  return (
    <div className="space-y-3.5">
      <Field label="Название">
        <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="например: Дождевики ×4" />
      </Field>

      <div>
        <label className="mb-1.5 block text-xs font-bold text-mute-2">Категория</label>
        {newCat ? (
          <div className="space-y-3 rounded-xl border-2 border-dashed border-pine-300 bg-pine-50/60 p-3">
            <p className="flex items-center gap-1.5 text-xs font-bold text-pine-500"><Icon name="tag" size={13} />Новая категория — сразу для этой вещи</p>
            <Input value={catName} maxLength={24} onChange={(e) => setCatName(e.target.value)} placeholder="Одежда, Дети, Рыбалка" />
            {dupCat && <p className="flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такая категория уже есть</p>}
            <div className="grid grid-cols-6 gap-1.5">
              {CATEGORY_ICONS.map((k) => {
                const on = catIcon === k;
                return (
                  <button
                    key={k}
                    onClick={() => setCatIcon(k)}
                    aria-label={'Иконка ' + k}
                    className="grid h-10 place-items-center rounded-lg border-2 transition active:scale-90"
                    style={on
                      ? { borderColor: cp.dot, background: cp.bg, color: cp.fg }
                      : { borderColor: 'rgb(var(--c-paper-200))', background: 'rgb(var(--c-surface))', color: 'rgb(var(--c-mute-2))' }}
                  >
                    <Icon name={k} size={18} />
                  </button>
                );
              })}
            </div>
            <ColorPicker value={catColor} onChange={setCatColor} />
            <div className="flex gap-2">
              <Btn size="sm" disabled={!catName.trim() || dupCat} onClick={() => {
                const id = addCategory({ name: catName.trim(), icon: catIcon, color: catColor });
                setCategory(id);
                setNewCat(false);
                setCatName('');
              }}>Создать и выбрать</Btn>
              <Btn size="sm" variant="ghost" onClick={() => setNewCat(false)}>Отмена</Btn>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {categories.map((c) => {
              const on = category === c.id;
              const p = palette(c.color);
              return (
                <button
                  key={c.id}
                  onClick={() => setCategory(c.id)}
                  className={cx('flex h-12 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition active:scale-95', !on && 'border-paper-200 bg-surface text-mute-3')}
                  style={on ? { borderColor: p.dot, background: p.bg, color: p.fg } : undefined}
                >
                  <Icon name={c.icon} size={17} style={{ color: p.dot }} />
                  <span className="min-w-0 flex-1 truncate text-left">{c.name}</span>
                  {on && <Check size={15} strokeWidth={3} />}
                </button>
              );
            })}
            <button onClick={() => setNewCat(true)} className="flex h-12 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-pine-300 text-sm font-bold text-pine-500 transition hover:bg-pine-50 active:scale-95">
              <Plus size={16} strokeWidth={2.5} />Своя
            </button>
          </div>
        )}
      </div>

      <Field label="Место хранения" hint="можно ввести новое">
        <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Дом, Гараж, Дача, Кладовка…" list="vd-locations" />
        <datalist id="vd-locations">
          {locations.map((l) => <option key={l} value={l} />)}
        </datalist>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {locations.map((l) => (
            <button
              key={l}
              onClick={() => setLocation(l)}
              className={cx('rounded-full border-2 px-2.5 py-1 text-[11px] font-bold transition active:scale-95',
                location === l ? 'border-pine-600 bg-pine-100 text-pine-800' : 'border-paper-200 bg-surface text-mute-2')}
            >
              {l}
            </button>
          ))}
        </div>
      </Field>

      <Field label="Заметка" hint="видна в списке по тапу на «заметка»">
        <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Колышки в боковом кармане, зимний газ…" />
      </Field>

      <div className="flex items-center justify-between rounded-xl bg-paper-100 px-3.5 py-1.5">
        <span className="text-sm font-semibold text-pine-900">Взять в поездку</span>
        <Switch checked={toTake} onChange={() => setToTake((v) => !v)} label="Взять в поездку" />
      </div>

      <Btn block size="lg" disabled={!valid} onClick={submit} icon={initial ? Check : Plus}>
        {initial ? 'Сохранить' : 'Добавить в базу'}
      </Btn>

      {initial && (
        <>
          <Btn block variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft" onClick={() => { deleteItem(initial.id); closeSheet(); }}>
            Удалить вещь
          </Btn>
          <button onClick={() => openSheet({ type: 'assign', id: initial.id })} className="h-10 w-full text-sm font-semibold text-pine-500 underline underline-offset-2">
            Назначить ответственного
          </button>
        </>
      )}
    </div>
  );
}

function AssignSheet({ state }: { state: Extract<SheetState, { type: 'assign' }> }) {
  const { items, users, me, assign, setPacked, categoryOf, closeSheet, openSheet } = useApp();
  const item = items.find((i) => i.id === state.id);
  if (!item) return <p className="py-6 text-center text-sm text-mute-2">Вещь уже удалена.</p>;

  const cat = categoryOf(item.category);
  const cp = palette(cat.color);
  const mine = Boolean(me && item.assignedTo === me.id);
  const mePalette = me ? palette(me.color) : null;

  return (
    <div className="space-y-3">
      <Row>
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg" style={{ background: cp.bg, color: cp.fg }}>
          <Icon name={cat.icon} size={17} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-pine-950">{item.name}</p>
          <div className="mt-0.5"><LocationChip location={item.location} /></div>
          {item.note && <p className="mt-1 line-clamp-2 text-[11px] italic leading-snug text-mute-2">{item.note}</p>}
        </div>
      </Row>

      {item.packed && (
        <div className="flex items-center gap-2 rounded-xl bg-ok-soft p-3 text-sm font-semibold text-ok-ink">
          <CheckCheck size={18} className="shrink-0 text-ok-mid" />
          <span className="flex-1">Уже в рюкзаке · {users.find((u) => u.id === item.packedBy)?.name ?? 'взято'}</span>
          <button onClick={() => { setPacked(item.id, false); closeSheet(); }} className="text-xs font-bold underline underline-offset-2">Вернуть</button>
        </div>
      )}

      {me && (
        <button
          onClick={() => { assign(item.id, me.id); closeSheet(); }}
          disabled={mine}
          className={cx('flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-[15px] font-bold text-white transition active:scale-[.98]', mine && 'opacity-60')}
          style={{ background: mePalette?.fg, boxShadow: mine ? undefined : '0 10px 24px -8px ' + mePalette?.dot }}
        >
          <UserCheck size={18} />
          {mine ? 'Вы уже берёте это' : 'Я возьму — ' + me.name}
        </button>
      )}

      <p className="pt-1 text-xs font-bold uppercase tracking-wider text-mute-1">Или назначить</p>
      <div className="space-y-2">
        {users.filter((u) => u.id !== me?.id).map((u) => {
          const p = palette(u.color);
          const on = item.assignedTo === u.id;
          return (
            <button
              key={u.id}
              onClick={() => { assign(item.id, u.id); closeSheet(); }}
              className={cx('flex h-12 w-full items-center gap-3 rounded-xl border-2 px-3 transition active:scale-[.98]', !on && 'border-paper-200 bg-surface')}
              style={on ? { borderColor: p.dot, background: p.bg } : undefined}
            >
              <Avatar user={u} size={28} />
              <span className="flex-1 text-left text-sm font-bold text-pine-950">{u.name}</span>
              {on && <Check size={17} strokeWidth={3} style={{ color: p.fg }} />}
            </button>
          );
        })}
        {item.assignedTo && (
          <button onClick={() => { assign(item.id, null); closeSheet(); }} className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-paper-300 text-sm font-semibold text-mute-2 transition hover:border-trail-500 hover:text-trail-700 active:scale-[.98]">
            <X size={15} />Сделать ничьей
          </button>
        )}
        {!me && <Btn block variant="outline" icon={UserPlus} onClick={() => openSheet({ type: 'profile' })}>Создать свой профиль</Btn>}
      </div>
    </div>
  );
}

function CategorySheet({ state }: { state: Extract<SheetState, { type: 'category' }> }) {
  const { categories, addCategory, updateCategory, closeSheet } = useApp();
  const initial = state.id ? categories.find((c) => c.id === state.id) ?? null : null;
  const [name, setName] = useState(initial?.name ?? '');
  const [icon, setIcon] = useState(initial?.icon ?? 'tag');
  const [color, setColor] = useState<ColorKey>(initial?.color ?? 'cyan');
  const dup = categories.some((c) => c.name.toLowerCase() === name.trim().toLowerCase() && c.id !== initial?.id);
  const valid = name.trim().length > 0 && !dup;
  const p = palette(color);

  return (
    <div className="space-y-3.5">
      <Field label="Название категории">
        <Input autoFocus value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Одежда, Дети, Рыбалка" />
        {dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такая категория уже есть</p>}
      </Field>
      <div>
        <label className="mb-1.5 block text-xs font-bold text-mute-2">Иконка</label>
        <div className="grid grid-cols-6 gap-1.5">
          {CATEGORY_ICONS.map((k) => {
            const on = icon === k;
            return (
              <button
                key={k}
                onClick={() => setIcon(k)}
                aria-label={'Иконка ' + k}
                className="grid h-10 place-items-center rounded-lg border-2 transition active:scale-90"
                style={on
                  ? { borderColor: p.dot, background: p.bg, color: p.fg }
                  : { borderColor: 'rgb(var(--c-paper-200))', background: 'rgb(var(--c-surface))', color: 'rgb(var(--c-mute-2))' }}
              >
                <Icon name={k} size={18} />
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <label className="mb-1.5 block text-xs font-bold text-mute-2">Цвет · {COLOR_NAMES[color]}</label>
        <ColorPicker value={color} onChange={setColor} />
      </div>
      <Row>
        <span className="text-xs font-semibold text-mute-2">Предпросмотр:</span>
        <span className="flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-bold" style={{ background: p.bg, color: p.fg }}>
          <Icon name={icon} size={14} />{name.trim() || 'Название'}
        </span>
      </Row>
      <Btn block size="lg" disabled={!valid} icon={initial ? Check : Plus} onClick={() => {
        if (initial) updateCategory(initial.id, { name: name.trim(), icon, color });
        else addCategory({ name: name.trim(), icon, color });
        closeSheet();
      }}>
        {initial ? 'Сохранить' : 'Добавить категорию'}
      </Btn>
    </div>
  );
}

function CategoryDeleteSheet({ state }: { state: Extract<SheetState, { type: 'category-delete' }> }) {
  const { categories, items, deleteCategory, closeSheet } = useApp();
  const cat = categories.find((c) => c.id === state.id);
  const others = categories.filter((c) => c.id !== state.id);
  const [moveTo, setMoveTo] = useState(others[0]?.id ?? '');
  if (!cat) return <p className="py-6 text-center text-sm text-mute-2">Категория уже удалена.</p>;

  const affected = items.filter((i) => i.category === cat.id);
  const cp = palette(cat.color);

  if (!others.length) {
    return (
      <div className="space-y-3">
        <Row className="bg-trail-100">
          <AlertTriangle size={22} className="shrink-0 text-trail-600" />
          <p className="text-sm leading-relaxed text-trail-700">Это последняя категория — удалить её нельзя. Сначала создайте другую.</p>
        </Row>
        <Btn block onClick={closeSheet}>Понятно</Btn>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <Row>
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: cp.bg, color: cp.fg }}>
          <Icon name={cat.icon} size={19} />
        </span>
        <div>
          <p className="text-sm font-bold text-pine-950">{cat.name}</p>
          <p className="text-xs font-semibold text-mute-2">{things(affected.length)} в базе</p>
        </div>
      </Row>
      {affected.length > 0 ? (
        <>
          <p className="text-xs leading-relaxed text-mute-2">Вещи не пропадут — выберите, куда их перенести:</p>
          <div className="grid grid-cols-2 gap-2">
            {others.map((o) => {
              const on = moveTo === o.id;
              const op = palette(o.color);
              return (
                <button
                  key={o.id}
                  onClick={() => setMoveTo(o.id)}
                  className={cx('flex h-11 items-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition active:scale-95', !on && 'border-paper-200 bg-surface text-mute-3')}
                  style={on ? { borderColor: op.dot, background: op.bg, color: op.fg } : undefined}
                >
                  <Icon name={o.icon} size={15} style={{ color: op.dot }} />
                  <span className="min-w-0 flex-1 truncate text-left">{o.name}</span>
                  {on && <Check size={14} strokeWidth={3} />}
                </button>
              );
            })}
          </div>
          <Btn block variant="danger" icon={Trash2} onClick={() => { deleteCategory(cat.id, moveTo); closeSheet(); }}>
            Удалить и перенести {things(affected.length)}
          </Btn>
        </>
      ) : (
        <>
          <p className="text-xs text-mute-2">В категории нет вещей — её можно удалить безопасно.</p>
          <Btn block variant="danger" icon={Trash2} onClick={() => { deleteCategory(cat.id, null); closeSheet(); }}>Удалить категорию</Btn>
        </>
      )}
      <Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
    </div>
  );
}

function BulkCategorySheet({ state }: { state: Extract<SheetState, { type: 'bulk-category' }> }) {
  const { categories, bulkCategory, closeSheet } = useApp();
  return (
    <div className="space-y-2">
      <p className="text-xs text-mute-2">Перенести {things(state.ids.length)} в категорию:</p>
      {categories.map((c) => {
        const p = palette(c.color);
        return (
          <button key={c.id} onClick={() => { bulkCategory(state.ids, c.id); closeSheet(); }} className="flex h-12 w-full items-center gap-3 rounded-xl border-2 border-paper-200 bg-surface px-3 transition hover:border-pine-300 active:scale-[.98]">
            <span className="grid h-8 w-8 place-items-center rounded-lg" style={{ background: p.bg, color: p.fg }}>
              <Icon name={c.icon} size={16} />
            </span>
            <span className="flex-1 text-left text-sm font-bold text-pine-950">{c.name}</span>
          </button>
        );
      })}
    </div>
  );
}

function ArchiveSheet() {
  const { trips, items, loadTrip, deleteTrip, categoryOf, closeSheet, openSheet } = useApp();
  const [openId, setOpenId] = useState<string | null>(trips[0]?.id ?? null);
  const takenCount = items.filter((i) => i.toTake).length;

  if (!trips.length) {
    return (
      <Row className="flex-col items-start gap-1">
        <p className="font-display text-sm font-bold text-pine-900">Архив пуст</p>
        <p className="text-xs leading-relaxed text-mute-2">Завершите поездку — её список и выводы появятся здесь и станут шаблоном для новых сборов.</p>
      </Row>
    );
  }

  return (
    <div className="space-y-2.5">
      {takenCount > 0 && (
        <p className="rounded-xl bg-paper-100 p-2.5 text-[11px] leading-relaxed text-mute-2">
          Загрузка добавит вещи к текущим сборам (сейчас отмечено {takenCount}) — ничего не потеряется.
        </p>
      )}
      {trips.map((t) => {
        const open = openId === t.id;
        const list = t.snapshot && t.snapshot.length
          ? t.snapshot
          : t.itemIds.map((id) => {
              const i = items.find((x) => x.id === id);
              return i
                ? { id: i.id, name: i.name, category: i.category, location: i.location }
                : { id, name: 'Вещь удалена из каталога', category: '', location: '' };
            });
        return (
          <div key={t.id} className={cx('overflow-hidden rounded-2xl border-2 bg-surface transition-colors', open ? 'border-pine-300' : 'border-paper-200')}>
            <button onClick={() => setOpenId(open ? null : t.id)} aria-expanded={open} className="flex w-full items-start gap-2.5 p-3 text-left">
              <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-xl', open ? 'bg-pine-600 text-white' : 'bg-pine-100 text-pine-500')}>
                <Archive size={17} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-bold text-pine-950">{t.title}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-mute-2">
                  <span className="flex items-center gap-1"><Calendar size={11} />{fmtRange(t.dateFrom, t.dateTo, true)}</span>
                  <span className="rounded-full bg-paper-100 px-1.5 py-0.5 text-pine-500">{things(t.itemIds.length)}</span>
                </span>
                {!open && t.comment && <span className="mt-1 line-clamp-2 block text-[11px] italic leading-snug text-mute-1">{t.comment}</span>}
              </span>
            </button>
            {open && (
              <div className="anim-rise space-y-2.5 px-3 pb-3">
                {t.destination && <p className="text-[11px] font-bold text-pine-500">{t.destination}</p>}
                {t.comment && <p className="whitespace-pre-line rounded-xl bg-paper-100 p-2.5 text-xs italic leading-relaxed text-mute-3">«{t.comment}»</p>}
                <div className="nice-scroll max-h-56 space-y-1 overflow-y-auto pr-1">
                  {list.map((s, i) => {
                    const c = categoryOf(s.category);
                    const cp = palette(c.color);
                    return (
                      <div key={s.id + '-' + i} className="flex items-center gap-2 rounded-lg bg-paper-100/70 px-2 py-1.5">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md" style={{ background: cp.bg, color: cp.fg }}>
                          <Icon name={c.icon} size={12} />
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-pine-900">{s.name}</span>
                        {s.location && <span className="shrink-0 text-[10px] font-semibold text-mute-1">{s.location}</span>}
                      </div>
                    );
                  })}
                </div>
                <Btn block icon={Download} onClick={() => { loadTrip(t); closeSheet(); }}>Загрузить этот список в новые сборы</Btn>
                <Btn block size="sm" variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft"
                  onClick={() => openSheet({
                    type: 'confirm',
                    title: 'Удалить поездку?',
                    text: '«' + t.title + '» исчезнет из архива вместе с комментарием. Каталог вещей не изменится.',
                    confirmLabel: 'Удалить из архива',
                    danger: true,
                    onConfirm: () => deleteTrip(t.id)
                  })}>
                  Удалить из архива
                </Btn>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function FinishSheet() {
  const { trip, items, finishTrip, closeSheet } = useApp();
  const taken = items.filter((i) => i.toTake);
  const packed = taken.filter((i) => i.packed).length;
  const [title, setTitle] = useState(trip.destination || '');
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const valid = title.trim().length > 0 && taken.length > 0;
  const append = (t: string) => setComment((c) => (c ? c.replace(/\\s*$/, '') + '\\n' + t : t));

  return (
    <div className="space-y-3.5">
      <Row>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pine-600 text-white"><Flag size={20} /></span>
        <div className="min-w-0 text-xs font-semibold text-mute-2">
          <p className="truncate text-sm font-bold text-pine-950">{fmtRange(trip.dateFrom, trip.dateTo, true)}</p>
          <p>собрано {packed} из {taken.length} · в архив попадут все {taken.length}</p>
        </div>
      </Row>

      <Field label="Название поездки">
        <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Выходные на Волге" />
      </Field>

      <div>
        <Field label="Выводы по итогам" hint="что пригодилось, что забыли">
          <Textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Гермомешки — обязательно. Забыли запасные носки…" />
        </Field>
        <div className="mt-1.5 flex gap-1.5">
          <button onClick={() => append('Пригодилось: ')} className="rounded-full bg-paper-100 px-2.5 py-1 text-[11px] font-bold text-pine-500 transition hover:bg-pine-100 active:scale-95">+ Что пригодилось</button>
          <button onClick={() => append('Забыли: ')} className="rounded-full bg-paper-100 px-2.5 py-1 text-[11px] font-bold text-trail-700 transition hover:bg-trail-100 active:scale-95">+ Что забыли</button>
        </div>
      </div>

      {packed < taken.length && (
        <p className="flex items-start gap-1.5 text-xs leading-relaxed text-mute-2">
          <AlertTriangle size={14} className="mt-0.5 shrink-0 text-trail-600" />
          Не всё отмечено как «Взяли» — это нормально: в архив сохраняется весь список поездки.
        </p>
      )}

      <Btn block size="lg" disabled={!valid || busy} onClick={async () => {
        setBusy(true);
        await finishTrip(title.trim(), comment.trim());
        setBusy(false);
        closeSheet();
      }}>
        {busy ? <Spinner size={17} /> : null}
        Сохранить в архив и очистить текущие сборы
      </Btn>
      <p className="text-center text-[11px] leading-relaxed text-mute-1">
        Каталог останется, статусы поездки сбросятся. В репозитории обновятся catalog.json и history.json, папка events/ очистится.
      </p>
    </div>
  );
}

function ProfileSheet() {
  const { users, me, setMe, addUser, items, closeSheet, gh } = useApp();
  const [creating, setCreating] = useState(!me);
  const [name, setName] = useState('');
  const [color, setColor] = useState<ColorKey>('amber');
  const dup = users.some((u) => u.name.toLowerCase() === name.trim().toLowerCase());
  const valid = name.trim().length > 0 && !dup;
  const p = palette(color);

  return (
    <div className="space-y-3">
      {!creating && (
        <>
          <p className="text-xs leading-relaxed text-mute-2">
            От выбора зависят фильтр «Мои», кнопка «Я возьму» и имя на галочке «Взяли».
            {gh ? ' Профиль синхронизируется с семьёй через GitHub.' : ' Профиль хранится на этом устройстве.'}
          </p>
          {users.map((u) => {
            const on = me?.id === u.id;
            const assigned = items.filter((i) => i.toTake && i.assignedTo === u.id).length;
            const packed = items.filter((i) => i.toTake && i.packedBy === u.id).length;
            return (
              <button
                key={u.id}
                onClick={() => { setMe(u.id); closeSheet(); }}
                className={cx('flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition active:scale-[.98]',
                  on ? 'border-pine-500 bg-pine-50' : 'border-paper-200 bg-surface hover:border-pine-200')}
              >
                <Avatar user={u} size={40} ring />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold text-pine-950">{u.name}</span>
                  <span className="block text-[11px] font-semibold text-mute-2">назначено {assigned} · собрано {packed}</span>
                </span>
                <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full border-2',
                  on ? 'border-pine-600 bg-pine-600 text-white' : 'border-paper-300 text-transparent')}>
                  <Check size={13} strokeWidth={3.5} />
                </span>
              </button>
            );
          })}
          <Btn block variant="outline" icon={UserPlus} onClick={() => setCreating(true)}>Создать свой профиль</Btn>
        </>
      )}

      {creating && (
        <div className="space-y-3.5">
          <Field label="Имя">
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="например: Брат" />
            {dup && <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-danger-ink"><AlertTriangle size={13} />Такой участник уже есть</p>}
          </Field>
          <div>
            <label className="mb-1.5 block text-xs font-bold text-mute-2">Цвет бейджа · {COLOR_NAMES[color]}</label>
            <ColorPicker value={color} onChange={setColor} />
          </div>
          <Row>
            <span className="text-xs font-semibold text-mute-2">Так будет выглядеть бейдж:</span>
            <span className="flex h-8 items-center gap-1.5 rounded-full pl-1 pr-3 text-xs font-bold" style={{ background: p.bg, color: p.fg }}>
              <Avatar user={{ id: 'preview', name: name.trim() || 'Имя', color }} size={22} />
              {name.trim() || 'Имя'}
            </span>
          </Row>
          <Btn block size="lg" icon={UserPlus} disabled={!valid} onClick={() => { addUser(name.trim(), color); closeSheet(); }}>
            Добавить участника
          </Btn>
          {users.length > 0 && <Btn block variant="ghost" onClick={() => setCreating(false)}>Выбрать существующего</Btn>}
        </div>
      )}
    </div>
  );
}

function SyncSheet() {
  const { gh, sync, pending, connect, disconnect, initRepository, syncNow, online, trips, items, categories } = useApp();
  const [owner, setOwner] = useState(gh?.owner ?? '');
  const [repo, setRepo] = useState(gh?.repo ?? '');
  const [token, setToken] = useState(gh?.token ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid = owner.trim().length > 0 && repo.trim().length > 0 && token.trim().length > 10;

  const doConnect = async () => {
    setBusy(true);
    setError(null);
    try {
      await connect({ owner: owner.trim(), repo: repo.trim(), token: token.trim() });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3.5">
      <Row className="items-start">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-pine-600 text-white"><Github size={20} /></span>
        <div className="min-w-0 text-xs leading-relaxed text-mute-2">
          <p className="text-sm font-bold text-pine-950">{gh ? gh.owner + '/' + gh.repo : 'Локальный режим'}</p>
          <p>{gh ? 'Обновление: ' + fmtAgo(sync.lastSync) + ' · в очереди ' + pending : 'Всё работает офлайн. Подключите закрытый репозиторий, чтобы собираться вместе.'}</p>
        </div>
      </Row>

      {sync.needsInit && (
        <div className="space-y-2 rounded-xl border-2 border-trail-500/40 bg-trail-100 p-3">
          <p className="text-xs font-bold leading-relaxed text-trail-700">
            В репозитории нет catalog.json. Создать структуру из текущих данных ({things(items.length)}, категорий: {categories.length}, поездок в архиве: {trips.length})?
          </p>
          <Btn block size="sm" icon={FolderGit2} onClick={() => void initRepository()}>Инициализировать репозиторий</Btn>
        </div>
      )}

      <Field label="Репозиторий" hint="формат owner/repo">
        <div className="grid grid-cols-2 gap-2">
          <Input value={owner} onChange={(e) => setOwner(e.target.value)} placeholder="user" aria-label="Владелец репозитория" />
          <Input value={repo} onChange={(e) => setRepo(e.target.value)} placeholder="trip-data" aria-label="Название репозитория" />
        </div>
      </Field>

      <Field label="Personal Access Token" hint="fine-grained, Contents: Read and write">
        <div className="relative">
          <KeyRound size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute-1" />
          <Input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="github_pat_…" className="pl-9" autoComplete="off" />
        </div>
      </Field>

      {(error || sync.error) && (
        <p className="flex items-start gap-1.5 rounded-xl bg-danger-soft p-2.5 text-xs font-semibold leading-relaxed text-danger-ink">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />{error ?? sync.error}
        </p>
      )}

      <Btn block size="lg" disabled={!valid || busy} onClick={() => void doConnect()}>
        {busy ? <Spinner size={17} /> : <Github size={17} />}
        {gh ? 'Переподключить' : 'Подключить GitHub'}
      </Btn>

      {gh && (
        <div className="grid grid-cols-2 gap-2">
          <Btn variant="soft" disabled={!online || sync.phase === 'syncing'} onClick={() => void syncNow()}>Обновить сейчас</Btn>
          <Btn variant="ghost" className="text-danger-ink hover:bg-danger-soft" onClick={disconnect}>Отключить</Btn>
        </div>
      )}

      <div className="space-y-1.5 rounded-xl bg-paper-100 p-3 text-[11px] leading-relaxed text-mute-2">
        <p className="font-bold text-pine-800">Синхронизация без конфликтов</p>
        <p>Каждое действие — отдельный файл events/&#123;timestamp&#125;_&#123;user&#125;_&#123;id&#125;.json. Общие файлы никто не перезаписывает.</p>
        <p>Чтение: catalog.json + users.json + history.json + все события по времени. Кнопка «Обновить» и автопроверка каждые 15 секунд на «Сборах».</p>
        <p>Завершение поездки сжимает каталог, пишет архив и очищает events/. Токен хранится только в IndexedDB этого устройства.</p>
      </div>
    </div>
  );
}

function ConfirmSheet({ state }: { state: Extract<SheetState, { type: 'confirm' }> }) {
  const { closeSheet } = useApp();
  return (
    <div className="space-y-3">
      <Row className={state.danger ? 'bg-danger-soft' : 'bg-trail-100'}>
        <AlertTriangle size={22} className={cx('shrink-0', state.danger ? 'text-danger-mid' : 'text-trail-600')} />
        <p className={cx('text-sm leading-relaxed', state.danger ? 'text-danger-ink' : 'text-trail-700')}>{state.text}</p>
      </Row>
      <Btn block variant={state.danger ? 'danger' : 'primary'} onClick={() => { state.onConfirm(); closeSheet(); }}>{state.confirmLabel}</Btn>
      <Btn block variant="ghost" onClick={closeSheet}>Отмена</Btn>
    </div>
  );
}

const TITLES: Record<SheetState['type'], string> = {
  item: 'Вещь',
  assign: 'Кто возьмёт?',
  category: 'Категория',
  'category-delete': 'Удалить категорию?',
  'bulk-category': 'Перенести в категорию',
  archive: 'История поездок',
  finish: 'Завершить поездку',
  sync: 'Синхронизация с GitHub',
  profile: 'Кто сейчас собирается?',
  confirm: 'Подтвердите действие'
};

export function SheetHost() {
  const { sheet, sheetKey, closeSheet } = useApp();
  const [cached, setCached] = useState<SheetState | null>(sheet);
  const [cachedKey, setCachedKey] = useState(sheetKey);

  useEffect(() => {
    if (sheet) { setCached(sheet); setCachedKey(sheetKey); }
  }, [sheet, sheetKey]);

  const s = sheet ?? cached;
  const title = useMemo(() => {
    if (!s) return '';
    if (s.type === 'item') return s.id ? 'Изменить вещь' : 'Новая вещь';
    if (s.type === 'category') return s.id ? 'Изменить категорию' : 'Новая категория';
    if (s.type === 'confirm') return s.title;
    return TITLES[s.type];
  }, [s]);

  let body: ReactNode = null;
  if (s) {
    const key = s.type + '-' + cachedKey;
    if (s.type === 'item') body = <ItemSheet key={key} state={s} />;
    else if (s.type === 'assign') body = <AssignSheet key={key} state={s} />;
    else if (s.type === 'category') body = <CategorySheet key={key} state={s} />;
    else if (s.type === 'category-delete') body = <CategoryDeleteSheet key={key} state={s} />;
    else if (s.type === 'bulk-category') body = <BulkCategorySheet key={key} state={s} />;
    else if (s.type === 'archive') body = <ArchiveSheet key={key} />;
    else if (s.type === 'finish') body = <FinishSheet key={key} />;
    else if (s.type === 'profile') body = <ProfileSheet key={key} />;
    else if (s.type === 'sync') body = <SyncSheet key={key} />;
    else if (s.type === 'confirm') body = <ConfirmSheet key={key} state={s} />;
  }

  return (
    <Sheet open={Boolean(sheet)} onClose={closeSheet} title={title}>
      {body}
    </Sheet>
  );
}
`);

/* ═══════════════ src/screens/CatalogScreen.tsx ═══════════════ */
write('src/screens/CatalogScreen.tsx', `
import { useMemo, useState } from 'react';
import {
  Bookmark, CheckCheck, ChevronDown, ChevronsDownUp, ChevronsUpDown, Layers,
  ListChecks, Plus, Search, Trash2, X
} from 'lucide-react';
import { useApp } from '../store';
import type { CatalogSort, Category } from '../types';
import { LOCATION_ICONS, palette } from '../theme';
import { Btn, Chip, EmptyState, Icon, IconBtn, Select, Sheet } from '../components/ui';
import { CatalogRow } from '../components/ItemRow';
import { cx, things } from '../utils/format';

export function CatalogScreen({ query, setQuery }: { query: string; setQuery: (v: string) => void }) {
  const { items, categories, locations, views, saveView, deleteView, setTake, openSheet, bulkTake, bulkDelete } = useApp();

  const [category, setCategory] = useState('all');
  const [location, setLocation] = useState('all');
  const [sort, setSort] = useState<CatalogSort>('category');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [noteOpen, setNoteOpen] = useState<string | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [saveOpen, setSaveOpen] = useState(false);
  const [viewName, setViewName] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      const okQ = !q || (i.name + ' ' + i.note + ' ' + i.location).toLowerCase().includes(q);
      const okC = category === 'all' || i.category === category;
      const okL = location === 'all' || i.location === location;
      return okQ && okC && okL;
    });
  }, [items, query, category, location]);

  const sorted = useMemo(() => {
    const catIndex = (id: string) => {
      const i = categories.findIndex((c) => c.id === id);
      return i < 0 ? 999 : i;
    };
    const list = [...filtered];
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
    else if (sort === 'take') list.sort((a, b) => Number(b.toTake) - Number(a.toTake) || a.name.localeCompare(b.name, 'ru'));
    else if (sort === 'location') list.sort((a, b) => a.location.localeCompare(b.location, 'ru') || a.name.localeCompare(b.name, 'ru'));
    else list.sort((a, b) => catIndex(a.category) - catIndex(b.category) || a.name.localeCompare(b.name, 'ru'));
    return list;
  }, [filtered, sort, categories]);

  const groups = useMemo(() => {
    if (sort !== 'category') {
      const all: Category & { list: typeof sorted } = { id: '__all', name: 'Результаты', icon: 'tag', color: 'cyan', list: sorted };
      return [all];
    }
    return categories
      .map((c) => ({ ...c, list: sorted.filter((i) => i.category === c.id) }))
      .filter((g) => g.list.length > 0);
  }, [sorted, sort, categories]);

  const allCollapsed = groups.length > 0 && groups.every((g) => collapsed[g.id]);
  const filtersActive = Boolean(query.trim()) || category !== 'all' || location !== 'all' || sort !== 'category';
  const takenCount = items.filter((i) => i.toTake).length;

  const toggleGroup = (id: string) => setCollapsed((m) => ({ ...m, [id]: !m[id] }));
  const toggleAll = () => setCollapsed(allCollapsed ? {} : Object.fromEntries(groups.map((g) => [g.id, true])));
  const toggleSelect = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const exitSelect = () => { setSelectMode(false); setSelected([]); };
  const resetFilters = () => { setQuery(''); setCategory('all'); setLocation('all'); setSort('category'); setCollapsed({}); };

  const applyView = (id: string) => {
    const v = views.find((x) => x.id === id);
    if (!v) return;
    setQuery(v.query);
    setCategory(v.category);
    setLocation(v.location);
    setSort(v.sort);
    setCollapsed({});
  };

  return (
    <>
      <div className="flex items-start justify-between gap-2 px-4 pb-2 pt-4">
        <div className="min-w-0">
          <h1 className="font-display text-lg font-bold text-pine-950">База вещей</h1>
          <p className="mt-0.5 text-xs font-semibold text-mute-2">
            {things(items.length)} · категорий: {categories.length} · в поездку: {takenCount}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <IconBtn icon={ListChecks} label={selectMode ? 'Выйти из выбора' : 'Выбрать несколько'} active={selectMode}
            onClick={() => (selectMode ? exitSelect() : setSelectMode(true))} />
          {groups.length > 1 && (
            <IconBtn icon={allCollapsed ? ChevronsUpDown : ChevronsDownUp} label={allCollapsed ? 'Развернуть все' : 'Свернуть все'} onClick={toggleAll} />
          )}
        </div>
      </div>

      <div className="sticky top-0 z-20 border-b border-paper-200 bg-paper-50/95 px-4 pb-2.5 pt-1 backdrop-blur">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-mute-1" />
            <input
              value={query}
              onChange={(e) => { setQuery(e.target.value); if (e.target.value.trim()) setCollapsed({}); }}
              placeholder="Поиск по базе и заметкам…"
              aria-label="Поиск по базе"
              className="h-11 w-full rounded-xl border-2 border-paper-200 bg-surface pl-9 pr-9 text-[15px] font-medium text-pine-950 placeholder:text-mute-1 outline-none transition focus:border-pine-500"
            />
            {query && (
              <button onClick={() => setQuery('')} aria-label="Очистить поиск" className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-mute-1 hover:text-pine-500">
                <X size={16} />
              </button>
            )}
          </div>
          <Select value={sort} onChange={(e) => setSort(e.target.value as CatalogSort)} aria-label="Сортировка" className="w-[128px] shrink-0">
            <option value="category">По категориям</option>
            <option value="name">По названию</option>
            <option value="take">Сначала в поездке</option>
            <option value="location">По месту</option>
          </Select>
        </div>

        <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
          <Chip active={category === 'all'} onClick={() => setCategory('all')} count={items.length} icon="tag">Все</Chip>
          {categories.map((c) => (
            <Chip key={c.id} active={category === c.id} icon={c.icon} count={items.filter((i) => i.category === c.id).length}
              onClick={() => { setCategory(c.id); setCollapsed((m) => ({ ...m, [c.id]: false })); }}>
              {c.name}
            </Chip>
          ))}
        </div>

        <div className="no-scrollbar -mx-4 mt-1.5 flex gap-1.5 overflow-x-auto px-4">
          <Chip active={location === 'all'} onClick={() => setLocation('all')} icon="pin">Везде</Chip>
          {locations.map((l) => (
            <Chip key={l} active={location === l} icon={LOCATION_ICONS[l] ?? 'pin'} count={items.filter((i) => i.location === l).length} onClick={() => setLocation(l)}>
              {l}
            </Chip>
          ))}
        </div>

        {(views.length > 0 || filtersActive) && (
          <div className="no-scrollbar -mx-4 mt-1.5 flex items-center gap-1.5 overflow-x-auto px-4">
            <Bookmark size={13} className="shrink-0 text-mute-1" />
            {views.map((v) => (
              <span key={v.id} className="flex h-8 shrink-0 items-center gap-1 rounded-full border-2 border-pine-200 bg-pine-50 pl-2.5 pr-1 text-[11px] font-bold text-pine-800">
                <button onClick={() => applyView(v.id)}>{v.name}</button>
                <button onClick={() => deleteView(v.id)} aria-label={'Удалить вид ' + v.name} className="grid h-6 w-6 place-items-center rounded-full text-pine-500 hover:bg-pine-100">
                  <X size={11} />
                </button>
              </span>
            ))}
            {filtersActive && (
              <button onClick={() => { setViewName(''); setSaveOpen(true); }} className="flex h-8 shrink-0 items-center gap-1 rounded-full border-2 border-dashed border-pine-300 px-2.5 text-[11px] font-bold text-pine-500">
                <Plus size={12} />Сохранить вид
              </button>
            )}
            {filtersActive && (
              <button onClick={resetFilters} className="h-8 shrink-0 rounded-full px-2 text-[11px] font-bold text-mute-2 underline underline-offset-2">Сбросить</button>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3 px-4 pt-3">
        {selectMode && (
          <div className="anim-rise flex items-center gap-2 rounded-xl border-2 border-pine-300 bg-pine-50 px-3 py-2">
            <CheckCheck size={15} className="shrink-0 text-pine-500" />
            <p className="min-w-0 flex-1 text-[12px] font-bold text-pine-800">Выбрано: {selected.length}</p>
            <button onClick={() => setSelected(sorted.map((i) => i.id))} className="text-[11px] font-bold text-pine-500 underline underline-offset-2">Все</button>
            <button onClick={exitSelect} className="text-[11px] font-bold text-mute-2 underline underline-offset-2">Готово</button>
          </div>
        )}

        {sorted.length === 0 && (
          <EmptyState
            icon={Search}
            title={query.trim() ? 'Не нашлось «' + query.trim() + '»' : 'Здесь пока пусто'}
            text="Измените фильтры или добавьте вещь — она сразу появится в базе и будет доступна для сборов."
            action={query.trim() ? 'Добавить «' + query.trim() + '»' : 'Добавить вещь'}
            onAction={() => openSheet({ type: 'item', presetName: query.trim(), presetCategory: category !== 'all' ? category : undefined })}
            action2={filtersActive ? 'Сбросить фильтры' : undefined}
            onAction2={filtersActive ? resetFilters : undefined}
          />
        )}

        {groups.map((g) => {
          const isCollapsed = Boolean(collapsed[g.id]);
          const p = palette(g.color);
          const inTrip = g.list.filter((i) => i.toTake).length;
          return (
            <section key={g.id} aria-label={g.name}>
              <h2>
                <button
                  onClick={() => toggleGroup(g.id)}
                  aria-expanded={!isCollapsed}
                  className={cx('flex w-full items-center gap-2 rounded-xl border-2 px-1.5 py-1.5 text-left transition active:scale-[.99]',
                    isCollapsed ? 'border-paper-200 bg-surface/70 hover:border-pine-300' : 'border-transparent hover:bg-paper-100/70')}
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg" style={{ background: p.bg, color: p.fg }}>
                    <Icon name={g.icon} size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-[13px] font-bold text-pine-900">{g.name}</span>
                      <span className="text-[11px] font-semibold text-mute-1">{inTrip}/{g.list.length} в поездке</span>
                    </span>
                    {isCollapsed && <span className="mt-0.5 block truncate text-[11px] font-medium text-mute-2">{g.list.map((i) => i.name).join(' · ')}</span>}
                  </span>
                  <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-lg border-2 transition-colors',
                    isCollapsed ? 'border-pine-200 bg-pine-100 text-pine-500' : 'border-paper-200 bg-surface text-mute-2')}>
                    <ChevronDown size={16} className={cx('transition-transform duration-300', !isCollapsed && 'rotate-180')} />
                  </span>
                </button>
              </h2>
              <div className={cx('grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(.22,1,.36,1)]', isCollapsed ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]')}>
                <div className={cx('overflow-hidden transition-[opacity,visibility] duration-300', isCollapsed ? 'invisible opacity-0' : 'visible opacity-100')}>
                  <div className="space-y-2 pb-0.5 pt-1.5">
                    {g.list.map((item, i) => (
                      <CatalogRow
                        key={item.id}
                        item={item}
                        category={categories.find((c) => c.id === item.category) ?? categories[0]}
                        index={i}
                        noteOpen={noteOpen === item.id}
                        onNote={() => setNoteOpen((v) => (v === item.id ? null : item.id))}
                        onEdit={() => openSheet({ type: 'item', id: item.id })}
                        onToggleTake={() => setTake(item.id, !item.toTake)}
                        selectMode={selectMode}
                        selected={selected.includes(item.id)}
                        onSelect={() => toggleSelect(item.id)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </section>
          );
        })}

        {sorted.length > 0 && (
          <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-semibold text-mute-1">
            <Plus size={12} />Новые вещи добавляются кнопкой «Вещь» справа внизу
          </p>
        )}
      </div>

      {selectMode && selected.length > 0 && (
        <div className="absolute left-3 right-3 z-40 flex flex-wrap items-center gap-1.5 rounded-2xl border border-paper-200 bg-surface p-2 shadow-2xl" style={{ bottom: 'calc(88px + env(safe-area-inset-bottom))' }}>
          <span className="px-1 text-[12px] font-bold text-pine-800">{things(selected.length)}</span>
          <Btn size="sm" onClick={() => { bulkTake(selected, true); exitSelect(); }}>В поездку</Btn>
          <Btn size="sm" variant="soft" onClick={() => { bulkTake(selected, false); exitSelect(); }}>Убрать</Btn>
          <Btn size="sm" variant="soft" icon={Layers} onClick={() => openSheet({ type: 'bulk-category', ids: selected })}>Категория</Btn>
          <Btn size="sm" variant="ghost" icon={Trash2} className="text-danger-ink hover:bg-danger-soft"
            onClick={() => openSheet({
              type: 'confirm',
              title: 'Удалить вещи?',
              text: 'Будет удалено ' + things(selected.length) + '. Действие можно отменить в уведомлении.',
              confirmLabel: 'Удалить',
              danger: true,
              onConfirm: () => { bulkDelete(selected); exitSelect(); }
            })}>
            Удалить
          </Btn>
        </div>
      )}

      {!selectMode && (
        <button
          onClick={() => openSheet({ type: 'item', presetCategory: category !== 'all' ? category : undefined })}
          className="absolute right-4 z-30 flex h-12 items-center gap-2 rounded-full bg-pine-700 pl-4 pr-5 text-[15px] font-bold text-white shadow-xl shadow-black/40 transition hover:bg-pine-600 active:scale-95"
          style={{ bottom: 'calc(92px + env(safe-area-inset-bottom))' }}
        >
          <Plus size={19} strokeWidth={2.5} />Вещь
        </button>
      )}

      <Sheet open={saveOpen} onClose={() => setSaveOpen(false)} title="Сохранить вид">
        <div className="space-y-3">
          <p className="text-xs leading-relaxed text-mute-2">
            Сохраним поиск «{query.trim() || '—'}», категорию «{categories.find((c) => c.id === category)?.name ?? 'Все'}»,
            место «{location === 'all' ? 'Везде' : location}» и сортировку.
          </p>
          <input
            autoFocus
            value={viewName}
            onChange={(e) => setViewName(e.target.value)}
            placeholder="Например: Гараж · не в поездке"
            className="h-12 w-full rounded-xl border-2 border-paper-200 bg-surface px-3.5 text-[15px] font-medium text-pine-950 outline-none focus:border-pine-500"
          />
          <Btn block disabled={!viewName.trim()} onClick={() => { saveView({ name: viewName.trim(), query, category, location, sort }); setSaveOpen(false); }}>
            Сохранить вид
          </Btn>
        </div>
      </Sheet>
    </>
  );
}
`);

/* ═══════════════ src/screens/PackScreen.tsx ═══════════════ */
write('src/screens/PackScreen.tsx', `
import { useMemo, useRef, useState } from 'react';
import {
  Archive, Backpack, CheckCheck, ChevronDown, Filter, Flag, MapPin, Plus, Sparkles, Tag, UserCheck, Users, X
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
            <span className="flex items-center gap-1 rounded-full bg-ok-soft px-2.5 py-1 text-xs font-bold text-ok-ink"><Sparkles size={13} />Готово!</span>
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
            <Sparkles size={15} className="text-ok-mid" />Рюкзаки собраны — завершите поездку, чтобы сохранить список в архив.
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

/* ═══════════════ src/screens/SettingsScreen.tsx ═══════════════ */
write('src/screens/SettingsScreen.tsx', `
import { useRef, useState } from 'react';
import {
  Archive, Download, Flag, Github, GripVertical, Moon, Package, Palette, Pencil,
  RotateCcw, Sun, Tag, Trash2, Upload, Users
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
    exportCsv, importCsv, resetDemo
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
      </section>

      <section className="space-y-2">
        <SectionTitle icon={Users}>Кто сейчас собирается</SectionTitle>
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
            <code className="mt-1.5 block break-all rounded-md bg-surface p-2 text-[10px] leading-relaxed text-pine-800">Категория,Название,Место хранения</code>
            <p className="mt-1.5 leading-relaxed">Неизвестные категории создаются при импорте автоматически. Разделители «,» и «;» понимаются оба.</p>
          </details>
        </div>
      </section>

      <section className="space-y-2">
        <SectionTitle icon={RotateCcw}>Данные устройства</SectionTitle>
        <Btn block variant="soft" icon={RotateCcw}
          onClick={() => openSheet({
            type: 'confirm',
            title: 'Сбросить демо-данные?',
            text: 'Вернутся исходные вещи, категории, семья и архив. Локальная очередь событий будет очищена, репозиторий не изменится.',
            confirmLabel: 'Сбросить',
            danger: true,
            onConfirm: resetDemo
          })}>
          Сбросить демо-данные
        </Btn>
        <p className="px-1 text-[11px] leading-relaxed text-mute-1">
          IndexedDB хранит каталог, историю, прогноз и очередь событий — приложение полностью работает без интернета.
        </p>
      </section>

      <section className="space-y-2">
        <SectionTitle icon={Palette}>Как это устроено</SectionTitle>
        <div className="rounded-2xl border border-paper-200 bg-surface p-3.5 text-xs leading-relaxed text-mute-3 shadow-card">
          <ul className="space-y-2">
            {[
              'Event sourcing: каждое действие — отдельный файл в events/, общие JSON никто не перезаписывает.',
              'Чтение применяет события по времени поверх базы — результат одинаков на всех устройствах.',
              'Хештеги категорий и мест хранения: «#Гараж» показывает, что забрать именно оттуда, «Взять все» закрывает локацию одним тапом.',
              'Собранное вычёркивается и плавно уходит вниз — наверху только оставшаяся работа.',
              'Заметка раскрывается прямо в строке, в том числе у собранных вещей.',
              'Прогноз Open-Meteo кэшируется: в лесу без связи видно последнюю загруженную погоду.',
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
        В дорогу · PWA 1.0 · офлайн-первый семейный чек-лист
      </p>
    </div>
  );
}
`);

/* ═══════════════ src/App.tsx ═══════════════ */
write('src/App.tsx', `
import { useCallback, useRef, useState } from 'react';
import { AppProvider, useApp } from './store';
import { BottomNav, StatusStrip, TopBar } from './components/Chrome';
import { CatalogScreen } from './screens/CatalogScreen';
import { PackScreen } from './screens/PackScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SheetHost } from './components/sheets';
import { Toasts } from './components/ui';

function Shell() {
  const { tab, setTab, toasts, dismissToast, undoToast, confettiHost, openSheet, ready } = useApp();
  const [query, setQuery] = useState('');
  const mainRef = useRef<HTMLElement>(null);

  const goSearchThing = useCallback((q: string) => {
    if (q === '__new__') {
      setTab('catalog');
      openSheet({ type: 'item' });
      return;
    }
    setTab('catalog');
    setQuery(q);
    requestAnimationFrame(() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' }));
  }, [setTab, openSheet]);

  return (
    <div className="frame-bg topo theme-fade relative flex h-full items-center justify-center">
      <div className="glow-a pointer-events-none fixed -left-24 top-[-10%] h-[420px] w-[420px] rounded-full blur-[110px]" aria-hidden="true" />
      <div className="glow-b pointer-events-none fixed -right-24 bottom-[-10%] h-[460px] w-[460px] rounded-full blur-[120px]" aria-hidden="true" />

      <div className="relative flex h-[100dvh] w-full max-w-[430px] flex-col overflow-hidden bg-paper-50 sm:h-[calc(100dvh-2rem)] sm:max-h-[920px] sm:rounded-[2.2rem] sm:border sm:border-pine-700/50 sm:shadow-[0_30px_90px_-20px_rgba(0,0,0,0.8)]">
        <TopBar />
        <StatusStrip />

        <main ref={mainRef} className="nice-scroll relative flex-1 overflow-y-auto overscroll-contain">
          {!ready ? (
            <div className="space-y-3 px-4 pt-6">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-paper-100" />)}
            </div>
          ) : (
            <div key={tab} className="anim-rise pb-28">
              {tab === 'catalog' && <CatalogScreen query={query} setQuery={setQuery} />}
              {tab === 'pack' && <PackScreen onSearchThing={goSearchThing} />}
              {tab === 'settings' && <SettingsScreen />}
            </div>
          )}
        </main>

        <Toasts toasts={toasts} onDismiss={dismissToast} onUndo={undoToast} />
        <BottomNav />
        <SheetHost />
        <div ref={confettiHost} className="pointer-events-none absolute inset-0 z-[70] overflow-hidden" aria-hidden="true" />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
`);

/* ═══════════════ финал ═══════════════ */
console.log('\n────────────────────────────────────────');
console.log('Готово: создано файлов — ' + count);
console.log('────────────────────────────────────────');
console.log('\nДальше:');
console.log('  npm install');
console.log('  npm run dev        →  http://localhost:5173/trip/');
console.log('\nСборка и архив:');
console.log('  npm run build');
console.log('  node pack.mjs      →  v-dorogu-pwa.zip');
console.log('\nGitHub-синхронизация: Настройки → Синхронизация с GitHub');
console.log('  owner / repo / fine-grained PAT (Contents: Read and write)\n');