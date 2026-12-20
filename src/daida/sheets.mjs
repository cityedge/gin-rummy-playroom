import { CHARACTERS, characterName, portraitMarkup, rankLabel } from '../ui/characters.mjs';
import { ROSTER, RANKING_METADATA } from '../ui/roster.mjs';
import { profiles } from '../ui/profiles.mjs';

const $=id=>document.getElementById(id);
const percent=v=>(v*100).toFixed(1)+'%';

export function createSheets({pauseUi,resumeUi,changeLanguage}) {
  const dialog=$('castDialog'),grid=$('castGrid'),page=$('castPage');
  let selected=ROSTER[0].definition.id;
  function render() {
    const lang=document.documentElement.lang;
    const tr=(ja,en)=>lang==='ja'?ja:en;
    const {standing:s,play:m}=ROSTER.find(e=>e.definition.id===selected);
    const [bio,style,tip]=profiles[selected][lang];
    const name=characterName(selected,lang);
    $('castHeading').textContent=tr('キャラクターシート','Character sheets');
    $('castLang').textContent=tr('EN','日本語');
    $('castClose').setAttribute('aria-label',tr('閉じる','Close'));
    grid.querySelectorAll('button').forEach(button=>{
      button.setAttribute('aria-pressed',button.dataset.person===selected);
      button.lastElementChild.textContent=characterName(button.dataset.person,lang);
    });
    const bar=(label,value)=>`<div class="sheetBar"><span>${label}</span><span><i style="width:${percent(value)}"></i></span><span>${percent(value)}</span></div>`;
    page.innerHTML=`<div class="sheetBio">
      <div class="portraitCrop">${portraitMarkup(selected)}</div>
      <div><h3>${name}<small>${tr('総当たり（固定）','Benchmark ')}${rankLabel(s.rank,lang)}</small></h3><p>${bio}</p></div>
      </div>
      <section><h4>${tr('打ち筋','Playing style')}</h4><p>${style}</p></section>
      <section><h4>${tr('対戦のヒント','Table tip')}</h4><p>${tip}</p></section>
      <section><h4>${tr('総当たりの記録','Round-robin record')}</h4>
        <div class="sheetWins">${tr(s.wins+'勝 '+s.losses+'敗',s.wins+' wins · '+s.losses+' losses')}</div>
        ${bar(tr('勝率','Win rate'),s.winRate)}
        ${bar(tr('捨て札取得率','Pickup rate'),m.discardDraws/m.discardDrawOpportunities)}
        ${bar(tr('ノック率','Knock rate'),m.knocks/m.knockOpportunities)}
        <details><summary>${tr('記録の見方・詳しい成績','Details and definitions')}</summary>
        ${tr(`他の31人と各${RANKING_METADATA.matchesPerOpponent}試合。未決着${s.stopped}試合を除く固定成績。捨て札取得率とノック率は、それぞれ選べた機会のうち実行した割合です。ここでは開幕の札も含めます。打ち筋マップでは開幕を除きます。ノックにはジンを含みます。`,
          `${RANKING_METADATA.matchesPerOpponent} matches per rival, excluding ${s.stopped} unresolved. Fixed results. Pickup and knock rates count actions per opportunity. Pickups here include the opening upcard. The style map excludes it. Knocks include gin.`)}
        ${bar(tr('開幕パス率','Opening pass'),m.passes/m.openingOpportunities)}
        ${bar(tr('全局中のジン','Gin per round'),m.gins/m.rounds)}
        ${bar(tr('ノック被逆転率','Undercut per call'),m.undercutsSuffered/m.knocks)}
        ${bar(tr('拾われた割合','Discards taken'),m.pickedByOpponent/m.discards)}
        </details>
      </section>`;
    page.scrollTop=0;
  }
  for(const {id} of CHARACTERS) {
    const button=document.createElement('button');
    button.dataset.person=id;
    button.innerHTML=`<span class="portraitCrop">${portraitMarkup(id)}</span><span></span>`;
    button.onclick=()=>{selected=id;render();};
    grid.append(button);
  }
  function open(id) {
    if(dialog.open)return;
    if(id)selected=id;
    pauseUi();
    render();
    dialog.showModal();
    grid.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest',inline:'center'});
  }
  function close() {
    dialog.close();
    resumeUi();
  }
  $('castClose').onclick=close;
  dialog.oncancel=event=>{event.preventDefault();close();};
  $('castLang').onclick=()=>{changeLanguage();render();};
  return open;
}
