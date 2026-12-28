// Menu mobile
const btn = document.querySelector('.menu-btn');
const nav = document.querySelector('.main-nav');
btn && btn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  btn.setAttribute('aria-expanded', open);
});
document.querySelectorAll('.dd-btn').forEach(b => b.addEventListener('click', e => {
  e.stopPropagation();
  b.parentElement.classList.toggle('open');
}));
document.addEventListener('click', () => document.querySelectorAll('.dd.open').forEach(d => {
  if (window.innerWidth > 860) d.classList.remove('open');
}));

// Liste articoli (pagine sport e archivio)
const lista = document.querySelector('.lista');
if (lista) {
  const NOMI = {};
  document.querySelectorAll('.sport-strip a').forEach(a => {
    NOMI[a.getAttribute('href').replace('/sport/', '').replace('.html', '')] = a.title || a.textContent;
  });
  const MESI = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  const dataIt = d => `${+d.slice(8,10)} ${MESI[+d.slice(5,7)-1]} ${d.slice(0,4)}`;
  const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const PER_PAGINA = 24;
  const q = document.querySelector('.q');
  const selAnno = document.querySelector('.anno');
  const selSport = document.querySelector('.filters .sport');
  const more = document.querySelector('.more');
  let tutti = [], filtrati = [], mostrati = 0;

  // filtri dall'indirizzo, es. archivio.html?q=merli
  const params = new URLSearchParams(location.search);

  const card = a => `<a class="card" href="/articolo/${a.id}">
    <div class="card-img"><img src="${esc(a.mi || a.img || '/img/logo-effemotori-telefriuli.jpg')}" alt="" loading="lazy"><span class="badge s-${a.s}">${esc(NOMI[a.s] || '')}</span></div>
    <div class="card-body"><div class="meta"><time>${dataIt(a.d)}</time>${a.m ? `<span class="lettura">${a.m} min</span>` : ''}</div><h3>${esc(a.t)}</h3><p>${esc(a.x)}</p></div></a>`;

  function mostra(reset) {
    if (reset) { lista.innerHTML = ''; mostrati = 0; }
    const pezzo = filtrati.slice(mostrati, mostrati + PER_PAGINA);
    lista.insertAdjacentHTML('beforeend', pezzo.map(card).join(''));
    mostrati += pezzo.length;
    if (!filtrati.length) lista.innerHTML = '<p class="empty">Nessun articolo trovato.</p>';
    more.style.display = mostrati < filtrati.length ? '' : 'none';
  }

  function filtra() {
    const t = q.value.trim() ? norm(q.value.trim()).split(/\s+/) : [];
    const anno = selAnno.value, sport = selSport ? selSport.value : '';
    filtrati = tutti.filter(a =>
      (!anno || a.d.startsWith(anno)) && (!sport || (a.g || [a.s]).includes(sport)) &&
      (!t.length || t.every(p => a._n.includes(p))));
    mostra(true);
  }

  fetch(lista.dataset.src).then(r => r.json()).then(dati => {
    tutti = dati.map(a => ({ ...a, _n: norm(a.t + ' ' + a.x) }));
    const anni = [...new Set(tutti.map(a => a.d.slice(0, 4)))];
    selAnno.insertAdjacentHTML('beforeend', anni.map(a => `<option>${a}</option>`).join(''));
    if (params.get('q')) q.value = params.get('q');
    if (params.get('sport') && selSport) selSport.value = params.get('sport');
    filtra();
  });
  let timer;
  q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(filtra, 200); });
  selAnno.addEventListener('change', filtra);
  selSport && selSport.addEventListener('change', filtra);
  more.addEventListener('click', () => mostra(false));
}

