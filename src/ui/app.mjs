import {rank,suit} from '../core/cards.mjs';
import {best} from '../core/melds.mjs';
import {dealRound,applyAction,legalActions,sameAction,observe} from '../core/engine.mjs';
import {createTendencyTracker} from './tendency-storage.mjs';
import {chooseHint} from '../agents/hint.mjs';
import {createDaida} from '../daida/table.mjs';
import {createPlayGuide} from './play-guide.mjs';


const $=id=>document.getElementById(id);const R=['','A','2','3','4','5','6','7','8','9','10','J','Q','K'],S=['♠','♥','♦','♣'];
const L={ja:{you:'あなた',ai:'コンピューター',new:'新しい対戦',round:'ラウンド',to100:'100点先取',cards:'枚',stock:'山札',discard:'捨て札',dw:'デッドウッド',meld:'メルド',unmatched:'未完成札',action:'操作',sort:'手札の並べ順',rank:'数字順',suit:'マーク順',logs:'対戦ログ',pass:'パス',drop:'1枚捨てる',knock:'ノック',gin:'ジン！',next:'次のラウンドへ',again:'もう一度対戦',opening:'表向きの捨て札を取るか、パスしてください。',draw:'山札または捨て札をクリックして1枚取ってください。',forceStock:'両者がパスしました。山札から1枚取ってください。',select:'捨てるカードを1枚選択してください。',aiThinking:'コンピューターが考えています…',roundOver:'ラウンドが終了しました。',matchOver:'対戦終了！',hintDraw:'山札の中身は非公開です。',hintSelect:'選択中のカードを捨てた場合の点数を表示します。',hintOpening:'最初の表向きカードは、双方パスできます。',hintOver:'次のラウンドに進めます。',hintMatch:'新しい対戦で再開します。',selected:'捨てた後のデッドウッド',noSelect:'カードを選択',dealer:'ディーラー',tie:'引き分け（山札残り2枚）',winner:'勝者',points:'獲得点',knockDw:'ノック側',defDw:'相手側（レイオフ後）',laid:'レイオフ',resultGin:'ジン',resultKnock:'ノック成功',resultUndercut:'アンダーカット',youWin:'あなたの勝利',aiWin:'コンピューターの勝利',matchWin:'100点到達・勝利',illegal:'直前に捨て札から拾ったカードは捨てられません。',foot:'ルール：52枚／各10枚／ノックは残り10点以下／ジン+25点／アンダーカット+25点／100点先取。相手の手札は終局時のみ公開。',matchReset:'対戦を最初からやり直しますか？',hintDouble:'1回クリックで選択、同じカードをもう1回クリックで捨てます。',hintSelected:'同じカードをもう一度クリックで捨てる。',show0:'ノック宣言',show1:'ノック側のメルド',show2:'相手側のメルドとレイオフ',show3:'判定・得点',showIntro:'がノックしました。手札を順番に公開します。',showGinIntro:'がジンを宣言しました。手札を順番に公開します。',showKnocker:'ノックした側',showDefender:'ノックされた側',showLayoffNone:'レイオフなし',showNoLayoffGin:'ジンではレイオフできません',showRemaining:'未完成札',showMelds:'メルド',showDeadwood:'デッドウッド',showAward:'獲得得点',showWinner:'勝者',advance:'▶ 次の演出へ',showAuto:'数秒後に自動で進みます。クリックで先送りも可能です。',showReveal:'メルドを確認し、未完成札の点数を計算します。',showDefReveal:'相手がメルドを作り、必要に応じてレイオフします。',showResult:'点数を比較して、このラウンドの勝者が決まりました。'},en:{you:'You',ai:'Computer',new:'New match',round:'Round',to100:'First to 100',cards:'cards',stock:'Stock',discard:'Discard',dw:'Deadwood',meld:'Meld',unmatched:'Unmatched',action:'Your move',sort:'Sort hand',rank:'By rank',suit:'By suit',logs:'Match log',pass:'Pass',drop:'Discard',knock:'Knock',gin:'Gin!',next:'Next round',again:'Play again',opening:'Take the face-up card or pass.',draw:'Draw one card from stock or discard.',forceStock:'Both passed. Draw from stock.',select:'Select one card to discard.',aiThinking:'Computer is thinking…',roundOver:'Round complete.',matchOver:'Match over!',hintDraw:'The stock is hidden information.',hintSelect:'Deadwood preview is shown for the selected discard.',hintOpening:'Either player may pass on the opening upcard.',hintOver:'Continue to the next round.',hintMatch:'Start a new match to play again.',selected:'Deadwood after discarding',noSelect:'Select a card',dealer:'Dealer',tie:'Draw (stock down to two)',winner:'Winner',points:'Points scored',knockDw:'Knocker',defDw:'Opponent (after layoff)',laid:'Laid off',resultGin:'Gin',resultKnock:'Knock',resultUndercut:'Undercut',youWin:'You win',aiWin:'Computer wins',matchWin:'Reached 100 · Winner',illegal:'You cannot discard the upcard you just picked up.',foot:'Rules: 52 cards / 10 each / knock at 10 deadwood or less / gin +25 / undercut +25 / first to 100. Opponent hand shown only at round end.',matchReset:'Start a new match?',hintDouble:'Click once to select, then click the same card to discard.',hintSelected:'Click the same card again to discard.',show0:'Knock declared',show1:'Knocker melds',show2:'Defender melds & layoffs',show3:'Scoring',showIntro:' knocked. Revealing both hands in order.',showGinIntro:' declared Gin. Revealing both hands in order.',showKnocker:'Knocker',showDefender:'Defender',showLayoffNone:'No layoffs',showNoLayoffGin:'Layoffs not allowed after Gin',showRemaining:'Unmelded',showMelds:'Melds',showDeadwood:'Deadwood',showAward:'Points awarded',showWinner:'Winner',advance:'▶ Next reveal',showAuto:'Advances automatically. Click to advance sooner.',showReveal:'Check the melds and count the unmelded cards.',showDefReveal:'Defender forms melds and lays off when allowed.',showResult:'Comparing deadwood determines the round winner.'}};
Object.assign(L.ja,{aiPass:'コンピューターはパス',aiTaking:'コンピューターがカードを引きます',aiSending:'引いたカードを手札に入れています',aiDiscarding:'コンピューターがカードを捨てます',aiDiscarded:'コンピューターが捨てました',fieldAdvance:'フィールドをクリック／タップして次へ',fieldNext:'フィールドをクリックして次のラウンドへ',fieldAgain:'クリックして新しい対戦へ',aiFromStock:'山札から',aiFromDiscard:'捨て札から'});
Object.assign(L.en,{aiPass:'Computer passes',aiTaking:'Computer draws',aiSending:'The picked card moves into the hand',aiDiscarding:'Computer discards',aiDiscarded:'Computer discarded',fieldAdvance:'Click or tap the table to continue',fieldNext:'Click the table for the next round',fieldAgain:'Click the table for a new match',aiFromStock:'From stock',aiFromDiscard:'From discard'});
let locale='ja',sortMode='rank',game=null,epoch=0;const t=k=>L[locale][k];const label=c=>R[rank(c)]+S[suit(c)];
function addLog(ja,en){game.logs.unshift({ja,en});game.logs.length=Math.min(game.logs.length,18);}
// v4 presentation state is intentionally distinct from engine state.
let engineState, policy, policyRng, pendingFinal, displayedHint=null;
const tendencyTracker=createTendencyTracker(undefined,true);
const daida=createDaida({
 pauseUi,resumeUi,changeLanguage,tracker:tendencyTracker,showGoal:goal=>openGuide(goal),
 retry:newMatch,label,strings:L,
 leave:()=>{epoch++;clearUiTimer('ai');clearUiTimer('show');game=null;displayedHint=null;resumeUi();}
});
// Pause the existing animation callbacks, preserving their remaining delays.
const uiTimers = new Map();let paused=false;
function clearUiTimer(kind){const timer=uiTimers.get(kind);if(timer)clearTimeout(timer.handle);uiTimers.delete(kind);}
function queueUiTimer(kind,callback,delay){clearUiTimer(kind);const timer={callback,remaining:delay/(daida.speed??1),handle:null,due:0};uiTimers.set(kind,timer);if(!paused)armTimer(kind,timer);}
function armTimer(kind,timer){timer.due=performance.now()+timer.remaining;timer.handle=setTimeout(()=>{uiTimers.delete(kind);timer.callback();},timer.remaining);}
function pauseUi(){if(paused)return;paused=true;for(const timer of uiTimers.values()){clearTimeout(timer.handle);timer.handle=null;timer.remaining=Math.max(0,timer.due-performance.now());}$('aiFocus').hidden=true;}
function resumeUi(){paused=false;for(const [kind,timer] of uiTimers)if(timer.handle===null)armTimer(kind,timer);render();}
function changeLanguage(){locale=locale==='ja'?'en':'ja';document.documentElement.lang=locale;if(!game)daida.renderRoom(locale);else render();}
const openGuide=createPlayGuide({club:true,getLocale:()=>locale,pause:()=>{
 if (paused || !game) return;
 pauseUi();
 return resumeUi;
}});
function checkpoint(){
 daida.checkpoint({state:engineState,revealing:game.phase==='showdown',showdownStep:game.showdownStep,previousDealer:game.dealer});
}
function finishMatch(){daida.compare();}
function showHint(){
 if(game.aiBusy||game.current!==0||!['opening','draw','discard'].includes(game.phase))return;
 displayedHint??=daida.tutorial?.hint??chooseHint(daida.client,observe(engineState,0),legalActions(engineState,0));
 render();
}
function resetPresentation() {
 game.drawnCard=null;game.drawSource=null;game.selected=null;game.showdownStep=0;
 game.aiBusy=false;game.aiCue=null;
}
function syncGame() { Object.assign(game,engineState); }
function deal() {
 epoch++;clearUiTimer('ai');clearUiTimer('show');
 engineState=dealRound(engineState,daida.deck(engineState.round+1));
 syncGame();resetPresentation();pendingFinal=null;displayedHint=null;
 daida.startRound(game.round,game.scores);
 checkpoint();
 addLog(`ラウンド${game.round}開始。最初のカードは${label(game.discard.at(-1))}。`,`Round ${game.round} begins. Upcard: ${label(game.discard.at(-1))}.`);
 render();scheduleAI();
}
function newMatch(){
 epoch++;clearUiTimer('ai');clearUiTimer('show');
 const replay=daida.start();
 policy=daida.opponent;policyRng=replay.opponentRng;engineState=replay.state;
 game={logs:[]};syncGame();resetPresentation();pendingFinal=null;displayedHint=null;
 game.drawnCard=game.lastDraw?.cardId??null;game.drawSource=game.lastDraw?.source??null;
 if(replay.saved?.revealing){
  pendingFinal={scores:engineState.scores,dealer:engineState.dealer,phase:engineState.phase};
  game.phase='showdown';game.scores=[...engineState.scores];game.scores[engineState.result.winner]-=engineState.result.points;
  game.dealer=replay.saved.previousDealer;game.showdownStep=replay.saved.showdownStep;
 }
 checkpoint();render();scheduleAI();scheduleShowdown();
}
function play(action) {
 const legal=legalActions(engineState);
 if(!legal.some(a=>sameAction(a,action)))return null;
 if(engineState.current===0 && daida.tutorial && !daida.tutorial.accept(action)){render();return null;}
 const humanObservation=engineState.current===0?observe(engineState,0):null;
 const previousScores=game.scores,previousDealer=game.dealer;
 const outcome=applyAction(engineState,engineState.current,action);
 if(humanObservation && daida.recordsTendencies)tendencyTracker.record(humanObservation,legal,action,outcome.publicEvents);
 daida.onAction(outcome.publicEvents, humanObservation && legal.some(a=>a.knock));
 engineState=outcome.state;syncGame();displayedHint=null;
 if(game.result?.kind==='tie')daida.onScore(game.result,game.scores);
 if(daida.outOfTurns && game.phase==='draw' && game.current===0){
  // End only the timed request after the opponent's reply. No artificial v4 score.
  game.phase='roundEnd';
  daida.onScore({kind:'limit',winner:null,points:0},game.scores);
 }
 if(action.type==='discard'&&action.knock){
  pendingFinal={scores:engineState.scores,dealer:engineState.dealer,phase:engineState.phase};
  game.scores=previousScores;game.dealer=previousDealer;game.phase='showdown';game.showdownStep=0;
 }
 checkpoint();return outcome;
}
function pass(){if(game.aiBusy||game.phase!=='opening'||game.current!==0)return;addLog('あなたは最初の捨て札をパスしました。','You passed on the upcard.');passInternal();}
function passInternal(){
 if(!play({type:'pass'}))return;
 if(game.forceStock)addLog('双方パス。先手が山札を引きます。','Both passed. Non-dealer draws from stock.');
 render();scheduleAI();
}
function draw(from){if(game.aiBusy||game.current!==0||!['draw','opening'].includes(game.phase))return;drawInternal(from);}
function drawInternal(from){
 const p=game.current,outcome=play({type:'draw',source:from});
 if(!outcome)return;
 const c=outcome.events.find(e=>e.type==='draw').cardId;
 if(from==='stock')addLog(p===0?'あなたは山札から1枚取りました。':'コンピューターが山札から1枚取りました。',p===0?'You drew from stock.':'Computer drew from stock.');
 else addLog(`${p===0?'あなた':'コンピューター'}が捨て札 ${label(c)} を取りました。`,`${p===0?'You':'Computer'} picked up ${label(c)}.`);
 game.drawnCard=p===0?c:null;game.drawSource=p===0?from:null;game.selected=null;
 render();scheduleAI();return c;
}
function discardInternal(c,knock){
 const p=game.current;
 if(!play({type:'discard',cardId:c,knock}))return;
 game.drawnCard=null;game.drawSource=null;game.selected=null;
 addLog(`${p===0?'あなた':'コンピューター'}が ${label(c)} を捨てました${knock?'（ノック）':''}。`,`${p===0?'You':'Computer'} discarded ${label(c)}${knock?' (knock)':''}.`);
 if(game.result?.kind==='tie')addLog('山札が残り2枚となったため、このラウンドは引き分けです。','Stock reached two cards; round is a draw.');
 render();scheduleShowdown();scheduleAI();
}
function chooseAi(){return policy.chooseAction(observe(engineState,1),legalActions(engineState,1),policyRng);}

