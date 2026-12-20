import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cards, shuffle } from '../src/core/cards.mjs';
import { best } from '../src/core/melds.mjs';
import { createMatch, dealRound, applyAction, observe, legalActions } from '../src/core/engine.mjs';
import { PREFERENCES, createPreferencePolicy, handTaste, preferredAfterDraw, summarizeDrawOutcomes, drawPreferenceCosts } from '../src/agents/preference-policy.mjs';
import { countingV1 } from '../src/agents/counting-policy.mjs';
import { policyFromDefinition, policyMetadata, noCountV1 } from '../src/agents/policies.mjs';
import { runMatch, makeJobs } from '../src/simulation/runner.mjs';
import { runBatch } from '../src/simulation/batch.mjs';
import { stream } from '../src/simulation/random.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test('recorded legal game positions: certainty and miss aversion choose a smaller guaranteed improvement', () => {
  const cases = JSON.parse(readFileSync(new URL('./fixtures/preference-draw-choices.json', import.meta.url), 'utf8'));
  const neutral = createPreferencePolicy();
  for (const { case: c, definition } of cases) {
    const policy = policyFromDefinition(definition), o = c.observation, legal = c.legalActions;
    const explanation = policy.explainDecision(o, legal);
    assert.ok(explanation.pickup.deadwood > explanation.stock.expectedDeadwood);
    assert.ok(explanation.pickup.deadwood < explanation.currentDeadwood);
    assert.ok(explanation.stock.missProbability > 0 && explanation.stock.missProbability < 1);
    near(explanation.outcomes.reduce((s, x) => s + x.probability, 0), 1);
    assert.equal(neutral.chooseAction(o, legal, stream(5)).source, 'stock');
    assert.equal(policy.chooseAction(o, legal, stream(5)).source, 'discard');
    assert.ok(explanation.pickupCost < explanation.stockCost);
  }
});

test('certainty preference and miss aversion can prefer a guaranteed smaller improvement', () => {
  const stock = summarizeDrawOutcomes(10, [{ probability: 0.5, deadwood: 4, score: 4 }, { probability: 0.5, deadwood: 10, score: 10 }]);
  assert.equal(stock.expectedImprovement, 3); assert.equal(stock.standardDeviation, 3); assert.equal(stock.missProbability, 0.5);
  const pickup = { deadwood: 8, score: 8 };
  const compare = p => drawPreferenceCosts(stock, pickup, 10, { ...PREFERENCES, ...p });
  assert.ok(compare({}).stockCost < compare({}).pickupCost);
  assert.ok(compare({ uncertaintyWeight: 0.5 }).stockCost > compare({ uncertaintyWeight: 0.5 }).pickupCost);
  assert.ok(compare({ missAversion: 4 }).stockCost > compare({ missAversion: 4 }).pickupCost);
  assert.ok(compare({ uncertaintyWeight: -0.5 }).stockCost < compare({}).stockCost);
  const useless = drawPreferenceCosts(stock, { deadwood: 10, score: 10 }, 10, { ...PREFERENCES, missAversion: 4 });
  assert.ok(useless.stockCost < useless.pickupCost); // A guaranteed miss is also penalized.
  const certainStock = summarizeDrawOutcomes(10, [{ probability: 1, deadwood: 7, score: 7 }]);
  const p = { ...PREFERENCES, uncertaintyWeight: 0.5 };
  assert.ok(drawPreferenceCosts(certainStock, pickup, 10, p).stockCost < compare(p).stockCost);
  for (const uncertaintyWeight of [-100, 100]) {
    const cost = compare({ uncertaintyWeight }).stockCost;
    assert.ok(cost >= 4 && cost <= 10);
  }
  const dominated = drawPreferenceCosts(stock, { deadwood: 10, score: 10 }, 10, { ...PREFERENCES, uncertaintyWeight: 100, missAversion: 4 });
  assert.ok(dominated.stockCost <= dominated.pickupCost);
  assert.throws(() => summarizeDrawOutcomes(10, [{ probability: 0.5, deadwood: 7, score: 7 }]), /distribution/);
});

test('hand tastes distinguish runs/sets and high/low rank without changing actual points', () => {
  const run = [0, 1, 2], set = [0, 13, 26];
  assert.equal(handTaste(run, { ...PREFERENCES, runBias: 1 }).bonus, 2.5);
  assert.equal(handTaste(set, { ...PREFERENCES, setBias: 1 }).bonus, 3);
  assert.equal(handTaste([11, 12, 0], PREFERENCES).runLinks, 1); // Q-K-A does not wrap.
  assert.ok(handTaste([10, 11, 12], { ...PREFERENCES, rankBias: 1 }).bonus > handTaste(run, { ...PREFERENCES, rankBias: 1 }).bonus);
  assert.ok(handTaste(run, { ...PREFERENCES, rankBias: -1 }).bonus > handTaste([10, 11, 12], { ...PREFERENCES, rankBias: -1 }).bonus);
  assert.equal(best(run).points, 0); assert.equal(best(set).points, 0);
  assert.deepEqual(handTaste([0, 13, 26, 1, 2], PREFERENCES), handTaste([2, 1, 26, 13, 0], PREFERENCES));
});

