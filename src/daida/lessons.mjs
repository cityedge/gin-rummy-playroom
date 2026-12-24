import { cards, shuffle } from '../core/cards.mjs';
import { createMatch, dealRound, applyAction, sameAction } from '../core/engine.mjs';
import { stream } from '../simulation/random.mjs';

export const lessons = [
  ['組を見つけよう','Spot the melds'],
  ['引いて、捨てる','Draw and discard'],
  ['初めてのノック','Your first knock'],
  ['まさかの逆転','The tables turn'],
  ['ジンを決めよう','Go for gin'],
  ['100点まであと少し','Race to 100']
];

// Fixed decks, ordinary v4 actions. For the last lesson Yukino plays her real policy.
const card=s=>'SHDC'.indexOf(s.at(-1))*13+'A23456789TJQK'.indexOf(s[0]);
const hand=s=>s.split(' ').map(card);
const pass={type:'pass'},stock={type:'draw',source:'stock'},take={type:'draw',source:'discard'};
const drop=(c,knock=false)=>({type:'discard',cardId:card(c),knock});
const moves={
  2:[pass,stock,drop('KS'),take,drop('QS')],
  3:[take,drop('KS',true)],
  4:[take,drop('KS',true)],
  rewind:[drop('KS'),take,drop('7C',true)],
  5:[stock,drop('JD',true)]
};

export function lessonRequest(lesson,rewind=false){
  return {free:'lesson',lesson,rewind,table:0,id:'lesson-'+lesson,goal:lesson===6?'match':'round',
    title:lessons[lesson-1],context:['ソウタとユキノの練習卓','Practice with Sota and Yukino'],seed:'lesson-v1-'+lesson,
    round:6,intro:['あと６点だぞ。今度は任せた！','先に100点取った方の勝ちよ。','Six more points. You’re in charge!','First to 100 wins.']};
}

export function lessonStart({lesson:n,seed,rewind}) {
  const rng=stream(seed,'policy','B');
  const fresh=createMatch(1);
  if(n===6)return {state:dealRound({...fresh,scores:[94,92],round:5},shuffle(stream(seed,'deck',6))),opponentRng:rng};
  const mine=hand(n===1?'8S 8D 8C 4H 5H 6H AC 2D 9C KS':
    n===2?'8S 8D 4H 5H 6H AC 2D 9C KS QS':
    n===5?'AS 2S 3S 9S 9H 9C 4C 5C 6C JD':'4H 5H 8S 8D 8C 9D TD JD 7C KS');
  const theirs=n<=2?hand('2S 3S 4S 7H 9H TH 3D 4D 5D KC'):
    hand('AD 2D 3D 4D 9C TC JC QC 5S '+(n===3?'7S':'7H'));
  const other=n===5?hand('AD 2D 3D 4D TS JS QS KS 5S 7H'):theirs;
  const up=hand(n===2?'JD 3C 8C':n===5?'KH 7C':n===1?'JD':'6H 3H');
  const fixed=[...mine.flatMap((c,i)=>[c,other[i]]),...up];
  let state=dealRound(fresh,[...fixed,...cards().filter(c=>!fixed.includes(c))].reverse());
  const play=a=>{state=applyAction(state,state.current,a).state;};
  if(n===5){play(pass);play(pass);}
  if(rewind)play(take);
  return {state,opponentRng:rng};
}

