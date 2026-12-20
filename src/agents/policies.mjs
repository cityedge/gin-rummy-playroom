import { rank, suit } from '../core/cards.mjs';
import { best } from '../core/melds.mjs';
import { deepFreeze } from '../core/engine.mjs';
import { countingV1, createCountingPolicy, analyzeCountingDecision, chooseCountingAction } from './counting-policy.mjs';
import { countRememberedCards, MEMORY_COUNTING_VERSION } from './counting.mjs';
import { createPreferencePolicy } from './preference-policy.mjs';

// Parameters describe decisions, not claimed strength or personality.
export const BASELINE_PARAMETERS = deepFreeze({ setPair: 2.4, runAdjacent: 2, runGap: 1,
  pickupMargin: 0.75, riskSet: 2.5, riskRun: 1.2, jitter: 0.15,
  ginReward: 60, lowDeadwoodReward: 12, knockableReward: 7,
  earlyKnockLimit: 6, lateAfterTurns: 5, lateStock: 10 });

export function potential(hand, params = BASELINE_PARAMETERS) {
  const result = best(hand), x = result.deadwood;
  let near = 0;
  for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) {
    const r1 = rank(x[i]), r2 = rank(x[j]);
    if (r1 === r2) near += params.setPair;
    else if (suit(x[i]) === suit(x[j])) {
      if (Math.abs(r1 - r2) === 1) near += params.runAdjacent;
      if (Math.abs(r1 - r2) === 2) near += params.runGap;
    }
  }
  return result.points - near;
}

export function createHeuristic({ id = 'heuristic', parameters = {} } = {}) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(id) || ['deadwood-reference', 'counting-v1', 'no-count-v1', 'limited-count-v1'].includes(id)) throw new Error('Invalid heuristic id');
  const params = { ...BASELINE_PARAMETERS, ...parameters };
  for (const [key, value] of Object.entries(params)) {
    if (!(key in BASELINE_PARAMETERS) || !Number.isFinite(value) || value < 0) throw new Error(`Invalid policy parameter: ${key}`);
  }
  if (id === 'baseline-v4' && Object.keys(params).some(k => params[k] !== BASELINE_PARAMETERS[k])) throw new Error('baseline-v4 parameters are frozen; use a new id');
  return deepFreeze({ id, policyVersion: 'heuristic-v4.1', parameters: params,
    chooseAction(observation, legal, rng) {
      const hand = observation.ownHand;
      if (observation.phase !== 'discard') {
        const pickup = legal.find(a => a.type === 'draw' && a.source === 'discard');
        if (pickup) {
          const expanded = [...hand, observation.topDiscard];
          const after = Math.min(...hand.map(c => potential(expanded.filter(x => x !== c), params)));
          if (after < potential(hand, params) - params.pickupMargin) return pickup;
        }
        return legal.find(a => a.type === 'pass') ?? legal.find(a => a.source === 'stock');
      }
      let selected, selectedDw, minCost = Infinity;
      for (const action of legal) {
        if (action.knock) continue;
        const c = action.cardId, next = hand.filter(x => x !== c), a = best(next);
        const risk = observation.opponentPickupHistory.reduce((sum, k) => sum + (rank(k) === rank(c)
          ? params.riskSet : suit(k) === suit(c) && Math.abs(rank(k) - rank(c)) <= 2 ? params.riskRun : 0), 0);
        let cost = potential(next, params) + risk + rng() * params.jitter;
        if (a.points === 0) cost -= params.ginReward;
        else if (a.points <= 7) cost -= params.lowDeadwoodReward;
        else if (a.points <= 10) cost -= params.knockableReward;
        if (cost < minCost) { minCost = cost; selected = action; selectedDw = a.points; }
      }
      const knock = selectedDw === 0 || (selectedDw <= 10 && (selectedDw <= params.earlyKnockLimit
        || observation.turns > params.lateAfterTurns || observation.stockCount <= params.lateStock));
      return (knock && legal.find(a => a.cardId === selected.cardId && a.knock)) || selected;
    } });
}

export const baselineV4 = createHeuristic({ id: 'baseline-v4' });

