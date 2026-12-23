import { computeStandings } from "./standings.js";

const REFRESH_MS = 60_000;
const PREVIEW = 8; // montako ottelua listassa näkyy ennen "Näytä kaikki" -painiketta
const TZ = "Europe/Helsinki";
const FORM = { win: ["V", "voitto"], tie: ["T", "tasapeli"], loss: ["H", "häviö"] };

const $ = (id) => document.getElementById(id);
const clock = new Intl.DateTimeFormat("fi-FI", { timeZone: TZ, hour: "numeric", minute: "2-digit" });
const dayAtRink = new Intl.DateTimeFormat("fi-FI", { timeZone: TZ, day: "numeric", month: "numeric" });
const day = new Intl.DateTimeFormat("fi-FI", { timeZone: "UTC", weekday: "short", day: "numeric", month: "numeric" });
const isoDay = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ });
const ratio = new Intl.NumberFormat("fi-FI", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let series = null;
let rendered = "";
let team = Number(readStored("team")) || 0;
const expanded = { results: false, upcoming: false };

function readStored(key) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem(key, value); } catch { /* yksityinen selaus */ }
}

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c !== null));
  return node;
}

const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
const perGame = (r) => (r.played ? ratio.format(r.points / r.played) : "–");

function formList(form) {
  const last = form.slice(-5);
  const list = el("span", { className: "form-list" }, ...last.map((f) =>
    el("span", { className: f, textContent: FORM[f][0], title: FORM[f][1] })));
  return last.length ? list : "–";
}

function renderStandings(table) {
  const teams = new Map(series.teams.map((t) => [t.id, t]));
  $("standings").tBodies[0].replaceChildren(...table.map((r) => {
    const { name, logo } = teams.get(r.id);
    const image = el("img", { className: "logo", src: logo, alt: "", loading: "lazy" });
    image.addEventListener("error", () => { image.style.visibility = "hidden"; });
    const button = el("button", { type: "button" }, image, name);
    button.dataset.team = r.id;
    button.setAttribute("aria-pressed", String(r.id === team));
    button.addEventListener("click", () => {
      selectTeam(r.id === team ? 0 : r.id);
      $("standings").querySelector(`[data-team="${r.id}"]`).focus({ preventScroll: true });
    });
    const cell = (text, className = "") => el("td", { className }, String(text));
    return el("tr", { className: r.id === team ? "selected" : "" },
      cell(r.rank, "rank"),
      el("td", { className: "team" }, button),
      cell(r.played), cell(r.wins), cell(r.ties), cell(r.losses),
      cell(`${r.goalsFor}–${r.goalsAgainst}`, "wide"),
      cell(signed(r.diff)),
      cell(r.points, "points"),
      cell(perGame(r), "wide"),
      el("td", { className: "wide form" }, formList(r.form)));
  }));
}

function renderSummary(table) {
  const row = table.find((r) => r.id === team);
  $("summary").hidden = !row;
  if (!row) return;
  const name = series.teams.find((t) => t.id === team).name;
  $("summary").replaceChildren(
    el("strong", {}, name),
    ` on sijalla ${row.rank}. Pisteitä ${row.points} (${perGame(row)} ottelua kohti), maalit ${row.goalsFor}–${row.goalsAgainst}. `,
    ...(row.form.length ? ["Viimeiset ottelut: ", formList(row.form)] : []));
}

