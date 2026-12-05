// Copies the manifest into dist-extension/ and renders the toolbar icons (no image tooling required).
import { mkdirSync, copyFileSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'dist-extension');

function crc32(buf) {
  let crc = -1;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

const insideRounded = (x, y, r) => {
  const cx = Math.min(Math.max(x, r), 1 - r);
  const cy = Math.min(Math.max(y, r), 1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
};

function renderIcon(size) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  const ss = 3;
  for (let y = 0; y < size; y++) {
    raw[y * stride] = 0;
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, covered = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const px = (x + (sx + 0.5) / ss) / size;
          const py = (y + (sy + 0.5) / ss) / size;
          if (!insideRounded(px, py, 0.22)) continue;
          const t = (px + py) / 2;
          let cr = 99 + (139 - 99) * t;
          let cg = 102 + (92 - 102) * t;
          let cb = 241 + (246 - 241) * t;
          const dx = Math.abs(px - 0.5);
          const dy = Math.abs(py - 0.5);
          if (dx ** 0.55 + dy ** 0.55 < 0.3 ** 0.55) cr = cg = cb = 248;
          r += cr; g += cg; b += cb; covered++;
        }
      }
      const o = y * stride + 1 + x * 4;
      if (covered) {
        raw[o] = Math.round(r / covered);
        raw[o + 1] = Math.round(g / covered);
        raw[o + 2] = Math.round(b / covered);
        raw[o + 3] = Math.round((255 * covered) / (ss * ss));
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(join(out, 'icons'), { recursive: true });
for (const size of [16, 48, 128]) {
  writeFileSync(join(out, 'icons', `icon${size}.png`), renderIcon(size));
}
copyFileSync(join(root, 'extension', 'manifest.json'), join(out, 'manifest.json'));
console.log('Extension ready: dist-extension/ (load it via chrome://extensions → Load unpacked)');
