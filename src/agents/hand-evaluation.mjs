import { val } from '../core/cards.mjs';
import { layouts } from '../core/melds.mjs';

// Every optimal ten-card layout is also a layout of the eleven-card hand,
// with the removed card unmatched. Enumerate meld layouts once for all drops.
export function deadwoodByDiscard(hand) {
  if (hand.length !== 11) throw new Error('Expected eleven cards');
  const points = new Float64Array(52).fill(Infinity);
  for (const layout of layouts(hand)) for (const drop of layout.deadwood) {
    points[drop] = Math.min(points[drop], layout.points - val(drop));
  }
  return points;
}

// For a future stock card, jointly enumerate layouts of twelve cards. Both
// the current discard and the future discard must be unmatched in that layout.
// This is the same one-draw minimum as evaluating each ten-card hand separately;
// it does not search more turns or use hidden information.
export function futuresByDiscard(hand, counts) {
  const current = deadwoodByDiscard(hand), result = new Map(hand.map(c => [c,
    { current: current[c], expectedDeadwood: 0, expectedImprovement: 0, outs: [] }]));
  if (counts.stockCount === 0) {
    for (const r of result.values()) r.expectedDeadwood = r.current;
    return result;
  }
  for (const next of counts.unknownCards) {
    const minima = new Float64Array(52).fill(Infinity);
    for (const layout of layouts([...hand, next])) {
      if (layout.deadwood.length < 2) continue;
      let largest = -1, second = -1, largestCard = -1;
      for (const c of layout.deadwood) {
        const value = val(c);
        if (value > largest) { second = largest; largest = value; largestCard = c; }
        else if (value > second) second = value;
      }
      for (const drop of layout.deadwood) if (drop !== next) {
        const remaining = layout.points - val(drop) - (drop === largestCard ? second : largest);
        minima[drop] = Math.min(minima[drop], remaining);
      }
    }
    for (const drop of hand) {
      const r = result.get(drop), dw = minima[drop];
      r.expectedDeadwood += counts.nextStockProbability[next] * dw;
      if (dw < r.current) r.outs.push(next);
    }
  }
  for (const r of result.values()) r.expectedImprovement = Math.max(0, r.current - r.expectedDeadwood);
  return result;
}
