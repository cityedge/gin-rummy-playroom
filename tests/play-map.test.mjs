import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cast,humanPoint,nearby,dotDiameter,mapAxis,eraseRecords} from '../src/daida/play-map.mjs';
import {recordsKey,clubKey} from '../src/daida/records.mjs';
import {CLUB_LEAGUE_KEY} from '../src/league/club.mjs';
import {TENDENCIES_KEY} from '../src/ui/tendency-storage.mjs';
import {emptyTendencies} from '../src/evaluation/play-tendencies.mjs';
import {ROSTER} from '../src/ui/roster.mjs';

test('map removes opening pickups and uses the round-robin stock discard counts for every AI',()=>{
  assert.equal(cast.length,32);
  for(const p of cast){
    const {play:m,standing:s}=ROSTER.find(r=>r.definition.id===p.id);
    assert.equal(p.pickup,100*(m.discardDraws-m.openingOpportunities+m.passes)/(m.discardDrawOpportunities-m.openingOpportunities));
    assert.equal(p.knock,100*m.knocks/m.knockOpportunities);
    assert.equal(p.throwback,100*m.immediateStockDiscards/m.stockDraws);
    assert.equal(m.stockDraws,m.discards-m.discardDraws);
    assert.equal(p.win,100*s.winRate);
    for(const v of [p.pickup,p.throwback,p.knock,p.win])assert.ok(v>=0&&v<=100);
  }
});
test('dot area above minimum follows knock rate and both axes expand to contain human outliers',()=>{
  assert.deepEqual([null,0,100].map(dotDiameter),[12,7,24]);
  assert.ok(Math.abs(dotDiameter(50)**2-(49+576)/2)<1e-8);
  for(const [field,lo,hi] of [['pickup',10,55],['throwback',30,50]]){
    const ai=cast.map(p=>p[field]);
    const base=mapAxis(ai,lo,hi);
    assert.equal(base.position(lo),0);assert.equal(base.position(hi),100);
    for(const v of [0,0.1,29.3,51.4,99.9,100]){
      const axis=mapAxis([v,...ai],lo,hi);
      assert.ok([v,...ai].every(z=>axis.position(z)>=0&&axis.position(z)<=100));
      assert.equal(axis.position(axis.ticks[0]),0);
      assert.equal(axis.position(axis.ticks.at(-1)),100);
    }
  }
});
test('map distinguishes no opportunity from zero, pools match counts and ignores strength in distance',()=>{
  const zero={wins:0,losses:0},s=emptyTendencies();
  let me=humanPoint(s,zero,zero);
  assert.equal(me.win,null);assert.deepEqual(nearby(me),[]);
  s.drawChoices=3;
  assert.deepEqual(nearby(humanPoint(s,zero,zero)),[]);
  s.stockDiscardTurns=1;
  me=humanPoint(s,zero,zero);
  assert.equal(me.knock,null);assert.equal(me.throwback,0);assert.equal(nearby(me).length,3);
  s.knockChances=1;s.stockThrowbacks=1;
  me=humanPoint(s,{wins:1,losses:2},{wins:1,losses:0});
  assert.deepEqual([me.win,me.pickup,me.throwback,me.knock],[50,0,100,0]);
  assert.equal(nearby(me).length,3);
  for(const p of cast)assert.equal(nearby({...p,win:100-p.win,knock:100-p.knock})[0].id,p.id);
});
test('scoped resets affect only current game records, rollback on storage failure',()=>{
  const league=CLUB_LEAGUE_KEY,style=TENDENCIES_KEY;
  const keys=[style,league,recordsKey,clubKey];
  const entries=[...keys,'unrelated','gin-rummy:league:v1'].map(k=>[k,k]);
  const saved=new Map(entries);
  const storage={getItem:k=>saved.get(k)??null,removeItem:k=>saved.delete(k),setItem:(k,v)=>saved.set(k,v)};
  assert.throws(()=>eraseRecords('other',storage));
  assert.equal(eraseRecords('all',{...storage,removeItem:k=>{if(k===clubKey)throw Error();saved.delete(k);}}),false);
  assert.deepEqual(saved,new Map(entries));
  for(const [scope,target] of [['style',[style]],['league',[league]],['all',keys]]){
    entries.forEach(([k,v])=>saved.set(k,v));
    assert.ok(eraseRecords(scope,storage)&&eraseRecords(scope,storage));
    assert.deepEqual(saved,new Map(entries.filter(([k])=>!target.includes(k))));
  }
});
