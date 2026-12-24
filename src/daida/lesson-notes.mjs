import { rank, val } from '../core/cards.mjs';
import { best } from '../core/melds.mjs';
import { lessonRequest, lessonStart } from './lessons.mjs';

const $=id=>document.getElementById(id);
const byRank=(a,b)=>rank(a)-rank(b)||a-b;
const firstHand=best(lessonStart(lessonRequest(1)).state.hands[0]);
const firstSet=firstHand.groups.find(g=>g.type==='set').ids;
const firstRun=firstHand.groups.find(g=>g.type==='run').ids;
const rowCards=(cs,label)=>'<span class="sampleCards">'+cs.map(c=>{
  const value=label(c);
  return `<span class="sampleCard${/[♥♦]/.test(value)?' red':''}">${value.slice(0,-1)}<i>${value.at(-1)}</i></span>`;
}).join('')+'</span>';

export function introMarkup(locale,label){
  const t=(ja,en)=>locale==='ja'?ja:en;
  const group=(name,rule,cs,score)=>`<div><b>${name}</b><span>${rule}</span>${rowCards(cs,label)}<strong>${score}</strong></div>`;
  return `<h3>${t('手札は10枚。余った札の点を減らそう','Ten cards. Aim for fewer points left in your hand.')}</h3>
    <p>${t('２人で交互に、山札か捨て札から１枚引き、１枚捨てます。手札に<strong>組（メルド）</strong>を作ると、組に入った札はすべて<strong>０点</strong>。余った札だけを足したものが<strong>残り点</strong>です。',
      'Two players take turns drawing one card from the stock or discard pile, then discarding one. Cards in a group (a meld) count as <strong>zero</strong>. Only loose cards count toward your remaining points, called <strong>deadwood</strong>.')}</p>
    <div class="cardValues"><span>${t('Ａは１点','A = 1')}</span><span>${t('２〜10は数字どおり','2–10 = face value')}</span><span>${t('Ｊ・Ｑ・Ｋは各10点','J, Q, K = 10 each')}</span></div>
    <h4>${t('第１課の手札を数えてみよう','Count the hand from lesson 1')}</h4>
    <div class="sampleHand">
      ${group(t('セット','Set'),t('同じ数字が３〜４枚','3 or 4 of one rank'),firstSet,t('０点','0 points'))}
      ${group(t('ラン','Run'),t('同じマークの連番が３枚以上','3+ in order, same suit'),firstRun,t('０点','0 points'))}
      ${group(t('余った札','Loose cards'),t('この４枚だけを足す','Add only these four'),firstHand.deadwood,'1 + 2 + 9 + 10')}
    </div>
    <div class="sampleTotal">${t('この手の残り点','Deadwood in this hand')} <b>0 ＋ 0 ＋ 22 ＝ ${t('22点','22')}</b></div>
    <div class="introGoals">
      <p><b>${t('１局の勝ち方','Winning a round')}</b>${t('捨てたあとに<strong>残り10点以下</strong>なら「ノック」でその局を終えられます。相手より残り点が少なければ、差があなたの得点。先に宣言しても逆転されることがあります。',
        'With <strong>10 or less</strong> after discarding, you can knock to end the round. If your deadwood is lower, you score the difference. Knocking first can backfire.')}</p>
      <p><b>${t('試合の勝ち方','Winning the match')}</b>${t('たとえば自分が７点、相手が12点なら、あなたが５点獲得。局を重ねて<strong>合計100点</strong>に先に届いた人が勝ちです。',
        'For example, 7 left against 12 earns you 5 points. Play more rounds until someone reaches <strong>100 points</strong> and wins.')}</p>
    </div>`;
}

