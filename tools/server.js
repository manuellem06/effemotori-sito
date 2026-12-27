// Anteprima locale: node tools/server.js  -> http://localhost:8080
// Applica le stesse intestazioni di sicurezza scritte in netlify.toml, così l'anteprima è fedele al sito online.
const http = require('http'), fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..', 'sito');
const T = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const toml = fs.readFileSync(path.join(__dirname, '..', 'netlify.toml'), 'utf8');
const H = {};
for (const m of toml.matchAll(/^\s*([A-Za-z-]+)\s*=\s*"([^"]*)"\s*$/gm)) if (/-/.test(m[1])) H[m[1]] = m[2];
delete H['Strict-Transport-Security']; // solo per https
if (H['Content-Security-Policy']) H['Content-Security-Policy'] = H['Content-Security-Policy'].replace('; upgrade-insecure-requests', '');
// contatore delle visite: gira la stessa funzione di Cloudflare con un database finto, in memoria e con numeri inventati
const visite = require('./visite-prova');
http.createServer((q, r) => {
  if (q.url.split('?')[0] === '/api/visite') return visite(q, r);
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  let f = path.join(R, path.normalize(p));
  if (!fs.existsSync(f) && fs.existsSync(f + '.html')) f += '.html'; // indirizzi senza .html, come su Cloudflare
  if (!f.startsWith(R) || !fs.existsSync(f)) { const p404 = path.join(R, '404.html'); r.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8', ...H }); return r.end(fs.existsSync(p404) ? fs.readFileSync(p404) : '404'); } // come Cloudflare
  r.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'application/octet-stream', ...H });
  fs.createReadStream(f).pipe(r);
}).listen(8080, () => console.log('http://localhost:8080', '(intestazioni:', Object.keys(H).length + ')'));
