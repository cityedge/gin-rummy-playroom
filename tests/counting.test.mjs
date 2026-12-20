import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cards, shuffle } from '../src/core/cards.mjs';
import { best } from '../src/core/melds.mjs';
import { createMatch, dealRound, applyAction, observe, legalActions, assertInvariants } from '../src/core/engine.mjs';
import { countPublicCards, stockCountDistribution, outsDistribution } from '../src/agents/counting.mjs';
import { countingV1, createCountingPolicy, deadwoodAfterDraw, analyzeCountingDecision } from '../src/agents/counting-policy.mjs';
import { baselineV4, policyFromDefinition } from '../src/agents/policies.mjs';
import { runMatch, makeJobs } from '../src/simulation/runner.mjs';
import { runBatch } from '../src/simulation/batch.mjs';
import { stream } from '../src/simulation/random.mjs';
import { fixture } from './helpers.mjs';
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);
const sum = values => values.reduce((a, b) => a + b, 0);

test('initial counts: 41 unseen = 31 stock + 10 opponent, exact mass conservation', () => {
  const s = dealRound(createMatch(1), cards()), o = observe(s, 0), c = countPublicCards(o);
  assert.equal(c.unknownCards.length, 41);
  near(sum(c.stockProbability), 31); near(sum(c.opponentProbability), 10); near(sum(c.nextStockProbability), 1);
  for (const card of [...o.ownHand, ...o.discardPile]) near(c.stockProbability[card], 0);
  for (const card of c.unknownCards) {
    near(c.stockProbability[card], 31 / 41); near(c.nextStockProbability[card], 1 / 41);
  }
  near(sum(c.rankDistributions.map(p => sum(p.map((v, k) => v * k)))), 31);
  near(sum(c.suitDistributions.map(p => sum(p.map((v, k) => v * k)))), 31);
  for (const p of [...c.rankDistributions, ...c.suitDistributions]) near(sum(p), 1);
  assert.throws(() => c.stockProbability[0] = 1, TypeError);
  assert.throws(() => o.discardPile.pop(), TypeError);
});

test('finite-stock count distribution matches exhaustive subsets (not independent card trials)', () => {
  const distribution = stockCountDistribution(4, 2, 2), counts = [0, 0, 0];
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) counts[+(i < 2) + +(j < 2)]++;
  distribution.forEach((p, k) => near(p, counts[k] / 6));
  near(distribution[0], 1 / 6); near(distribution[1], 4 / 6); near(distribution[2], 1 / 6);
  assert.deepEqual(stockCountDistribution(0, 0, 0), [1]);
  assert.deepEqual(stockCountDistribution(4, 4, 2), [0, 0, 1]);
  assert.throws(() => stockCountDistribution(4, 5, 2), /Impossible/);
  assert.throws(() => stockCountDistribution(4, 2, -1), /Invalid/);
});

test('visible own/opponent discards and known held cards are unavailable even when below pile top', () => {
  const o = { ownHand: cards().slice(0, 10), knownOpponentCards: cards().slice(10, 18),
    discardPile: cards().slice(18, 48), topDiscard: 47, opponentCardCount: 10, stockCount: 2 };
  const c = countPublicCards(o);
  assert.deepEqual(c.unknownCards, [48, 49, 50, 51]);
  for (let i = 0; i < 48; i++) near(c.stockProbability[i], 0);
  for (let i = 10; i < 18; i++) near(c.opponentProbability[i], 1);
  near(sum(c.stockProbability), 2); near(sum(c.opponentProbability), 10);
  assert.deepEqual(outsDistribution(c, [0, 18]), [1]);
  outsDistribution(c, [48, 49, 49, 18]).forEach((p, i) => near(p, [1/6, 4/6, 1/6][i]));
  assert.throws(() => countPublicCards({ ...o, stockCount: 3 }), /conserve/);
  assert.throws(() => countPublicCards({ ...o, discardPile: [...o.discardPile, 10], topDiscard: 10 }), /overlap/);
});

test('counting follows pickups and discards without double-counting historical sightings', () => {
  let s = dealRound(createMatch(1), cards());
  const apply = action => { s = applyAction(s, s.current, action).state; assertInvariants(s); };
  const check = () => {
    const o = observe(s, 0), c = countPublicCards(o);
    near(sum(c.stockProbability), s.stock.length); near(sum(c.opponentProbability), s.hands[1].length);
    for (const id of [...o.ownHand, ...o.discardPile, ...o.knownOpponentCards]) near(c.stockProbability[id], 0);
    return c;
  };
  apply({ type: 'pass' });
  const upcard = s.discard.at(-1);
  apply({ type: 'draw', source: 'discard' });
  near(check().opponentProbability[upcard], 1);
  apply({ type: 'discard', cardId: s.hands[1][0], knock: false }); check();
  apply({ type: 'draw', source: 'stock' }); check();
  const ownDrop = s.hands[0][0];
  apply({ type: 'discard', cardId: ownDrop, knock: false }); near(check().stockProbability[ownDrop], 0);
  apply({ type: 'draw', source: 'discard' }); near(check().opponentProbability[ownDrop], 1);
  apply({ type: 'discard', cardId: upcard, knock: false });
  const after = check(); near(after.opponentProbability[upcard], 0); near(after.stockProbability[upcard], 0);
  assert.ok(observe(s, 0).opponentPickupHistory.includes(upcard)); // old observation != currently held
  apply({ type: 'draw', source: 'discard' }); near(check().stockProbability[upcard], 0);
});

