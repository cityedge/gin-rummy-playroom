import { storyLines, pickupLine } from './voices.mjs';

// The optional fifth item
// puts the opponent first. Braces are filled from public events or revealed scores.
const chiyo = {
  retry:[
    ['今度は隣で見てるだけよ。','それ、さっきも聞いたよ。','I’ll just watch this time.','You said that last time.'],
    ['レンちゃん、もうひと勝負。','今度こそ「ちゃん」なしで！','One more, little Ren.','You can drop the “little”!']
  ],
  mine:[
    ['あら、{c}。気が利くじゃない。','プレゼントのつもりじゃ……。','How sweet of you. A {c}.','It wasn’t a gift…'],
    ['もらえる物はもらっとくの。','その{c}、そんなにいい札？','Never turn down a freebie.','Is that {c} really so good?',true]
  ],
  theirs:[
    ['お礼はどうしたの？','その{c}、もらうね。','What’s the magic word?','I’ll take that {c}.',true],
    ['{c}は大事にしておくれ。','返す気はないよ。','Take good care of my {c}.','You’re not getting it back.']
  ],
  toss:[
    ['あらま、右から左。','せめて絵柄くらい見たら？','In one hand, out the other.','Did you even look at it?'],
    ['欲しい札は、なかなかねえ。','その{c}、もう捨てるんだ。','Good cards take their time.','Done with the {c} already?',true]
  ],
  wait:[
    ['あら、まだ遊んでくれるの？','もう帰る準備してたのに。','Oh, we get to play a bit longer?','I was packing up.'],
    ['急かさないで。今いい所よ。','まだ決めないの？','Hush. This is the good part.','Still thinking?',true]
  ],
  again:[['二度も待てるなんて立派ね。','俺、待つの苦手なんだよな。','So patient. Twice now.','I hate waiting.']],
  trap:[['レンちゃん、言いたいことは？','その誘い方がもう怪しいよ。','Something to declare, Ren?','That smile is suspicious.']],
  pace:[['お茶のおかわり、いる？','落ち着きすぎだって！','Another cup of tea?','How are you so calm?']],
  knock:[
    ['さあ、指を折って数えましょ。','それくらい暗算でいけるよ。','Let’s count on our fingers.','I can do that in my head.'],
    ['ノックの音、聞こえたかい？','さすがに聞こえてるって！','Did you hear the knock?','I’m right here!']
  ],
  opponent:[['その言葉、待ってたわ。','ノック！　開けてみようか。','Just what I wanted to hear.','Knock! Let’s see them.',true]],
  gin:[['あらまあ、きれいなジン。','一枚くらい残してよ。','What a lovely gin.','Leave one card for me!']],
  theirGin:[['あら。出番がなかったわね。','ジン！　これならどう？','No room for me, I see.','Gin! How about that?',true]],
  counter:[['お先にどうぞ、って言ったろ？','それでニコニコしてたのか！','I did say “after you”.','So THAT was the smile!']],
  win:[
    ['{n}点。お小遣いにしちゃ上等。','俺の財布じゃないよね？','{n} points. Nice pocket money.','Not out of my pocket, right?'],
    ['いい腕だねえ、うちの代打は。','次、俺が頼んでもいい？','My stand-in has quite a touch.','Can I borrow them next?']
  ],
  loss:[
    ['やるねえ、レンちゃん。','勝った時くらいレンって呼んで。','Well played, little Ren.','Just Ren when I win, please.'],
    ['おや、{n}点も持っていくの。','手加減するなって言ったろ？','Taking all {n} points?','You said not to go easy.']
  ],
  miss:[['勝ったけど、頼みがまだだねえ。','注文の多いお客さんだなあ。','A win, but not what I asked for.','You’re one picky customer.']],
  clearEnd:[['今度はお茶でも飲みにおいで。','俺も行く。勝ち方、聞きたいし。','Come by for tea next time.','Me too. I want a lesson.']],
  failEnd:[['次はどの札から切ろうかね。','もう次の話！？','What should we discard next time?','Next time already?!']]
};

