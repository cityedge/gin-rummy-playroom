import { castFor } from './requests.mjs';
import { ROSTER } from '../ui/roster.mjs';

// Indexed by the client. In order: wait, quiet turn, pickup, declaration.
const exchanges = {
  'candidate-251': [
    ["待つのも悪くないでしょう。","俺の方がもたないぞ。","Waiting isn’t so bad.","I can’t take it."],
    ["次は私の番ね。","次も代打じゃないよな？","My turn now.","You’ll actually play?"],
    ["その{c}、証拠にするわ。","俺、何かしたか？","The {c} goes in evidence.","Am I a suspect?"],
    ["その顔、読めたわ。","うそだろ、まだ何も！","I can read that face.","I haven’t even moved!"],
  ],
  'candidate-234': [
    ["今の、俺なら行ったよ。","だから席を貸したんだろ？","I’d have called there.","That’s why you’re over there."],
    ["俺から言ってもいい？","ちゃんと座ってからね。","Can I call it?","Sit down first, dear."],
    ["それ欲しかったんだ、{c}！","おまけはないよ。","Just the {c} I wanted!","No freebie today."],
    ["聞いた？ 今の音！","店の鈴よりうるさいね。","Hear that?","Louder than my shop bell."],
  ],
  'candidate-214': [
    ["ここで一杯入れるか。","手が空いてるものね。","Time to pour a drink.","Your hands are free."],
    ["お冷やでいいか？","氷は抜いてね。","Water for you?","No ice."],
    ["その{c}は店のおごりだ。","私が出した札よ？","The {c} is on the house.","I supplied it."],
    ["お待ちどうさん。","待たせた分、期待するわ。","Order up.","Worth the wait, I hope."],
  ],
  'candidate-045': [
    ["ここ、もう一度読みます。","さっきと同じ字だぞ。","Let me read that again.","Same letters as before."],
    ["そこ、見落としてました。","眼鏡、上げてみろって。","Missed that bit.","Push up your glasses."],
    ["{c}をここに挿入、と。","赤字が増えたな。","Insert the {c} here.","More red ink."],
    ["ここで句点ですね。","まだ続きがあるかもな。","Full stop here.","Maybe a footnote."],
  ],
  'candidate-053': [
    ["音を伸ばすんですね。","息は残しておけよ。","Holding that note?","Save some breath."],
    ["先生、今の間は？","呼吸じゃ、呼吸。","What was that pause?","Breathing, lad."],
    ["今の{c}、音が良かった。","耳で打つ気かね。","I like the sound of that {c}.","Playing by ear?"],
    ["今の、いいテイクかな。","再生してみい。","Was that a good take?","Play it back."],
  ],
  'candidate-067': [
    ["まだ焼き色が薄い？","待てばいいってもんでも。","Not brown enough?","Don’t burn it."],
    ["あっ、いい匂いしない？","腹が減ってきた。","Smell that?","Now I’m hungry."],
    ["{c}、焼きたてだね！","持つなら冷める前だ。","Fresh {c}, still hot!","Take it before it cools."],
    ["はい、焼けました！","中まで見せてくれ。","Out of the oven!","Show me the inside."],
  ],
  'candidate-083': [
    ["まだページをめくるのね。","栞を貸そうか？","Another page, then.","Need a bookmark?"],
    ["先は読まないでね。","表紙しか見てないよ。","No reading ahead.","Just the cover."],
    ["{c}、借りておくね。","返却日は？","Borrowing the {c}.","Due when?"],
    ["ここ、最後のページ。","挿絵も見せてよ。","Last page.","Show me the pictures."],
  ],
  'candidate-095': [
    ["まだ載せられないわ。","原稿、直すの？","It can’t run yet.","Another rewrite?"],
    ["行数が増えるわね。","写真を削らないでよ。","More lines to set.","Don’t cut my photo."],
    ["その{c}、採用。","僕の原稿より早い！","The {c} is in.","Faster than my article!"],
    ["これで版を止めて。","見出し、間に合うかな。","Stop the press.","Time for a headline?"],
  ],
  'candidate-134': [
    ["拍手はまだよ。","構えておきます。","Hold the applause.","I’m ready."],
    ["客席が静かね。","息をのんでますね。","Quiet out there.","They’re holding their breath."],
    ["{c}、あなたの出番よ。","目線、こっちです。","Your cue, {c}.","Eyes over here."],
    ["お静かに。幕が開くわ。","撮影は許可されます？","Quiet. Curtain up.","Photos allowed?"],
  ],
  'candidate-137': [
    ["ここ、間奏なんだ。","踊って待つとするかね。","This is the bridge.","I’ll dance while I wait."],
    ["もう一周、聴く？","先にお茶をおくれ。","Play it again?","Tea first, dear."],
    ["{c}、探してた盤だよ。","針を落としてごらん。","Been hunting for that {c}.","Drop the needle."],
    ["ここで音を切るよ。","急に静かだねえ。","Cut the sound here.","Suddenly so quiet."],
  ],
  'candidate-141': [
    ["もう一息、伸ばすよ。","マイクは離してね。","Hold that note.","Back from the mic."],
    ["聞こえる？ 心臓の音。","放送には乗せないわ。","Hear my heart?","It’s off air."],
    ["いい声だね、{c}！","それ私が出したのよ。","Nice voice on that {c}!","That was mine."],
    ["ここ、私のパート！","音量、下げようかしら。","My part!","Shall I turn it down?"],
  ],
  'candidate-142': [
    ["まだ切らないんだ。","フィルムは足りるぞ。","No cut yet?","Plenty of film."],
    ["ここ、残しておこうか。","巻き戻しはなしだ。","Keep this scene?","No rewinding."],
    ["その{c}、残すんだね。","カットされたと思った。","Keeping that {c}?","Thought it was cut."],
    ["ここで場面転換！","次のリールだな。","Scene change!","Next reel."],
  ],
  'candidate-144': [
    ["今の、行けたのに！","足元を見なって。","We had that!","Watch your step."],
    ["足、動かしていい？","椅子は蹴らないで。","Can I stretch?","Don’t kick the chair."],
    ["{c}、追いついた！","足だけは速いね。","Caught the {c}!","Fast feet, at least."],
    ["ゴール見えたよ！","線を越すまで走って！","Finish line ahead!","Run through the line!"],
  ],
  'candidate-163': [
    ["まだ記録は空欄で。","保留が多いわね。","Leave that line blank.","Another delay?"],
    ["余白が減ってきました。","小さい字でお願い。","Running out of space.","Write smaller."],
    ["{c}、受け取りました。","証拠品は丁寧に。","Received the {c}.","Handle evidence with care."],
    ["記録を読み上げます。","反論の時間はある？","Reading the record.","Time for a rebuttal?"],
  ],
  'candidate-188': [
    ["もう一段、編めそうね。","時間はあるとも。","One more row, then.","Time enough."],
    ["糸、そっちに行ったわ。","巻いておくよ。","Yarn coming your way.","I’ll wind it up."],
    ["{c}、いい色だこと。","昔から好きな色だね。","Lovely shade of {c}.","An old favorite."],
    ["ここで糸を切るのね。","はさみはあるよ。","Snip the thread here.","I have scissors."],
  ],
  'candidate-189': [
    ["まだ拍手はいらないね。","手は見える所にね。","No applause yet.","Hands in sight, please."],
    ["袖から何か出した？","出したら教えないよ。","Something up your sleeve?","I wouldn’t tell you."],
    ["{c}、袖に隠してた？","ちゃんと卓に出したよ。","A {c} up your sleeve?","It was on the table."],
    ["さあ、目を開けて！","閉じてないよ。","Open your eyes!","They were open."],
  ],
  'candidate-167': [
    ["配達先を変えるのか？","転送でお願いします。","New address?","Forward it, please."],
    ["待たせるのも仕事かい？","校正には時間が要ります。","Keeping me waiting?","Proofs take time."],
    ["{c}、配達完了！","伝票が逆ですよ。","The {c}, delivered!","Wrong way round."],
    ["ここで荷下ろしだ。","数、確認します。","Unloading here.","Checking the count."],
  ],
  'candidate-131': [
    ["まだ棒は下ろさんよ。","手、震えてますよ。","Baton stays up.","Your hand’s shaking."],
    ["椅子がきしむのう。","それも録れてます。","A creaky chair.","Caught on tape."],
    ["{c}、ここで入るか。","録音、回ってます。","The {c} comes in here.","Tape is rolling."],
    ["全員、わしを見て。","手札を見せてください。","Eyes on me.","Cards first, please."],
  ],
  'candidate-252': [
    ["ここで停車か。","各駅停車にしよ！","Another stop.","Local service today!"],
    ["時計が気になる。","お腹も鳴ってるよ。","Watching the clock.","Your stomach’s growling."],
    ["{c}、乗り換えだな。","切符は私が出したよ。","Transfer to the {c}.","I bought the ticket."],
    ["終点、到着。","降りるには早いよ！","End of the line.","Too early to get off!"],
  ],
  'candidate-218': [
    ["まだ土を練るんだね。","机は汚さないで。","More kneading?","Mind the table."],
    ["その手、撮っていい？","図書館ではお静かに。","Can I take a photo?","Quiet in the library."],
    ["{c}、手になじむね。","落とさないでね。","That {c} fits nicely.","Don’t drop it."],
    ["窯、開けるよ。","割れてませんように。","Opening the kiln.","Hope it’s intact."],
  ],
  'candidate-159': [
    ["ここからが取材だよ！","締切、覚えてる？","Now for the story!","Remember your deadline?"],
    ["一言お願いします。","手を動かしなさい。","A comment, please?","Get on with it."],
    ["今の{c}、特ダネだ！","裏は取ったの？","That {c} is news!","Did you check it?"],
    ["速報、入ります！","結論から言って。","Breaking news!","Lead with the result."],
  ],
  'candidate-205': [
    ["シャッターはまだです。","笑顔が固まるわ。","Not quite yet.","My smile is freezing."],
    ["目線はこちらへ。","札を見せる気？","Eyes this way.","Showing me your hand?"],
    ["その{c}、いただきます。","私より写りがいい？","I’ll take that {c}.","More photogenic than me?"],
    ["はい、動かないで。","もう笑っていいかしら。","Hold still.","Can I smile yet?"],
  ],
  'candidate-175': [
    ["しつけ糸は残すのね。","ほどく時は呼んで。","Keep the basting in.","I’ll help undo it."],
    ["裾を踏んでないかい？","靴、脱いどこうか。","Mind the hem.","Shoes off?"],
    ["{c}、当ててみようかね。","似合う色かな。","Let’s try the {c}.","Does it suit me?"],
    ["これで仕上げだよ。","試着してもいい？","Finishing touch.","Can I try it on?"],
  ],
  'candidate-211': [
    ["長めの曲、かけとく？","生で歌おうか？","A longer record?","Want live music?"],
    ["お便り、来てるかしら。","私のリクエストは？","Any letters yet?","How about my request?"],
    ["{c}、リクエストね。","ちゃんと歌ってよ。","A request for the {c}.","Sing it for me."],
    ["ここで一度、区切ります。","えっ、もうＣＭ？","We’ll take a break.","Ads already?"],
  ],
  'candidate-254': [
    ["まだ上映中だ。","席、詰めてくれる？","Still rolling.","Move over a little?"],
    ["映写室に戻るか。","まだ見どころがあるよ。","Back to the booth?","Here comes the good bit."],
    ["{c}、映りは上々。","私が選んだカットだよ。","The {c} looks sharp.","My choice of cut."],
    ["ここで灯りを。","まだ明るくしないで！","Lights up.","Not yet!"],
  ],
  'candidate-181': [
    ["力をためるのね。","僕なら走ってるよ。","Saving your strength?","I’d be running."],
    ["少し肩の力を抜いて。","コーチもね！","Relax those shoulders.","You too, coach!"],
    ["その{c}、いい反応！","僕も取れたもん。","Nice reflexes on that {c}!","I could do that."],
    ["はい、タイム計って！","時計、僕が持つの？","Time that!","I’m on stopwatch duty?"],
  ],
  'candidate-253': [
    ["結論は持ち越しね。","日付は今日のままで？","Ruling deferred.","Still today, I hope?"],
    ["記録、取ってる？","一字一句。","Keeping a record?","Every word."],
    ["{c}、証拠として提出。","受理します。","The {c} in evidence.","Filed."],
    ["それでは最終弁論を。","手短にお願いします。","Closing statement.","Briefly, please."],
  ],
  'candidate-202': [
    ["針を止めようか。","それは反則ですよ。","Stop the clock?","That’s cheating, dear."],
    ["少し進んでるね。","時計の話ですか？","A little fast.","The clock?"],
    ["{c}、合う歯車だね。","細かい所までよく見るね。","The {c} fits the gears.","Such an eye for detail."],
    ["時報に合わせて。","ちょうど鳴ったわね。","On the chime.","Right on cue."],
  ],
  'candidate-200': [
    ["まだ帽子は伏せとこう。","中、動いてるよ。","Keep the hat down.","It’s moving!"],
    ["よそ見、してくれる？","絶対しない。","Look away a second?","Absolutely not."],
    ["選んだ札は……{c}！","見えてたよ。","Your card is the {c}!","It was face up."],
    ["さあ、ご覧あれ！","その袖も見せて。","Behold!","Sleeves too, please."],
  ],
};

