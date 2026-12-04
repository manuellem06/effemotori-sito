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

## Dove sta il sito (dal 4 dicembre 2026)
- **Sito**: Cloudflare Pages, progetto `effemotori-sito` (collegato a GitHub manuellem06/effemotori-sito, ramo main).
  Build: `node tools/genera-sito.js`, cartella pubblicata `sito`, variabile NODE_VERSION=22.
  Ogni modifica caricata su GitHub (anche dal pannello) ripubblica il sito in 1–2 minuti. Gratis: traffico illimitato, 500 pubblicazioni al mese.
- **Dominio** effemotori.net: registrato su Name.com (account dell'utente), scadenza 28/11/2027, rinnovo automatico su Name.com.
  Nameserver Cloudflare (kellen / naya .ns.cloudflare.com). www.effemotori.net rimanda a effemotori.net (regola Redirect su Cloudflare).
- **DNS** su Cloudflare: NON cancellare il record TXT `google-site-verification=…` (serve a Google Search Console).
- **Login del pannello**: Worker Cloudflare `sveltia-cms-auth` (sveltia-cms-auth.manuelangileri06.workers.dev) con i segreti
  GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, ALLOWED_DOMAINS; OAuth App su GitHub "Effemotori pannello" (callback …workers.dev/callback).
- Netlify non si usa più.

## Sicurezza
- Intestazioni di sicurezza in `sito/_headers` (Cloudflare). L'anteprima locale legge ancora `netlify.toml`: tenere i due file uguali.
  Le regole su cosa possono caricare le pagine (Content-Security-Policy) sono dentro ogni pagina (tools/genera-sito.js):
  se si aggiunge un servizio esterno (es. un nuovo sito di video) va aggiunto lì, altrimenti il browser lo blocca.
- Attivare la verifica in due passaggi su: Gmail, GitHub, Cloudflare e Name.com.
- Dominio: rinnovo automatico e blocco del trasferimento attivi su Name.com.

## Google
- Proprietà Google Search Console di tipo Dominio (effemotori.net), sitemap: https://effemotori.net/sitemap.xml
- Gli indirizzi delle pagine non hanno ".html" (es. /chi-siamo); i vecchi con .html rimandano ai nuovi.
- Il carattere Saira è salvato in `sito/fonts/` (nessuna richiesta a Google Fonts).

## Pannello notizie (/admin)
- Pannello Sveltia CMS in `sito/admin/` (configurazione: `sito/admin/config.yml`), su https://effemotori.net/admin
- Ogni notizia è un file in `contenuti/notizie/*.md`, le foto vanno in `sito/img/notizie/`.
- A ogni salvataggio il pannello aggiorna GitHub e Cloudflare rigenera il sito (1–2 minuti).
- Guida per chi scrive le notizie: `GUIDA-PANNELLO.md`.
