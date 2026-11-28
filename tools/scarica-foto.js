// Scarica nel sito le foto degli articoli importati dal vecchio blogspot
// e aggiorna i contenuti perché usino le copie locali.
// Si può rilanciare: salta le foto già scaricate.
// Uso: node tools/scarica-foto.js
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const C = path.join(ROOT, 'contenuti');
const IMG = path.join(ROOT, 'sito', 'img', 'archivio');
const PARALLELI = 8;

const grande = u => u.replace(/\/(s|w)\d+(-h\d+)?(-c)?\//, '/s1200/').replace(/=s\d+(-c)?$/, '=s1200');
const miniatura = u => u.replace(/\/(s|w)\d+(-h\d+)?(-c)?\//, '/w640-h400-c/').replace(/=[sw]\d+.*$/, '=w640-h400-c');
const remota = u => /^https?:\/\//.test(u);

async function scarica(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 0) return true;
  for (let tentativo = 0; tentativo < 3; tentativo++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, buf);
      return true;
    } catch (e) {
      if (tentativo === 2) { console.warn('  non scaricata:', url.slice(0, 90), e.message); return false; }
    }
  }
}

async function main() {
  const indice = JSON.parse(fs.readFileSync(path.join(C, 'indice.json'), 'utf8'));
  const anni = {};
  const lavori = [];
  for (const a of indice) {
    const y = a.d.slice(0, 4);
    if (!anni[y]) anni[y] = JSON.parse(fs.readFileSync(path.join(C, 'articoli', `${y}.json`), 'utf8'));
    const html = anni[y][a.id] || '';
    let k = 0;
    for (const m of html.matchAll(/<img src="([^"]+)"/g)) {
      if (!remota(m[1])) continue;
      k++;
      const rel = `/img/archivio/${y}/${a.id}-${k}.jpg`;
      lavori.push({ tipo: 'foto', a, y, src: m[1], url: grande(m[1]), rel });
    }
    if (a.img && remota(a.img)) {
      lavori.push({ tipo: 'thumb', a, url: miniatura(a.img), rel: `/img/archivio/${y}/${a.id}-mini.jpg` });
    }
  }
  console.log(`Foto da scaricare: ${lavori.length}`);

  let fatti = 0, ok = 0;
  const coda = [...lavori];
  await Promise.all(Array.from({ length: PARALLELI }, async () => {
    while (coda.length) {
      const l = coda.shift();
      l.ok = await scarica(l.url, path.join(ROOT, 'sito', l.rel));
      if (l.ok) ok++;
      if (++fatti % 250 === 0) console.log(`  ${fatti}/${lavori.length}`);
    }
  }));

  // aggiorna i contenuti solo per le foto scaricate correttamente
  for (const l of lavori) {
    if (!l.ok) continue;
    if (l.tipo === 'foto') anni[l.y][l.a.id] = anni[l.y][l.a.id].split(`src="${l.src}"`).join(`src="${l.rel}"`);
    else l.a.img = l.rel;
  }
  for (const [y, art] of Object.entries(anni)) fs.writeFileSync(path.join(C, 'articoli', `${y}.json`), JSON.stringify(art));
  fs.writeFileSync(path.join(C, 'indice.json'), JSON.stringify(indice));
  console.log(`Fatto: ${ok}/${lavori.length} foto salvate in sito/img/archivio`);
}
main();