test('one-draw evaluator equals exhaustive legal discard + core best across 1000 seeded hands', () => {
  const rng = stream(20261012, 'counting-one-draw');
  for (let i = 0; i < 1000; i++) {
    const all = shuffle(rng).slice(0, 11), hand = all.slice(0, 10), drawn = all[10];
    for (const forbidden of [false, true]) {
      const eligible = forbidden ? hand : all;
      const reference = Math.min(...eligible.map(drop => best(all.filter(c => c !== drop)).points));
      assert.equal(deadwoodAfterDraw(hand, drawn, forbidden), reference);
    }
  }
});

test('same hand/top/stock count: changed visible discards reverse the preferred discard', () => {
  const { hand, worlds } = JSON.parse(readFileSync(new URL('./fixtures/counting-choice.json', import.meta.url), 'utf8'));
  const analyses = [];
  for (const world of worlds) {
    const s = fixture({ hands: [hand, world.opponent], stock: world.stock, discard: world.discard });
    assertInvariants(s);
    const o = observe(s, 0), legal = legalActions(s);
    assert.equal(countingV1.chooseAction(o, legal, () => 0).cardId, world.expectedDiscard);
    analyses.push(analyzeCountingDecision(o, legal));
  }
  const cost = (i, cardId) => analyses[i].candidates.find(c => c.action.cardId === cardId).cost;
  assert.ok(cost(0, 21) < cost(0, 35));
  assert.ok(cost(1, 35) < cost(1, 21));
});

test('counting cannot distinguish hidden opponent/stock worlds in any decision phase', () => {
  let s = dealRound(createMatch(1), shuffle(stream(20261012, 'counting-leak')));
  for (const phase of ['opening', 'draw', 'discard']) {
    if (phase === 'draw') { s = applyAction(s, 0, { type: 'pass' }).state; s = applyAction(s, 1, { type: 'pass' }).state; }
    if (phase === 'discard') s = applyAction(s, 0, { type: 'draw', source: 'stock' }).state;
    const changed = structuredClone(s), hidden = [...s.hands[1], ...s.stock].reverse();
    changed.hands[1] = hidden.slice(0, 10); changed.stock = hidden.slice(10);
    const a = observe(s, 0), b = observe(changed, 0);
    assert.deepEqual(countPublicCards(a), countPublicCards(b));
    assert.deepEqual(countingV1.chooseAction(a, legalActions(s), stream(87)), countingV1.chooseAction(b, legalActions(changed), stream(87)));
  }
});

test('counting policy version/parameters are explicit; new config definitions default to counting', () => {
  assert.equal(policyFromDefinition({ id: 'trial', parameters: { futureWeight: 2 } }).countingVersion, 'public-counting.1');
  assert.equal(policyFromDefinition('baseline-v4'), baselineV4);
  assert.throws(() => createCountingPolicy({ parameters: { invented: 1 } }), /Invalid/);
  assert.throws(() => createCountingPolicy({ parameters: { futureWeight: 2 } }), /frozen/);
  assert.throws(() => createCountingPolicy({ id: 'trial', parameters: { futureWeight: -1 } }), /Invalid/);
});

test('counting runs legally and deterministically; model mass remains correct over every debug observation', () => {
  const settings = { policies: [countingV1, baselineV4], seed: 'counting-replay-20261012', logLevel: 'debug' };
  const a = runMatch(settings), b = runMatch(settings);
  assert.deepEqual(a.match, b.match); assert.deepEqual(a.decisions, b.decisions);
  for (const d of a.decisions) {
    const c = countPublicCards(d.observation);
    near(sum(c.stockProbability), d.observation.stockCount);
    near(sum(c.opponentProbability), d.observation.opponentCardCount);
  }
});

test('counting parallel workers produce identical actions and logs', async () => {
  const settings = { jobs: makeJobs({ matches: 4, seed: 'counting-parallel-20261012' }),
    definitions: { A: 'counting-v1', B: 'baseline-v4' }, options: { logLevel: 'debug' } };
  const a = await runBatch({ ...settings, parallel: 1 }), b = await runBatch({ ...settings, parallel: 2 });
  const deterministic = rows => rows.map(({ result: { timing, ...rest }, ...job }) => ({ ...job, ...rest }));
  assert.deepEqual(deterministic(a), deterministic(b));
});
