// Hakee ottelut ja julkaisee sivun GitHub Pagesiin (haara gh-pages).
// Windowsin ajastettu tehtävä ajaa tämän, ks. ajasta.ps1.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { needsPublish } from "./needs-publish.mjs";
import { fetchSeries, SERIES } from "./source.mjs";

process.chdir(import.meta.dirname);

const PUBLISHED = "published.json"; // viimeksi julkaistu data
const LOG = "publish.log";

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

try {
  const series = await fetchSeries(SERIES);
  if (!series.teams.length || !series.games.length) throw new Error("Sarjasta ei löytynyt otteluita");

  const previous = existsSync(PUBLISHED) ? JSON.parse(await readFile(PUBLISHED, "utf8")) : null;
  if (needsPublish(previous, series)) {
    const data = JSON.stringify({ ...series, fetchedAt: new Date().toISOString(), stale: false });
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
} catch (err) {
  await log(`VIRHE: ${(err.stderr || err.message).trim()}`);
  process.exitCode = 1;
}