// Explain the current decision without access to the stock or the other hand.
// Details of the defender are supplied only once that hand is revealed.
export function lessonRule({lesson,rewind},v,step,complete){
  const t=(ja,en)=>v.locale==='ja'?ja:en;
  const note=(j,b,e,d)=>[t(j,e),t(b,d)];
  if(lesson===1)return [
    note('セット','下の10枚があなたの手札。同じ数字が３〜４枚で１組です。８が３枚で24点が０点に！','A set','Your hand is at the bottom. Three or four of a rank make a set. The eights cost 0 instead of 24.'),
    note('ラン','同じマークで３枚以上の連番も１組です。Ａは一番小さく、Ｋの後には続きません。','A run','At least three consecutive cards of one suit make a run. A comes before 2, never after K.'),
    note('余り札','緑の線は組に入った札。金の線だけを数えます。Ｋは10点なので、９より重い札です。','Loose cards','Green lines mark groups. Count only gold lines. A king costs 10, one more than a nine.'),
    note('デッドウッド','余った札のことです。次の課では、１枚ずつ交換してこの合計を減らします。','Deadwood','These are the cards outside your groups. Next, trade one card at a time to lower their total.')
  ][step];
  if(v.revealed){
    const r=v.revealed;
    if(r.kind==='tie')return note('引き分け','山札が残り２枚で宣言なし。どちらにも得点は入りません。','Draw','Two cards left in stock and no call. Neither player scores.');
    if(v.phase==='showdown'&&r.kind!=='gin'){
      if(lesson===4&&r.defender.laid.length)return note('７♥をレイオフ','あなたの４♥・５♥・６♥にユキノの７♥がつながりました。ユキノに残るのは５♠だけです。','Laying off 7♥','Yukino adds 7♥ to your 4♥, 5♥, 6♥. Only the 5♠ counts against her now.');
      return r.defender.laid.length
        ?note('レイオフ成功','紫の札が相手の組に付きました。その札の点を引いてから、２人の残り点を比べます。','Laying off','The purple cards fit the caller’s groups. Subtract their value before comparing deadwood.')
        :note('レイオフなし','今回は相手の組に付けられる札がありません。２人の余り札をそのまま比べます。','No layoffs','None of the loose cards fit the caller’s groups. Compare the two totals as they are.');
    }
    if(r.kind==='gin')return note('ジンの得点','余り０点で宣言すると相手は札を付けられません。相手の残り点に25点を足して獲得します。','Gin bonus','Zero deadwood prevents layoffs. The caller scores the other hand’s deadwood plus 25.');
    if(r.kind==='undercut')return note('アンダーカット','ノックを受けた側の残り点が同じか、より少なければ逆転。受けた側が点差＋25点を獲得します。','Undercut','If the defender ties or has less deadwood, the defender earns the difference plus 25.');
    return note('ノック成功','札を付けたあとも宣言した側の残り点が少なければ、差がその人の得点になります。','A winning knock','If the caller still has less deadwood after any layoffs, the caller scores the difference.');
  }
  if(v.phase==='showdown'&&!v.busy){
    if(v.showdownStep===0)return note('手札の公開','先に宣言した人から手を開きます。まずは組と余り札に分けて、残り点を確かめます。','Show the hands','The caller shows first. Separate the groups from the loose cards and count what remains.');
    if(v.gin)return note('ジン','全10枚が組になっています。相手は札を付けられず、残り点に25点のボーナスを足して獲得します。','Gin','All ten cards belong to groups. The caller scores 25 plus all of the defender’s deadwood.');
    return note('レイオフ','受けた側だけが、余った札を相手の組に付けて残り点を減らせます。計算は自動です。','Laying off','Only the defender may add loose cards to the caller’s groups. The game does this automatically.');
  }
  if(lesson===2){
    if(complete)return note('１手の流れ','１枚引いて１枚捨て、10枚に戻して交代。山札から引いた札ならすぐに捨てても構いません。','One turn','Draw one and discard one to get back to ten. You can immediately discard a stock draw.');
    if(!v.human)return step===1
      ?note('パスしたら','相手にも最初の表向きの札を取るかどうかを選ぶ権利があります。','After a pass','Your opponent gets a chance to take the first face-up card.')
      :note('相手の番','相手も１枚引いて１枚捨てます。最後に捨てた札を自分の組に使えないか見てみましょう。','Their turn','They draw and discard, too. Watch for a discard that could complete a group.');
    return [
      note('最初の１枚','ディーラーの相手が先手です。最初だけ、表向きの札を取るか、パスして相手に回します。','The upcard','The non-dealer goes first. At the start, take the face-up card or pass the choice to the dealer.'),
      note('両方パス','２人ともパスしたら、先手が裏向きの山札から１枚引きます。引くまで中身は分かりません。','Two passes','When both players pass, the first player draws from the face-down stock. The card is a surprise.'),
      note('11枚から選ぶ','ＫもＱも10点です。今回はＫを捨てます。１回押すと残り点が分かり、もう１回で確定します。','Pick a discard','K and Q both cost 10. Try K this time. Tap once to preview the total, twice to discard.'),
      note('山札か捨て札か','ここからはどちらも選べます。見えている８♣を拾えば、手札の８が３枚そろいます。','Which pile?','Now you can choose either pile. Taking the visible 8♣ completes a set of eights.'),
      note('拾った札の扱い','捨て札から拾った８♣は、すぐには戻せません。組に入らないＱを捨てて10点減らしましょう。','Keep the pickup','You can’t put the 8♣ straight back. Discard the loose queen to shed 10 points.')
    ][step];
  }
  if(lesson===6){
    if(v.phase==='opening')return note('100点先取',`上の数字が試合の得点。あなたはあと${100-v.scores[0]}点、相手はあと${100-v.scores[1]}点。自分で選んでみましょう。`,'First to 100',`Scores are above. You need ${100-v.scores[0]} more, your opponent needs ${100-v.scores[1]}. Choose your own moves.`);
    if(!v.human)return note('相手の番','捨て札から何を拾ったかに注目。近い数字や同じ数字を集めているかもしれません。','Watch the pickup','A card taken from the discard pile can suggest which ranks or runs your opponent wants.');
    if(v.phase==='draw')return v.forceStock
      ?note('両方パス','どちらも最初の札を取らなかったので、先手が山札から引きます。','Two passes','Neither player took the upcard. The first player now draws from stock.')
      :note('どちらから引く？','捨て札は見えている１枚、山札は未知の１枚です。今の組を伸ばせる札を探しましょう。','Choose a pile','Take the visible discard or try an unknown card from stock. Look for a card that extends a group.');
    if(v.canKnock)return v.preview===0
      ?note('ジンのチャンス','余りが０点になります。「ジン！」で宣言すると相手の残り点に25点が加わります。','Go for gin','This leaves no loose cards. Press Gin to score the opponent’s deadwood plus 25.')
      :note('ノックする？','10点以下なので勝負できます。相手の方が少なそうなら、そのまま捨てて続ける手もあります。','Knock now?','You can knock with 10 or less. If their hand looks strong, you can discard and play on.');
    return note('残り点を下げる','金の線が余り札です。捨てる候補を１回ずつ押して、どれが一番残り点を減らせるか比べましょう。','Lower your total','Gold lines mark loose cards. Tap different cards once to compare the totals before you discard.');
  }
  if(rewind){
    if(!step)return note('ノックを見送る','10点以下でも続けられます。今回はＫだけ捨てて、余った７♣も手放せる機会を待ちます。','Wait instead','Knocking is optional. Discard K, keep playing and look for a chance to shed the 7♣.');
    if(!v.human)return note('待つリスク','待てばジンを狙えますが、相手が先にノックするかもしれません。','The risk','Waiting gives you a chance at gin, but your opponent could knock first.');
    if(step===1)return note('ランを伸ばす','４♥・５♥・６♥の前に３♥がつながります。３枚で完成した組にも札を足せます。','Extend a run','The 3♥ fits before 4♥, 5♥, 6♥. A group can grow beyond three cards.');
  }
  if(lesson===5||rewind)return note('ジンを狙う','１枚捨てて10枚すべてが組になれば「ジン！」。残り０点にできる捨て方を探します。','Aim for gin','If all ten remaining cards belong to groups, you can go gin. Find a discard that leaves zero.');
  if(!step)return lesson===3
    ?note('ノックとは','捨てたあとの残りが10点以下なら、この局を終えて点を比べられます。まず６♥でランを作ります。','What is a knock?','At 10 or less after discarding, you can end the round and compare hands. Take 6♥ to make a run.')
    :note('同じ手でも','６♥を取ればまた７点を狙えます。相手の手が変わると、同じノックでも結果が変わります。','Same hand?','Taking 6♥ lets you aim for seven again. The same knock can play out differently against another hand.');
  return note('宣言するタイミング','Ｋ♠を１回選んだまま「ノック」を押します。もう一度Ｋ♠を押すと、通常は勝負を続けます。','When to call','Select K♠ once, then press Knock. In a normal game, tapping K♠ twice plays on.');
}

