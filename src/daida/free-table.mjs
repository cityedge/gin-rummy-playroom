import { characterName, portraitMarkup } from '../ui/characters.mjs';
import { generateImprov, randomMatch } from './free-play.mjs';
import { lessons, lessonRequest } from './lessons.mjs';
import { introMarkup } from './lesson-notes.mjs';
import { goalLabel } from './requests.mjs';

const $=id=>document.getElementById(id);
const portrait=id=>'<span class="portraitCrop">'+portraitMarkup(id)+'</span>';
const randomSeed=()=>crypto.getRandomValues(new Uint32Array(3)).join('-');

export function createFreeTable({seat,changeLanguage,showGoal,pauseUi,resumeUi,label}) {
  const menu=$('freeMenu'), body=$('freeBody');
  const intro=$('lessonIntro');
  let locale='ja', job, generating, timer, failed=false;
  const tr=(ja,en)=>locale==='ja'?ja:en;
  const button=(id,label,gold=false)=>`<button id="${id}" class="${gold?'gold':''}">${label}</button>`;
  function home(){
    body.innerHTML=`<section class="lessons">
      <div class="tutors">${portrait('candidate-242')}${portrait('candidate-251')}</div>
      <div><h3>${tr('チュートリアル','Learn to play')}</h3>
        <p>${tr('ソウタとユキノが、札の見方から初勝負までご案内。','Learn the game with Sota and Yukino, one hand at a time.')}</p>
      </div>
      ${button('firstLesson',tr('最初から習う','Start here'),true)}
      <div class="chapters">${lessons.map((pair,i)=>`<button data-lesson="${i+1}"><i>0${i+1}</i>${tr(...pair)}</button>`).join('')}</div>
    </section>
    <section><h3>${tr('おまかせ対戦','Random match')}</h3>
      <p>${tr('32人の常連から、対戦相手をランダムに選びます。','Meet one of the 32 regulars. Pick a length to sit down.')}</p>
      <div class="freeChoices">${button('freeRound',tr('ちょっと一局','One round'))}${button('freeMatch',tr('100点先取','First to 100'))}</div>
    </section>
    <section><h3>${tr('即興代打','Impromptu stand-in')}</h3>
      <p>${tr('常連同士の対戦から毎回違う依頼が届きます。目標を見てから引き受けられます。','Take over a freshly simulated game. Preview your mission before you accept.')}</p>
      <div class="freeChoices">${button('drawJob',tr('依頼を引く','Draw a request'))}</div>
    </section>`;
    $('firstLesson').onclick=showIntro;
    for(const el of body.querySelectorAll('[data-lesson]'))el.onclick=()=>el.dataset.lesson==='1'?showIntro():enter(lessonRequest(+el.dataset.lesson));
    $('freeRound').onclick=()=>enter(randomMatch(randomSeed()));
    $('freeMatch').onclick=()=>enter(randomMatch(randomSeed(),'match'));
    $('drawJob').onclick=()=>generate();
  }
  function paintIntro(){
    $('introTitle').textContent=tr('ジンラミーの遊び方','How to play Gin Rummy');
    $('introBack').textContent=tr('戻る','Back');
    $('introLang').textContent=tr('EN','日本語');
    $('introBody').innerHTML=introMarkup(locale,label);
    $('introStart').textContent=menu.open?tr('第１課を始める','Start lesson 1'):tr('練習に戻る','Back to practice');
  }
  function showIntro(){
    if(!menu.open)pauseUi();
    locale=document.documentElement.lang;
    paintIntro();
    intro.showModal();
    intro.scrollTop=0;
  }
  function closeIntro(){
    intro.close();
    if(!menu.open)resumeUi();
  }
  $('introBack').onclick=closeIntro;
  $('introLang').onclick=()=>{changeLanguage();locale=document.documentElement.lang;paintIntro();};
  $('introStart').onclick=()=>{
    closeIntro();
    if(menu.open)enter(lessonRequest(1));
  };
  intro.oncancel=e=>{e.preventDefault();closeIntro();};
  $('lessonBasics').onclick=event=>{event.stopPropagation();showIntro();};
  function preview(){
    const person=(id,role)=>`<div>${portrait(id)}<small>${role}</small><b>${characterName(id,locale)}</b></div>`;
    body.innerHTML=`<section class="freePreview">
      <div class="freePair">${person(job.cast[0],tr('依頼人','Client'))}<strong>${job.scores.join(' – ')}</strong>${person(job.cast[1],tr('対戦相手','Rival'))}</div>
      <h3>${tr(...job.title)}</h3><p>${tr(...job.context)}</p>
      <button id="freeGoal" aria-haspopup="dialog">${goalLabel(job.goal,locale)}　ⓘ</button>
      <div class="freeChoices">${button('redrawJob',tr('引き直す','Draw another'))}${button('acceptJob',tr('引き受ける','Take the seat'),true)}</div>
    </section>`;
    $('freeGoal').onclick=()=>showGoal(job.goal);
    $('redrawJob').onclick=()=>generate(job);
    $('acceptJob').onclick=()=>enter(job);
  }
  function render(){
    const detail=job||generating||failed;
    $('freeTitle').textContent=detail?tr('即興代打','Impromptu stand-in'):tr('フリーテーブル','Free Table');
    $('freeBack').textContent=detail?tr('戻る','Back'):tr('部屋へ','Room');
    $('freeLang').textContent=tr('EN','日本語');
    $('freeNotice').textContent=tr('記録なし　·　戦績・打ち筋・会話は保存されません','Just for fun · No results, play style or conversations are saved.');
    if(generating||failed){
      body.innerHTML='<section class="freePreview" role="status">'+(generating
        ?tr('常連たちが対戦中です。代打の出番を探しています…','The regulars are playing. Looking for a seat…')
        :tr('今回は依頼が見つかりませんでした。','No request this time.')+button('redrawJob',tr('引き直す','Try again')))+'</section>';
      if(failed)$('redrawJob').onclick=()=>generate();
    }else if(job)preview();
    else home();
  }
  function reset(){
    clearTimeout(timer);
    generating=job=null;failed=false;
  }
  function generate(previous){
    reset();
    generating=generateImprov(randomSeed(),previous);
    render();
    menu.scrollTop=0;
    $('freeBack').focus();
    function run(){
      if(!menu.open||!generating)return;
      const end=performance.now()+10;
      do{
        const step=generating.next();
        if(step.done){
          job=step.value;failed=!job;generating=null;
          render();
          return;
        }
      }while(performance.now()<end);
      timer=setTimeout(run,0);
    }
    timer=setTimeout(run,0);
  }
  function open(){
    reset();render();menu.showModal();menu.scrollTop=0;
  }
  function enter(request){
    reset();menu.close();seat(request);
  }
  function back(){
    if(job||generating||failed){reset();render();$('drawJob').focus();}
    else menu.close();
  }
  $('freeBack').onclick=back;
  menu.oncancel=e=>{e.preventDefault();back();};
  $('freeLang').onclick=changeLanguage;
  $('freeSign').onclick=open;
  return {open,
    update(lang){
      locale=lang;
      $('freeSign').innerHTML=`<b>${tr('フリーテーブル','Free Table')}</b><span>${tr('入門・記録なし','Learn · No stats')}</span>`;
      if(menu.open)render();
    },
    next(previous){
      if(previous.free==='improv'){open();generate(previous);}
      else if(previous.lesson<6)seat(previous.lesson===4&&!previous.rewind?lessonRequest(4,true):lessonRequest(previous.lesson+1));
      else seat(randomMatch(randomSeed(),previous.length,previous.id));
    }
  };
}