const tsubaki = {
  retry:[
    ['席はそのまま。もう一度よ。','椅子が温まってきたぞ。','Same seats. Again.','My chair’s nice and warm.'],
    ['前の手、覚えてる？','俺の顔しか見てなかったろ。','Remember the last hand?','You only watched my face.']
  ],
  mine:[
    ['その{c}、いただいておくわ。','捨てた途端に惜しくなるな。','We’ll take the {c}.','Now I want it back.'],
    ['迷いのない手は好きよ。','{c}、即決か。','I like a decisive hand.','No doubts about that {c}?',true]
  ],
  theirs:[
    ['その{c}、似合ってるわ。','何だ、褒めても何も出んぞ。','That {c} suits you.','Flattery gets you nowhere.'],
    ['顔に出てるわよ。','ちょうど欲しかった、{c}だ。','I could tell.','Just the {c} I wanted.',true]
  ],
  toss:[
    ['さよなら、{c}。','ずいぶん短い付き合いだな。','Goodbye, {c}.','That was a short friendship.'],
    ['縁がなかった。それだけよ。','引いてすぐ捨てるのか。','It wasn’t meant to be.','Straight back out?',true]
  ],
  wait:[
    ['決められる時ほど、一拍置くの。','その一拍、こっちは助かるぜ。','A little pause before the finish.','I’ll take the extra turn.'],
    ['そのまま。まだ急がないで。','おい、俺も待たせるのか？','Steady. No hurry yet.','You plan to keep me waiting?']
  ],
  again:[['もう一度待つのね。いいわ。','こっちが焦ってきたぜ。','Waiting again? Good.','Now I’m getting nervous.']],
  pace:[['ダイゴ、時計を見すぎよ。','閉店の時間が気になるんでな。','Eyes on the table, Daigo.','I’m watching the clock.']],
  bell:[['次が五手目。そろそろよ。','俺はまだ帰らんぞ。','Fifth turn coming up.','I’m not leaving yet.']],
  knock:[
    ['ノックね。答え合わせよ。','さて、どっちに転ぶか。','A knock. Let’s compare.','Could go either way.'],
    ['ダイゴ、手を見せて。','そう急かすなって。','Your cards, Daigo.','Give a man a moment.']
  ],
  opponent:[['ずいぶん自信があるのね。','ノックだ。ここで決める。','Confident, aren’t you?','Knock. I’m calling it.',true]],
  gin:[['ジン。これが私の好み。','一枚も余らせんとはなあ。','Gin. Just how I like it.','Not a card to spare.']],
  theirGin:[['私の注文、取られたわね。','ジンだ。先にいただくぜ。','You stole my order.','Gin. First one’s mine.',true]],
  counter:[['ごちそうさま。返しておくわ。','ノックした俺の負けか。','Thanks. Right back at you.','My knock, your win.']],
  win:[
    ['{n}点。釣り合いは取れたわ。','俺には高くついたよ。','{n} points. We’re square.','Cost me a pretty penny.'],
    ['これで気分よく帰れるわ。','代打にタクシーも頼むか？','Now I can go home happy.','Need a cab too?']
  ],
  loss:[
    ['{n}点ね。覚えておくわ。','今夜はよく眠れそうだ。','{n} points. I’ll remember that.','I’ll sleep well tonight.'],
    ['いい手ね。今のは認めるわ。','その一言が聞きたかった。','Well played. I’ll admit it.','That’s all I wanted to hear.']
  ],
  miss:[['勝ちは勝ち。でも注文と違うわ。','こだわるねえ。','A win. Not what I ordered.','Such exacting tastes.']],
  clearEnd:[['次もあなたを指名するわ。','順番待ちなら俺も並ぶぜ。','I’ll ask for you next time.','I’ll get in line too.']],
  failEnd:[['もう一度、付き合ってくれる？','俺はいいぜ。夜は長い。','Stay for one more?','Sure. The night is young.']]
};

