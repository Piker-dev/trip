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
/* ── Палитра 1.0.5: тёмно-зелёный фон, кремовые и винтажно-золотые грани ── */
const BG = [28, 69, 50];
const CREAM = [246, 242, 232];
const GOLD = [224, 159, 62];
const DARK = [13, 43, 29];
/* ── Геометрия в пространстве 64x64 (идентична public/icon.svg) ── */
function inTri(px, py, ax, ay, bx, by, cx, cy) {
const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
return !(hasNeg && hasPos);
}
/* Поворот на k×90° по часовой стрелке вокруг центра (32,32). */
const rot = (p, k) => {
let x = p[0];
let y = p[1];
for (let i = 0; i < k; i++) {
const nx = 64 - y;
const ny = x;
x = nx;
y = ny;
}
return [x, y];
};
/* Основной луч (север): светлая и золотая грани, разделённые осью. */
const MAIN_CREAM = [[32, 6], [26, 32], [32, 32]];
const MAIN_GOLD = [[32, 6], [38, 32], [32, 32]];
/* Диагональный короткий луч (северо-восток). */
const DIAG_CREAM = [[44.5, 19.5], [28.8, 28.8], [32, 32]];
const DIAG_GOLD = [[44.5, 19.5], [35.2, 35.2], [32, 32]];
const TRIS = [];
for (let k = 0; k < 4; k++) {
TRIS.push({ pts: DIAG_CREAM.map((p) => rot(p, k)), c: CREAM });
TRIS.push({ pts: DIAG_GOLD.map((p) => rot(p, k)), c: GOLD });
}
for (let k = 0; k < 4; k++) {
TRIS.push({ pts: MAIN_CREAM.map((p) => rot(p, k)), c: CREAM });
TRIS.push({ pts: MAIN_GOLD.map((p) => rot(p, k)), c: GOLD });
}
function sample64(x, y) {
let c = BG;
for (const t of TRIS) {
const p = t.pts;
if (inTri(x, y, p[0][0], p[0][1], p[1][0], p[1][1], p[2][0], p[2][1])) c = t.c;
}
/* Центральный медальон: золотое кольцо, кремовое поле, тёмная точка. */
const dx = x - 32;
const dy = y - 32;
const d2 = dx * dx + dy * dy;
if (d2 <= 64) c = GOLD;
if (d2 <= 36) c = CREAM;
if (d2 <= 7.84) c = DARK;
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
