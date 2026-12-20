import { sameAction } from '../core/engine.mjs';
import { best } from '../core/melds.mjs';

export const TENDENCIES_VERSION = 1;
export function emptyTendencies() {
  return { version: TENDENCIES_VERSION, actions: 0,
    openingChoices: 0, openingPasses: 0, drawChoices: 0, discardDrawChoices: 0,
    discardTurns: 0, stockDiscardTurns: 0, stockThrowbacks: 0,
    knockChances: 0, knocks: 0, normalKnocks: 0, normalKnockDeadwood: 0, gins: 0 };
}

export function validTendencies(value) {
  if (!value || value.version !== TENDENCIES_VERSION) return false;
  const keys = Object.keys(emptyTendencies());
  if (Object.keys(value).length !== keys.length || keys.some(k => !Number.isSafeInteger(value[k]) || value[k] < 0)) return false;
  return value.openingPasses <= value.openingChoices && value.discardDrawChoices <= value.drawChoices &&
    value.stockThrowbacks <= value.stockDiscardTurns && value.stockDiscardTurns <= value.discardTurns &&
    value.knocks <= value.knockChances && value.knockChances <= value.discardTurns &&
    value.normalKnocks + value.gins === value.knocks &&
    value.normalKnockDeadwood >= value.normalKnocks && value.normalKnockDeadwood <= 10 * value.normalKnocks &&
    value.openingChoices + value.drawChoices + value.discardTurns <= value.actions;
}

// Called only after an accepted action. Inputs are the pre-action public observation,
// legal choices and public events, never the hidden engine state or future cards.
export function recordHumanAction(previous, observation, legal, action, publicEvents) {
  if (observation.player !== 0 || !legal.some(a => sameAction(a, action))) return previous;
  const event = publicEvents.find(e => e.player === 0 && e.type === action.type);
  if (!event) return previous;
  const next = { ...previous, actions: previous.actions + 1 };
  if (observation.phase === 'opening') {
    next.openingChoices++; if (action.type === 'pass') next.openingPasses++;
  } else if (observation.phase === 'draw' && legal.some(a => a.source === 'stock') && legal.some(a => a.source === 'discard')) {
    next.drawChoices++; if (action.source === 'discard') next.discardDrawChoices++;
  } else if (observation.phase === 'discard') {
    next.discardTurns++;
    if (event.drawSource === 'stock') {
      next.stockDiscardTurns++;
      if (event.drewThenDiscarded) next.stockThrowbacks++;
    }
    if (legal.some(a => a.knock)) next.knockChances++;
    if (action.knock) {
      next.knocks++;
      const deadwood = best(observation.ownHand.filter(c => c !== action.cardId)).points;
      if (deadwood === 0) next.gins++;
      else { next.normalKnocks++; next.normalKnockDeadwood += deadwood; }
    }
  }
  return next;
}
