// PWA ikonlarını kodla üretir (npm run icons). Çıktılar public/icons altına yazılır ve repoya eklenir.
// Görsel: koyu zemin üzerinde deri kaplı kara defter, sodyum turuncusu sırt ve ayraç.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';

const OUT = new URL('../public/icons/', import.meta.url);
const SS = 4; // kenar yumuşatma için süper örnekleme

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BG = hex('#0B0F1A');
const COVER = hex('#151B2B');
const COVER_EDGE = hex('#232C44');
const ACCENT = hex('#F2994A');
const DIM = hex('#8A93A6');
const DANGER = hex('#E5484D');

function roundRectHit(x, y, rx, ry, rw, rh, r) {
  if (x < rx || y < ry || x > rx + rw || y > ry + rh) return false;
  const cx = Math.min(Math.max(x, rx + r), rx + rw - r);
  const cy = Math.min(Math.max(y, ry + r), ry + rh - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

/** u, v ∈ [0,1] normalize koordinatlar; scale ikonun güvenli alana sığması için içeriği küçültür. */
function shade(u, v, scale) {
  const x = (u - 0.5) / scale + 0.5;
  const y = (v - 0.5) / scale + 0.5;
  // Ayraç (defterin altından sarkar)
  if (x > 0.6 && x < 0.67 && y > 0.7 && y < 0.88 && !(y > 0.84 && Math.abs(x - 0.635) < (y - 0.84) * 0.9)) return ACCENT;
  // Kapak
  if (roundRectHit(x, y, 0.26, 0.16, 0.5, 0.64, 0.04)) {
    if (x < 0.33) return ACCENT; // sırt
    if (!roundRectHit(x, y, 0.27, 0.17, 0.48, 0.62, 0.035)) return COVER_EDGE;
    // Etiket üzerindeki "yazı" çizgileri
    for (const [ly, lw] of [[0.36, 0.3], [0.43, 0.22], [0.5, 0.27]]) {
      if (y > ly && y < ly + 0.022 && x > 0.4 && x < 0.4 + lw) return DIM;
    }
    // Son satırdaki kırmızı tarih işareti
    if (y > 0.6 && y < 0.625 && x > 0.4 && x < 0.52) return DANGER;
    return COVER;
  }
  return BG;
}

function render(size, scale) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0; // filtre: yok
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const c = shade((px + (sx + 0.5) / SS) / size, (py + (sy + 0.5) / SS) / size, scale);
          r += c[0]; g += c[1]; b += c[2];
        }
      }
      const n = SS * SS;
      const o = py * (size * 3 + 1) + 1 + px * 3;
      raw[o] = Math.round(r / n);
      raw[o + 1] = Math.round(g / n);
      raw[o + 2] = Math.round(b / n);
    }
  }
  return encodePng(size, size, raw);
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td) >>> 0);
  return Buffer.concat([len, td, crc]);
}

function encodePng(w, h, raw) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit derinliği
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT, { recursive: true });
const targets = [
  ['icon-192.png', 192, 1],
  ['icon-512.png', 512, 1],
  ['icon-maskable-512.png', 512, 0.78], // maskable güvenli alanı (%80 daire)
  ['apple-touch-icon.png', 180, 0.92],
];
for (const [name, size, scale] of targets) {
  writeFileSync(new URL(name, OUT), render(size, scale));
  console.log(`public/icons/${name}`);
}
