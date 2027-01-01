// Genera il sito statico in sito/ a partire da contenuti/
// Uso: node tools/genera-sito.js
const fs = require('fs');
const path = require('path');
const misure = require('./misure');
const { SEZIONI, classifica } = require('./sport');
const notizie = require('./notizie');
const miniature = require('./miniature');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const C = path.join(ROOT, 'contenuti');
const OUT = path.join(ROOT, 'sito');
// versione di CSS e JS nell'indirizzo: quando cambiano, i browser scaricano subito quelli nuovi
const versione = file => crypto.createHash('md5').update(fs.readFileSync(path.join(OUT, file))).digest('hex').slice(0, 8);
const V_CSS = versione('css/style.css'), V_JS = versione('js/app.js');
const cfg = JSON.parse(fs.readFileSync(path.join(C, 'config.json'), 'utf8'));
// archivio importato dal vecchio blog + notizie scritte dal pannello /admin
const NUOVE = notizie.carica(C, classifica);
// a parità di data, la notizia pubblicata dal pannello più tardi va prima:
// l'ora è quella salvata dal pannello (campo nascosto "ora"); in mancanza, quella in cui
// il file è stato creato su GitHub (se la cronologia è disponibile)
const oraGit = (() => {
  const ore = {};
  try {
    const log = require('child_process').execSync('git -c core.quotepath=false log --diff-filter=A --format=@%ct --name-only -- contenuti/notizie', { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    let t = 0;
    for (const r of log.split(/\r?\n/)) {
      if (r.startsWith('@')) t = +r.slice(1);
      else if (r.endsWith('.md')) { const id = 'n-' + path.basename(r, '.md'); if (!(id in ore)) ore[id] = t; }
    }
  } catch { /* senza git: resta l'ordine per data */ }
  return id => ore[id] || (id.startsWith('n-') ? 9e9 : 0);
})();
const oraPubblicazione = a => (a.o ? a.o / 1000 : oraGit(a.id));
const indice = JSON.parse(fs.readFileSync(path.join(C, 'indice.json'), 'utf8'))
  .concat(NUOVE.voci)
  .sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : oraPubblicazione(b) - oraPubblicazione(a)));

