// Miniature leggere per le anteprime (home, sezioni, archivio): le foto delle notizie restano originali.
// Le crea in sito/img/mini/ (stesso percorso della foto, in formato .webp) a ogni costruzione del sito,
// rifacendo solo quelle nuove o cambiate. Se la libreria "sharp" manca, il sito usa le foto originali.
const fs = require('fs');
const path = require('path');

const LARGHEZZA = 800; // il doppio dello spazio di una scheda: nitide anche sugli schermi dei telefoni
const QUALITA = 75;

const percorsoMini = src => '/img/mini/' + src.replace(/^\/img\//, '').replace(/\.[a-z0-9]+$/i, '') + '.webp';

async function crea(OUT, sorgenti) {
  const mappa = new Map();
  let sharp;
  try { sharp = require('sharp'); } catch { console.warn('Miniature: libreria sharp non installata, uso le foto originali.'); return mappa; }

  const daFare = [];
  for (const src of new Set(sorgenti)) {
    if (!src || !src.startsWith('/img/') || src.startsWith('/img/mini/')) continue;
    let file;
    try { file = path.join(OUT, decodeURIComponent(src)); } catch { file = path.join(OUT, src); }
    if (!fs.existsSync(file)) continue;
    const mini = percorsoMini(src);
    const fileMini = path.join(OUT, (() => { try { return decodeURIComponent(mini); } catch { return mini; } })());
    mappa.set(src, mini);
    if (fs.existsSync(fileMini) && fs.statSync(fileMini).mtimeMs >= fs.statSync(file).mtimeMs) continue;
    daFare.push({ src, file, fileMini });
  }

  let i = 0, fatte = 0;
  const lavora = async () => {
    while (i < daFare.length) {
      const { src, file, fileMini } = daFare[i++];
      try {
        fs.mkdirSync(path.dirname(fileMini), { recursive: true });
        await sharp(file).rotate().resize({ width: LARGHEZZA, withoutEnlargement: true }).webp({ quality: QUALITA }).toFile(fileMini);
        fatte++;
      } catch (e) {
        console.warn('Miniatura non creata per', src, '-', e.message);
        mappa.delete(src);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, lavora));
  console.log(`Miniature: ${mappa.size} pronte (${fatte} create ora).`);
  return mappa;
}

module.exports = { crea, percorsoMini };
