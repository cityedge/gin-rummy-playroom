// Each exchange is atomic. Routine moves leave the last exchange on screen.
// The only private signal is whether Sota could knock with his own hand.
// Yukino's lines respond to visible actions or to what Sota actually says.
import { pairDialogue } from './banter.mjs';
export function createDialogue(label,request,attempt=0) {
  if(request && request.id!=='four')return pairDialogue(request,attempt,label);
  const history = [], used = new Set();
  let round = 9, waits = 0, turn = 0, last = -1, firstMove = null;
  const say = (jaS, jaY, enS, enY, yukinoFirst = false) => {
    history.push({ round, ja: [jaS, jaY], en: [enS, enY], yukinoFirst });
    last = turn;
  };
  const once = (key, ...lines) => {
    if (used.has(key)) return;
    used.add(key);
    say(...lines);
  };
  if(attempt%3===1)say('もう一回。今度はどうする？','ソウタの声、大きいわよ。','One more. What’s the plan?','I can hear you, Sota.');
  else if(attempt%3===2)say('４点だけでいいんだ。頼む！','その４点が難しいのよね。','Just four. Please!','Those four are the hard part.');
  else say('あと４点。頼む、代わってくれ。','最後だけ、人に任せるの？',
      'Four more points. Take my seat?','Leaving the last four to someone else?');

  function startRound(number) {
    round = number;
    waits = 0;
    turn = last = 0;
    if (number === 10 && history.at(-1).round === 9 && lastScore === 96) {
      say('さっきの４点、遠くなった気がする。','必要な点は変わってないわよ。',
          'Those four points feel farther away.','Still only four. I checked.');
    } else if (number === 10) {
      say('あとちょっとが長いんだよな。','待ってる間にお茶でもどう？',
        'The last stretch takes forever.','Tea while you wait?');
    } else {
      once('late','なあ、俺の席、まだ空いてる？','立ってる方が落ち着くんでしょ。',
          'Is my seat still free?','You pace better standing up.');
    }
  }

  function onAction(events, couldKnock) {
    const [e, declaration] = events;
    const me = e.player === 0;
    const card = e.cardId == null ? '' : label(e.cardId);
    if (e.type === 'pass') {
      if (!me) once('pass','じゃあ、いらないんだな？','パス。理由は聞かないでね。',
        'So you don’t want it?','Pass. Don’t ask me why.',true);
      return;
    }
    if (e.type === 'draw') {
      if (e.source !== 'discard' || turn - last < 1) return;
      if (!me) once('hers','……返してって言ったら？',`その${card}、いただくわ。`,
        'Any chance we can get it back?',`I’ll take that ${card}.`,true);
      else once('ours','くれるってさ。いいのか？','あら。そんなに欲しかった？',
        'A gift? What’s the catch?','Oh, you wanted that one?',true);
      return;
    }
    if (e.type !== 'discard') return;
    const opening = !firstMove;
    if (me) {
      firstMove ??= e;
      turn++;
    }
    if (e.knock) {
      if (declaration.gin) {
        if (me && waits >= 2) say('これを待ってたのかよ！','……よく我慢したわね。',
          'So THAT’S what we waited for!','That took some nerve.');
        else if (me) say('ジン！　俺も言ってみたかった！','言ったのはあなたじゃないわ。',
          'Gin! Always wanted to say that!','It wasn’t your call, Sota.');
        else say('待った。今なんて言った？','ジン。もう一度言おうか？',
          'Wait. What did you just say?','Gin. Want to hear it again?');
      } else if (!me) say('こっちが言うはずだったのに。','ノック。先に言ったわよ。',
        'That was supposed to be our line.','Knock. Beat you to it.',true);
      else if (opening && e.cardId === 17) say('だよな！　俺もそこでノックだ。','二人がかりで、同じ答え？',
        'Yes! I’d knock right there too.','It took two of you to decide?');
      else if (opening) say('えっ、それを切ってノック？','顔に出てるわよ、ソウタ。',
        'You’d knock with THAT discard?','Your face, Sota. A dead giveaway.');
      else if (waits) say('よし、今度こそ。開けてくれ。','待った甲斐、あったかしら。',
        'All right. Let’s see them.','Was it worth the wait?');
      else say('頼む。ちょっとでいいんだ。','ちょっと、ね。じゃあ見せて。',
        'Just a few points. Please.','Just a few? Let’s see.');
    } else if (me && couldKnock) {
      waits++;
      if (opening && e.cardId !== 17) say('そこから切る？　ノックもなし？','そんなにしゃべると手が読めるわよ。',
        'You’d throw THAT and play on?','Keep talking. I’ll know every card.');
      else if (waits === 1) once('wait','えっ、ノックしないの？','その人に任せたんでしょう？',
        'What? We’re not knocking?','You did give up your seat.');
      else if (waits === 2) once('twice','俺ならもう２回ノックしてるぞ。','だから席を譲ったのね。',
        'I’d have knocked twice by now.','So that’s why you needed a stand-in.');
      else if (waits >= 3) once('quiet','……今のは、黙って見てたぞ。','黙ってるって、そういうこと？',
        'See? I kept my mouth shut.','Is that what you call it?');
    } else if (turn - last >= 2) {
      if (e.drewThenDiscarded && me) once('toss','今の、見た瞬間に捨てたな。','未練がないのはいいことよ。',
        'Straight from the deck to the pile.','I admire a clean break.');
      else if (turn >= 6) once('pace','座ってる時より緊張するな……。','隣で足を揺らすの、やめてくれる？',
        'Watching’s worse than playing.','Could you stop bouncing your knee?');
      else if (!me && e.drawSource === 'discard') once('trade',`代わりに${card}か……。`,'お釣りはそれでいい？',
        `So we get the ${card} back…`,'Will that do for change?');
    }
  }

  let lastScore = 96;
  function onScore({ kind, winner, points, knockDw, defDw }, scores) {
    lastScore = scores[0];
    if (kind === 'tie') say('山が尽きた……。','また配り直しね。', 'Out of cards…','Let’s deal again.');
    else if (winner === 0 && scores[0] >= 100) {
      if (kind === 'gin' && waits >= 2) say('待つだけで、こんなに違うのか。','ソウタ、次は自分で待てる？',
        'All that, just for waiting?','Next time, can you wait on your own?');
      else if (kind === 'undercut') say('ユキノのノックで勝っちまった！','……席、代わって正解だったわね。',
        'Her knock won it for us!','Good call giving up that seat.');
      else say('やった！　俺たちの勝ちだ！','「俺たち」って、いつから？',
        'We did it! We won!','Since when was there a “we”?');
    } else if (winner === 1 && scores[1] >= 100) {
      if (scores[0] === 96) say('あと４点、だったんだぜ……。','ええ。ずっと、あと４点だった。',
        'We only needed four…','Yes. Four, the whole time.');
      else say('もうすぐそこだったのに……。','またその席で会いましょう。',
        'So close. Still out of reach.','See you across the table again.');
    } else if (kind === 'undercut' && winner === 1) {
      if (knockDw === defDw) say('同点で、そっちに25点！？','先にノックしたのはそっちよ。',
        'A tie, and YOU get 25?!','You knocked. I only had to tie.');
      else say(`${defDw}点しか残ってないのかよ！`,`ええ。${points}点、ごちそうさま。`,
        `Only ${defDw} deadwood?!`,`Thank you for the ${points} points.`);
    } else if (winner === 0) say('まだ届かないのか……！','最後の１点まで、お付き合いするわ。',
      'Still short…!','I’ll stay for every last point.');
    else say('まだこっちにも手はあるぞ。','その口より、手を動かしたら？',
      'We’re still in this.','Save some breath for the next hand.');
  }

  return { history, startRound, onAction, onScore, get firstMove() { return firstMove; } };
}
