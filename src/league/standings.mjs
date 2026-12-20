export const RATING = Object.freeze({ base: 1000, retention: .95, win: 30, loss: -30 });
export function standings(league) {
  return [...league.players].sort((a, b) => b.points - a.points || a.initialRank - b.initialRank)
    .map((p, i) => ({ ...p, rank: i + 1 }));
}
