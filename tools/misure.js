// Larghezza e altezza di una foto (webp, jpg, png, gif) leggendo solo l'inizio del file, senza librerie.
const fs = require('fs');
function esif(b, p, fine) { // rotazione scritta dal telefono nelle jpg
  if (b.toString('latin1', p, p + 4) !== 'Exif') return 1;
  const t = p + 6, le = b.toString('latin1', t, t + 2) === 'II';
  const u16 = o => le ? b.readUInt16LE(o) : b.readUInt16BE(o), u32 = o => le ? b.readUInt32LE(o) : b.readUInt32BE(o);
  const d = t + u32(t + 4);
  for (let i = 0, n = u16(d); i < n && d + 14 + i * 12 <= fine; i++) if (u16(d + 2 + i * 12) === 0x112) return u16(d + 10 + i * 12);
  return 1;
}
module.exports = file => {
  try {
    const b = fs.readFileSync(file), s = (i, f) => b.toString('latin1', i, f);
    if (s(1, 4) === 'PNG') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (s(0, 3) === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
    if (s(0, 4) === 'RIFF' && s(8, 12) === 'WEBP') {
      const t = s(12, 16);
      if (t === 'VP8X') return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
      if (t === 'VP8L') { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >>> 14) & 0x3fff) + 1 }; }
      return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let gira = 1;
      for (let p = 2; p < b.length - 9;) {
        if (b[p] !== 0xff) { p++; continue; }
        const m = b[p + 1];
        if (m === 0xff) { p++; continue; }
        if (m === 1 || (m >= 0xd0 && m <= 0xd9)) { p += 2; continue; }
        const l = b.readUInt16BE(p + 2);
        if (m === 0xe1) { try { gira = esif(b, p + 4, p + 2 + l); } catch { } }
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) {
          const h = b.readUInt16BE(p + 5), w = b.readUInt16BE(p + 7);
          return gira >= 5 ? { w: h, h: w } : { w, h };
        }
        p += 2 + l;
      }
    }
  } catch { }
  return null;
};