export function createLesson(request){
  const {lesson:n,rewind}=request;
  const steps=moves[rewind?'rewind':n]??[];
  let step=0, mistake=false;
  const history=[];
  // Scripted teacher moves use only legal choices and the teacher's own draw.
  const teacher={chooseAction(o,legal){
    if(o.phase==='opening')return pass;
    if(o.phase==='draw')return stock;
    return legal.find(a=>!a.knock && a.cardId===o.ownHand.at(-1));
  }};
  const targets=[hand('8S 8D 8C'),hand('4H 5H 6H'),hand('KS')];
  const cue=(s,y,a,b)=>({ja:[s,y],en:[a,b]});
  const lines={
    1:[
      cue('俺の席で一緒に練習しよう！','まずは下の８を１枚押してみて。','Take my seat. Let’s practice together!','Tap any eight in the bottom row.'),
      cue('８が３枚。これがセットだ！','次は同じマークの連番。ハートを押して。','Three eights make a set!','Now tap a heart in the sequence.'),
      cue('４♥・５♥・６♥。これがラン！','組に入らない札で、一番重いのはどれ？','4♥, 5♥, 6♥. That’s a run!','Which loose card costs the most?'),
      cue('Ｋは10点。手放したいよな。','残りはＡ・２・９・Ｋで合計22点ね。','The king costs ten. Ouch.','A, 2, 9 and K add up to 22.')
    ],
    2:[
      cue('最初の１枚は取るかパスだ。','Ｊ♦は組にしにくいわ。パスしましょう。','Take the first card or pass.','That J♦ is hard to use. Let’s pass.'),
      cue('２人ともパスなら山札だ！','最初にパスした人から引くの。','Two passes? Draw from stock!','The first player draws.'),
      cue('PICK が引いた札だ。11枚あるだろ？','Ｋ♠を選んで、もう一度押して捨てて。','PICK marks your new card. Eleven now!','Tap K♠ twice to discard it.'),
      cue('俺なら、見えてる８を拾うぞ。','山札と捨て札、普段はどちらでもいいの。','I’d take that eight.','Normally you can draw from either pile.'),
      cue('８が３枚そろったぞ！','今拾った８♣は戻せないの。Ｑ♠を捨てて。','Three eights!','You can’t return that 8♣. Discard Q♠.'),
      cue('これでまた10枚。もう一人前だ！','まだ捨て方を覚えただけよ。','Back to ten. You’re a pro!','We’ve only covered discarding.')
    ],
    3:[
      cue('ハートの４、５……あと１枚だ。','６♥を取ればランになるわ。','Four, five… one more heart!','Take the 6♥ to make a run.'),
      cue('Ｋ♠を捨てれば残りは７点だ。','10点以下ならノック。Ｋ♠を１回押して。','Lose K♠ and you’re down to seven.','Ten or less lets you knock. Select K♠ once.')
    ],
    4:[
      cue('さっきと同じ手だ。楽勝だな！','……相手の手まで同じかしら？','Same hand. Easy win!','Are you sure my hand is the same?'),
      cue('また７点だ！ ノックしようぜ。','本当に、それでいいの？','Seven again. Knock!','Are you sure about that?')
    ],
    rewind:[
      cue('……じゃあ、さっきの手に戻そう。','今度はＫ♠を２回押して、続けてみて。','Let’s rewind that last move.','This time tap K♠ twice to play on.'),
      cue('３♥が出た！ ランが伸びる！','３♥を取れば、余るのはどの札？','The 3♥ extends your run!','Take the 3♥. Which card is left over?'),
      cue('７♣を選んでみろ、残りは？','０点のときは「ジン！」で終われるわ。','Select 7♣. What’s left?','Zero deadwood. Now you can go gin.')
    ],
    5:[
      cue('今度は自分でジンを狙ってみよう。','両方パスしたところ。山札からどうぞ。','Let’s try for gin again.','We both passed. Draw from stock.'),
      cue('ランが伸びた！ 余りは１枚だ。','組に入らない札を選んでみて。','A longer run! One loose card.','Find the card outside your melds.')
    ]
  };
  function accept(action){
    if(n===6)return true;
    if(!sameAction(action,steps[step])){mistake=true;return false;}
    step++;mistake=false;return true;
  }
  function tap(id){
    if(n!==1||step===3)return false;
    mistake=!targets[step].includes(id);
    if(!mistake)step++;
    return true;
  }
  function coaching(view) {
    const {phase,showdownStep,selected,human,preview}=view;
    let pair=lines[rewind?'rewind':n]?.[step], target='',info;
    const a=steps[step], complete=n===1?step===3:n===2&&step===5;
    if(phase==='showdown'){
      pair=showdownStep===0?cue('よし、残り点を比べるぞ！','まずは宣言した側の手からね。','Let’s compare our hands!','The caller shows first.'):
        showdownStep===1&&view.gin?cue('全部そろった。余りはゼロ！','これだと私の札は付けられないわ。','All ten cards fit!','No layoffs for me this time.'):
        showdownStep===1?cue('余った札だけを足すんだ。','私の札をそちらの組に付けられるかしら？','Count only cards outside melds.','Can I lay off on your melds?'):
        n===4&&!rewind?cue('えっ、12点が５点に？','７♥を付けたの。これがレイオフよ。','Wait, twelve became five?','I added 7♥ to your run. That’s a layoff.'):
        n===3?cue('ユキノは12点。こっちは７点！','今回はあなたの組に付けられないわ。','Twelve to seven!','Nothing I can lay off this time.'):
        cue('ジンなら付けられないんだ。','７♥も手に残るわ。残りは12点。','No layoffs against gin.','I keep the 7♥. Twelve points left.');
      target='#advanceBtn';
    }else if(['roundEnd','matchEnd'].includes(phase)){
      pair=n===3?cue('５点もらった！','勝った人が次のディーラーよ。','Five points for us!','The winner deals next.'):
        n===4&&!rewind?cue('げっ。こっちが27点も取られた！','同点でも私の勝ち。これがアンダーカット。','We gave up 27 points?!','Even a tie would be my win. An undercut.'):
        cue('25点のおまけまで付いた！','12点に25点を足して37点ね。','A 25-point bonus!','Twelve plus 25 makes 37.');
    }else if(!human && !complete){
      pair=n===2&&step===1?cue('パスしたら相手が選ぶ番だ。','私もパス。','My turn to watch her choose.','I pass too.'):
        cue('相手の動きも見ておこう。','PICK で引いて、DISCARD で捨てるの。','Watch the other hand.','PICK to draw, DISCARD to throw away.');
    }else if(n===1&&!complete){
      target=targets[step].map(c=>'#myCards button[data-card="'+c+'"]').join(',');
      info=[['８を１枚選ぼう','ハートの連番を探そう','余った札で一番高いのは？'][step],
        ['Choose an eight','Find the run of hearts','Which loose card costs the most?'][step]];
      if(mistake)pair=cue('もう一度、手札を見てみよう。','光っている札を押してみて。','Take another look.','Try one of the glowing cards.');
    }else if(a && !complete){
      const c=a.type==='discard',ready=c&&selected===a.cardId;
      target=!c?a.type==='pass'?'#passBtn':a.source==='stock'?'#stockBtn':'#discardBtn':
        ready&&a.knock?'#knockBtn':'#myCards button[data-card="'+a.cardId+'"]';
      if(n===5 && c && selected===null && !mistake && !view.hint)target='';
      if(c&&selected!==null&&!ready){
        pair=cue(view.canDrop?'それだと残りは'+preview+'点だ。':'拾った捨て札はすぐ戻せないぞ。',
          preview===0?'残り０点ね。別の捨て方も試してみて。':'光っている札に選び直せるわ。',
          view.canDrop?'That leaves '+preview+' points.':'You just took that discard.',
          'Select the highlighted card instead.');
      }else if(ready && a.knock){
        info=preview===0?['「ジン！」を押そう','Press Gin']:['「ノック」を押そう','Press Knock'];
        pair=preview===0?cue('余りはゼロ。全部そろったぞ！','ジンを宣言して手を開いて。','Nothing left. Every card fits!','Call gin to show your hand.'):
          cue('残りは７♣だけ。７点だな。','ノックでこの局を終えて、点を比べましょう。','Just the 7♣ left. Seven points.','Knock to end the round and compare hands.');
      }else if(ready){
        info=['同じ札をもう一度押して続行','Tap the same card again to continue'];
        if(rewind)pair=cue('さっきはここでノックしたよな。','今度はそのままＫ♠を捨てて。','Last time we knocked here.','Tap K♠ again to keep playing.');
      }
      if(mistake&&!c)info=['今回は光っている操作を試そう','Try the highlighted move this time'];
    }
    if(!pair)return;
    const last=history.at(-1);
    if(!last||last.ja[0]!==pair.ja[0]||last.ja[1]!==pair.ja[1])history.push({...pair,round:view.round});
    return {pair,target,info,complete};
  }
  return {history,teacher,accept,tap,coaching,get step(){return step;},get hint(){return steps[step];}};
}

