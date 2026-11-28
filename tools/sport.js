// Sezioni del sito e classificazione automatica degli articoli.
// Ogni articolo ha una sezione principale (s) e può comparire anche in altre (g).
// Punti: parola chiave nel titolo = 6, nel testo = 1 (max 12).
// titolo: true -> la sezione viene assegnata solo se la parola chiave è nel titolo.
const SPORT = [
  { id: 'rally', nome: 'Rally', breve: 'Rally', re: /(?<!country |cross |sbf |sardegna )\brall(y|ye|ies|i)\b(?! ?harde?\b| raid)|rallisi|mitropa|\bIRC\b|navigat|prove? special|\bps ?\d|\bcir\b|ronde|master show|monza rally|challenge riviera|circuito dei campioni|\bwrc\b|\berc\b/gi },
  { id: 'storiche', nome: 'Auto storiche', breve: 'Storiche', re: /regolarit(à|a') classica|autostorich|colli goriziani historic|historic nordest|auto (storiche|d.epoca)|vetture (storiche|d.epoca)|d.epoca|concorso d.eleganza|mezzo mille|fiat 500|alfa tour|coppa d.oro delle dolomiti|mitteleuropean race|tour isontino classic|giro delle malghe|60 miglia del carso|old ?timer/gi },
  { id: 'salita', nome: 'Velocità in salita', breve: 'Salita', re: /cronoscalat|\bsalita|castelmonte|trieste[- ]opicina|verzegnis|chianzutan|alpe del nevegal|\bcivm\b|degasperi|christian merli|bondone|platak/gi },
  { id: 'formula-driver', nome: 'Formula Driver & Slalom', breve: 'Formula Driver', re: /formula driver|slalom|salom\b|autocross|gimkan|drift/gi },
  { id: 'pista', nome: 'Velocità in pista', breve: 'Pista', re: /autodrom|circuito di|\bgt\d?\b|gt days|endurance|porsche carrera|\btcr\b|f\.?\s?4\b|\bf2\b|formula (4|3|2|renault|regional|1|uno)|autodromo di monza|mugello|vallelunga|imola|grobnik|\bf1\b|eurov8|hypercar|red bull ring|trofeo twingo/gi },
  { id: 'moto-pista', nome: 'Moto in pista', breve: 'Moto pista', re: /superbike|\bsbk\b|motogp|moto ?gp|\bcivs?\b|supersport|minimoto|pocket ?bike|lucchinelli|road racing|misano|boxer cup|zolder|zeltweg|\bmoto ?[23]\b|panigale|sidecar|pista di tolmezzo|track ?day|250 stock|bayliss/gi },
  { id: 'kart', nome: 'Kart', breve: 'Kart', re: /\bkart|karting|rotax|\biame\b|\bx30\b|minikart/gi },
  { id: 'enduro', nome: 'Enduro', breve: 'Enduro', re: /enduro|regolarit(?!(à|a') (classica|autostorich))|\bmotorally|six days|\bisde\b|\be[123]\b|assoluti d.italia/gi },
  { id: 'trial', nome: 'Trial', breve: 'Trial', re: /\btrial\b|trialist|trial delle nazioni|toni bou/gi },
  { id: 'motocross', nome: 'Motocross', breve: 'Motocross', re: /motocross|\bmx ?[12]?\b|supercross|minicross|\bcross\b(?! country)|mx ?pro|sand ?x?treme|beach (motor )?race/gi },
  { id: 'speedway', nome: 'Speedway & Flat Track', breve: 'Speedway', re: /speedway|flat ?track|long ?track|dirt ?track|terenzano|ice ?racing/gi },
  { id: 'offroad', nome: 'Cross Country & Baja', breve: 'Cross Country', re: /\bbaja\b|rally raid|cross[- ]country|fuoristrad|\b4 ?x ?4\b|\bsxs\b|side ?by ?side|dakar|\bxcc\b|artugna race/gi },
  { id: 'eventi', nome: 'Eventi e raduni', breve: 'Eventi', titolo: true, re: /biker ?fest|motor ?fest|motorxmas|motor ?show|motocavalcata|motoconcentrazion|\bfest\b|expo\b|raduno|fiera|premiazion|motoslitt|\bquad\b|drag racing/gi },
  { id: 'tv', nome: 'Effemotori in TV', breve: 'In TV', titolo: true, re: /^a (telefriuli|effemotori)|a effemotori|su telefriuli|ospiti (a|di|in)|servizio di telefriuli|docufilm|nuova stagione di effemotori|effemotori,? (su|a) telefriuli|anno di effemotori|effemotori: \d/gi },
];
const ALTRO = { id: 'altro', nome: 'Altri motori', breve: 'Altro' };

function classifica(titolo, testo) {
  // Regole fisse: la scuderia SBF Rally Hard e la Formula Pista vanno in Formula Driver & Slalom
  if (/sbf rally ?harde?|rally ?harde?\b|formula pista/i.test(titolo + ' ' + testo.slice(0, 400))) {
    return { s: 'formula-driver', g: ['formula-driver'] };
  }
  // Ronde di Maniago / Ronde Maniaghese -> Formula Driver & Slalom
  if (/ronde (di )?maniag/i.test(titolo)) return { s: 'formula-driver', g: ['formula-driver'] };
  // Giro delle Malghe e Regolarità Città di Solesino -> Eventi e raduni
  if (/giro delle malghe|solesino/i.test(titolo)) return { s: 'eventi', g: ['eventi'] };
  // Bibione Sand Storm (gara di moto sulla sabbia) va in Enduro
  if (/sand ?storm/i.test(titolo + ' ' + testo.slice(0, 400))) {
    return { s: 'enduro', g: ['enduro'] };
  }
  const punti = [];
  for (const s of SPORT) {
    s.re.lastIndex = 0;
    const t = (titolo.match(s.re) || []).length;
    const b = s.titolo ? 0 : Math.min((testo.match(s.re) || []).length, 12);
    if (s.titolo && !t) continue;
    punti.push({ id: s.id, t, score: t * 6 + b });
  }
  punti.sort((a, b) => b.score - a.score);
  const best = punti[0];
  if (!best || best.score < 2) return { s: 'altro', g: ['altro'] };

  // Auto storiche = solo eventi d'epoca non agonistici: se c'è uno sport da gara
  // (rally storico, enduro d'epoca, salita storica...) l'articolo va in quello sport.
  const NON_GARA = ['storiche', 'eventi', 'tv'];
  const gara = punti.some(p => !NON_GARA.includes(p.id) && (p.t || p.score >= 4));
  const garaTitolo = punti.some(p => !NON_GARA.includes(p.id) && p.t);
  const storicheTitolo = punti.some(p => p.id === 'storiche' && p.t);
  if (gara && !(storicheTitolo && !garaTitolo)) {
    const i = punti.findIndex(p => p.id === 'storiche');
    if (i >= 0) punti.splice(i, 1);
  }
  if (!punti.length) return { s: 'altro', g: ['altro'] };
  // la TV nel titolo ha la precedenza come sezione principale
  const tv = punti.find(p => p.id === 'tv');
  const principale = tv ? 'tv' : (storicheTitolo && !garaTitolo) ? 'storiche' : punti[0].id;

  // una sola sezione per articolo: quella dell'etichetta.
  // (per mettere un articolo in più sezioni usare contenuti/correzioni.json)
  return { s: principale, g: [principale] };
}

module.exports = { SPORT, ALTRO, SEZIONI: [...SPORT, ALTRO], classifica };