// Slider home
const slider = document.querySelector('.slider');
if (slider) {
  const slides = [...slider.querySelectorAll('.slide')];
  const dots = [...slider.querySelectorAll('.sl-dots button')];
  let cur = 0, timer;
  const vai = n => {
    cur = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('on', i === cur));
    dots.forEach((d, i) => { d.classList.toggle('on', i === cur); d.classList.toggle('done', i < cur); });
    // riavvia l'animazione della barra
    const sp = dots[cur].querySelector('span'); sp.style.display = 'none'; sp.offsetHeight; sp.style.display = '';
    clearTimeout(timer); timer = setTimeout(() => vai(cur + 1), 6000);
  };
  slider.querySelector('.sl-prev').addEventListener('click', () => vai(cur - 1));
  slider.querySelector('.sl-next').addEventListener('click', () => vai(cur + 1));
  dots.forEach((d, i) => d.addEventListener('click', () => vai(i)));
  let x0 = null;
  slider.addEventListener('touchstart', e => (x0 = e.touches[0].clientX), { passive: true });
  slider.addEventListener('touchend', e => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    if (Math.abs(dx) > 40) { e.preventDefault(); vai(cur + (dx < 0 ? 1 : -1)); }
    x0 = null;
  });
  vai(0);
}

// Video: carica il player YouTube solo al clic
document.querySelectorAll('.vcard[data-yt] .vthumb').forEach(b => b.addEventListener('click', () => {
  const id = b.closest('.vcard').dataset.yt;
  b.outerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="Video YouTube"></iframe>`;
}));

// Intestazione compatta quando si scorre
const onScroll = () => document.body.classList.toggle('scrolled', scrollY > 120);
addEventListener('scroll', onScroll, { passive: true }); onScroll();

// Foto degli articoli a schermo intero
document.querySelectorAll('.art-body img, .art-cover img').forEach(img => img.addEventListener('click', () => {
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.innerHTML = `<img src="${img.src}" alt="">`;
  lb.addEventListener('click', () => lb.remove());
  document.body.appendChild(lb);
}));
addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('.lightbox')?.remove(); });

// Foto della storia a schermo intero
document.querySelectorAll('.tappa-img').forEach(b => b.addEventListener('click', () => {
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.innerHTML = `<img src="${b.querySelector('img').src}" alt="">`;
  lb.addEventListener('click', () => lb.remove());
  document.body.appendChild(lb);
}));

// Contatore delle visualizzazioni: dice quale pagina è aperta, da quale sito si arriva e se la notizia viene letta (niente cookie)
(() => {
  if (document.querySelector('meta[name="robots"][content^="noindex"]')) return;
  // i dispositivi della redazione non si contano: segnati entrando nel pannello, oppure aprendo effemotori.net/?noncontare
  try {
    if (new URLSearchParams(location.search).has('noncontare')) {
      localStorage.setItem('eff-non-contare', '1');
      history.replaceState(null, '', location.pathname);
      alert('Fatto: le visite da questo dispositivo non vengono più contate.');
    }
    if (localStorage.getItem('eff-non-contare') === '1') return;
  } catch {}
  let fatto = false;
  const invia = d => fetch('/api/visite', { method: 'POST', body: JSON.stringify({ p: location.pathname, ...d }), keepalive: true }).catch(() => {});
  const conta = () => {
    if (fatto || document.visibilityState !== 'visible') return;
    fatto = true;
    let r = '';
    try { r = new URL(document.referrer).hostname; } catch {}
    if (!r && /[?&]fbclid=/.test(location.search)) r = 'facebook.com';
    invia({ r });
  };
  conta();
  document.addEventListener('visibilitychange', conta);
  // notizia letta: almeno 10 secondi sullo schermo e arrivati alla fine del testo
  const fine = document.querySelector('.art-nav');
  if (!fine) return;
  let secondi = 0, inFondo = false;
  const orologio = setInterval(() => {
    if (document.visibilityState !== 'visible') return;
    if (fine.getBoundingClientRect().top < innerHeight) inFondo = true;
    if (++secondi === 10) invia({ e: 'resta' });
    if (secondi >= 10 && inFondo) { invia({ e: 'fine' }); clearInterval(orologio); }
  }, 1000);
})();
