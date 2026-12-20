import test from 'node:test';
import assert from 'node:assert/strict';
import { shuffle } from '../src/core/cards.mjs';
import { best } from '../src/core/melds.mjs';
import { stockDrawExpectation } from '../src/agents/counting-policy.mjs';
import { deadwoodByDiscard, futuresByDiscard } from '../src/agents/hand-evaluation.mjs';
import { stream } from '../src/simulation/random.mjs';

test('joint discard evaluation equals independent optimal hand evaluation for 1000 hands', () => {
  for (let seed = 0; seed < 1000; seed++) {
    const hand = shuffle(stream('joint-discard', seed)).slice(0, 11), result = deadwoodByDiscard(hand);
    for (const drop of hand) assert.equal(result[drop], best(hand.filter(c => c !== drop)).points);
  }
});

test('twelve-card future enumeration exactly equals every independent stock expectation, including outs and sum order', () => {
  for (let seed = 0; seed < 100; seed++) {
    const deck = shuffle(stream('joint-future', seed)), hand = deck.slice(0, 11), unknownCards = deck.slice(11);
    const counts = { stockCount: seed % 3 ? 20 : 0, unknownCards,
      nextStockProbability: Array.from({ length: 52 }, (_, c) => unknownCards.includes(c) ? 1 / unknownCards.length : 0) };
    const result = futuresByDiscard(hand, counts);
    for (const drop of hand) assert.deepEqual(result.get(drop), stockDrawExpectation(hand.filter(c => c !== drop), counts));
  }
});

test('joint futures handle long overlapping runs and four-card sets without reusing removed cards', () => {
  for (const hand of [Array.from({ length: 11 }, (_, i) => i), [0, 13, 26, 39, 1, 14, 27, 40, 2, 15, 28], [0, 1, 2, 3, 4, 13, 14, 15, 26, 27, 28]]) {
    const unknownCards = Array.from({ length: 52 }, (_, c) => c).filter(c => !hand.includes(c));
    const counts = { stockCount: 20, unknownCards, nextStockProbability: Array.from({ length: 52 }, (_, c) => unknownCards.includes(c) ? 1 / unknownCards.length : 0) };
    const result = futuresByDiscard(hand, counts);
    for (const drop of hand) assert.deepEqual(result.get(drop), stockDrawExpectation(hand.filter(c => c !== drop), counts));
  }
});
