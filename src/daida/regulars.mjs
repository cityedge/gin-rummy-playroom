import { castFor, requests } from './requests.mjs';
import { pickupLine } from './voices.mjs';
import { characterName } from '../ui/characters.mjs';

// First invitation, after the human won/lost, declaring, conceding,
// thanking a successful stand-in, and recalling a missed request.
// Each column is one player's own voice in the two languages.
const voices={
  'candidate-134': [
    ["私の向かい、今夜はあなたね。","You have the seat opposite me tonight."],
    ["前の主役はあなた。今度は私よ。","You stole the show. My turn."],
    ["もう一幕、お付き合い願える？","Stay for another act?"],
    ["ここで幕を下ろすわ。","Curtain down."],
    ["なんて見事な幕切れ。","What a finale!"],
    ["{n}の時は助かったよ。今夜は共演ね。","You saved my scene with {n}. One more?"],
    ["{n}との一幕、撮り直したいわ。","I’d redo that scene with {n}."]
  ],
  'candidate-144': [
    ["なあ、勝負しようぜ！","Race you to a hundred!"],
    ["負けっぱなしじゃ走れないよ！","I can’t finish on a loss!"],
    ["今度は追いつけるかな？","Can you catch me this time?"],
    ["ゴールまで一直線！","Sprint to the line!"],
    ["えっ、もうゴール？","Already at the finish?"],
    ["{n}の時の走り、すごかった！","What a finish against {n}!"],
    ["{n}の時は惜しかった！ もう一本！","So close against {n}! Another race?"]
  ],
  'candidate-142': [
    ["ねえ、次の一手を見せて。","Show me your next move."],
    ["前の負け、何度も巻き戻したよ。","I kept replaying that loss."],
    ["続編、撮ってみない？","Shall we film a sequel?"],
    ["ここはカットしないでね。","Keep this shot."],
    ["今の手、もう一度見たい。","I want to see that again."],
    ["{n}の時の手、何度も見返したよ。","I replayed that hand against {n}."],
    ["{n}の時、どこまで巻き戻そう？","How far back do we rewind with {n}?"]
  ],
  'candidate-131': [
    ["久しぶりに本気で振ろうか。","Time to pick up the baton."],
    ["君に負けてから、練習したぞ。","I’ve practiced since you beat me."],
    ["今度は君のテンポでどうじゃ？","Your tempo this time?"],
    ["ここで全員、ぴたりと。","All together now."],
    ["見事な指揮じゃった。","Beautifully conducted."],
    ["{n}の時は見事な指揮じゃった。","Well conducted against {n}."],
    ["{n}の時の続き、合わせてみるか。","Shall we pick up after that {n} duet?"]
  ],
  'candidate-253': [
    ["どちらが先に決めるかしら。","Who’ll make the first call?"],
    ["前の判決、控訴するわ。","I appeal that last verdict."],
    ["再審の申し立てね？","Asking for a retrial?"],
    ["これで結審よ。","I rest my case."],
    ["異議なし。あなたの勝ちね。","No objections. You win."],
    ["{n}の件、弁護に感謝するわ。","Thanks for defending me against {n}."],
    ["{n}の件、まだ諦めてないわ。","The {n} case is still open."]
  ],
  'candidate-053': [
    ["そのノック、生で聴きたいな。","Let me hear that knock live."],
    ["あの負け、まだ耳に残ってる。","I can still hear that defeat."],
    ["今度は君の音も録ろうよ。","Let’s record your side too."],
    ["いい音、録れそうだ。","This will sound good."],
    ["負けた音も悪くないね。","Even losing has a sound."],
    ["{n}の時の拍手、録ってあるよ。","I taped the applause against {n}."],
    ["{n}の時は惜しかった。もう一回録る？","Tough break with {n}. Another take?"]
  ],
  'candidate-188': [
    ["編み物はお休み。一局どう？","Knitting can wait. A game?"],
    ["前は負けたけど、また編むわ。","I lost, but I’ll cast on again."],
    ["今度はどんな柄で来るの？","What pattern this time?"],
    ["糸を切るわね。","Time to cut the yarn."],
    ["あら、きれいに編めたこと。","Such lovely stitches."],
    ["{n}の時はきれいに編めたねえ。","Lovely work that day with {n}."],
    ["{n}の時のほつれ、直したいね。","Let’s mend that snag from the {n} game."]
  ],
  'candidate-167': [
    ["配達は終わりだ。座れよ！","Last delivery done. Sit down!"],
    ["この前の借り、返しに来たぞ。","Time to repay that loss."],
    ["今度は手ぶらで帰すなって？","Want a return delivery?"],
    ["お届け物だ！","Delivery!"],
    ["こりゃ参った、完敗だ。","Well, you got me."],
    ["{n}の時のお礼、届けに来たぞ！","Thanks for the delivery against {n}!"],
    ["{n}の時は惜しかったな。座れよ。","Close one against {n}. Sit down!"]
  ],
  'candidate-189': [
    ["今夜は私が相手するよ！","Let me play you tonight!"],
    ["前は私が拍手する側だったね。","I had to applaud you last time."],
    ["今日はそっちが主役かな？","Your turn in the spotlight?"],
    ["拍手の準備、いい？","Ready to clap?"],
    ["今日の拍手はあなたに！","All applause to you!"],
    ["{n}の時、手が痛いほど拍手したよ。","My hands hurt cheering you on against {n}!"],
    ["{n}の時は残念。次こそ拍手させて！","Tough night with {n}. Let me cheer again!"]
  ],
  'candidate-252': [
    ["一本、付き合ってくれるか。","Care to join me for a ride?"],
    ["前回の遅れを取り戻そう。","Let me make up lost ground."],
    ["前より早い便で来たか。","Caught an earlier train?"],
    ["まもなく終点だ。","Last stop coming up."],
    ["先着はそっちか。","You got there first."],
    ["{n}の時は助かった。今夜は相席だ。","Thanks for that ride against {n}."],
    ["{n}の時の遅れ、取り戻そうか。","Let’s make up time after that {n} game."]
  ],
  'candidate-211': [
    ["今夜のゲスト、お願いできる？","Be my guest tonight?"],
    ["私の負け、放送で話題よ。","My loss made the airwaves."],
    ["リベンジ企画、いってみる？","How about a comeback show?"],
    ["ここで速報です。","Breaking news!"],
    ["勝者にマイクを渡すわ。","The winner gets the mic."],
    ["{n}の時の代打さん、出演決定！","My star against {n} is back on air!"],
    ["{n}の時は残念。またゲストに来る？","Tough show with {n}. Come back on air?"]
  ],
  'candidate-205': [
    ["笑って、はい。次は勝負です。","Smile. Now let’s play."],
    ["前は負けたけど、いい顔でした。","I lost, but what a smile you had!"],
    ["今度は君の笑顔を撮りたいね。","Let’s get your good side."],
    ["そのまま、動かずに。","Hold still."],
    ["その笑顔、いただきです。","That’s a keeper."],
    ["{n}の時の笑顔、また撮らせて。","That smile after the {n} game! One more?"],
    ["{n}の時は惜しかった。もう一枚。","Close one against {n}. One more shot?"]
  ],
  'candidate-095': [
    ["締切までに一勝負、どう？","One game before deadline?"],
    ["私が負けた記事、読んだ？","Read about my defeat?"],
    ["今夜は見出しを譲るかもね。","Want tonight’s headline?"],
    ["ここで校了。","Stop the press."],
    ["一面、あなたに譲るわ。","Front page is yours."],
    ["{n}の時の記事、取ってあるわ。","I kept the story of your play against {n}."],
    ["{n}の時の見出し、書き直したいわ。","Let’s rewrite that {n} headline."]
  ],
  'candidate-234': [
    ["勝ったら名前、覚えてくれよ！","Win or lose, remember my name!"],
    ["前みたいには負けないからな！","You won’t beat me like that again!"],
    ["また俺と走りたい？","Another race?"],
    ["ほら、追いついた！","Got it!"],
    ["次は負けないよ！","I’ll get you next time!"],
    ["{n}の時は助かった。俺と競争する？","Thanks for helping with {n}. Race me?"],
    ["{n}の時、俺も悔しかったよ。","That miss against {n} stung me too."]
  ],
  'candidate-230': [
    ["お茶が冷める前に一局どう？","A game while the tea’s hot?"],
    ["私に勝った子だね。お座り。","You beat me! Sit down, dear."],
    ["今度はおまけ、つけようか？","A little extra this time?"],
    ["ほら、数えてごらん。","Count them, dear."],
    ["今日はおまけじゃないねえ。","You earned that one."],
    ["{n}の時のお礼に、おまけしようか？","A little extra for helping with {n}?"],
    ["{n}の時は残念。お茶飲んでくかい？","Tough hand with {n}. Tea, dear?"]
  ],
  'candidate-218': [
    ["土をこねるより難しいかな。","Harder than throwing a pot?"],
    ["負けた手も、練り直せばね。","I’ve worked that loss into shape."],
    ["前とは違う形を見せてよ。","Try a new shape this time."],
    ["さあ、窯を開けるよ。","Opening the kiln."],
    ["いい形に仕上げたね。","Beautiful work."],
    ["{n}の時、いい形に仕上げてくれたね。","A fine finish against {n}."],
    ["{n}の時、もう少し練りたかったね。","That {n} hand needed more work."]
  ],
  'candidate-083': [
    ["一局だけ、静かにどうですか。","One quiet game?"],
    ["前は私の負け。続き、いい？","I lost. Shall we read on?"],
    ["今度は結末を変えてみる？","A different ending this time?"],
    ["最後のページです。","Last page."],
    ["そんな結末だったのね。","I didn’t see that ending coming."],
    ["{n}の時、いい結末をありがとう。","Thanks for that ending with {n}."],
    ["{n}の時の結末、変えたいですね。","I wish we could rewrite that {n} game."]
  ],
  'candidate-137': [
    ["この曲が終わるまで、どう？","Play until this track ends?"],
    ["負けた夜と同じ曲、かけたよ。","Same song as the night I lost."],
    ["今度はＢ面から始めようか。","Side B this time?"],
    ["ここがサビだ。","Here’s the chorus."],
    ["そのリズム、好きだな。","Love that rhythm."],
    ["{n}の時の一曲、またかけようか。","That tune from the {n} game?"],
    ["{n}の時は針が飛んだね。もう一曲？","That {n} track skipped. Another?"]
  ],
  'candidate-181': [
    ["準備運動は済んだ？ 行くよ。","Warmed up? Let’s go."],
    ["負けてから走り込んできたよ。","Been training since you beat me."],
    ["この前より速くなった？","Faster than last time?"],
    ["ラストスパート！","Final sprint!"],
    ["いい走りだった！","Great run!"],
    ["{n}の時、いい走りだったよ！","Great run against {n}!"],
    ["{n}の時は惜しかった。次の練習は？","Close against {n}. Ready to train?"]
  ],
  'candidate-242': [
    ["なあ、今日は俺と真っ向勝負だ！","You and me, head to head!"],
    ["この前の負け、取り返すぞ！","I’m taking back that win!"],
    ["この前は俺の勝ち。もう一回？","I won last time. Again?"],
    ["ここで行くぜ！","Going for it!"],
    ["くうっ、うまいなあ！","Ouch, you’re good!"],
    ["{n}の時は助かったぜ。今度は俺と！","Thanks for helping with {n}. Now play me!"],
    ["{n}の時は惜しかったな。俺と一局！","Tough break with {n}. Play me!"]
  ],
  'candidate-175': [
    ["お手並み、拝見しようかね。","Show me your handiwork."],
    ["前の負けは縫い直したよ。","I’ve stitched up that loss."],
    ["今度は寸法、合いそうかい？","Better fit this time?"],
    ["ここでひと縫い。","One final stitch."],
    ["ほつれひとつないねえ。","Not a loose thread."],
    ["{n}の時、お見事。寸法ぴったりさ。","Perfect fit that time with {n}."],
    ["{n}の時のほつれ、まだ気になるよ。","That snag with {n} still bothers me."]
  ],
  'candidate-200': [
    ["袖に何もないよ。確かめる？","Nothing up my sleeve. Check?"],
    ["君に見破られて新作を用意したよ。","You beat me. I learned a new trick."],
    ["同じ手品に二度かかるかな？","Same trick twice?"],
    ["さあ、ご覧あれ。","Watch closely."],
    ["まさか、そっちが術師？","So you’re the magician!"],
    ["{n}の時の種、僕にも教えてよ。","Teach me that trick you used with {n}."],
    ["{n}の時は残念。種明かししようか？","Tough hand against {n}. Want the secret?"]
  ],
  'candidate-141': [
    ["あなたのテンポで、一曲どう？","A song at your tempo?"],
    ["負けた私にアンコール、お願い！","An encore for the loser, please!"],
    ["今度はあなたのソロを聴きたい！","Let me hear your solo!"],
    ["声、合わせて！","All together!"],
    ["主役、取られちゃった！","You stole the show!"],
    ["{n}の時のハモり、最高だったよ！","Loved our harmony against {n}!"],
    ["{n}の時、惜しかったね。歌い直そう。","Close with {n}. Sing it again?"]
  ],
  'candidate-045': [
    ["一手ずつ、確かめましょうか。","Shall we check every move?"],
    ["前の負け、赤で直しましたよ。","I marked my loss in red."],
    ["今度こそ見落としなしで。","No oversights this time."],
    ["ここに丸を。","Circle this one."],
    ["これは訂正の余地なし。","No corrections needed."],
    ["{n}の時は満点です。次は私と。","Full marks against {n}. Try me next."],
    ["{n}の時は惜しかった。復習しますか。","Close against {n}. Shall we review?"]
  ],
  'candidate-251': [
    ["今日は最初から私と打たない？","Play me from the first deal?"],
    ["私に勝った手、また見せて。","Show me how you beat me."],
    ["前回の続きを、二人でどう？","Care to pick up where we left off?"],
    ["答え合わせをしましょう。","Let’s compare notes."],
    ["参ったわ。読みが一つ浅かった。","I misread you. Well played."],
    ["{n}の時の読み、私にも教えて。","How did you read {n} so well?"],
    ["{n}の時は惜しかったわね。座る？","So close with {n}. Take a seat?"]
  ],
  'candidate-214': [
    ["一杯やる前に、一勝負どうだ。","A hand before a drink?"],
    ["負けた晩の勘定、まだだぞ。","I still owe you for that loss."],
    ["おかわりか？ 喜んで。","Another round? Gladly."],
    ["ちょうど飲み頃だ。","Ready to serve."],
    ["今夜は俺のおごりだ。","This one’s on me."],
    ["{n}の時の礼だ。一杯どうだ？","A drink for helping me with {n}?"],
    ["{n}の時は惜しかった。一杯やるか。","Tough night against {n}. Have a drink?"]
  ],
  'candidate-067': [
    ["焼き上がりまで勝負しよ！","Play while the bread bakes!"],
    ["前は負けちゃった。おかわり！","I lost. Seconds, please!"],
    ["次こそ私のパン、取れるかな？","Can you win the loaf this time?"],
    ["はい、焼けた！","Fresh out of the oven!"],
    ["こんがりやられちゃった。","I’m toast."],
    ["{n}の時のお礼、焼いてきたよ！","I baked you a thank-you for the {n} game!"],
    ["{n}の時は残念。焼き直してみる？","Tough hand against {n}. Another batch?"]
  ],
  'candidate-254': [
    ["上映前にひと勝負といこう。","A game before the screening?"],
    ["負けた場面から撮り直しだ。","Let’s reshoot my defeat."],
    ["続編、観に来たか。","Here for the sequel?"],
    ["照明を頼む。","Lights, please."],
    ["いい結末を見せてもらった。","Now that’s an ending."],
    ["{n}の時の名場面、再上映しよう。","Let’s rescreen your triumph against {n}."],
    ["{n}の時は惜しい結末だったな。","Rough ending with {n}."]
  ],
  'candidate-028': [
    ["今夜の一杯、勝負で決めない？","Play for tonight’s last drink?"],
    ["前回はあなたの勝ち。悔しいわ。","That loss still stings."],
    ["今度はどんな香りの手かしら。","What notes will I find this time?"],
    ["これで仕上げよ。","Finishing touch."],
    ["いい余韻ね、負けたのに。","Even defeat has a fine finish."],
    ["{n}の時の余韻、まだ残ってるわ。","That fine finish against {n} still lingers."],
    ["{n}の時はほろ苦かったわね。","That night with {n} was bittersweet."]
  ],
  'candidate-159': [
    ["明日の一面、勝った方ね！","Winner gets the front page!"],
    ["僕が負けた記事はもう古いよ。","My loss is yesterday’s news."],
    ["今日は君の勝利を記事にする？","A headline for you today?"],
    ["速報、出すよ！","News flash!"],
    ["勝者にインタビュー、いい？","Can I interview the winner?"],
    ["{n}の件、君のおかげで一面だよ！","Your hand against {n} made the front page!"],
    ["{n}の件、号外まであと一歩だったね。","Almost a headline against {n}."]
  ],
  'candidate-163': [
    ["対戦記録に、お名前をどうぞ。","Sign the ledger, please."],
    ["あなたの勝ち、記録にあります。","Your win is on record."],
    ["今度は記録を塗り替えますか？","Will you stop me this time?"],
    ["記録しますね。","For the record."],
    ["新しい勝者を書き加えます。","Let me enter the winner."],
    ["{n}の件、お礼をまだ言ってませんね。","I owe you thanks for the {n} game."],
    ["{n}の件、次は達成と書きたいです。","Let’s mark that {n} case done next time."]
  ],
  'candidate-202': [
    ["時間があるなら、一局いかが。","Have time for a game?"],
    ["あの日の負け、まだ覚えてるよ。","I still remember that defeat."],
    ["次は君の時計に合わせよう。","Your clock this time."],
    ["時刻ぴったり。","Right on time."],
    ["先を越されたねえ。","You beat the clock."],
    ["{n}の時の助っ人か。時間ある？","My star against {n}! Have time?"],
    ["{n}の時、針を戻したかったよ。","I’d turn back time on that {n} game."]
  ],
};

