import { deepFreeze } from '../core/engine.mjs';
import { moreRequests } from './stories.mjs';

// Tables preserve the archive order in character-ranking-v1. Stable slugs identify
// saved records independently of collection order or the selected language.
export const tables = deepFreeze([
  ['candidate-242','candidate-251'],
  ['candidate-230','candidate-234'],
  ['candidate-028','candidate-214'],
  ['candidate-045','candidate-167'],
  ['candidate-053','candidate-131'],
  ['candidate-067','candidate-252'],
  ['candidate-083','candidate-218'],
  ['candidate-095','candidate-159'],
  ['candidate-134','candidate-205'],
  ['candidate-137','candidate-175'],
  ['candidate-141','candidate-211'],
  ['candidate-142','candidate-254'],
  ['candidate-144','candidate-181'],
  ['candidate-163','candidate-253'],
  ['candidate-188','candidate-202'],
  ['candidate-189','candidate-200'],
]);

export function castFor({table,reverse,cast}) {
  if(cast)return cast;
  return reverse ? [...tables[table]].reverse() : tables[table];
}

function request(id, table, index, round, turns, scores, goal, title, intro, context) {
  return { id, table, index, round, turns, scores, goal, title, intro, context };
}

export const requests = deepFreeze([
  request('four',0,37,9,13,[96,31],'match',['あと４点の男','Four to Go'],
    ['あと４点。頼む、代わってくれ。','最後だけ、人に任せるの？',
     'Four more points. Take my seat?','Leaving the last four to someone else?'],
    ['ソウタは７ラウンド連取。ユキノの捨てた A♣ を拾ったところで、あなたに席を譲った。',
     'Seven rounds in a row for Sota. He picked up Yukino’s A♣ and gave you his seat.']),
  request('granny',1,17,8,6,[57,84],'round',['おばあちゃんの勝負手','Granny’s Gambit'],
    ['レンちゃんの鼻を折っておくれ。','ちゃん付けやめたら考えるよ。',
     'Take little Ren down a peg.','Lose the “little” and we’ll talk.'],
    ['レンがリードを広げている。チヨが K♦ を拾ったところから、まずはこのラウンドを取り返そう。',
     'Ren has a comfortable lead. Chiyo just took K♦. Win this round for her.']),
  request('nightcap',2,12,6,13,[78,88],'gin',['最後の一杯','One Last Drink'],
    ['締めはジン。わかってるわね？','注文ならカウンターで頼むぜ。',
     'Make my last one a gin.','Try ordering at the bar.'],
    ['ツバキはジンでの決着をご所望。このラウンドはノックで点を取るだけでは満足してくれない。',
     'Tsubaki wants gin this round. An ordinary knock won’t do.']),
  request('twenty-one',0,15,9,5,[79,93],'points21',['一気に抜き去れ','Overtake'],
    ['あと21点。一発で行こうぜ！','私、あと７点でいいのよ。',
     'Twenty-one in one go. Come on!','I only need seven.'],
    ['ユキノに先を越される前に、このラウンドで21点以上取ってソウタを100点に届かせよう。',
     'Yukino is close. Get Sota to 100 by scoring at least 21 this round.']),
  request('trap',1,5,1,4,[0,0],'undercut',['先に言わせて','After You'],
    ['最初のノックは譲るわよ。','……なんでそんな嬉しそうなの？',
     'You get the first knock, dear.','Why do you look so happy?'],
    ['レンがノックしたとき、レイオフ後の未完成札を相手と同点以下に抑えるとアンダーカット。最初のラウンドで決めよう。',
     'Let Ren knock. Match or beat his deadwood after layoffs to undercut him this round.']),
  request('one',2,7,6,15,[99,58],'match',['たった１点','Just One Point'],
    ['１点でいい。簡単でしょう？','その１点、安くはないぞ。',
     'One point. Simple, isn’t it?','It’ll cost you.'],
    ['ツバキは99点。ノックしても、相手の未完成札が少なければ逆に点を奪われる。100点先取で勝負を決めよう。',
     'Tsubaki needs one point. Beware of an undercut. Reach 100 before Daigo.']),
  request('zero',0,2,3,10,[0,97],'round',['完封はごめんだ','Off the Mark'],
    ['ゼロのまま帰りたくない。','上着、もう持ってきたのに。',
     'Don’t let me leave on zero.','I already have your coat.'],
    ['開幕から２連敗。ユキノが97点に達した。まずはこのラウンドを取り、ソウタのスコアに数字を刻もう。',
     'Two rounds down and Yukino already has 97. Win this round to get Sota on the board.']),
  request('thirty',1,16,4,4,[2,34],'points30',['おつりは要らない','Keep the Change'],
    ['30点ほどお願いできるかしら。','ほど、って数字じゃないでしょ。',
     'Thirty points or so, please.','“Or so” is doing a lot of work.'],
    ['チヨの得点はまだ２点。このラウンドで一気に30点以上を狙う。ノックで大差をつけてもジンで稼いでもいい。',
     'Chiyo has just two points. Score at least 30 in this round by any legal finish.']),
  request('last-call',2,5,7,18,[88,89],'five',['閉店まで五手','Five Before Close'],
    ['あと五手で片づけて。','閉店のベルと勝負だな。',
     'Wrap it up in five turns.','Racing the closing bell, eh?'],
    ['交代後の捨て札５枚目までに、このラウンドで勝利。５枚目を捨てた直後、ダイゴのノックを返しても成功。',
     'Win this round in five discards. Undercutting Daigo on his reply to your fifth also counts.']),
  ...moreRequests
]);

export function goalLabel(goal, lang) {
  const labels = {
    match:['100点先取で勝利','First to 100'],
    round:['このラウンドで勝利','Win this round'],
    gin:['この局でジンを決める','Gin this round'],
    undercut:['この局でアンダーカット','Undercut this round'],
    five:['５手以内にこの局で勝利','Win in ≤ 5 discards']
  };
  if (goal.startsWith('points')) {
    const required=Number(goal.slice(6));
    return lang==='en' ? `Score ${required}+ this round` : `この局で${required}点以上`;
  }
  return labels[goal][lang==='en'?1:0];
}

// Goals are an overlay on v4. Only the 100-point goal carries into a new round.
export function evaluateRequest(request, result, scores, moves) {
  const {goal} = request;
  if (goal === 'match' && Math.max(...scores)<100) return null;
  const success = result.winner === 0 && (goal.startsWith('points') ? result.points>=Number(goal.slice(6)) : {
    match:true, round:true, gin:result.kind==='gin', undercut:result.kind==='undercut',
    five:moves<=5
  }[goal]);
  const gain = scores[0]-request.scores[0], lost = scores[1]-request.scores[1];
  const speed = 5*Math.max(0,20-moves);
  return { success, gain, lost, speed, moves, score:success ? 1000 + 10*(gain-lost) + speed : null };
}