export function lessonMath(v,label){
  const t=(ja,en)=>v.locale==='ja'?ja:en;
  const pts=n=>t(n+'点',n+' pts');
  const r=v.revealed;
  if(r&&r.kind!=='tie'){
    const {knockDw:k,defDw:d}=r;
    const laid=r.defender.laid.reduce((s,c)=>s+val(c),0);
    if(v.phase==='showdown'){
      const who=p=>p?t('ユキノ','Yukino'):t('あなた','You');
      return [t('２人の残り点','Compare deadwood'),who(r.knocker)+'　'+pts(k),
        who(1-r.knocker)+'　'+(laid?(d+laid)+' − '+laid+' = ':'')+pts(d)];
    }
    const winner=r.winner?t('ユキノの得点','Yukino scores'):t('あなたの得点','You score');
    const detail=laid
      ?t('レイオフで ','Layoff · ')+(d+laid)+' → '+pts(d)
      :t('宣言側 ','Caller ')+k+t('点 ／ 相手 ',' · Defender ')+pts(d);
    const sum=r.kind==='gin'?d+' + 25':r.kind==='undercut'?k+' − '+d+' + 25':d+' − '+k;
    return [winner,detail,sum+' = '+pts(r.points)];
  }
  const preview=v.canDrop && v.selected!=null;
  const cards=preview?v.hand.filter(c=>c!==v.selected):v.hand;
  const {points,deadwood}=best(cards);
  deadwood.sort(byRank);
  const title=preview?t(label(v.selected)+' を捨てたら','After discarding '+label(v.selected)):
    t('残り点（手札'+cards.length+'枚）','Deadwood · '+cards.length+' cards');
  const detail=deadwood.length?deadwood.map(label).join(' '):t('すべての札が組に入りました','All cards in groups');
  const sum=deadwood.length>1&&deadwood.length<=5?deadwood.map(val).join(' + ')+' = ':'';
  return [title,detail,sum+pts(points)];
}

