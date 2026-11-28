// Crea la versione per sfondi scuri del logo: le parti nere diventano bianche,
// l'arancione resta com'è. Legge PNG RGBA 8 bit (come il logo ufficiale).
// Uso: node tools/logo-bianco.js sito/img/logo-effemotori.png sito/img/logo-effemotori-bianco.png
const fs = require('fs');
const zlib = require('zlib');

const [src, dst, opz] = process.argv.slice(2); // opz = --solo-ritaglio: non cambia i colori
const buf = fs.readFileSync(src);
let pos = 8, w, h, bitDepth, colorType;
const idat = [];
while (pos < buf.length) {
  const len = buf.readUInt32BE(pos), type = buf.toString('ascii', pos + 4, pos + 8);
  const data = buf.slice(pos + 8, pos + 8 + len);
  if (type === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; }
  if (type === 'IDAT') idat.push(data);
  pos += 12 + len;
}
if (bitDepth !== 8 || colorType !== 6) throw new Error('Serve un PNG RGBA a 8 bit');

const raw = zlib.inflateSync(Buffer.concat(idat));
const bpp = 4, stride = w * bpp;
const px = Buffer.alloc(h * stride);
const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
for (let y = 0; y < h; y++) {
  const f = raw[y * (stride + 1)];
  for (let x = 0; x < stride; x++) {
    const v = raw[y * (stride + 1) + 1 + x];
    const a = x >= bpp ? px[y * stride + x - bpp] : 0;
    const b = y > 0 ? px[(y - 1) * stride + x] : 0;
    const c = x >= bpp && y > 0 ? px[(y - 1) * stride + x - bpp] : 0;
    px[y * stride + x] = (v + [0, a, b, Math.floor((a + b) / 2), paeth(a, b, c)][f]) & 255;
  }
}

// nero/grigio scuro -> bianco (mantiene le sfumature dei bordi)
if (opz !== '--solo-ritaglio') for (let i = 0; i < px.length; i += 4) {
  const r = px[i], g = px[i + 1], b = px[i + 2];
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  if (sat < 60) { const l = 255 - Math.max(r, g, b); px[i] = px[i + 1] = px[i + 2] = Math.min(255, 255 - Math.round(l * 0.03)); }
}

// ritaglia i bordi trasparenti
let x0 = w, y0 = h, x1 = 0, y1 = 0;
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[y * stride + x * 4 + 3] > 10) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const W = x1 - x0 + 1, H = y1 - y0 + 1, S = W * 4;
const out = Buffer.alloc(H * (S + 1));
for (let y = 0; y < H; y++) { out[y * (S + 1)] = 0; px.copy(out, y * (S + 1) + 1, (y + y0) * stride + x0 * 4, (y + y0) * stride + (x1 + 1) * 4); }
const crc = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return d => { let c = 0xffffffff; for (const x of d) c = t[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }; })();
const chunk = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
fs.writeFileSync(dst, Buffer.concat([buf.slice(0, 8), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(out, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
console.log(`Creato: ${dst} (${W}x${H})`);
