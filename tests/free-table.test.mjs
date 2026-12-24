import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch,dealRound,observe,applyAction,legalActions,assertInvariants } from '../src/core/engine.mjs';
import { shuffle } from '../src/core/cards.mjs';
import { stream } from '../src/simulation/random.mjs';
import { baselineV4 } from '../src/agents/policies.mjs';
import { lessonRequest,lessonStart,createLesson } from '../src/daida/lessons.mjs';
import { randomMatch,generateImprov,improvPolicy,improvStart } from '../src/daida/free-play.mjs';
import { evaluateRequest } from '../src/daida/requests.mjs';
import { roundSummary } from '../src/daida/case.mjs';
import { createDialogue } from '../src/daida/dialogue.mjs';
import { introMarkup, lessonMath, lessonRule } from '../src/daida/lesson-notes.mjs';

test('the tutorial counts the dealt cards, previews legal discards and waits for the reveal',()=>{
  const label=c=>'A23456789TJQK'[c%13]+'♠♥♦♣'[Math.floor(c/13)];
  const first=lessonStart(lessonRequest(1)).state.hands[0];
  const intro=introMarkup('ja',label);
  for(const c of first)assert.ok(intro.includes(label(c)[0]+'<i>'+label(c)[1]+'</i>'));
  const count=v=>lessonMath({locale:'ja',...v},label);
  assert.deepEqual(count({hand:first}).slice(1),['A♣ 2♦ 9♣ K♠','1 + 2 + 9 + 10 = 22点']);
  const view=n=>{
    const request=lessonRequest(n);
    const start=lessonStart(request).state;
    const {state}=applyAction(start,0,{type:'draw',source:'discard'});
    return {hand:state.hands[0],locale:'ja',phase:'discard',selected:12,canDrop:true};
  };
  assert.deepEqual(count(view(3)),count(view(4)));
  assert.equal(count(view(3))[2],'7点');
  assert.equal(count({...view(3),selected:18,canDrop:false})[2],'7 + 10 = 17点');
  const call={...view(4),phase:'showdown',showdownStep:1,canDrop:false};
  assert.equal(lessonRule(lessonRequest(4),call,2,false)[0],'レイオフ');
  assert.doesNotMatch(count(call).join(' '),/ユキノ|５♠|7♥/);
  for(const lang of ['ja','en']){
    const game=lessonStart(lessonRequest(6)).state;
    const note=lessonRule(lessonRequest(6),{...game,locale:lang},undefined,false);
    assert.match(note[1],/6.*8/);
  }
});

test('free opponents cover the roster and changing opponents honors the chosen length',()=>{
  const ids=new Set();
  for(let i=0;i<400;i++){
    const guest=randomMatch('free-'+i);
    ids.add(guest.id);
    assert.equal(guest.length,'round');
    const next=randomMatch('free-'+i,'match',guest.id);
    assert.notEqual(next.id,guest.id);
    assert.equal(next.length,'match');
  }
  assert.equal(ids.size,32);
});

test('lessons accept only the exercise, use real scoring, and rewind the same hand',()=>{
  const first=createLesson(lessonRequest(1));
  first.tap(12);assert.equal(first.step,0);
  for(const c of [33,16,12])first.tap(c);
  assert.equal(first.step,3);
  let rewindPoint;
  for(const [n,rewind,expected] of [[2,false,null],[3,false,[5,0]],[4,false,[0,27]],[4,true,[37,0]],[5,false,[37,0]]]){
    const lesson=lessonRequest(n,rewind);
    const tutor=createLesson(lesson);
    let {state}=lessonStart(lesson);
    if(rewind)assert.deepEqual(state,rewindPoint);
    assertInvariants(state);
    assert.equal(tutor.accept({type:'discard',cardId:4,knock:true}),false);
    assert.equal(tutor.step,0);
    for(let i=0;tutor.hint&&i<20;i++){
      const p=state.current, action=p?tutor.teacher.chooseAction(observe(state,p),legalActions(state)):tutor.hint;
      if(!p)assert.ok(tutor.accept(action));
      state=applyAction(state,p,action).state;
      assertInvariants(state);
      if(n===4&&!rewind&&i===0)rewindPoint=state;
    }
    if(!expected){
      assert.equal(state.turns,3);
      assert.equal(state.result,null);
    }else assert.deepEqual(state.scores,expected);
  }
  const {state}=lessonStart(lessonRequest(6));
  assertInvariants(state);
  assert.deepEqual(state.scores,[94,92]);
  assert.equal(state.phase,'opening');
});

