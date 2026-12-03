import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'public');
mkdirSync(outDir, { recursive: true });
/* ── PNG-энкодер: IHDR / IDAT (deflate) / IEND + CRC32, без canvas и sharp ── */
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
/* ── Палитра 1.0.3: сплошной тёмно-зелёный фон, кремовые линии, янтарное пламя ── */
const BG = [28, 69, 50];
const CREAM = [246, 242, 232];
const DARK = [13, 43, 29];
const AMBER = [245, 158, 11];
/* ── Геометрия в пространстве 64x64 (идентична public/icon.svg) ── */
function segDistSq(px, py, ax, ay, bx, by) {
const dx = bx - ax;
const dy = by - ay;
const len2 = dx * dx + dy * dy;
let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
t = t < 0 ? 0 : t > 1 ? 1 : t;
const qx = px - (ax + dx * t);
const qy = py - (ay + dy * t);
return qx * qx + qy * qy;
}
function inTri(px, py, ax, ay, bx, by, cx, cy) {
const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
return !(d1 < 0 || d2 < 0 || d3 < 0) || !(d1 > 0 || d2 > 0 || d3 > 0);
}
const seg = (x, y, ax, ay, bx, by, w) => segDistSq(x, y, ax, ay, bx, by) <= w * w;
function sample64(x, y) {
let c = BG;
/* тёмный треугольный вход палатки */
if (inTri(x, y, 24, 31, 17.5, 51, 30.5, 51)) c = DARK;
/* палатка: штрих 5/64 = 7.8% холста */
if (seg(x, y, 24, 18, 8.5, 51, 2.5)) c = CREAM;
if (seg(x, y, 24, 18, 39.5, 51, 2.5)) c = CREAM;
if (seg(x, y, 8.5, 51, 39.5, 51, 2.5)) c = CREAM;
/* перекрещенные стойки */
if (seg(x, y, 19.5, 7, 28.5, 17, 2.4)) c = CREAM;
if (seg(x, y, 28.5, 7, 19.5, 17, 2.4)) c = CREAM;
/* тренога */
if (seg(x, y, 50, 12, 41, 51, 2.4)) c = CREAM;
if (seg(x, y, 50, 12, 59, 51, 2.4)) c = CREAM;
/* подвес котелка */
if (seg(x, y, 50, 12, 50, 18.5, 2.4)) c = CREAM;
/* два язычка пламени */
if (inTri(x, y, 44.9, 47, 47.8, 35.5, 49.6, 47)) c = AMBER;
if (inTri(x, y, 50.4, 47, 52.2, 35.5, 55.1, 47)) c = AMBER;
/* круглый котелок поверх треноги */
const dx = x - 50;
const dy = y - 24;
if (dx * dx + dy * dy <= 42.25) c = CREAM;
return c;
}
/* ── Рендер: суперсэмплинг 4x, сплошной фон (alpha = 255) ── */
function render(size, opts) {
const maskable = Boolean(opts && opts.maskable);
const zoom = maskable ? 0.82 : 1;
const buf = Buffer.alloc(size * size * 4);
const ss = 4;
const n = ss * ss;
for (let y = 0; y < size; y++) {
for (let x = 0; x < size; x++) {
let r = 0;
let g = 0;
let b = 0;
for (let sy = 0; sy < ss; sy++) {
for (let sx = 0; sx < ss; sx++) {
const px = x + (sx + 0.5) / ss;
const py = y + (sy + 0.5) / ss;
const gx = ((px / size - 0.5) / zoom + 0.5) * 64;
const gy = ((py / size - 0.5) / zoom + 0.5) * 64;
const c = sample64(gx, gy);
r += c[0];
g += c[1];
b += c[2];
}
}
const i = (y * size + x) * 4;
buf[i] = Math.round(r / n);
buf[i + 1] = Math.round(g / n);
buf[i + 2] = Math.round(b / n);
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
console.log('  icon: public/' + t[0] + ' (' + t[1] + 'x' + t[1] + ', фон #1c4532, alpha 255)');
}