// Reuse the speaker's own half of a pickup when playing without a stand-in.
export function pickupLine(id,card) {
  const [ja,,en]=exchanges[id]?.[2]??{
    'candidate-242':['おっ、{c}！ もらうぜ。',null,'Oh, the {c}! Mine.'],
    'candidate-230':['まあ、{c}。気が利くねえ。',null,'A {c}. How sweet!'],
    'candidate-028':['その{c}、いただくわ。',null,'I’ll take that {c}.']
  }[id];
  return [ja.replace('{c}',card),en.replace('{c}',card)];
}

export function storyLines(request) {
  const [client]=castFor(request);
  // Archived replies are voiced by a specific rival. A pick-up table can
  // pair anyone, so let the actual players supply their own pickup lines.
  const [wait,pace,pickup,call]=request.free?[
    ['見送るんだね。','次はこっちの番。','Holding back?','My turn, then.'],
    ['どちらが先に動くかな。','待つのも手だよ。','Who will call first?','Waiting is a move, too.'],
    ['その{c}、欲しかった！','やっぱりそこか。','Just the {c} I wanted!','I thought so.'],
    ['今だ！','手を見せて。','Now!','Let’s see your hand.']
  ]:exchanges[client];
  const {knocks,knockOpportunities}=ROSTER.find(e=>e.definition.id===client).play;
  const impatient=knocks/knockOpportunities>.8;
  return {
    wait:[wait],
    pace:[pace],
    retry:[
      ['さっきと違う手、ある？','こっちにもあるかもね。','Got another move?','Maybe I do too.'],
      ['同じところから、もう一度。','今度はどれを切る？','Same spot, one more time.','What goes first?']
    ],
    mine:[pickup,
      ['その{c}、どう使う？','聞こえてるよ。','Plans for that {c}?','I can hear you.'],
      ['手を伸ばすのが早いね。','{c}を拾うんだ。','Quick hands.','Taking the {c}?',true]
    ],
    theirs:[
      ['あ、その{c}……。','もう返せないよ。','Oh, that {c}…','No returns.'],
      ['そんなに欲しかった？','その{c}、もらいます。','Want it that much?','I’ll take the {c}.',true]
    ],
    toss:[['{c}、もうお別れ？','短い出番だったね。','Done with the {c}?','A very short visit.']],
    again:[impatient ? ['二度も見送るの？','代わってよかったね。','Twice now?','Good thing you stood up.']
      : ['もう一度待とう。','ずいぶん余裕だね。','Let’s wait again.','Feeling confident?']],
    trap:[['先に言ってくれても……。','誘ってる？','You could call first…','Is that an invitation?']],
    bell:[['次が五手目！','あと一枚だね。','Fifth turn coming up!','One discard left.']],
    knock:[call,impatient?['そこ！ ノック！','数えてみようか。','Yes! Knock!','Let’s count.']:['ここでノックか。','じゃあ、見せて。','Calling now?','Let’s see.']],
    opponent:[['先を越された。','ノック。手を開こう。','Beat us to it.','Knock. Show me.',true]],
    gin:[call,['一枚も残ってない！','見事なジン。','Nothing left!','Beautiful gin.']],
    theirGin:[['返す余地もない……。','ジン！ 全部そろった。','No way to answer that…','Gin! A perfect hand.',true]],
    counter:[['そのノック、返します。','こっちが取られるとは。','An undercut!','My call, your points.']],
    win:[['{n}点、入った！','今の手、覚えておこう。','We scored {n}!','I’ll remember that hand.'],
         ['これで{n}点。','席を譲るのも腕のうちか。','That makes {n}.','A well-timed substitute.']],
    loss:[['{n}点も持っていかれた。','その一枚、助かったよ。','We gave up {n}.','That last card helped.'],
          ['あの手、変えておけば……。','{n}点、いただきます。','If only we’d changed that…','I’ll take {n}.']],
    miss:[request.goal==='undercut'?['ノックは向こうからだよ。','出番がなかった。','They had to knock.','Never got my chance.']:
      ['勝ったけどジンじゃない。','注文が細かいね。','We won, but no gin.','Picky, aren’t we?']],
    clearEnd:[request.ending],
    failEnd:[['次は最初の一枚を変える？','そこから見てるよ。','Change the first discard?','I’ll be watching.'],pace]
  };
}
