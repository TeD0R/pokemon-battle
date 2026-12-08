// Writes the Spine crit effect: src/view/spine/crit-burst.{json,atlas,png}.
// The skeleton is authored here, not in the Spine Editor (see docs/PLAN.md, "Spine crit effect").
// The JSON follows the 4.3 parser (SkeletonJson.js in @esotericsoftware/spine-core 4.3.13).
// Usage: node scripts/gen-crit-burst.mjs
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'view', 'spine');
const NAME = 'crit-burst';

// ---- Images: white shapes with soft edges; the runtime tints them with the theme's crit colour.

const PAGE_W = 256;
const PAGE_H = 128;
const RING = { x: 0, y: 0, w: 128, h: 128 };
const RAY = { x: 128, y: 0, w: 128, h: 32 };

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** Ring of radius 52 and half-width 6, with a 2 px soft edge. */
function ringAlpha(px, py) {
  const r = Math.hypot(px + 0.5 - RING.w / 2, py + 0.5 - RING.h / 2);
  return clamp01((6 - Math.abs(r - 52)) / 2 + 0.5);
}

/** A spike along +x: thickest at 30 % of its length, pointed at both ends. */
function rayAlpha(px, py) {
  const u = (px + 0.5) / RAY.w;
  const half = 11 * (u < 0.3 ? u / 0.3 : (1 - u) / 0.7);
  return clamp01(half - Math.abs(py + 0.5 - RAY.h / 2) + 0.5);
}

function pagePixels() {
  const px = new Uint8Array(PAGE_W * PAGE_H * 4);
  const paint = (rect, alpha) => {
    for (let y = 0; y < rect.h; y++)
      for (let x = 0; x < rect.w; x++) {
        const i = ((rect.y + y) * PAGE_W + rect.x + x) * 4;
        px[i] = px[i + 1] = px[i + 2] = 255;
        px[i + 3] = Math.round(alpha(x, y) * 255);
      }
  };
  paint(RING, ringAlpha);
  paint(RAY, rayAlpha);
  return px;
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** 8-bit RGBA PNG, filter 0 on every row. */
function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- Atlas (libGDX text format, as the 4.x TextureAtlas parser reads it).

const atlas = [
  `${NAME}.png`,
  `size:${PAGE_W},${PAGE_H}`,
  'filter:Linear,Linear',
  'ring',
  `bounds:${RING.x},${RING.y},${RING.w},${RING.h}`,
  'ray',
  `bounds:${RAY.x},${RAY.y},${RAY.w},${RAY.h}`,
  '',
].join('\n');

// ---- Skeleton. World units: 1 = one world pixel in the landscape layout.

/** Bezier for one value of a key: ease-out from (t1, v1) to (t2, v2); `curve` holds 4 numbers per value. */
const easeOut = (t1, t2, v1, v2) => [t1 + 0.2 * (t2 - t1), v1 + 0.6 * (v2 - v1), t1 + 0.45 * (t2 - t1), v2];
const r3 = (n) => Math.round(n * 1000) / 1000;

function scaleKeys(t1, t2, from, to, holdFrom = 0) {
  const keys = [];
  if (holdFrom < t1) keys.push({ time: holdFrom, x: from, y: from });
  const c = easeOut(t1, t2, from, to).map(r3);
  keys.push({ time: t1, x: from, y: from, curve: [...c, ...c] }, { time: t2, x: to, y: to });
  return keys;
}

const RAYS = 8;
const rayNames = Array.from({ length: RAYS }, (_, i) => `ray${i}`);

const skeleton = {
  skeleton: { spine: '4.3.13', x: -125, y: -125, width: 250, height: 250, images: './' },
  bones: [
    { name: 'root' },
    { name: 'ring', parent: 'root' },
    { name: 'echo', parent: 'root' },
    { name: 'rays', parent: 'root' },
    ...rayNames.map((name, i) => ({ name, parent: 'rays', rotation: i * (360 / RAYS) + 360 / RAYS / 2 })),
  ],
  slots: [
    { name: 'echo', bone: 'echo', attachment: 'ring', color: 'ffffff00' },
    { name: 'ring', bone: 'ring', attachment: 'ring' },
    ...rayNames.map((name) => ({ name, bone: name, attachment: 'ray' })),
  ],
  skins: [
    {
      name: 'default',
      attachments: {
        echo: { ring: { width: RING.w, height: RING.h } },
        ring: { ring: { width: RING.w, height: RING.h } },
        // The ray image points along +x; centred 100 px out, it spans 36–164 px from the centre
        // before the `rays` bone scales it (0.35 → 0.75: at most 123 px in landscape).
        ...Object.fromEntries(rayNames.map((name) => [name, { ray: { x: 100, width: RAY.w, height: RAY.h } }])),
      },
    },
  ],
  animations: {
    burst: {
      bones: {
        ring: { scale: scaleKeys(0, 0.4, 0.45, 1.35) },
        echo: { scale: scaleKeys(0.1, 0.5, 0.3, 1.1, 0) },
        rays: {
          scale: scaleKeys(0, 0.35, 0.35, 0.75),
          rotate: [
            { time: 0, value: 0 },
            { time: 0.45, value: 12 },
          ],
        },
      },
      slots: {
        ring: {
          rgba: [
            { time: 0, color: 'ffffffff' },
            { time: 0.15, color: 'ffffffff' },
            { time: 0.4, color: 'ffffff00' },
          ],
        },
        echo: {
          rgba: [
            { time: 0, color: 'ffffff00' },
            { time: 0.1, color: 'ffffffcc' },
            { time: 0.25, color: 'ffffffcc' },
            { time: 0.5, color: 'ffffff00' },
          ],
        },
        ...Object.fromEntries(
          rayNames.map((name) => [
            name,
            {
              rgba: [
                { time: 0, color: 'ffffffff' },
                { time: 0.15, color: 'ffffffff' },
                { time: 0.38, color: 'ffffff00' },
              ],
            },
          ]),
        ),
      },
    },
  },
};

writeFileSync(join(OUT, `${NAME}.png`), encodePng(PAGE_W, PAGE_H, pagePixels()));
writeFileSync(join(OUT, `${NAME}.atlas`), atlas);
writeFileSync(join(OUT, `${NAME}.json`), `${JSON.stringify(skeleton, null, 2)}\n`);
console.log(`wrote ${NAME}.png, ${NAME}.atlas, ${NAME}.json to ${OUT}`);
