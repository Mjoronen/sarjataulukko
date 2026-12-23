import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fetchSeries, SERIES } from "./source.mjs";

const PORT = Number(process.env.PORT ?? 4120);
const HOST = process.env.HOST ?? "127.0.0.1";
const MAX_AGE_MS = 60_000;

const FILES = {
  "/": ["index.html", "text/html; charset=utf-8"],
  "/style.css": ["style.css", "text/css; charset=utf-8"],
  "/app.js": ["app.js", "text/javascript; charset=utf-8"],
  "/standings.js": ["standings.js", "text/javascript; charset=utf-8"],
};

let latest = null; // viimeisin onnistunut haku
let checkedAt = 0;
let failed = false;
let pending = null;

// Hakee tulospalvelusta enintään kerran minuutissa, vaikka sivulla olisi monta
// katsojaa. Jos haku epäonnistuu, jaetaan viimeisin onnistunut data.
async function getSeries() {
  if (Date.now() - checkedAt > MAX_AGE_MS) {
    pending ??= fetchSeries(SERIES)
      .then((series) => {
        latest = { ...series, fetchedAt: new Date().toISOString() };
        failed = false;
      })
      .catch((err) => {
        failed = true;
        console.error(new Date().toISOString(), err.message);
      })
      .finally(() => {
        checkedAt = Date.now();
        pending = null;
      });
    await pending;
  }
  return latest && { ...latest, stale: failed };
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-cache");
  try {
    if (pathname === "/data.json") {
      const series = await getSeries();
      res.writeHead(series ? 200 : 502, { "Content-Type": "application/json; charset=utf-8" });
      return res.end(JSON.stringify(series ?? { error: "Tulospalveluun ei saatu yhteyttä" }));
    }
    const file = FILES[pathname];
    if (!file) return res.writeHead(404).end();
    const body = await readFile(new URL(`./public/${file[0]}`, import.meta.url));
    res.writeHead(200, { "Content-Type": file[1] }).end(body);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(PORT, HOST, () => {
  console.log(`Sarjataulukko: http://localhost:${PORT}`);
});