export function renderLessonNotes(request,v,step,label,complete){
  const t=(ja,en)=>v.locale==='ja'?ja:en;
  const [title,body]=lessonRule(request,v,step,complete);
  const [heading,detail,score]=lessonMath(v,label);
  const put=(id,s)=>{if($(id).textContent!==s)$(id).textContent=s;};
  put('ruleHeading',title);put('ruleBody',body);
  put('lessonBasics',t('基本を確認','Basics'));
  put('mathHeading',heading);put('mathDetail',detail);put('mathTotal',score);
  if(v.busy)return;
  if(complete){
    put('status',t('「まとめを読む」で復習しましょう','Choose Review lesson to recap'));
    put('substatus',t('まとめを読んだら、次の練習に進めます。','Continue or replay from the review screen.'));
  }else if(v.phase==='showdown'){
    const [ja,en]=[['宣言した手を見る','Show caller'],['もう一方の手を見る','Show defender'],['得点を見る','Show score']][v.showdownStep];
    put('advanceBtn',t(ja,en));
    put('substatus',t('説明を読んだら、ボタンで進みます。','Use the button to continue when ready.'));
  }else if(v.phase==='roundEnd'){
    put('substatus',t('次の局も合計点を引き継ぎます。','Your scores carry over to the next round.'));
  }
}
