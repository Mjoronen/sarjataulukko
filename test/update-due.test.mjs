import test from "node:test";
import assert from "node:assert/strict";
import { updateDue } from "../update-due.mjs";

const games = [{ date: "2027-01-09" }, { date: "2027-01-10" }, { date: "2027-01-16" }];
const due = (fetchedAt, now) => updateDue({ games, fetchedAt }, new Date(now));

test("ensimmäinen ajo päivittää aina", () => {
  assert.equal(updateDue(null), true);
});

test("ennen pelipäivää ja pelipäivänä ei päivitetä", () => {
  assert.equal(due("2026-12-23T21:24:00Z", "2027-01-08T06:00:00Z"), false);
  assert.equal(due("2026-12-23T21:24:00Z", "2027-01-09T06:00:00Z"), false);
});

test("pelipäivää seuraavana aamuna päivitetään kerran", () => {
  assert.equal(due("2026-12-23T21:24:00Z", "2027-01-10T06:00:00Z"), true);
  assert.equal(due("2027-01-10T06:00:05Z", "2027-01-10T15:00:00Z"), false);
});

test("peräkkäisten pelipäivien jälkeen päivitetään kumpanakin aamuna, sitten ei", () => {
  assert.equal(due("2027-01-10T06:00:05Z", "2027-01-11T06:00:00Z"), true);
  assert.equal(due("2027-01-11T06:00:05Z", "2027-01-12T06:00:00Z"), false);
});

test("väliin jäänyt päivitys tehdään myöhemmin", () => {
  assert.equal(due("2026-12-23T21:24:00Z", "2027-01-14T06:00:00Z"), true);
});

test("päivä vaihtuu Suomen ajassa", () => {
  assert.equal(due("2026-12-23T21:24:00Z", "2027-01-09T21:59:00Z"), false);
  assert.equal(due("2026-12-23T21:24:00Z", "2027-01-09T22:01:00Z"), true);
});
