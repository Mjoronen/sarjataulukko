// Tekee julkaistavan sivun kansioon dist/ ja tallentaa ottelut tiedostoon results.json.
import { cp, rm, writeFile } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
import { fetchSeries, SERIES } from "./source.mjs";

async function fetchWithRetry(attempts = 3) {
  for (let i = 1; ; i += 1) {
    try {
      const series = await fetchSeries(SERIES);
      if (!series.teams.length || !series.games.length) throw new Error("Sarjasta ei löytynyt otteluita");
      return series;
    } catch (err) {
      if (i === attempts) throw err;
      console.error(`Yritys ${i} epäonnistui: ${err.message}`);
      await wait(5_000);
    }
  }
}

const series = await fetchWithRetry();
const data = { ...series, fetchedAt: new Date().toISOString(), stale: false };

await rm("dist", { recursive: true, force: true });
await cp("public", "dist", { recursive: true });
await writeFile("dist/data.json", JSON.stringify(data));
await writeFile("results.json", `${JSON.stringify(series, null, 1)}\n`);

const played = series.games.filter((g) => g.status === "final").length;
console.log(`${series.name}: ${played}/${series.games.length} ottelua pelattu`);
