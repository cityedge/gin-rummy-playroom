import test from 'node:test';
import assert from 'node:assert/strict';
import { drawRoom, clubRecords, clubKey, matchScore } from '../src/daida/records.mjs';
import { invitation, matchDialogue, callbackForRequest, reunion } from '../src/daida/regulars.mjs';
import { requests, castFor } from '../src/daida/requests.mjs';
import { CHARACTERS } from '../src/ui/characters.mjs';
import { createRng } from '../src/simulation/random.mjs';

const ids=CHARACTERS.map(c=>c.id);
const job=requests[0], [sota,yukino]=castFor(job);
function database(raw=null){
  return {
    getItem(key){assert.equal(key,clubKey);return raw;},
    setItem(key,value){assert.equal(key,clubKey);raw=value;}
  };
}
function distinct({jobs,guests}){
  assert.equal(jobs.length,3);
  assert.equal(guests.length,4);
  assert.equal(new Set([...guests,...jobs.flatMap(castFor)]).size,10);
}

test('club-v1: 2000 rooms, ten different people and a new choice of each kind whenever compatible',()=>{
  const random=createRng('club-v1'),guestsSeen=new Set(),jobsSeen=new Set();
  for(let i=0;i<2000;i++){
    const records=Object.fromEntries(requests.slice(0,i%49).map(r=>[r.id,null]));
    const matches=Object.fromEntries(ids.slice(0,i%33).map(id=>[id,{}]));
    const room=drawRoom(records,matches,random);
    distinct(room);
    const fresh=ids.filter(id=>!(id in matches)),unseen=requests.filter(r=>!(r.id in records));
    const clash=fresh.length && unseen.length && !unseen.some(r=>fresh.some(id=>!castFor(r).includes(id)));
    const newOpponent=room.guests.some(id=>fresh.includes(id)),newJob=room.jobs.some(r=>unseen.includes(r));
    if(clash)assert.notEqual(newOpponent,newJob);
    else {
      assert.equal(newOpponent,!!fresh.length);
      assert.equal(newJob,!!unseen.length);
    }
    room.jobs.forEach(r=>jobsSeen.add(r));
    room.guests.forEach(id=>guestsSeen.add(id));
  }
  assert.equal(guestsSeen.size,32);
  assert.equal(jobsSeen.size,48);
});

test('last undiscovered person and request at the same table can both appear on different visits',()=>{
  const records=Object.fromEntries(requests.slice(1).map(r=>[r.id,null]));
  for(const last of [[sota],[yukino],[sota,yukino]]){
    const matches=Object.fromEntries(ids.filter(id=>!last.includes(id)).map(id=>[id,{}]));
    for(const n of [0,.99]){
      const room=drawRoom(records,matches,()=>n);
      distinct(room);
      assert.equal(room.jobs.includes(job),n>.5);
      assert.equal(room.guests.some(id=>last.includes(id)),n<.5);
    }
  }
});

test('visiting, leaving, losing and replaying preserve cumulative stats and the highest winning margin',()=>{
  const storage=database(),club=clubRecords(()=>storage);
  assert.equal(matchScore([99,99]),null);
  assert.throws(()=>club.finish(sota,[100,99]));
  club.visit(sota);
  assert.throws(()=>club.finish(sota,[99,99]));
  const other=clubRecords(()=>storage);
  assert.deepEqual(other.matches[sota],{wins:0,losses:0,best:null,last:null});
  assert.equal(other.finish(sota,[99,100]).score,null);
  assert.equal(club.finish(sota,[102,68]).score,1340);
  assert.equal(other.finish(sota,[100,99]).improved,false);
  club.visit(sota);
  assert.equal(club.finish(sota,[99,101]).best,1340);
  assert.deepEqual(clubRecords(()=>storage).matches[sota],{wins:2,losses:2,best:1340,last:'loss'});
});

