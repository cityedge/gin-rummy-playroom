import { other } from './cards.mjs';
import { best } from './melds.mjs';
import { RULES, RULES_VERSION, resolve } from './scoring.mjs';

export const ENGINE_VERSION = '0.2.0';
export function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}

// No RNG, clock, IO, DOM or timers: the caller supplies a complete shuffled deck.
export function createMatch(dealer = 0) {
  if (dealer !== 0 && dealer !== 1) throw new Error('Invalid dealer');
  return deepFreeze({ rulesVersion: RULES_VERSION, phase: 'betweenRounds', round: 0,
    dealer, current: other(dealer), scores: [0, 0], hands: [[], []], stock: [], discard: [],
    publicHistory: [], knownCards: [[], []], pickupHistory: [[], []], result: null });
}

export function dealRound(previous, deck) {
  if (!['betweenRounds', 'roundEnd'].includes(previous.phase)) throw new Error('Cannot deal in this phase');
  if (deck.length !== 52 || new Set(deck).size !== 52 || deck.some(c => !Number.isInteger(c) || c < 0 || c > 51)) {
    throw new Error('Deck must be a permutation of 0..51');
  }
  const stock = [...deck], hands = [[], []];
  for (let i = 0; i < 10; i++) { hands[0].push(stock.pop()); hands[1].push(stock.pop()); }
  const discard = [stock.pop()];
  const state = { ...previous, phase: 'opening', round: previous.round + 1,
    current: other(previous.dealer), hands, stock, discard, openingStep: 0, forceStock: false,
    lastPickup: null, lastDraw: null, turns: 0, result: null, knownCards: [[], []], pickupHistory: [[], []],
    publicHistory: [{ type: 'roundStart', round: previous.round + 1, dealer: previous.dealer, upcard: discard[0] }] };
  return deepFreeze(state);
}

const legalCache = new WeakMap();
export function legalActions(state, player = state.current) {
  if (player !== state.current) return Object.freeze([]);
  if (legalCache.has(state)) return legalCache.get(state);
  let actions = [];
  if (state.phase === 'opening') actions = [{ type: 'pass' }, { type: 'draw', source: 'discard' }];
  else if (state.phase === 'draw') {
    if (state.stock.length > RULES.stockFloor) actions.push({ type: 'draw', source: 'stock' });
    if (!state.forceStock && state.discard.length) actions.push({ type: 'draw', source: 'discard' });
  } else if (state.phase === 'discard') {
    for (const cardId of state.hands[player]) {
      if (cardId === state.lastPickup) continue;
      actions.push({ type: 'discard', cardId, knock: false });
      if (best(state.hands[player].filter(c => c !== cardId)).points <= RULES.knockLimit) {
        actions.push({ type: 'discard', cardId, knock: true });
      }
    }
  }
  deepFreeze(actions);
  // Only immutable states may be cached (fixtures can deliberately be mutable).
  if (Object.isFrozen(state)) legalCache.set(state, actions);
  return actions;
}

export function sameAction(a, b) {
  return !!a && !!b && a.type === b.type && (a.type === 'pass'
    || a.type === 'draw' && a.source === b.source
    || a.type === 'discard' && a.cardId === b.cardId && a.knock === b.knock);
}

