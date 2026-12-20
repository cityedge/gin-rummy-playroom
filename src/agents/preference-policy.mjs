import { cards, rank, suit } from '../core/cards.mjs';
import { best } from '../core/melds.mjs';
import { deepFreeze } from '../core/engine.mjs';
import { countPublicCards, countRememberedCards, COUNTING_VERSION, MEMORY_COUNTING_VERSION } from './counting.mjs';
import { createCountingPolicy, analyzeCountingDecision, chooseCountingAction, deadwoodAfterDraw } from './counting-policy.mjs';
import { deadwoodByDiscard } from './hand-evaluation.mjs';

export const PREFERENCE_VERSION = 'preferences.2';
export const PREFERENCES = deepFreeze({ runBias: 0, setBias: 0, rankBias: 0,
  pickupBias: 0, uncertaintyWeight: 0, missAversion: 0 });

// Shape scores count relationships, NOT melds. Overlapping links are deliberate
// subjective heuristics; actual deadwood and scoring always use the rule engine.
export function handTaste(hand, preferences) {
  let runLinks = 0, setLinks = 0;
  for (let i = 0; i < hand.length; i++) for (let j = i + 1; j < hand.length; j++) {
    if (rank(hand[i]) === rank(hand[j])) setLinks++;
    if (suit(hand[i]) === suit(hand[j])) {
      const gap = Math.abs(rank(hand[i]) - rank(hand[j]));
      if (gap === 1) runLinks++;
      else if (gap === 2) runLinks += 0.5;
    }
  }
  const rankTilt = hand.reduce((n, c) => n + (rank(c) - 7) / 6, 0);
  return { runLinks, setLinks, rankTilt,
    bonus: preferences.runBias * runLinks + preferences.setBias * setLinks + preferences.rankBias * rankTilt };
}

function knowledge(o, counting) {
  if (counting.mode === 'full') return { counts: countPublicCards(o), knownOpponentCards: o.knownOpponentCards };
  if (counting.mode === 'limited') {
    const counts = countRememberedCards(o, counting.memoryEvents);
    return { counts, knownOpponentCards: counts.knownOpponentCards };
  }
  // No counting of previous cards. This deliberately uninformed one-draw prior
  // only excludes one's CURRENT hand and exposed top; unseen past discards may
  // incorrectly remain possible. No history or buried pile identities are read.
  const unknownCards = cards().filter(c => !o.ownHand.includes(c) && c !== o.topDiscard);
  return { knownOpponentCards: [], counts: { countingVersion: 'visible-prior.1', stockCount: o.stockCount, unknownCards,
    nextStockProbability: cards().map(c => unknownCards.includes(c) ? 1 / unknownCards.length : 0) } };
}

export function preferredAfterDraw(hand, drawn, preferences, forbidDrawnDiscard = false) {
  if (!preferences.runBias && !preferences.setBias && !preferences.rankBias) {
    const deadwood = deadwoodAfterDraw(hand, drawn, forbidDrawnDiscard);
    return { deadwood, score: deadwood, bonus: 0 };
  }
  const expanded = [...hand, drawn];
  const points = deadwoodByDiscard(expanded);
  let result;
  for (const drop of forbidDrawnDiscard ? hand : expanded) {
    const next = expanded.filter(c => c !== drop), deadwood = points[drop];
    const bonus = handTaste(next, preferences).bonus, score = deadwood - bonus;
    if (!result || score < result.score) result = { deadwood, score, bonus };
  }
  return result;
}

export function summarizeDrawOutcomes(currentDeadwood, outcomes) {
  const mass = outcomes.reduce((n, x) => n + x.probability, 0);
  if (!outcomes.length || Math.abs(mass - 1) > 1e-9 || outcomes.some(x => !Number.isFinite(x.probability) || x.probability < 0 || !Number.isFinite(x.deadwood) || !Number.isFinite(x.score))) {
    throw new Error('Invalid draw outcome distribution');
  }
  const expectedDeadwood = outcomes.reduce((n, x) => n + x.probability * x.deadwood, 0);
  const expectedScore = outcomes.reduce((n, x) => n + x.probability * x.score, 0);
  const variance = outcomes.reduce((n, x) => n + x.probability * (x.deadwood - expectedDeadwood) ** 2, 0);
  const missProbability = outcomes.reduce((n, x) => n + (x.deadwood >= currentDeadwood ? x.probability : 0), 0);
  const scoreBoundsByMiss = [false, true].map(miss => {
    const scores = outcomes.filter(x => x.probability > 0 && (x.deadwood >= currentDeadwood) === miss).map(x => x.score);
    return scores.length ? { miss, minimum: Math.min(...scores), maximum: Math.max(...scores) } : null;
  }).filter(Boolean);
  return { expectedDeadwood, expectedScore, expectedImprovement: currentDeadwood - expectedDeadwood,
    standardDeviation: Math.sqrt(Math.max(0, variance)), missProbability, scoreBoundsByMiss };
}

