import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runMatch, makeJobs } from '../src/simulation/runner.mjs';
import { runBatch } from '../src/simulation/batch.mjs';
import { stream } from '../src/simulation/random.mjs';
import { baselineV4, deadwoodReference, createHeuristic } from '../src/agents/policies.mjs';
import { summarize, csv } from '../src/evaluation/metrics.mjs';

const config = { policies: [baselineV4, deadwoodReference], seed: '20261012', logLevel: 'debug' };
test('identical seeds reproduce match, every action, private log and rounds (exclude clocks)', () => {
  const a = runMatch(config), b = runMatch(config);
  assert.deepEqual(a.match, b.match); assert.deepEqual(a.rounds, b.rounds);
  assert.deepEqual(a.decisions, b.decisions); assert.deepEqual(a.privateEvents, b.privateEvents);
  assert.ok(a.match.scores[a.match.winner] >= 100);
  assert.equal(a.rounds.reduce((n, r) => n + r.points, 0), a.match.scores.reduce((n, s) => n + s, 0));
});
test('policy RNG consumption cannot perturb deck or dealer RNG streams', () => {
  const noisy = { ...deadwoodReference, chooseAction(o, l, rng) { for (let i = 0; i < 173; i++) rng(); return deadwoodReference.chooseAction(o, l); } };
  const a = runMatch({ ...config, policies: [deadwoodReference, deadwoodReference] });
  const b = runMatch({ ...config, policies: [noisy, deadwoodReference] });
  assert.deepEqual(a.match, b.match); assert.deepEqual(a.privateEvents, b.privateEvents);
  assert.deepEqual(Array.from({length:20},stream(123,'deck')),Array.from({length:20},stream(123,'deck')));
});
test('bad actions and stopping limits are failures with reproduction data', () => {
  const illegal = { id: 'illegal-test', policyVersion: '1', parameters: {}, chooseAction: () => ({ type: 'discard', cardId: -1, knock: true }) };
  assert.throws(() => runMatch({ policies: [illegal, illegal], seed: 'illegal' }), e => {
    assert.match(e.message, /Illegal/); assert.equal(e.reproduction.seed, 'illegal');
    assert.equal(e.reproduction.action.cardId, -1); assert.ok(e.reproduction.state.stock.length); return true;
  });
  assert.throws(() => runMatch({ ...config, maxActions: 1 }), /Action limit/);
  assert.throws(() => runMatch({ ...config, maxRounds: 1 }), /Round limit/);
});
test('seat pairing and held-out seed namespaces are explicit', () => {
  const a = makeJobs({ matches: 4, seed: 20261012 });
  assert.equal(a[0].seed, a[1].seed); assert.deepEqual(a[0].seats, ['A','B']); assert.deepEqual(a[1].seats, ['B','A']);
  assert.notEqual(a[0].seed, a[2].seed);
  assert.notEqual(a[0].seed, makeJobs({ matches: 4, seed: 20261012, split: 'evaluation' })[0].seed);
  assert.throws(() => makeJobs({ matches: 3, seed: 0 }), /even/);
});
test('worker count 1 vs 2 preserves all deterministic outputs and deck pairing', async () => {
  const args = { jobs: makeJobs({ matches: 4, seed: 'parallel-20261012' }), definitions: { A: 'baseline-v4', B: 'deadwood-reference' }, options: { logLevel: 'debug' } };
  const one = await runBatch({ ...args, parallel: 1 }), two = await runBatch({ ...args, parallel: 2 });
  const deterministic = rows => rows.map(({ result: { timing, ...r }, ...job }) => ({ ...job, ...r }));
  assert.deepEqual(deterministic(one), deterministic(two));
  assert.deepEqual(one[0].result.privateEvents[0], one[1].result.privateEvents[0]);
  assert.equal(one[0].result.match.initialDealer, one[1].result.match.initialDealer);
});
test('metrics count decision opportunities once, serialize null rates and escape CSV', () => {
  const r = runMatch(config), rows = summarize([r.match], r.rounds);
  for (const p of [0,1]) {
    const decisions = r.decisions.filter(d => d.player === p);
    assert.equal(r.match.metrics[p].knockOpportunities, decisions.filter(d => d.canKnock).length);
    assert.equal(r.match.metrics[p].discardDrawOpportunities, decisions.filter(d => d.canPick).length);
    assert.ok(rows[p].knockRate === null || rows[p].knockRate <= 1);
    assert.equal(rows[p].rounds, r.rounds.length);
    assert.equal(rows[p].ginRounds + rows[p].knockRounds + rows[p].undercutRounds + rows[p].stockTies, r.rounds.length);
  }
  assert.equal(csv([{ text: 'a,"b', missing: null }]), '"text","missing"\n"a,""b",\n');
});
test('parameters are validated, immutable and baseline cannot silently change', () => {
  assert.throws(() => createHeuristic({ parameters: { pretendStrength: 10 } }), /Invalid/);
  assert.throws(() => createHeuristic({ parameters: { jitter: -1 } }), /Invalid/);
  assert.throws(() => createHeuristic({ id: 'baseline-v4', parameters: { riskSet: 3 } }), /frozen/);
  const variant = createHeuristic({ id: 'test-only', parameters: { riskSet: 3 } });
  assert.equal(variant.parameters.riskSet, 3); assert.equal(baselineV4.parameters.riskSet, 2.5);
  assert.throws(() => variant.parameters.riskSet = 100, TypeError);
});
test('core has no time, DOM, direct randomness or policy imports', () => {
  for (const file of ['cards','melds','scoring','engine']) {
    const source = readFileSync(new URL(`../src/core/${file}.mjs`, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /\b(?:setTimeout|setInterval|document|window|performance)\b|Math\.random|Date\.|from ['"].*agents/);
  }
});
