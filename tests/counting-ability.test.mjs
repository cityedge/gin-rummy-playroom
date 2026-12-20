import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cards, shuffle } from '../src/core/cards.mjs';
import { createMatch, dealRound, applyAction, observe, legalActions } from '../src/core/engine.mjs';
import { countPublicCards, countRememberedCards } from '../src/agents/counting.mjs';
import { countingV1 } from '../src/agents/counting-policy.mjs';
import { createAbilityPolicy, noCountV1, limitedCountV1, getPolicy, policyMetadata, policyFromDefinition } from '../src/agents/policies.mjs';
import { stream } from '../src/simulation/random.mjs';
import { runMatch, makeJobs } from '../src/simulation/runner.mjs';
import { runBatch } from '../src/simulation/batch.mjs';
import { fixture } from './helpers.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);
const sum = a => a.reduce((x, y) => x + y, 0);
const forbidden = () => { throw new Error('Forbidden information accessed'); };

test('no-count policy does not access any card history or distribution inputs', () => {
  let s = dealRound(createMatch(1), shuffle(stream(20261016, 'off-access')));
  for (const phase of ['opening', 'draw', 'discard']) {
    if (phase === 'draw') { s = applyAction(s, 0, { type: 'pass' }).state; s = applyAction(s, 1, { type: 'pass' }).state; }
    if (phase === 'discard') s = applyAction(s, 0, { type: 'draw', source: 'stock' }).state;
    const o = observe(s, 0), restricted = { ...o };
    for (const key of ['publicHistory', 'discardPile', 'knownOpponentCards', 'opponentPickupHistory', 'opponentCardCount']) {
      Object.defineProperty(restricted, key, { get: forbidden });
    }
    const legal = legalActions(s);
    assert.deepEqual(noCountV1.chooseAction(restricted, legal, stream(1)), noCountV1.chooseAction(o, legal, stream(1)));
  }
});

test('limited memory cannot read buried pile identities or cached opponent history', () => {
  let s = dealRound(createMatch(1), shuffle(stream(20261016, 'limited-access')));
  s = applyAction(s, 0, { type: 'draw', source: 'discard' }).state;
  const o = observe(s, 0), restricted = { ...o,
    discardPile: new Proxy(o.discardPile, { get(target, key) { return key === 'length' ? target.length : forbidden(); } }) };
  for (const key of ['knownOpponentCards', 'opponentPickupHistory']) Object.defineProperty(restricted, key, { get: forbidden });
  assert.deepEqual(limitedCountV1.chooseAction(restricted, legalActions(s), stream(1)), limitedCountV1.chooseAction(o, legalActions(s), stream(1)));
});

test('forgotten cards remain uncertain; memory length changes beliefs without invalid probability mass', () => {
  const settings = { policies: [limitedCountV1, noCountV1], seed: 'memory-mass-20261016', logLevel: 'debug' };
  const game = runMatch(settings);
  let forgotten = 0, observationsWithPickups = 0;
  for (const { observation: o } of game.decisions) {
    const exact = countPublicCards(o);
    let previousUnknown = 52;
    for (const memory of [0, 1, 4, 8, 100000]) {
      const c = countRememberedCards(o, memory);
      const missing = c.forgottenDiscardCount ?? 0;
      assert.equal(c.unknownCards.length, o.stockCount + c.hiddenOpponentCount + missing);
      assert.ok(c.unknownCards.length <= previousUnknown); previousUnknown = c.unknownCards.length;
      near(sum(c.stockProbability), o.stockCount);
      near(sum(c.opponentProbability), o.opponentCardCount);
      near(sum(c.forgottenDiscardProbability ?? []), missing);
      near(sum(c.nextStockProbability), 1);
      for (const p of [...c.rankDistributions, ...c.suitDistributions]) near(sum(p), 1);
      for (const card of cards()) {
        near(c.stockProbability[card] + c.opponentProbability[card] + (c.forgottenDiscardProbability?.[card] ?? 0)
          + Number(o.ownHand.includes(card)) + Number(c.rememberedDiscards.includes(card)), 1);
      }
      if (memory === 0 && missing) forgotten++;
      if (memory === 100000) {
        assert.deepEqual(c.stockProbability, exact.stockProbability);
        assert.deepEqual(c.opponentProbability, exact.opponentProbability);
        assert.deepEqual(c.rankDistributions, exact.rankDistributions);
      }
    }
    if (o.knownOpponentCards.length) observationsWithPickups++;
  }
  assert.ok(forgotten > 0); assert.ok(observationsWithPickups > 0);
  const replay = runMatch(settings);
  assert.deepEqual(game.match, replay.match); assert.deepEqual(game.decisions, replay.decisions);
});

