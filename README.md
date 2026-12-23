# Sarjataulukko

Verkkosivu, joka laskee sarjataulukon Leijonien tulospalvelun otteluista ja päivittyy itsestään.

Julkinen sivu: https://mjoronen.github.io/sarjataulukko/

Taulukko on epävirallinen. Tiedot tulevat [Leijonien tulospalvelusta](https://tulospalvelu.leijonat.fi/).

## Miten se päivittyy

Windowsin ajastettu tehtävä "Sarjataulukko" ajaa skriptin `publish.mjs` joka aamu klo 8. Jos edellisen
haun jälkeen on ollut pelipäivä, skripti hakee ottelut tulospalvelusta ja julkaisee sivun GitHub
Pagesiin haaraan `gh-pages`. Muina päivinä se ei tee mitään. Jos kone on aamulla kiinni tai levossa,
päivitys tehdään, kun kone on taas käytössä.

- Tehtävän lisäys: `powershell -ExecutionPolicy Bypass -File ajasta.ps1`
- Tehtävän poisto: `Unregister-ScheduledTask -TaskName Sarjataulukko`
- Julkaisu käsin: `npm run julkaise`
- Julkaisut ja virheet näkyvät tiedostossa `publish.log`

## Omalla koneella

Vaatii Node.js:n (versio 20.11 tai uudempi), ei muita asennuksia. Paikallinen palvelin hakee tulokset
minuutin välein.

    npm start        # avaa sitten http://localhost:4120
    npm test

- `source.mjs` hakee ottelut tulospalvelusta
- `server.mjs` on paikallinen palvelin
- `publish.mjs` julkaisee sivun, `update-due.mjs` päättää milloin
- `public/standings.js` laskee taulukon (SJL:n kilpailusäännöt 2026–27, kohta 7.6)

## Toinen sarja

Vaihda `season` ja `subSerieId` tiedoston `source.mjs` alusta. Arvot ovat tulospalvelun
osoitteessa nimillä `season` ja `ssid`. Laskenta sopii vain sarjoihin, joissa ei pelata
jatkoaikaa. Jatkoaikasarjoissa pisteet jaetaan eri tavalla.
