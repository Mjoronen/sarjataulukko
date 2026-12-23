# Sarjataulukko

Verkkosivu, joka laskee sarjataulukon Leijonien tulospalvelun otteluista ja päivittyy itsestään.

Julkinen sivu: https://mjoronen.github.io/sarjataulukko/

Taulukko on epävirallinen. Tiedot tulevat [Leijonien tulospalvelusta](https://tulospalvelu.leijonat.fi/).

## Miten se päivittyy

GitHub Actions hakee ottelut noin 10 minuutin välein klo 7–24 ja julkaisee sivun GitHub Pagesiin
(`.github/workflows/update.yml`). GitHub voi viivästyttää ajoja. Päivityksen voi käynnistää myös
käsin Actions-välilehdeltä.

## Omalla koneella

Vaatii Node.js:n (versio 20 tai uudempi), ei muita asennuksia. Paikallinen palvelin hakee tulokset
minuutin välein.

    npm start        # avaa sitten http://localhost:4120
    npm test

- `source.mjs` hakee ottelut tulospalvelusta
- `server.mjs` on paikallinen palvelin
- `build.mjs` tekee julkaistavan sivun
- `public/standings.js` laskee taulukon (SJL:n kilpailusäännöt 2026–27, kohta 7.6)

## Toinen sarja

Vaihda `season` ja `subSerieId` tiedoston `source.mjs` alusta. Arvot ovat tulospalvelun
osoitteessa nimillä `season` ja `ssid`. Laskenta sopii vain sarjoihin, joissa ei pelata
jatkoaikaa. Jatkoaikasarjoissa pisteet jaetaan eri tavalla.
