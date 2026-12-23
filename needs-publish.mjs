const HOUR = 60 * 60_000;
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Helsinki" });

// Sivu julkaistaan, kun otteluissa on muutoksia. Lisäksi hakuaika päivitetään
// pelipäivinä joka ajolla ja muulloin noin tunnin välein, jotta sivulta näkee,
// että haku toimii.
export function needsPublish(previous, series, now = new Date()) {
  if (!previous) return true;
  const { fetchedAt, stale, ...published } = previous;
  if (JSON.stringify(published) !== JSON.stringify(series)) return true;
  if (series.games.some((g) => g.date === day.format(now))) return true;
  return now - new Date(fetchedAt) > HOUR - 5 * 60_000;
}