// Ability is independent from personality/strength. Presets are technical
// comparison settings, not claimed final characters or difficulty ranks.
export function createAbilityPolicy({ id = 'ability', counting = { mode: 'full' }, parameters = {} } = {}) {
  if (!counting || !['off', 'limited', 'full'].includes(counting.mode) ||
      Object.keys(counting).some(k => !['mode', 'memoryEvents'].includes(k)) ||
      (counting.mode === 'limited' ? !Number.isSafeInteger(counting.memoryEvents) || counting.memoryEvents < 0
        : counting.memoryEvents !== undefined)) throw new Error('Invalid counting ability');
  if (['baseline-v4', 'deadwood-reference', 'counting-v1', 'no-count-v1', 'limited-count-v1'].includes(id)) {
    throw new Error('Reserved policy id; use a new id');
  }
  const base = counting.mode === 'off' ? createHeuristic({ id, parameters }) : createCountingPolicy({ id, parameters });
  const ability = { ...counting };
  return deepFreeze({ id, policyVersion: 'counting-ability.1', counting: ability,
    parameters: base.parameters,
    ...(counting.mode === 'off' ? {} : { countingVersion: counting.mode === 'full' ? base.countingVersion : MEMORY_COUNTING_VERSION }),
    chooseAction(o, legal, rng) {
      if (legal.length === 1) return legal[0];
      if (ability.mode === 'off') {
        // Deliberately provide only current hand/top and public turn counters.
        // No historic pickup/discard information reaches this heuristic.
        return base.chooseAction({ ownHand: o.ownHand, topDiscard: o.topDiscard, phase: o.phase,
          turns: o.turns, stockCount: o.stockCount, opponentPickupHistory: [] }, legal, rng);
      }
      if (ability.mode === 'full') return base.chooseAction(o, legal, rng);
      const counts = countRememberedCards(o, ability.memoryEvents);
      const analysis = analyzeCountingDecision(o, legal, base.parameters, { counts, knownOpponentCards: counts.knownOpponentCards });
      return chooseCountingAction(o, legal, rng, base.parameters, analysis);
    } });
}

export const noCountV1 = deepFreeze({ ...createAbilityPolicy({ id: 'off-preset', counting: { mode: 'off' } }), id: 'no-count-v1' });
export const limitedCountV1 = deepFreeze({ ...createAbilityPolicy({ id: 'limited-preset', counting: { mode: 'limited', memoryEvents: 8 } }), id: 'limited-count-v1' });

export const deadwoodReference = deepFreeze({ id: 'deadwood-reference', policyVersion: 'deadwood.1', parameters: {},
  chooseAction(o, legal) {
    if (o.phase !== 'discard') {
      const pickup = legal.find(a => a.source === 'discard');
      if (pickup && Math.min(...o.ownHand.map(c => best([...o.ownHand.filter(x => x !== c), o.topDiscard]).points)) < best(o.ownHand).points) return pickup;
      return legal.find(a => a.type === 'pass') ?? legal.find(a => a.source === 'stock');
    }
    let chosen, points = Infinity;
    for (const a of legal.filter(a => !a.knock)) {
      const dw = best(o.ownHand.filter(c => c !== a.cardId)).points;
      if (dw < points) { chosen = a; points = dw; }
    }
    return legal.find(a => a.cardId === chosen.cardId && a.knock) ?? chosen;
  } });

export function getPolicy(id) {
  if (id === noCountV1.id) return noCountV1;
  if (id === limitedCountV1.id) return limitedCountV1;
  if (id === countingV1.id) return countingV1;
  if (id === baselineV4.id) return baselineV4;
  if (id === deadwoodReference.id) return deadwoodReference;
  throw new Error(`Unknown policy: ${id}`);
}

export function policyMetadata(policy) {
  return { id: policy.id, policyVersion: policy.policyVersion, parameters: policy.parameters,
    ...(policy.counting ? { counting: policy.counting } : {}),
    ...(policy.preferences ? { preferences: policy.preferences, beliefVersion: policy.beliefVersion } : {}),
    ...(policy.countingVersion ? { countingVersion: policy.countingVersion } : {}) };
}

export function policyFromDefinition(definition) {
  if (typeof definition === 'string') return getPolicy(definition);
  if (definition?.family === 'preference') return createPreferencePolicy(definition);
  if (definition?.preferences !== undefined) throw new Error('Preferences require family: preference');
  if (definition?.family === 'ability' || (!definition?.family && definition?.counting !== undefined)) return createAbilityPolicy(definition);
  if (definition?.counting !== undefined) throw new Error('Counting ability requires family: ability');
  if (!definition?.family || definition.family === 'counting') return createCountingPolicy(definition);
  if (definition.family === 'heuristic') return createHeuristic(definition);
  throw new Error('Unknown policy family');
}
