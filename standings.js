// Sarjataulukon laskenta otteluista. Toimii sekä selaimessa että Nodessa.
//
// Sarjassa ei pelata jatkoaikaa: voitto 2 p, tasapeli 1 p, tappio 0 p.
// Tasapisteissä ratkaisevat maaliero, tehdyt maalit ja keskinäiset ottelut.

const POINTS = { win: 2, tie: 1, loss: 0 };

function tally(teamIds, games) {
  const rows = new Map(teamIds.map((id) => [id, {
    id, played: 0, wins: 0, ties: 0, losses: 0,
    goalsFor: 0, goalsAgainst: 0, diff: 0, points: 0, form: [],
  }]));
  const add = (id, scored, conceded) => {
    const r = rows.get(id);
    const result = scored > conceded ? "win" : scored < conceded ? "loss" : "tie";
    r.played += 1;
    r[{ win: "wins", tie: "ties", loss: "losses" }[result]] += 1;
    r.goalsFor += scored;
    r.goalsAgainst += conceded;
    r.diff = r.goalsFor - r.goalsAgainst;
    r.points += POINTS[result];
    r.form.push(result);
  };
  for (const g of games) {
    if (!rows.has(g.home) || !rows.has(g.away)) continue;
    add(g.home, g.homeGoals, g.awayGoals);
    add(g.away, g.awayGoals, g.homeGoals);
  }
  return rows;
}

const compare = (a, b) => b.points - a.points || b.diff - a.diff || b.goalsFor - a.goalsFor;

export function computeStandings(teams, games) {
  const counted = games
    .filter((g) => g.status === "final" && g.homeGoals !== null && g.awayGoals !== null)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  const names = new Map(teams.map((t) => [t.id, t.name]));
  const rows = [...tally([...names.keys()], counted).values()].sort(compare);

  const table = [];
  for (let i = 0; i < rows.length; ) {
    let end = i + 1;
    while (end < rows.length && compare(rows[i], rows[end]) === 0) end += 1;

    // Täysin tasoissa olevat järjestetään niiden keskinäisten ottelujen mukaan.
    const group = rows.slice(i, end);
    const mutual = tally(group.map((r) => r.id), counted);
    const between = (a, b) => compare(mutual.get(a.id), mutual.get(b.id));
    group.sort((a, b) => between(a, b) || names.get(a.id).localeCompare(names.get(b.id), "fi"));

    group.forEach((r, k) => {
      const shared = k > 0 && between(group[k - 1], r) === 0;
      table.push({ ...r, rank: shared ? table.at(-1).rank : i + k + 1 });
    });
    i = end;
  }
  return table;
}
