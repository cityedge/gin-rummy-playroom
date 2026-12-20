import { emptyMetrics } from '../simulation/runner.mjs';
const ratio = (n, d) => d ? n / d : null;
export function wilson(wins, n) {
  if (!n) return [null, null];
  const z = 1.959963984540054, p = wins / n, denom = 1 + z * z / n;
  const center = (p + z * z / (2 * n)) / denom;
  const half = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / denom;
  return [center - half, center + half];
}

export function summarize(matches, rounds) {
  return ['A', 'B'].map(identity => {
    const row = { identity, policy: '', matches: 0, wins: 0, rounds: 0, scoreTotal: 0, scoreDifference: 0,
      initialDealerMatches: 0, initialDealerWins: 0, seat0Matches: 0, seat0Wins: 0,
      ginRounds: 0, knockRounds: 0, undercutRounds: 0, stockTies: 0, totalTurns: 0, ...emptyMetrics() };
    for (const m of matches) {
      const p = m.seats.indexOf(identity);
      row.policy = m.policies[p].id; row.matches++; row.wins += +(m.winner === p);
      row.rounds += m.roundCount; row.scoreTotal += m.scores[p]; row.scoreDifference += m.scores[p] - m.scores[1 - p];
      if (p === m.initialDealer) { row.initialDealerMatches++; row.initialDealerWins += +(m.winner === p); }
      if (p === 0) { row.seat0Matches++; row.seat0Wins += +(m.winner === p); }
      for (const k of Object.keys(emptyMetrics())) row[k] += m.metrics[p][k];
    }
    for (const r of rounds) {
      row.totalTurns += r.turns;
      if (r.kind === 'gin') row.ginRounds++;
      else if (r.kind === 'knock') row.knockRounds++;
      else if (r.kind === 'undercut') row.undercutRounds++;
      else row.stockTies++;
    }
    const [low, high] = wilson(row.wins, row.matches);
    return { ...row, winRate: ratio(row.wins, row.matches), wilsonLow: low, wilsonHigh: high,
      averageScoreDifference: ratio(row.scoreDifference, row.matches),
      knockRate: ratio(row.knocks, row.knockOpportunities), averageKnockDeadwood: ratio(row.knockDeadwoodTotal, row.knocks),
      ginRate: ratio(row.gins, row.rounds), undercutVictimRate: ratio(row.undercutsSuffered, row.knocks),
      pickupRate: ratio(row.discardDraws, row.discardDrawOpportunities), openingPassRate: ratio(row.passes, row.openingOpportunities),
      immediateStockDiscardRate: ratio(row.immediateStockDiscards, row.stockDraws),
      discardPickedRate: ratio(row.pickedByOpponent, row.discards), lateKnockRate: ratio(row.lateKnocks, row.lateKnockOpportunities),
      averageTurns: ratio(row.totalTurns, row.rounds) };
  });
}

export function csv(rows) {
  if (!rows.length) return '';
  const fields = Object.keys(rows[0]);
  const cell = value => value === null || value === undefined ? '' : '"' + String(value).replaceAll('"', '""') + '"';
  return [fields.map(cell).join(','), ...rows.map(row => fields.map(k => cell(row[k])).join(','))].join('\n') + '\n';
}
