// Solo per l'anteprima sul computer: imita Cloudflare (database D1 e file del sito) per functions/api/visite.js.
// I numeri sono INVENTATI e spariscono quando si chiude l'anteprima.
const fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite');
const SITO = path.join(__dirname, '..', 'sito');
const db = new DatabaseSync(':memory:');
const DB = {
  prepare: sql => { const p = v => ({ bind: (...x) => p(x), run: async () => { db.prepare(sql).run(...v); }, all: async () => ({ results: db.prepare(sql).all(...v) }) }); return p([]); },
  batch: l => Promise.all(l.map(p => p.all())),
};
const ASSETS = { fetch: async r => { const p = decodeURIComponent(new URL(r.url).pathname); return new Response(null, { status: p === '/' || fs.existsSync(path.join(SITO, p + '.html')) ? 200 : 404 }); } };
const env = { DB, ASSETS, PROVA_LOCALE: '1' };
const pronta = (async () => {
  const f = await import('../functions/api/visite.js');
  if (process.env.VUOTO === '1') return f;
  db.exec('CREATE TABLE visite (giorno TEXT NOT NULL, pagina TEXT NOT NULL, fonte TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (giorno, pagina, fonte)) WITHOUT ROWID');
  const ins = db.prepare('INSERT INTO visite VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET n = n + excluded.n');
  const art = JSON.parse(fs.readFileSync(path.join(SITO, 'data/indice.json'), 'utf8')).slice(0, 40);
  let s = 7; const caso = m => { s = (s * 16807) % 2147483647; return s % m; };
  for (let g = 0; g < 45; g++) {
    const d = new Date(Date.now() - g * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
    ins.run(d, '/', 'diretto', 5 + caso(12)); ins.run(d, '/', 'google', 1 + caso(5)); ins.run(d, '/sport/rally', 'sito', 1 + caso(6));
    art.filter(a => a.d <= d).slice(0, 6).forEach((a, i) => { ins.run(d, '/articolo/' + a.id.normalize('NFC'), 'facebook', 1 + caso(40 - i * 6)); ins.run(d, '/articolo/' + a.id.normalize('NFC'), ['google', 'sito', 'instagram', 'altri'][caso(4)], 1 + caso(6)); });
  }
  return f;
})();
module.exports = async (q, r) => {
  const pezzi = []; for await (const p of q) pezzi.push(p);
  const request = new Request('http://' + q.headers.host + q.url, { method: q.method, headers: q.headers, body: q.method === 'POST' ? Buffer.concat(pezzi) : undefined });
  const f = await pronta, h = { POST: f.onRequestPost, GET: f.onRequestGet }[q.method];
  const x = h ? await h({ request, env }) : new Response(null, { status: 405 });
  r.writeHead(x.status, Object.fromEntries(x.headers)); r.end(Buffer.from(await x.arrayBuffer()));
};