function selectCard(c){
 if(daida.tutorial?.tap(c)){render();return;}
 if(game.current!==0||game.phase!=='discard')return;
 if(game.selected===c){if(c!==game.lastPickup)discardInternal(c,false);return;}
 game.selected=c;render();
}
function scheduleShowdown(){
 clearUiTimer('show');
 if(game.phase!=='showdown'||game.aiBusy)return;
 const ticket=epoch,step=game.showdownStep;
 if(daida.inLesson)return;
 queueUiTimer('show',()=>{if(ticket===epoch&&game.phase==='showdown'&&game.showdownStep===step)advanceShowdown();},[1350,3400,4200][step]);
}
function advanceShowdown(){
 if(game.phase!=='showdown'||game.aiBusy)return;
 clearUiTimer('show');game.showdownStep++;
 if(game.showdownStep>=3){
  const r=game.result;Object.assign(game,pendingFinal);pendingFinal=null;
  daida.onScore(r,game.scores);
  const ja=r.kind==='gin'?'ジン':r.kind==='undercut'?'アンダーカット':'ノック成功';
  const en=r.kind==='gin'?'Gin':r.kind==='undercut'?'Undercut':'Knock';
  addLog(`${ja}。${r.winner===0?'あなた':'コンピューター'}に${r.points}点！`,`${en}. ${r.winner===0?'You':'Computer'} score ${r.points} points!`);
 }
 checkpoint();render();scheduleShowdown();
}
function chipGroup(cards,clazz=''){return `<span class="meld-chip ${clazz}">${cards.map(label).join(' ')}</span>`;}
function meldRows(groups,unmatched,laid){
 const groupHtml=groups.length?groups.map(g=>chipGroup(g.ids)).join(''):'—';
 let s=`<div class="meld-line"><span class="label">${t('showMelds')}</span><span class="meld-list">${groupHtml}</span></div>`;
 s+=`<div class="meld-line"><span class="label">${t('showRemaining')}</span><span class="meld-list">${unmatched.length?chipGroup(unmatched,'dead'):'—'}</span></div>`;
 if(laid!==null)s+=`<div class="meld-line"><span class="label">${t('laid')}</span><span class="meld-list">${laid.length?chipGroup(laid,'laid'):'—'}</span></div>`;
 return s;
}
function renderShowdown(){
 const p=$('showdownPanel'),r=game.result,revealing=game.phase==='showdown',finalStage=['roundEnd','matchEnd'].includes(game.phase)&&r&&r.kind!=='tie';
 if(!r||r.kind==='tie'||game.aiBusy||(!revealing&&!finalStage)){p.hidden=true;p.innerHTML='';return;}
 p.hidden=false;
 const step=finalStage?3:game.showdownStep;
 p.classList.toggle('declaration',step===0);
 const st=step===0?t('show0'):step===1?t('show1'):step===2?t('show2'):t('show3');
 const dots=Array.from({length:4},(_,i)=>`<i class="${i<=step?'on':''}"></i>`).join('');
 let body='';
 const who=r.knocker===0?t('you'):t('ai');
 const foe=r.knocker===0?t('ai'):t('you');
 const m0=r.knockerLayout,d0=r.defender;
 if(step===0){
  const call=r.kind==='gin'?'GIN!':'KNOCK!';
  const title=locale==='ja'?(r.kind==='gin'?'ジン！':'ノック！'):call;
  body=`<div class="stage-title impact">${title}</div><div class="stage-sub">${who}${t(r.kind==='gin'?'showGinIntro':'showIntro')}</div><div class="stage-narration">${daida.inLesson?'':t('showAuto')}</div>`;
 }else if(step===1){
  body=`<div class="stage-title">${t('show1')} · ${who}</div><div class="stage-sub">${t('showReveal')}</div>${meldRows(m0.groups,m0.deadwood,null)}<div class="stage-score"><small>${t('showKnocker')} · ${t('showDeadwood')}</small><b>${r.knockDw} ${locale==='ja'?'点':'pts'}</b></div>`;
 }else if(step===2){
  const note=r.kind==='gin'?t('showNoLayoffGin'):t('showDefReveal');
  body=`<div class="stage-title">${t('show2')} · ${foe}</div><div class="stage-sub">${note}</div>${meldRows(d0.groups,d0.deadwood,r.kind==='gin'?null:d0.laid)}<div class="stage-score"><small>${t('showDefender')} · ${t('showDeadwood')}</small><b>${r.defDw} ${locale==='ja'?'点':'pts'}</b></div><div class="stage-divider"></div><div class="stage-narration">${t('showKnocker')}: ${r.knockDw} ／ ${t('showDefender')}: ${r.defDw}</div>`;
 }else{
  const winner=r.winner===0?t('you'):t('ai');
  const kind=t(r.kind==='gin'?'resultGin':r.kind==='undercut'?'resultUndercut':'resultKnock');
  const formula=r.kind==='gin'?`25 + ${r.defDw}`:r.kind==='undercut'?`25 + ${r.knockDw} − ${r.defDw}`:`${r.defDw} − ${r.knockDw}`;
  body=`<div class="stage-title">${kind} · ${t('showWinner')}: ${winner}</div><div class="stage-sub">${t('showResult')}</div><div class="stage-narration">${t('showKnocker')}: ${r.knockDw} ／ ${t('showDefender')}: ${r.defDw}</div><div class="award"><div><b>${winner}</b><div class="caption">${t('showAward')}</div></div><div class="value">+${r.points} ${locale==='ja'?'点':'pts'}</div></div><div class="formula">${formula} = ${r.points}</div>`;
 }
 p.innerHTML=`<div class="stage-meta"><span>SHOWDOWN · ${st}</span><span class="stage-dots">${dots}</span></div>${body}`;
}
function afterAi(ms,callback){
 clearUiTimer('ai');
 const ticket=epoch;
 queueUiTimer('ai',()=>{if(ticket!==epoch||!game||!game.aiBusy)return;callback();},ms);
}
function aiPass(){
 game.aiBusy=true;game.aiCue={kind:'pass'};
 render();
 afterAi(850,()=>{
  addLog('コンピューターは最初の捨て札をパスしました。','Computer passed on the upcard.');
  game.aiCue=null;game.aiBusy=false;
  passInternal();
 });
}
function aiDraw(from){
 // Step 1: mark the actual source pile for half a second.
 game.aiBusy=true;game.aiCue={kind:'pick',target:'source',source:from,card:null};
 render();
 afterAi(520,()=>{
  // Step 2: draw the card and MOVE the same PICK frame from the pile into the hand.
  const picked=drawInternal(from);
  game.aiCue={kind:'pick',target:'hand',source:from,card:picked};
  render();
  afterAi(740,()=>{
   // Step 3: identify the exact card to be discarded before removing it.
   // The opponent cards stay in their original order for position comparison.
   const action=chooseAi();
   const discard=action.cardId,knock=action.knock;
   game.aiCue={kind:'discard',target:'hand',source:from,card:discard};
   render();
   afterAi(590,()=>{
    // Step 4: move the DISCARD frame from this exact hand position to the pile.
    game.aiCue={kind:'discard',target:'discard',source:from,card:discard};
    discardInternal(discard,knock);
    render();
    afterAi(600,()=>{
     game.aiCue=null;game.aiBusy=false;
     render();scheduleShowdown();scheduleAI();
    });
   });
  });
 });
}
function aiMove(){
 if(!game||daida.finished||game.aiBusy||game.current!==1||!['opening','draw','discard'].includes(game.phase))return;
 if(game.phase==='opening'){
  const action=chooseAi();if(action.type==='draw')aiDraw(action.source);else aiPass();
 }else if(game.phase==='draw'){
  aiDraw(chooseAi().source);
 }else{
  // Compatibility with test hooks that may put the AI directly into discard phase.
  const action=chooseAi();
   const discard=action.cardId,knock=action.knock;
  game.aiBusy=true;game.aiCue={kind:'discard',target:'hand',card:discard};render();
  afterAi(590,()=>{
   game.aiCue={kind:'discard',target:'discard',card:discard};
   discardInternal(discard,knock);
   afterAi(600,()=>{game.aiCue=null;game.aiBusy=false;render();scheduleShowdown();scheduleAI();});
  });
 }
}
function scheduleAI(){
 clearUiTimer('ai');
 if(!game||daida.finished||game.aiBusy||game.current!==1||!['opening','draw','discard'].includes(game.phase))return;
 const ticket=epoch;
 queueUiTimer('ai',()=>{if(ticket===epoch)aiMove();},460);
}
function displayAiCue(){
 if(paused||!game){$('aiFocus').hidden=true;return;}
 const cue=game.aiCue,focus=$('aiFocus'),pass=$('aiPassBanner');
 pass.hidden=!(game.aiBusy&&cue&&cue.kind==='pass');
 if(!pass.hidden)pass.innerHTML=locale==='ja'?'パス<small>PASS</small>':'PASS<small>PASS</small>';
 if(!game.aiBusy||!cue||cue.kind==='pass'){
  focus.hidden=true;return;
 }
 let target=null;
 if(cue.target==='source')target=$(cue.source==='stock'?'stockBtn':'discardBtn').querySelector('.card');
 else if(cue.target==='hand')target=$('oppCards').children[game.hands[1].indexOf(cue.card)];
 else if(cue.target==='discard')target=$('discardBtn').querySelector('.card');
 if(!target){focus.hidden=true;return;}
 const rect=target.getBoundingClientRect();
 const firstAppearance=focus.hidden;
 focus.className='ai-focus'+(cue.kind==='discard'?' discard':'');
 $('aiFocusLabel').textContent=cue.kind==='discard'?'DISCARD':'PICK';
 if(firstAppearance)focus.style.transition='none';
 focus.hidden=false;
 focus.style.left=(rect.left-3)+'px';focus.style.top=(rect.top-3)+'px';
 focus.style.width=(rect.width+6)+'px';focus.style.height=(rect.height+6)+'px';
 if(firstAppearance){void focus.offsetWidth;focus.style.transition='';}
}
function cardHtml(c,selected=false,highlight=null,small=false,laid=null){
 let clazz=suit(c)===1||suit(c)===2?'red':'black';
 let m=laid&&laid.has(c)?' laid':highlight&&highlight.has(c)?' meld':'',d=highlight&&!highlight.has(c)&&!(laid&&laid.has(c))?' deadwood':'';
 return `<span class="card ${clazz}${selected?' selectable':''}${m}${d}" data-card="${c}"><span class="edge">${R[rank(c)]}<span class="mini-suit">${S[suit(c)]}</span></span><span class="big-suit">${S[suit(c)]}</span></span>`;
}
function backHtml(aiCard=null){return '<span class="card back"'+(aiCard===null?'':' data-ai-card="'+aiCard+'"')+'></span>';}
function sortCards(cs){return [...cs].sort((a,b)=>sortMode==='rank'?rank(a)-rank(b)||suit(a)-suit(b):suit(a)-suit(b)||rank(a)-rank(b));}
function setText(id,value){const node=$(id);if(node)node.textContent=value;}
function render(){
 if(!game)return;
 const r=game.result,done=['roundEnd','matchEnd'].includes(game.phase),showing=game.phase==='showdown',atShow=showing||done&&r&&r.kind!=='tie',step=done?3:game.showdownStep;
 const human=game.current===0&&!showing&&!done&&!game.aiBusy&&!daida.finished;
 setText('youScore',game.scores[0]);setText('aiScore',game.scores[1]);
 $('roundLabel').innerHTML=`${t('round').toUpperCase()} ${game.round}<br>${t('to100')}`;
 setText('restartBtn',t('new'));setText('stockLabel',t('stock'));setText('discardLabel',t('discard'));
 setText('stockCount',game.stock.length+' '+t('cards'));setText('discardCount',game.discard.length+' '+t('cards'));
 setText('oppInfo',game.hands[1].length+' '+t('cards'));setText('handCount',game.hands[0].length+' '+t('cards')+(game.dealer===0?' · '+t('dealer'):''));
 setText('actionHeading',t('action'));setText('sortTitle',t('sort'));setText('sortRank',t('rank'));
 setText('sortSuit',t('suit'));setText('logHeading',t('logs'));setText('passBtn',t('pass'));
 setText('normalBtn',t('drop'));setText('foot',t('foot'));setText('langBtn',locale==='ja'?'EN':'日本語');
 $('sortRank').classList.toggle('active',sortMode==='rank');$('sortSuit').classList.toggle('active',sortMode==='suit');
 const me=sortCards(game.hands[0]),natural=best(game.hands[0]);
 const showMe=atShow&&!game.aiBusy&&step>=(r.knocker===0?1:2),showOpp=atShow&&!game.aiBusy&&step>=(r.knocker===1?1:2);
 const myGroups=showMe?(r.knocker===0?r.knockerLayout.groups:r.defender.groups):natural.groups;
 const myLaid=showMe&&r.knocker===1?new Set(r.defender.laid):new Set();
 const myMatched=new Set(myGroups.flatMap(g=>g.ids));
 const canSelect=human&&(game.phase==='discard'||daida.findingMelds);
 $('myCards').innerHTML=me.map(c=>{
  const isDrawn=canSelect&&c===game.drawnCard;
  const eligible=canSelect;
  const card=cardHtml(c,false,myMatched,false,myLaid);
  if(!eligible)return card;
  const cls=`card-slot pickable${game.selected===c?' selected':''}${isDrawn?' drawn':''}`;
  return `<button type="button" class="${cls}" data-card="${c}" data-badge="${isDrawn?'PICK':''}" aria-label="${label(c)}">${card}</button>`;
 }).join('');
 $('myCards').querySelectorAll('.card-slot').forEach(node=>node.addEventListener('click',()=>selectCard(+node.dataset.card)));
 const oppGroups=showOpp?(r.knocker===1?r.knockerLayout.groups:r.defender.groups):[];
 const oppLaid=showOpp&&r.knocker===0?new Set(r.defender.laid):new Set();
 const oppMatched=showOpp?new Set(oppGroups.flatMap(g=>g.ids)):null;
 $('oppCards').innerHTML=showOpp?sortCards(game.hands[1]).map(c=>cardHtml(c,false,oppMatched,false,oppLaid)).join(''):game.hands[1].map(c=>{
  // The discarded upcard is public information; showing it while the PICK marker
  // reaches the computer hand does not reveal any hidden information.
  const known=game.aiBusy&&game.aiCue?.kind==='pick'&&game.aiCue.target==='hand'&&game.aiCue.source==='discard'&&game.aiCue.card===c;
  return known?cardHtml(c).replace('data-card=',`data-ai-card="${c}" data-card=`):backHtml();
 }).join('');
 const preview=human&&game.phase==='discard'&&game.selected!==null?best(game.hands[0].filter(c=>c!==game.selected)).points:null;
 setText('deadwood',t('dw')+' '+natural.points+(preview!==null?' → '+preview:'')+' '+(locale==='ja'?'点':'pts'));
 $('legend').innerHTML=locale==='ja'?'<span class="green">●</span> メルド　<span class="gold">●</span> 未完成札　<span style="color:#c3a3ff">●</span> レイオフ':'<span class="green">●</span> Meld　<span class="gold">●</span> Deadwood　<span style="color:#c3a3ff">●</span> Layoff';
 const stockAvailable=human&&game.phase==='draw'&&game.stock.length>2;
 const discardAvailable=human&&!daida.findingMelds&&(game.phase==='opening'||game.phase==='draw'&&!game.forceStock);
 $('stockBtn').disabled=!stockAvailable;$('discardBtn').disabled=!discardAvailable;
 $('stockBtn').classList.toggle('available',stockAvailable);$('discardBtn').classList.toggle('available',discardAvailable);
 $('stockBtn').innerHTML=game.stock.length?backHtml():'—';$('discardBtn').innerHTML=game.discard.length?cardHtml(game.discard.at(-1)):'—';
 let status='',hint='',tableText='';
 if(game.aiBusy&&game.aiCue){
  const cue=game.aiCue;
  if(cue.kind==='pass'){status=t('aiPass');hint=t('hintOpening');tableText=locale==='ja'?'パス':'PASS';}
  else if(cue.kind==='pick'){status=t(cue.target==='source'?'aiTaking':'aiSending');hint=t(cue.source==='stock'?'aiFromStock':'aiFromDiscard');tableText='PICK';}
  else{status=t(cue.target==='hand'?'aiDiscarding':'aiDiscarded');hint=locale==='ja'?'選んだ位置に注目してください':'Watch the selected card position';tableText='DISCARD';}
 }else if(showing){
  const title=step===0?'show0':step===1?'show1':'show2';
  status=t(title);hint=t('showAuto');tableText=t('fieldAdvance');
 }else if(done){
  status=t(game.phase==='matchEnd'?'matchOver':'roundOver');
  hint=t(game.phase==='matchEnd'?'hintMatch':'hintOver');tableText=t(game.phase==='matchEnd'?'fieldAgain':'fieldNext');
 }else if(!human){status=t('aiThinking');hint=game.phase==='opening'?t('hintOpening'):'';tableText='…';}
 else if(game.phase==='opening'){status=t('opening');hint=t('hintOpening');tableText=locale==='ja'?'最初の表向きカード':'Opening upcard';}
 else if(game.phase==='draw'){status=t(game.forceStock?'forceStock':'draw');hint=t('hintDraw');tableText=locale==='ja'?'どちらから引く？':'Choose draw pile';}
 else{
  status=t('select');
  hint=game.selected!==null&&game.selected===game.lastPickup?t('illegal'):preview===null?t('hintDouble'):`${t('selected')}: ${preview} ${locale==='ja'?'点':'pts'}。${t('hintSelected')}`;
  tableText=locale==='ja'?'同じ札を2回押して捨てる':'Click the same card twice';
 }
 setText('status',status);setText('substatus',hint);setText('tableMsg',tableText);
 $('hintBtn').disabled=!human;
 const canDrop=human&&game.phase==='discard'&&game.selected!==null&&game.selected!==game.lastPickup;
 const canKnock=canDrop&&preview<=10;
 $('passBtn').hidden=!(human&&game.phase==='opening'&&(!daida.tutorial||daida.tutorial.hint?.type==='pass'));
 $('normalBtn').hidden=!(human&&game.phase==='discard');$('normalBtn').disabled=!canDrop;
 $('knockBtn').hidden=!(human&&game.phase==='discard');$('knockBtn').disabled=!canKnock;
 setText('knockBtn',canKnock&&preview===0?t('gin'):t('knock'));
 $('advanceBtn').hidden=!showing||game.aiBusy;setText('advanceBtn',t('advance'));
 $('nextBtn').hidden=!done;setText('nextBtn',game.phase==='matchEnd'?t('again'):t('next'));
 $('summary').hidden=!(done&&r&&r.kind==='tie');
 if(done&&r&&r.kind==='tie')$('summary').innerHTML=`<strong>${t('tie')}</strong>`;
 renderShowdown();
 $('playTable').classList.toggle('advanceable',!game.aiBusy&&(showing||done));
 daida.render({locale,round:game.round,phase:game.phase,showdownStep:game.showdownStep,human,preview,canDrop,canKnock,
  scores:game.scores,forceStock:game.forceStock,gin:r?.kind==='gin',
  revealed:!game.aiBusy&&(done||showing&&step>=2)?r:null,
  selected:game.selected,stock:game.stock.length,hint:displayedHint,hand:game.hands[0],busy:game.aiBusy});
 displayAiCue();
 $('log').innerHTML=game.logs.map(x=>`<div class="entry">${locale==='ja'?x.ja:x.en}</div>`).join('');
}
let pickVisibleBeforeClick=false;
$('ginApp').addEventListener('click',()=>{
 pickVisibleBeforeClick=!!game&&game.current===0&&game.phase==='discard'&&game.drawnCard!==null;
},true);
$('ginApp').addEventListener('click',()=>{
 if(!pickVisibleBeforeClick||!game||game.drawnCard===null)return;
 game.drawnCard=null;
 game.drawSource=null;
 render();
});
$('langBtn').addEventListener('click',changeLanguage);
$('hintBtn').addEventListener('click',showHint);
$('restartBtn').addEventListener('click',()=>daida.confirmRetry());
$('sortRank').addEventListener('click',()=>{sortMode='rank';render();});
$('sortSuit').addEventListener('click',()=>{sortMode='suit';render();});
$('stockBtn').addEventListener('click',()=>draw('stock'));
$('discardBtn').addEventListener('click',()=>draw('discard'));
$('passBtn').addEventListener('click',pass);
$('normalBtn').addEventListener('click',()=>{if(game.selected!=null)discardInternal(game.selected,false);});
$('knockBtn').addEventListener('click',()=>{if(game.selected!=null)discardInternal(game.selected,true);});
// Lessons have dedicated controls so reading the notes never advances the hand.
$('playTable').addEventListener('click',()=>{
 if(!game||game.aiBusy||daida.inLesson)return;
 if(game.phase==='showdown')advanceShowdown();
 else if(daida.finished)finishMatch();
 else if(game.phase==='roundEnd')deal();
 else if(game.phase==='matchEnd')finishMatch();
},true);
$('advanceBtn').addEventListener('click',advanceShowdown);
$('nextBtn').addEventListener('click',()=>game.phase==='matchEnd'||daida.finished?finishMatch():deal());
window.addEventListener('resize',displayAiCue);
window.addEventListener('scroll',displayAiCue,{passive:true});
daida.renderRoom(locale);
if(new URLSearchParams(location.search).has('test')){
 window.__ginTest={hint:()=>displayedHint,engine:()=>engineState,game:()=>game};
}