test('forgotten public identities do not influence limited/off choices, while full memory uses them', () => {
  const { hand, worlds } = JSON.parse(readFileSync(new URL('./fixtures/counting-choice.json', import.meta.url), 'utf8'));
  const results = [];
  for (const world of worlds) {
    const publicHistory = world.discard.map((cardId, i) => ({ type: 'discard', player: i % 2, cardId }));
    const s = fixture({ hands: [hand, world.opponent], stock: world.stock, discard: world.discard, publicHistory });
    const o = observe(s, 0), legal = legalActions(s);
    const limited = createAbilityPolicy({ id: 'one-event', counting: { mode: 'limited', memoryEvents: 1 } });
    results.push({ beliefs: countRememberedCards(o, 1), limited: limited.chooseAction(o, legal, stream(9)),
      off: noCountV1.chooseAction(o, legal, stream(9)), full: countingV1.chooseAction(o, legal, stream(9)) });
    const guardedHistory = publicHistory.map((e, i) => i === publicHistory.length - 1 ? e : { type: 'discard', get cardId() { return forbidden(); } });
    assert.deepEqual(countRememberedCards({ ...o, publicHistory: guardedHistory }, 1), results.at(-1).beliefs);
  }
  assert.deepEqual(results[0].beliefs, results[1].beliefs);
  assert.deepEqual(results[0].limited, results[1].limited);
  assert.deepEqual(results[0].off, results[1].off);
  assert.notDeepEqual(results[0].full, results[1].full);
});

test('full ability retains counting-v1 actions; full-history limited ability converges to them', () => {
  const full = createAbilityPolicy({ id: 'full-test', counting: { mode: 'full' } });
  const all = createAbilityPolicy({ id: 'all-test', counting: { mode: 'limited', memoryEvents: 100000 } });
  const reference = runMatch({ policies: [countingV1, noCountV1], seed: 'ability-convergence-20261016', logLevel: 'debug' });
  // Legal actions can be reconstructed from the player's hand and phase by
  // replaying the recorded game, rather than inventing a second rules engine.
  const makeAuditPolicy = policy => ({ ...countingV1, chooseAction(o, legal, rng) {
    assert.deepEqual(policy.chooseAction(o, legal, stream(27)), countingV1.chooseAction(o, legal, stream(27)));
    return countingV1.chooseAction(o, legal, rng);
  } });
  for (const policy of [full, all]) {
    const replay = runMatch({ policies: [makeAuditPolicy(policy), noCountV1], seed: 'ability-convergence-20261016', logLevel: 'debug' });
    assert.deepEqual(replay.decisions, reference.decisions);
  }
});

test('ability config validates mode/memory, records settings and protects registered identities', () => {
  for (const counting of [{ mode: 'x' }, { mode: 'limited' }, { mode: 'limited', memoryEvents: -1 },
    { mode: 'limited', memoryEvents: 0.5 }, { mode: 'full', memoryEvents: 2 }, { mode: 'off', precision: 0.1 }]) {
    assert.throws(() => createAbilityPolicy({ counting }), /Invalid/);
  }
  assert.throws(() => createAbilityPolicy({ id: 'counting-v1' }), /Reserved/);
  assert.throws(() => countRememberedCards({}, Infinity), /Invalid/);
  const definition = { family: 'ability', id: 'memory-four', counting: { mode: 'limited', memoryEvents: 4 }, parameters: { futureWeight: 2 } };
  const policy = policyFromDefinition(definition);
  assert.deepEqual(policyMetadata(policy).counting, definition.counting);
  assert.equal(policyMetadata(policy).parameters.futureWeight, 2);
  assert.throws(() => policy.counting.memoryEvents = 99, TypeError);
  assert.equal(getPolicy('no-count-v1'), noCountV1);
  assert.equal(getPolicy('limited-count-v1'), limitedCountV1);
  assert.equal(policyFromDefinition({ id: 'off', counting: { mode: 'off' } }).counting.mode, 'off');
  assert.throws(() => policyFromDefinition({ family: 'counting', counting: { mode: 'off' } }), /family/);
});

test('ability settings survive worker serialization and parallelism preserves all game logs', async () => {
  const settings = { jobs: makeJobs({ matches: 4, seed: 'ability-workers-20261016' }),
    definitions: { A: { family: 'ability', id: 'memory-four', counting: { mode: 'limited', memoryEvents: 4 } }, B: 'no-count-v1' },
    options: { logLevel: 'debug' } };
  const a = await runBatch({ ...settings, parallel: 1 }), b = await runBatch({ ...settings, parallel: 2 });
  const stable = rows => rows.map(({ result: { timing, ...rest }, ...job }) => ({ ...job, ...rest }));
  assert.deepEqual(stable(a), stable(b));
});