test('preferred after-draw score equals exhaustive legal options, including forbidden throwback', () => {
  const rng = stream(20261030, 'preference-draw-test');
  const p = { ...PREFERENCES, runBias: 2, setBias: -1, rankBias: 2 };
  for (let i = 0; i < 100; i++) {
    const all = shuffle(rng).slice(0, 11), hand = all.slice(0, 10), drawn = all[10];
    for (const forbidden of [true, false]) {
      const expected = Math.min(...(forbidden ? hand : all).map(c => {
        const next = all.filter(x => x !== c); return best(next).points - handTaste(next, p).bonus;
      }));
      near(preferredAfterDraw(hand, drawn, p, forbidden).score, expected);
    }
  }
});

test('zero preferences preserve all counting-v1 choices and historical match traces', () => {
  const neutral = createPreferencePolicy();
  const auditing = { ...countingV1, chooseAction(o, legal, rng) {
    assert.deepEqual(neutral.chooseAction(o, legal, stream(23)), countingV1.chooseAction(o, legal, stream(23)));
    return neutral.chooseAction(o, legal, rng);
  } };
  const settings = { seed: 'zero-preferences-20261030', logLevel: 'debug' };
  const old = runMatch({ ...settings, policies: [countingV1, noCountV1] });
  const current = runMatch({ ...settings, policies: [auditing, noCountV1] });
  assert.deepEqual(old.match, current.match); assert.deepEqual(old.decisions, current.decisions);
});

test('off prior reads no history; partial memory and secret-world isolation still apply', () => {
  let state = dealRound(createMatch(1), cards());
  state = applyAction(state, 0, { type: 'pass' }).state;
  state = applyAction(state, 1, { type: 'pass' }).state;
  state = applyAction(state, 0, { type: 'draw', source: 'stock' }).state;
  for (const mode of ['off', 'limited', 'full']) {
    const counting = mode === 'limited' ? { mode, memoryEvents: 0 } : { mode };
    const policy = createPreferencePolicy({ id: 'isolation-' + mode, counting, preferences: { uncertaintyWeight: 1, runBias: 2 } });
    const changed = structuredClone(state), hidden = [...changed.stock, ...changed.hands[1]].reverse();
    changed.hands[1] = hidden.slice(0, 10); changed.stock = hidden.slice(10);
    assert.deepEqual(policy.chooseAction(observe(state, 0), legalActions(state), stream(9)), policy.chooseAction(observe(changed, 0), legalActions(changed), stream(9)));
    if (mode === 'off') {
      const opening = dealRound(createMatch(1), cards());
      for (const scene of [opening, state]) {
        const observation=observe(scene,0), legal=legalActions(scene);
        const o = { ...observation };
        for (const key of ['publicHistory', 'discardPile', 'knownOpponentCards', 'opponentPickupHistory']) {
          Object.defineProperty(o, key, { get() { throw new Error('Forbidden history read'); } });
        }
        assert.deepEqual(policy.chooseAction(o, legal, stream(9)), policy.chooseAction(observation, legal, stream(9)));
      }
    }
  }
});

test('preference settings are explicit, immutable and cannot silently alter older families', () => {
  const def = { family: 'preference', id: 'test-pref', counting: { mode: 'limited', memoryEvents: 4 }, preferences: { pickupBias: -2, uncertaintyWeight: -1 } };
  const policy = policyFromDefinition(def), meta = policyMetadata(policy);
  assert.equal(meta.policyVersion, 'preferences.2'); assert.equal(meta.preferences.pickupBias, -2);
  assert.equal(meta.beliefVersion, 'public-memory.1');
  assert.throws(() => policy.preferences.pickupBias = 99, TypeError);
  assert.throws(() => createPreferencePolicy({ preferences: { imaginary: 1 } }), /Invalid/);
  assert.throws(() => createPreferencePolicy({ preferences: { missAversion: -1 } }), /Invalid/);
  assert.throws(() => createPreferencePolicy({ counting: { mode: 'limited' } }), /Invalid/);
  assert.throws(() => createPreferencePolicy({ id: 'counting-v1' }), /Reserved/);
  assert.throws(() => policyFromDefinition({ id: 'oops', preferences: { runBias: 2 } }), /family/);
});

test('preference families run legally and reproducibly in separate workers', async () => {
  const config = { jobs: makeJobs({ matches: 4, seed: 'preference-workers-20261030' }), definitions: {
    A: { family: 'preference', id: 'risk-low', preferences: { uncertaintyWeight: 1, rankBias: -2 } },
    B: { family: 'preference', id: 'run-off', counting: { mode: 'off' }, preferences: { runBias: 2 } } }, options: { logLevel: 'debug' } };
  const strip = rows => rows.map(({ result: { timing, ...result }, ...job }) => ({ ...job, result }));
  assert.deepEqual(strip(await runBatch({ ...config, parallel: 1 })), strip(await runBatch({ ...config, parallel: 2 })));
});
