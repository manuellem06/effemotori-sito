// Lettura/scrittura PNG RGBA 8 bit senza librerie esterne.
const fs = require('fs');
const zlib = require('zlib');

function leggi(file) {
  const buf = fs.readFileSync(file);
  let pos = 8, w, h, bit, tipo;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), t = buf.toString('ascii', pos + 4, pos + 8);
    const d = buf.slice(pos + 8, pos + 8 + len);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bit = d[8]; tipo = d[9]; }
    if (t === 'IDAT') idat.push(d);
    pos += 12 + len;
  }
  if (bit !== 8 || tipo !== 6) throw new Error(file + ': serve un PNG RGBA a 8 bit');
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const st = w * 4, px = Buffer.alloc(h * st);
  const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; };
  for (let y = 0; y < h; y++) {
    const f = raw[y * (st + 1)];
    for (let x = 0; x < st; x++) {
      const v = raw[y * (st + 1) + 1 + x];
      const a = x >= 4 ? px[y * st + x - 4] : 0, b = y ? px[(y - 1) * st + x] : 0, c = x >= 4 && y ? px[(y - 1) * st + x - 4] : 0;
      px[y * st + x] = (v + [0, a, b, (a + b) >> 1, paeth(a, b, c)][f]) & 255;
    }
  }
  return { w, h, px };
}

const tab = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; tab[n] = c >>> 0; }
const crc = d => { let c = 0xffffffff; for (const x of d) c = tab[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };

function scrivi(file, { w, h, px }) {
  const st = w * 4, raw = Buffer.alloc(h * (st + 1));
  for (let y = 0; y < h; y++) px.copy(raw, y * (st + 1) + 1, y * st, (y + 1) * st);
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

module.exports = { leggi, scrivi };
