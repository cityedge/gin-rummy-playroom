import { caseDeck, replayOriginal, roundSummary, policiesFor, takeSeat } from './case.mjs';
import { goalLabel, evaluateRequest, castFor } from './requests.mjs';
import { createSheets } from './sheets.mjs';
import { createRoom } from './room.mjs';
import { createFreeTable } from './free-table.mjs';
import { improvStart, improvPolicy } from './free-play.mjs';
import { createLesson, lessonStart, lessonSummary } from './lessons.mjs';
import { renderLessonNotes } from './lesson-notes.mjs';
import { createRankings } from './rankings.mjs';
import { createPlayRecords } from './play-records.mjs';
import { characterName } from '../ui/characters.mjs';
import { best } from '../core/melds.mjs';
import { createDialogue } from './dialogue.mjs';
import { callbackForRequest, matchDialogue } from './regulars.mjs';
import { createMatch, dealRound } from '../core/engine.mjs';
import { RULES } from '../core/scoring.mjs';
import { shuffle } from '../core/cards.mjs';
import { stream } from '../simulation/random.mjs';
import { policyFromDefinition, baselineV4 } from '../agents/policies.mjs';
import { ROSTER } from '../ui/roster.mjs';

const $ = id => document.getElementById(id);
function put(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text;
}

