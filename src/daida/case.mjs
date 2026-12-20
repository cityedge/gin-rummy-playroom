import { shuffle, other } from '../core/cards.mjs';
import { createMatch, dealRound, legalActions, applyAction, observe } from '../core/engine.mjs';
import { stream } from '../simulation/random.mjs';
import { policyFromDefinition } from '../agents/policies.mjs';
import { ROSTER } from '../ui/roster.mjs';
import { tables, requests } from './requests.mjs';

const pairs = tables.map(ids=>ids.map(id=>policyFromDefinition(ROSTER.find(p=>p.definition.id===id).definition)));
export const policiesFor = request=>request.reverse ? [...pairs[request.table]].reverse() : pairs[request.table];
// Seat 0 in the UI always belongs to the client. Preserve archived policy streams.
export const clientSeat = request=>(request.index%2) ^ Number(!!request.reverse);
export function seedFor(request) {
  const pair = JSON.stringify(['character-ranking-20261013-v1', ...tables[request.table]]);
  return JSON.stringify([pair,'evaluation',Math.floor(request.index/2)]);
}

export function caseDeck(round, request=requests[0]) {
  const deck = shuffle(stream(seedFor(request), 'deck', round));
  // In B/A games exchange only the dealt pairs, never the stock.
  if (clientSeat(request)) for (let i=51; i>=33; i-=2) [deck[i],deck[i-1]]=[deck[i-1],deck[i]];
  return deck;
}

function simulate(request, playThrough) {
  const seed = seedFor(request);
  const rng = (request.reverse?['B','A']:['A','B']).map(id => stream(seed,'policy',id));
  const dealer = Math.floor(stream(seed,'dealer')()*2);
  let state = createMatch(clientSeat(request) ? other(dealer) : dealer);
  const rounds = [], policies = policiesFor(request);
  let first;
  for (let i=0; i<20000; i++) {
    if (state.phase==='matchEnd' || (state.phase==='roundEnd' && state.round===request.round && request.goal!=='match')) break;
    if (['betweenRounds','roundEnd'].includes(state.phase)) {
      state=dealRound(state,caseDeck(state.round+1,request));
      continue;
    }
    const p=state.current;
    const here = state.round===request.round && state.turns===request.turns && state.phase==='discard';
    if (here) {
      if (p!==0 || state.scores.join()!==request.scores.join()) throw new Error('Unexpected handoff: '+request.id);
      if (!playThrough) return {state, rounds, opponentRng:rng[1]};
    }
    const action=policies[p].chooseAction(observe(state,p),legalActions(state),rng[p]);
    if (here) first=action;
    state=applyAction(state,p,action).state;
    if (state.result) rounds.push(roundSummary(state.round,state.result,state.scores));
  }
  if (!first || !state.result) throw new Error('Incomplete replay: '+request.id);
  return {first, rounds:rounds.slice(request.round-1)};
}

export function roundSummary(round, { kind, winner, points }, scores) {
  return { round, kind, winner, points, scores };
}
export const takeSeat = (request=requests[0])=>simulate(request,false);
export const replayOriginal = request=>simulate(request,true);
