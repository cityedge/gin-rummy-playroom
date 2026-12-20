import { cards, rank, suit } from '../core/cards.mjs';
import { deepFreeze } from '../core/engine.mjs';

export const COUNTING_VERSION = 'public-counting.1';

function choose(n, k) {
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let value = 1;
  for (let i = 1; i <= k; i++) value *= (n - k + i) / i;
  return value;
}

// Conditional on exchangeable unknown cards: stock is a fixed-size subset,
// NOT independent Bernoulli trials. This does not infer an opponent's strategy.
export function stockCountDistribution(unknownCount, stockCount, outsCount) {
  for (const n of [unknownCount, stockCount, outsCount]) {
    if (!Number.isInteger(n) || n < 0) throw new Error('Invalid counting cardinality');
  }
  if (stockCount > unknownCount || outsCount > unknownCount) throw new Error('Impossible counting cardinality');
  const denominator = choose(unknownCount, stockCount);
  return Array.from({ length: outsCount + 1 }, (_, k) =>
    choose(outsCount, k) * choose(unknownCount - outsCount, stockCount - k) / denominator);
}

export function countPublicCards(observation) {
  return countKnownZones(observation);
}

// Limited memory must leave forgotten discards in the unknown universe, rather
// than silently using their identities to exclude them from the stock.
export const MEMORY_COUNTING_VERSION = 'public-memory.1';
export function countRememberedCards(observation, memoryEvents) {
  if (!Number.isSafeInteger(memoryEvents) || memoryEvents < 0) throw new Error('Invalid memoryEvents');
  const movements = observation.publicHistory.filter(e =>
    e.type === 'roundStart' || e.type === 'discard' || (e.type === 'draw' && e.source === 'discard'));
  const remembered = new Map();
  for (const e of memoryEvents ? movements.slice(-memoryEvents) : []) {
    if (e.type === 'roundStart') remembered.set(e.upcard, 'discard');
    else if (e.type === 'discard') remembered.set(e.cardId, 'discard');
    else remembered.set(e.cardId, e.player === observation.player ? 'own' : 'opponent');
  }
  // Current hand and exposed top are always visible, regardless of memory.
  for (const c of observation.ownHand) remembered.delete(c);
  if (observation.topDiscard != null) remembered.set(observation.topDiscard, 'discard');
  const discarded = [...remembered].filter(([, zone]) => zone === 'discard').map(([c]) => c);
  const held = [...remembered].filter(([, zone]) => zone === 'opponent').map(([c]) => c);
  // Order is immaterial except that the visible top must be the last element.
  const discardPile = discarded.filter(c => c !== observation.topDiscard);
  if (observation.topDiscard != null) discardPile.push(observation.topDiscard);
  const forgottenDiscardCount = observation.discardPile.length - discardPile.length;
  const counts = countKnownZones({ ownHand: observation.ownHand, topDiscard: observation.topDiscard,
    opponentCardCount: observation.opponentCardCount, stockCount: observation.stockCount,
    discardPile, knownOpponentCards: held }, forgottenDiscardCount);
  return deepFreeze({ ...counts, countingVersion: MEMORY_COUNTING_VERSION,
    memoryEvents, knownOpponentCards: held, rememberedDiscards: discardPile });
}

function countKnownZones(observation, forgottenDiscardCount = 0) {
  const { ownHand, discardPile, knownOpponentCards, opponentCardCount, stockCount } = observation;
  if (!Array.isArray(discardPile)) throw new Error('Counting requires the complete public discard pile');
  const visible = [...ownHand, ...discardPile, ...knownOpponentCards];
  if (visible.some(c => !Number.isInteger(c) || c < 0 || c >= 52) || new Set(visible).size !== visible.length) {
    throw new Error('Public card zones overlap or contain invalid cards');
  }
  if (discardPile.at(-1) !== (observation.topDiscard ?? undefined)) throw new Error('Discard pile/top mismatch');
  const unseen = cards().filter(c => !visible.includes(c));
  const hiddenOpponentCount = opponentCardCount - knownOpponentCards.length;
  if (!Number.isInteger(hiddenOpponentCount) || hiddenOpponentCount < 0 ||
      !Number.isInteger(stockCount) || stockCount < 0 ||
      !Number.isInteger(forgottenDiscardCount) || forgottenDiscardCount < 0 ||
      unseen.length !== stockCount + hiddenOpponentCount + forgottenDiscardCount) {
    throw new Error('Public counts do not conserve the 52-card deck');
  }
  const unknown = new Set(unseen), held = new Set(knownOpponentCards);
  const stockProbability = cards().map(c => unknown.has(c) ? stockCount / unseen.length : 0);
  const opponentProbability = cards().map(c => held.has(c) ? 1 : unknown.has(c) ? hiddenOpponentCount / unseen.length : 0);
  const nextStockProbability = stockProbability.map(p => stockCount ? p / stockCount : 0);
  const rankDistributions = Array.from({ length: 13 }, (_, r) =>
    stockCountDistribution(unseen.length, stockCount, unseen.filter(c => rank(c) === r + 1).length));
  const suitDistributions = Array.from({ length: 4 }, (_, s) =>
    stockCountDistribution(unseen.length, stockCount, unseen.filter(c => suit(c) === s).length));
  return deepFreeze({ countingVersion: COUNTING_VERSION, assumption: 'exchangeable-unknown-cards',
    ...(forgottenDiscardCount ? { forgottenDiscardCount,
      forgottenDiscardProbability: cards().map(c => unknown.has(c) ? forgottenDiscardCount / unseen.length : 0) } : {}),
    unknownCards: unseen, stockCount, hiddenOpponentCount, stockProbability, opponentProbability,
    nextStockProbability, rankDistributions, suitDistributions });
}

export function outsDistribution(counts, outs) {
  const unique = new Set(outs), available = counts.unknownCards.filter(c => unique.has(c)).length;
  return stockCountDistribution(counts.unknownCards.length, counts.stockCount, available);
}
