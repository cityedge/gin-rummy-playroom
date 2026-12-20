import assert from 'node:assert/strict';
import test from 'node:test';
import { ROSTER } from '../src/ui/roster.mjs';
import { standings } from '../src/league/standings.mjs';
import { YOU, newClub, choices, projected, begin, record, settle, matchSeed, validClub } from '../src/league/club.mjs';

const start=()=>newClub(ROSTER,'club-season-33');
const player=(l,id=YOU)=>standings(l).find(p=>p.id===id);
const result=(winner=0)=>({status:'complete',winner,scores:winner?[11,100]:[110,94]});
const tie={status:'unresolved',winner:null,scores:[65,71]};
const play=(l,win=true,others=i=>result(i%2))=>{
  let next=begin(l,choices(l)[0].id);
  for(let i=0;i<16;i++)next=record(next,i,i?others(i):result(win?0:1));
  return settle(next);
};

test('club starts at 33 with all 32 regulars and a fixed draw of three rivals',()=>{
  const l=start(),c=choices(l);
  assert.equal(player(l).rank,33);
  assert.equal(new Set(c.map(p=>p.id)).size,3);
  assert.ok(c.every(p=>p.rank>=28 && p.rank<33));
  assert.deepEqual(c,choices(JSON.parse(JSON.stringify(l))));
  assert.throws(()=>begin(l,player(l,l.players[0].id).id));
  const opened=begin(l,c[1].id);
  assert.deepEqual(opened,begin(start(),c[1].id));
  assert.throws(()=>begin(opened,c[2].id));
  assert.equal(new Set([...opened.pending.pairs.flat(),opened.pending.bye]).size,33);
  assert.equal(new Set(opened.pending.pairs.map((_,i)=>matchSeed(opened,i))).size,16);
  assert.equal(l.pending,null);
  const middle=structuredClone(l);
  middle.players.at(-1).points=1001;
  const rivals=choices(middle),rank=player(middle).rank;
  assert.ok(rivals.some(p=>p.rank<rank-1) && rivals.some(p=>p.rank>rank+1));
  assert.ok(rivals.some(p=>Math.abs(rank-p.rank)===1));
});

test('club preview includes recent form, bounded rank adjustment and a neutral bye',()=>{
  const a={rank:33,points:840},b={rank:1,points:1160};
  assert.equal(projected(a,b,true),883);
  assert.equal(projected(a,b,false),823);
  assert.equal(projected(b,a,true),1177);
  assert.equal(projected(b,a,false),1117);
  const l=start(),me=player(l),rival=choices(l)[0],n=play(l,true,()=>tie);
  assert.equal(player(n).points,projected(me,rival,true));
  assert.equal(player(n,rival.id).points,projected(rival,me,false));
  assert.equal(player(n,n.last.bye).points,player(l,n.last.bye).points);
  assert.equal(player(n,n.last.bye).byes,1);
  const id=n.last.pairs[1][0];
  assert.equal(player(n,id).points,projected(player(l,id),null,null));
  assert.equal(player(n,id).unresolved,1);
});

test('club rejects duplicate, invalid and premature results, detects corrupt checkpoints',()=>{
  let l=start();
  l=begin(l,choices(l)[0].id);
  assert.throws(()=>record(l,0,tie));
  assert.throws(()=>record(l,0,{...result(),winner:1}));
  assert.throws(()=>record(l,1,result()));
  l=record(l,0,result());
  assert.throws(()=>record(l,0,result()));
  assert.throws(()=>settle(l));
  assert.ok(validClub(l,ROSTER));
  const broken=structuredClone(l);
  broken.pending.pairs[1].reverse();
  assert.ok(!validClub(broken,ROSTER));
  assert.ok(!validClub({...l,version:'old'},ROSTER));
  for(let i=1;i<16;i++)l=record(l,i,result());
  assert.throws(()=>record(l,16,result()));
  const n=settle(l);
  assert.throws(()=>settle(n));
  assert.ok(!validClub({...n,meetings:{}},ROSTER));
  assert.equal(n.week,1);
  assert.equal(n.last.results.length,16);
  assert.equal(n.pending,null);
});

test('club keeps recent games significant through 200 weeks, records first title and best defense',()=>{
  let l=start();
  for(let i=0;i<200;i++){
    const seed=matchSeed(l,0), candidates=choices(l);
    assert.ok(candidates.every(p=>Math.abs(p.rank-player(l).rank)<=5));
    const next=play(l,i<100);
    const eligible=l.players.filter(p=>![YOU,candidates[0].id].includes(p.id));
    assert.equal(player(l,next.last.bye).byes,Math.min(...eligible.map(p=>p.byes)));
    assert.ok(validClub(JSON.parse(JSON.stringify(next)),ROSTER));
    assert.notEqual(matchSeed(next,0),seed);
    if(i===99){
      assert.equal(player(next).rank,1);
      assert.equal(next.defenses,100-next.first);
      assert.equal(next.streak,100);
    }
    l=next;
  }
  assert.equal(l.best,1);
  assert.ok(l.first>0 && l.first<100 && l.longest>0);
  assert.equal(l.defenses,0);
  assert.equal(l.streak,0);
  assert.equal(player(l).rank,33);
  assert.equal(player(l).wins,100);
  assert.equal(player(l).losses,100);
  assert.equal(l.players.reduce((sum,p)=>sum+p.byes,0),200);
  assert.ok(player(play(l)).points-player(l).points>30);
});
