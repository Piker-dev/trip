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
