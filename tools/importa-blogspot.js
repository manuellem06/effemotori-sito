// Importa tutti gli articoli dal vecchio blog effemotori.blogspot.com
// Uso: node tools/importa-blogspot.js   (legge i file JSON nella cartella raw/)
const fs = require('fs');
const path = require('path');
const { classifica } = require('./sport');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, 'raw');
const OUT = path.join(ROOT, 'contenuti');

const decode = s => s
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
  .replace(/&([a-z]+);/gi, (m, n) => ({ egrave: 'è', eacute: 'é', agrave: 'à', ograve: 'ò', igrave: 'ì', ugrave: 'ù', Egrave: 'È', laquo: '«', raquo: '»', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', deg: '°', ordm: 'º', euro: '€' }[n] || m));

const bigImg = u => u.replace(/\/(s|w)\d+(-h\d+)?(-c)?\//, '/s1600/').replace(/=s\d+(-c)?$/, '=s1600');
const thumbImg = u => u.replace(/\/(s|w)\d+(-h\d+)?(-c)?\//, '/w640-h400-c/').replace(/=s\d+(-c)?$/, '=w640-h400-c');

function pulisci(html) {
  let h = html;
  h = h.replace(/<!--[\s\S]*?-->/g, '');
  h = h.replace(/<(style|script|xml)[\s\S]*?<\/\1>/gi, '');
  h = h.replace(/<\/?(o:p|span|font|u|center|st1:[^>]*)[^>]*>/gi, '');
  // le immagini: tieni solo src, a dimensione grande
  h = h.replace(/<img[^>]*?src="([^"]+)"[^>]*>/gi, (_, src) => `<img src="${bigImg(src)}" loading="lazy" alt="">`);
  // link che avvolgono un'immagine: rimuovi il link
  h = h.replace(/<a[^>]*>\s*(<img[^>]*>)\s*<\/a>/gi, '$1');
  // link normali: tieni href
  h = h.replace(/<a[^>]*?href="([^"]+)"[^>]*>/gi, '<a href="$1" target="_blank" rel="noopener">');
  // div -> p, togli attributi dagli altri tag
  h = h.replace(/<div[^>]*>/gi, '<p>').replace(/<\/div>/gi, '</p>');
  h = h.replace(/<(p|b|strong|i|em|ul|ol|li|h[1-6]|table|tr|td|th|tbody|blockquote)\s[^>]*>/gi, '<$1>');
  h = h.replace(/<h[1-3]>/gi, '<h3>').replace(/<\/h[1-3]>/gi, '</h3>');
  // pulizia spazi e paragrafi vuoti
  h = h.replace(/&nbsp;/g, ' ').replace(/\s*\n\s*/g, ' ');
  h = h.replace(/(<br\s*\/?>\s*){3,}/gi, '<br><br>');
  for (let i = 0; i < 3; i++) h = h.replace(/<p>\s*(<br\s*\/?>\s*)*<\/p>/gi, '').replace(/<(b|strong|i|em)>\s*<\/\1>/gi, '');
  h = h.replace(/<p>\s*<p>/gi, '<p>').replace(/<\/p>\s*<\/p>/gi, '</p>');
  return h.trim();
}

const testo = html => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

let entries = [];
for (const f of fs.readdirSync(RAW).filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync(path.join(RAW, f), 'utf8'));
  entries.push(...(d.feed.entry || []));
}
const visti = new Set();
const indice = [];
const perAnno = {};

for (const e of entries) {
  const link = (e.link.find(l => l.rel === 'alternate') || {}).href || '';
  const m = link.match(/\/(\d{4})\/(\d{2})\/([^/]+)\.html/);
  let id = m ? `${m[1]}-${m[2]}-${m[3]}` : e.id.$t.split('post-')[1];
  if (visti.has(id)) continue;
  visti.add(id);

  const titolo = decode(e.title.$t).replace(/\s+/g, ' ').trim() || 'Senza titolo';
  const html = pulisci(e.content ? e.content.$t : (e.summary ? e.summary.$t : ''));
  const plain = testo(html);
  const primaImg = (html.match(/<img src="([^"]+)"/) || [])[1];
  const data = e.published.$t.slice(0, 10);
  const anno = data.slice(0, 4);
  const { s: sport, g } = classifica(titolo, plain);

  indice.push({
    id, t: titolo, d: data, s: sport, g,
    img: primaImg ? thumbImg(primaImg) : null,
    x: plain.slice(0, 180).replace(/\s\S*$/, '') + (plain.length > 180 ? '…' : ''),
  });
  (perAnno[anno] = perAnno[anno] || {})[id] = html;
}

indice.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0));
fs.mkdirSync(path.join(OUT, 'articoli'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'indice.json'), JSON.stringify(indice));
for (const [anno, art] of Object.entries(perAnno)) {
  fs.writeFileSync(path.join(OUT, 'articoli', `${anno}.json`), JSON.stringify(art));
}
const conta = {};
indice.forEach(a => (conta[a.s] = (conta[a.s] || 0) + 1));
console.log('Articoli importati:', indice.length);
console.log('Per sport:', conta);
console.log('Senza immagine:', indice.filter(a => !a.img).length);
