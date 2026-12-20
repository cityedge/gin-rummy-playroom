import { characterName, portraitMarkup } from '../ui/characters.mjs';
import { profiles } from '../ui/profiles.mjs';
import { cast, humanPoint, nearby, rate, dotDiameter, mapAxis, eraseRecords } from './play-map.mjs';

const $=id=>document.getElementById(id);
const pct=v=>v===null?'—':v.toFixed(1)+'%';
const sizeStyle=knock=>'--dot:'+dotDiameter(knock)+'px';

export function createPlayRecords({room,board,tracker,sheets,changeLanguage,clearAttempts}){
  const panel=$('recordsPanel'),content=$('recordsContent'),confirm=$('confirmErase');
  let lang='ja',tab='map',selected=null,scope=null;
  const tr=(ja,en)=>lang==='ja'?ja:en;
  const name=id=>id==='you'?tr('あなた','You'):characterName(id,lang);
  const pickup=()=>tr('捨て札取得率','Pickup rate');
  const throwback=()=>tr('即捨て率','Stock throwback');
  const knock=()=>tr('ノック率','Knock rate');
  const win=()=>tr('勝率','Win rate');
  const measures=p=>[[pickup(),p.pickup],[throwback(),p.throwback],[knock(),p.knock],[win(),p.win]];
  const result=p=>tr(p.wins+'勝 '+p.losses+'敗',p.wins+' W · '+p.losses+' L');
  function snapshot(){
    const {stats,sessionOnly,recovered}=tracker.snapshot();
    const regular=room.totals(),league=board.totals();
    return {stats,sessionOnly,recovered,regular,league,me:humanPoint(stats,regular,league)};
  }
  function tendencies({stats:s,me,sessionOnly,recovered}){
    function line(label,n,d,average=false){
      const value=average?(d?(n/d).toFixed(1)+tr(' 点',' pts'):'—'):pct(rate(n,d));
      return `<div><dt>${label}</dt><dd><small>${average?tr(d+' 回',d+' calls'):n+' / '+d}</small><b>${value}</b></dd></div>`;
    }
    return `<section class="myStyle"><h3>${tr('あなたのプレイ傾向','Your play tendencies')}</h3>
      <p>${tr('通常対戦と公式戦の合計です。中断した試合の手も含み、代打は除きます。','Regular and league play, including moves in unfinished matches. Excludes stand-in requests.')}</p>
      <dl>${line(tr('開幕パス率','Opening pass rate'),s.openingPasses,s.openingChoices)}
      ${line(tr('捨て札取得率（開幕を除く）','Pickup rate after opening'),s.discardDrawChoices,s.drawChoices)}
      ${line(tr('山札から引いてすぐ捨てた割合','Stock draws discarded immediately'),s.stockThrowbacks,s.stockDiscardTurns)}
      ${line(tr('ノック可能時の宣言率（ジン含む）','Knock rate when eligible, including gin'),s.knocks,s.knockChances)}
      ${line(tr('通常ノック時の平均デッドウッド','Mean deadwood on ordinary knocks'),s.normalKnockDeadwood,s.normalKnocks,true)}</dl>
      <p>${tr('「—」はまだ該当する場面がない項目です。','A dash means no opportunities yet.')}</p>
      <h3>${tr('通算成績','Combined record')}</h3><p>${result(me)}　${win()} ${pct(me.win)}</p>
      ${sessionOnly?tr('傾向はこの画面を閉じるまでの記録です。','Tendencies are saved for this session only.'):recovered?tr('過去の傾向を読み込めず、新しく集計しています。','Old tendencies unreadable. Counting from scratch.'):''}</section>`;
  }
  function map({me}){
    const similar=nearby(me),placed=similar.length>0;
    if(!selected || (!placed && selected==='you'))selected=placed?'you':cast[0].id;
    const players=placed?[me,...cast]:cast;
    const x=mapAxis(players.map(p=>p.pickup),10,55);
    const y=mapAxis(players.map(p=>p.throwback),30,50);
    const ticks=(axis,dir)=>axis.ticks.map((v,i)=>{
      const crowded=dir==='X' && i===axis.ticks.length-2 && axis.position(v)>86;
      return `<span class="tick${dir}${crowded?' crowded':''}" style="--pos:${axis.position(v)}%"><span>${v}%</span></span>`;
    }).join('');
    const dots=[...players].sort((a,b)=>dotDiameter(b.knock)-dotDiameter(a.knock)).map(p=>{
      const label=[name(p.id),...measures(p).map(([key,v])=>key+' '+pct(v))].join(' · ');
      return `<button data-dot="${p.id}" ${p.knock===null?'class="noKnockData"':''} aria-label="${label}" title="${label}"
        style="${sizeStyle(p.knock)};left:${x.position(p.pickup)}%;bottom:${y.position(p.throwback)}%"></button>`;
    }).join('');
    const legend=[10,25,50,100].map(v=>`<span><i style="${sizeStyle(v)}"></i>${v}%</span>`).join('');
    return `<div class="mapLayout"><section class="mapArea">
      <div class="mapKey"><b>${knock()}</b>${legend}</div>
      <div class="mapTop">↑ ${tr('山札から引いた札の即捨て率','Stock draws discarded immediately')}</div>
      <div id="stylePlot" role="group" aria-label="${tr('打ち筋マップ','Playing style map')}">
        ${ticks(y,'Y')}${ticks(x,'X')}${dots}
      </div>
      <div class="mapBottom">${tr('捨て札取得率（開幕を除く）','Pickup rate after opening')} →</div>
      </section><section class="mapInfo">
      <select id="mapPicker" aria-label="${tr('プレイヤーを選択','Select player')}">${players.map(p=>`<option value="${p.id}">${name(p.id)}</option>`).join('')}</select>
      <div id="mapFocus" aria-live="polite"></div>
      <div class="mapPeers">${placed?`<b>${tr('あなたに打ち筋が近い人','Closest to your style')}</b><div>${similar.map(p=>`<button data-peer="${p.id}">${name(p.id)}</button>`).join('')}</div>`:
        tr('通常対戦か公式戦で、開幕後に山札から引いて手番を終えると、あなたの点が現れます。','In regular or league play, choose the stock after the opening and finish your turn to see your dot.')}</div>
      </section></div>
      <p class="mapNote">${tr('円が大きいほど、ノックできるときに宣言します（ジンを含む）。常連は総当たり、あなたの金色の点は通常対戦と公式戦の集計です。','Larger dots mean more frequent knocks when eligible, including gin. Regulars use round-robin data. Your gold dot combines regular and league play.')}</p>`;
  }
  // Keep dots at their measured coordinates. Only move labels into free space.
  function labelPlot(){
    const plot=$('stylePlot');
    if(!plot?.clientWidth || !panel.open)return;
    plot.querySelectorAll('.dotName').forEach(n=>n.remove());
    const area=plot.getBoundingClientRect();
    const points=Array.from(plot.querySelectorAll('[data-dot]'),el=>{
      const box=el.getBoundingClientRect();
      return {id:el.dataset.dot,x:box.left-area.left+box.width/2,
        y:box.top-area.top+box.height/2,r:box.width/2+6};
    });
    const occupied=points.map(({x,y,r})=>[x-r,y-r,x+r,y+r]);
    const priority=[selected,'you',cast[0].id,cast.at(-1).id];
    for(const id of new Set([...priority,...points.map(p=>p.id)])){
      const point=points.find(p=>p.id===id);
      if(!point)continue;
      const {x,y,r}=point;
      const tag=document.createElement('span');
      tag.className='dotName'+(id==='you'||id===selected?' emphasis':'');
      tag.textContent=name(id);
      tag.ariaHidden='true';
      plot.append(tag);
      const w=tag.offsetWidth,h=tag.offsetHeight;
      const left=Math.max(0,Math.min(x-w/2,plot.clientWidth-w));
      const options=[[left,y-r-h],[left,y+r],[x+r,y-h/2],[x-r-w,y-h/2]];
      if(id===selected || id==='you')options.push([left,y-r-h-16],[left,y+r+16]);
      const free=options.find(([a,b])=>a>=0&&a+w<=plot.clientWidth&&b>=0&&b+h<=plot.clientHeight&&
        occupied.every(([l,t,u,v])=>a+w<=l||a>=u||b+h<=t||b>=v));
      if(!free){tag.remove();continue;}
      const [a,b]=free;
      tag.style.cssText='left:'+a+'px;top:'+b+'px';
      occupied.push([a-2,b-2,a+w+2,b+h+2]);
    }
  }
  new ResizeObserver(labelPlot).observe(content);
  function focus(id){
    const {me,stats}=snapshot();
    const mine=id==='you',p=mine?me:cast.find(c=>c.id===id);
    selected=id;
    $('mapPicker').value=id;
    labelPlot();
    for(const dot of content.querySelectorAll('[data-dot]')){
      dot.setAttribute('aria-pressed',String(dot.dataset.dot===id));
    }
    const numbers=measures(p);
    const portrait=mine?`<span class="mapSelf" aria-hidden="true">♠</span>`:
      `<button class="portraitCrop" data-sheet="${id}" aria-label="${name(id)}">${portraitMarkup(id)}</button>`;
    $('mapFocus').innerHTML=`<div class="mapPlayer">${portrait}<div>
        <b>${name(id)}</b>
        ${mine?`<small>${result(me)}</small>`:`<button data-sheet="${id}">${tr('人物紹介','Profile')} ›</button>`}</div></div>
      <dl>${numbers.map(([label,v])=>`<div><dt>${label}</dt><dd>${pct(v)}</dd></div>`).join('')}</dl>
      <p>${mine?tr('引き方を選べたのは'+stats.drawChoices+'回、山札から引いたのは'+stats.stockDiscardTurns+'回。','Draw choices · '+stats.drawChoices+'　Completed stock draws · '+stats.stockDiscardTurns+'. ')+
        (me.knock===null?tr('ノックの機会が来るまでは点線の円です。','Your dot is dashed until your first knock opportunity.'):
          tr('ノックの機会は'+stats.knockChances+'回。','Knock opportunities · '+stats.knockChances+'. '))+
        (me.win===null?tr('勝率は最初の決着後に表示します。','Finish a match to see your win rate.'):''):profiles[id][lang][1]}</p>`;
  }
  const titles=()=>({
    league:tr('ランキング戦を初期化','Reset league'),
    style:tr('プレイ傾向を初期化','Reset tendencies'),
    all:tr('すべての履歴を初期化','Reset all records')
  });
  const impact=()=>({
    league:tr('33位からやり直します。中断中の公式戦も消えます。通常対戦、代打、プレイ傾向は残ります。',
      'Start again at #33. Discard any paused league match. Keep regular matches, requests and tendencies.'),
    style:tr('5項目の集計とマップ上のあなたの位置を消します。勝敗やハイスコアは残ります。',
      'Clear all five counts and your map position. Keep match results and high scores.'),
    all:tr('全モードの戦績、リストの開放状況、ハイスコア、会話の記憶、プレイ傾向を消します。',
      'Erase results, discoveries, high scores, conversation memories and tendencies across all three modes.')
  });
  function resets(){
    return `<section class="eraseOptions">${Object.entries(titles()).map(([key,title])=>
      `<button data-erase="${key}" aria-haspopup="dialog"><b>${title} ›</b><span>${impact()[key]}</span></button>`).join('')}</section>`;
  }
  function ask(key){
    scope=key;
    const {regular:r,league:l,stats:s}=snapshot();
    const summary=[];
    if(key==='all')summary.push(tr('通常対戦　'+r.played+'人と対戦・'+r.beaten+'人に勝利','Regular · '+r.played+' met, '+r.beaten+' beaten'),
      tr('代打　'+r.revealed+'件発見・'+r.cleared+'件クリア','Requests · '+r.revealed+' found, '+r.cleared+' cleared'));
    if(key!=='style')summary.push(tr('公式戦　'+l.week+'節終了・最高'+l.best+'位','League · '+l.week+' weeks, best #'+l.best),
      ...(l.pending?[tr('進行中の公式戦も破棄されます。','The current league week will also be lost.')]:[]));
    if(key!=='league')summary.push(tr('プレイ傾向　'+s.actions+'回の操作','Tendencies · '+s.actions+' actions'));
    $('eraseTitle').textContent=titles()[key];
    $('eraseText').innerHTML=`<p>${impact()[key]}</p><div>${summary.join('<br>')}</div>
      <p>${tr('この操作は元に戻せません。','This cannot be undone.')}</p>`;
    $('cancelErase').textContent=tr('キャンセル','Cancel');
    $('doErase').textContent=key==='all'?tr('すべて消去する','Erase all'):tr('初期化する','Reset');
    if(!confirm.open)confirm.showModal();
  }
  function render(){
    const labels={map:tr('打ち筋マップ','Style map'),style:tr('プレイ傾向','Tendencies'),reset:tr('履歴の初期化','Reset records')};
    $('recordsTitle').textContent=tr('プレイ記録','Play records');
    $('recordsClose').ariaLabel=tr('閉じる','Close');
    $('recordsLang').textContent=tr('EN','日本語');
    $('recordsNav').innerHTML=Object.entries(labels).map(([k,v])=>`<button data-view="${k}" aria-pressed="${tab===k}">${v}</button>`).join('');
    $('recordsMessage').textContent='';
    content.innerHTML=tab==='reset'?resets():tab==='style'?tendencies(snapshot()):map(snapshot());
    if(tab==='map'){
      focus(selected);
      $('mapPicker').onchange=e=>focus(e.target.value);
    }
    content.scrollTop=0;
  }
  $('recordsBtn').onclick=()=>{tab='map';selected=null;render();panel.showModal();labelPlot();};
  $('recordsClose').onclick=()=>panel.close();
  $('recordsLang').onclick=changeLanguage;
  panel.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    const {view,dot,peer,sheet,erase}=button.dataset;
    if(view){tab=view;render();$('recordsNav').querySelector('[aria-pressed=true]').focus({preventScroll:true});}
    else if(sheet)sheets(sheet);
    else if(erase)ask(erase);
    else if(peer)focus(peer);
    else if(dot){
      // Cycle through overlapping bubbles on repeated taps.
      const hits=document.elementsFromPoint(event.clientX,event.clientY).filter(n=>n.dataset.dot);
      const ids=hits.map(n=>n.dataset.dot).sort();
      const current=ids.indexOf(selected);
      focus(event.detail && ids.length>1 && current>=0?ids[(current+1)%ids.length]:dot);
    }
  });
  $('cancelErase').onclick=()=>confirm.close();
  $('doErase').onclick=()=>{
    if(!confirm.open)return;
    confirm.close();
    if(!eraseRecords(scope)){
      $('recordsMessage').textContent=tr('保存先にアクセスできません。初期化を完了できませんでした。','Storage unavailable. Reset could not finish.');
      return;
    }
    if(scope!=='style')board.reset();
    if(scope!=='league')tracker.afterErase();
    if(scope==='all'){clearAttempts();room.reset();}
    selected=null;render();
    $('recordsMessage').textContent=titles()[scope]+tr('しました。',' · Done');
    $('recordsClose').focus();
  };
  return {refresh(){
    if(confirm.open && scope!=='style')ask(scope);
    if(panel.open && tab!=='reset')render();
  },update(locale){
    lang=locale;
    $('recordsBtn').textContent=tr('プレイ記録','Records');
    if(panel.open)render();
  }};
}
