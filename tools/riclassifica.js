// Ricalcola le sezioni di tutti gli articoli (dopo aver cambiato le regole in sport.js).
// Le correzioni manuali in contenuti/correzioni.json hanno sempre la precedenza:
//   { "id-articolo": ["sezione-principale", "altra-sezione"] }
// Uso: node tools/riclassifica.js
const fs = require('fs');
const path = require('path');
const { classifica, SEZIONI } = require('./sport');

const C = path.join(__dirname, '..', 'contenuti');
const fCorr = path.join(C, 'correzioni.json');
const correzioni = fs.existsSync(fCorr) ? JSON.parse(fs.readFileSync(fCorr, 'utf8')) : {};
const indice = JSON.parse(fs.readFileSync(path.join(C, 'indice.json'), 'utf8'));
const anni = {};
const testoDi = a => {
  const y = a.d.slice(0, 4);
  if (!anni[y]) anni[y] = JSON.parse(fs.readFileSync(path.join(C, 'articoli', `${y}.json`), 'utf8'));
  return (anni[y][a.id] || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&agrave;/g, 'à').replace(/&egrave;/g, 'è').replace(/&eacute;/g, 'é').replace(/&ograve;/g, 'ò').replace(/&igrave;/g, 'ì').replace(/&ugrave;/g, 'ù').replace(/&#39;|&rsquo;/g, "'").replace(/&amp;/g, '&');
};

const valide = new Set(SEZIONI.map(s => s.id));
for (const a of indice) {
  if (correzioni[a.id]) {
    const g = correzioni[a.id].filter(x => valide.has(x));
    a.s = g[0]; a.g = g;
  } else {
    Object.assign(a, classifica(a.t, testoDi(a)));
  }
}
fs.writeFileSync(path.join(C, 'indice.json'), JSON.stringify(indice));
const conta = {};
indice.forEach(a => a.g.forEach(x => (conta[x] = (conta[x] || 0) + 1)));
console.log('Articoli per sezione (un articolo può stare in più sezioni):', conta);
