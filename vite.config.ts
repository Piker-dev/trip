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
/* api.github.com сознательно НЕ перехватывается Service Worker: CORS-preflight + Workbox no-response. */
runtimeCaching: [
{
urlPattern: /^https:\/\/api\.open-meteo\.com\/.*/i,
handler: 'NetworkFirst',
options: {
cacheName: 'open-meteo-forecast',
networkTimeoutSeconds: 6,
expiration: { maxEntries: 60, maxAgeSeconds: 86400 },
cacheableResponse: { statuses: [0, 200] }
}
},
{
urlPattern: /^https:\/\/geocoding-api\.open-meteo\.com\/.*/i,
handler: 'NetworkFirst',
options: {
cacheName: 'open-meteo-geocoding',
networkTimeoutSeconds: 6,
expiration: { maxEntries: 80, maxAgeSeconds: 604800 },
cacheableResponse: { statuses: [0, 200] }
}
}
]
},
devOptions: { enabled: false }
})
],
server: { host: true, port: 5173 }
});