function recollection(id,memory) {
  const job=requests.find(r=>r.id===memory.id);
  const other=castFor(job)[memory.client?1:0];
  const ja=characterName(other),en=characterName(other,'en');
  if(memory.client){
    const [j,e]=voices[id][memory.success?5:6];
    return [j.replace('{n}',ja),e.replace('{n}',en)];
  }
  return memory.success
    ? [`${ja}の代打、見事だったね。今度は二人で。`,`You came through for ${en}. Just us now?`]
    : [`${ja}の頼み、難しかったね。今夜は二人で。`,`${en} set a tough task. Fancy a game?`];
}

// A missed goal can still be a round win. Never infer a match loss from it.
export function invitation(id,{match,memory}) {
  if(memory && (memory.recent || !match?.last))return recollection(id,memory);
  return voices[id][match?.last==='win'?1:match?.last==='loss'?2:0];
}

export function reunion(id,{match,memory}) {
  if(memory && match?.last){
    if(!memory.recent)return recollection(id,memory);
    return voices[id][match.last==='win'?1:2];
  }
  if(match?.last){
    const {wins,losses}=match;
    if(wins===losses)return ['これで五分。次で決めよう。','We’re even. Let’s settle it.'];
    return wins>losses ? ['負け越したままじゃ帰れないな。','I’m behind in our series. I want a win.']
      : ['今度は追いつけるかな？','Can you catch up this time?'];
  }
  return memory?recollection(id,memory):voices[id][0];
}

