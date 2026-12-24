import { goalLabel } from '../daida/requests.mjs';

const book = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14"/></svg>';

function guideContent(lang, club) {
  const t = (ja,en) => lang === 'ja' ? ja : en;
  const row = (title,body) => `<div><dt>${title}</dt><dd>${body}</dd></div>`;
  const cards = (s) => `<span class="guide-cards">${s.split(' ').map(c =>
    `<span class="${/[♥♦]/.test(c)?'red':''}">${c}</span>`).join('')}</span>`;
  const examples = `<div class="guide-examples">
    <div>${cards('8♣ 8♦ 8♥')}<strong>${t('セット','Set')}</strong>${t('同じ数字を3枚か4枚','3 or 4 of a rank')}</div>
    <div>${cards('4♥ 5♥ 6♥')}<strong>${t('ラン','Run')}</strong>${t('同じマークの連番を3枚以上','3+ in sequence, one suit')}</div>
    </div>`;
  const undercut = t(
    '<strong>相手がノックしたとき</strong>、あなたの残り点がレイオフ後に<strong>相手と同じか、それより少なければ</strong>あなたの勝ちです。点差に加えて25点を獲得します。',
    'When <strong>your opponent knocks</strong>, form your melds and lay off any cards you can. If your deadwood is <strong>equal to or lower than theirs</strong>, you win 25 points plus the difference.');
  const counterExample = t(
    '相手が7点でノック。あなたが5点なら、25 ＋ 2 で<strong>あなたに27点</strong>。7点同士でもあなたに25点です。',
    'They knock with 7. If you have 5 left, you earn <strong>25 + 2 = 27 points</strong>. A 7–7 tie still gives you 25.');
  const layoff = t(
    '通常のノックを受けた側は、余った札を相手の組につなげられます。相手の 4♥・5♥・6♥ に自分の 7♥ を付ければ、自分の残りが7点減ります。ゲームが自動で計算します。',
    'After a normal knock, the defender may add unmatched cards to the knocker’s melds. Adding your 7♥ to their 4♥, 5♥, 6♥ cuts your deadwood by 7. The game does this automatically.');
  const values = t(
    'Aは1点、2〜10は数字どおり、J・Q・Kは各10点。Aは最小で、A・2・3は作れますが、Q・K・Aにはできません。',
    'Aces count 1, number cards their value and J, Q, K each count 10. Aces are low. A–2–3 works, Q–K–A does not.');
  const basics = () => `
    ${club?`<p class="guide-note">${t('初めてなら、部屋の右にある<strong>フリーテーブル</strong>へ。チュートリアルで札を動かしながら学べます。おまかせ対戦と即興代打も含め、この卓のプレイは記録されません。','New here? Open the <strong>Free Table</strong> on the right in the lounge. Try the hands-on tutorial, a random match or an impromptu request. Nothing at that table is recorded.')}</p>`:''}
    <h3>${t('組を作って、余った札を減らそう','Make melds and lower your deadwood')}</h3>
    <p>${t('2人でジョーカーを除く52枚を使い、手札は10枚ずつ。通常の対戦は何ラウンドか戦って、先に<strong>100点</strong>に届けば勝ちです。',
      'Two players get 10 cards each from a 52-card deck without jokers. In a full match, the first to reach <strong>100 points</strong> over one or more rounds wins.')}</p>
    ${examples}
    <p>${t('この2種類の組を<strong>メルド</strong>と呼びます。1枚の札を2組で兼用することはできません。余った札が<strong>デッドウッド</strong>です。',
      'Both are <strong>melds</strong>. Each card can belong to one meld only. Unmatched cards are your <strong>deadwood</strong>.')} ${values}</p>
    <h3>${t('自分の番にすること','On your turn')}</h3>
    <ol>
    <li>${t('開幕はディーラーの相手から順に、最初の表向きの札を取るかパスします。両者がパスしたら先手が山札から引きます。',
            'At the start, the non-dealer may take the first face-up card or pass. The dealer gets the same choice after a pass. If both pass, the non-dealer draws from stock.')}</li>
    <li>${t('通常は山札か捨て札の一番上から1枚引きます。捨て札から拾った札だけは、その手番には捨てられません。',
            'Normally, draw one card from the stock or the top of the discard pile. Only a card taken from the discard pile cannot be discarded immediately.')}</li>
    <li>${t('捨てる札を1回押すと、捨てた後の残り点が分かります。<strong>同じ札をもう一度押す</strong>と捨てて続行。別の札を押せば選び直せます。',
            'Select a discard to preview your remaining points. <strong>Tap it again</strong> to discard and play on, or pick a different card.')}</li>
    <li>${t('この局を終えたいときは、札を選んだまま、残り<strong>10点以下なら「ノック」</strong>、<strong>0点なら「ジン！」</strong>を押します。公開と得点の演出は卓を押すと進みます。',
            'To end the round, select a discard and press <strong>Knock at 10 or less</strong> or <strong>Gin at zero</strong>. Tap the table to advance through the reveal and scoring.')}</li>
    </ol>
    ${club?`<p class="guide-note">${t('代打はすでに1枚引いた状態です。まず11枚から捨てる札を選びましょう。目標を押すと、達成条件を確認できます。','As a stand-in you start with 11 cards. Choose a discard first. Tap the goal to see exactly what counts.')}</p>`:''}`;
  const scoring = () => `
    <h3>${t('残り点を比べる','Compare deadwood')}</h3>
    <p>${t('組に入らない札の合計が残り点です。A♣ と 6♦ が余れば7点。ゲームが自動で一番少なくなる組み方を探します。',
      'Add up the unmatched cards. A♣ and 6♦ leave 7 points. The game finds a layout with minimum deadwood for you.')}</p>
    <dl>
    ${row(t('レイオフ','Layoff'),layoff)}
    ${row(t('ノック成功','Successful knock'),t('レイオフ後にノックした人の残り点が少なければ、点差を獲得。あなたが7点でノックして相手が12点なら、あなたに5点です。',
       'If the knocker has less deadwood after layoffs, they earn the difference. Knock with 7 against 12 and you score 5.'))}
    ${row(t('アンダーカット','Undercut'),undercut+' '+counterExample)}
    ${row(t('ジン','Gin'),t('残り0点で宣言。相手はレイオフできません。宣言した人が25点と相手の残り点を獲得。相手の残りが12点なら37点です。',
       'Declare with zero deadwood. No layoffs are allowed. Score 25 plus your opponent’s deadwood, so 12 left gives you 37.'))}
    ${row(t('引き分けと次の局','Draws and the next deal'),t('山札が残り2枚になった手番で宣言せずに捨てると、両者とも無得点です。次のディーラーは勝者。引き分けなら交代しません。100点に届いた後の追加ボーナスはありません。',
       'If the stock reaches two cards and the player discards without knocking or going gin, neither scores. The winner deals next. The dealer stays after a draw. No extra bonus is added at 100.'))}
    </dl>`;
  const terms = () => `
    <dl>
    ${row(t('アンダーカット','Undercut'),undercut)}
    ${row(t('レイオフ','Layoff'),layoff)}
    ${row(t('ノック','Knock'),t('1枚捨てた後の残りが10点以下のときに、この局を終える宣言。相手の残り点次第で逆転されます。','A declaration ending the round with 10 or less deadwood after discarding. You can still lose to an undercut.'))}
    ${row(t('ジン','Gin'),t('10枚すべてが組に入り、残り0点で上がること。相手の残りに25点を加えて獲得します。','Ending the round with all ten cards in melds. You earn 25 plus your opponent’s deadwood.'))}
    ${row(t('デッドウッド／未完成札','Deadwood'),t('組に入らない札、またはその合計点。少ないほど有利です。','Unmatched cards or their total value. Lower is better.')+' '+values)}
    ${row(t('メルド／セット／ラン','Meld, set, run'),t('完成した組のこと。セットは同じ数字を3〜4枚、ランは同じマークの連番を3枚以上。','A meld is a set of 3 or 4 cards of one rank or a run of 3 or more consecutive cards of one suit.'))}
    ${row(t('山札／捨て札','Stock and discard pile'),t('山札は裏向き、捨て札は表向き。ドローは1枚引くこと。PICKは引いた札、DISCARDは捨てる札の目印です。','The stock is face down and the discard pile face up. Drawing means taking a card. PICK marks a draw and DISCARD marks the card being thrown away.'))}
    ${row(t('ディーラー／パス','Dealer and pass'),t('札を配る側がディーラーで、相手が先手です。パスは開幕の表向きの札を見送ることです。','The dealer gives out the cards and the other player goes first. Passing means declining the opening face-up card.'))}
    ${row(t('局／ラウンド／試合','Round and match'),t('配札から決着か引き分けまでが1局（1ラウンド）。通常はどちらかが合計100点に達するまでが1試合です。','A round lasts from the deal to a win or draw. A full match lasts until one player reaches 100 points.'))}
    </dl>`;
  const goals = goal => {
    const key = goal.startsWith('points') ? 'points' : goal;
    const explanations = {
      undercut: [t('アンダーカットを決めるには','How to undercut'),
        undercut, counterExample,
        t('自分からノックすると、この目標は達成できません。相手のジンにもアンダーカットはできません。','You cannot complete this goal by knocking yourself or against an opponent who goes gin.')],
      gin: [t('ジンを決めるには','How to go gin'),
        t('捨てる札を1回押して、残り10枚がすべて組になり、残り点が0になるのを確認。「ジン！」を押して、この局で上がりましょう。','Select a discard that leaves all ten cards in melds and zero deadwood. Press Gin to go out this round.'),
        t('捨て札から拾ったばかりの札は捨てられません。別の札を選びましょう。','You cannot immediately discard the card you took from the discard pile. Pick a different card.')],
      match: [t('先に100点に届く','Be first to 100'),
        t('交代前からの合計点で競います。どちらかが100点に届くまで次の局に進みます。','Your client’s previous points count. Play as many rounds as needed until someone reaches 100.')],
      round: [t('今の局で点を取る','Win the current round'),
        t('ノック成功、ジン、アンダーカットのどれでも構いません。合計点で負けていても、この局で得点すれば成功です。引き分けは失敗です。','Score this round by knocking successfully, going gin or undercutting. You can still be behind in the match. A draw does not count.')],
      five: [t('5枚目の捨て札までが勝負','Win within five discards'),
        t('交代後にあなたが1枚捨てると1手。5手目を受けて相手がノックし、あなたがアンダーカットしても成功です。','Each discard of yours after taking over counts as one move. Undercutting a knock on the opponent’s reply to your fifth discard also counts.')],
      points: [t('この局だけの得点で勝負','Only this round counts'),
        t('表示された点数以上をこの局だけで獲得してください。ノック成功の点差、ジンやアンダーカットの25点ボーナスも含みます。交代前の合計点は含めません。','Earn at least the stated number of points this round. A successful knock or a 25-point gin or undercut bonus counts. Earlier rounds do not.')]
    };
    const [heading,first,...more] = explanations[key];
    const target = key==='points' && goal!=='points' ? goalLabel(goal,lang) : heading;
    return `<h3>${target}</h3><p>${first}</p>${more.map(line=>`<p class="guide-note">${line}</p>`).join('')}
      ${key==='undercut'?`<h4>${t('ノックとレイオフ','Knocking and laying off')}</h4>
        <p>${t('組に入らない札の合計が10点以下になると、ノックしてこの局を終えられます。残り0点で上がるのがジンです。',
          'A player may knock to end the round with at most 10 points in unmatched cards. Ending with zero is called gin.')}</p><p>${layoff}</p>`:''}
      <h4>${t('代打の目標一覧','All request goals')}</h4>
      <div class="guide-links">${['undercut','gin','round','match','five','points'].map(g=>
        `<button data-goal="${g}" aria-pressed="${g===key}">${g==='points'?t('この局で指定点以上','Score a set amount'):goalLabel(g,lang)}</button>`).join('')}</div>
      <p>${t('代打では11枚から捨てる札を選びます。100点先取以外は、引き継いだ局で決着します。依頼人への相談は何度でも無料です。',
        'Start by choosing a discard from 11 cards. Only first-to-100 requests continue beyond the current round. Ask your client for free hints as often as you like.')}</p>`;
  };
  return {
    basics: [t('遊び方','Basics'),basics],
    score: [t('得点','Scoring'),scoring],
    terms: [t('用語解説','Glossary'),terms],
    ...(club ? { goals: [t('代打の目標','Goals'),goals],
      league:[t('公式戦','League'),()=>`
        <h3>${t('33位からクラブの頂点へ','From 33rd to the top')}</h3>
        <p>${t('あなたと常連32人の公式戦です。毎節、順位の近い3人のうち1人に挑戦します。候補はこの節が終わるまで変わりません。','Compete with all 32 regulars. Choose one of three nearby rivals each week. Offers stay until the week ends.')}</p>
        <p>${t('通常対戦と同じ100点先取。ヒントは何度でも無料です。中断したら、部屋のランキングシートから同じ試合を再開できます。','First to 100 with unlimited free hints. Resume a paused match from the notice in the lounge.')}</p>
        <h3>${t('ポイントのしくみ','League points')}</h3>
        <p>${t('1試合を終えると、ほかの30人も15試合を行い、1人は休みます。休みは回数の少ない人を優先し、ポイントはそのままです。','After your match, 30 other players play 15 matches. One rival sits out with unchanged points. Those with fewer byes have priority.')}</p>
        <p>${t('対戦者はまず1,000ポイントとの差が5％縮まり、勝てば＋30、負ければ−30。さらに上位相手なら順位差だけ加点、下位なら減点します（最大5）。候補欄はすべて込みの増減です。','Each participant moves 5% closer to 1,000, then gains 30 for a win or loses 30 for a loss. Add one per place against a higher rival or subtract one per place against a lower rival, capped at five. Offers show the net change.')}</p>
        <p>${t('同点なら初期順位順。AI戦が2,000操作で未決着の場合は5％の調整だけです。通常対戦や代打の結果は影響しません。初めて首位に立った後も防衛記録に挑戦できます。','Initial order breaks ties. After 2,000 actions an unresolved AI match applies only the 5% adjustment. Regular games and requests leave rankings alone. Reach #1 and try to defend it!')}</p>`]
    } : {})
  };
}

