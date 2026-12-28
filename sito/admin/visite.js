// Pulsante "Visite" dentro il pannello: apre i numeri delle visualizzazioni. Si vede solo dopo l'accesso.
const utente = () => { try { return JSON.parse(localStorage.getItem('sveltia-cms.user')); } catch { return null; } };
const locale = ['localhost', '127.0.0.1'].includes(location.hostname);
const dentro = () => locale || !!utente()?.token;
const num = n => (n || 0).toLocaleString('it-IT', { useGrouping: 'always' });
const el = (tag, cls, testo) => { const e = document.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e; };
const data = (g, o) => new Date(g + 'T12:00:00Z').toLocaleDateString('it-IT', { timeZone: 'UTC', ...o });
const FONTI = { facebook: 'Facebook', instagram: 'Instagram', google: 'Google', whatsapp: 'WhatsApp', diretto: 'Diretto, app e messaggi', sito: 'Da altre pagine del sito', altri: 'Altri siti' };
const PAGINE = { '/': 'Pagina iniziale', '/archivio': 'Archivio', '/video': 'Video', '/chi-siamo': 'Chi siamo', '/contatti': 'Contatti', '/calendario': 'Calendario gare' };
const DISPOSITIVI = { telefono: 'Telefono', computer: 'Computer', tablet: 'Tablet' };
const REGIONI = { 21: 'Piemonte', 23: "Valle d'Aosta", 25: 'Lombardia', 32: 'Trentino-Alto Adige', 34: 'Veneto', 36: 'Friuli-Venezia Giulia', 42: 'Liguria', 45: 'Emilia-Romagna', 52: 'Toscana', 55: 'Umbria', 57: 'Marche', 62: 'Lazio', 65: 'Abruzzo', 67: 'Molise', 72: 'Campania', 75: 'Puglia', 77: 'Basilicata', 78: 'Calabria', 82: 'Sicilia', 88: 'Sardegna' };
const paesi = new Intl.DisplayNames('it', { type: 'region' });
const luogo = v => v === '*' ? 'Altre zone' : v === '?' ? 'Non riconosciuta' : v === 'IT' ? 'Italia, regione non riconosciuta' : v.startsWith('IT-') ? REGIONI[v.slice(3)] || 'Italia' : paesi.of(v);
const NOSTRO = 'eff-non-contare';
const PERIODI = [[1, 'Oggi'], [7, '7 giorni'], [30, '30 giorni'], [365, '1 anno']];