function generate(seed,prev){
  const generator=generateImprov(seed,prev);
  for(let i=0;i<20000;i++){
    const s=generator.next();
    if(s.done)return s.value;
  }
  assert.fail('generation did not terminate');
}

// Establish reachability independently. Recreate the two players' full match,
// then replay from the handoff with only the saved opponent stream position.
function verify(job){
  const {seed,original,start}=job;
  const roster=[improvPolicy(job,0),improvPolicy(job,1)];
  const rng=['A','B'].map(id=>stream(seed,'policy',id));
  let state=createMatch(Math.floor(stream(seed,'dealer')()*2)), resumed, first, moves=0, won=false;
  const rows=[];
  const dialogue=createDialogue(String,job,0);
  for(let i=0;i<1200;i++){
    if(['betweenRounds','roundEnd'].includes(state.phase)){
      state=dealRound(state,shuffle(stream(seed,'deck',state.round+1)));
    }
    if(state.round===start.round && state.turns===start.turns && state.phase==='discard'){
      assert.deepEqual(state,start);
      resumed=improvStart(job);
      assert.equal(state.current,0);
      assert.ok(!legalActions(state).some(a=>a.knock));
    }
    const p=state.current, options=legalActions(state);
    const a=roster[p].chooseAction(observe(state,p),options,rng[p]);
    if(resumed){
      first??=a;
      if(p)assert.deepEqual(roster[1].chooseAction(observe(state,1),options,resumed.opponentRng),a);
      else if(a.type==='discard')moves++;
    }
    const step=applyAction(state,p,a);
    state=step.state;
    if(!resumed)continue;
    dialogue.onAction(step.publicEvents,options.some(a=>a.knock));
    if(state.result){
      const summary=roundSummary(state.round,state.result,state.scores);
      rows.push(summary);
      const result=evaluateRequest(job,summary,state.scores,moves);
      dialogue.onScore(summary,state.scores,result);
      if(result){
        won=result.success;
        break;
      }
      dialogue.startRound(state.round+1);
    }
  }
  assert.deepEqual({first,rounds:rows},original);
  assert.ok(moves>=2);
  if(won)return;
  // When the original client failed, another policy must actually succeed.
  const replay=improvStart(job);
  const policies=[baselineV4,roster[1]],streams=[stream(seed,'alternate',job.round),replay.opponentRng];
  moves=0;state=replay.state;
  for(let i=0;i<40&&!state.result;i++){
    const p=state.current;
    const action=policies[p].chooseAction(observe(state,p),legalActions(state),streams[p]);
    if(!p && action.type==='discard')moves++;
    state=applyAction(state,p,action).state;
  }
  assert.ok(moves>=2);
  assert.ok(evaluateRequest(job,state.result,state.scores,moves).success);
}

test('improvised requests reproduce legal games and have a verified path to each goal',()=>{
  const kinds=new Set();
  for(const i of [0,7,8,17,30,57,114]){
    const job=generate('open-'+i);
    assert.ok(job);
    assert.notEqual(...job.cast);
    assertInvariants(job.start);
    verify(job);
    kinds.add(job.kind);
  }
  assert.deepEqual(kinds,new Set(['round','points30','five','finish','comeback','undercut','gin']));
});

test('improvised requests repeat by seed and reroll with a different client',()=>{
  const job=generate('open-8');
  assert.deepEqual(generate('open-8'),job);
  const next=generate('open-8',job);
  assert.notEqual(next.cast[0],job.cast[0]);
  assert.notEqual(next.goal,job.goal);
});
