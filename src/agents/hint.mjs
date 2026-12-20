import { sameAction, deepFreeze } from '../core/engine.mjs';
import { stream } from '../simulation/random.mjs';

// Only public observation and legal actions cross this boundary. Neither deck seed
// nor the opponent's random stream is involved. UI selection/order is not an input.
export function chooseHint(policy, observation, legal) {
  if (!legal.length) return null;
  const normalized = { ...observation, ownHand: [...observation.ownHand].sort((a, b) => a - b) };
  const ordered = [...legal].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b), 'en'));
  const key = JSON.stringify([policy.id, normalized, ordered]);
  const action = policy.chooseAction(deepFreeze(normalized), deepFreeze(ordered), stream('hint-v1', key));
  const valid = legal.find(a => sameAction(a, action));
  if (!valid) throw new Error('Illegal hint');
  return Object.freeze({ ...valid });
}
