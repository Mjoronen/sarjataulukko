import test from "node:test";
import assert from "node:assert/strict";
import { needsPublish } from "../needs-publish.mjs";

const series = { name: "Testi", teams: [], games: [{ id: 1, date: "2027-01-09", homeGoals: null }] };
const published = (at) => ({ ...series, fetchedAt: at, stale: false });

test("ensimmäinen ajo julkaistaan", () => {
  assert.equal(needsPublish(null, series), true);
});

test("muuttunut tulos julkaistaan heti", () => {
  const changed = { ...series, games: [{ ...series.games[0], homeGoals: 3 }] };
  assert.equal(needsPublish(published("2027-01-05T10:00:00Z"), changed, new Date("2027-01-05T10:10:00Z")), true);
});

test("ilman muutoksia julkaistaan tunnin välein, pelipäivänä joka ajolla", () => {
  const at = (from, to) => needsPublish(published(from), series, new Date(to));
  assert.equal(at("2027-01-05T10:00:00Z", "2027-01-05T10:50:00Z"), false);
  assert.equal(at("2027-01-05T10:00:00Z", "2027-01-05T10:59:58Z"), true);
  assert.equal(at("2027-01-09T10:00:00Z", "2027-01-09T10:10:00Z"), true);
  // Suomessa on jo pelipäivä, vaikka UTC-aikaa on vielä edellinen.
  assert.equal(at("2027-01-08T22:00:00Z", "2027-01-08T22:10:00Z"), true);
});