// This exchange follows the original, which is still available in the journal.
export function callbackForRequest(request,[client,rival]) {
  const previous=client.memory;
  if(previous?.recent && previous.id===request.id)return previous.success
    ? ['前に助けてくれた人を呼んだよ。','今度は記録狙いかな？','I called in the one who saved me.','Going for a record this time?']
    : ['この前の続き、お願いできる？','今度はどの札から？','Shall we try this again?','What goes first this time?'];
  if(client.match?.last==='win')return ['この前、負かされたんだ。','それで味方につけたの？','I lost to this player.','So you recruited them?'];
  if(client.match?.last==='loss')return ['前はこっちの勝ち。今日は味方だよ。','二人がかりか。','I won last time. Today we’re a team.','Two against one?'];
  if(rival.match?.last==='win')return ['頼もしい助っ人でしょう？','前に負けた相手だ。忘れてないよ。','A good choice, right?','I remember losing to you.',true];
  if(rival.match?.last==='loss')return ['じゃあ、ここで借りを返そう。','前はこっちが勝ったよね。','Then let’s even things up.','I beat you last time.',true];
  if(previous?.recent && !previous.client)return previous.success
    ? ['前はそっちの代打だったよね。','助けてもらったお礼は言ったよ。','Wasn’t that your stand-in last time?','I already said thanks.']
    : ['前はそっちの代打だったよね。','今度こそ、うまくいくといいね。','Wasn’t that your stand-in last time?','Better luck this time.'];
  return null;
}

