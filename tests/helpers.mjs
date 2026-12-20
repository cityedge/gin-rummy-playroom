import { createMatch, dealRound } from '../src/core/engine.mjs';
import { cards } from '../src/core/cards.mjs';

export function fixture({ hands, phase = 'discard', current = 0, stockCount, ...rest }) {
  const used = new Set(hands.flat());
  const spare = cards().filter(c => !used.has(c));
  const stock = spare.slice(0, stockCount ?? spare.length - 1);
  return { ...structuredClone(dealRound(createMatch(1), cards())), hands, phase, current, stock,
    discard: spare.slice(stock.length), ...rest };
}
