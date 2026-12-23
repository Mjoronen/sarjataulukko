// Hakee ottelut ja julkaisee sivun GitHub Pagesiin (haara gh-pages), jos edellisen
// haun jälkeen on ollut pelipäivä. Valinta --nyt julkaisee heti.
// Windowsin ajastettu tehtävä ajaa tämän joka aamu, ks. ajasta.ps1.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fetchSeries, SERIES } from "./source.mjs";
import { updateDue } from "./update-due.mjs";

process.chdir(import.meta.dirname);

const PUBLISHED = "published.json"; // viimeksi julkaistu data
const LOG = "publish.log";
const ATTEMPTS = 5;
const RETRY_MS = 60_000;

async function log(message) {
  console.log(message);
  const old = existsSync(LOG) ? (await readFile(LOG, "utf8")).trimEnd().split("\n").slice(-499) : [];
  const time = new Date().toLocaleString("fi-FI", { timeZone: "Europe/Helsinki" });
  await writeFile(LOG, [...old, `${time} ${message}`].join("\n") + "\n");
}

function git(...args) {
  return execFileSync("git", args, {
    encoding: "utf8",
    windowsHide: true,
    timeout: 60_000,
    stdio: ["ignore", "pipe", "pipe"],
    // Ei kirjautumisikkunoita taustalla. Oma indeksi pitää työkansion koskemattomana.
    env: {
      ...process.env,
      GIT_TERMINAL_PROMPT: "0",
      GCM_INTERACTIVE: "never",
      GIT_INDEX_FILE: resolve(".git/pages-index"),
    },
  }).trim();
}

async function publish() {
  const series = await fetchSeries(SERIES);
  if (!series.teams.length || !series.games.length) throw new Error("Sarjasta ei löytynyt otteluita");

  const data = JSON.stringify({
    ...series,
    fetchedAt: new Date().toISOString(),
    stale: false,
    updates: "Sivu päivittyy pelipäivää seuraavana aamuna.",
  });
  await rm("dist", { recursive: true, force: true });
  await cp("public", "dist", { recursive: true });
  await writeFile("dist/data.json", data);
  await writeFile("dist/.nojekyll", "");

  // Haarassa gh-pages on aina vain yksi commit, joten repo ei kasva.
  git("--work-tree=dist", "add", "--all");
  const commit = git("commit-tree", git("write-tree"), "-m", "Julkaise sarjataulukko");
  git("push", "--force", "--quiet", "origin", `${commit}:refs/heads/gh-pages`);

  await writeFile(PUBLISHED, data);
  const played = series.games.filter((g) => g.status === "final").length;
  await log(`Julkaistu, ${played}/${series.games.length} ottelua pelattu`);
}

const previous = existsSync(PUBLISHED) ? JSON.parse(await readFile(PUBLISHED, "utf8")) : null;
if (process.argv.includes("--nyt") || updateDue(previous)) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await publish();
      break;
    } catch (err) {
      await log(`VIRHE: ${(err.stderr || err.message).trim()}`);
      // Lepotilasta herätessä verkko voi puuttua hetken. Jos tulospalvelu torjuu
      // haun (4xx), ei yritetä heti uudelleen.
      const refused = err.status >= 400 && err.status < 500;
      if (refused || attempt === ATTEMPTS) {
        process.exitCode = 1;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
    }
  }
}