export function createDaida({ pauseUi, resumeUi, changeLanguage, showGoal, retry, leave, label, strings, tracker }) {
  const dialog = $('dialog');
  let locale = 'ja', dialogue, round, outcomes, original, handoff, tutorial;
  const tr = (ja, en) => locale === 'ja' ? ja : en;
  let request, moves, finish, attempts=new Map(), seed, opponent, memoryExchange;
  const sheets=createSheets({pauseUi,resumeUi,changeLanguage});
  const room=createRoom(selected=>{request=selected;retry();},sheets,showGoal);
  const free=createFreeTable({seat:room.seat,changeLanguage,showGoal,pauseUi,resumeUi,label});
  const board=createRankings({enter:room.seat,sheets,experience:room.experience,guide:()=>showGoal('league'),
    onSettled:()=>records.refresh()});
  const records=createPlayRecords({room,board,tracker,sheets,changeLanguage,clearAttempts:()=>attempts.clear()});
  let calls=0;
  const name = (p,lang=locale) => request.regular
    ? p?characterName(request.id,lang):lang==='ja'?'あなた':'You'
    : characterName(castFor(request)[p],lang);
  ['youName','aiName'].forEach((id,p)=>{
    $(id).onclick=()=>sheets(request.regular?request.id:castFor(request)[p]);
  });
  const wordsByLang=structuredClone(strings);
  const description=()=>request.lesson ? tr(...request.title)
    :request.length==='round'?tr(name(1)+'と一局','One round against '+name(1))
    :request.regular ? tr(name(1)+'と100点先取','First to 100 against '+name(1))
    :tr(...request.title)+'　·　'+goalLabel(request.goal,locale);
  const deck=n=>request.regular||request.free?shuffle(stream(seed,'deck',n)):caseDeck(n,request);

  function startMatch() {
    seed=request.seed??Array.from(crypto.getRandomValues(new Uint32Array(2))).join('-');
    const saved=request.active;
    const state=saved?.state??dealRound(createMatch(Math.floor(stream(seed,'dealer')()*2)),deck(1));
    opponent=policyFromDefinition(ROSTER.find(e=>e.definition.id===request.id).definition);
    dialogue=matchDialogue(request.id,request.free?{}:room.experience(request.id),label,!!request.free);
    if(request.official){
      if(saved)dialogue.history.splice(0,1,...saved.history);
      else dialogue.history[0]={round:1,ja:request.line[0],en:request.line[1]};
    }
    const rng=stream(seed,'policy','B');
    calls=saved?.rngCalls??0;
    for(let i=0;i<calls;i++)rng();
    return {state,saved,opponentRng:()=>{calls++;return rng();}};
  }

  function start() {
    $('castBtn').onclick=()=>sheets(request.regular?request.id:castFor(request)[0]);
    tutorial=request.lesson<6?createLesson(request):null;
    $('ginApp').classList.toggle('freePlay',!!request.free);
    $('ginApp').classList.toggle('guided',!!tutorial);
    $('ginApp').classList.toggle('learning',!!request.lesson);
    $('lessonNotes').hidden=!request.lesson;
    seed=request.seed;
    const replay = request.regular?startMatch():request.lesson?lessonStart(request):
      request.free==='improv'?improvStart(request):takeSeat(request);
    for (const [lang,words] of Object.entries(wordsByLang)) {
      for (const key of Object.keys(words)) strings[lang][key]=words[key].replaceAll('コンピューター',name(1,lang)).replaceAll('Computer',name(1,lang));
      strings[lang].drop=lang==='ja'?'捨てる':'Discard';
    }
    moves=0;finish=null;original=null;memoryExchange=null;
    if(!request.regular){
      opponent=tutorial?.teacher??(request.cast?improvPolicy(request,1):policiesFor(request)[1]);
      const attempt=request.free?0:attempts.get(request.id)??0;
      dialogue = tutorial??createDialogue(label,request,attempt);
      if(!request.free){
        attempts.set(request.id,attempt+1);
        memoryExchange=callbackForRequest(request,castFor(request).map(room.experience));
      }
    }
    round = replay.state.round;
    outcomes = [];
    handoff = replay.state.publicHistory;
    if(request.official && !replay.saved?.revealing && replay.state.phase==='matchEnd'){
      finish={success:replay.state.result.winner===0,scores:replay.state.scores};
    }
    if(request.official && replay.saved)dialogue.restoreRound(round,replay.state.publicHistory);
    $('history').replaceChildren();
    $('result').replaceChildren();
    $('log').parentElement.open = false;
    $('beforeSeat').open = false;
    return replay;
  }
  function startRound(number,scores) {
    round = number;
    dialogue.startRound(number,scores);
  }
  function onScore(result, scores) {
    if(finish)return;
    outcomes.push(roundSummary(round,result,scores));
    if(request.free){
      if(request.free==='improv')finish=evaluateRequest(request,result,scores,moves);
      else if(tutorial||request.length==='round'||Math.max(...scores)>=RULES.target)
        finish={success:result.winner===0,scores,draw:result.kind==='tie'};
      if(tutorial)return;
    }else if(request.official){
      if(Math.max(...scores)>=100)finish={success:result.winner===0,scores};
    }else if(request.regular){
      if(Math.max(...scores)>=RULES.target)finish=room.finishMatch(request.id,scores);
    }else{
      const evaluation=evaluateRequest(request,result,scores,moves);
      if (evaluation) finish={...evaluation,...room.finishJob(request,evaluation)};
    }
    dialogue.onScore(result,scores,finish);
  }

  function whisper(action,hand) {
    const card = action.type==='discard'?label(action.cardId):'';
    if(action.knock && best(hand.filter(c=>c!==action.cardId)).points===0) {
      return tr(`${card}を切ってジン！`,`Discard ${card} for gin!`);
    }
    if(request.table!==0 || request.reverse) {
      const what=action.type==='pass'?tr('パス','pass'):action.type==='draw'
        ? action.source==='stock'?tr('山札から１枚','draw from stock'):tr('捨て札を拾う','take the discard')
        : tr(`${card}を切って${action.knock?'ノック':'続行'}`,`discard ${card} and ${action.knock?'knock':'play on'}`);
      if(request.regular)return tr(what+'。',what+'.');
      if(request.ending)return tr(`ここは、${what}。`,`I’d ${what}.`);
      return request.table===1?tr(`私なら、${what}かねえ。`,`I’d ${what}, dear.`):tr(`私の読みは、${what}よ。`,`My call? I’d ${what}.`);
    }
    if (action.type === 'pass') return tr('俺はパス。向こうに回そう。','I’d pass. Let her decide.');
    if (action.type === 'draw') return action.source === 'stock'
      ? tr('俺なら山札から引くな。','I’d draw from the stock.')
      : tr('捨て札、俺なら拾うぞ。','I’d take that discard.');
    if (request.id==='four' && !dialogue.firstMove && action.knock) return tr(`７連勝中の俺を信じろ。${card}でノックだ。`,
      `Seven straight wins. Trust me. Discard ${card} and knock.`);
    return action.knock
      ? tr(`俺なら${card}を捨ててノックだ。`, `I’d discard ${card} and knock.`)
      : tr(`${card}を切ろう。まだ勝負は先だ。`, `I’d discard ${card} and play on.`);
  }
  function speak(hint,hand) {
    const pair = dialogue.history.at(-1);
    if(request.regular){
      put('speaker0',name(1));
      $('speaker0').className='sota';
      put('line0',pair[locale]);
      put('speaker1','');put('line1','');
    }else for (let i = 0; i < 2; i++) {
      const p = pair.yukinoFirst ? 1-i : i;
      $('speaker'+i).className = p ? 'yukino' : 'sota';
      put('speaker'+i, name(p));
      put('line'+i, pair[locale][p]);
    }
    $('asideHint').hidden = !hint;
    if (hint) put('asideHint',(request.regular||request.lesson?tr('ヒント　','Hint · '):name(0)+tr('の耳打ち　',' whispers · '))+whisper(hint,hand));
  }

  function render(view) {
    locale = view.locale;
    const { phase, human, stock, hint, selected, preview, canDrop, canKnock, busy } = view;
    put('leaveBtn',request.official?tr('中断','Pause'):tr('退席','Leave'));
    put('title',request.lesson?tr('チュートリアル','Tutorial'):request.free==='improv'?tr('即興代打','Stand-in'):
      request.free?tr('おまかせ対戦','Random match'):request.official?tr('ランキング戦','Club League'):request.regular?tr('通常対戦','Match'):tr('代打屋','The Stand-In'));
    $('restartBtn').hidden=!!request.official;
    put('speedLabel',tr('進行速度','Speed'));
    put('historyBtn',tr('会話履歴','History'));
    put('restartBtn','↺');
    $('restartBtn').title = request.lesson?tr('この課をやり直す','Restart lesson'):request.regular?tr('新しい配札で再戦','Rematch with a fresh deal'):tr('代打の場面からやり直す','Restart from the handoff');
    $('restartBtn').setAttribute('aria-label',$('restartBtn').title);
    $('youName').disabled=!!request.regular;
    $('youName').innerHTML = name(0)+(request.regular?'':tr('<span>（あなた）</span>',' <span>(you)</span>'));
    put('aiName',name(1));
    if(request.official){
      for(const [i,key] of ['youName','aiName'].entries())
        $(key).innerHTML=name(i)+'<small class="liveRank">'+tr(request.ranks[i]+'位','#'+request.ranks[i])+'</small>';
    }
    $('castBtn').textContent=tr('人物','Cast');
    for(const id of ['castBtn','youName','aiName'])$(id).title=tr('キャラクターシート','Character sheets');
    if(request.regular)$('youName').removeAttribute('title');
    const goal=request.lesson?tr(...request.title):request.length==='round'?tr('一局勝負','One round'):goalLabel(request.regular?'match':request.goal,locale);
    const moveCount=request.goal==='five'?'　'+moves+'/5':'';
    const stage=request.lesson?tr('第'+request.lesson+'課','Lesson '+request.lesson):request.free?'R'+view.round:tr('第'+view.round+'ラウンド','Round '+view.round);
    const explain=!request.regular&&!request.lesson;
    $('roundLabel').innerHTML = `<span>${request.free?tr('記録なし · ','No stats · '):''}${stage}${moveCount}</span>` +
      (explain ? `<button id="requestGoal" aria-haspopup="dialog">${goal}</button>` : `<b id="requestGoal">${goal}</b>`);
    if (explain) $('requestGoal').onclick=event=>{event.stopPropagation();showGoal(request.goal);};
    if(request.official)put('requestGoal',tr('公式戦　第'+request.week+'節','League · Week '+request.week));
    put('stockLabel',tr(`山札（残り${stock}）`, `Stock (${stock})`));
    const coach=tutorial?.coaching(view);
    if(coach?.complete)finish={success:true};
    $('hintBtn').hidden = request.lesson===1;
    put('hintBtn',request.regular||request.lesson?tr('ヒント','Hint'):tr(name(0)+'に聞く','Ask '+name(0)));
    $('hintBtn').setAttribute('aria-expanded',String(!!hint));
    speak(hint,view.hand);
    $('piles').hidden = !$('showdownPanel').hidden || !$('summary').hidden;
    $('nextBtn').hidden = busy || !['matchEnd','roundEnd'].includes(phase);
    if(request.free && finish && !busy){
      $('nextBtn').hidden=false;
      for(const id of ['hintBtn','passBtn','normalBtn','knockBtn'])$(id).hidden=true;
      $('playTable').classList.add('advanceable');
      put('nextBtn',request.lesson?tr('まとめを読む','Review lesson'):tr('結果を見る','Results'));
      put('status',freeResultTitle());
      put('substatus',request.free==='improv'?tr('本人が続けた場合と比べてみましょう。','Compare your play with the client’s.'):
        request.lesson===1?tr('組に入らない札の合計がデッドウッドです。','Loose cards count as deadwood.'):tr('この卓の結果は保存されません。','Nothing at this table is saved.'));
    }else if (human && phase === 'discard') {
      if (selected == null) {
        put('status',tr('捨てるカードを１枚選んでください。','Choose a card to discard.'));
        put('substatus',tr('同じ札をもう一度押すと捨てます。残り10点以下ならノックできます。',
          'Tap the same card again to discard. Knock with 10 deadwood or less.'));
      } else if (canDrop) {
        put('status',tr(`${label(selected)} を捨てると、デッドウッドは ${preview} 点。`,`Discarding ${label(selected)} leaves ${preview} deadwood.`));
        put('substatus',!canKnock ? tr('同じ札をもう一度押すと捨てて続行します。','Tap again to discard and continue.')
          : tr(`もう一度押すと続行。「${preview===0?'ジン！':'ノック'}」で手札を公開します。`, `Tap again to play on, or choose ${preview===0?'Gin':'Knock'} to reveal.`));
      } else {
        put('status',tr('拾ったばかりの捨て札は戻せません。','You can’t return the discard you just took.'));
        put('substatus',tr('別の札を選んでください。','Choose another card.'));
      }
    } else if (human && phase==='draw') {
      put('substatus',tr('札を１枚引いてから、捨てる札を選びます。','Draw one card, then select a discard.'));
    } else if (!busy && finish && request.official) {
      put('nextBtn',tr('今節の結果へ','Week results'));
      put('status',finish.success?tr('公式戦に勝利！','League win!'):tr('公式戦に敗北','League loss'));
      put('substatus',tr('他の15試合を行い、順位を更新します。','Play the other 15 matches and update ranks.'));
    } else if (!busy && finish) {
      put('nextBtn',tr('結果と記録','Results'));
      put('status',finish.success?(request.regular?tr('あなたの勝利！','You win!'):tr('要請クリア！','Request cleared!'))+'　'+finish.score.toLocaleString('en-US')
        :request.regular?tr(name(1)+'の勝利',name(1)+' wins'):tr('要請未達成','Goal missed'));
      put('substatus',finish.improved?tr('自己ベストを更新しました。','New high score!'):request.regular?
        tr('対戦記録を更新しました。','Match record updated.'):tr('元の対戦と結末を比べられます。','Compare with the original game.'));
    } else if (!busy && phase === 'roundEnd') {
      put('substatus',tr('テーブルを押すと次のラウンドへ進みます。','Tap the table for the next round.'));
    }
    $('ginApp').classList.toggle('hasHint',!!hint);
    document.querySelectorAll('.lesson-target').forEach(el=>el.classList.remove('lesson-target'));
    if(coach){
      if(coach.target)document.querySelectorAll(coach.target).forEach(el=>el.classList.add('lesson-target'));
      if(coach.info)put('status',tr(...coach.info));
      if(request.lesson===1&&!finish)put('substatus',tutorial.step===2?
        tr('金色の線が余り札。Ａは１点、２〜10は数字どおり、絵札は10点。','Gold lines mark loose cards. A = 1, 2–10 at face value, J/Q/K = 10.'):
        tr('緑の線が組になった札。３枚以上で１組です。','Green lines mark melds. Each needs at least three cards.'));
      if(phase==='discard'&&human){
        const a=tutorial.hint;
        if(selected===a?.cardId){
          put('substatus',a.knock?tr('札をもう一度押すと続行です。今回は宣言しましょう。','A second tap plays on. This time, make the call.'):
            tr('捨てたあとの残りは'+preview+'点です。','This leaves '+preview+' deadwood.'));
        }else if(selected===null)put('substatus',tr('札を１回押すと、捨てたあとの残り点を確認できます。','Tap once to preview the deadwood after discarding.'));
      }
    }
    if(request.lesson){
      $('playTable').classList.remove('advanceable');
      renderLessonNotes(request,view,tutorial?.step,label,!!finish);
    }
  }

  function freeResultTitle(){
    if(tutorial)return request.lesson===4&&!request.rewind?tr('アンダーカット！','Undercut!'):tr(...request.title);
    if(request.free==='improv')return finish.success?tr('代打成功','Mission complete'):tr('目標に届かず','Goal missed');
    if(finish.draw)return tr('引き分け','Draw');
    return finish.success?tr('あなたの勝利！','You win!'):tr(name(1)+'の勝利',name(1)+' wins');
  }
  function nextLabel(){
    if(request.free==='improv')return tr('次の依頼を引く','Draw another');
    if(request.regular)return tr('別の相手と遊ぶ','New opponent');
    if(request.lesson===4&&!request.rewind)return tr('同じ手で待ってみる','Rewind and wait');
    return request.lesson===6?tr('おまかせで一局','Play a random round'):tr('次の課へ','Next lesson');
  }
  function open(panel,title) {
    if (dialog.open) return;
    pauseUi();
    put('dialogTitle',title);
    put('cancelBtn',tr('対戦に戻る','Back to table'));
    $('cancelBtn').hidden=panel==='result';
    $('toRoom').hidden=panel!=='result'&&panel!=='leave';
    $('toList').hidden=$('toRoom').hidden||!!request.official;
    put('toRoom',tr('部屋へ','Room'));
    put('toList',request.free?tr('フリーテーブル','Free Table'):request.regular?tr('対戦相手リスト','Opponents'):tr('要請リスト','Request list'));
    $('freeNext').hidden=!request.free||panel!=='result';
    if(!$('freeNext').hidden)put('freeNext',nextLabel());
    $('closeBtn').setAttribute('aria-label',tr('閉じる','Close'));
    for (const id of ['journal','result','prompt']) $(id).hidden = id !== panel && !(id==='prompt' && panel==='leave');
    $('retryBtn').hidden = panel === 'journal'||panel==='leave';
    put('retryBtn',request.lesson?tr('もう一度','Try again'):request.free==='random'?tr('同じ相手と再戦','Rematch'):
      request.regular?tr('新しい配札で再戦','Rematch'):tr('同じ局面からやり直す','Replay from the handoff'));
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  function history() {
    $('beforeSeat').hidden=!!request.regular||!!request.lesson;
    put('context',description()+(request.regular?'':'　'+tr(...request.context)));
    put('scoringRule',request.regular?tr('勝利時のスコアは1,000＋最終点差×10。ヒントは何度でも無料です。',
      'Win score = 1,000 + 10 × final margin. Hints are free.'):tr('クリア時は1,000点に、交代後の得失点差×10と、捨て札が20枚より１枚少ないごとに５点を加算。助言は何度でも無料です。',
      'Clear score = 1,000 + 10 × net points after the handoff + 5 per discard under 20. Advice is always free.'));
    $('history').innerHTML = [...dialogue.history].reverse().map(pair =>
      `<article><small>${tr(`第${pair.round}ラウンド`,`Round ${pair.round}`)}</small>`+
      (request.regular?`<div><b class="sota">${name(1)}</b>${pair[locale]}</div>`:
        (pair.yukinoFirst?[1,0]:[0,1]).map(p => `<div><b class="${p?'yukino':'sota'}">${name(p)}</b>${pair[locale][p]}</div>`).join(''))+'</article>'
    ).join('');
    // Never show a stock card in the public timeline.
    const plays = handoff.filter(e=>e.type==='discard').map(e=>
      `<span>${name(e.player)} ${label(e.cardId)}</span>`);
    const pickups = handoff.filter(e=>e.type==='draw' && e.source==='discard').map(e=>
      `${name(e.player)} ${label(e.cardId)}`);
    $('beforeSeat').innerHTML = `<summary>${tr('交代までの捨て札','Discards before the handoff')}</summary>
      <p>${tr('最初の札','Upcard')}　${label(handoff[0].upcard)}</p>
      <div class="discards">${plays.join(' ')}</div>
      <p>${tr('拾った札','Pickups')}　${pickups.join(' · ')}</p>`;
    $('log').innerHTML = $('log').innerHTML.replaceAll('コンピューター',name(1)).replaceAll('Computer',name(1));
    if (!$('log').childElementCount) put('log',request.regular||request.lesson?description():tr(name(0)+'からあなたに交代。','You took over for '+name(0)+'.'));
    if(request.official)put('scoringRule',tr('公式戦は100点先取です。ヒントは何度でも無料です。','First to 100. Hints are free and unlimited.'));
    if(request.free)put('scoringRule',tr('フリーテーブルでのプレイは記録されません。','Play at the Free Table is never recorded.'));
    open('journal',tr('会話履歴','Conversation'));
  }
  function confirmRetry() {
    if(request.official)return;
    if((request.regular||request.free) && finish)return compare();
    if(request.lesson){
      put('prompt',description());
      open('prompt',tr('ここからやり直しますか？','Restart this lesson?'));
      return;
    }
    put('prompt',description()+'　'+(request.regular?tr('今の試合を中断し、０点から始めますか？','End this game and start over from zero?'):tr('交代時の局面からやり直しますか？','Restart at the handoff?')));
    open('prompt',request.regular?tr('新しい配札で再戦','Rematch'):tr('席を引き継いだ場面へ','Return to the handoff'));
  }
  function compare() {
    if(!finish)return;
    if(request.free && request.free!=='improv'){
      const text=request.lesson?tr(...lessonSummary(request,finish.success)):dialogue.history.at(-1)[locale];
      const heading=finish.scores?`${name(0)}　${finish.scores.join(' – ')}　${name(1)}`:tr('ここがポイント','Remember');
      $('result').innerHTML=`<article><h3>${heading}</h3><p>${text}</p></article>`;
      open('result',freeResultTitle());
      return;
    }
    if(request.official){
      board.complete(finish.scores);
      exit(false);
      board.open();
      return;
    }
    if(request.regular){
      const {success,score,best,wins,losses,improved}=finish;
      const [you,them]=outcomes.at(-1).scores;
      $('result').innerHTML=`<article><h3>${name(0)}　${you} – ${them}　${name(1)}</h3>
          <p>${dialogue.history.at(-1)[locale]}</p></article>
        <div class="record">${success?`<strong>SCORE　${score.toLocaleString('en-US')}${improved?tr('　新記録','　New best'):''}</strong>
          <small>1,000 ＋ (${you} − ${them}) × 10</small>`:''}
          <span>${tr('通算 '+wins+'勝 '+losses+'敗',wins+' wins · '+losses+' losses')}</span>
          <span>HIGH SCORE　${best?.toLocaleString('en-US')??'—'}</span></div>`;
      open('result',success?tr('あなたの勝利','You win'):tr(name(1)+'の勝利',name(1)+' wins'));
      return;
    }
    original ??= request.original??replayOriginal(request);
    const move = dialogue.firstMove;
    const path = (heading, rows, card, knock) => {
      const scores = rows.at(-1).scores;
      const line = tr(`${label(card)}を捨てて${knock?'ノック':'続行'}`, `Discard ${label(card)} and ${knock?'knock':'play on'}`);
      return `<article><h3>${heading} <strong>${scores.join(' – ')}</strong></h3>
        <p>${tr('最初の一手　','First move · ')}${line}</p>` + rows.map(r => {
        const kind = { knock:tr('ノック','Knock'), gin:tr('ジン','Gin'), undercut:tr('アンダーカット','Undercut'), tie:tr('引き分け','Draw'), limit:tr('５手終了','Out of turns') }[r.kind];
        const winner = r.winner==null ? '' : `${r.winner === 1 ? name(1) : heading} +${r.points}`;
        return `<div class="outcome"><span>R${r.round}　${kind}</span><span>${winner}</span></div>`;
      }).join('')+'</article>';
    };
    const win = finish.success;
    const same = move.cardId === original.first.cardId && move.knock===original.first.knock;
    if(request.free){
      const [a,b]=dialogue.history.at(-1)[locale];
      $('result').innerHTML=`<div class="record"><b>${description()}</b><span>${tr('本人が続けていたら？','What if the client had stayed?')}</span></div>`
        +path(tr('あなた','You'),outcomes,move.cardId,move.knock)
        +path(name(0),original.rounds,original.first.cardId,original.first.knock)
        +`<div class="epilogue"><b class="sota">${name(0)}</b><span>${a}</span><b class="yukino">${name(1)}</b><span>${b}</span></div>`;
      open('result',freeResultTitle());
      return;
    }
    const epilogue = request.id!=='four' ? dialogue.epilogue(win,same)[locale] : win
      ? [tr('俺が打ってたら、負けてたのか……。','I’d have lost if I’d stayed in…'),
         tr('今日いちばんの好判断ね。席を譲ったこと。','Giving up your seat was your best move all night.')]
      : same
        ? [tr('もう一回。今度は俺の言うこと、聞かなくていいから。','One more go. This time you can ignore me.'),
           tr('それ、最初に言ってあげなさいよ。','You could have said that sooner.')]
        : [tr('違う手で来るって、読んでた？','Did you know we’d play it differently?'),
           tr('いいえ。だから、もう一度やりたいの。','No. That’s why I want another game.')];
    const personal=finish.best===null?tr('要請リストから再挑戦できます。','Replay this request from your list.')
      : tr('自己ベスト　','High score　')+finish.best.toLocaleString('en-US')+(finish.improved?tr('　更新！','　New!'):'');
    const formula=tr(`基本 1,000 ＋ 得失点差 (${finish.gain} − ${finish.lost}) × 10 ＋ 速さ ${finish.speed}`,
      `Base 1,000 + net points (${finish.gain} − ${finish.lost}) × 10 + speed ${finish.speed}`);
    $('result').innerHTML = `<div class="record"><b>${description()}</b>
      ${win?`<strong>SCORE　${finish.score.toLocaleString('en-US')}</strong><small>${formula}</small>` : ''}
      <span>${personal}</span><small>${tr('捨て札','Discards')} ${finish.moves}　${tr('20手より１手早いごとに＋５','+5 for each turn under 20')}</small></div>`
      + path(tr('あなた','You'),outcomes,move.cardId,move.knock)
      + path(name(0),original.rounds,original.first.cardId,original.first.knock)
      + `<div class="epilogue"><b class="sota">${name(0)}</b><span>${epilogue[0]}</span>
        <b class="yukino">${name(1)}</b><span>${epilogue[1]}</span></div>`;
    open('result',win?tr('代打成功','You pulled it off'):tr('要請未達成','Goal missed'));
  }

  $('speed').onchange = () => document.documentElement.style.setProperty('--speed',$('speed').value);
  $('historyBtn').onclick = history;
  function dismiss() {
    dialog.close();
    resumeUi();
  }
  $('closeBtn').onclick = $('cancelBtn').onclick = dismiss;
  $('retryBtn').onclick = () => { retry(); dismiss(); };
  dialog.oncancel = event => { event.preventDefault(); dismiss(); };

  $('leaveBtn').onclick=()=>{
    if(finish) return compare();
    if(request.free){
      put('prompt',tr('この卓の進行や結果は保存されません。','This game and its results won’t be saved.'));
      open('leave',tr('席を離れますか？','Leave the table?'));
      return;
    }
    if(request.official){
      put('prompt',tr('ランキングシートから同じ試合を再開できます。','Resume this match from the standings notice.')+' '+board.notice());
      open('leave',tr('公式戦を中断しますか？','Pause league match?'));
      return;
    }
    put('prompt',request.regular?tr('試合を中断します。勝敗はつきません。再戦は新しい配札で始まります。','No win or loss will be recorded. Rematches start with a fresh deal.'):
      tr('対戦は中断されます。要請リストから交代時の局面に戻れます。','Leaving ends this attempt. Replay from the handoff in the request list.'));
    open('leave',tr('席を離れますか？','Leave the table?'));
  };
  function exit(list) {
    dialog.close();
    leave();
    if(request.free){
      $('ginApp').classList.remove('freePlay','guided','learning');
      $('lessonNotes').hidden=true;
      room.render(locale);
      if(list)free.open();
    }else room.returnTo(list?(request.regular?'rivals':'jobs'):'',locale);
    free.update(locale);
    board.update(locale);
    records.update(locale);
    request=tutorial=finish=null;
  }
  $('freeNext').onclick=()=>{
    const previous=request;
    exit(false);
    free.next(previous);
  };
  $('toRoom').onclick=()=>exit(false);
  $('toList').onclick=()=>exit(true);
  return { start, startRound, onScore, render, compare, confirmRetry,
    renderRoom(lang){locale=lang;room.render(lang);free.update(lang);board.update(lang);records.update(lang);},
    get recordsTendencies(){return !!request?.regular&&!request.free;},
    get tutorial(){return tutorial;},
    get inLesson(){return !!request?.lesson;},
    get findingMelds(){return request?.lesson===1;},
    checkpoint(snap){
      if(request?.official)board.checkpoint({...snap,rngCalls:calls,history:dialogue.history.slice(-64)});
    },
    get client(){return request.regular?baselineV4:request.cast?improvPolicy(request,0):policiesFor(request)[0];},get opponent(){return opponent;},
    deck, get finished(){return !!finish;},
    get outOfTurns(){return request.goal==='five' && moves>=5;},
    onAction(events,couldKnock) {
      if(events[0].player===0 && events[0].type==='discard') moves++;
      if(tutorial)return;
      const count=dialogue.history.length;
      dialogue.onAction(events,couldKnock);
      // Leave the handoff and tactical replies on screen. Recall a prior
      // meeting on the first quiet opponent discard, when the user can read it.
      const e=events[0];
      if(memoryExchange && e.player===1 && e.type==='discard' && !e.knock && count===dialogue.history.length){
        const [a,b,c,d,yukinoFirst]=memoryExchange;
        dialogue.history.push({round,ja:[a,b],en:[c,d],yukinoFirst});
        memoryExchange=null;
      }
    }, get speed() { return Number($('speed').value); } };
}