test('memories distinguish sides, misses, matched opponents and old data without inventing losses',()=>{
  const storage=database(),club=clubRecords(()=>storage);
  assert.equal(club.experience(sota,{four:null}).memory,undefined);
  assert.ok(club.experience(sota,{four:1320}).memory.client);
  assert.equal(club.experience(yukino,{four:1320}).memory.client,false);
  const pair=()=>castFor(job).map(id=>clubRecords(()=>storage).experience(id,{four:1320}));
  club.remember(job,false);
  const [a,b]=pair();
  assert.deepEqual(a.memory,{id:'four',client:true,recent:true,success:false});
  assert.equal(b.memory.client,false);
  assert.deepEqual(club.matches,{});
  assert.match(invitation(sota,a)[0],/ユキノ.*惜し/);
  assert.match(invitation(yukino,b)[0],/ソウタ.*難し/);
  assert.match(callbackForRequest(job,pair())[0],/続き/);
  club.visit(sota);club.finish(sota,[120,50]);
  assert.match(invitation(sota,pair()[0])[0],/負け/);
  assert.match(reunion(sota,pair()[0])[0],/ユキノ/);
  assert.match(callbackForRequest(job,pair())[0],/負かされた/);
  club.remember(job,true);
  assert.match(invitation(sota,pair()[0])[0],/ユキノ.*助か/);
  assert.match(reunion(sota,pair()[0])[0],/負け/);
  assert.match(invitation(yukino,pair()[1])[0],/ソウタ.*見事/);
  assert.match(callbackForRequest(job,pair())[1],/記録/);
  assert.equal(club.experience(ids[0],{}).memory,undefined);
});

test('unreadable saves are untouched, unavailable storage still works for this session',()=>{
  const damaged=database('{'),blocked=database();
  blocked.setItem=()=>{throw Error('Read only');};
  for(const read of [()=>damaged,()=>blocked,()=>{throw Error('Storage unavailable');}]){
    const club=clubRecords(read);
    club.visit(sota);
    club.remember(job,true);
    assert.ok(club.warning);
    assert.equal(club.finish(sota,[100,99]).score,1010);
    assert.equal(club.experience(yukino,{}).memory.success,true);
    assert.equal(club.matches[sota].wins,1);
  }
  assert.equal(damaged.getItem(clubKey),'{');
  assert.equal(blocked.getItem(clubKey),null);
});

test('32 personal invitations and public reactions in both languages, no hidden stock callouts',()=>{
  for(const lang of [0,1]){
    const invites=new Set();
    for(const id of ids){
      const lines=[null,'win','loss'].map(last=>invitation(id,{match:{last}})[lang]);
      assert.equal(new Set(lines).size,3);
      invites.add(lines[0]);
      const speech=matchDialogue(id,{},card=>{assert.equal(card,5);return '6♣';});
      speech.onAction([{type:'draw',player:1,source:'stock'}]);
      assert.equal(speech.history.length,1);
      speech.onAction([{type:'draw',player:1,source:'discard',cardId:5}]);
      speech.onAction([{type:'discard',player:1,knock:true},{type:'knock',gin:false}]);
      speech.onScore({kind:'knock',points:10,winner:1},[0,10],null);
      speech.startRound(2,[91,96]);
      speech.onScore({kind:'gin',points:26,winner:0},[117,96],{success:true});
      const text=speech.history.map(x=>x[lang?'en':'ja']);
      assert.match(text[1],/6♣/);
      assert.match(text[4],/4/);
      assert.ok(text.every(line=>line && !/undefined|\{c\}/.test(line)));
    }
    assert.equal(invites.size,32);
  }
});

test('every job has a localized reply for both cast members after a clear or missed goal',()=>{
  const club=clubRecords(()=>database());
  for(const r of requests){
    const cast=castFor(r);
    for(const success of [false,true]){
      club.remember(r,success);
      for(const [seat,id] of cast.entries()){
        const encounter=club.experience(id,{});
        assert.equal(encounter.memory.client,seat===0);
        const other=CHARACTERS.find(c=>c.id===cast[1-seat]);
        const [ja,en]=invitation(id,encounter);
        assert.ok(ja.includes(other.name.ja) && en.includes(other.name.en));
        assert.doesNotMatch(ja+en,/undefined|\{n\}/);
      }
    }
  }
});
