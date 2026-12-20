import test from 'node:test';
import assert from 'node:assert/strict';
import { ROSTER } from '../src/ui/roster.mjs';
import { createAutoMatch } from '../src/league/match.mjs';
import { runMatch } from '../src/simulation/runner.mjs';
import { getPolicy, policyFromDefinition } from '../src/agents/policies.mjs';
import { chooseHint } from '../src/agents/hint.mjs';
import { createMatch, dealRound, applyAction, legalActions, observe, sameAction } from '../src/core/engine.mjs';
import { shuffle } from '../src/core/cards.mjs';
import { stream } from '../src/simulation/random.mjs';

test('incremental browser matches equal the established headless runner', () => {
  const definitions=[ROSTER[0],ROSTER[17],ROSTER[31]].map(e=>e.definition);
  for(let i=0;i<3;i++){
    const policies=[policyFromDefinition(definitions[i]),getPolicy('baseline-v4')];
    const seed=`league-parity-20261017-${i}`,expected=runMatch({policies,seed,logLevel:'summary'}).match;
    const job=createAutoMatch({policies,seed,maxActions:20000});let result;
    while(!(result=job.step())){}
    assert.deepEqual(result,{status:'complete',winner:expected.winner,scores:expected.scores,actions:expected.actions,rounds:expected.roundCount});
    assert.equal(job.step(),result);
  }
});
test('stopped AI matches never fabricate a winner', () => {
  const job=createAutoMatch({policies:[getPolicy('baseline-v4'),getPolicy('baseline-v4')],seed:'stop',maxActions:1});
  assert.equal(job.step(),null);assert.equal(job.step().status,'unresolved');assert.equal(job.result().winner,null);
});
test('all 32 hint policies return stable legal actions, independent of hand presentation', () => {
  let state=dealRound(createMatch(1),shuffle(stream('hint-test-20261017')));
  for(let i=0;i<15;i++){
    const o=observe(state,state.current),legal=legalActions(state);
    for(const e of ROSTER){
      const policy=policyFromDefinition(e.definition);
      const hint=chooseHint(policy,o,legal);
      assert.ok(legal.some(a=>sameAction(a,hint)));
      assert.deepEqual(chooseHint(policy,o,legal),hint);
      assert.deepEqual(chooseHint(policy,{...o,ownHand:[...o.ownHand].reverse()},[...legal].reverse()),hint);
    }
    state=applyAction(state,state.current,legal.find(a=>a.type==='draw'&&a.source==='stock')??legal[0]).state;
    if(state.phase==='roundEnd')break;
  }
});
test('hint boundary has only public observations, with no deck seed or hidden cards', () => {
  const state=dealRound(createMatch(1),shuffle(stream('hint-isolation')));
  const altered={...state,stock:[...state.stock].reverse(),hands:[state.hands[0],[...state.hands[1]].reverse()]};
  assert.deepEqual(observe(state,0),observe(altered,0));
  let received;
  const policy={id:'boundary-check',chooseAction:(o,legal)=>{received=o;return legal[0];}};
  chooseHint(policy,observe(state,0),legalActions(state,0));
  for(const key of ['stock','hands','seed','deckSeed','rngCalls'])assert.ok(!(key in received));
  assert.ok(Object.isFrozen(received));
});
