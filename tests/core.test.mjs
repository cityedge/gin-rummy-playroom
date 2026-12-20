import test from 'node:test';
import assert from 'node:assert/strict';
import { cards, shuffle } from '../src/core/cards.mjs';
import { melds, best } from '../src/core/melds.mjs';
import { layoff, defenderBest, resolve } from '../src/core/scoring.mjs';
import { createMatch, dealRound, legalActions, applyAction, observe, assertInvariants } from '../src/core/engine.mjs';
import { stream } from '../src/simulation/random.mjs';
import { baselineV4 } from '../src/agents/policies.mjs';
import { fixture } from './helpers.mjs';

test('deal, opening order and forced stock for both dealers', () => {
  for (const dealer of [0, 1]) {
    let s = dealRound(createMatch(dealer), cards());
    assert.deepEqual(s.hands.map(h => h.length), [10, 10]);
    assert.equal(s.stock.length, 31); assert.equal(s.discard.length, 1); assertInvariants(s);
    assert.equal(s.current, 1 - dealer);
    assert.throws(() => applyAction(s, s.current, { type: 'draw', source: 'stock' }), /Illegal/);
    assert.throws(() => applyAction(s, 1 - s.current, { type: 'pass' }), /Illegal/);
    s = applyAction(s, s.current, { type: 'pass' }).state;
    assert.equal(s.current, dealer);
    s = applyAction(s, s.current, { type: 'pass' }).state;
    assert.equal(s.current, 1 - dealer);
    assert.deepEqual(legalActions(s), [{ type: 'draw', source: 'stock' }]);
    s = applyAction(s, s.current, legalActions(s)[0]).state;
    assertInvariants(s);
  }
});
test('either seat can accept the opening upcard; cannot immediately discard it', () => {
  for (const passes of [0, 1]) {
    let s = dealRound(createMatch(1), cards());
    if (passes) s = applyAction(s, s.current, { type: 'pass' }).state;
    const top = s.discard.at(-1), p = s.current;
    s = applyAction(s, p, { type: 'draw', source: 'discard' }).state;
    assert.equal(s.lastPickup, top);
    assert.ok(legalActions(s).every(a => a.cardId !== top));
    assert.throws(() => applyAction(s, p, { type: 'discard', cardId: top, knock: false }), /Illegal/);
    assert.throws(() => applyAction(s, p, { type: 'draw', source: 'stock' }), /Illegal/);
    assert.throws(() => applyAction(s, p, { type: 'pass' }), /Illegal/);
  }
});
test('A low only, three/four sets, long runs and overlap', () => {
  assert.equal(best([0, 1, 2]).points, 0);
  assert.equal(best([11, 12, 0]).points, 21);
  assert.equal(best([0, 13, 26]).points, 0);
  assert.equal(best([0, 13, 26, 39]).points, 0);
  assert.equal(melds([0, 13, 26, 39]).length, 5);
  assert.equal(best([3, 4, 5, 6, 7]).points, 0);
  const a = best([0, 1, 2, 13, 26]);
  assert.equal(a.points, 2); // run A23 leaves two aces, better than the ace set.
  assert.equal(new Set(a.groups.flatMap(g => g.ids)).size, a.groups.flatMap(g => g.ids).length);
});
test('layoff chains in either order, branching allocation, and gin forbids layoff', () => {
  const g = melds([3, 4, 5]);
  assert.equal(layoff([1, 2, 6, 7], g).points, 0);
  assert.equal(layoff([7, 6, 2, 1], g).points, 0);
  const groups = [...melds([3, 16, 29]), ...melds([39, 40, 41])];
  assert.equal(layoff([42, 43], groups).points, 0); // 4 clubs must extend run to allow 5.
  assert.equal(defenderBest([2], g, false).points, 0);
  assert.equal(defenderBest([2], g, true).points, 3);
});
test('knock at 10, reject 11, normal/undercut/gin 25-point scoring', () => {
  const base = [0, 1, 2, 13, 14, 15, 26, 27, 28];
  const foe = [3, 4, 5, 16, 17, 18, 29, 30, 31, 22];
  let s = fixture({ hands: [[...base, 9, 12], foe] });
  assert.ok(legalActions(s).some(a => a.cardId === 12 && a.knock));
  s = fixture({ hands: [[2, 3, 4, 5, 19, 20, 21, 22, 38, 39, 12], [0, 1, 6, 7, 8, 9, 10, 11, 13, 14]] });
  assert.equal(best(s.hands[0].filter(c => c !== 12)).points, 11);
  assert.throws(() => applyAction(s, 0, { type: 'discard', cardId: 12, knock: true }), /Illegal/);
  const equal = resolve([...base, 9], foe);
  assert.equal(equal.knockDw, 10); assert.equal(equal.defDw, 10);
  assert.equal(equal.kind, 'undercut'); assert.equal(equal.points, 25);
  const gin = resolve([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], foe);
  assert.equal(gin.kind, 'gin'); assert.equal(gin.points, 25 + best(foe).points);
  assert.deepEqual(gin.defender.laid, []);
  const normal = resolve([...base, 43], foe);
  assert.equal(normal.kind, 'knock'); assert.equal(normal.points, normal.defDw - normal.knockDw);
});
test('stock immediate discard is public but a stock draw never leaks its card', () => {
  let s = fixture({ hands: [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [13, 14, 15, 16, 17, 18, 19, 20, 21, 22]], phase: 'draw' });
  const next = applyAction(s, 0, { type: 'draw', source: 'stock' });
  assert.ok(!('cardId' in next.publicEvents[0]));
  const c = next.events[0].cardId;
  s = applyAction(next.state, 0, { type: 'discard', cardId: c, knock: false }).state;
  assert.equal(s.publicHistory.at(-1).drewThenDiscarded, true);
  assertInvariants(s);
});
test('stock floor tie keeps dealer; knock takes precedence; target ends synchronously', () => {
  const hands = [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12], [13, 15, 17, 19, 21, 23, 25, 28, 30, 32]];
  const s = fixture({ hands, stockCount: 2, scores: [90, 0], dealer: 1 });
  const tie = applyAction(s, 0, { type: 'discard', cardId: 12, knock: false }).state;
  assert.equal(tie.result.kind, 'tie'); assert.equal(tie.dealer, 1); assert.deepEqual(tie.scores, [90, 0]);
  assertInvariants(tie); assertInvariants(dealRound(tie, cards()));
  const win = applyAction(s, 0, { type: 'discard', cardId: 12, knock: true }).state;
  assert.equal(win.phase, 'matchEnd'); assert.equal(win.dealer, 0); assertInvariants(win);
  assert.throws(() => dealRound(win, cards()), /Cannot deal/);
  assert.deepEqual(legalActions(win), []);
  assert.deepEqual(s.scores, [90, 0]);
});
test('known cards are removed on discard; historical pickup risk remains', () => {
  let s = dealRound(createMatch(1), cards());
  const c = s.discard.at(-1);
  s = applyAction(s, 0, { type: 'draw', source: 'discard' }).state;
  assert.deepEqual(observe(s, 1).knownOpponentCards, [c]);
  const unlocked = { ...s, lastPickup: null };
  s = applyAction(unlocked, 0, { type: 'discard', cardId: c, knock: false }).state;
  assert.deepEqual(observe(s, 1).knownOpponentCards, []);
  assert.deepEqual(observe(s, 1).opponentPickupHistory, [c]);
});
test('hidden opponent/stock permutations leave observation, legal actions and policy unchanged', () => {
  const s = dealRound(createMatch(1), shuffle(stream(20261012, 'leak')));
  const changed = structuredClone(s), hidden = [...s.hands[1], ...s.stock].reverse();
  changed.hands[1] = hidden.slice(0, 10); changed.stock = hidden.slice(10);
  const o = observe(s, 0), o2 = observe(changed, 0);
  assert.deepEqual(o, o2); assert.deepEqual(legalActions(s), legalActions(changed));
  assert.deepEqual(baselineV4.chooseAction(o, legalActions(s), stream(42)), baselineV4.chooseAction(o2, legalActions(changed), stream(42)));
  assert.throws(() => o.ownHand.push(99), TypeError);
  assert.throws(() => o.publicHistory[0].upcard = 99, TypeError);
  assert.throws(() => legalActions(s)[0].type = 'cheat', TypeError);
});
test('hidden information isolation also holds during draw and discard decisions', () => {
  let s = dealRound(createMatch(1), shuffle(stream(20261012, 'leak-phases')));
  s = applyAction(s, 0, { type: 'pass' }).state;
  s = applyAction(s, 1, { type: 'pass' }).state;
  for (const phase of ['draw', 'discard']) {
    if (phase === 'discard') s = applyAction(s, 0, { type: 'draw', source: 'stock' }).state;
    const changed = structuredClone(s), hidden = [...s.hands[1], ...s.stock].reverse();
    changed.hands[1] = hidden.slice(0, 10); changed.stock = hidden.slice(10);
    assert.deepEqual(observe(s, 0), observe(changed, 0));
    assert.deepEqual(legalActions(s), legalActions(changed));
    assert.deepEqual(baselineV4.chooseAction(observe(s, 0), legalActions(s), stream(91)),
      baselineV4.chooseAction(observe(changed, 0), legalActions(changed), stream(91)));
  }
});
