import { stream } from '../simulation/random.mjs';
import { standings, RATING } from './standings.mjs';

export const YOU = 'human';
export const FORMAT = 'club-33.1';
export const CLUB_LEAGUE_KEY = 'gin-rummy:club-league:v2';
export function newClub(roster,seed) {
  const ids = [...roster].sort((a,b)=>a.standing.rank-b.standing.rank).map(e=>e.definition.id);
  if(ids.length!==32 || new Set([...ids,YOU]).size!==33) throw Error('Expected 32 distinct rivals');
  return { version:FORMAT, seed:String(seed), week:0, pending:null, last:null,
    best:33, first:0, defenses:0, longest:0, streak:0, meetings:{},
    players:[...ids,YOU].map((id,i)=>({id,initialRank:i+1,points:1160-10*i,wins:0,losses:0,unresolved:0,byes:0})) };
}

// Prefer one higher, one close and one lower. At the ends fill from the nearest five.
export function choices(league) {
  const ranks=standings(league), me=ranks.find(p=>p.id===YOU);
  const others=ranks.filter(p=>p!==me).sort((a,b)=>Math.abs(a.rank-me.rank)-Math.abs(b.rank-me.rank));
  const rng=stream(league.seed,'invitations',league.week);
  const picked=[];
  for(const test of [d=>d<=-2 && d>=-5, d=>Math.abs(d)===1, d=>d>=2 && d<=5]){
    const pool=others.filter(p=>test(p.rank-me.rank));
    if(pool.length) picked.push(pool[Math.floor(rng()*pool.length)]);
  }
  while(picked.length<3) {
    const pool=others.filter(p=>!picked.includes(p)).slice(0,5-picked.length);
    picked.push(pool[Math.floor(rng()*pool.length)]);
  }
  return picked.sort((a,b)=>a.rank-b.rank);
}

export const bonus=(rank,rival)=>Math.max(-5,Math.min(5,rank-rival));
export function projected(p,rival,won) {
  return RATING.base+(p.points-RATING.base)*RATING.retention+
    (won==null ? 0 : (won?RATING.win:RATING.loss)+bonus(p.rank,rival.rank));
}

export function begin(league,id) {
  if(league.pending || !choices(league).some(p=>p.id===id)) throw Error('Unavailable challenge');
  const number=league.week+1;
  const rng=stream(league.seed,'pairings',number);
  const pool=standings(league).filter(p=>p.id!==YOU && p.id!==id);
  const min=Math.min(...pool.map(p=>p.byes));
  const rest=pool.filter(p=>p.byes===min);
  const bye=rest[Math.floor(rng()*rest.length)].id;
  const active=pool.filter(p=>p.id!==bye);
  const pairs=[[YOU,id]];
  while(active.length){
    const group=active.splice(0,6);
    while(group.length) {
      const a=group.shift(), b=group.splice(Math.floor(rng()*group.length),1)[0];
      pairs.push([a.id,b.id]);
    }
  }
  return {...league,pending:{number,bye,pairs,results:[]}};
}
export const matchSeed=(league,index)=>JSON.stringify([league.seed,FORMAT,league.week+1,index]);

function validResult(result,i){
  const {winner,scores,status}=result;
  if(scores.length!==2 || scores.some(n=>!Number.isSafeInteger(n) || n<0))return false;
  if(status==='unresolved')return i>0 && winner===null && Math.max(...scores)<100;
  return status==='complete' && [0,1].includes(winner) && scores[winner]>=100 && scores[1-winner]<100;
}

