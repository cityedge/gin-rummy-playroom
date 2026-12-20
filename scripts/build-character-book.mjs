import { writeFileSync } from 'node:fs';
import { characterName } from '../src/ui/characters.mjs';
import { ROSTER, RANKING_METADATA as meta } from '../src/ui/roster.mjs';
import { profiles } from '../src/ui/profiles.mjs';

const rate=(n,total)=>(100*n/total).toFixed(1)+'%';
const number=n=>n.toLocaleString('ja-JP');
const doc=[
  '# Gin Rummy Playroom　キャラクターシート',
  '',
  '人物紹介は創作です。打ち筋はAIの設定と32人の総当たりで見せた行動からまとめました。対戦のヒントは、相手を選ぶときや代打を引き受けるときの参考にしてください。',
  '',
  `各人が他の31人と${meta.matchesPerOpponent}試合ずつ対戦しました。全体で決着した${number(meta.completedMatches)}試合、${number(meta.rounds)}局を集計し、未決着${meta.stoppedMatches}試合は除外しています。順位は固定で、近い順位の差は目安です。`,
  '',
  '捨て札取得率とノック率は選択できた機会のうち実行した割合です。ノックにはジンを含めます。ジン率は全参加局、被アンダーカット率は自分のノック回数が分母です。',
  '',
  '| 順位 | 名前 | 勝敗 | 勝率 | 捨て札取得率 | ノック率 | ジン率 | 被アンダーカット率 |',
  '|---:|---|---:|---:|---:|---:|---:|---:|'
];
for(const {definition:d,standing:s,play:m} of ROSTER){
  doc.push(`| ${s.rank} | [${characterName(d.id)}](#${d.id}) | ${s.wins}勝${s.losses}敗 | ${rate(s.wins,s.completed)} | ${rate(m.discardDraws,m.discardDrawOpportunities)} | ${rate(m.knocks,m.knockOpportunities)} | ${rate(m.gins,m.rounds)} | ${rate(m.undercutsSuffered,m.knocks)} |`);
}
for(const {definition:d,standing:s,play:m} of ROSTER){
  const [bio,style,tip]=profiles[d.id].ja;
  const memory=d.counting.mode==='full'?'公開情報をすべて記憶':d.counting.mode==='off'?'カウンティングなし':`直近の公開された札の動き${d.counting.memoryEvents}件を記憶`;
  doc.push('',`<a id="${d.id}"></a>`,'',`## ${s.rank}位　${characterName(d.id)}　${characterName(d.id,'en')}`,'',bio,'',
    `**打ち筋**　${style}`,'',`**対戦のヒント**　${tip}`,'',
    `${memory}。開幕のパス率は${rate(m.passes,m.openingOpportunities)}。自分の捨て札を相手が拾った割合は${rate(m.pickedByOpponent,m.discards)}。`);
}
doc.push('','---','',`集計元　${meta.version}　／　seed \`${meta.seed}\`　／　ルール \`${meta.rulesVersion}\``,'');
writeFileSync('CHARACTER_SHEETS.md',doc.join('\n'),'utf8');
