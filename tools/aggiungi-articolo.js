// Aggiunge un nuovo articolo al sito.
// Uso: node tools/aggiungi-articolo.js nuovi/nome-cartella
//
// La cartella contiene:
//   articolo.txt  ->  prima riga: titolo
//                     righe opzionali "Sport: rally" e "Data: 2026-11-27"
//                     poi una riga vuota e il testo (paragrafi separati da una riga vuota)
//   foto (.jpg/.png/.webp) -> la prima in ordine alfabetico diventa la copertina
const fs = require('fs');
const path = require('path');
const { SEZIONI, classifica } = require('./sport');

const ROOT = path.join(__dirname, '..');
const C = path.join(ROOT, 'contenuti');
const dir = path.resolve(process.argv[2] || '');
if (!fs.existsSync(path.join(dir, 'articolo.txt'))) {
  console.error('Manca articolo.txt nella cartella', dir);
  process.exit(1);
}

const righe = fs.readFileSync(path.join(dir, 'articolo.txt'), 'utf8').replace(/\r/g, '').split('\n');
const titolo = righe.shift().trim();
let sport = null, data = new Date().toISOString().slice(0, 10);
while (righe.length && /^(sport|data)\s*:/i.test(righe[0])) {
  const [k, ...v] = righe.shift().split(':');
  const val = v.join(':').trim();
  if (/sport/i.test(k)) sport = val.toLowerCase();
  else data = val;
}
const testo = righe.join('\n').trim();
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const slug = titolo.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const id = `${data.slice(0, 7)}-${slug}`;

// "Sport: rally, storiche" -> la prima è la sezione principale, le altre aggiuntive
let g;
if (sport) {
  g = sport.split(/[,\s]+/).filter(Boolean);
  const errate = g.filter(x => !SEZIONI.some(s => s.id === x));
  if (errate.length) {
    console.error('Sezione non valida:', errate.join(', '), '\nValori ammessi:', SEZIONI.map(s => s.id).join(', '));
    process.exit(1);
  }
  sport = g[0];
} else {
  ({ s: sport, g } = classifica(titolo, testo));
}

// copia foto
const foto = fs.readdirSync(dir).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).sort();
const destImg = path.join(ROOT, 'sito', 'img', 'articoli', id);
fs.mkdirSync(destImg, { recursive: true });
const urls = foto.map(f => {
  const nome = f.toLowerCase().replace(/[^a-z0-9.]+/g, '-');
  fs.copyFileSync(path.join(dir, f), path.join(destImg, nome));
  return `/img/articoli/${id}/${nome}`;
});

// HTML: copertina, testo, eventuali altre foto in fondo (gallery)
const paragrafi = testo.split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`);
let html = '';
if (urls[0]) html += `<img src="${urls[0]}" alt="" loading="lazy">`;
html += paragrafi.join('');
urls.slice(1).forEach(u => (html += `<img src="${u}" alt="" loading="lazy">`));

const plain = testo.replace(/\s+/g, ' ');
const voce = {
  id, t: titolo, d: data, s: sport, g, img: urls[0] || null,
  x: plain.slice(0, 180).replace(/\s\S*$/, '') + (plain.length > 180 ? '…' : ''),
};

const indice = JSON.parse(fs.readFileSync(path.join(C, 'indice.json'), 'utf8')).filter(a => a.id !== id);
indice.unshift(voce);
fs.writeFileSync(path.join(C, 'indice.json'), JSON.stringify(indice));
const fileAnno = path.join(C, 'articoli', `${data.slice(0, 4)}.json`);
const anno = fs.existsSync(fileAnno) ? JSON.parse(fs.readFileSync(fileAnno, 'utf8')) : {};
anno[id] = html;
fs.writeFileSync(fileAnno, JSON.stringify(anno));

console.log(`Aggiunto: "${titolo}" (${sport}, ${data}, ${urls.length} foto) -> /articolo/${id}.html`);
require('./genera-sito');