export function record(league,index,result) {
  const w=league.pending;
  if(!w || index!==w.results.length || index>=16 || !validResult(result,index))throw Error('Invalid result');
  return {...league,pending:{...w,results:[...w.results,result]}};
}
export function settle(league) {
  const w=league.pending;
  if(w?.results.length!==16) throw Error('Week still in progress');
  const before=standings(league);
  const lookup=new Map(before.map(p=>[p.id,p]));
  const players=[];
  w.pairs.forEach((pair,i)=>pair.forEach((id,seat)=>{
    const {rank,...p}=lookup.get(id), winner=w.results[i].winner;
    const won=winner==null?null:winner===seat;
    const points=projected(lookup.get(id),lookup.get(pair[1-seat]),won);
    players.push({...p,points,wins:p.wins+Number(won===true),losses:p.losses+Number(won===false),
      unresolved:p.unresolved+Number(won===null)});
  }));
  const {rank,...rest}=lookup.get(w.bye);
  players.push({...rest,byes:rest.byes+1});
  if(new Set(players.map(p=>p.id)).size!==33)throw Error('Invalid participants');
  const now=standings({players}).find(p=>p.id===YOU).rank;
  const defenses=now===1 && lookup.get(YOU).rank===1 ? league.defenses+1 : 0;
  const opponent=w.pairs[0][1],won=w.results[0].winner===0;
  const old=league.meetings[opponent]??{wins:0,losses:0};
  const meetings={...league.meetings,[opponent]:{wins:old.wins+Number(won),losses:old.losses+Number(!won),won}};
  return {...league,players,meetings,week:w.number,pending:null,last:{...w,before:before.map(({id,rank,points})=>({id,rank,points}))},
    best:Math.min(league.best,now),first:league.first || (now===1?w.number:0),
    defenses,longest:Math.max(league.longest,defenses),streak:won?league.streak+1:0};
}

const count=n=>Number.isSafeInteger(n)&&n>=0;
export function validClub(l,roster) {
  try {
    if(l.version!==FORMAT || typeof l.seed!=='string' || !count(l.week) || l.players.length!==33 ||
       ![l.first,l.defenses,l.longest,l.streak].every(n=>count(n)&&n<=l.week) ||
       !count(l.best) || l.best<1 || l.best>33 || l.defenses>l.longest || (l.best===1)!==!!l.first)return false;
    const ids=newClub(roster,l.seed).players.map(p=>p.id);
    const complete=arr=>arr.length===33 && new Set(arr).size===33 && arr.every(id=>ids.includes(id));
    if(!complete(l.players.map(p=>p.id)))return false;
    if(l.players.some(p=>ids[p.initialRank-1]!==p.id || !Number.isFinite(p.points) || p.points<299 || p.points>1701 ||
      ![p.wins,p.losses,p.unresolved,p.byes].every(count) || p.wins+p.losses+p.unresolved+p.byes!==l.week ||
      (p.id===YOU && (p.byes || p.unresolved))))return false;
    if(Object.entries(l.meetings).some(([id,m])=>id===YOU || !ids.includes(id) || !count(m.wins) || !count(m.losses) || typeof m.won!=='boolean'))return false;
    const me=standings(l).find(p=>p.id===YOU);
    if(l.best>me.rank || l.streak>me.wins || l.players.reduce((sum,p)=>sum+p.byes,0)!==l.week ||
       ['wins','losses'].some(k=>Object.values(l.meetings).reduce((sum,m)=>sum+m[k],0)!==me[k]))return false;
    if(Boolean(l.last)!==Boolean(l.week))return false;
    for (const w of [l.pending,l.last]) {
      if(w===null)continue;
      if(w.number!==l.week+Number(w===l.pending) || w.pairs.length!==16 || w.pairs[0][0]!==YOU ||
         !complete([...w.pairs.flat(),w.bye]) || w.pairs.some(p=>p.length!==2) ||
         w.results.length>16 || !w.results.every(validResult))return false;
      if(w===l.last && (w.results.length!==16 || !complete(w.before.map(p=>p.id)) ||
         w.before.some((p,i)=>p.rank!==i+1 || !Number.isFinite(p.points))))return false;
      if(w===l.pending){
        const expected=begin({...l,pending:null},w.pairs[0][1]).pending;
        if(expected.bye!==w.bye || JSON.stringify(w.pairs)!==JSON.stringify(expected.pairs))return false;
      }
    }
    return true;
  }catch{return false;}
}
