// Contatore delle visualizzazioni (Cloudflare Pages Function, indirizzo /api/visite)
//   POST = una pagina è stata aperta · GET = i numeri, solo per chi è entrato nel pannello
// Serve un database D1 collegato al progetto Pages con il nome DB. Le tabelle si creano da sole.
// Si salvano solo conteggi: niente indirizzi IP, niente cookie, niente che riconosca una persona.
//   visite   = giorno + pagina + provenienza
//   dettagli = giorno + telefono/computer, zona, ora (tre conteggi separati, non incrociati tra loro)
//   letture  = giorno + notizia: aperta, rimasti almeno 10 secondi, arrivati in fondo
const REPO = 'manuellem06/effemotori-sito';
const PROGRAMMI = /bot|crawl|spider|slurp|facebookexternalhit|meta-external|headless|lighthouse|preview|python|curl|wget|scrapy|monitor/i;
const TABELLE = ['CREATE TABLE IF NOT EXISTS visite (giorno TEXT NOT NULL, pagina TEXT NOT NULL, fonte TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (giorno, pagina, fonte)) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS dettagli (giorno TEXT NOT NULL, tipo TEXT NOT NULL, valore TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (giorno, tipo, valore)) WITHOUT ROWID',
  'CREATE TABLE IF NOT EXISTS letture (giorno TEXT NOT NULL, pagina TEXT NOT NULL, aperte INTEGER NOT NULL, restati INTEGER NOT NULL, finite INTEGER NOT NULL, PRIMARY KEY (giorno, pagina)) WITHOUT ROWID'];