export function createPlayGuide({club, getLocale, pause}) {
  const dialog = document.createElement('dialog');
  dialog.id = 'playGuide';
  dialog.setAttribute('aria-labelledby','guideTitle');
  dialog.innerHTML = `<div class="guide-head">${book}<h2 id="guideTitle"></h2>
    <button id="guideClose" autofocus>×</button></div>
    <div class="guide-pages"></div>
    <div id="guideText" tabindex="0"></div>`;
  document.body.append(dialog);
  const pages = dialog.querySelector('.guide-pages'), text = dialog.querySelector('#guideText');
  let content, resume, currentGoal, fromTableGoal;
  function show(section) {
    for (const page of pages.children) page.setAttribute('aria-pressed',String(page.dataset.page===section));
    text.innerHTML = content[section][1](currentGoal);
    text.scrollTop = 0;
  }
  function open(goal) {
    if (dialog.open) return;
    const lang = getLocale();
    fromTableGoal = document.activeElement?.id === 'requestGoal';
    resume = pause();
    dialog.lang = lang;
    dialog.querySelector('#guideTitle').textContent = lang==='ja'?'プレイガイド':'Play guide';
    dialog.querySelector('#guideClose').ariaLabel = lang==='ja'?'閉じる':'Close';
    content = guideContent(lang,club);
    currentGoal = goal && goal!=='league'?goal:'undercut';
    pages.innerHTML = Object.entries(content).map(([key,[label]]) =>
      `<button data-page="${key}" aria-controls="guideText">${label}</button>`).join('');
    show(goal==='league'?'league':goal?'goals':'basics');
    dialog.showModal();
  }
  function close() {
    dialog.close();
    resume?.();
    // Resuming the table redraws the round label, including its goal button.
    if (fromTableGoal) document.querySelector('button#requestGoal')?.focus({preventScroll:true});
    resume = null;
  }
  dialog.oncancel = e => { e.preventDefault(); close(); };
  dialog.querySelector('#guideClose').onclick = close;
  pages.onclick = e => { if (e.target.dataset.page) show(e.target.dataset.page); };
  text.onclick = e => {
    if (!e.target.dataset.goal) return;
    currentGoal = e.target.dataset.goal;
    show('goals');
    text.focus({preventScroll:true});
  };
  for (const id of ['langBtn','leagueLanguage','pickerLanguage']) {
    const anchor = document.getElementById(id);
    if (!anchor) continue;
    const trigger = document.createElement('button');
    trigger.id = id==='langBtn'?'guideBtn':id.replace('Language','Guide');
    trigger.className = 'guide-open' + (club?'':' ui-btn');
    trigger.setAttribute('aria-haspopup','dialog');
    trigger.innerHTML = `${book}<span class="ja">プレイガイド</span><span class="en">Play guide</span>`;
    trigger.onclick = event => { event.stopPropagation(); open(); };
    anchor.before(trigger);
  }
  return open;
}