function renderGames(id, games, emptyText) {
  const names = new Map(series.teams.map((t) => [t.id, t.name]));
  const visible = expanded[id] ? games : games.slice(0, PREVIEW);
  const nodes = [];
  let previous = "";
  for (const g of visible) {
    if (g.date !== previous) nodes.push(el("p", { className: "day" }, day.format(new Date(g.date))));
    previous = g.date;
    const played = g.homeGoals !== null;
    const side = (id, won) => el("span", { className: won ? "winner" : "" }, names.get(id) ?? "Avoin");
    const info =
      g.status === "live" ? "Tulos ei ole vielä lopullinen"
      : id === "upcoming" ? g.rink
      : played ? null
      : g.date >= isoDay.format(new Date(series.fetchedAt)) ? "Tulosta ei ole vielä haettu"
      : "Tulosta ei ole ilmoitettu";
    nodes.push(el("div", { className: "game" },
      side(g.home, played && g.homeGoals > g.awayGoals),
      el("span", { className: "score" },
        played ? `${g.homeGoals}–${g.awayGoals}` : id === "upcoming" ? g.time.replace(":", ".") : "–"),
      side(g.away, played && g.awayGoals > g.homeGoals),
      info && el("small", {}, info)));
  }
  if (!games.length) nodes.push(el("p", { className: "empty" }, emptyText));
  if (visible.length < games.length) {
    const more = el("button", { type: "button", className: "more" }, `Näytä kaikki ${games.length}`);
    more.addEventListener("click", () => { expanded[id] = true; render(); });
    nodes.push(more);
  }
  $(id).replaceChildren(...nodes);
}

function render() {
  const table = computeStandings(series.teams, series.games);
  const [title, ...rest] = series.name.split(", ");
  $("title").textContent = title;
  $("division").textContent = rest.join(", ");
  document.title = `${series.name} – sarjataulukko`;
  $("source").href = series.sourceUrl;

  const options = [...series.teams].sort((a, b) => a.name.localeCompare(b.name, "fi"));
  $("team").replaceChildren(new Option("Kaikki", 0), ...options.map((t) => new Option(t.name, t.id)));
  $("team").value = String(team);

  renderStandings(table);
  renderSummary(table);

  const today = isoDay.format(new Date());
  const mine = series.games
    .filter((g) => !team || g.home === team || g.away === team)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const isUpcoming = (g) => g.status === "upcoming" && g.date >= today;
  renderGames("results", mine.filter((g) => !isUpcoming(g)).reverse(), "Ei vielä tuloksia.");
  renderGames("upcoming", mine.filter(isUpcoming), "Ei tulevia otteluita.");
  $("content").hidden = false;
}

function selectTeam(id) {
  team = id;
  store("team", id);
  expanded.results = expanded.upcoming = false;
  render();
}

// "klo 18.05", tai "19.12. klo 18.05", jos tiedot eivät ole tältä päivältä.
function timestamp(iso) {
  const at = new Date(iso);
  const sameDay = isoDay.format(at) === isoDay.format(new Date());
  return `${sameDay ? "" : `${dayAtRink.format(at)} `}klo ${clock.format(at)}`;
}

function setStatus(text, warn = false) {
  $("status").textContent = text;
  $("status").classList.toggle("warn", warn);
}

async function refresh() {
  try {
    const res = await fetch("data.json", { cache: "no-cache" });
    if (!res.ok) throw new Error(`data.json: ${res.status}`);
    const next = await res.json();
    const { fetchedAt, stale, ...content } = next;
    series = next;
    // Piirretään uudelleen vain, kun jokin on muuttunut.
    const key = JSON.stringify(content) + isoDay.format(new Date()) + isoDay.format(new Date(fetchedAt));
    if (key !== rendered) {
      if (!series.teams.some((t) => t.id === team)) team = 0;
      render();
      rendered = key;
    }
    const time = timestamp(fetchedAt);
    if (stale) setStatus(`Tulospalveluun ei saada yhteyttä. Viimeisin haku ${time}.`, true);
    else setStatus(`Tulokset haettu ${time}. ${next.updates ?? "Sivu päivittyy itsestään."}`);
  } catch (err) {
    console.error(err);
    setStatus(series
      ? `Päivitys ei onnistunut. Viimeisin haku ${timestamp(series.fetchedAt)}.`
      : "Tuloksia ei saatu haettua. Yritetään uudelleen minuutin kuluttua.", true);
  }
}

$("team").addEventListener("change", (e) => selectTeam(Number(e.target.value)));
document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
setInterval(() => { if (!document.hidden) refresh(); }, REFRESH_MS);
refresh();
