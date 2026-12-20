import test from 'node:test';
import assert from 'node:assert/strict';
import { requests, evaluateRequest, tables, castFor } from '../src/daida/requests.mjs';
import { extraRoutes } from './routes.mjs';
import { drawRoom, collection, recordsKey } from '../src/daida/records.mjs';
import { takeSeat, policiesFor, replayOriginal, seedFor, clientSeat } from '../src/daida/case.mjs';
import { runMatch } from '../src/simulation/runner.mjs';
import { createDialogue } from '../src/daida/dialogue.mjs';
import { applyAction, observe, legalActions, assertInvariants } from '../src/core/engine.mjs';

// A pair of different clears for each contract. Numbers denote discards, ! a knock.
const routes = {
  ...extraRoutes,
  four: [[1340,'15 s 17 s 28 d 41!'],[1345,'17 s 28 s 0!']],
  granny: [[1260,'50 s 7 s 4 d 11!'],[1210,'45 s 50 s 7 s 32 s 20 s 6 s 4 d 11!']],
  nightcap: [[1340,'30 s 3 s 36 d 13!'],[1365,'13 s 30 s 36 s 24 d 3!']],
  'twenty-one': [[1320,'51 s 33 s 48 s 31!'],[1645,'51 s 33 s 48 s 31 d 3!']],
  trap: [[1340,'6 s 16 s 45 s 38'],[1315,'6 d 40 d 8 s 44 s 36 s 7 d 14']],
  one: [[1365,'37 s 21 s 18 s 11 d 36!'],[1105,'37!']],
  zero: [[1355,'19 s 31 s 17 s 16 s 15!'],[1390,'26 s 19 s 6 d 15!']],
  thirty: [[1605,'31 d 6 d 42!'],[1645,'17 d 6 s 31 s 4 s 1!']],
  'last-call': [[1375,'19 d 28 s 22 s 13 d 14!'],[1165,'19!']]
};

for (const r of requests) test(r.id+' replays the recorded hands with two distinct attainable scores',()=>{
  const policies=policiesFor(r);
  const seat=clientSeat(r);
  const archive=runMatch({policies:seat?[...policies].reverse():policies,seed:seedFor(r),
    seats:r.index%2?['B','A']:['A','B'],logLevel:'debug'});
  const first=archive.decisions.find(d=>d.round===r.round && d.phase==='discard' && d.observation.turns===r.turns);
  assert.equal(first.player,seat);
  const original=replayOriginal(r);
  assert.deepEqual(original.first,first.action);
  assert.deepEqual(original.rounds,archive.rounds.slice(r.round-1,r.goal==='match'?undefined:r.round)
    .map(({round,kind,winner,points,scores})=>({round,kind,points,winner:winner==null?null:winner^seat,scores:seat?[...scores].reverse():scores})));
  const paths=routes[r.id];
  assert.notEqual(paths[0][0],paths[1][0]);
  for(const [expected,script] of paths){
    const steps=script.split(' ');
    const start=takeSeat(r),talk=createDialogue(String,r);
    let s=start.state,moves=0;
    assert.deepEqual(s.hands[0],first.observation.ownHand);
    assert.deepEqual(s.scores,r.scores);
    assert.deepEqual(talk.history[0].ja,r.intro.slice(0,2));
    while(!s.result){
      const p=s.current,legal=legalActions(s);
      let a;
      if(p) a=policies[1].chooseAction(observe(s,1),legal,start.opponentRng);
      else {
        const word=steps.shift();
        assert.ok(word);
        if(word==='d'||word==='s')a={type:'draw',source:word==='s'?'stock':'discard'};
        else {a={type:'discard',cardId:parseInt(word),knock:word.endsWith('!')};moves++;}
      }
      const outcome=applyAction(s,p,a);
      talk.onAction(outcome.publicEvents,!p && legal.some(x=>x.knock));
      s=outcome.state;
      assertInvariants(s);
    }
    const result=evaluateRequest(r,s.result,s.scores,moves);
    assert.equal(result.score,expected);
    assert.equal(steps.length,0);
    talk.onScore(s.result,s.scores,result);
    assert.ok(talk.history.length>=3);
    assert.doesNotMatch(JSON.stringify(talk.history),/undefined|\{[nc]\}/);
    assert.notDeepEqual(createDialogue(String,r,1).history[0].ja,talk.history[0].ja);
  }
});

