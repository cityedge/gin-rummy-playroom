import { requests, castFor, goalLabel } from './requests.mjs';
import { collection, clubRecords, drawRoom } from './records.mjs';
import { invitation } from './regulars.mjs';
import { CHARACTERS, characterName, portraitMarkup } from '../ui/characters.mjs';
import { profiles } from '../ui/profiles.mjs';

const $=id=>document.getElementById(id);
const number=n=>n.toLocaleString('en-US');
const portrait=id=>`<span class="portraitCrop">${portraitMarkup(id)}</span>`;

export function createRoom(enter,sheets,showGoal) {
  let book=collection(),club=clubRecords();
  let list='', options=drawRoom(book.records,club.matches),locale='ja',lastPlayed;
  const tr=(ja,en)=>locale==='ja'?ja:en;
  const experience=id=>club.experience(id,book.records);
  const preview=$('seatPreview');
  let selection=null;
  function previewPerson(id,role) {
    return `<button class="previewPerson" data-profile="${id}" aria-haspopup="dialog">
      ${portrait(id)}<span>${role}</span><b>${characterName(id,locale)}</b></button>`;
  }
  function renderPreview(){
    const {id,regular}=selection;
    const match=regular?club.matches[id]:null;
    const best=regular?match?.best:book.records[id];
    const status=regular
      ? match?tr(match.wins+'勝 '+match.losses+'敗',match.wins+' W · '+match.losses+' L'):tr('未対戦','Not played')
      : best?tr('✓ クリア','✓ Cleared'):best===null?tr('挑戦済み・未クリア','Played · Not cleared'):tr('未挑戦','Not played');
    $('previewKind').textContent=regular?tr('通常対戦','Regular match'):tr('代打要請','Stand-in request');
    $('previewTitle').textContent=regular?characterName(id,locale):tr(...selection.title);
    $('previewClose').ariaLabel=tr('閉じる','Close');
    $('previewBack').textContent=list?tr('リストに戻る','Back to list'):tr('部屋に戻る','Back to room');
    $('previewPlay').textContent=regular?(match?tr('再戦する','Rematch'):tr('対戦する','Play')):
      best===undefined?tr('引き受ける','Take the seat'):tr('再挑戦する','Try again');
    let content;
    if(regular){
      content=`<div class="previewRival">${previewPerson(id,tr('対戦相手','Opponent'))}
        <div><strong>${tr('新しい配札で100点先取','Fresh deal · First to 100')}</strong>
        <p>${profiles[id][locale][1]}</p></div></div>`;
    }else{
      const [client,rival]=castFor(selection);
      const {scores,round,context,goal}=selection;
      content=`<div class="previewPair">${previewPerson(client,tr('依頼人','Client'))}
        <div><span>${tr('第'+round+'ラウンド','Round '+round)}</span>
          <strong>${scores.join(' – ')}</strong><span>${tr('交代時の得点','At handoff')}</span></div>
        ${previewPerson(rival,tr('対戦相手','Opponent'))}</div>
        <button id="previewGoal" aria-haspopup="dialog">${goalLabel(goal,locale)} <span>?</span></button>
        <p>${tr(...context)}</p>`;
    }
    $('previewBody').innerHTML=content+`<div class="previewRecord"><span>${status}</span>
      <span>${tr('ハイスコア','High score')} <strong>${best?number(best):'—'}</strong></span></div>`;
    $('previewBody').scrollTop=0;
  }
  function inspect(request){
    selection=request;
    renderPreview();
    preview.showModal();
  }
  $('previewBody').onclick=event=>{
    const button=event.target.closest('button');
    if(button?.dataset.profile)sheets(button.dataset.profile);
    else if(button?.id==='previewGoal')showGoal(selection.goal);
  };
  $('previewClose').onclick=$('previewBack').onclick=()=>preview.close();
  $('previewPlay').onclick=()=>{
    if(!preview.open)return;
    preview.close();
    play(selection);
  };
  // Only the explicit action starts play. The rest of the card is safe to explore.
  function bindCard(card,request){
    card.querySelector('.take').onclick=()=>play(request);
    card.onclick=event=>{
      const button=event.target.closest('button');
      if(!button || button.matches('.headshot,.pairArt'))inspect(request);
    };
  }
  function warning() {
    $('storageNotice').hidden=!book.warning&&!club.warning;
    $('storageNotice').textContent=[book.warning,club.warning].includes('invalid')
      ? tr('読み込めない保存データは上書きせず、その記録は今回だけ保持します。','Unreadable save kept intact. Affected progress is temporary.')
      : tr('保存できない記録は、この画面を閉じるまで保持します。','Some progress is temporary because storage is unavailable.');
  }
  function play(request) {
    const {id,regular}=request;
    if(regular){
      if(list ? list!=='rivals'||!(id in club.matches) : !options.guests.includes(id))return;
      club.visit(id);
    }else if(list ? list!=='jobs'||!(id in book.records) : !options.jobs.includes(request))return;
    seat(request);
    if(!regular)book.accept(id);
    warning();
  }
  function seat(request){
    const {id,regular}=request;
    const app=$('ginApp');
    app.classList.remove('inRoom');
    app.classList.toggle('regular',!!regular);
    const scene=$('scene');
    scene.dataset.pair=regular?'solo':request.table;
    if(!request.free)lastPlayed=id;
    scene.classList.toggle('reverse',!!request.reverse);
    const portraits=!!request.cast||request.table>=3;
    scene.classList.toggle('castScene',!!regular||portraits);
    $('portraits').innerHTML=regular?portrait(id):portraits?castFor(request).map(portrait).join(''):'';
    enter(request);
    window.scrollTo(0,0);
  }
  function invite(id,matches) {
    const name=characterName(id,locale),record=matches[id];
    const card=document.createElement('article');
    card.dataset.id=id;
    card.className='invitation';
    const state=record?.wins?tr('勝利済み','Beaten'):record?tr('対戦済み','Played'):'';
    card.innerHTML=`<button class="headshot" aria-haspopup="dialog" aria-label="${name} · ${tr('対戦の詳細','Match details')}">${portrait(id)}${state?`<small>${state}</small>`:''}</button>
      <button class="guestName" title="${tr('キャラクターシート','Character sheet')}">${name}</button>
      <p>${tr(...invitation(id,experience(id)))}</p>
      <button class="take" aria-label="${tr(name+'と対戦する','Play '+name)}">${tr('対戦する','Play')}</button>`;
    card.querySelector('.guestName').onclick=()=>sheets(id);
    bindCard(card,{regular:true,id});
    return card;
  }
  function rivalSlot({id},record) {
    const button=document.createElement('button');
    button.className='slot rival';
    if(!record){
      button.disabled=true;
      button.setAttribute('aria-label',tr('未対戦','Undiscovered'));
      button.textContent='◇';
      return button;
    }
    button.dataset.id=id;
    button.onclick=()=>inspect({regular:true,id});
    button.setAttribute('aria-haspopup','dialog');
    const won=record.wins>0;
    button.classList.add(won?'cleared':'revealed');
    button.title=tr('対戦の詳細と戦績','Match details and record');
    button.innerHTML=`<span class="clientArt">${portrait(id)}</span><span class="best">
      <small>${won?tr('✓ 勝利','✓ Won'):tr('対戦済み','Played')}</small>
      <b>${characterName(id,locale)}</b>
      <span>${tr(record.wins+'勝 '+record.losses+'敗',record.wins+' W · '+record.losses+' L')}</span>
      ${won?`<span>HIGH SCORE　<strong>${number(record.best)}</strong></span>`:''}</span>`;
    return button;
  }
  function offer(request,records) {
    const {id,table,scores,title,goal}=request;
    const pair=castFor(request);
    const [a,b]=pair.map(person=>characterName(person,locale));
    const state=!(id in records)?'':records[id] ? tr('クリア','Cleared') : tr('挑戦済み','Played');
    const button=document.createElement('article');
    button.className='offer';
    button.dataset.id=id;
    button.dataset.pair=table;
    button.innerHTML=`<button class="pairArt" aria-haspopup="dialog" aria-label="${tr(...title)} · ${tr('要請の詳細','Request details')}">${pair.map(portrait).join('')}${state?`<small>${state}</small>`:''}</button>
      <span class="offerInfo"><b>${tr(...title)}</b>
        <span class="duel"><button>${a}</button><span> · </span><button>${b}</button></span>
        <span class="currentScore">${tr("現在スコア","Score")}　<strong>${scores.join(" – ")}</strong></span>
        <button class="goal" aria-haspopup="dialog" aria-label="${tr('目標の解説','Explain goal')} · ${goalLabel(goal,locale)}"><span aria-hidden="true">?</span>${goalLabel(goal,locale)}</button>
        <button class="take" aria-label="${tr(...title)} · ${tr(a+'の代打を引き受ける','Play for '+a)}">${tr('引き受ける','Take the seat')}</button>
      </span>`;
    button.querySelector('.goal').onclick=event=>{event.stopPropagation();showGoal(goal);};
    bindCard(button,request);
    button.querySelectorAll('.duel button').forEach((link,i)=>{
      link.title=tr('キャラクターシート','Character sheet');
      link.onclick=()=>sheets(pair[i]);
    });
    return button;
  }
  function slot(request,records) {
    const {table,id,title}=request;
    const button=document.createElement('button');
    button.className='slot';
    if (!(id in records)) {
      button.disabled=true;
      button.setAttribute('aria-label',tr('未挑戦','Undiscovered'));
      button.textContent='◇';
      return button;
    }
    button.dataset.id=id;
    button.onclick=()=>inspect(request);
    button.setAttribute('aria-haspopup','dialog');
    const name=tr(...title);
    button.title=tr('要請の詳細と戦績','Request details and record');
    if (records[id]===null) {
      button.classList.add('revealed');
      button.textContent=name;
    } else {
      button.classList.add('cleared');
      button.dataset.pair=table;
      button.classList.toggle('reverse',!!request.reverse);
      button.innerHTML=`<span class="clientArt">${table>=3?portrait(castFor(request)[0]):''}</span><span class="best">
        <small>✓ ${tr('クリア','Cleared')}</small><b>${name}</b>
        <span>HIGH SCORE　<strong>${number(records[id])}</strong></span></span>`;
    }
    return button;
  }

  function render(lang=locale) {
    locale=lang;
    const listOffset=$('entries').scrollTop;
    if(preview.open)renderPreview();
    $('ginApp').classList.add('inRoom');
    $('langBtn').textContent=tr('EN','日本語');
    const navLabel=(id,title,short)=>{
      $(id).innerHTML=`<span class="navLong">${title}</span><span class="navShort">${short}</span>`;
    };
    navLabel('castBtn',tr('キャラクター','Characters'),tr('人物','Cast'));
    $('castBtn').onclick=()=>sheets();
    const rivals=list==='rivals',jobs=list==='jobs',back=tr('部屋に戻る','Back to room');
    const rivalTitle=tr('対戦相手リスト','Opponents'),jobTitle=tr('代打要請リスト','Request List');
    navLabel('collectionBtn',jobs?back:jobTitle,jobs?tr('部屋へ','Room'):tr('代打要請','Requests'));
    navLabel('rivalsBtn',rivals?back:rivalTitle,rivals?tr('部屋へ','Room'):tr('対戦相手','Rivals'));
    $('lounge').classList.toggle('listing',!!list);
    $('lounge').classList.toggle('rivalList',rivals);
    $('roomHeading').textContent=rivals?rivalTitle:jobs?jobTitle:tr('今夜の対戦相手','Tonight’s Opponents');
    $('jobTitle').textContent=tr('今夜の代打要請','Tonight’s Requests');
    for(const id of ['invites','jobHeading','offers','matchProgress'])$(id).hidden=!!list;
    for(const id of ['entries','progress','subtitle'])$(id).hidden=!list;
    const records=book.records, matches=club.matches;
    const total=rivals?CHARACTERS.length:requests.length;
    const visits=Object.keys(matches).length,wins=Object.values(matches).filter(r=>r.wins).length;
    const count=Object.keys(records).length,clears=Object.values(records).filter(Boolean).length;
    $('matchProgress').innerHTML=`<span>${tr('対戦','Played')} ${visits}/32</span><span>${tr('勝利','Won')} ${wins}/32</span>`;
    $('jobProgress').innerHTML=`<span>${tr('挑戦','Played')} ${count}/48</span><span>${tr('クリア','Cleared')} ${clears}/48</span>`;
    $('progress').innerHTML=$(rivals?'matchProgress':'jobProgress').innerHTML;
    $('progress').disabled=true;
    $('subtitle').textContent=rivals
      ? wins===total?tr('全員に勝利！ 自己ベストに挑戦しよう。','Everyone beaten! Try for a new best.')
      :tr('部屋で対戦を始めると顔が開きます。カードを選んで戦績を確認できます。','Play in the room to reveal opponents. Select a card to see your record.')
      : clears===total?tr('全要請クリア！　次は自己ベストに挑戦。','All requests cleared! Try for a new best.')
      : count===total?tr('全要請を発見！　カードを選んで詳細を確認できます。','All requests found! Pick a card to see details.')
      :tr('部屋で要請を引き受けるとカードが開きます。カードを選ぶと内容と戦績を確認できます。','Accept a request in the room to reveal its card. Select a card to see details and your record.');
    $('entries').replaceChildren(...(rivals?CHARACTERS.map(c=>rivalSlot(c,matches[c.id])):jobs?requests.map(r=>slot(r,records)):[]));
    if(preview.open)$('entries').scrollTop=listOffset;
    $('offers').replaceChildren(...(list?[]:options.jobs.map(r=>offer(r,records))));
    $('invites').replaceChildren(...(list?[]:options.guests.map(id=>invite(id,matches))));
    warning();
  }
  function toggle(which){
    list=list===which?'':which;
    render();$('entries').scrollTop=0;window.scrollTo(0,0);
  }
  $('collectionBtn').onclick=$('jobProgress').onclick=()=>toggle('jobs');
  $('rivalsBtn').onclick=$('matchProgress').onclick=()=>toggle('rivals');
  return {
    render,experience,seat,
    totals(){
      const rivals=Object.values(club.matches),jobs=Object.values(book.records);
      return {played:rivals.length,beaten:rivals.filter(m=>m.wins).length,
        wins:rivals.reduce((n,m)=>n+m.wins,0),losses:rivals.reduce((n,m)=>n+m.losses,0),
        revealed:jobs.length,cleared:jobs.filter(Boolean).length};
    },
    reset(){
      book=collection();club=clubRecords();lastPlayed=null;list='';
      options=drawRoom(book.records,club.matches);
      render();window.scrollTo(0,0);
    },
    returnTo(showList,lang) {
      list=showList;
      options=drawRoom(book.records,club.matches);
      render(lang);
      window.scrollTo(0,0);
      if(list)$('entries').querySelector('.slot[data-id="'+lastPlayed+'"]')?.scrollIntoView({block:'nearest'});
    },
    finishJob(request,result) {
      const record=book.finish(request.id,result);
      club.remember(request,result.success);
      warning();
      return record;
    },
    finishMatch(id,scores) {
      const result=club.finish(id,scores);
      warning();
      return result;
    }
  };
}
