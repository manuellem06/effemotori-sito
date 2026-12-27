// Pulsante "Visite" dentro il pannello: apre i numeri delle visualizzazioni. Si vede solo dopo l'accesso.
const utente = () => { try { return JSON.parse(localStorage.getItem('sveltia-cms.user')); } catch { return null; } };
const locale = ['localhost', '127.0.0.1'].includes(location.hostname);
const dentro = () => locale || !!utente()?.token;
const num = n => (n || 0).toLocaleString('it-IT', { useGrouping: 'always' });
const el = (tag, cls, testo) => { const e = document.createElement(tag); if (cls) e.className = cls; if (testo != null) e.textContent = testo; return e; };
const data = (g, o) => new Date(g + 'T12:00:00Z').toLocaleDateString('it-IT', { timeZone: 'UTC', ...o });
const FONTI = { facebook: 'Facebook', instagram: 'Instagram', google: 'Google', whatsapp: 'WhatsApp', diretto: 'Diretto, app e messaggi', sito: 'Da altre pagine del sito', altri: 'Altri siti' };
const PAGINE = { '/': 'Pagina iniziale', '/archivio': 'Archivio', '/video': 'Video', '/chi-siamo': 'Chi siamo', '/contatti': 'Contatti', '/calendario': 'Calendario gare' };
const NOSTRO = 'eff-non-contare';
const PERIODI = [[1, 'Oggi'], [7, '7 giorni'], [30, '30 giorni'], [365, '1 anno']];

document.head.append(Object.assign(el('style'), { textContent: `
.vis-apri{position:fixed;z-index:2147483000;right:16px;bottom:72px;min-height:44px;padding:0 18px;border:0;border-radius:22px;background:#ff3d00;color:#0b0b0c;font:700 15px system-ui,sans-serif;box-shadow:0 3px 12px rgba(0,0,0,.35);cursor:pointer}
.vis-apri:hover{background:#ff5a26}.vis-apri[hidden]{display:none}
.vis{width:min(980px,calc(100vw - 24px));max-width:none;height:calc(100dvh - 24px);max-height:none;padding:0;border:0;border-radius:10px;background:#fff;color:#17171a;font:16px/1.45 system-ui,sans-serif}
.vis::backdrop{background:rgba(0,0,0,.6)}
.vis *{box-sizing:border-box}
.vis header{position:sticky;top:0;z-index:1;display:flex;align-items:center;justify-content:space-between;padding:12px 24px;background:#fff;border-bottom:1px solid #ddd}
.vis h2{margin:0;font-size:22px}.vis h3{margin:32px 0 12px;font-size:17px}
.vis button{font:600 15px system-ui,sans-serif;cursor:pointer}
.vis .chiudi{width:44px;height:44px;margin-right:-10px;border:0;background:none;color:#17171a;font-size:28px;line-height:1}
.vis main{padding:20px 24px 32px}
.vis .tot{display:grid;grid-template-columns:repeat(5,1fr);gap:16px;margin:0 0 24px}
.vis .tot dt{color:#5c5c63;font-size:14px}.vis .tot dd{margin:0;font-size:28px;font-weight:700;font-variant-numeric:tabular-nums}
.vis .nostro{display:flex;align-items:center;gap:10px;min-height:44px;margin:-8px 0 16px;cursor:pointer}.vis .nostro input{width:20px;height:20px;margin:0;accent-color:#17171a}
.vis .per{display:flex;flex-wrap:wrap;gap:8px}
.vis .per button{min-height:40px;padding:0 14px;border:1px solid #c9c9ce;border-radius:8px;background:#fff;color:#17171a}
.vis .per [aria-pressed=true]{background:#17171a;border-color:#17171a;color:#fff}
.vis .graf{display:flex;align-items:flex-end;gap:2px;height:150px;border-bottom:1px solid #8a8a90}
.vis .graf div{position:relative;flex:1;height:100%;min-width:0}
.vis .graf i{position:absolute;left:0;right:0;bottom:0;max-width:44px;margin:auto;border-radius:3px 3px 0 0;background:#d63300}
.vis .graf div:hover i{background:#17171a}
.vis .assi{display:flex;justify-content:space-between;color:#5c5c63;font-size:13px;margin-top:6px}
.vis .letto{min-height:22px;margin:0 0 6px;color:#5c5c63;font-size:14px}
.vis ol,.vis ul{list-style:none;margin:0;padding:0}
.vis li{position:relative;display:flex;justify-content:space-between;gap:16px;padding:10px 0;border-top:1px solid #e6e6e6}
.vis li::before{content:"";position:absolute;left:0;bottom:0;height:3px;width:var(--q);background:#d63300}
.vis li a{color:inherit;overflow-wrap:anywhere}.vis li b{font-variant-numeric:tabular-nums}
.vis .cerca{width:100%;min-height:44px;margin:0 0 8px;padding:0 12px;border:1px solid #8a8a90;border-radius:8px;background:#fff;color:#17171a;font:16px system-ui,sans-serif}
.vis .nota{color:#5c5c63;font-size:14px}
.vis :focus-visible,.vis-apri:focus-visible{outline:3px solid #1a5fd0;outline-offset:2px}
@media(max-width:640px){.vis header{padding:8px 16px}.vis main{padding:16px}.vis .tot{grid-template-columns:1fr 1fr}}` }));

