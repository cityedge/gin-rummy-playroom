import { applyAction, createMatch, dealRound, legalActions, observe } from '../core/engine.mjs';
import { shuffle } from '../core/cards.mjs';
import { baselineV4, policyFromDefinition } from '../agents/policies.mjs';
import { stream } from '../simulation/random.mjs';
import { ROSTER } from '../ui/roster.mjs';
import { roundSummary } from './case.mjs';
import { evaluateRequest } from './requests.mjs';

const players = new Map(ROSTER.map(({definition:d})=>[d.id,policyFromDefinition(d)]));
const ids = [...players.keys()];
const pick = (items,rng)=>items[Math.floor(rng()*items.length)];
export function randomMatch(seed, length='round', previous) {
  const id=pick(ids.filter(id=>id!==previous),stream(seed,'guest'));
  return {id,regular:true,free:'random',length};
}

const jobs = {
  finish: ['あと一押し','One Last Push','あと少し。100点まで頼める？','最後の一歩が遠いのよ。','So close. Take me to 100?','That last step is a long one.'],
  comeback: ['崖っぷち','On the Brink','もう一局も落とせないよ。','追いつけるかな？','I can’t afford a slip.','Can you catch me?'],
  five: ['時間がない','Against the Clock','あと五手。間に合うかな？','一手ずつ、数えてるよ。','Five turns. Can you do it?','I’ll be counting.'],
  points30: ['欲張りな注文','A Tall Order','一気に30点、取ってほしいな。','ずいぶん気前がいいね。','I could use 30 points at once.','How generous of you.'],
  gin: ['完璧主義者','The Perfectionist','一度でいいからジンが見たいな。','こっちのジンでもいい？','Let me see a gin, just once.','Does mine count?'],
  undercut: ['待ち伏せ','The Ambush','向こうのノックを返したい。','先に仕掛けてほしいの？','I want to turn their knock around.','You want me to call first?'],
  round: ['なんとかしてくれ','Take My Seat','この一局だけ、お願い！','代打の腕、見せてもらおうか。','Just this hand, please!','Show me what you’ve got.']
};

function policyStream(seed,seat,skip=0) {
  const rng=stream(seed,'policy',seat);
  let used=0;
  const next=()=>{used++;return rng();};
  while(used<skip)next();
  next.used=()=>used;
  return next;
}
export function improvStart(job) {
  return {state:job.start,opponentRng:policyStream(job.seed,'B',job.offset)};
}
export const improvPolicy=(job,seat)=>players.get(job.cast[seat]);
function move(state,ai,rng) {
  const p=state.current;
  const action=ai.chooseAction(observe(state,p),legalActions(state),rng);
  return {action,state:applyAction(state,p,action).state};
}

// Simulate a real match, keeping only handoffs where the human has several
// decisions left. Save the opponent's exact RNG position, never pass it to a policy.
function* sample(seed,cast) {
  const rng=['A','B'].map(p=>policyStream(seed,p));
  const policies=cast.map(id=>players.get(id));
  let state=createMatch(Math.floor(stream(seed,'dealer')()*2)), moves=[], rounds=[];
  for(let n=0;n<1200;n++) {
    if(state.phase==='betweenRounds'||state.phase==='roundEnd'){
      state=dealRound(state,shuffle(stream(seed,'deck',state.round+1)));
      moves=[];
    }
    const p=state.current;
    const before=state, offset=rng[1].used();
    const step=move(state,policies[p],rng[p]);
    state=step.state;
    if(p===0 && step.action.type==='discard')moves.push({start:before,first:step.action,offset});
    if(state.result) {
      const summary=roundSummary(state.round,state.result,state.scores);
      rounds.push({summary,moves});
      if(state.phase==='matchEnd')return rounds;
    }
    yield;
  }
  return [];
}

function* alternative(seed,cast,spot) {
  const rng=[stream(seed,'alternate',spot.start.round),policyStream(seed,'B',spot.offset)];
  const ai=[baselineV4,players.get(cast[1])];
  let state=spot.start,moves=0;
  for(let n=0;n<40 && !state.result;n++){
    const p=state.current;
    if(!p && state.phase==='discard')moves++;
    state=move(state,ai[p],rng[p]).state;
    yield;
  }
  if(state.result)return {summary:roundSummary(state.round,state.result,state.scores),moves};
}

function makeJob(seed,cast,spot,kind,original) {
  const {start,offset}=spot;
  const [ja,en,...intro]=jobs[kind];
  const goal=['finish','comeback'].includes(kind)?'match':kind;
  const [a,b]=start.scores;
  const context=goal==='match'
    ? [`${a} 対 ${b}。あと${100-a}点で勝利。相手はあと${100-b}点。`,`${a} to ${b}. You need ${100-a} points, your rival needs ${100-b}.`]
    : [`第${start.round}ラウンド、山札は残り${start.stock.length}枚。この局で決着。`,`Round ${start.round}, ${start.stock.length} cards left in stock. This hand decides it.`];
  return {free:'improv',id:'improv',seed,cast,start,offset,goal,kind,original,
    round:start.round,scores:start.scores,title:[ja,en],context,intro,
    ending:['代わってもらってよかった。','次は最初からどう？','Glad I handed that over.','A full game next time?']};
}

// Yield between decisions so the browser can paint and cancel. The success
// witness can be either the client or a different, public-information player.
export function* generateImprov(seed,previous={}) {
  const rng=stream(seed,'casting');
  let fallback;
  for(let attempt=0;attempt<6;attempt++){
    const client=pick(ids.filter(id=>id!==previous.cast?.[0]),rng);
    const cast=[client,pick(ids.filter(id=>id!==client),rng)];
    const deal=seed+'-'+attempt;
    const rounds=yield* sample(deal,cast);
    const options=new Map();
    for(const [i,{moves,summary}] of rounds.entries()){
      const spots=moves.slice(-8,-1).filter(({start})=>start.turns>=3 && start.stock.length>=5 &&
        !legalActions(start).some(a=>a.knock));
      if(!spots.length)continue;
      const spot=pick(spots,rng), count=moves.length-moves.indexOf(spot);
      const {scores}=spot.start;
      let witness={summary,moves:count};
      if(summary.winner!==0)witness=yield* alternative(deal,cast,spot);
      if(witness?.summary.winner!==0 || witness.moves<2)continue;
      const offer=(kind,rows=[summary])=>{
        const job=makeJob(deal,cast,spot,kind,{first:spot.first,rounds:rows});
        const end=witness.summary;
        if(evaluateRequest(job,end,end.scores,witness.moves)?.success)options.set(kind,job);
      };
      offer('round');
      if(witness.moves<=5 && count<=5)offer('five');
      if(witness.summary.points>=30)offer('points30');
      if(['gin','undercut'].includes(witness.summary.kind))offer(witness.summary.kind);
      const tail=rounds.slice(i).map(r=>r.summary);
      if(scores[0]>=95)offer('finish',tail);
      if(scores[1]>=90 && scores[1]>scores[0])offer('comeback',tail);
    }
    if(!options.size)continue;
    const choices=[...options.values()].filter(job=>job.goal!==previous.goal);
    if(choices.length) {
      const specials=choices.filter(j=>j.goal!=='round');
      return pick(specials.length && rng()<.8?specials:choices,rng);
    }
    fallback??=options.values().next().value;
    if(attempt>=1)break;
  }
  return fallback;
}