export function matchDialogue(id,experience,label,free=false) {
  const voice=free&&id==='candidate-163'?
    {3:['今日はペンを置きます。','Putting my pen down.'],4:['書き留めたくなる一手です。','What a memorable move.']}:voices[id],history=[];
  let round=1,seen=new Set(),turn=0;
  function say([ja,en]){history.push({round,ja,en});}
  if(free&&id==='candidate-163')say(['今日は帳簿を閉じておきます。','The ledger stays closed today.']);
  else if(free&&id==='candidate-144')say(['なあ、勝負しようぜ！','Up for a game?']);
  else say(reunion(id,experience));
  const seenLines=new Map();
  function vary(key,lines) {
    const i=seenLines.get(key)??0;
    seenLines.set(key,i+1);
    say(lines[i%lines.length]);
  }
  function startRound(number,scores) {
    round=number;seen.clear();turn=0;
    if(Math.max(...scores)>=90)say(scores[1]>scores[0]
      ? [`あと${100-scores[1]}点。ここで決めたいね。`,`Just ${100-scores[1]} more. Let’s finish it.`]
      : [`そっちはあと${100-scores[0]}点か。油断しないで。`,`You need ${100-scores[0]} more. Stay sharp.`]);
    else if(scores[0]===scores[1])say(['ここからは五分だね。','We’re level again.']);
    else if(scores[0]>scores[1])say(number%2?['そろそろ追いつかせてもらうよ。','Time to catch up.']:['次の一局は譲れないな。','I need this next hand.']);
    else say(number%2?['まだわからないね。','Still anyone’s game.']:['この調子でいこう。','Let’s keep this going.']);
  }
  function onAction([event,decl]) {
    const mine=event.player===1;
    if(event.type==='discard'&&event.knock){
      if(mine)vary('call',[voice[3],decl.gin?['ジン！ きれいにそろった。','Gin! A perfect fit.']:['ノック。開こうか。','Knock. Shall we?']]);
      else if(decl.gin)say(['ジン？ 一枚も余らなかったの？','Gin? Not a single loose card?']);
      else vary('knock',[['ノックか。手を見せて。','A knock. Show me.'],['その一枚で決めたんだ。','So that was the one.'],['さて、何点残したのかな。','How much did you keep?']]);
    }else if(event.type==='draw'&&event.source==='discard'&&!seen.has(event.player)){
      seen.add(event.player);
      const c=label(event.cardId);
      if(mine)vary('pickup',[pickupLine(id,c),[`その${c}、もらうね。`,`I’ll take the ${c}.`],[`${c}を出すとはね。`,`You’d give up the ${c}?`]]);
      else vary('given',[[`${c}を拾うんだ。覚えておこう。`,`So you took the ${c}. Interesting.`],[`ふうん。${c}の隣も欲しい？`,`Hmm. Want the cards next to the ${c} too?`],[`${c}、すぐ取ったね。`,`Quick to grab the ${c}.`]]);
    }else if(event.type==='discard'&&mine&&++turn===6)vary('pace',[
      ['まだどっちも譲らないね。','Neither of us wants to give in.'],
      ['そろそろ山札の減りが気になるね。','The stock’s getting thinner.'],
      ['次はどこから引く？','Where will you draw from next?']
    ]);
  }
  function onScore({kind,winner,points},scores,finish) {
    if(kind==='tie')say(finish?['山札は残り２枚。引き分けだね。','Two cards left. A draw.']:['山札は残り２枚。配り直そう。','Two cards left. Let’s deal again.']);
    else if(finish)say(finish.success?voice[4]:['今夜はこっちの勝ち。また打とう。','This one’s mine. Play again soon.']);
    else if(kind==='undercut')say(winner===1?['そのノック、待ってたよ。','I was waiting for that knock.']:['ああ、ノックを急ぎすぎた。','I called too soon.']);
    else say(winner===1?[`${points}点。いい手だった。`,`${points} points. A good hand.`]:[`${points}点も取られるとはね。`,`That cost me ${points} points.`]);
  }
  function restoreRound(number,events) {
    round=number;
    seen=new Set(events.filter(e=>e.type==='draw' && e.source==='discard').map(e=>e.player));
    turn=events.filter(e=>e.type==='discard' && e.player===1).length;
  }
  return {history,startRound,onAction,onScore,restoreRound};
}