const sota = {
  retry:[['よし。もう一回、任せた！','今度は口を挟まないでね。','All right. You’re up again!','Try staying quiet this time.'],
    ['今度は後ろで見てるだけだ。','もう話してるじゃない。','I’m just watching this time.','You’re already talking.']],
  mine:[['今の{c}、待ってた？','拾うと思ったわ。','Waiting for that {c}?','Thought you might take it.']],
  theirs:[['あ、俺たちの{c}！','捨てたのはそちらでしょう？','Hey, that’s our {c}!','You threw it away.']],
  toss:[['{c}、一瞬だったな。','お別れは早い方がいいわ。','That {c} didn’t last long.','Short goodbyes are best.']],
  wait:[['まだ行けるってことか？','あなたはもう座って見てて。','You want to keep going?','Sit down and watch, Sota.']],
  again:[['俺ならまたノックしてたよ。','せっかちね、相変わらず。','I’d have knocked again.','Impatient as ever.']],
  pace:[['こっちの手、汗でびっしょり。','カードを触らなくて正解ね。','My palms are soaked.','Good thing you’re not playing.']],
  knock:[['よし！　数えようぜ。','まずは手札を見せてね。','All right! Let’s count.','Cards first, please.']],
  opponent:[['うわ、先を越された！','ノック。お待たせ。','She beat us to it!','Knock. Thanks for waiting.',true]],
  gin:[['これだよ、これ！　ジン！','一番うれしそうね、ソウタ。','That’s it! Gin!','You seem thrilled, Sota.']],
  theirGin:[['ジンって聞こえたんだけど。','聞き間違いじゃないわよ。','Did I just hear gin?','Your hearing is fine.']],
  counter:[['ノックしてくれて助かった！','次もそうだと思わないでね。','Thanks for knocking!','Don’t count on it next time.']],
  win:[['{n}点だ！　見たかよ！','一番近くで見てたわよ。','{n} points! Did you see it?','Front row seat.']],
  loss:[['{n}点も持ってかれた……。','大事に使うわ。','There go {n} points…','I’ll put them to good use.']],
  miss:[['点は取れたけど足りないか。','欲張りな依頼人ね。','Points, but not enough.','A demanding client.']],
  clearEnd:[['バッチリだ！　また頼むな。','自分で打つ気はあるの？','Perfect! Same time tomorrow?','Will you ever play yourself?']],
  failEnd:[['あの手、変えてみないか？','二人でたっぷり悩みなさい。','Can we try a different move?','You two have fun with that.']]
};

