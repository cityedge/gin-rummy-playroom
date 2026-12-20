import { createMatch, dealRound, applyAction, legalActions, observe } from '../core/engine.mjs';
import { shuffle } from '../core/cards.mjs';
import { stream } from '../simulation/random.mjs';

// A deterministic, incremental match. Scheduling belongs to the browser controller.
export function createAutoMatch({ policies, seed, maxActions = 2000 }) {
  if (policies.length !== 2 || !Number.isSafeInteger(maxActions) || maxActions < 1) throw new Error('Invalid auto match');
  const rngs = ['A', 'B'].map(seat => stream(seed, 'policy', seat));
  let state = createMatch(Math.floor(stream(seed, 'dealer')() * 2)), actions = 0, result = null;
  return {
    step() {
      if (result) return result;
      if (actions >= maxActions) return result = { status: 'unresolved', winner: null, scores: [...state.scores], actions, rounds: state.round };
      if (['betweenRounds', 'roundEnd'].includes(state.phase)) state = dealRound(state, shuffle(stream(seed, 'deck', state.round + 1)));
      const p = state.current;
      const action = policies[p].chooseAction(observe(state, p), legalActions(state, p), rngs[p]);
      state = applyAction(state, p, action).state;
      actions++;
      if (state.phase === 'matchEnd') result = { status: 'complete', winner: state.result.winner, scores: [...state.scores], actions, rounds: state.round };
      return result;
    },
    result: () => result
  };
}
