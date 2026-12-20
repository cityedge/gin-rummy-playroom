import { requests, tables, castFor } from './requests.mjs';
import { CHARACTERS } from '../ui/characters.mjs';
import { RULES } from '../core/scoring.mjs';

export const recordsKey = 'gin-rummy.daida.v1';

// Missing = hidden. An accepted request has a null best until its first clear.
function parseRecords(raw) {
  if (raw===null) return {};
  const saved = JSON.parse(raw);
  if (!saved || typeof saved!=='object' || Array.isArray(saved)) throw new Error('Invalid collection');
  const records={};
  for (const [id,best] of Object.entries(saved)) {
    if (best!==null && !(Number.isSafeInteger(best) && best>0)) throw new Error('Invalid best');
    if (requests.some(r=>r.id===id)) records[id]=best;
  }
  return records;
}

export function collection(getStorage=()=>window.localStorage) {
  let storage, records={}, warning='';
  try {
    storage=getStorage();
    const raw=storage.getItem(recordsKey);
    try { records=parseRecords(raw); }
    catch { warning='invalid'; }
  } catch { warning='unavailable'; }
  function record(id, score=null) {
    if (!requests.some(r=>r.id===id)) throw new Error('Unknown request');
    if (!warning) {
      try {
        const saved=parseRecords(storage.getItem(recordsKey));
        for(const [key,best] of Object.entries(saved)) {
          if (!(key in records) || best>records[key]) records[key]=best;
        }
      } catch { warning='unavailable'; }
    }
    const previous=records[id]??null;
    const improved=score!==null && score>previous;
    records[id]=improved?score:previous;
    if (!warning) try { storage.setItem(recordsKey,JSON.stringify(records)); }
    catch { warning='unavailable'; }
    return {previous,improved,best:records[id]};
  }
  return {
    get records(){return {...records};},
    get warning(){return warning;},
    accept:id=>record(id),
    finish:(id,result)=>{
      if (!(id in records)) throw new Error('Request not accepted');
      return record(id,result.success?result.score:null);
    }
  };
}

const ids=CHARACTERS.map(c=>c.id);
export const clubKey='gin-rummy.club.v1';

// The original request list remains readable by the old build. A null entry
// there could mean leaving a table, so it is never evidence of a defeat.
function readClub(raw) {
  if(raw===null)return {matches:{},memories:{}};
  const data=JSON.parse(raw);
  if(!data || ![data.matches,data.memories].every(x=>x && typeof x==='object' && !Array.isArray(x)))throw Error('Invalid club');
  for(const [id,r] of Object.entries(data.matches)) {
    if(!ids.includes(id)||![r.wins,r.losses].every(x=>Number.isSafeInteger(x)&&x>=0)
        ||(r.wins===0?r.best!==null:!(Number.isSafeInteger(r.best)&&r.best>1000))
        ||(r.last===null ? r.wins+r.losses!==0 : r.last==='win' ? !r.wins : r.last!=='loss'||!r.losses))throw Error('Invalid match');
  }
  for(const [id,m] of Object.entries(data.memories)){
    const request=requests.find(r=>r.id===m.id);
    if(!request||!castFor(request).includes(id)||typeof m.success!=='boolean'||typeof m.recent!=='boolean')throw Error('Invalid memory');
  }
  return data;
}

export function matchScore([you,them]) {
  if(Math.max(you,them)<RULES.target)return null;
  return {success:you>them,score:you>them?1000+10*(you-them):null};
}

export function clubRecords(getStorage=()=>window.localStorage) {
  let data=readClub(null),storage,warning='';
  function refresh(){
    if(warning)return;
    try {
      storage=getStorage();
      const raw=storage.getItem(clubKey);
      try {data=readClub(raw);}catch{warning='invalid';}
    }catch{warning='unavailable';}
  }
  function save(){
    if(!warning)try{storage.setItem(clubKey,JSON.stringify(data));}catch{warning='unavailable';}
  }
  refresh();
  return {
    get warning(){return warning;},
    get matches(){return structuredClone(data.matches);},
    visit(id){
      if(!ids.includes(id))throw Error('Invalid opponent');
      refresh();
      data.matches[id]??={wins:0,losses:0,best:null,last:null};
      save();
    },
    finish(id,scores){
      refresh();
      const r=data.matches[id],result=matchScore(scores);
      if(!r || !ids.includes(id) || !result)throw Error('Match not started or incomplete');
      const improved=result.success && result.score>r.best;
      if(improved)r.best=result.score;
      r.last=result.success?'win':'loss';
      r[result.success?'wins':'losses']++;
      if(data.memories[id])data.memories[id].recent=false;
      save();
      return {...result,...r,improved};
    },
    remember(request,success){
      refresh();
      for(const person of castFor(request))data.memories[person]={id:request.id,success,recent:true};
      save();
    },
    experience(id,records){
      const old=requests.find(r=>records[r.id]>0 && castFor(r).includes(id));
      const memory=data.memories[id]??(old && {id:old.id,success:true,recent:false});
      const part=memory && castFor(requests.find(r=>r.id===memory.id)).indexOf(id);
      return {match:data.matches[id] && {...data.matches[id]},memory:memory && {...memory,client:part===0}};
    }
  };
}

// Reserve one unseen invitation of each kind whenever a compatible pair exists.
// The other slots are sampled from the entire eligible cast, including familiar faces.
export function drawRoom(records,matches,random=Math.random) {
  const pick=pool=>pool.length?pool[Math.floor(random()*pool.length)]:null;
  function shuffleSlots(slots){
    for(let i=0;i<slots.length-1;i++){
      const j=i+Math.floor(random()*(slots.length-i));
      [slots[i],slots[j]]=[slots[j],slots[i]];
    }
    return slots;
  }
  const fresh=ids.filter(id=>!(id in matches));
  const unopened=requests.filter(r=>!(r.id in records));
  const compatible=unopened.filter(r=>fresh.some(id=>!tables[r.table].includes(id)));
  let anchor=pick(compatible.length?compatible:unopened);
  if(anchor && fresh.length && !compatible.length && random()<.5)anchor=null;
  const available=fresh.filter(id=>!anchor || !tables[anchor.table].includes(id));
  const guest=available.length?pick(available):null;
  const jobs=anchor?[anchor]:[];
  while(jobs.length<3){
    const free=tables.map((_,i)=>i).filter(i=>!tables[i].includes(guest)&&!jobs.some(r=>r.table===i));
    const table=pick(free);
    const choices=requests.filter(r=>r.table===table);
    jobs.push(pick([...choices.filter(r=>!(r.id in records)),...choices.filter(r=>r.id in records)]));
  }
  const excluded=new Set(jobs.flatMap(castFor));
  const guests=guest?[guest]:[];
  while(guests.length<4)guests.push(pick(ids.filter(id=>!excluded.has(id)&&!guests.includes(id))));
  return {guests:shuffleSlots(guests),jobs:shuffleSlots(jobs)};
}