export function lessonSummary({lesson:n,rewind},win){
  return [
    ['同じ数字３〜４枚がセット、同じマークの連番３枚以上がラン。この２種類の組がメルドです。１枚を２組に兼用はできません。余り札がデッドウッド。Ａは１点で、Ｋの次には置けません。２〜10は数字どおり、Ｊ・Ｑ・Ｋは各10点です。',
     'Melds are sets of three or four of a rank, or runs of three or more consecutive cards in one suit. No card counts twice. Loose cards are deadwood. Aces are low and worth one. Number cards count face value. J, Q and K count ten.'],
    ['１枚引いて１枚捨てるのが１手。山札から引いた札ならそのまま捨てても大丈夫。山札が残り２枚になり、誰も宣言せずに手番を終えると引き分けです。',
     'Draw one, discard one. You may discard a stock draw immediately. Finish a turn with two cards in stock and no declaration and the round is a draw.'],
    ['あなたは７点、ユキノは12点。差の５点を獲得。ノックするときは札を１回選んでから「ノック」。もう一度札を押すと勝負は続きます。',
     'You had 7, Yukino had 12. You score the difference of 5. Select a discard once and press Knock. Tapping it again plays on.'],
    rewind?['同じ手でも、待てばジンのチャンスがあります。ただし相手が先にノックするかもしれません。どこで勝負するかはあなた次第です。',
      'Waiting made gin possible here. But your opponent might knock first. When to call is up to you.']:
      ['ユキノは７♥をあなたの４♥・５♥・６♥に付けて12点から５点に。ノックした人が同点か負けなら、相手に差＋25点。今度は同じ場面でノックを見送りましょう。',
       'Yukino laid 7♥ on your 4♥–6♥, reducing 12 to 5. If the caller ties or loses, the defender gets the difference plus 25. Rewind and try waiting.'],
    ['余りが０点で上がるとジン。相手はレイオフできず、残り点に25点を加えて獲得します。次はいよいよ自力で勝負です。',
     'Gin means zero deadwood. Your opponent cannot lay off. Score their deadwood plus 25. Ready to play on your own?'],
    win?['100点到達！ 次はおまかせ対戦で、ほかの常連の打ち筋も見てみましょう。','You reached 100! Try a quick round with another regular.']:
      ['ユキノが先に100点へ。何度でも同じ配札でやり直せます。ここでの勝敗は残りません。','Yukino reached 100 first. You can replay this deal as often as you like. Nothing is saved.']
  ][n-1];
}
