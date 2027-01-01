// Foto fisse in cima alle pagine degli sport: node tools/foto-sport.js  -> sito/img/sport/<sport>.webp
// Si lancia a mano solo se si cambia una foto o il ritaglio. ritaglio = [sinistra, alto, larghezza, altezza] da 0 a 1.
const fs = require('fs'), path = require('path'), sharp = require('sharp');
const IMG = path.join(__dirname, '..', 'sito', 'img'), OUT = path.join(IMG, 'sport');
const FOTO = {
  rally: ['notizie/aa-desabbata-2.webp', [0, .167, 1, .833]],
  enduro: ['archivio/2024/2024-11-micheluz-conquista-unaltro-titolo-1.jpg', [0, 0, 1, 1]],
  salita: ['archivio/2020/2020-10-cividale-castelmonte-212-piloti-in-gara-1.jpg', [0, 0, 1, 1]],
  pista: ['archivio/2014/2014-05-eurv8series-copetti-6-in-griglia-1.jpg', [.04, .18, .92, .766]],
  motocross: ['archivio/2021/2021-11-i-campioni-regionali-di-motocross-2021-1.jpg', [0, 0, 1, 1]],
  offroad: ['archivio/2026/2026-05-tomasini-in-sardegna-da-leader-di-1.jpg', [0, .2, .9, .75]],
  speedway: ['archivio/2026/2026-04-nicolas-vicentin-vittoria-storica-1.jpg', [0, .05, 1, .833]],
  kart: ['archivio/2018/2018-08-dopo-la-vittoria-in-sveziatravisanutto-1.jpg', [0, 0, 1, 1]],
  'formula-driver': ['archivio/2026/2026-06-pierluigi-dottor-conquista-il-ronde-di-1.jpg', [0, .16, .75, .625]],
  'moto-pista': ['archivio/2015/2015-04-marco-sbaiz-esordio-con-vittoria-al-1.jpg', [0, 0, 1, 1]],
  trial: ['archivio/2020/2020-10-mondiale-trial-il-1213-giugno-2021-1.jpg', [0, 0, 1, 1]],
  storiche: ['archivio/2026/2026-05-trieste-accoglie-la-mitteleuropean-race-1.jpg', [0, .24, .85, .708]],
  eventi: ['notizie/premiazionifinali.webp', [0, .05, 1, .833]],
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  for (const [id, [file, [x, y, w, h]]] of Object.entries(FOTO)) {
    const { data, info } = await sharp(path.join(IMG, file)).rotate().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height, left = Math.round(x * W), top = Math.round(y * H);
    const r = await sharp(data).extract({ left, top, width: Math.min(W - left, Math.round(w * W)), height: Math.min(H - top, Math.round(h * H)) })
      .resize({ width: Math.min(1300, Math.max(900, Math.round(w * W))) }).sharpen(w * W < 600 ? { sigma: 1.2 } : { sigma: .5 }).webp({ quality: 78 }).toFile(path.join(OUT, id + '.webp'));
    console.log(id, r.width + 'x' + r.height, Math.round(r.size / 1024) + ' KB');
  }
  // "In TV" e "Altri motori": logo bianco sul nero, con un po' di margine
  const logo = await sharp(path.join(IMG, 'logo-effemotori-bianco.png')).toBuffer();
  for (const id of ['tv', 'altro'])
    await sharp({ create: { width: 1200, height: 400, channels: 3, background: '#0b0b0c' } }).composite([{ input: logo, left: 340, top: 95 }]).webp({ quality: 85 }).toFile(path.join(OUT, id + '.webp'));
})();