document.head.append(Object.assign(el('style'), { textContent: `
@font-face{font-family:'Saira';font-style:normal;font-weight:100 900;font-stretch:50% 125%;font-display:swap;src:url(/fonts/saira-latin.woff2) format('woff2')}
@font-face{font-family:'Saira';font-style:italic;font-weight:100 900;font-stretch:50% 125%;font-display:swap;src:url(/fonts/saira-italic-latin.woff2) format('woff2')}
.vis-apri{position:fixed;z-index:2147483000;right:16px;bottom:72px;min-height:44px;padding:0 20px;border:0;border-radius:22px;background:#ff3d00;color:#0b0b0c;font:italic 800 16px Saira,system-ui,sans-serif;font-stretch:118%;box-shadow:0 3px 12px rgba(0,0,0,.35);cursor:pointer}
.vis-apri:hover{background:#ff5a26}.vis-apri[hidden]{display:none}
.vis{width:min(1080px,calc(100vw - 24px));max-width:none;height:calc(100dvh - 24px);max-height:none;padding:0;border:0;border-radius:10px;background:#efefec;color:#16161a;font:16px/1.45 Saira,system-ui,sans-serif;color-scheme:light}
.vis::backdrop{background:rgba(0,0,0,.7)}
.vis *{box-sizing:border-box}
.vis h2,.vis h3{font-stretch:118%;font-style:italic;font-weight:800;letter-spacing:-.01em;line-height:1.2}
.vis button{font:600 15px Saira,system-ui,sans-serif;cursor:pointer}
.vis header{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:20px;padding:12px 28px;background:#0b0b0c;color:#f2f2f2}
.vis header img{display:block;height:52px;width:auto}
.vis h2{flex:1;margin:0;font-size:22px}
.vis .chiudi{width:44px;height:44px;margin-right:-10px;border:0;border-radius:8px;background:none;color:#f2f2f2;font-size:30px;line-height:1}
.vis .chiudi:hover{background:#2a2a2e}
.vis .attesa{margin:0;padding:28px}
.vis .nero{padding:12px 28px 28px;background:#0b0b0c;color:#f2f2f2}
.vis .nero .nota,.vis .letto,.vis .assi,.vis dt{color:#a3a3aa}
.vis .nero>.nota{margin:0 0 12px}
.vis .per{display:flex;flex-wrap:wrap;gap:8px}
.vis .per button{min-height:44px;padding:0 16px;border:1px solid #4a4a50;border-radius:8px;background:none;color:#f2f2f2}
.vis .per button:hover{border-color:#a3a3aa}
.vis .per [aria-pressed=true]{background:#ff3d00;border-color:#ff3d00;color:#0b0b0c}
.vis .cima{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:20px 48px;margin:24px 0 28px}
.vis .grande b{display:block;font-size:76px;line-height:1;font-weight:800;font-style:italic;font-stretch:118%;letter-spacing:-.02em}
.vis .grande span{display:block;margin-top:6px}
.vis .conf{max-width:46ch;margin:4px 0 0;color:#a3a3aa;font-size:14px}.vis .conf strong{color:#f2f2f2;font-size:16px}
.vis .tot{display:flex;flex-wrap:wrap;gap:12px 36px;margin:0}
.vis .tot dt{font-size:14px}.vis .tot dd{margin:0;font-size:26px;font-weight:700}
.vis .graf{display:flex;align-items:flex-end;gap:2px;height:170px;border-bottom:1px solid #5c5c63}
.vis .graf div{position:relative;flex:1;height:100%;min-width:0}
.vis .graf i{position:absolute;left:0;right:0;bottom:0;max-width:44px;margin:auto;border-radius:4px 4px 0 0;background:#ff3d00}
.vis .nero .graf div:hover i{background:#f2f2f2}
.vis .assi{display:flex;justify-content:space-between;font-size:13px;margin-top:6px}
.vis .letto{min-height:22px;margin:0 0 8px;font-size:14px}
.vis .chiaro{padding:8px 28px 32px}
.vis .due{display:grid;grid-template-columns:1fr 1fr;gap:0 56px}
.vis section{min-width:0;padding-top:28px}
.vis h3{margin:0 0 10px;font-size:19px}
.vis .chiaro .letto,.vis .chiaro .assi,.vis .nota{color:#5c5c63}
.vis .chiaro .graf{height:120px;border-color:#8a8a90}.vis .chiaro .graf i{background:#d93300}.vis .chiaro .graf div:hover i{background:#16161a}
.vis .nota{margin:10px 0 0;font-size:14px}
.vis ol,.vis ul{list-style:none;margin:0;padding:0}
.vis li{padding:8px 0}
.vis li>div{display:flex;justify-content:space-between;gap:16px}
.vis li a{color:inherit;text-decoration:underline;text-decoration-color:#a3a3aa;text-underline-offset:3px;overflow-wrap:anywhere}.vis li a:hover{text-decoration-color:currentColor}
.vis li b{flex:none;font-variant-numeric:tabular-nums}.vis li small{color:#5c5c63;margin-right:10px;font-size:14px;font-weight:400}
.vis ol li>i{background:none}
.vis li>i{display:block;height:6px;margin-top:5px;border-radius:0 3px 3px 0;background:#dcdcd7}
.vis li>i::before{content:"";display:block;width:var(--q);height:100%;border-radius:inherit;background:#d93300}
.vis .cerca{width:100%;min-height:44px;margin:0 0 8px;padding:0 12px;border:1px solid #8a8a90;border-radius:8px;background:#fff;color:#16161a;font:16px Saira,system-ui,sans-serif}
.vis .nostro{display:flex;align-items:center;gap:10px;min-height:44px;margin-top:20px;cursor:pointer}.vis .nostro input{width:20px;height:20px;margin:0;accent-color:#16161a}
.vis :focus-visible,.vis-apri:focus-visible{outline:3px solid #4d8dff;outline-offset:2px}
@media(max-width:720px){.vis header{padding:8px 16px;gap:14px}.vis header img{height:38px}.vis h2{font-size:18px}.vis .nero{padding:12px 16px 24px}.vis .chiaro{padding:4px 16px 24px}.vis .due{grid-template-columns:1fr}.vis .grande b{font-size:60px}.vis .tot{gap:12px 28px}}` }));

