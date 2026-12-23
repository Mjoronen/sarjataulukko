import test from "node:test";
import assert from "node:assert/strict";
import { computeStandings } from "../public/standings.js";

const teams = [{ id: 1, name: "A" }, { id: 2, name: "B" }, { id: 3, name: "C" }, { id: 4, name: "D" }];
const game = (home, homeGoals, awayGoals, away, date = "2026-10-01", status = "final") =>
  ({ home, away, homeGoals, awayGoals, date, time: "12:00", status });
const order = (games) => computeStandings(teams, games).map((r) => `${r.rank}${"ABCD"[r.id - 1]}`).join(" ");

test("voitto 2 p, tasapeli 1 p, tappio 0 p", () => {
  const [a, , , b] = computeStandings(teams, [game(1, 3, 1, 2), game(1, 2, 2, 3)]);
  assert.deepEqual([a.id, a.points, a.wins, a.ties, a.losses, a.goalsFor, a.goalsAgainst], [1, 3, 1, 1, 0, 5, 3]);
  assert.deepEqual([b.id, b.points, b.diff], [2, 0, -2]);
});

test("vain päättyneet ottelut lasketaan", () => {
  const rows = computeStandings(teams, [
    game(1, 5, 0, 2, "2026-10-01", "live"),
    game(1, null, null, 2, "2026-10-02", "upcoming"),
    game(1, null, null, 2, "2026-10-03", "final"),
  ]);
  assert.ok(rows.every((r) => r.played === 0));
});

test("tasapisteissä ratkaisee maaliero, sitten tehdyt maalit", () => {
  assert.equal(order([game(1, 2, 0, 3), game(2, 5, 0, 4)]), "1B 2A 3C 4D");
  assert.equal(order([game(1, 2, 1, 3), game(2, 5, 4, 4)]), "1B 2A 3D 4C");
});

test("muuten tasoissa olevat ratkaisee keskinäinen ottelu", () => {
  // A ja B: 2 p, maalit 3-3. B voitti keskinäisen ottelun.
  const rows = [game(2, 2, 1, 1), game(1, 2, 1, 3), game(3, 2, 1, 2)];
  // Kolmen joukkueen ympyrässä myös C on samoissa luvuissa, joten sija jaetaan.
  assert.equal(order(rows), "1A 1B 1C 4D");
  assert.equal(order([game(2, 2, 1, 1), game(1, 2, 1, 3), game(4, 2, 1, 2)]).slice(0, 8), "1D 2B 3A");
});

test("viimeiset tulokset ovat aikajärjestyksessä", () => {
  const rows = computeStandings(teams, [game(1, 0, 1, 2, "2026-11-01"), game(1, 1, 0, 2, "2026-10-01")]);
  assert.deepEqual(rows.find((r) => r.id === 1).form, ["win", "loss"]);
});
