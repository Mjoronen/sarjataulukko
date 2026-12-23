// Hakee yhden sarjalohkon ottelut Leijonien tulospalvelusta ja karsii niistä
// sivun tarvitsemat tiedot.

// Vaihda sarja näistä: arvot näkyvät tulospalvelun osoitteessa (season ja ssid).
export const SERIES = {
  season: Number(process.env.SEASON ?? 2027),
  subSerieId: Number(process.env.SSID ?? 4120),
};

const BASE = "https://tulospalvelu.leijonat.fi";
const LOGOS = "https://d3lct1h2t2q714.cloudfront.net/transform/tulospalvelu/images/associations/weblogos/200x200/";

const ALL_GAMES = 3; // tulospalvelun "Kaikki ottelut" -valinta

async function getJson(path, params) {
  const url = `${BASE}${path}?${new URLSearchParams(params)}`;
  const res = await fetch(url, {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    throw Object.assign(new Error(`Tulospalvelu vastasi ${res.status} (${path})`), { status: res.status });
  }
  return res.json();
}

function toGame(g) {
  const hidden = Boolean(g.DeniedResults);
  // 0 = tulossa, 2 = päättynyt. Muut tilat: tulos ei ole vielä lopullinen.
  const status = g.GameStatus === 0 ? "upcoming" : g.GameStatus === 2 ? "final" : "live";
  return {
    id: g.GameID,
    date: g.GameDateDB,
    time: g.GameTime.slice(0, 5),
    home: g.HomeTeam,
    away: g.AwayTeam,
    homeGoals: status === "upcoming" || hidden ? null : g.HomeGoals,
    awayGoals: status === "upcoming" || hidden ? null : g.AwayGoals,
    status,
    rink: g.RinkName,
  };
}

export async function fetchSeries({ season, subSerieId }) {
  const [serie, groups] = await Promise.all([
    getJson("/serie/helpers/getsubserie", { season, subSerieId, teamid: 0 }),
    getJson("/helpers/getgames", {
      dwl: 0, season, subSerieId, teamid: 0, districtid: 0,
      gamedays: ALL_GAMES, dog: "", levelid: -1,
    }),
  ]);
  if (!Array.isArray(serie.teams) || !Array.isArray(groups)) {
    throw new Error("Tulospalvelun vastaus oli odottamatonta muotoa");
  }
  return {
    name: serie.subSerieName,
    season,
    sourceUrl: `${BASE}/serie?lang=fi&season=${season}&lid=${serie.levelId}&ssid=${subSerieId}`,
    teams: serie.teams.map((t) => ({ id: t.TeamID, name: t.TeamAbbrv, logo: LOGOS + t.TeamImg })),
    games: groups.flatMap((g) => g.Games).map(toGame),
  };
}