const apri = el('button', 'vis-apri', 'Visite'); apri.type = 'button';
const box = el('dialog', 'vis'); box.setAttribute('aria-labelledby', 'vis-t');
const testa = el('header'), titolo = el('h2', '', 'Visualizzazioni'), logo = el('img'), x = el('button', 'chiudi', '×'), corpo = el('main');
titolo.id = 'vis-t'; x.type = 'button'; x.setAttribute('aria-label', 'Chiudi'); x.onclick = () => box.close();
logo.src = '/img/logo-effemotori-bianco.png'; logo.alt = 'Effemotori'; logo.width = 520; logo.height = 201;
testa.append(logo, titolo, x); box.append(testa, corpo); document.body.append(apri, box);
box.addEventListener('click', e => { if (e.target === box) box.close(); });
// il pannello usa scorciatoie da tastiera: qui dentro non devono scattare
box.addEventListener('keydown', e => e.stopPropagation());

let giorni = 30, titoli, richiesta = 0;
const caricaTitoli = () => titoli ??= fetch('/data/indice.json').then(r => r.json()).then(a => new Map(a.map(n => ['/articolo/' + n.id.normalize('NFC'), n.t]))).catch(() => { titoli = null; return new Map(); });
const nome = (p, t) => PAGINE[p] || t.get(p) || (p.startsWith('/sport/') ? 'Sezione ' + p.slice(7).replace(/-/g, ' ') : p.replace('/articolo/', '').replace(/-/g, ' '));