export function applyAction(previous, player, action) {
  const legal = legalActions(previous, player).find(a => sameAction(a, action));
  if (!legal) throw new Error(`Illegal action by ${player} in ${previous.phase}: ${JSON.stringify(action)}`);
  const state = { ...previous, hands: previous.hands.map(h => [...h]), stock: [...previous.stock],
    discard: [...previous.discard], scores: [...previous.scores], knownCards: previous.knownCards.map(h => [...h]),
    pickupHistory: previous.pickupHistory.map(h => [...h]), publicHistory: [...previous.publicHistory] };
  const events = [], publicEvents = [];
  const emit = (event, publicEvent = event) => {
    events.push(event);
    if (publicEvent) { publicEvents.push(publicEvent); state.publicHistory.push(publicEvent); }
  };
  if (legal.type === 'pass') {
    emit({ type: 'pass', player });
    if (state.openingStep === 0) { state.openingStep = 1; state.current = state.dealer; }
    else { state.phase = 'draw'; state.current = other(state.dealer); state.forceStock = true; }
  } else if (legal.type === 'draw') {
    const cardId = (legal.source === 'stock' ? state.stock : state.discard).pop();
    state.hands[player].push(cardId);
    state.lastDraw = { player, cardId, source: legal.source };
    state.lastPickup = legal.source === 'discard' ? cardId : null;
    state.phase = 'discard'; state.forceStock = false;
    if (legal.source === 'discard') {
      state.knownCards[player].push(cardId);
      state.pickupHistory[player].push(cardId);
    }
    const event = { type: 'draw', player, source: legal.source, cardId };
    emit(event, legal.source === 'discard' ? event : { type: 'draw', player, source: 'stock' });
  } else {
    const { cardId, knock } = legal;
    const drewThenDiscarded = state.lastDraw?.cardId === cardId;
    const drawSource = state.lastDraw?.source ?? null;
    state.hands[player] = state.hands[player].filter(c => c !== cardId);
    state.discard.push(cardId);
    state.knownCards[player] = state.knownCards[player].filter(c => c !== cardId);
    state.lastPickup = null; state.lastDraw = null; state.turns++;
    emit({ type: 'discard', player, cardId, knock, drewThenDiscarded, drawSource });
    if (knock) {
      const r = resolve(state.hands[player], state.hands[other(player)]);
      const winner = r.winner === 0 ? player : other(player);
      state.result = { ...r, knockerLayout: r.knocker, knocker: player, winner, discarded: cardId };
      state.scores[winner] += r.points;
      state.dealer = winner;
      state.phase = state.scores[winner] >= RULES.target ? 'matchEnd' : 'roundEnd';
      emit({ type: 'knock', player, gin: r.kind === 'gin' });
      // Reveal packets are private until the presentation layer reaches each stage.
      emit({ type: 'revealKnocker', player, layout: r.knocker }, null);
      emit({ type: 'revealDefender', player: other(player), layout: r.defender }, null);
      emit({ type: 'score', result: state.result, scores: state.scores }, null);
    } else if (state.stock.length <= RULES.stockFloor) {
      state.result = { kind: 'tie', winner: null, points: 0 };
      state.phase = 'roundEnd'; // v4 keeps the dealer on a stock tie.
      emit({ type: 'stockExhausted' });
    } else { state.current = other(player); state.phase = 'draw'; }
  }
  return deepFreeze({ state, events, publicEvents });
}

export function observe(state, player) {
  if (player !== 0 && player !== 1) throw new Error('Invalid player');
  // Explicit allowlist; never spread GameState or include a seed, stock, or RNG state.
  return deepFreeze({ player, phase: state.phase, ownHand: [...state.hands[player]],
    opponentCardCount: state.hands[other(player)].length, topDiscard: state.discard.at(-1) ?? null,
    discardPile: [...state.discard],
    stockCount: state.stock.length, publicHistory: state.publicHistory.map(e => ({ ...e })),
    knownOpponentCards: [...state.knownCards[other(player)]],
    // Preserve v4's *historical* risk heuristic separately from current known cards.
    opponentPickupHistory: [...state.pickupHistory[other(player)]],
    scores: [...state.scores], dealer: state.dealer, round: state.round, turns: state.turns,
    forceStock: state.forceStock, rulesVersion: state.rulesVersion });
}

export function assertInvariants(state) {
  const all = [...state.hands.flat(), ...state.stock, ...state.discard];
  if (all.length !== 52 || new Set(all).size !== 52 || all.some(c => !Number.isInteger(c) || c < 0 || c > 51)) throw new Error('Card conservation');
  for (let p = 0; p < 2; p++) {
    if (state.hands[p].length !== (state.phase === 'discard' && p === state.current ? 11 : 10)) throw new Error('Hand size');
    if (new Set(state.knownCards[p]).size !== state.knownCards[p].length || state.knownCards[p].some(c => !state.hands[p].includes(c))) throw new Error('Known cards');
  }
  if (state.scores.some(n => !Number.isInteger(n) || n < 0)) throw new Error('Scores');
  if (![0, 1].includes(state.current) || ![0, 1].includes(state.dealer)) throw new Error('Seat');
  if (state.stock.length < RULES.stockFloor) throw new Error('Stock floor');
  if (state.phase === 'matchEnd' && Math.max(...state.scores) < RULES.target) throw new Error('Premature match end');
  if (state.result && (!Number.isInteger(state.result.points) || state.result.points < 0)) throw new Error('Award');
  return true;
}
