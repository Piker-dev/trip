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