export function pairDialogue(request, attempt, label) {
  const lines=request.ending?storyLines(request):[sota,chiyo,tsubaki][request.table], history=[], seen=new Set();
  let firstMove=null, round=request.round, waits=0, turn=0, last=-1, reply;
  function say(pair, value='') {
    const [s,y,es,ey,yukinoFirst=false]=pair;
    const fill=t=>t.replace(/\{[cn]\}/g,String(value));
    history.push({round,ja:[fill(s),fill(y)],en:[fill(es),fill(ey)],yukinoFirst});
    last=turn;
  }
  function play(key, value, once=false) {
    if(once && seen.has(key)) return;
    const pool=lines[key];
    say(pool[(attempt+history.filter(h=>h.key===key).length)%pool.length],value);
    history.at(-1).key=key;
    seen.add(key);
  }
  say(attempt%3===0 ? request.intro : lines.retry[(attempt-1)%2]);

  function onAction([event,decl], canKnock) {
    const me=event.player===0;
    if(event.type==='draw' && event.source==='discard' && turn>last) {
      if(request.cast){
        const [ja,en]=pickupLine(request.cast[event.player],label(event.cardId));
        say(me?[ja,'その札、待ってた？',en,'Waiting for that one?']:
          ['あ、拾われた！',ja,'There it goes!',en,true]);
        return;
      }
      play(me?'mine':'theirs',label(event.cardId),true);
      return;
    }
    if(event.type!=='discard')return;
    if(me){firstMove??=event;turn++;}
    if(event.knock) {
      play(decl.gin?(me?'gin':'theirGin'):(me?'knock':'opponent'));
    } else if(me && request.goal==='five' && turn===4) play('bell');
    else if(me && canKnock && waits<2) play(++waits===1?'wait':'again');
    else if(me && request.goal==='undercut' && turn===2) play('trap');
    else if(me && turn-last>=2) {
      if(event.drewThenDiscarded && !seen.has('toss')) play('toss',label(event.cardId));
      else if(turn>=3) play('pace',null,true);
    }
  }
  function onScore(result,scores,finish) {
    if(finish?.success && request.id==='zero') say(['見ろ、俺のとこに数字が！','さっきまで丸がひとつね。','Look! I’m on the board!','It was a lovely round zero.']);
    else if(finish?.success && request.id==='twenty-one') say(['抜いた！　そっちはあと７点！','そこ、言わなくていいの。','Past you! Still seven short!','No need to rub it in.']);
    else if(finish?.success && request.id==='thirty') say(['ほらね、30点あったでしょう？','おつり、こっちに返してよ。','There’s my thirty.','Can I have the change back?']);
    else if(finish?.success && request.id==='nightcap') say(['これで気持ちよく飲めるわ。','一杯くらい俺におごれよ。','Now that’s a proper nightcap.','At least buy me a drink.']);
    else if(finish?.success && request.id==='last-call' && turn===5) say(['きっちり五手。時間通りね。','あと一息で逃げ切れたのに。','Five turns. Right on time.','And I almost got away.']);
    else if(finish?.success && request.id==='one' && turn===1) say(['本当にひと息だったわね。','おい、まだ座ってもいないぞ。','Over in a single breath.','I haven’t even sat down yet.']);
    else if(result.kind==='limit' && request.ending) say(['五手、使い切った……。','惜しかったね。','All five turns gone…','So close.']);
    else if(result.kind==='limit') say(['……ベルが鳴ったわね。','あと一手が欲しかったな。','There’s the bell.','One more turn would’ve been nice.']);
    else if(result.kind==='tie') say(['山札が残り２枚。','この局は引き分けだね。','Two cards left.','A draw, then.']);
    else if(request.id==='trap' && result.kind==='gin' && result.winner===1) say(['あら、先に言わせすぎたね。','ジンなら返せないだろ？','I gave you a little too long.','Can’t undercut gin!']);
    else if(request.id==='trap' && result.winner===0 && !finish.success) say(['先に言うのはレンちゃんよ。','俺、ずっと待ってたんだけど。','Ren was meant to call first.','I was waiting for my cue.']);
    else if(result.winner===0 && !finish?.success && request.goal.startsWith('points')) {
      const gap=Number(request.goal.slice(6))-result.points;
      say(request.ending ? ['あと{n}点、欲しかった。','勝ちだけじゃだめ？','We needed {n} more.','A win won’t do?'] : request.table===0
        ? ['あと{n}点、足りない！','そこまでが遠いのよ。','Still {n} short!','So close, and yet…']
        : ['あと{n}点、まけてくれない？','おつりはいらないんでしょ？','Could you spare another {n}?','I thought I kept the change.'],gap);
    }
    else if(request.ending && result.winner===1 && result.kind==='undercut') {
      say(['こっちがノックしたのに！','返して{n}点。','But we knocked!','Undercut for {n}.'],result.points);
    }
    else if(result.winner===1) play('loss',result.points);
    else if(finish && !finish.success) play('miss');
    else play(result.kind==='undercut'?'counter':'win',result.points);
    if(finish?.success && finish.previous!=null) {
      if(request.ending) reply=finish.improved ?
        ['自己ベスト更新！','次の目標が上がったね。','A new best!','Higher target next time.']:
        ['前の記録、手強いね。','もう一局、付き合おうか？','That record is a tough one.','Ready to go again?'];
      else if(finish.improved) reply=[
        ['記録更新！　前よりいいじゃん！','腕を上げたのは誰かしら。','New record! We got better!','Which one of you did?'],
        ['前の点を超えたねえ。','そんなところまで覚えてたの？','Better than last time.','You even remember the score?'],
        ['前よりいいわ。採用ね。','俺との対戦で面接するなよ。','A new best. You’re hired.','I’m not an audition prop.']
      ][request.table];
      else reply=[
        ['勝ったけど、もう少しいけるよな。','次も任せる気ね？','We can do even better.','Asking for help again?'],
        ['前の記録がまだ残ってるね。','俺の負けまで記録しないでよ。','Your best still stands.','Don’t keep track of my losses!'],
        ['前の記録、まだ抜けないわね。','こっちだって必死なんだよ。','Still chasing the record.','I’m doing my best too.']
      ][request.table];
    }
  }
  function epilogue(win) {
    const pool=lines[win?'clearEnd':'failEnd'];
    const [s,y,es,ey]=reply??pool[attempt%pool.length];
    return {ja:[s,y],en:[es,ey]};
  }
  function startRound(n) {
    round=n;turn=0;waits=0;seen.clear();
    say(request.ending||request.free ? ['次の配札もお願い。','今度はどっちが先かな。','Stay for the next deal.','Who’ll call first this time?']:
      ['まだ１点、残ってるわね。','まだまだ付き合うぞ。','Still one point away.','I’m still here.']);
  }
  return {history,startRound,onAction,onScore,epilogue,get firstMove(){return firstMove;}};
}
