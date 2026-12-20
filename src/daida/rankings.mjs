import { YOU, CLUB_LEAGUE_KEY, newClub, choices, begin, matchSeed, projected, record, settle, validClub } from '../league/club.mjs';
import { standings } from '../league/standings.mjs';
import { createAutoMatch } from '../league/match.mjs';
import { assertInvariants, deepFreeze } from '../core/engine.mjs';
import { ROSTER } from '../ui/roster.mjs';
import { characterName, portraitMarkup, rankLabel } from '../ui/characters.mjs';
import { policyFromDefinition } from '../agents/policies.mjs';
import { invitation } from './regulars.mjs';

const $=id=>document.getElementById(id);
const sign=n=>(n>0?'+':'')+n.toFixed(1);
const rivalAI=id=>policyFromDefinition(ROSTER.find(r=>r.definition.id===id).definition);

export function createRankings({enter,sheets,experience,guide,onSettled}) {
  const board=$('clubBoard'),paper=$('rankingSheet'),body=$('boardBody');
  let generation=0;
  let lang='ja',tab='play',league=null,active=null,session=false,damaged=false,running=false;
  const tr=(ja,en)=>lang==='ja'?ja:en;
  const name=id=>id===YOU?tr('あなた','You'):characterName(id,lang);
  const rank=n=>rankLabel(n,lang);
  const rows=()=>standings(league);
  const player=id=>rows().find(p=>p.id===id);
  const fresh=()=>newClub(ROSTER,new URLSearchParams(location.search).get('seed') ??
    String(crypto.getRandomValues(new Uint32Array(1))[0]));
  function save(){
    if(session)return;
    try{localStorage.setItem(CLUB_LEAGUE_KEY,JSON.stringify({league,active}));}
    catch{session=true;}
  }
  function read(){
    let raw;
    try{ raw=localStorage.getItem(CLUB_LEAGUE_KEY); }catch{session=true;return;}
    if(raw===null)return;
    try {
      const data=JSON.parse(raw);
      if(!validClub(data.league,ROSTER))throw Error('Invalid league');
      if(data.active){
        const a=data.active;
        assertInvariants(a.state);
        if(!data.league.pending || data.league.pending.results.length ||
           !['opening','draw','discard','roundEnd','matchEnd'].includes(a.state.phase) ||
           !Number.isSafeInteger(a.rngCalls) || a.rngCalls<0 || a.rngCalls>1e7 ||
           (a.revealing && (!a.state.result || ![0,1,2].includes(a.showdownStep) || ![0,1].includes(a.previousDealer))) ||
           !Number.isSafeInteger(a.state.round) || a.state.round<1 || !a.state.publicHistory?.[0] ||
           (['roundEnd','matchEnd'].includes(a.state.phase)!==!!a.state.result) ||
           !Array.isArray(a.history) || !a.history.length || a.history.length>64 ||
           a.history.some(line=>!Number.isSafeInteger(line.round)||[line.ja,line.en].some(s=>typeof s!=='string'||s.includes('<'))))throw Error('Invalid table');
        active=deepFreeze(a);
      }
      league=data.league;
    }catch{session=damaged=true;}
  }
  read();
  function renderPaper(locale=lang){
    lang=locale;
    const place=league?player(YOU).rank:33;
    paper.innerHTML=`<b>${tr('ランキング戦','Club League')}</b><span>${league?.pending?
      tr('続きから','Resume'):tr('あなた　'+rank(place), 'You · '+rank(place))}</span>`;
  }
  function voice(id){
    const p=player(id),me=player(YOU),past=league.meetings[id];
    const last=league.last,prior=last?.before.find(x=>x.id===id);
    const memory=experience(id);
    // Use different lines at neighboring tables, including after reloading a match.
    const index=choices(league).findIndex(p=>p.id===id);
    const vary=(a,b,c)=>[a,b,c][(index+league.week)%3];
    if(me.rank===1)return vary(['その席、今夜は譲ってもらうよ。','I’m coming for that top spot.'],
      ['首位の人と打てる夜、待ってたよ。','A night at the champion’s table, at last.'],
      ['連続防衛の記録、ここで止めたいな。','Let’s see how long you can hold on.']);
    if(p.rank===1)return ['ここまで来たね。さあ、座って。','You made it. Take a seat.'];
    if(past && last.pairs[0].includes(id))return past.won?['前節の借り、すぐ返せるね。','A chance to even things up already.']:['続けてもう一戦？　いいよ。','Another game already? You’re on.'];
    if(prior && prior.rank<last.before.find(x=>x.id===YOU).rank && p.rank>me.rank)
      return vary(['いつの間に追い越したの？','When did you get ahead of me?'],
        ['さっきまで上にいたのに。','I was ahead just a minute ago.'],
        ['その順位、今夜取り返すよ。','I’m taking my place back tonight.']);
    if(league.streak>=3 && index===0)return [league.streak+'連勝か。ここで止めるよ。',league.streak+' wins in a row? My turn.'];
    if(past)return invitation(id,{match:{last:past.won?'win':'loss'}});
    if(memory.memory?.success && memory.memory.client)return invitation(id,{memory:memory.memory});
    const i=last?.pairs.findIndex(pair=>pair.includes(id));
    if(i>0 && last.results[i].status==='complete'){
      const rival=last.pairs[i].find(x=>x!==id),win=last.pairs[i][last.results[i].winner]===id;
      return win?[`前節は${characterName(rival)}に勝ったよ。`,`I beat ${characterName(rival,'en')} last week.`]:
        [`${characterName(rival)}に負けてね。今夜こそ。`,`${characterName(rival,'en')} beat me. Not tonight.`];
    }
    return invitation(id,memory);
  }
  const notice=()=>damaged?tr('記録を読み込めません。元の記録は残し、今回は画面を閉じるまで遊べます。','Unreadable record preserved. This game lasts until you close the page.'):
    session?tr('保存できません。進行はこの画面を閉じるまでです。','Storage unavailable. Progress lasts until you close the page.'):'';
  function choose(id){
    const opponent=league.pending?.pairs[0][1];
    if(running || (opponent && (id!==opponent || league.pending.results.length)))return;
    if(!opponent){league=begin(league,id);active=null;save();}
    const me=player(YOU),them=player(id);
    board.close();
    enter({id,regular:true,official:true,week:league.week+1,seed:matchSeed(league,0),active,
      ranks:[me.rank,them.rank],line:voice(id)});
  }
  const opponentButton=id=>`<button class="officialName" data-bio="${id}">${name(id)}</button>`;
  function fixture(p,me,resume=false){
    const preview=win=>sign(projected(me,p,win)-me.points);
    const last=league.meetings[p.id];
    return `<article class="challenge"><button class="portraitCrop" data-bio="${p.id}" aria-label="${name(p.id)} · ${tr('人物紹介','Profile')}">${portraitMarkup(p.id)}</button>
      <div class="rivalIntro"><div>${rank(p.rank)}　${opponentButton(p.id)}</div>
      <small>${p.points.toFixed(1)} pt　${last?tr(last.wins+'勝 '+last.losses+'敗',last.wins+'W '+last.losses+'L'):tr('公式戦は初対戦','First league meeting')}</small>
      <p>${tr(...voice(p.id))}</p></div>
      <div class="stakes">${tr('勝ち','Win')} <b>${preview(true)}</b>　${tr('負け','Loss')} ${preview(false)}</div>
      <button class="gold" data-play="${p.id}">${resume?tr('対戦を再開','Resume match'):tr('挑戦する','Challenge')}</button></article>`;
  }
  function results(){
    const last=league.last;
    if(!last)return '';
    return `<h3>${tr('第'+last.number+'節の結果','Week '+last.number+' results')}</h3>
      <div class="fixtures">${last.pairs.map(([a,b],i)=>{
        const {scores,status,winner}=last.results[i];
        return `<div class="${i?'':'mine'}"><span class="${winner===0?'won':''}">${name(a)}</span>
          <b>${status==='complete'?scores.join(' – '):tr('未決着','Unresolved')}</b><span class="${winner===1?'won':''}">${name(b)}</span></div>`;
      }).join('')}</div><p class="muted">${tr('休み　','Bye · ')}${name(last.bye)}</p>`;
  }
  function leaderboard(){
    return `<table><thead><tr>${tr('順位,プレイヤー,ポイント,勝,敗,休','Rank,Player,Points,W,L,Bye').split(',').map(x=>'<th>'+x+'</th>').join('')}</tr></thead>
      <tbody>${rows().map(p=>{
        const delta=(league.last?.before.find(q=>q.id===p.id).rank??p.rank)-p.rank;
        return `<tr class="${p.id===YOU?'mine':''}"><td>${p.rank} <small>${delta>0?'↑'+delta:delta<0?'↓'+(-delta):'·'}</small></td>
        <td>${p.id===YOU?name(p.id):opponentButton(p.id)}</td><td>${p.points.toFixed(1)}</td><td>${p.wins}</td><td>${p.losses}</td><td>${p.byes}</td></tr>`;
      }).join('')}</tbody></table>`;
  }
  function stats(me){
    const rate=(n,d)=>d?(100*n/d).toFixed(1)+'%　('+n+'/'+d+')':'—';
    const item=(label,value)=>`<div><dt>${label}</dt><dd>${value}</dd></div>`;
    return `<h3>${tr('公式戦の記録','League record')}</h3><dl>
      ${item(tr('最高順位','Best rank'),rank(league.best))}
      ${item(tr('初めての首位','First time at the top'),league.first?tr('第'+league.first+'節','Week '+league.first):'—')}
      ${item(tr('首位防衛　現在 / 最長','Title defenses · current / best'),league.defenses+' / '+league.longest)}
      ${item(tr('現在の連勝','Current win streak'),league.streak)}
      ${item(tr('通算勝率','Win rate'),rate(me.wins,me.wins+me.losses))}</dl>`;
  }
  function playPage(me) {
    const {last,pending,week}=league;
    if(pending?.results.length)return `<div class="calculating" role="status"><h3>${tr('ほかの卓の対戦','Other tables')}</h3>
      <progress max="15" value="${pending.results.length-1}"></progress><p>${pending.results.length-1} / 15</p>
      ${running?'':`<button id="continueWeek" class="gold">${tr('集計を再開','Resume results')}</button>`}</div>`;
    let lead='';
    if(last && !pending){
      const prev=last.before.find(p=>p.id===YOU);
      const win=last.results[0].winner===0;
      lead=`<p class="lastResult">${tr('第'+week+'節','Week '+week)}　${tr(win?'勝利':'敗北',win?'Won':'Lost')}　${last.results[0].scores.join(' – ')}　${rank(prev.rank)} → ${rank(me.rank)} (${sign(me.points-prev.points)} pt)</p>`;
      if(league.first===week)lead+=`<div class="champion"><h3>${tr('初の首位、おめでとう！','You’re the new champion!')}</h3>
        <p>${tr('33位から始まったあなたの名前が、とうとう一番上に。','From 33rd to the very top. The club raises a glass to you.')}</p>
        <p>${name('candidate-251')}　${tr('「今夜の主役はあなたね。次の一局、空けておいて」','“Tonight is yours. Save me the next game.”')}</p>
        <p>${name('candidate-242')}　${tr('「なあ、次は俺がその席を狙ってもいいか？」','“Mind if I take a shot at that seat next?”')}</p></div>`;
      else if(me.rank===1) lead+=`<h3>${league.defenses?tr('首位防衛 '+league.defenses+'節','At the top · '+league.defenses+' defenses'):tr('首位に返り咲き！','Back at the top!')}</h3>`;
    }
    const candidates=pending?[player(pending.pairs[0][1])]:choices(league);
    return lead+`<h3>${tr('第'+(week+1)+'節　'+(pending?'対戦中':'今節の対戦相手'),'Week '+(week+1)+(pending?' · In progress':' · Choose an opponent'))}</h3>
      <div class="challengeRow">${candidates.map(p=>fixture(p,me,!!pending)).join('')}</div>
      <p class="muted">${tr('100点先取。候補は今節の決着まで固定。通常対戦と代打では順位は変わりません。',
        'First to 100. Offers stay until the week ends. Regular and stand-in games do not affect rank.')}</p>`;
  }
  function render(){
    if(!league)return;
    const me=player(YOU);
    const labels={play:tr('公式戦','Play'),ranks:tr('順位表','Standings'),results:tr('前節の結果','Results'),stats:tr('公式戦績','League stats')};
    $('boardTitle').textContent=tr('クラブランキング','Club League');
    $('boardBack').textContent=tr('部屋へ','Lounge');
    $('boardLang').textContent=tr('EN','日本語');
    $('boardStats').innerHTML=`<strong>${tr('あなた　','You · ')}${rank(me.rank)} / 33</strong>
      <span>${me.points.toFixed(1)} pt</span><span>${tr(me.wins+'勝 '+me.losses+'敗',me.wins+' W · '+me.losses+' L')}</span>`;
    $('boardTabs').innerHTML=Object.entries(labels).map(([id,title])=>
      `<button data-tab="${id}" aria-pressed="${tab===id}" ${id==='results'&&!league.last?'disabled':''}>${title}</button>`).join('');
    $('boardNotice').textContent=notice();
    $('boardRules').textContent=tr('公式戦のルール','League rules');
    body.innerHTML=tab==='play'?playPage(me):tab==='ranks'?leaderboard():tab==='results'?results():stats(me);
    body.scrollTop=0;
    if(tab==='ranks')body.querySelector('.mine').scrollIntoView({block:'center'});
  }
  async function compute(){
    if(running||!league.pending?.results.length)return;
    running=true;
    const week=league.week,token=generation;
    try{
      while(league.pending.results.length<16){
        const i=league.pending.results.length;
        const match=createAutoMatch({policies:league.pending.pairs[i].map(rivalAI),seed:matchSeed(league,i)});
        let result;
        while(!result){
          const until=performance.now()+11;
          for(let step=0;step<48 && !result && performance.now()<until;step++)result=match.step();
          await new Promise(resolve=>setTimeout(resolve,0));
          if(token!==generation)return;
        }
        league=record(league,i,result);
        save();
        if(board.open && tab==='play')render();
      }
      league=settle(league);save();onSettled();
    }catch(error){console.error('Ranking settlement interrupted',error);}
    finally{
      if(token!==generation)return;
      running=false;
      renderPaper();
      if(board.open){
        render();
        if(league.week===week)$('boardNotice').textContent=tr('集計が中断しました。再開できます。','Results interrupted. You can resume.');
      }
    }
  }
  function open(){
    if(!league){league=fresh();save();}
    tab='play';
    if(league.pending?.results.length)void compute();
    render();
    if(!board.open)board.showModal();
  }
  paper.onclick=open;
  $('boardBack').onclick=()=>board.close();
  $('boardLang').onclick=()=>{ $('langBtn').click(); };
  $('boardRules').onclick=()=>guide();
  board.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b||b.disabled)return;
    if(b.dataset.tab){tab=b.dataset.tab;render();board.querySelector('[aria-pressed=true]').focus({preventScroll:true});}
    else if(b.dataset.play)choose(b.dataset.play);
    else if(b.dataset.bio)sheets(b.dataset.bio);
    else if(b.id==='continueWeek'){void compute();render();}
  });
  return {
    open,notice,
    totals(){
      const me=league?.players.find(p=>p.id===YOU);
      return {wins:me?.wins??0,losses:me?.losses??0,best:league?.best??33,
        week:league?.week??0,pending:!!league?.pending};
    },
    reset(){
      generation++;running=false;session=false;damaged=false;
      league=null;active=null;tab='play';body.replaceChildren();renderPaper();
    },
    update(locale){renderPaper(locale);if(board.open)render();},
    checkpoint(snap){
      if(!league?.pending || league.pending.results.length)return;
      active=snap;save();
    },
    complete(scores){
      if(!league?.pending || league.pending.results.length)return;
      league=record(league,0,{status:'complete',winner:scores[0]>=100?0:1,scores});
      active=null;save();
    }
  };
}
