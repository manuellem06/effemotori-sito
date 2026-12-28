// Solo per l'anteprima sul computer: imita Cloudflare (database D1 e file del sito) per functions/api/visite.js.
// I numeri sono INVENTATI e spariscono quando si chiude l'anteprima.
const fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite');
const SITO = path.join(__dirname, '..', 'sito');
const db = new DatabaseSync(':memory:');
const DB = {
  prepare: sql => { const usa = v => /\?\d/.test(sql) ? [Object.fromEntries(v.map((x, i) => ['?' + (i + 1), x]))] : v; const p = v => ({ bind: (...x) => p(x), run: async () => { db.prepare(sql).run(...usa(v)); }, tutto: () => ({ results: db.prepare(sql).all(...usa(v)) }) }); return p([]); },
  // come su Cloudflare: o tutto o niente
  batch: async l => { db.exec('BEGIN'); try { const r = []; for (const p of l) r.push(p.tutto()); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } },
};
const ASSETS = { fetch: async r => { const p = decodeURIComponent(new URL(r.url).pathname); return new Response(null, { status: p === '/' || fs.existsSync(path.join(SITO, p + '.html')) ? 200 : 404 }); } };
const env = { DB, ASSETS, PROVA_LOCALE: '1' };
const pronta = (async () => {
  const f = await import('../functions/api/visite.js');
  if (process.env.VUOTO === '1') return f;
  db.exec('CREATE TABLE visite (giorno TEXT NOT NULL, pagina TEXT NOT NULL, fonte TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (giorno, pagina, fonte)) WITHOUT ROWID');
  db.exec('CREATE TABLE dettagli (giorno TEXT NOT NULL, tipo TEXT NOT NULL, valore TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (giorno, tipo, valore)) WITHOUT ROWID; CREATE TABLE letture (giorno TEXT NOT NULL, pagina TEXT NOT NULL, aperte INTEGER NOT NULL, restati INTEGER NOT NULL, finite INTEGER NOT NULL, PRIMARY KEY (giorno, pagina)) WITHOUT ROWID');
  const det = db.prepare('INSERT INTO dettagli VALUES (?, ?, ?, ?)'), let_ = db.prepare('INSERT OR IGNORE INTO letture VALUES (?, ?, ?, ?, ?)');
  const ins = db.prepare('INSERT INTO visite VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET n = n + excluded.n');
  const art = JSON.parse(fs.readFileSync(path.join(SITO, 'data/indice.json'), 'utf8')).slice(0, 40);
  let s = 7; const caso = m => { s = (s * 16807) % 2147483647; return s % m; };
  for (let g = 0; g < 45; g++) {
    const d = new Date(Date.now() - g * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
    ins.run(d, '/', 'diretto', 5 + caso(12)); ins.run(d, '/', 'google', 1 + caso(5)); ins.run(d, '/sport/rally', 'sito', 1 + caso(6));
    [['telefono', 60], ['computer', 25], ['tablet', 5]].forEach(([v, n]) => det.run(d, 'dispositivo', v, n + caso(9)));
    [['IT-36', 55], ['IT-34', 12], ['IT-25', 10], ['IT-62', 5], ['IT', 2], ['AT', 3], ['SI', 2], ['DE', 1]].forEach(([v, n]) => det.run(d, 'zona', v, n + caso(4)));
    [0, 0, 0, 0, 0, 0, 1, 3, 5, 4, 3, 4, 8, 7, 4, 3, 3, 4, 6, 8, 10, 11, 7, 2].forEach((n, o) => { if (n) det.run(d, 'ora', String(o).padStart(2, '0'), n + caso(3)); });
    art.filter(a => a.d <= d).slice(0, 6).forEach((a, i) => { const n = 12 + caso(20); let_.run(d, '/articolo/' + a.id.normalize('NFC'), n, Math.round(n * .7), Math.round(n * (.3 + i * .05))); });
    art.filter(a => a.d <= d).slice(0, 6).forEach((a, i) => { ins.run(d, '/articolo/' + a.id.normalize('NFC'), 'facebook', 1 + caso(40 - i * 6)); ins.run(d, '/articolo/' + a.id.normalize('NFC'), ['google', 'sito', 'instagram', 'altri'][caso(4)], 1 + caso(6)); });
  }
  return f;
})();
module.exports = async (q, r) => {
  const pezzi = []; for await (const p of q) pezzi.push(p);
  const request = new Request('http://' + q.headers.host + q.url, { method: q.method, headers: q.headers, body: q.method === 'POST' ? Buffer.concat(pezzi) : undefined });
  request.cf = { country: 'IT', regionCode: '36' };
  const f = await pronta, h = { POST: f.onRequestPost, GET: f.onRequestGet }[q.method];
  const x = h ? await h({ request, env }) : new Response(null, { status: 405 });
  r.writeHead(x.status, Object.fromEntries(x.headers)); r.end(Buffer.from(await x.arrayBuffer()));
};
