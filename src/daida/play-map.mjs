import { ROSTER } from '../ui/roster.mjs';
import { TENDENCIES_KEY } from '../ui/tendency-storage.mjs';
import { CLUB_LEAGUE_KEY } from '../league/club.mjs';
import { recordsKey, clubKey } from './records.mjs';

export const rate=(n,d)=>d?100*n/d:null;
// Area increases linearly from a visible 7px diameter at 0% to 24px at 100%.
export const dotDiameter=knock=>knock===null?12:Math.sqrt(7**2+(24**2-7**2)*knock/100);

// Keep the roster's detail while expanding either axis for outlying human rates.
export function mapAxis(values,low,high){
  const min=Math.floor(Math.min(low,...values)/5)*5;
  const max=Math.ceil(Math.max(high,...values)/5)*5;
  const span=max-min;
  const step=span<=25?5:span<=55?10:20;
  const ticks=[min];
  for(let v=min+step;v<=max-step/2;v+=step)ticks.push(v);
  ticks.push(max);
  return {ticks,position:value=>100*(value-min)/span};
}

// Simulation counts the opening upcard as a choice. The human tracker
// separates opening passes and excludes forced stock draws.
export const cast=ROSTER.map(({definition:{id},play:p,standing:s})=>({
  id, pickup:rate(p.discardDraws-(p.openingOpportunities-p.passes),
    p.discardDrawOpportunities-p.openingOpportunities),
  throwback:rate(p.immediateStockDiscards,p.stockDraws),
  knock:rate(p.knocks,p.knockOpportunities),win:100*s.winRate
}));

export function humanPoint(stats,regular,league){
  const wins=regular.wins+league.wins, losses=regular.losses+league.losses;
  return {id:'you',pickup:rate(stats.discardDrawChoices,stats.drawChoices),
    throwback:rate(stats.stockThrowbacks,stats.stockDiscardTurns),
    knock:rate(stats.knocks,stats.knockChances),win:rate(wins,wins+losses),wins,losses};
}

export function nearby(me){
  if(me.pickup===null || me.throwback===null)return [];
  const distance=p=>Math.hypot(p.pickup-me.pickup,p.throwback-me.throwback);
  return [...cast].sort((a,b)=>distance(a)-distance(b)).slice(0,3);
}

// Explicit allowlist. Neither unrelated games on the same origin nor the
// retired 32-seat league belong to the current game's reset.
const scopes={league:[CLUB_LEAGUE_KEY],style:[TENDENCIES_KEY],
  all:[CLUB_LEAGUE_KEY,TENDENCIES_KEY,recordsKey,clubKey]};
export function eraseRecords(scope,storage){
  if(!Object.hasOwn(scopes,scope))throw Error('Unknown reset scope');
  const saved=[];
  try{
    storage??=window.localStorage;
    for(const key of scopes[scope]){
      const value=storage.getItem(key);
      if(value!==null){
        storage.removeItem(key);
        saved.push([key,value]);
      }
    }
    return true;
  }catch{
    for(const [key,value] of saved){
      try{storage.setItem(key,value);}catch{ /* storage may be disabled */ }
    }
    return false;
  }
}