const giornoIt = (indietro = 0) => new Date(Date.now() - indietro * 864e5).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const json = (dati, status = 200) => new Response(JSON.stringify(dati), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
// se le tabelle non ci sono ancora le crea e riprova
async function conTabelle(db, fai) {
  try { return await fai(); } catch (e) {
    if (!/no such table/i.test(String(e))) throw e;
    await db.batch(TABELLE.map(t => db.prepare(t)));
    return fai();
  }
}

function fonte(da, ua, host) {
  if (/FBAN|FBAV|FB_IAB/.test(ua) && !/Instagram/.test(ua)) return da === host ? 'sito' : 'facebook';
  if (/Instagram/.test(ua)) return da === host ? 'sito' : 'instagram';
  if (!da) return 'diretto';
  if (da === host || da === 'www.' + host) return 'sito';
  if (/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(da)) return 'facebook';
  if (/(^|\.)instagram\.com$/.test(da)) return 'instagram';
  if (/(^|\.)whatsapp\.com$|^wa\.me$/.test(da)) return 'whatsapp';
  if (/(^|\.)google\.[a-z.]+$|googlequicksearchbox/.test(da)) return 'google';
  return 'altri';
}

const dispositivo = ua => /iPad|Tablet|Android(?!.*Mobile)/i.test(ua) ? 'tablet' : /Mobi|iPhone|iPod|Android/i.test(ua) ? 'telefono' : 'computer';
// Italia con il codice della regione (IT-36 = Friuli-Venezia Giulia), all'estero solo il Paese
function zona(cf) {
  const p = cf?.country;
  if (!/^[A-Z]{2}$/.test(p || '')) return '?';
  return p === 'IT' && /^\d\d$/.test(cf.regionCode || '') ? 'IT-' + cf.regionCode : p;
}

export async function onRequestPost({ request, env }) {
  const niente = new Response(null, { status: 204 });
  const url = new URL(request.url), ua = request.headers.get('User-Agent') || '';
  if (!env.DB || !ua || PROGRAMMI.test(ua) || request.headers.get('Origin') !== url.origin) return niente;
  try {
    const testo = await request.text();
    if (testo.length > 1000) return niente;
    const { p, r, e } = JSON.parse(testo);
    if (typeof p !== 'string' || !p.startsWith('/') || p.length > 300) return niente;
    const pagina = decodeURI(p).normalize('NFC').replace(/\.html$/, '').replace(/(.)\/$/, '$1');
    if (!/^\/(|(articolo|sport)\/[^/?#]+|archivio|video|chi-siamo|contatti|calendario)$/.test(pagina)) return niente;
    // conta solo le pagine che esistono davvero
    const c = await env.ASSETS.fetch(new Request(new URL(encodeURI(pagina), url.origin), { method: 'HEAD' }));
    if (c.status !== 200 && c.status !== 304) return niente;
    const g = giornoIt(), articolo = pagina.startsWith('/articolo/');
    const lettura = (a, s, z) => env.DB.prepare('INSERT INTO letture (giorno, pagina, aperte, restati, finite) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT (giorno, pagina) DO UPDATE SET aperte = aperte + ?3, restati = restati + ?4, finite = finite + ?5').bind(g, pagina, a, s, z);
    if (e !== undefined) { // avanzamento della lettura, non è una nuova visualizzazione
      if (articolo && (e === 'resta' || e === 'fine')) await conTabelle(env.DB, () => lettura(0, +(e === 'resta'), +(e === 'fine')).run());
      return niente;
    }
    const f = fonte(typeof r === 'string' ? r.slice(0, 200).toLowerCase() : '', ua, url.hostname);
    const ora = new Date().toLocaleTimeString('sv-SE', { timeZone: 'Europe/Rome' }).slice(0, 2);
    const dettaglio = (tipo, valore) => env.DB.prepare('INSERT INTO dettagli (giorno, tipo, valore, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT (giorno, tipo, valore) DO UPDATE SET n = n + 1').bind(g, tipo, valore);
    await conTabelle(env.DB, () => env.DB.batch([
      env.DB.prepare('INSERT INTO visite (giorno, pagina, fonte, n) VALUES (?1, ?2, ?3, 1) ON CONFLICT (giorno, pagina, fonte) DO UPDATE SET n = n + 1').bind(g, pagina, f),
      dettaglio('dispositivo', dispositivo(ua)), dettaglio('zona', zona(request.cf)), dettaglio('ora', ora),
      ...(articolo ? [lettura(1, 0, 0)] : []),
    ]));
  } catch (e) { console.log('visite:', String(e)); } // un errore del contatore non deve mai disturbare chi legge
  return niente;
}

// entra solo chi ha l'accesso GitHub al sito, cioè chi usa il pannello
async function autorizzato(request, env) {
  if (env.PROVA_LOCALE === '1') return true; // solo tools/server.js
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!token) return false;
  const r = await fetch(`https://api.github.com/repos/${REPO}`, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'effemotori-visite' } });
  return r.ok && (await r.json()).permissions?.push === true;
}

export async function onRequestGet({ request, env }) {
  if (!(await autorizzato(request, env))) return json({ errore: 'accesso' }, 401);
  if (!env.DB) return json({ errore: 'database' }, 503);
  const g = +new URL(request.url).searchParams.get('giorni'), giorni = [1, 7, 30, 365].includes(g) ? g : 30;
  const da = giornoIt(giorni - 1), q = (sql, ...v) => env.DB.prepare(sql).bind(...v);
  const [tot, serie, pagine, fonti, dettagli, letture, prima, nuovi] = await conTabelle(env.DB, () => env.DB.batch([
    q('SELECT SUM(n) sempre, SUM(CASE WHEN giorno = ?1 THEN n ELSE 0 END) oggi, SUM(CASE WHEN giorno = ?2 THEN n ELSE 0 END) ieri, SUM(CASE WHEN giorno >= ?3 THEN n ELSE 0 END) sette, SUM(CASE WHEN giorno >= ?4 THEN n ELSE 0 END) trenta, MIN(giorno) inizio FROM visite', giornoIt(), giornoIt(1), giornoIt(6), giornoIt(29)),
    q('SELECT giorno, SUM(n) n FROM visite WHERE giorno >= ?1 GROUP BY giorno ORDER BY giorno', da),
    q('SELECT v.pagina, v.n, l.aperte, l.finite FROM (SELECT pagina, SUM(n) n FROM visite WHERE giorno >= ?1 GROUP BY pagina ORDER BY n DESC, pagina LIMIT 200) v LEFT JOIN (SELECT pagina, SUM(aperte) aperte, SUM(finite) finite FROM letture WHERE giorno >= ?1 GROUP BY pagina) l ON l.pagina = v.pagina ORDER BY v.n DESC, v.pagina', da),
    q('SELECT fonte, SUM(n) n FROM visite WHERE giorno >= ?1 GROUP BY fonte ORDER BY n DESC', da),
    q('SELECT tipo, valore, SUM(n) n FROM dettagli WHERE giorno >= ?1 GROUP BY tipo, valore ORDER BY n DESC, valore', da),
    q('SELECT SUM(aperte) aperte, SUM(restati) restati, SUM(finite) finite FROM letture WHERE giorno >= ?1', da),
    // confronto tra giorni completi: oggi non è finito e falserebbe il risultato
    q('SELECT SUM(CASE WHEN giorno >= ?1 THEN n ELSE 0 END) ora, SUM(CASE WHEN giorno < ?1 THEN n ELSE 0 END) prima FROM visite WHERE giorno >= ?2 AND giorno < ?3', giornoIt(giorni), giornoIt(giorni * 2), giornoIt()),
    q('SELECT MIN(giorno) inizio FROM dettagli'),
  ]));
  return json({ oggi: giornoIt(), da, giorni, totali: tot.results[0], serie: serie.results, pagine: pagine.results, fonti: fonti.results, dettagli: dettagli.results, letture: letture.results[0], confronto: prima.results[0], inizioDettagli: nuovi.results[0].inizio });
}