const apri = el('button', 'vis-apri', 'Visite'); apri.type = 'button';
const box = el('dialog', 'vis'); box.setAttribute('aria-labelledby', 'vis-t');
const testa = el('header'), titolo = el('h2', '', 'Visualizzazioni del sito'), x = el('button', 'chiudi', '×'), corpo = el('main');
titolo.id = 'vis-t'; x.type = 'button'; x.setAttribute('aria-label', 'Chiudi'); x.onclick = () => box.close();
testa.append(titolo, x); box.append(testa, corpo); document.body.append(apri, box);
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
  if (!corpo.childElementCount) corpo.append(el('p', 'nota', 'Carico i numeri…'));
  try {
    const t = utente()?.token;
    const r = await fetch('/api/visite?giorni=' + giorni, { headers: t ? { Authorization: 'Bearer ' + t } : {} });
    if (!r.ok) throw new Error(ERRORI[r.status] || 'I numeri non si caricano. Riprova tra qualche minuto.');
    const [d, tt] = await Promise.all([r.json(), caricaTitoli()]);
    if (mia === richiesta) mostra(d, tt);
  } catch (e) {
    if (mia !== richiesta) return;
    corpo.replaceChildren(el('p', '', e instanceof TypeError || e instanceof SyntaxError ? 'I numeri non si caricano. Controlla la connessione e riprova.' : e.message));
  }
}
function lista(tag, righe, max) {
  const l = el(tag);
  righe.forEach(([testo, n, link]) => {
    const li = el('li'), a = el(link ? 'a' : 'span', '', testo);
    if (link) { a.href = encodeURI(link); a.target = '_blank'; a.rel = 'noopener'; }
    li.style.setProperty('--q', (n / max * 100).toFixed(1) + '%');
    li.append(a, el('b', '', num(n))); l.append(li);
  });
  return l;
}
function scelta() {
  const l = el('label', 'nostro'), c = el('input'); c.type = 'checkbox'; c.checked = localStorage.getItem(NOSTRO) === '1';
  c.onchange = () => localStorage.setItem(NOSTRO, c.checked ? '1' : '0');
  l.append(c, 'Non contare le visite da questo dispositivo'); return l;
}
function mostra(d, tt) {
  const T = d.totali, tot = el('dl', 'tot');
  [['Oggi', T.oggi], ['Ieri', T.ieri], ['Ultimi 7 giorni', T.sette], ['Ultimi 30 giorni', T.trenta], ['Da sempre', T.sempre]].forEach(([k, n]) => { const g = el('div'); g.append(el('dt', '', k), el('dd', '', num(n))); tot.append(g); });
  const per = el('div', 'per');
  PERIODI.forEach(([g, n]) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('aria-pressed', g === d.giorni); b.onclick = async () => { giorni = g; await carica(); corpo.querySelector('.per [aria-pressed=true]')?.focus(); }; per.append(b); });
  corpo.replaceChildren(tot, scelta(), per);
  if (locale) corpo.prepend(el('p', 'nota', 'Anteprima sul computer: questi numeri sono inventati, servono solo per la prova.'));
  if (!d.pagine.length) { corpo.append(el('p', 'nota', T.sempre ? 'Nessuna visualizzazione in questo periodo.' : 'Il contatore è acceso, ma non è ancora stata contata nessuna visualizzazione.')); return; }

  if (d.giorni > 1) {
    // un anno si raggruppa per mese, altrimenti una colonna al giorno (anche quelli a zero)
    const mesi = d.giorni > 31, m = new Map(), taglia = g => mesi ? g.slice(0, 7) : g;
    for (let t = Date.parse(d.da + 'T12:00:00Z'), f = Date.parse(d.oggi + 'T12:00:00Z'); t <= f; t += 864e5) m.set(taglia(new Date(t).toISOString().slice(0, 10)), 0);
    d.serie.forEach(s => m.set(taglia(s.giorno), (m.get(taglia(s.giorno)) || 0) + s.n));
    const v = [...m], max = Math.max(...v.map(a => a[1])), dir = g => mesi ? data(g + '-01', { month: 'long', year: 'numeric' }) : data(g, { weekday: 'long', day: 'numeric', month: 'long' });
    const top = v.find(a => a[1] === max), base = `${mesi ? 'Mese' : 'Giorno'} migliore: ${dir(top[0])}, ${num(max)}`;
    const letto = el('p', 'letto', base), graf = el('div', 'graf'), assi = el('div', 'assi');
    graf.setAttribute('role', 'img'); graf.setAttribute('aria-label', base);
    v.forEach(([g, n]) => { const c = el('div'), i = el('i'); i.style.height = n ? Math.max(2, n / max * 100) + '%' : 0; c.append(i); c.onpointerenter = () => { letto.textContent = `${dir(g)}: ${num(n)}`; }; graf.append(c); });
    graf.onpointerleave = () => { letto.textContent = base; };
    const corta = g => mesi ? data(g + '-01', { month: 'short', year: 'numeric' }) : data(g, { day: 'numeric', month: 'short' });
    assi.append(el('span', '', corta(v[0][0])), el('span', '', corta(v.at(-1)[0])));
    corpo.append(el('h3', '', mesi ? 'Mese per mese' : 'Giorno per giorno'), letto, graf, assi);
  }
  corpo.append(el('h3', '', 'Da dove arrivano'), lista('ul', d.fonti.map(f => [FONTI[f.fonte] || f.fonte, f.n]), d.fonti[0].n));

  const cerca = el('input', 'cerca'), posto = el('div'); cerca.type = 'search'; cerca.placeholder = 'Cerca una notizia'; cerca.setAttribute('aria-label', 'Cerca una notizia');
  const righe = d.pagine.map(p => [nome(p.pagina, tt), p.n, p.pagina]);
  const aggiorna = () => {
    const q = cerca.value.trim().toLowerCase(), r = righe.filter(a => a[0].toLowerCase().includes(q)).slice(0, q ? 200 : 30);
    posto.replaceChildren(r.length ? lista('ol', r, righe[0][1]) : el('p', 'nota', 'Nessuna pagina con questo nome tra le più viste del periodo.'));
  };
  cerca.oninput = aggiorna; aggiorna();
  corpo.append(el('h3', '', 'Pagine più viste'), cerca, posto, el('p', 'nota', `Contate dal ${data(T.inizio, { day: 'numeric', month: 'long', year: 'numeric' })}. Ogni apertura vale una visualizzazione, anche se è la stessa persona.`));
}
apri.onclick = () => { corpo.replaceChildren(); box.showModal(); carica(); };
// nascosto anche mentre si scrive una notizia, per non coprire i campi
const controlla = () => {
  // chi entra nel pannello è della redazione: le sue visite non si contano, salvo scelta diversa
  if (dentro() && localStorage.getItem(NOSTRO) === null) localStorage.setItem(NOSTRO, '1');
  apri.hidden = !dentro() || /\/(new|entries)(\/|$|\?)/.test(location.hash); };
controlla(); setInterval(controlla, 1500); addEventListener('hashchange', controlla);
