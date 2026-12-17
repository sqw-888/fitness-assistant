/**
 * 生成 PWA 图标(纯 Node 实现,无外部依赖):
 *   public/icons/icon-192.png · icon-512.png · apple-touch-icon.png · src/app/icon.png
 * 设计:暖杏→珊瑚渐变圆角方块 + 两道白色「节律波」+ 一颗圆点。
 *   node scripts/gen-icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

// ---------- PNG 编码 ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = CRC_TABLE[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const c = Buffer.alloc(4);
  c.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, c]);
}
function encodePng(size, pixelFn) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  const out = [0, 0, 0, 0];
  for (let y = 0; y < size; y++) {
    const row = y * stride;
    raw[row] = 0; // filter: none
    for (let x = 0; x < size; x++) {
      pixelFn((x + 0.5) / size, (y + 0.5) / size, out);
      const o = row + 1 + x * 4;
      raw[o] = out[0];
      raw[o + 1] = out[1];
      raw[o + 2] = out[2];
      raw[o + 3] = out[3];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- 图标绘制 ----------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (e0, e1, x) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a, b, t) => a + (b - a) * t;
const mix = (c1, c2, t) => [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];

const APRICOT = [246, 165, 122];
const CORAL = [201, 79, 51];
const WHITE = [255, 252, 248];

function paint(u, v, out) {
  // 圆角方块(超椭圆近似 squircle,圆角半径 0.23)
  const R = 0.23;
  const px = Math.abs(u - 0.5) - (0.5 - R);
  const py = Math.abs(v - 0.5) - (0.5 - R);
  let sd;
  if (px > 0 && py > 0) sd = Math.hypot(px, py) - R;
  else sd = Math.max(px, py) - R;
  const mask = smooth(0.004, -0.004, sd);
  if (mask <= 0) {
    out[0] = out[1] = out[2] = out[3] = 0;
    return;
  }

  // 对角线渐变:左上暖杏 → 右下珊瑚
  let col = mix(APRICOT, CORAL, clamp((u * 0.55 + v * 0.65) - 0.08, 0, 1));

  // 两道节律波
  for (let k = 0; k < 2; k++) {
    const phase = k === 0 ? 0.5 : 2.2;
    const y0 = 0.57 + 0.055 * k + 0.072 * Math.sin(u * Math.PI * 2 * 1.2 + phase);
    const thickness = k === 0 ? 0.024 : 0.016;
    const d = Math.abs(v - y0);
    const a = smooth(thickness, thickness - 0.008, d) * (k === 0 ? 0.95 : 0.55);
    if (a > 0) col = mix(col, WHITE, a);
  }

  // 一颗圆点(像周期里的「今天」)
  const dx = u - 0.3;
  const dy = v - 0.305;
  const dotA = smooth(0.042, 0.033, Math.hypot(dx, dy)) * 0.95;
  if (dotA > 0) col = mix(col, WHITE, dotA);

  out[0] = Math.round(col[0]);
  out[1] = Math.round(col[1]);
  out[2] = Math.round(col[2]);
  out[3] = Math.round(mask * 255);
}

function writeIcon(file, size) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encodePng(size, paint));
  console.log(`[icons] ${path.relative(root, file)} (${size}px)`);
}

writeIcon(path.join(root, 'public/icons/icon-192.png'), 192);
writeIcon(path.join(root, 'public/icons/icon-512.png'), 512);
writeIcon(path.join(root, 'public/icons/apple-touch-icon.png'), 180);
writeIcon(path.join(root, 'src/app/icon.png'), 64);
