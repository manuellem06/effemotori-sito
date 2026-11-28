// Separa l'ingranaggio (la "O" di MOTORI) dal logo bianco, per poterlo far ruotare.
// Crea: sito/img/logo-bianco-senza-ingranaggio.png e sito/img/ingranaggio-bianco.png
// e stampa la posizione dell'ingranaggio in percentuale (per il CSS).
// Uso: node tools/ingranaggio.js
const path = require('path');
const { leggi, scrivi } = require('./png');

const IMG = path.join(__dirname, '..', 'sito', 'img');
const logo = leggi(path.join(IMG, 'logo-effemotori-bianco.png'));
const { w, h, px } = logo;
const A = (x, y) => px[(y * w + x) * 4 + 3];

// 1) trovo il foro centrale dell'ingranaggio: zona trasparente circondata dal disco
//    (l'ingranaggio sta intorno al 64% della larghezza, nella parte bassa)
let gx = Math.round(w * 0.645), gy = Math.round(h * 0.78);
if (A(gx, gy) > 40) throw new Error("Non trovo il foro dell'ingranaggio: controlla le percentuali");
const bordo = (x, y, dx, dy) => { while (A(x, y) <= 40) { x += dx; y += dy; } return [x, y]; };
const sx = bordo(gx, gy, -1, 0)[0], dx = bordo(gx, gy, 1, 0)[0];
const cx = (sx + dx) / 2;
const su = bordo(Math.round(cx), gy, 0, -1)[1], giu = bordo(Math.round(cx), gy, 0, 1)[1];
const cy = (su + giu) / 2;

// 2) prendo tutti i pixel collegati al disco (riempimento a partire dal bordo del foro)
const nel = new Uint8Array(w * h);
const pila = [[sx, gy]];
let bx0 = w, by0 = h, bx1 = 0, by1 = 0;
while (pila.length) {
  const [x, y] = pila.pop();
  if (x < 0 || y < 0 || x >= w || y >= h) continue;
  const k = y * w + x;
  if (nel[k] || A(x, y) <= 8) continue;
  nel[k] = 1;
  bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y);
  pila.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
console.error('ingranaggio:', bx1 - bx0 + 1, 'x', by1 - by0 + 1, 'centro', cx.toFixed(1), cy.toFixed(1));
if (bx1 - bx0 > w * 0.25) throw new Error("L'ingranaggio sembra attaccato ad altre lettere");

// 3) separo: ingranaggio in un quadrato centrato sull'asse, logo senza ingranaggio
const R = Math.ceil(Math.max(cx - bx0, bx1 - cx, cy - by0, by1 - cy)) + 2;
const lato = R * 2;
const gear = { w: lato, h: lato, px: Buffer.alloc(lato * lato * 4) };
const senza = { w, h, px: Buffer.from(px) };
for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
  if (!nel[y * w + x]) continue;
  const k = (y * w + x) * 4;
  const qx = Math.round(x - cx + R), qy = Math.round(y - cy + R);
  px.copy(gear.px, (qy * lato + qx) * 4, k, k + 4);
  senza.px[k + 3] = 0;
}
scrivi(path.join(IMG, 'ingranaggio-bianco.png'), gear);
scrivi(path.join(IMG, 'logo-bianco-senza-ingranaggio.png'), senza);
const pct = v => (v * 100).toFixed(3) + '%';
console.log(JSON.stringify({ left: pct((cx - R) / w), top: pct((cy - R) / h), width: pct(lato / w) }));