// ordine delle sezioni nella barra degli sport e nel piè di pagina
const ORDINE = ['rally', 'enduro', 'salita', 'pista', 'motocross', 'offroad', 'speedway', 'kart', 'formula-driver', 'moto-pista', 'trial', 'storiche', 'eventi', 'tv', 'altro'];
const SPORT_ALL = [...SEZIONI].sort((x, y) => (ORDINE.indexOf(x.id) + 1 || 99) - (ORDINE.indexOf(y.id) + 1 || 99));
const GRUPPI = [
  { nome: 'Auto', ids: ['rally', 'storiche', 'salita', 'pista', 'formula-driver', 'kart', 'offroad'] },
  { nome: 'Moto', ids: ['enduro', 'trial', 'motocross', 'speedway', 'moto-pista'] },
  { nome: 'Altro', ids: ['eventi', 'tv', 'altro'] },
];
const tags = a => a.g || [a.s];
const nomeSport = id => (SPORT_ALL.find(s => s.id === id) || { nome: 'Motorsport' }).nome;
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const dataIt = d => `${+d.slice(8, 10)} ${MESI[+d.slice(5, 7) - 1]} ${d.slice(0, 4)}`;
// indirizzi senza .html (Cloudflare Pages li toglie con un redirect)
const senzaHtml = t => t.replace(/(?<=["'(>=]|effemotori\.net)(\/(?:articolo|sport)\/[^"'\s<>()?#]+?|\/(?:chi-siamo|video|archivio|contatti|trasmissione))\.html(?=["'\s<>()?#]|$)/g, '$1');
const write = (rel, html) => { if (/\.(html|xml)$/.test(rel)) html = senzaHtml(html); const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); };

// ---------- icone social ----------
const ICON = {
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.7 1.3-3.7 3.8v2.4H8v3h2.6V21h2.9z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 7.3A4.7 4.7 0 1 0 12 16.7 4.7 4.7 0 0 0 12 7.3zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM21 8.1c-.1-1.5-.4-2.8-1.5-3.9S17.1 2.8 15.6 2.7C14.1 2.6 9.9 2.6 8.4 2.7 6.9 2.8 5.6 3.1 4.5 4.2S3.1 6.6 3 8.1c-.1 1.5-.1 5.7 0 7.2.1 1.5.4 2.8 1.5 3.9s2.4 1.4 3.9 1.5c1.5.1 5.7.1 7.2 0 1.5-.1 2.8-.4 3.9-1.5s1.4-2.4 1.5-3.9c.1-1.5.1-5.7 0-7.2zm-2 9.1a3 3 0 0 1-1.7 1.7c-1.2.5-4 .4-5.3.4s-4.1.1-5.3-.4a3 3 0 0 1-1.7-1.7c-.5-1.2-.4-4-.4-5.3s-.1-4.1.4-5.3A3 3 0 0 1 6.7 5c1.2-.5 4-.4 5.3-.4s4.1-.1 5.3.4A3 3 0 0 1 19 6.7c.5 1.2.4 4 .4 5.3s.1 4.1-.4 5.2z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 7.2a2.8 2.8 0 0 0-2-2C18.3 4.7 12 4.7 12 4.7s-6.3 0-8 .5a2.8 2.8 0 0 0-2 2C1.6 8.9 1.6 12 1.6 12s0 3.1.4 4.8a2.8 2.8 0 0 0 2 2c1.7.5 8 .5 8 .5s6.3 0 8-.5a2.8 2.8 0 0 0 2-2c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM9.9 15.1V8.9l5.4 3.1-5.4 3.1z"/></svg>',
  tv: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 6h-7.6l3.3-3.3-.7-.7L12 5.9 8 2l-.7.7L10.6 6H3a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2zm0 13H3V8h18v11z"/></svg>',
  whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1l-.9 1.2c-.2.2-.3.2-.6.1a7.4 7.4 0 0 1-3.7-3.2c-.3-.5.3-.4.8-1.4.1-.2 0-.3 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6a1.1 1.1 0 0 0-.8.4 3.4 3.4 0 0 0-1 2.5 5.9 5.9 0 0 0 1.2 3.1 13.5 13.5 0 0 0 5.2 4.6c1.9.8 2.7.9 3.6.8a3.1 3.1 0 0 0 2-1.4 2.5 2.5 0 0 0 .2-1.4c-.1-.1-.3-.2-.6-.3zM12 21.8a9.8 9.8 0 0 1-5-1.4l-.4-.2-3.7 1 1-3.6-.2-.4A9.8 9.8 0 1 1 12 21.8zm8.4-18.2A11.8 11.8 0 0 0 1.8 17.9L.1 24l6.3-1.6a11.8 11.8 0 0 0 5.6 1.4A11.8 11.8 0 0 0 20.4 3.6z"/></svg>',
};

// ---------- layout ----------
// autore delle notizie (lo leggono Google e i social): la redazione, non una singola persona
const AUTORE = { '@type': 'Organization', name: 'Redazione Effemotori', url: 'https://effemotori.net/chi-siamo' };
// data e ora di pubblicazione complete: quella salvata dal pannello, altrimenti mezzogiorno del giorno
const dataOra = a => (a.o ? new Date(a.o).toISOString().replace(/\.\d{3}Z$/, 'Z') : `${a.d}T12:00:00+01:00`);

function head({ titolo, descrizione, immagine, url, tipo = 'website', datiStrutturati, robots = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1', extra = '' }) {
  const t = titolo ? `${titolo} | ${cfg.nome}` : `${cfg.nome} – ${cfg.sottotitolo}`;
  const img = immagine || `${cfg.urlSito}/img/logo-effemotori-telefriuli.jpg`;
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: https://i.ytimg.com https://*.bp.blogspot.com https://blogger.googleusercontent.com; frame-src https://www.youtube-nocookie.com https://www.youtube.com https://youtube.com; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'">
<title>${esc(t)}</title>
<meta name="description" content="${esc(descrizione || cfg.sottotitolo)}">
<meta name="robots" content="${robots}">
<meta property="og:type" content="${tipo}">
<meta property="og:title" content="${esc(titolo || cfg.nome)}">
<meta property="og:description" content="${esc(descrizione || cfg.sottotitolo)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:url" content="${esc(cfg.urlSito + (url || '/'))}">
<meta property="og:site_name" content="${esc(cfg.nome)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/img/favicon.png">
<link rel="canonical" href="${esc(cfg.urlSito + (url || '/'))}">
<link rel="alternate" type="application/rss+xml" title="${esc(cfg.nome)} – Ultime notizie" href="/feed.xml">${extra}
<link rel="preload" href="/fonts/saira-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/saira-italic-latin.woff2" as="font" type="font/woff2" crossorigin>
${datiStrutturati || ''}
<link rel="stylesheet" href="/css/style.css?v=${V_CSS}">
</head>
<body>`;
}

function header(attivo = '') {
  const s = cfg.social;
  const sportLinks = SPORT_ALL.map(x => `<a href="/sport/${x.id}.html"${attivo === x.id ? ' class="on"' : ''} title="${esc(x.nome)}">${esc(x.breve || x.nome)}</a>`).join('');
  return `
<div class="topbar">
  <div class="wrap topbar-in">
    <span class="onair"><span class="dot"></span> <span class="largo">In onda su</span> <b>Telefriuli</b> canale ${cfg.canale} <span class="largo">· ${cfg.orari.map(o => `${o.giorno.slice(0, 3)} ${o.ora}`).join(' · ')}</span><span class="stretto">· ${cfg.orari[0].giorno} ${cfg.orari[0].ora}</span></span>
    <span class="topsocial">
      <a href="${s.facebook.url}" target="_blank" rel="noopener" aria-label="Facebook">${ICON.facebook}</a>
      <a href="${s.instagram.url}" target="_blank" rel="noopener" aria-label="Instagram">${ICON.instagram}</a>
      <a href="${s.youtube.url}" target="_blank" rel="noopener" aria-label="YouTube">${ICON.youtube}</a>
    </span>
  </div>
</div>
<header class="site-header">
  <div class="wrap header-in">
    <a href="/" class="logo"><img src="/img/logo-effemotori-bianco.png" alt="Effemotori Telefriuli" width="156" height="60"></a>
    <button class="menu-btn" aria-label="Apri menu" aria-expanded="false"><span></span><span></span><span></span></button>
    <nav class="main-nav">
      <a href="/"${attivo === 'home' ? ' class="on"' : ''}>Home</a>
      <div class="dd">
        <button class="dd-btn${SPORT_ALL.some(x => x.id === attivo) ? ' on' : ''}">Motorsport <svg viewBox="0 0 10 6" width="10"><path d="M1 1l4 4 4-4" stroke="currentColor" stroke-width="1.6" fill="none"/></svg></button>
        <div class="dd-menu">${GRUPPI.map(gr => `<div class="dd-col"><span class="dd-title">${gr.nome}</span>${gr.ids.map(id => `<a href="/sport/${id}.html"${attivo === id ? ' class="on"' : ''}>${esc(nomeSport(id))}</a>`).join("")}</div>`).join("")}</div>
      </div>
      <a href="/chi-siamo.html"${attivo === 'trasmissione' ? ' class="on"' : ''}>Chi siamo</a>
      <a href="/video.html"${attivo === 'video' ? ' class="on"' : ''}>Video</a>
      <a href="/archivio.html"${attivo === 'archivio' ? ' class="on"' : ''}>Archivio</a>
      <a href="/contatti.html"${attivo === 'contatti' ? ' class="on"' : ''}>Contatti</a>
      <a href="${cfg.telefriuli}" target="_blank" rel="noopener" class="nav-cta">${ICON.tv} Guarda le puntate</a>
    </nav>
  </div>
  <div class="sport-strip"><div class="wrap">${sportLinks}</div></div>
</header>
<main>`;
}

function footer() {
  const s = cfg.social;
  const anno = new Date().getFullYear();
  return `
</main>
<footer class="site-footer dark cut-top"><span class="taglio alto"></span>
  <div class="wrap footer-grid">
    <div>
      <div class="footer-logo"><img src="/img/logo-effemotori-bianco.png" alt="Effemotori" loading="lazy"></div>
      <p>La trasmissione di Telefriuli dedicata al motorsport del Friuli Venezia Giulia: rally, enduro, motocross, speedway, kart, salita, pista e molto altro.</p>
    </div>
    <div>
      <h4>In onda su Telefriuli</h4>
      <ul class="orari">${cfg.orari.map(o => `<li><b>${o.giorno}</b> <span>${o.ora}</span></li>`).join('')}</ul>
      <a href="${cfg.telefriuli}" target="_blank" rel="noopener" class="btn btn-sm">Tutte le puntate →</a>
    </div>
    <div>
      <h4>Motorsport</h4>
      <ul class="flinks">${SPORT_ALL.map(x => `<li><a href="/sport/${x.id}.html">${esc(x.breve || x.nome)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h4>Seguici</h4>
      <p><a href="mailto:${cfg.email}">${cfg.email}</a><br><a href="/contatti.html">Invia un comunicato →</a></p>
      <div class="fsocial">
        <a href="${s.facebook.url}" target="_blank" rel="noopener">${ICON.facebook} Facebook</a>
        <a href="${s.instagram.url}" target="_blank" rel="noopener">${ICON.instagram} Instagram</a>
        <a href="${s.youtube.url}" target="_blank" rel="noopener">${ICON.youtube} YouTube</a>
      </div>
    </div>
  </div>
  <div class="wrap copy">© ${anno} Effemotori Telefriuli · Notizie di motorsport dal Friuli Venezia Giulia</div>
</footer>
<script src="/js/app.js?v=${V_JS}"></script>
</body>
</html>`;
}

// ---------- componenti ----------
const lettura = a => a.m ? `<span class="lettura">${a.m} min</span>` : '';
const imgOr = a => a.img || '/img/logo-effemotori-telefriuli.jpg';
// miniatura leggera per le anteprime (se esiste), altrimenti la foto originale
let MINI = new Map();
const mini = src => MINI.get(src) || src;
const imgMini = a => mini(imgOr(a));
const card = (a, cls = '') => `
<a class="card ${cls}" href="/articolo/${a.id}.html">
  <div class="card-img"><img src="${esc(cls === 'big' ? imgOr(a) : imgMini(a))}" alt="" loading="lazy"><span class="badge s-${a.s}">${esc(nomeSport(a.s))}</span></div>
  <div class="card-body"><div class="meta"><time>${dataIt(a.d)}</time>${lettura(a)}</div><h3>${esc(a.t)}</h3><p>${esc(a.x)}</p></div>
</a>`;

const sezioneTitolo = (t, link, linkTxt) => `<div class="sec-head"><h2>${t}</h2>${link ? `<a href="${link}">${linkTxt} →</a>` : ''}</div>`;

// Video: copertina cliccabile, il player YouTube si carica solo al clic
const videoCard = (v, cls = '') => `
<div class="vcard ${cls}" data-yt="${esc(v.youtubeId)}">
  <button class="vthumb" style="background-image:url('https://i.ytimg.com/vi/${esc(v.youtubeId)}/${cls === 'big' ? 'maxresdefault' : 'hqdefault'}.jpg'),url('https://i.ytimg.com/vi/${esc(v.youtubeId)}/hqdefault.jpg')" aria-label="Guarda ${esc(v.titolo)}"><span class="play">${ICON.youtube}</span>${v.etichetta ? `<span class="vtag">${esc(v.etichetta)}</span>` : ''}</button>
  <div class="vtxt">${v.data ? `<time>${dataIt(v.data)}</time>` : ''}<h3>${esc(v.titolo)}</h3>${v.descrizione ? `<p>${esc(v.descrizione)}</p>` : ''}</div>
</div>`;

// Ultimi video dal canale (feed RSS di YouTube, con copia di riserva)
let YT = [];
async function caricaYoutube() {
  const cache = path.join(C, 'youtube.json');
  try {
    const xml = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${cfg.youtubeChannelId}`)).text();
    const voci = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m => ({
      id: (m[1].match(/<yt:videoId>([^<]+)/) || [])[1],
      titolo: ((m[1].match(/<title>([^<]+)/) || [])[1] || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'"),
      data: ((m[1].match(/<published>([^<]+)/) || [])[1] || '').slice(0, 10),
    })).filter(v => v.id);
    if (voci.length) { fs.writeFileSync(cache, JSON.stringify(voci, null, 1)); return voci; }
  } catch (e) { console.warn('YouTube non raggiungibile, uso la copia salvata'); }
  return fs.existsSync(cache) ? JSON.parse(fs.readFileSync(cache, 'utf8')) : [];
}

// Linea del tempo della trasmissione (foto in sito/img/storia/)
const TAPPE = [
  { anno: '2012', logo: '/img/storia/loghi/logo-2012.webp', foto: '/img/storia/2012.webp', titolo: 'Gli inizi in studio', testo: 'EffeMotori nasce negli studi di Telefriuli con Marco Angileri, dalla passione per il mondo dei motori e dalla volontà di raccontarne protagonisti, competizioni e retroscena. Accanto alla trasmissione televisiva prende vita anche il blog, uno spazio dedicato alle notizie e agli approfondimenti sul mondo delle due e quattro ruote.' },
  { anno: '2017', logo: '/img/storia/loghi/logo-2017.webp', foto: '/img/storia/2017.webp', titolo: 'Cresce il racconto', testo: 'Il progetto si consolida all’interno di Telefriuli. La trasmissione diventa uno spazio di approfondimento sul motorsport, con interviste, ospiti, notizie e racconti delle principali competizioni. Il rapporto diretto con piloti, team e protagonisti del settore diventa sempre più centrale.' },
  { anno: '2025', logo: '/img/storia/loghi/logo-2025.webp', foto: '/img/storia/2025.webp', titolo: 'Telefriuli HD', testo: 'Con Telefriuli HD, EffeMotori prosegue il proprio percorso televisivo, continuando a raccontare il motorsport attraverso le voci dei suoi protagonisti e le immagini delle competizioni. Parallelamente, il progetto amplia la propria presenza sul digitale, investendo nella produzione video e nei contenuti per il web.' },
];
const lineaTempo = () => `<div class="timeline">${TAPPE.map(t => `
  <figure class="tappa">
    ${t.logo ? `<img class="tappa-logo" src="${t.logo}" alt="Logo EffeMotori ${t.anno}" loading="lazy">` : ''}
    <button class="tappa-img" aria-label="Ingrandisci la foto del ${t.anno}"><img src="${t.foto}" alt="EffeMotori su Telefriuli nel ${t.anno}" loading="lazy"></button>
    <figcaption><span class="tappa-anno">${t.anno}</span><b>${t.titolo}</b><span>${t.testo}</span></figcaption>
  </figure>`).join('')}</div>`;

// "Dal 2025 a oggi": collage dei contenuti social e YouTube
const OGGI = [
  { cls: 'c-yt1', img: '/img/storia/yt-corso-marche-38.webp', tipo: 'Documentario', titolo: 'Corso Marche 38 – Direzione Safari', dato: '19 mila visualizzazioni su YouTube', link: 'https://www.youtube.com/watch?v=ingj4BPuL6o' },
  { cls: 'c-yt2', img: '/img/storia/yt-lucchinelli.webp', tipo: 'Intervista', titolo: 'Marco Lucchinelli – Una vita di corsa', dato: 'Oltre 2 milioni di visualizzazioni', link: 'https://www.youtube.com/watch?v=m4H2WDW5qmE' },
  { cls: 'c-r1', img: '/img/storia/reel-biasion.webp', tipo: 'Reel', titolo: 'Miki Biasion, campione del mondo rally 1988-89', dato: '216.172 visualizzazioni', link: cfg.social.instagram.url },
  { cls: 'c-r2', img: '/img/storia/reel-speedway.webp', tipo: 'Reel', titolo: 'Speedway a Terenzano', dato: '91.552 visualizzazioni', link: cfg.social.instagram.url },
];
const dal2025 = () => `<div class="oggi">
  <div class="oggi-txt">
    <span class="tappa-anno">Dal 2025 a oggi</span>
    <h3>Dalla TV ai social</h3>
    <p>Accanto alle puntate televisive, EffeMotori sviluppa una produzione sempre più orientata al digitale. YouTube, Instagram e Facebook diventano nuovi spazi per raccontare il motorsport con linguaggi e formati diversi: documentari, interviste, reportage, reel e aftermovie realizzati direttamente sui campi gara.</p>
    <p>Dalle interviste a campioni come Marco Lucchinelli e Miki Biasion ai documentari storici, come <i>Corso Marche 38 – Direzione Safari</i>, fino agli aftermovie e ai reportage dedicati alle competizioni, con immagini dai circuiti, dai paddock e a contatto diretto con piloti e team.</p>
    <p>Tra i progetti più significativi c’è <i>Corso Marche 38 – Direzione Safari</i>, un documentario dedicato agli uomini che hanno contribuito alla storia sportiva di Lancia e alla rinascita della Delta Safari.</p>
    <p>EffeMotori realizza inoltre aftermovie e reportage direttamente dalle competizioni, raccontando gare, paddock e protagonisti attraverso immagini e riprese video. Dai campionati internazionali agli appuntamenti del motorsport nazionale e locale, con contenuti pensati per trasmettere le emozioni delle corse anche a chi le segue attraverso il web.</p>
    <p>Alcuni contenuti hanno raggiunto numeri importanti: il reel dedicato a Marco Lucchinelli ha superato i <b>2 milioni di visualizzazioni</b>, contribuendo a portare il racconto di EffeMotori a un pubblico sempre più ampio.</p>
  </div>
  <div class="oggi-media">
    <img class="oggi-foto" src="/img/storia/studio-ospiti.webp" alt="Marco Angileri con gli ospiti nello studio di EffeMotori a Telefriuli" width="1170" height="792" loading="lazy">
    <div class="collage">${OGGI.map(c => `<a class="cl ${c.cls}" href="${c.link}" target="_blank" rel="noopener"><img src="${c.img}" alt="${esc(c.titolo)}" loading="lazy"><span class="cl-tag">${c.tipo}</span><span class="cl-info"><b>${esc(c.titolo)}</b><em>${c.dato}</em></span></a>`).join('')}</div>
  </div>
</div>`;

// Riquadro "Hai un evento da promuovere?" (testo della redazione)
const boxPromo = () => `<div class="promo dark">
  <span class="kicker">Visibilità</span>
  <h3>Hai un evento, una gara o un’iniziativa da promuovere?</h3>
  <p>EffeMotori racconta il mondo dei motori attraverso video, interviste e contenuti dedicati, in TV e sui social.</p>
  <p><b>Contattaci per dare visibilità al tuo progetto!</b></p>
  <a class="btn" href="/contatti.html">Contattaci</a>
</div>`;

// Riquadro profilo in stile Instagram + Facebook, YouTube, Telefriuli
const profiloInstagram = () => {
  const ig = cfg.social.instagram;
  // Post veri: le immagini messe in sito/img/instagram/ (le più recenti per prime, nome 01.jpg, 02.jpg…)
  // e, se si vuole, i link ai singoli post in config.json -> social.instagram.postLink
  const dir = path.join(OUT, 'img', 'instagram');
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(n => /.(jpe?g|png|webp)$/i.test(n)).sort().slice(0, 6) : [];
  const links = ig.postLink || [];
  const stat = (n, t) => n ? `<li><b>${esc(n)}</b> ${t}</li>` : '';
  return `<div class="igp">
  <div class="igp-top">
    <a class="igp-avatar" href="${ig.url}" target="_blank" rel="noopener" aria-label="Profilo Instagram"><span><img src="/img/logo-effemotori-bianco.png" alt="Effemotori"></span></a>
    <div class="igp-info">
      <div class="igp-row">
        <a class="igp-user" href="${ig.url}" target="_blank" rel="noopener">${esc(ig.utente)}</a>
        <a class="igp-follow" href="${ig.url}" target="_blank" rel="noopener">Segui</a>
        <a class="igp-msg" href="${ig.url}" target="_blank" rel="noopener">Messaggio</a>
      </div>
      <ul class="igp-stats">${stat(ig.post, 'post')}${stat(ig.follower, 'follower')}${stat(ig.seguiti, 'seguiti')}</ul>
      <div class="igp-bio"><b>${esc(ig.nome)}</b>${(ig.bio || []).map(r => `<span>${esc(r)}</span>`).join('')}</div>
    </div>
  </div>
  ${files.length ? `<div class="igp-grid">${files.map((n, k) => `<a href="${esc(links[k] || ig.url)}" target="_blank" rel="noopener"><img src="/img/instagram/${esc(n)}" alt="Post Instagram di Effemotori" loading="lazy"></a>`).join('')}</div>` : ''}
  <a class="igp-cta" href="${ig.url}" target="_blank" rel="noopener">${ICON.instagram} Guarda il profilo su Instagram</a>
</div>`;
};

const bloccoSocial = () => {
  const s = cfg.social;
  return `<section class="social-band"><div class="wrap">
  ${sezioneTitolo('Seguici sui social')}
  <div class="social-wrap">
    ${profiloInstagram()}
    <div class="social-side">
      <a class="sbox fb" href="${s.facebook.url}" target="_blank" rel="noopener">${ICON.facebook}<div><b>Facebook</b><span>${s.facebook.follower} follower</span></div><em>Segui la pagina →</em></a>
      <a class="sbox yt" href="${s.youtube.url}" target="_blank" rel="noopener">${ICON.youtube}<div><b>YouTube</b><span>Documentari, interviste, servizi</span></div><em>Iscriviti →</em></a>
      <a class="sbox tf" href="${cfg.telefriuli}" target="_blank" rel="noopener">${ICON.tv}<div><b>Telefriuli</b><span>Le puntate con gli ospiti</span></div><em>Guarda →</em></a>
    </div>
  </div></div></section>`;
};

const bandaTv = (alto = false) => `<section class="tv-band dark cut-bottom${alto ? ' cut-top' : ''}"><span class="taglio basso"></span>${alto ? '<span class="taglio alto"></span>' : ''}<div class="wrap tv-in">
  <div class="tv-text">
    <span class="kicker">Ogni settimana su Telefriuli · canale ${cfg.canale}</span>
    <h2>Effemotori, la trasmissione</h2>
    <p>Due ospiti a puntata, tutti protagonisti del motorsport in regione: piloti, organizzatori, team manager, giovani talenti e campioni di esperienza. Dalle due alle quattro ruote, dalla pista allo sterrato.</p>
    <div class="tv-orari">${cfg.orari.map(o => `<div><b>${o.giorno}</b><span>${o.ora}</span><small>${o.tipo}</small></div>`).join('')}</div>
    <ul class="tv-info">
      <li><span class="tv-ch">${cfg.canale}</span><div><b>Telefriuli, canale ${cfg.canale}</b><small>del digitale terrestre in Friuli Venezia Giulia</small></div></li>
      <li><span class="tv-ch">HD</span><div><b>In alta definizione</b><small>sulla principale emittente privata del Friuli Venezia Giulia</small></div></li>
      <li><span class="tv-ch">${ICON.tv}</span><div><b>Puntate on demand</b><small>da rivedere quando vuoi su telefriuli.it</small></div></li>
    </ul>
    <a href="${cfg.telefriuli}" target="_blank" rel="noopener" class="btn">${ICON.tv} Guarda le puntate su Telefriuli</a>
  </div>
  <div class="tv-logo"><div class="logo-anim"><img class="la-base" src="/img/logo-bianco-senza-ingranaggio.png" alt="Effemotori" loading="lazy"><img class="la-gear" src="/img/ingranaggio-bianco.png" alt="" aria-hidden="true" loading="lazy" style="left:56.964%;top:60.498%;width:16.2%"></div><div class="tv-ora">Canale <b>${cfg.canale}</b> · Sabato <b>20:00</b></div></div>
</div></section>`;

// ---------- HOME ----------
function home() {
  const slide = indice.slice(0, 5);
  const ultimi = indice.slice(5, 14);
  const conta = {}, ultimaFoto = {};
  indice.forEach(a => tags(a).forEach(x => {
    conta[x] = (conta[x] || 0) + 1;
    if (!ultimaFoto[x] && a.img) ultimaFoto[x] = a.img;
  }));
  const [vPrimo, ...vAltri] = cfg.video;
  const daCanale = YT.filter(v => !cfg.video.some(f => f.youtubeId === v.id)).slice(0, 4);
  const org = { '@context': 'https://schema.org', '@type': 'NewsMediaOrganization', name: cfg.nome, url: cfg.urlSito, logo: cfg.urlSito + '/img/logo-effemotori.png', email: cfg.email, sameAs: [cfg.social.facebook.url, cfg.social.instagram.url, cfg.social.youtube.url, cfg.telefriuli] };
  return head({ url: '/', datiStrutturati: `<script type="application/ld+json">${JSON.stringify(org)}</script>` }) + header('home') + `
<section class="slider dark cut-bottom" aria-label="Notizie in evidenza"><span class="taglio basso"></span>
  <div class="sl-stage">${slide.map((a, i) => `
  <a class="slide${i === 0 ? ' on' : ''}"${forma(a)} href="/articolo/${a.id}.html">
    <img class="sl-img" src="${esc(fotoGrande(a))}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}>
    <div class="slide-txt wrap"><span class="badge s-${a.s}">${esc(nomeSport(a.s))}</span><h1>${esc(a.t)}</h1><p>${esc(a.x)}</p><time>${dataIt(a.d)}</time></div>
  </a>`).join('')}
  <div class="sl-arrows"><button class="sl-prev" aria-label="Notizia precedente"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="sl-next" aria-label="Notizia successiva"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>
  <div class="sl-dots wrap">${slide.map((a, i) => `<button class="${i === 0 ? 'on' : ''}" aria-label="Notizia ${i + 1}"><span></span><img src="${esc(imgMini(a))}" alt="" loading="lazy"><em>${esc(a.t)}</em></button>`).join('')}</div>
</section>

<section class="wrap sec">
  ${sezioneTitolo('Ultime notizie', '/archivio.html', 'Tutto l’archivio')}
  <div class="news-grid">${card(ultimi[0], 'big')}${ultimi.slice(1).map(a => card(a)).join('')}</div>
</section>

<section class="sport-band dark cut-top"><span class="taglio alto"></span><div class="wrap sec">
  ${sezioneTitolo('Scegli il tuo sport')}
  ${GRUPPI.map(gr => `<h3 class="grp">${gr.nome}</h3><div class="sport-grid">${gr.ids.map(id => `<a href="/sport/${id}.html" class="sport-tile s-${id}"${ultimaFoto[id] ? ` style="background-image:url('${esc(mini(ultimaFoto[id]))}')"` : ''}><b>${esc(nomeSport(id))}</b><span>${conta[id] || 0} articoli</span></a>`).join('')}</div>`).join('')}
</div></section>

<section class="video-band dark"><div class="wrap sec">
  ${sezioneTitolo('Produzioni Effemotori', '/video.html', 'Tutti i video')}
  <div class="vfeat">
    ${videoCard(vPrimo, 'big')}
    <div class="vside">${vAltri.map(v => videoCard(v)).join('')}</div>
  </div>
  ${daCanale.length ? `<h3 class="grp">Ultimi dal canale YouTube</h3><div class="vgrid g4">${daCanale.map(v => videoCard({ titolo: v.titolo, youtubeId: v.id, data: v.data })).join('')}</div>` : ''}
  <div class="more-wrap"><a class="btn" href="${cfg.social.youtube.url}" target="_blank" rel="noopener">${ICON.youtube} Iscriviti al canale</a></div>
</div></section>

${bandaTv()}

<section class="wrap sec storia-home">
  <div class="storia-txt">
    ${sezioneTitolo('La nostra storia', '/chi-siamo.html', 'Scopri di più')}
    <p>EffeMotori nasce su Telefriuli come trasmissione dedicata ai motori e al motorsport del Friuli Venezia Giulia. Già nel 2011 andava in onda ogni settimana, seguita da un pubblico fedele. In tutti questi anni ha raccontato gare, piloti, team e protagonisti delle due e quattro ruote. Con la conduzione di Marco Angileri è diventata un punto di riferimento per gli appassionati della regione. Oggi continua in TV e cresce sul web e sui social.</p>
  </div>
  <div class="storia-tl">${lineaTempo()}${dal2025()}</div>
</section>

${bloccoSocial()}
` + footer();
}

// ---------- PAGINA SPORT ----------
function paginaSport(s) {
  const lista = indice.filter(a => tags(a).includes(s.id));
  write(`data/sport-${s.id}.json`, JSON.stringify(lista));
  // foto fissa in testata, scelta per ogni sport (tools/foto-sport.js)
  const foto = `img/sport/${s.id}.webp`, haFoto = fs.existsSync(path.join(OUT, foto));
  return head({ titolo: s.nome, descrizione: `Tutte le notizie di ${s.nome} in Friuli Venezia Giulia`, url: `/sport/${s.id}.html` }) + header(s.id) + `
<section class="page-head dark cut-bottom s-${s.id}${haFoto ? ' con-foto' : ''}">${haFoto ? `<img class="ph-foto" src="/${foto}?v=${versione(foto)}" alt="" fetchpriority="high">` : ''}<span class="taglio basso"></span><div class="wrap"><span class="kicker">Motorsport FVG</span><h1>${esc(s.nome)}</h1><p>${lista.length} articoli dal 2012 a oggi</p></div></section>
<section class="wrap sec">
  <div class="filters"><input type="search" class="q" placeholder="Cerca in ${esc(s.nome)}… (pilota, gara, località)"><select class="anno"><option value="">Tutti gli anni</option></select></div>
  <div class="grid lista" data-src="/data/sport-${s.id}.json"></div>
  <div class="more-wrap"><button class="btn more">Carica altri articoli</button></div>
</section>` + footer();
}

// ---------- ARCHIVIO ----------
function archivio() {
  write('data/indice.json', JSON.stringify(indice));
  return head({ titolo: 'Archivio notizie', url: '/archivio.html' }) + header('archivio') + `
<section class="page-head dark cut-bottom"><span class="taglio basso"></span><div class="wrap"><span class="kicker">Dal 2012 a oggi</span><h1>Archivio notizie</h1><p>${indice.length} articoli sul motorsport in Friuli Venezia Giulia</p></div></section>
<section class="wrap sec">
  <div class="filters">
    <input type="search" class="q" placeholder="Cerca un pilota, una gara, una scuderia…">
    <select class="sport"><option value="">Tutti gli sport</option>${SPORT_ALL.map(x => `<option value="${x.id}">${esc(x.nome)}</option>`).join('')}</select>
    <select class="anno"><option value="">Tutti gli anni</option></select>
  </div>
  <div class="grid lista" data-src="/data/indice.json"></div>
  <div class="more-wrap"><button class="btn more">Carica altri articoli</button></div>
</section>` + footer();
}

// ---------- PAGINA NON TROVATA (404) ----------
// Cloudflare la mostra per ogni indirizzo che non esiste, con il codice 404:
// così Google non scambia gli indirizzi sbagliati per doppioni della home
function paginaNonTrovata() {
  return head({ titolo: 'Pagina non trovata', url: '/404', robots: 'noindex' }) + header() + `
<section class="page-head dark cut-bottom"><span class="taglio basso"></span><div class="wrap"><span class="kicker">Errore 404</span><h1>Pagina non trovata</h1><p>La pagina che cerchi non esiste o è stata spostata. Prova a cercarla nell’archivio.</p></div></section>
<section class="wrap sec">
  <form class="filters cerca-404" action="/archivio" method="get">
    <input type="search" name="q" placeholder="Cerca un pilota, una gara, una scuderia…" aria-label="Cerca nell’archivio">
    <button class="btn" type="submit">Cerca</button>
  </form>
  <p class="torna-home"><a class="btn" href="/">Torna alla home</a></p>
</section>
<section class="wrap sec">${sezioneTitolo('Ultime notizie', '/archivio.html', 'Tutto l’archivio')}<div class="grid g4">${indice.slice(0, 4).map(a => card(a)).join('')}</div></section>` + footer();
}

// ---------- TRASMISSIONE ----------
function trasmissione() {
  return head({ titolo: 'Chi siamo', descrizione: 'La storia di EffeMotori, la trasmissione di Telefriuli dedicata al motorsport del Friuli Venezia Giulia', url: '/chi-siamo.html' }) + header('trasmissione') + `
<section class="wrap sec prose storia-top">
  <span class="kicker">Chi siamo</span>
  <h1>La nostra storia</h1>
  <p>EffeMotori nasce come trasmissione televisiva di Telefriuli, dedicata al mondo dei motori e del motorsport, con particolare attenzione al territorio del Friuli Venezia Giulia. Già nel 2011 il programma era in onda settimanalmente e riscuoteva un importante seguito di pubblico.</p>
  <p>Nel corso degli anni ha raccontato gare, competizioni, piloti, team e protagonisti delle due e quattro ruote. Con la conduzione di Marco Angileri, è diventato un punto di riferimento per gli appassionati di motorsport regionali.</p>
  <p>Nel tempo si è evoluto, affiancando alla televisione una presenza sempre più forte sul web e sui social network.</p>
</section>
<section class="wrap sec timeline-sec">${lineaTempo()}${dal2025()}</section>
${bandaTv(true)}
${bloccoSocial()}` + footer();
}

// ---------- VIDEO ----------
function video() {
  const daCanale = YT.filter(v => !cfg.video.some(f => f.youtubeId === v.id));
  return head({ titolo: 'Video', url: '/video.html' }) + header('video') + `
<section class="page-head dark cut-bottom"><span class="taglio basso"></span><div class="wrap"><span class="kicker">YouTube</span><h1>Video</h1><p>Documentari, interviste e servizi firmati Effemotori</p></div></section>
<section class="video-band dark cut-bottom"><span class="taglio basso"></span><div class="wrap sec">
  ${sezioneTitolo('In evidenza')}
  <div class="vgrid">${cfg.video.map(v => videoCard(v)).join('')}</div>
  ${daCanale.length ? `${sezioneTitolo('Ultimi dal canale')}<div class="vgrid g4">${daCanale.map(v => videoCard({ titolo: v.titolo, youtubeId: v.id, data: v.data })).join('')}</div>` : ''}
  <div class="more-wrap"><a class="btn" href="${cfg.social.youtube.url}" target="_blank" rel="noopener">${ICON.youtube} Vai al canale YouTube</a></div>
</div></section>
<section class="wrap sec">
  <div class="cta-box"><div><h3>Le puntate settimanali con gli ospiti</h3><p>Le puntate in onda il sabato alle 20:00 sono disponibili sul sito di Telefriuli.</p></div><a class="btn" href="${cfg.telefriuli}" target="_blank" rel="noopener">${ICON.tv} Guarda su Telefriuli</a></div>
</section>` + footer();
}

// ---------- ARTICOLO ----------
const cacheAnni = {};
const contenuto = a => {
  if (NUOVE.html[a.id] !== undefined) return NUOVE.html[a.id];
  const anno = a.d.slice(0, 4);
  if (!cacheAnni[anno]) cacheAnni[anno] = JSON.parse(fs.readFileSync(path.join(C, 'articoli', `${anno}.json`), 'utf8'));
  return cacheAnni[anno][a.id] || '';
};

function articolo(a, i) {
  const html = contenuto(a);
  const url = `/articolo/${a.id}.html`;
  const correlati = indice.filter(x => x.s === a.s && x.id !== a.id);
  const pos = correlati.findIndex(x => x.d <= a.d);
  const vicini = correlati.slice(Math.max(0, pos - 1), Math.max(0, pos - 1) + 4);
  const prec = indice[i + 1], succ = indice[i - 1];
  const share = encodeURIComponent(cfg.urlSito + url);
  const fg = a.img ? fotoGrande(a) : null;
  const big = fg ? (/^https?:/.test(fg) ? fg : cfg.urlSito.replace(/\/$/, '') + fg) : null;
  // la prima foto diventa la copertina: la tolgo dal testo se è proprio all'inizio
  let corpo = html;
  const m0 = html.match(/^\s*(<p>\s*)?<img src="([^"]+)"[^>]*>/);
  const cover = m0 ? m0[2] : null;
  if (m0) corpo = html.replace(/<img src="[^"]+"[^>]*>/, '');
  // foto con descrizione (per Google Immagini): il titolo della notizia, numerato se le foto sono più d'una
  let nFoto = cover ? 1 : 0;
  corpo = corpo.replace(/<img\b[^>]*>/g, tag => /\balt="[^"]*[^"\s][^"]*"/.test(tag) ? tag
    : tag.replace(/\s+alt=("[^"]*"|'[^']*')?/i, '').replace(/^<img/, `<img alt="${esc(a.t)} – foto ${++nFoto}"`));
  const quando = dataOra(a);
  const ld = { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: a.t.slice(0, 110), datePublished: quando, dateModified: quando, image: big ? [big] : undefined, articleSection: nomeSport(a.s), inLanguage: 'it-IT', mainEntityOfPage: cfg.urlSito + url, author: AUTORE, publisher: { '@type': 'NewsMediaOrganization', name: cfg.nome, url: cfg.urlSito, logo: { '@type': 'ImageObject', url: cfg.urlSito + '/img/logo-effemotori.png' } } };
  return head({ titolo: a.t, descrizione: a.x, immagine: big, url, tipo: 'article', extra: `\n<meta property="article:published_time" content="${quando}">\n<meta property="article:section" content="${esc(nomeSport(a.s))}">\n<meta name="author" content="${AUTORE.name}">`, datiStrutturati: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` }) + header(a.s) + `
<article class="art">
  <header class="art-top dark"><div class="wrap art-head">
    <div class="badges">${tags(a).map(x => `<a href="/sport/${x}.html" class="badge s-${x}">${esc(nomeSport(x))}</a>`).join(" ")}</div>
    <h1>${esc(a.t)}</h1>
    <div class="art-meta"><time datetime="${quando}">${dataIt(a.d)}</time> · Redazione Effemotori · <span class="lettura-art">${a.m} min di lettura</span>
      <span class="share">
        <a href="https://www.facebook.com/sharer/sharer.php?u=${share}" target="_blank" rel="noopener" aria-label="Condividi su Facebook">${ICON.facebook}</a>
        <a href="https://wa.me/?text=${encodeURIComponent(a.t + ' ')}${share}" target="_blank" rel="noopener" aria-label="Condividi su WhatsApp">${ICON.whatsapp}</a>
      </span>
    </div>
  </div></header>
  ${cover ? `<figure class="wrap art-cover"><img src="${esc(cover)}" alt="${esc(a.t)}" fetchpriority="high"></figure>` : ''}
  <div class="wrap art-body">${corpo}</div>
  <div class="wrap art-nav">
    ${prec ? `<a href="/articolo/${prec.id}.html" class="prev"><small>← Articolo precedente</small>${esc(prec.t)}</a>` : '<span></span>'}
    ${succ ? `<a href="/articolo/${succ.id}.html" class="next"><small>Articolo successivo →</small>${esc(succ.t)}</a>` : '<span></span>'}
  </div>
</article>
${vicini.length ? `<section class="wrap sec">${sezioneTitolo('Altre notizie di ' + esc(nomeSport(a.s)), `/sport/${a.s}.html`, 'Vedi tutte')}<div class="grid g4">${vicini.map(x => card(x)).join('')}</div></section>` : ''}
` + footer();
}

// slider: larghezza/altezza della foto, così con quelle verticali il testo si allarga verso destra
function forma(a) {
  const f = fotoGrande(a), m = f && !/^https?:/.test(f) ? misure(path.join(OUT, decodeURI(f))) : null;
  return m ? `${m.w / m.h < 1.2 ? ' data-stretta' : ''} style="--forma:${(m.w / m.h).toFixed(3)}"` : '';
}

function fotoGrande(a) {
  const m = contenuto(a).match(/<img src="([^"]+)"/);
  return m ? m[1] : imgOr(a);
}

// ---------- CONTATTI ----------
function contatti() {
  const s = cfg.social;
  return head({ titolo: 'Contatti', url: '/contatti.html' }) + header('contatti') + `
<section class="page-head dark cut-bottom"><span class="taglio basso"></span><div class="wrap"><span class="kicker">Redazione</span><h1>Contatti</h1><p>Email, social e orari della trasmissione</p></div></section>
<section class="wrap sec">
  <div class="contatti3">
    <div class="ccol">
    <div class="cbox">
      <h3>Email</h3>
      <p>Scrivi alla redazione di EffeMotori.</p>
      <a class="btn mail" href="mailto:${cfg.email}">✉ ${cfg.email}</a>
    </div>
    <div class="cbox">
      <h3>Social</h3>
      <div class="csocial">
        <a class="fb" href="${s.facebook.url}" target="_blank" rel="noopener">${ICON.facebook} Facebook</a>
        <a class="ig" href="${s.instagram.url}" target="_blank" rel="noopener">${ICON.instagram} Instagram</a>
        <a class="yt" href="${s.youtube.url}" target="_blank" rel="noopener">${ICON.youtube} YouTube</a>
      </div>
    </div>
    </div>
    <div class="cbox dark">
      <h3>In TV su Telefriuli · canale ${cfg.canale}</h3>
      <ul class="orari">${cfg.orari.map(o => `<li><b>${o.giorno}</b> <span>${o.ora}</span> <small>${o.tipo}</small></li>`).join('')}</ul>
      <a class="btn" href="${cfg.telefriuli}" target="_blank" rel="noopener">${ICON.tv} Le puntate</a>
    </div>
  </div>
</section>` + footer();
}

// ---------- BUILD ----------
(async () => {
YT = await caricaYoutube();
MINI = await miniature.crea(OUT, indice.map(a => a.img).concat('/img/logo-effemotori-telefriuli.jpg'));
indice.forEach(a => { const k = imgOr(a); if (MINI.has(k)) a.mi = MINI.get(k); });
// tempo di lettura: circa 180 parole al minuto, arrotondato per eccesso
indice.forEach(a => {
  const parole = contenuto(a).replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;
  a.m = Math.max(1, Math.ceil(parole / 180));
});
fs.rmSync(path.join(OUT, 'articolo'), { recursive: true, force: true });
fs.rmSync(path.join(OUT, 'sport'), { recursive: true, force: true });
write('index.html', home());
SPORT_ALL.forEach(s => write(`sport/${s.id}.html`, paginaSport(s)));
write('archivio.html', archivio());
write('chi-siamo.html', trasmissione());
// il vecchio indirizzo porta alla nuova pagina
write('trasmissione.html', '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=/chi-siamo.html"><link rel="canonical" href="/chi-siamo.html"><title>Chi siamo</title><a href="/chi-siamo.html">Chi siamo</a>');
write('video.html', video());
write('contatti.html', contatti());
write('404.html', paginaNonTrovata());
indice.forEach((a, i) => write(`articolo/${a.id}.html`, articolo(a, i)));
// mappa del sito per Google e regole per i motori di ricerca
const base = cfg.urlSito.replace(/\/$/, '');
const oggi = new Date().toISOString().slice(0, 10);
const pagine = ['/', '/chi-siamo.html', '/video.html', '/archivio.html', '/contatti.html', ...SPORT_ALL.map(x => `/sport/${x.id}.html`)];
const righe = [
  ...pagine.map(p => `<url><loc>${base}${p}</loc><lastmod>${oggi}</lastmod></url>`),
  ...indice.map(a => `<url><loc>${base}/articolo/${a.id}.html</loc><lastmod>${dataOra(a)}</lastmod></url>`),
];
write('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + righe.join('\n') + '\n</urlset>\n');

// sitemap per Google Notizie: solo le notizie degli ultimi 2 giorni (regola di Google)
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const recenti = indice.filter(a => Date.now() - Date.parse(dataOra(a)) < 2 * 24 * 3600 * 1000).slice(0, 1000);
write('news-sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">\n' +
  recenti.map(a => `<url><loc>${base}/articolo/${a.id}.html</loc><news:news><news:publication><news:name>${xml(cfg.nome)}</news:name><news:language>it</news:language></news:publication><news:publication_date>${dataOra(a)}</news:publication_date><news:title>${xml(a.t)}</news:title></news:news></url>`).join('\n') +
  '\n</urlset>\n');

// feed RSS con le ultime 30 notizie (Google, app di notizie, lettori RSS)
const rfc = a => new Date(dataOra(a)).toUTCString();
const assoluto = src => (/^https?:/.test(src) ? src : base + src);
write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel>
<title>${xml(cfg.nome)}</title>
<link>${base}/</link>
<atom:link href="${base}/feed.xml" rel="self" type="application/rss+xml"/>
<description>${xml(cfg.sottotitolo)}</description>
<language>it-it</language>
<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${indice.slice(0, 30).map(a => `<item>
<title>${xml(a.t)}</title>
<link>${base}/articolo/${a.id}.html</link>
<guid isPermaLink="true">${base}/articolo/${a.id}.html</guid>
<pubDate>${rfc(a)}</pubDate>
<dc:creator>${AUTORE.name}</dc:creator>
<category>${xml(nomeSport(a.s))}</category>
<description>${xml(a.x || '')}</description>${a.img ? `\n<media:content url="${xml(assoluto(imgOr(a)))}" medium="image"/>` : ''}
</item>`).join('\n')}
</channel>
</rss>
`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin/\n\nSitemap: ${base}/sitemap.xml\nSitemap: ${base}/news-sitemap.xml\n`);
console.log(`Sito generato: ${indice.length} articoli, ${SPORT_ALL.length} sezioni sport.`);
})();
