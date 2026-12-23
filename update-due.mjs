const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Helsinki" });

// Päivitys tehdään, kun edellisen haun jälkeen on ollut pelipäivä, joka on jo ohi.
// Jos kone on ollut kiinni tai haku epäonnistui, päivitys jää odottamaan seuraavaa ajoa.
export function updateDue(previous, now = new Date()) {
  if (!previous) return true;
  const fetched = day.format(new Date(previous.fetchedAt));
  const today = day.format(now);
  return previous.games.some((g) => g.date >= fetched && g.date < today);
}
