// Notizie scritte dal pannello /admin: un file .md per notizia in contenuti/notizie/
// Formato (lo scrive il pannello):
//   ---
//   titolo: "Titolo della notizia"
//   data: 2026-11-28
//   sport: rally
//   copertina: /img/notizie/foto.jpg
//   foto:
//     - /img/notizie/altra.jpg
//   pubblicata: true
//   ---
//   Testo in Markdown...
const fs = require('fs');
const path = require('path');

const togliVirgolette = v => {
  v = v.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    v = v.slice(1, -1);
    if (v.startsWith('"')) v = v.replace(/\\"/g, '"');
  }
  return v.replace(/\\"/g, '"');
};

// YAML semplice: chiave: valore, e liste "- elemento"
function leggiIntestazione(testo) {
  const dati = {};
  let lista = null;
  for (const riga of testo.split(/\r?\n/)) {
    if (!riga.trim()) continue;
    const el = riga.match(/^\s*-\s+(.*)$/);
    if (el && lista) { dati[lista].push(togliVirgolette(el[1])); continue; }
    const kv = riga.match(/^([A-Za-z_][\w-]*):\s*(.*)$/);
    if (kv) {
      if (kv[2] === '' || kv[2] === '[]') { dati[kv[1]] = []; lista = kv[1]; }
      else { dati[kv[1]] = togliVirgolette(kv[2]); lista = null; }
    }
  }
  return dati;
}

const escHtml = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Markdown essenziale: titoletti, grassetto, corsivo, link, immagini, elenchi, paragrafi
function inline(t) {
  t = escHtml(t);
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, alt, src) => `<img src="${src}" alt="${alt}" loading="lazy">`);
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, txt, href) => /^(https?:|\/|mailto:)/.test(href) ? `<a href="${href}" target="_blank" rel="noopener">${txt}</a>` : txt);
  t = t.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/__([^_]+)__/g, '<b>$1</b>');
  t = t.replace(/(^|[^*])\*([^*]+)\*/g, '$1<i>$2</i>').replace(/(^|\W)_([^_]+)_(?=\W|$)/g, '$1<i>$2</i>');
  return t;
}
function markdown(md) {
  const blocchi = md.replace(/\r/g, '').split(/\n\s*\n/);
  return blocchi.map(b => {
    const righe = b.split('\n').filter(r => r.trim());
    if (!righe.length) return '';
    const h = righe[0].match(/^(#{1,4})\s+(.*)$/);
    if (h && righe.length === 1) return `<h3>${inline(h[2])}</h3>`;
    if (righe.every(r => /^\s*[-*]\s+/.test(r))) return `<ul>${righe.map(r => `<li>${inline(r.replace(/^\s*[-*]\s+/, ''))}</li>`).join('')}</ul>`;
    if (righe.length === 1 && /^!\[[^\]]*\]\([^)]+\)$/.test(righe[0].trim())) return inline(righe[0].trim());
    return `<p>${righe.map(inline).join('<br>')}</p>`;
  }).join('');
}

function carica(cartellaContenuti, classifica) {
  const dir = path.join(cartellaContenuti, 'notizie');
  const voci = [], html = {};
  if (!fs.existsSync(dir)) return { voci, html };
  for (const nome of fs.readdirSync(dir).filter(n => n.endsWith('.md'))) {
    const testo = fs.readFileSync(path.join(dir, nome), 'utf8');
    const m = testo.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
    if (!m) { console.warn('Notizia senza intestazione, saltata:', nome); continue; }
    const d = leggiIntestazione(m[1]);
    if (String(d.pubblicata) === 'false') continue;
    const titolo = d.titolo || d.title || nome.replace(/\.md$/, '');
    const data = String(d.data || d.date || '').slice(0, 10) || new Date().toISOString().slice(0, 10);
    const corpo = m[2].trim();
    const foto = Array.isArray(d.foto) ? d.foto : [];
    const copertina = d.copertina || foto[0] || null;
    let contenuto = '';
    if (copertina) contenuto += `<img src="${escHtml(copertina)}" alt="" loading="lazy">`;
    contenuto += markdown(corpo);
    foto.filter(f => f !== copertina).forEach(f => (contenuto += `<img src="${escHtml(f)}" alt="" loading="lazy">`));
    const piano = corpo.replace(/!\[[^\]]*\]\([^)]+\)/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[#*_>`]/g, '').replace(/\s+/g, ' ').trim();
    const sport = d.sport || (classifica ? classifica(titolo, piano).s : 'altro');
    const id = 'n-' + nome.replace(/\.md$/, '');
    const ora = Date.parse(d.ora) || 0; // ora di pubblicazione salvata dal pannello
    voci.push({ id, t: titolo, d: data, o: ora, s: sport, g: [sport], img: copertina, x: piano.slice(0, 180).replace(/\s\S*$/, '') + (piano.length > 180 ? '…' : '') });
    html[id] = contenuto;
  }
  return { voci, html };
}

module.exports = { carica, markdown };
