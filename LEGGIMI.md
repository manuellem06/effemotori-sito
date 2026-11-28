# Effemotori Telefriuli – nuovo sito

- `sito/` → il sito pronto da pubblicare (HTML statico, funziona su qualsiasi hosting)
- `contenuti/` → i dati: `indice.json` (elenco articoli), `articoli/<anno>.json` (testi), `config.json` (social, orari TV, video YouTube)
- `tools/` → script

## Comandi
| Cosa | Comando |
|---|---|
| Anteprima locale (http://localhost:8080) | `node tools/server.js` |
| Rigenerare il sito dopo una modifica | `node tools/genera-sito.js` |
| Aggiungere una notizia | `node tools/aggiungi-articolo.js nuovi/<cartella>` |
| Re-importare dal vecchio blogspot | `node tools/importa-blogspot.js` (usa i file in `raw/`) |

## Aggiungere una notizia
Crea una cartella in `nuovi/` con le foto e un file `articolo.txt`:

```
Titolo dell'articolo
Sport: rally
Data: 2026-11-27

Primo paragrafo...

Secondo paragrafo...
```
`Sport` e `Data` sono facoltativi (lo sport viene riconosciuto in automatico).
Sport ammessi: rally, salita, pista, moto-pista, kart, enduro, motocross, speedway, offroad, formula-driver, altro.
La prima foto in ordine alfabetico diventa la copertina.

## Sezioni e correzioni
Le sezioni sono in `tools/sport.js` (gruppi Auto / Moto / Altro in `tools/genera-sito.js`).
Un articolo può stare in più sezioni (la prima è quella principale).
Per correggere a mano un articolo finito nel posto sbagliato, aggiungilo a `contenuti/correzioni.json`:

```json
{ "2025-09-crugnola-domina-il-38-rally-piancavallo": ["rally", "storiche"] }
```
poi lancia `node tools/riclassifica.js` e `node tools/genera-sito.js`.
Sezioni: rally, storiche, salita, pista, formula-driver, kart, offroad, enduro, trial, motocross, speedway, moto-pista, eventi, tv, altro.

## Foto dell'archivio
Le foto del vecchio blog sono salvate in `sito/img/archivio/<anno>/` (scaricate con `node tools/scarica-foto.js`).
Il sito non dipende più dal blogspot.
⚠️ Non rilanciare `importa-blogspot.js`: riporterebbe i collegamenti alle foto su Google e cancellerebbe le notizie aggiunte dopo.

## Post Instagram nel riquadro social
Metti le immagini degli ultimi post in `sito/img/instagram/` chiamandole 01.jpg, 02.jpg… (01 = il più recente, massimo 6).
Facoltativo: in `contenuti/config.json` → `social.instagram.postLink` una lista con i link dei singoli post, nello stesso ordine.
Poi `node tools/genera-sito.js`. Senza immagini la griglia non compare.

## Sicurezza
- Intestazioni di sicurezza in `netlify.toml` (anche l'anteprima locale le usa). Se si aggiunge un servizio esterno
  (es. un nuovo sito di video o il pannello /admin), va aggiunto lì, altrimenti il browser lo blocca.
- Attivare la verifica in due passaggi su: Gmail, GitHub, Netlify e registrar del dominio (per tutti gli utenti).
- Dominio: rinnovo automatico e blocco del trasferimento attivi.

## Google e indirizzo del sito
- `contenuti/config.json` → `urlSito`: ORA è provvisorio (https://effemotori.netlify.app). Quando avete il dominio vero,
  cambiatelo lì e rigenerate: si aggiornano link canonici, anteprime social, sitemap.xml e robots.txt.
- Dopo la pubblicazione: registrare il sito su Google Search Console e inviare `/sitemap.xml`.
- Il carattere Saira è salvato in `sito/fonts/` (nessuna richiesta a Google Fonts).

## Pannello notizie (/admin)
- Pannello Sveltia CMS in `sito/admin/` (configurazione: `sito/admin/config.yml`).
- Ogni notizia è un file in `contenuti/notizie/*.md`, le foto vanno in `sito/img/notizie/`.
- A ogni salvataggio il pannello aggiorna GitHub e Netlify rigenera il sito (1–2 minuti).
- Guida per chi scrive le notizie: `GUIDA-PANNELLO.md`.