const ERRORI = {
  401: 'Per vedere i numeri devi prima entrare nel pannello con GitHub. Se sei già dentro, esci e rientra.',
  503: 'Il contatore non è ancora collegato al suo database su Cloudflare.',
};
async function carica() {
  const mia = ++richiesta;
  if (!corpo.childElementCount) corpo.append(el('p', 'attesa', 'Carico i numeri…'));
  try {
    const t = utente()?.token;
    const r = await fetch('/api/visite?giorni=' + giorni, { headers: t ? { Authorization: 'Bearer ' + t } : {} });
    if (!r.ok) throw new Error(ERRORI[r.status] || 'I numeri non si caricano. Riprova tra qualche minuto.');
    const [d, tt] = await Promise.all([r.json(), caricaTitoli()]);
    if (mia === richiesta) mostra(d, tt);
  } catch (e) {
    if (mia !== richiesta) return;
    corpo.replaceChildren(el('p', 'attesa', e instanceof TypeError || e instanceof SyntaxError ? 'I numeri non si caricano. Controlla la connessione e riprova.' : e.message));
  }
}
// righe: [testo, numero, link, scritta accanto al numero]
function lista(tag, righe, max) {
  const l = el(tag);
  righe.forEach(([testo, n, link, extra]) => {
    const li = el('li'), riga = el('div'), a = el(link ? 'a' : 'span', '', testo), b = el('b', '', num(n));
    if (link) { a.href = encodeURI(link); a.target = '_blank'; a.rel = 'noopener'; }
    if (extra) b.prepend(el('small', '', extra));
    li.style.setProperty('--q', Math.min(100, n / max * 100).toFixed(1) + '%');
    riga.append(a, b); li.append(riga, el('i')); l.append(li);
  });
  return l;
}
const somma = r => r.reduce((t, a) => t + a.n, 0);
const perc = (n, t) => t ? Math.min(100, Math.round(n / t * 100)) + '%' : '';
// elenco con le percentuali sul totale
const quote = (righe, nome) => { const t = somma(righe); return lista('ul', righe.map(r => [nome(r), r.n, null, perc(r.n, t)]), t); };
function sezione(titolo, ...pezzi) { const s = el('section'); s.append(el('h3', '', titolo), ...pezzi); return s; }
// colonne: v = [[chiave, numero]], dir = come si legge una colonna, etichette = scritte sotto
function colonne(v, dir, base, etichette) {
  const max = Math.max(...v.map(a => a[1]), 1), letto = el('p', 'letto', base), graf = el('div', 'graf'), assi = el('div', 'assi');
  graf.setAttribute('role', 'img'); graf.setAttribute('aria-label', base);
  v.forEach(([k, n]) => { const c = el('div'), i = el('i'); i.style.height = n ? Math.max(2, n / max * 100) + '%' : 0; c.append(i); c.onpointerenter = () => { letto.textContent = `${dir(k)}: ${num(n)}`; }; graf.append(c); });
  graf.onpointerleave = () => { letto.textContent = base; };
  assi.append(...etichette.map(t => el('span', '', t)));
  return [letto, graf, assi];
}
function scelta() {
  const l = el('label', 'nostro'), c = el('input'); c.type = 'checkbox'; c.checked = localStorage.getItem(NOSTRO) === '1';
  c.onchange = () => localStorage.setItem(NOSTRO, c.checked ? '1' : '0');
  l.append(c, 'Non contare le visite da questo dispositivo'); return l;
}
const lunga = g => data(g, { day: 'numeric', month: 'long', year: 'numeric' });
// giorni completi contro gli stessi giorni di prima; il primo giorno del contatore è parziale e non vale
function confronto(d) {
  if (d.giorni !== 7 && d.giorni !== 30) return null;
  const p = el('p', 'conf'), pronto = new Date(Date.parse(d.totali.inizio + 'T12:00:00Z') + (d.giorni * 2 + 1) * 864e5).toISOString().slice(0, 10);
  if (d.oggi < pronto) { p.textContent = `Il confronto con i ${d.giorni} giorni prima arriva dal ${lunga(pronto)}.`; return p; }
  const { ora, prima } = d.confronto;
  if (!prima) return null;
  const x = Math.round((ora - prima) / prima * 100);
  p.append(el('strong', '', x > 0 ? `▲ +${num(x)}%` : x < 0 ? `▼ −${num(-x)}%` : 'Stabile'), ` rispetto ai ${d.giorni} giorni prima (${num(ora)} contro ${num(prima)}, senza contare oggi)`);
  return p;
}
function mostra(d, tt) {
  const T = d.totali, nero = el('div', 'nero'), chiaro = el('div', 'chiaro'), per = el('div', 'per');
  PERIODI.forEach(([g, n]) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', g === d.giorni); b.onclick = async () => { giorni = g; await carica(); corpo.querySelector('.per [aria-pressed=true]')?.focus(); }; per.append(b); });
  const cima = el('div', 'cima'), grande = el('div', 'grande'), tot = el('dl', 'tot'), totale = somma(d.serie), conf = T.inizio && confronto(d);
  grande.append(el('b', '', num(totale)), el('span', '', `${totale === 1 ? 'visualizzazione' : 'visualizzazioni'} ${{ 1: 'oggi', 7: 'negli ultimi 7 giorni', 30: 'negli ultimi 30 giorni', 365: "nell'ultimo anno" }[d.giorni]}`));
  if (conf) grande.append(conf);
  [['Oggi', T.oggi], ['Ieri', T.ieri], ['Da sempre', T.sempre]].slice(d.giorni === 1 ? 1 : 0).forEach(([k, n]) => { const g = el('div'); g.append(el('dt', '', k), el('dd', '', num(n))); tot.append(g); });
  cima.append(grande, tot); nero.append(per, cima);
  if (locale) nero.prepend(el('p', 'nota', 'Anteprima sul computer: questi numeri sono inventati, servono solo per la prova.'));
  corpo.replaceChildren(nero, chiaro);
  if (!d.pagine.length) { chiaro.append(sezione(T.sempre ? 'Nessuna visualizzazione in questo periodo' : 'Il contatore è acceso', el('p', 'nota', T.sempre ? 'Prova con un periodo più lungo.' : 'Non è ancora stata contata nessuna visualizzazione.')), scelta()); return; }

  if (d.giorni > 1) {
    // un anno si raggruppa per mese, altrimenti una colonna al giorno (anche quelli a zero)
    const mesi = d.giorni > 31, m = new Map(), taglia = g => mesi ? g.slice(0, 7) : g;
    for (let t = Date.parse(d.da + 'T12:00:00Z'), f = Date.parse(d.oggi + 'T12:00:00Z'); t <= f; t += 864e5) m.set(taglia(new Date(t).toISOString().slice(0, 10)), 0);
    d.serie.forEach(s => m.set(taglia(s.giorno), (m.get(taglia(s.giorno)) || 0) + s.n));
    const v = [...m], max = Math.max(...v.map(a => a[1])), dir = g => mesi ? data(g + '-01', { month: 'long', year: 'numeric' }) : data(g, { weekday: 'long', day: 'numeric', month: 'long' });
    const corta = g => mesi ? data(g + '-01', { month: 'short', year: 'numeric' }) : data(g, { day: 'numeric', month: 'short' });
    nero.append(...colonne(v, dir, `${mesi ? 'Mese' : 'Giorno'} migliore: ${dir(v.find(a => a[1] === max)[0])}, ${num(max)}`, [corta(v[0][0]), corta(v.at(-1)[0])]));
  }

  const di = tipo => d.dettagli.filter(r => r.tipo === tipo), sx = el('div'), dx = el('div'), due = el('div', 'due'), ore = di('ora');
  sx.append(sezione('Da dove arrivano', quote(d.fonti, r => FONTI[r.fonte] || r.fonte)));
  if (ore.length) {
    const v = Array.from({ length: 24 }, (_, o) => [o, ore.find(r => +r.valore === o)?.n || 0]), max = Math.max(...v.map(a => a[1])), top = v.find(a => a[1] === max)[0];
    const dalle = o => `Dalle ${o} alle ${o + 1}`;
    dx.append(sezione('A che ora vi leggono', ...colonne(v, dalle, `Ora migliore: ${dalle(top).toLowerCase()}, ${num(max)}`, ['0', '6', '12', '18', '24'])));
    sx.append(sezione('Telefono o computer', quote(di('dispositivo'), r => DISPOSITIVI[r.valore] || r.valore)));
    const z = di('zona'), prime = z.slice(0, 8), resto = z.slice(8), it = somma(z.filter(r => r.valore.startsWith('IT')));
    if (resto.length) prime.push({ valore: '*', n: somma(resto) });
    dx.append(sezione('Da quale zona', el('p', 'letto', `Dall'Italia ${perc(it, somma(z))}`), quote(prime, r => luogo(r.valore)), el('p', 'nota', 'È indicativa: chi usa il telefono può risultare in un\'altra regione.')));
  }
  const L = d.letture;
  if (L?.aperte) sx.append(sezione('Quanto leggono le notizie', lista('ul', [['Notizie aperte', L.aperte], ['Rimasti almeno 10 secondi', L.restati, null, perc(L.restati, L.aperte)], ['Arrivati in fondo', L.finite, null, perc(L.finite, L.aperte)]], L.aperte)));
  due.append(sx, dx); chiaro.append(due);
  if (d.inizioDettagli > d.da || !d.inizioDettagli) chiaro.append(el('p', 'nota', d.inizioDettagli ? `Orari, telefono o computer, zona e lettura sono contati dal ${lunga(d.inizioDettagli)}.` : 'Orari, telefono o computer, zona e lettura compariranno con le prossime visite.'));

  const cerca = el('input', 'cerca'), posto = el('div'); cerca.type = 'search'; cerca.placeholder = 'Cerca una notizia'; cerca.setAttribute('aria-label', 'Cerca una notizia');
  // sotto le 5 aperture la percentuale non vuol dire niente
  const righe = d.pagine.map(p => [nome(p.pagina, tt), p.n, p.pagina, p.aperte >= 5 ? `${perc(p.finite, p.aperte)} in fondo` : '']);
  const aggiorna = () => {
    const q = cerca.value.trim().toLowerCase(), r = righe.filter(a => a[0].toLowerCase().includes(q)).slice(0, q ? 200 : 30);
    posto.replaceChildren(r.length ? lista('ol', r, righe[0][1]) : el('p', 'nota', 'Nessuna pagina con questo nome tra le più viste del periodo.'));
  };
  cerca.oninput = aggiorna; aggiorna();
  chiaro.append(sezione('Pagine più viste', cerca, posto, el('p', 'nota', `Contate dal ${lunga(T.inizio)}. Ogni apertura vale una visualizzazione, anche se è la stessa persona.`)), scelta());
}
apri.onclick = () => { corpo.replaceChildren(); box.showModal(); carica(); };
// nascosto anche mentre si scrive una notizia, per non coprire i campi
const controlla = () => {
  // chi entra nel pannello è della redazione: le sue visite non si contano, salvo scelta diversa
  if (dentro() && localStorage.getItem(NOSTRO) === null) localStorage.setItem(NOSTRO, '1');
  apri.hidden = !dentro() || /\/(new|entries)(\/|$|\?)/.test(location.hash); };
controlla(); setInterval(controlla, 1500); addEventListener('hashchange', controlla);
