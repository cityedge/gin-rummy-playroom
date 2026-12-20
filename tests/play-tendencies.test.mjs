import test from 'node:test';
import assert from 'node:assert/strict';
import { observe, legalActions, applyAction } from '../src/core/engine.mjs';
import { emptyTendencies, recordHumanAction, validTendencies } from '../src/evaluation/play-tendencies.mjs';
import { createTendencyTracker, TENDENCIES_KEY } from '../src/ui/tendency-storage.mjs';
import { fixture } from './helpers.mjs';

const hands = [[0,2,4,6,8,10,12,27,29,31],[13,15,17,19,21,23,25,40,42,44]];
function step(stats, state, action) {
  const legal = legalActions(state), o = observe(state,state.current), outcome = applyAction(state,state.current,action);
  return { stats: recordHumanAction(stats,o,legal,action,outcome.publicEvents), state: outcome.state };
}

test('human tendencies separate opening choices from regular draws and exclude forced stock from draw opportunities', () => {
  const opening = fixture({hands,phase:'opening'});
  let result = step(emptyTendencies(),opening,{type:'pass'});
  assert.equal(result.stats.openingChoices,1); assert.equal(result.stats.openingPasses,1);
  assert.equal(result.stats.drawChoices,0);
  result=step(result.stats,fixture({hands,phase:'draw',forceStock:true}),{type:'draw',source:'stock'});
  assert.equal(result.stats.drawChoices,0); assert.equal(result.stats.actions,2);
  result=step(result.stats,fixture({hands,phase:'draw'}),{type:'draw',source:'discard'});
  assert.equal(result.stats.drawChoices,1); assert.equal(result.stats.discardDrawChoices,1);
  assert.ok(validTendencies(result.stats));
});

test('stock throwbacks use accepted public discard events, with only completed stock turns in the denominator', () => {
  let result=step(emptyTendencies(),fixture({hands,phase:'draw',forceStock:true}),{type:'draw',source:'stock'});
  assert.equal(result.stats.stockDiscardTurns,0);
  result=step(result.stats,result.state,{type:'discard',cardId:result.state.lastDraw.cardId,knock:false});
  assert.equal(result.stats.stockDiscardTurns,1); assert.equal(result.stats.stockThrowbacks,1);
  result=step(result.stats,fixture({hands,phase:'draw'}),{type:'draw',source:'stock'});
  result=step(result.stats,result.state,{type:'discard',cardId:0,knock:false});
  assert.equal(result.stats.stockDiscardTurns,2); assert.equal(result.stats.stockThrowbacks,1);
  result=step(result.stats,fixture({hands,phase:'opening'}),{type:'draw',source:'discard'});
  result=step(result.stats,result.state,{type:'discard',cardId:0,knock:false});
  assert.equal(result.stats.stockDiscardTurns,2); assert.equal(result.stats.discardTurns,3);
  assert.ok(validTendencies(result.stats));
});

test('knock opportunities include declined legal knocks, while normal-knock deadwood excludes gin', () => {
  const normal = fixture({hands:[[0,1,2,3,4,5,6,7,8,10,12],hands[1]]});
  let result=step(emptyTendencies(),normal,{type:'discard',cardId:12,knock:false});
  assert.equal(result.stats.knockChances,1); assert.equal(result.stats.knocks,0);
  result=step(result.stats,normal,{type:'discard',cardId:12,knock:true});
  assert.equal(result.stats.normalKnocks,1); assert.equal(result.stats.normalKnockDeadwood,10);
  const gin = fixture({hands:[[0,1,2,3,4,5,6,7,8,9,12],hands[1]]});
  result=step(result.stats,gin,{type:'discard',cardId:12,knock:true});
  assert.equal(result.stats.knockChances,3); assert.equal(result.stats.knocks,2);
  assert.equal(result.stats.gins,1); assert.equal(result.stats.normalKnockDeadwood,10);
  assert.ok(validTendencies(result.stats));
});

test('AI actions, rejected actions and presentation-only calls do not enter the human record', () => {
  const initial=emptyTendencies(), ai=fixture({hands,phase:'draw',current:1});
  assert.deepEqual(step(initial,ai,{type:'draw',source:'stock'}).stats,initial);
  const state=fixture({hands,phase:'draw'}), legal=legalActions(state), o=observe(state,0);
  assert.equal(recordHumanAction(initial,o,legal,{type:'pass'},[{type:'pass',player:0}]),initial);
  assert.equal(recordHumanAction(initial,o,legal,legal[0],[]),initial);
});

function memoryStore() {
  const values = new Map();
  return { getItem:key=>values.get(key)??null, setItem:(key,value)=>values.set(key,value) };
}
function recordDraw(tracker) {
  const state=fixture({hands,phase:'draw'}), action={type:'draw',source:'discard'};
  tracker.record(observe(state,0),legalActions(state),action,applyAction(state,0,action).publicEvents);
}

test('tendency storage persists aggregates across reloads and rereads updates from another instance', () => {
  const storage=memoryStore(), first=createTendencyTracker(()=>storage), second=createTendencyTracker(()=>storage);
  recordDraw(first); recordDraw(second);
  const reloaded=createTendencyTracker(()=>storage);
  assert.equal(reloaded.snapshot().stats.drawChoices,2);
  const saved=JSON.parse(storage.getItem(TENDENCIES_KEY));
  assert.deepEqual(Object.keys(saved),Object.keys(emptyTendencies()));
  assert.doesNotMatch(JSON.stringify(saved), /ownHand|cardId|seed|opponent/);
  reloaded.reset(); assert.equal(first.snapshot().stats.actions,0);
});

test('missing/blocked or failed storage keeps usable session counts without affecting actions', () => {
  const blocked=createTendencyTracker(()=>{throw Error('denied');});
  recordDraw(blocked); assert.equal(blocked.snapshot().stats.actions,1); assert.equal(blocked.snapshot().sessionOnly,true);
  const storage=memoryStore(), tracker=createTendencyTracker(()=>storage);
  recordDraw(tracker); storage.setItem=()=>{throw Error('quota');};
  recordDraw(tracker); recordDraw(tracker);
  assert.equal(tracker.snapshot().stats.actions,3); assert.equal(tracker.snapshot().sessionOnly,true);
  tracker.reset(); assert.equal(tracker.snapshot().stats.actions,0);
});

test('corrupt, inconsistent or incompatible saved statistics recover without NaN or invented percentages', () => {
  for (const raw of ['{broken', 'null', JSON.stringify({...emptyTendencies(),version:999}),
    JSON.stringify({...emptyTendencies(),drawChoices:0,discardDrawChoices:2}),
    JSON.stringify({...emptyTendencies(),actions:-1})]) {
    const storage=memoryStore(); storage.setItem(TENDENCIES_KEY,raw);
    const tracker=createTendencyTracker(()=>storage);
    assert.equal(tracker.snapshot().recovered,true); assert.deepEqual(tracker.snapshot().stats,emptyTendencies());
    recordDraw(tracker); assert.ok(validTendencies(tracker.snapshot().stats));
  }
});
