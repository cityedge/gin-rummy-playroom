import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { shuffle } from '../core/cards.mjs';
import { createMatch, dealRound, applyAction, legalActions, observe, assertInvariants, ENGINE_VERSION } from '../core/engine.mjs';
import { best } from '../core/melds.mjs';
import { RULES_VERSION } from '../core/scoring.mjs';
import { policyMetadata } from '../agents/policies.mjs';
import { stream } from './random.mjs';

export function emptyMetrics() {
  return { decisions: 0, openingOpportunities: 0, passes: 0, discardDrawOpportunities: 0, discardDraws: 0,
    stockDraws: 0, immediateStockDiscards: 0, discards: 0, pickedByOpponent: 0,
    knockOpportunities: 0, knocks: 0, knockDeadwoodTotal: 0, gins: 0, undercutsSuffered: 0,
    lateKnockOpportunities: 0, lateKnocks: 0 };
}

export function runMatch({ policies, seed, seats = ['A', 'B'], dealer, maxActions = 20000,
  maxRounds = 1000, logLevel = 'normal', checkInvariants = true, onRound } = {}) {
  if (!Array.isArray(policies) || policies.length !== 2) throw new Error('Exactly two policies required');
  if (!['summary', 'normal', 'debug'].includes(logLevel)) throw new Error('Invalid log level');
  if (!Number.isSafeInteger(maxActions) || maxActions < 1 || !Number.isSafeInteger(maxRounds) || maxRounds < 1) throw new Error('Invalid stop limits');
  const started = performance.now();
  const initialDealer = dealer ?? Math.floor(stream(seed, 'dealer')() * 2);
  const rngs = seats.map(identity => stream(seed, 'policy', identity));
  let state = createMatch(initialDealer), actionIndex = 0, lastDiscarder = null, failedAction;
  const metrics = [emptyMetrics(), emptyMetrics()], rounds = [], decisions = [], privateEvents = [], transcript = createHash('sha256');
  const timings = [{ count: 0, totalMs: 0, maxMs: 0 }, { count: 0, totalMs: 0, maxMs: 0 }];
  const audit = data => transcript.update(JSON.stringify(data) + '\n');
  try {
    while (state.phase !== 'matchEnd') {
      if (state.round >= maxRounds) throw new Error('Round limit exceeded');
      state = dealRound(state, shuffle(stream(seed, 'deck', state.round + 1)));
      if (checkInvariants) assertInvariants(state);
      const roundDealer = state.dealer, scoresBefore = [...state.scores];
      lastDiscarder = null;
      audit({ type: 'deal', round: state.round, hands: state.hands, stock: state.stock, upcard: state.discard[0] });
      if (logLevel === 'debug') privateEvents.push({ round: state.round, type: 'deal', hands: state.hands, stock: state.stock, discard: state.discard });
      while (['opening', 'draw', 'discard'].includes(state.phase)) {
        if (actionIndex >= maxActions) throw new Error('Action limit exceeded');
        const p = state.current, legal = legalActions(state), observation = observe(state, p), m = metrics[p];
        const canKnock = legal.some(a => a.type === 'discard' && a.knock);
        const canPick = legal.some(a => a.type === 'draw' && a.source === 'discard');
        const clock = performance.now();
        failedAction = undefined;
        const action = policies[p].chooseAction(observation, legal, rngs[p]);
        failedAction = action;
        const duration = performance.now() - clock;
        timings[p].count++; timings[p].totalMs += duration; timings[p].maxMs = Math.max(timings[p].maxMs, duration);
        const before = state;
        const outcome = applyAction(state, p, action); // Never trust policy output.
        state = outcome.state;
        if (checkInvariants) assertInvariants(state);
        actionIndex++; m.decisions++;
        if (before.phase === 'opening') m.openingOpportunities++;
        if (canPick) m.discardDrawOpportunities++;
        if (canKnock) { m.knockOpportunities++; if (before.stock.length <= 10) m.lateKnockOpportunities++; }
        if (action.type === 'pass') m.passes++;
        if (action.type === 'draw') {
          if (action.source === 'stock') m.stockDraws++;
          else { m.discardDraws++; if (lastDiscarder !== null && lastDiscarder !== p) metrics[lastDiscarder].pickedByOpponent++; }
        }
        let discardedDeadwood = null;
        if (action.type === 'discard') {
          m.discards++; lastDiscarder = p;
          if (before.lastDraw.source === 'stock' && before.lastDraw.cardId === action.cardId) m.immediateStockDiscards++;
          discardedDeadwood = best(state.hands[p]).points;
          if (action.knock) {
            m.knocks++; m.knockDeadwoodTotal += discardedDeadwood;
            if (before.stock.length <= 10) m.lateKnocks++;
            if (state.result.kind === 'gin') m.gins++;
            if (state.result.kind === 'undercut') m.undercutsSuffered++;
          }
        }
        const decision = { index: actionIndex, round: state.round, player: p, phase: before.phase,
          stockCount: before.stock.length, canKnock, canPick, action: { ...action }, discardedDeadwood,
          publicEvents: outcome.publicEvents };
        audit(decision);
        if (logLevel === 'debug') {
          decisions.push({ ...decision, observation });
          privateEvents.push({ index: actionIndex, round: state.round, events: outcome.events });
        }
      }
      const r = state.result;
      const round = { round: state.round, dealer: roundDealer, firstPlayer: 1 - roundDealer,
        kind: r.kind, winner: r.winner, knocker: r.knocker ?? null, points: r.points,
        knockDw: r.knockDw ?? null, defDw: r.defDw ?? null, turns: state.turns,
        stockCount: state.stock.length, scoresBefore, scores: [...state.scores] };
      rounds.push(round); audit(round); onRound?.(round, state);
    }
  } catch (error) {
    error.reproduction = { seed, seats, initialDealer, actionIndex, action: failedAction ?? null,
      policies: policies.map(policyMetadata), rulesVersion: RULES_VERSION, engineVersion: ENGINE_VERSION,
      state, decisions, privateEvents, maxActions, maxRounds, message: error.message };
    throw error;
  }
  const match = { seed, seats, initialDealer, policies: policies.map(policyMetadata),
    rulesVersion: RULES_VERSION, engineVersion: ENGINE_VERSION,
    winner: state.result.winner, scores: state.scores, roundCount: rounds.length,
    actions: actionIndex, metrics, transcriptHash: transcript.digest('hex') };
  return { match, rounds, decisions, privateEvents, timing: { elapsedMs: performance.now() - started, policies: timings } };
}

export function makeJobs({ matches, seed, split = 'development', paired = true }) {
  if (!Number.isSafeInteger(matches) || matches < 1 || (paired && matches % 2)) throw new Error('Paired matches must be a positive even number');
  if (!['development', 'evaluation'].includes(split)) throw new Error('Invalid seed split');
  return Array.from({ length: matches }, (_, i) => ({ index: i, pair: paired ? Math.floor(i / 2) : i,
    seed: JSON.stringify([String(seed), split, paired ? Math.floor(i / 2) : i]),
    seats: paired && i % 2 ? ['B', 'A'] : ['A', 'B'] }));
}