export function drawPreferenceCosts(stock, pickup, currentDeadwood, preferences) {
  const expectation = stock.expectedScore + preferences.missAversion * stock.missProbability;
  const minimum = Math.min(...stock.scoreBoundsByMiss.map(b => b.minimum + preferences.missAversion * Number(b.miss)));
  const maximum = Math.max(...stock.scoreBoundsByMiss.map(b => b.maximum + preferences.missAversion * Number(b.miss)));
  const requestedRiskAdjustment = preferences.uncertaintyWeight * stock.standardDeviation;
  // Risk attitude must not value a lottery outside its possible utility range.
  // In particular, pure risk aversion cannot prefer a guaranteed no-improvement
  // pickup over stock that can only improve or be thrown back. Pickup bias is
  // a separate, deliberate taste and is not covered by this dominance guard.
  const riskAdjustment = Math.min(maximum - expectation, Math.max(minimum - expectation, requestedRiskAdjustment));
  return { stockCost: Math.min(maximum, Math.max(minimum, expectation + riskAdjustment)), riskAdjustment, requestedRiskAdjustment,
    pickupCost: pickup ? pickup.score + preferences.missAversion * Number(pickup.deadwood >= currentDeadwood) - preferences.pickupBias : null };
}

export function analyzePreferenceDecision(o, legal, parameters, counting, preferences) {
  const known = knowledge(o, counting);
  if (o.phase === 'discard') {
    const analysis = analyzeCountingDecision(o, legal, parameters, known);
    return { ...analysis, candidates: analysis.candidates.map(c => {
      const taste = handTaste(o.ownHand.filter(id => id !== c.action.cardId), preferences);
      return { ...c, taste, cost: c.cost - taste.bonus };
    }) };
  }
  const currentDeadwood = best(o.ownHand).points;
  const outcomes = known.counts.unknownCards.map(cardId => ({ cardId,
    probability: known.counts.nextStockProbability[cardId], ...preferredAfterDraw(o.ownHand, cardId, preferences) }));
  const stock = summarizeDrawOutcomes(currentDeadwood, outcomes);
  const pickup = legal.some(a => a.source === 'discard') ? preferredAfterDraw(o.ownHand, o.topDiscard, preferences, true) : null;
  return { kind: 'preference-draw', beliefVersion: known.counts.countingVersion, currentDeadwood, stock, pickup,
    ...drawPreferenceCosts(stock, pickup, currentDeadwood, preferences), outcomes };
}

export function createPreferencePolicy({ id = 'preference-neutral', parameters = {}, counting = { mode: 'full' }, preferences = {} } = {}) {
  if (['counting-v1', 'baseline-v4', 'deadwood-reference', 'limited-count-v1', 'no-count-v1'].includes(id)) throw new Error('Reserved preference policy id');
  if (!counting || !['off', 'limited', 'full'].includes(counting.mode) ||
      Object.keys(counting).some(k => !['mode', 'memoryEvents'].includes(k)) ||
      (counting.mode === 'limited' ? !Number.isSafeInteger(counting.memoryEvents) || counting.memoryEvents < 0 : counting.memoryEvents !== undefined)) throw new Error('Invalid preference counting mode');
  const taste = { ...PREFERENCES, ...preferences };
  for (const [key, value] of Object.entries(taste)) {
    if (!(key in PREFERENCES) || !Number.isFinite(value) || (key === 'missAversion' && value < 0)) throw new Error(`Invalid preference: ${key}`);
  }
  const base = createCountingPolicy({ id, parameters }), ability = { ...counting };
  const analyze = (o, legal) => analyzePreferenceDecision(o, legal, base.parameters, ability, taste);
  // Explicit opt-in for stateless repeated experiments: only deterministic
  // evaluation is shared. Every invocation still consumes its own policy RNG.
  const prepareDecision = (o, legal) => {
    if (legal.length === 1) return () => legal[0];
    const a = analyze(o, legal);
    if (o.phase === 'discard') return rng => chooseCountingAction(o, legal, rng, base.parameters, a);
    const action = a.pickup && a.pickupCost < a.stockCost - base.parameters.pickupMargin
      ? legal.find(x => x.source === 'discard') : legal.find(x => x.type === 'pass') ?? legal.find(x => x.source === 'stock');
    return () => action;
  };
  return deepFreeze({ id, policyVersion: PREFERENCE_VERSION, parameters: base.parameters, counting: ability, preferences: taste,
    beliefVersion: counting.mode === 'full' ? COUNTING_VERSION : counting.mode === 'limited' ? MEMORY_COUNTING_VERSION : 'visible-prior.1',
    prepareDecision,
    chooseAction(o, legal, rng) { return prepareDecision(o, legal)(rng); },
    explainDecision(o, legal) { return o.phase === 'discard' || legal.length === 1 ? null : analyze(o, legal); } });
}