test('request limits do not award a plain win, shortfall, timeout or a draw',()=>{
  const at=(goal,points,moves=1,kind='knock',winner=0)=>evaluateRequest({goal,scores:[0,0]},{points,kind,winner},[points,0],moves);
  assert.equal(at('match',99),null);
  assert.ok(at('match',100).success);
  for (const g of ['gin','undercut']) {
    assert.equal(at(g,45).score,null);
    assert.ok(at(g,45,1,g).success);
    assert.equal(at(g,45,1,g,1).score,null);
  }
  assert.equal(at('round',0,4,'tie',null).score,null);
  assert.ok(at('five',3,5).success);
  assert.equal(at('five',10,6).score,null);
  assert.equal(at('five',0,5,'limit',null).score,null);
  for(const n of [21,30]) {
    assert.ok(at('points'+n,n).success);
    assert.equal(at('points'+n,n-1).score,null);
  }
});

function fakeStorage(initial=null){
  let raw=initial;
  return {getItem(key){assert.equal(key,recordsKey);return raw;},
    setItem(key,value){assert.equal(key,recordsKey);raw=value;}};
}

test('one request per table, every unopened request is reachable and drawing alone never reveals it',()=>{
  const db=fakeStorage(), book=collection(()=>db);
  const opening=drawRoom(book.records,{},()=>0).jobs;
  assert.notDeepEqual(drawRoom(book.records,{},()=>.99).jobs,opening);
  assert.deepEqual(book.records,{});
  assert.throws(()=>book.finish('four',{success:true,score:1000}));
  for (const _ of requests) {
    const pool=drawRoom(book.records,{}).jobs;
    assert.equal(new Set(pool.map(r=>r.table)).size,3);
    const next=pool.find(r=>!(r.id in book.records));
    book.accept(next.id);
    assert.equal(book.records[next.id],null);
  }
  assert.equal(drawRoom(book.records,{}).jobs.length,3);
  assert.equal(Object.keys(collection(()=>db).records).length,48);
});

test('all 32 players appear on both sides, stable saves and unique round decks',()=>{
  assert.equal(tables.length,16);
  assert.equal(requests.length,48);
  assert.equal(new Set(requests.map(r=>r.id)).size,48);
  assert.equal(new Set(requests.map(r=>seedFor(r)+'/'+r.round)).size,48);
  for(const seat of [0,1])assert.equal(new Set(requests.map(r=>castFor(r)[seat])).size,32);
  const old={four:1345,granny:null,trap:1340};
  const book=collection(()=>fakeStorage(JSON.stringify(old)));
  assert.deepEqual(book.records,old);
  assert.ok(drawRoom(book.records,{}).jobs.some(r=>!(r.id in old)));
});

test('failure, retry and lower scores never erase a clear or best, even between tabs',()=>{
  const db=fakeStorage(), book=collection(()=>db),other=collection(()=>db);
  book.accept('four');
  assert.equal(book.finish('four',{success:false}).best,null);
  other.accept('granny');
  assert.equal(book.finish('four',{success:true,score:1400}).improved,true);
  other.accept('four');
  assert.equal(other.finish('four',{success:false}).best,1400);
  assert.equal(other.finish('four',{success:true,score:1200}).improved,false);
  assert.equal(other.finish('four',{success:true,score:1500}).improved,true);
  assert.deepEqual(collection(()=>db).records,{four:1500,granny:null});
});

test('unavailable, damaged and read-only storage keep a session record without overwriting damaged data',()=>{
  const broken=fakeStorage('{'),readonly=fakeStorage('{"four":1200}');
  readonly.setItem=()=>{throw new Error('quota');};
  for(const get of [()=>broken,()=>readonly,()=>{throw new Error('blocked');}]) {
    const book=collection(get);
    book.accept('granny');
    assert.ok(book.warning);
    assert.equal(book.finish('granny',{success:true,score:1150}).best,1150);
  }
  assert.equal(broken.getItem(recordsKey),'{');
  assert.equal(readonly.getItem(recordsKey),'{"four":1200}');
});
