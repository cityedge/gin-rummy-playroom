import test from 'node:test';
import assert from 'node:assert/strict';
import { applyAction, legalActions, observe, dealRound, assertInvariants } from '../src/core/engine.mjs';
import { runMatch } from '../src/simulation/runner.mjs';
import { caseDeck, seedFor, replayOriginal, takeSeat, policiesFor } from '../src/daida/case.mjs';
import { requests, evaluateRequest } from '../src/daida/requests.mjs';
const caseSeed = seedFor(requests[0]), [sota,yukino] = policiesFor(requests[0]);
import { createDialogue } from '../src/daida/dialogue.mjs';
import { chooseHint } from '../src/agents/hint.mjs';

const first = { type:'discard', cardId:17, knock:true };
const draw = { type:'draw', source:'stock' };

test('Daida matches the archived B/A fixture, including every Yukino decision after the handoff', () => {
  const record = runMatch({ policies:[yukino,sota], seats:['B','A'], seed:caseSeed, logLevel:'debug' });
  assert.equal(record.match.transcriptHash, '2f90ff8dde2fdc929f782826b53de741dfd6e6226fbc7e8773f1cc8382933e74');
  const replay = takeSeat();
  let { state } = replay;
  const idx = record.decisions.findIndex(d=>d.round===9 && d.phase==='discard' && d.observation.turns===13);
  assert.ok(idx > 0);
  assert.deepEqual(record.decisions[idx].action, first);
  assert.deepEqual(state.scores,[96,31]);
  assert.equal(state.lastPickup,39);
  assert.ok(!legalActions(state).some(a=>a.cardId===39));
  assert.deepEqual(chooseHint(sota,observe(state,0),legalActions(state)),first);
  for (const d of record.decisions.slice(idx)) {
    if (state.phase==='roundEnd') state=dealRound(state,caseDeck(state.round+1));
    assertInvariants(state);
    assert.equal(state.current,1-d.player);
    assert.deepEqual(observe(state,state.current).ownHand,d.observation.ownHand);
    assert.equal(state.stock.length,d.stockCount);
    if(state.current===1) assert.deepEqual(yukino.chooseAction(observe(state,1),legalActions(state),replay.opponentRng),d.action);
    state=applyAction(state,state.current,d.action).state;
  }
  assert.equal(state.phase,'matchEnd');
  assert.deepEqual(state.scores,[96,101]);
  assert.deepEqual(replayOriginal(requests[0]).rounds,record.rounds.slice(8).map(({round,kind,winner,points,scores})=>
    ({round,kind,winner:1-winner,points,scores:[...scores].reverse()})));
});

function play(moves) {
  const replay=takeSeat(), dialogue=createDialogue(String);
  let state=replay.state;
  while (moves.length) {
    const p = state.current;
    const legal = legalActions(state);
    const move = p === 0 ? moves.shift() : yukino.chooseAction(observe(state,1),legal,replay.opponentRng);
    const outcome = applyAction(state,p,move);
    dialogue.onAction(outcome.publicEvents,!p && legal.some(a=>a.knock));
    state=outcome.state;
    assertInvariants(state);
  }
  return { state, dialogue };
}

test('Daida waits once, scores only on reveal, with no premature result in either language', () => {
  const {state,dialogue} = play([{...first,knock:false},draw,{...first,cardId:28}]);
  assert.deepEqual(state.scores,[96,56]);
  assert.equal(state.result.kind,'undercut');
  assert.doesNotMatch(JSON.stringify(dialogue.history),/同点|25|tie,/);
  dialogue.onScore(state.result,state.scores);
  assert.match(dialogue.history.at(-1).ja[0],/同点/);
  assert.match(dialogue.history.at(-1).en[0],/tie/);
});

test('Daida two waits allow a winning gin and a specific callback, reproducible on restart', () => {
  const moves=[{...first,knock:false},draw,{...first,cardId:28,knock:false},draw,{...first,cardId:0}];
  const {state,dialogue}=play([...moves]);
  assert.deepEqual(state,play([...moves]).state);
  assert.equal(state.phase,'matchEnd');
  assert.equal(state.result.kind,'gin');
  assert.deepEqual(state.scores,[122,31]);
  assert.match(dialogue.history[2].ja[0],/２回/);
  dialogue.onScore(state.result,state.scores);
  assert.match(dialogue.history.at(-1).ja[1],/自分で待てる/);
});

test('Daida ignores private stock draws and resets its conversation between games', () => {
  const d=createDialogue(String);
  d.onAction([{type:'draw',source:'stock',player:1}],false);
  assert.equal(d.history.length,1);
  d.onAction([{...first,player:0},{type:'knock',player:0,gin:false}],true);
  d.onScore({kind:'tie'},[96,31]);
  d.startRound(10);
  assert.equal(d.history.at(-1).round,10);
  assert.deepEqual(createDialogue(String).history,d.history.slice(0,1));
});
