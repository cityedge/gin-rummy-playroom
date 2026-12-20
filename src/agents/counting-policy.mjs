import { rank, suit, val } from '../core/cards.mjs';
import { best, layouts } from '../core/melds.mjs';
import { deepFreeze } from '../core/engine.mjs';
import { countPublicCards, COUNTING_VERSION } from './counting.mjs';
import { futuresByDiscard } from './hand-evaluation.mjs';

export const COUNTING_PARAMETERS = deepFreeze({ futureWeight: 1, pickupMargin: 0,
  riskSet: 2.5, riskRun: 1.2, jitter: 0.15, ginReward: 60,
  lowDeadwoodReward: 12, knockableReward: 7,
  earlyKnockLimit: 6, lateAfterTurns: 5, lateStock: 10 });

// Exact minimum deadwood after one draw and one legal discard. Every legal
// ten-card layout is also an eleven-card layout with its discarded card unmatched.
// Enumerating layouts avoids running best() separately for all eleven discards.
export function deadwoodAfterDraw(hand, drawn, forbidDrawnDiscard = false) {
  let minimum = Infinity;
  for (const layout of layouts([...hand, drawn])) {
    let removable = -1;
    for (const c of layout.deadwood) {
      if (!forbidDrawnDiscard || c !== drawn) removable = Math.max(removable, val(c));
    }
    if (removable >= 0) minimum = Math.min(minimum, layout.points - removable);
  }
  return minimum;
}

export function stockDrawExpectation(hand, counts) {
  const current = best(hand).points;
  if (counts.stockCount === 0) return { current, expectedDeadwood: current, expectedImprovement: 0, outs: [] };
  let expectedDeadwood = 0;
  const outs = [];
  for (const c of counts.unknownCards) {
    const dw = deadwoodAfterDraw(hand, c);
    expectedDeadwood += counts.nextStockProbability[c] * dw;
    if (dw < current) outs.push(c);
  }
  return { current, expectedDeadwood, expectedImprovement: Math.max(0, current - expectedDeadwood), outs };
}

export function analyzeCountingDecision(observation, legal, params = COUNTING_PARAMETERS, knowledge) {
  const counts = knowledge?.counts ?? countPublicCards(observation), hand = observation.ownHand;
  const knownOpponentCards = knowledge?.knownOpponentCards ?? observation.knownOpponentCards;
  if (observation.phase !== 'discard') {
    const pickup = legal.find(a => a.source === 'discard');
    const stock = stockDrawExpectation(hand, counts);
    const pickupDeadwood = pickup ? deadwoodAfterDraw(hand, observation.topDiscard, true) : null;
    return { counts, stock, pickupDeadwood };
  }
  const futures = futuresByDiscard(hand, counts);
  const candidates = legal.filter(a => !a.knock).map(action => {
    const future = futures.get(action.cardId);
    const dw = future.current;
    const risk = knownOpponentCards.reduce((sum, k) => sum + (rank(k) === rank(action.cardId)
      ? params.riskSet : suit(k) === suit(action.cardId) && Math.abs(rank(k) - rank(action.cardId)) <= 2 ? params.riskRun : 0), 0);
    // After a discard with stock at two, there is no next turn to improve on.
    const improvement = observation.stockCount > 2 ? future.expectedImprovement : 0;
    let cost = dw - params.futureWeight * improvement + risk;
    if (dw === 0) cost -= params.ginReward;
    else if (dw <= 7) cost -= params.lowDeadwoodReward;
    else if (dw <= 10) cost -= params.knockableReward;
    return { action, deadwood: dw, expectedImprovement: improvement, outs: future.outs, cost };
  });
  return { counts, candidates };
}

export function createCountingPolicy({ id = 'counting-v1', parameters = {} } = {}) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(id) || ['baseline-v4', 'deadwood-reference', 'no-count-v1', 'limited-count-v1'].includes(id)) throw new Error('Invalid counting policy id');
  const params = { ...COUNTING_PARAMETERS, ...parameters };
  for (const [key, value] of Object.entries(params)) {
    if (!(key in COUNTING_PARAMETERS) || !Number.isFinite(value) || value < 0) throw new Error(`Invalid counting parameter: ${key}`);
  }
  if (id === 'counting-v1' && Object.keys(params).some(k => params[k] !== COUNTING_PARAMETERS[k])) throw new Error('counting-v1 parameters are frozen; use a new id');
  return deepFreeze({ id, policyVersion: 'counting.1', countingVersion: COUNTING_VERSION, parameters: params,
    chooseAction(o, legal, rng) {
      if (legal.length === 1) return legal[0];
      const analysis = analyzeCountingDecision(o, legal, params);
      return chooseCountingAction(o, legal, rng, params, analysis);
    } });
}

// Shared decision rule so memory experiments change knowledge, not scoring.
export function chooseCountingAction(o, legal, rng, params, analysis) {
  if (o.phase !== 'discard') {
    const pickup = legal.find(a => a.source === 'discard');
    // Opening stock expectation is a heuristic for passing; the dealer's
    // subsequent choice is not searched. At draw phase this is a one-draw comparison.
    if (pickup && analysis.pickupDeadwood < analysis.stock.expectedDeadwood - params.pickupMargin) return pickup;
    return legal.find(a => a.type === 'pass') ?? legal.find(a => a.source === 'stock');
  }
  let chosen, cost = Infinity;
  for (const candidate of analysis.candidates) {
    const value = candidate.cost + rng() * params.jitter;
    if (value < cost) { chosen = candidate; cost = value; }
  }
  const dw = chosen.deadwood;
  const knock = dw === 0 || (dw <= 10 && (dw <= params.earlyKnockLimit || o.turns > params.lateAfterTurns || o.stockCount <= params.lateStock));
  return (knock && legal.find(a => a.cardId === chosen.action.cardId && a.knock)) || chosen.action;
}

export const countingV1 = createCountingPolicy();
