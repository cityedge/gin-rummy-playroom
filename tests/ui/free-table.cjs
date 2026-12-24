const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium,rootUrl,outputDir}=require('./runtime.cjs');

(async()=>{
  const browser=await chromium.launch();
  try {
    const p=await browser.newPage({offline:true,viewport:{width:1280,height:720},reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text());});
    p.setDefaultTimeout(5000);
    const click=s=>p.locator(s).first().click();
    const read=s=>p.locator(s).innerText();
    const shot=name=>p.screenshot({path:path.join(outputDir,'free-'+name+'.png')});
    const state=()=>p.evaluate(()=>__ginTest.engine());
    const save=()=>p.evaluate(()=>({...localStorage}));
    const invites=()=>p.evaluate(()=>['invites','offers'].map(id=>document.getElementById(id).innerText).join('|')
      .replace(/\s+/g,' '));
    await p.clock.install({time:new Date('2026-10-20T08:30:00Z')});
    await p.clock.pauseAt(new Date('2026-10-20T08:31:00Z'));
    // Reproducible random deals and requests without production test hooks.
    await p.addInitScript(()=>{
      let n=0;
      const random=crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues=array=>{
        if(!(array instanceof Uint32Array)||array.length<2)return random(array);
        array.fill(0);array[0]=73;array[1]=++n;return array;
      };
    });
    await p.goto(rootUrl+'index.html?test=1&seed=free-ui');
    await p.waitForSelector('#freeSign');
    assert.equal(await p.title(),'Gin Rummy Playroom v'+require('../../package.json').version);
    assert.equal(await p.locator('vite-error-overlay,nextjs-portal').count(),0);
    await click('#rankingSheet');await click('[data-play]');
    const league=await state();
    await click('#leaveBtn');await click('#toRoom');
    const saved=await save(), room=await invites();
    await p.evaluate(()=>{
      window.writes=[];
      for(const key of ['setItem','clear','removeItem']){
        const op=Storage.prototype[key];
        Storage.prototype[key]=function(...args){writes.push(key+':'+args[0]);return op.apply(this,args);};
      }
    });
    for(const [width,height] of [[320,600],[390,844],[768,1024],[1024,600],[1152,648],[1280,720]]){
      await p.setViewportSize({width,height});
      assert.ok(await p.evaluate(()=>{
        const a=freeSign.getBoundingClientRect(), b=document.querySelectorAll('.invitation')[3].getBoundingClientRect();
        return a.left>=0&&a.right<=innerWidth&&a.top>0&&(a.bottom<=b.top||a.left>=b.right);
      }),'Sign obscures a seat at '+width);
    }
    await click('#freeSign');await shot('menu');
    await click('#freeLang');assert.match(await read('#freeTitle'),/Free Table/);await click('#freeLang');
    await click('#firstLesson');
    assert.equal(await p.locator('#lessonIntro .sampleCard').count(),10);
    assert.match(await read('#introBody'),/10枚/);
    assert.match(await read('.sampleTotal'),/22点/);
    assert.match(await read('#introBody'),/100点/);
    await click('#introLang');assert.match(await read('#introBody'),/deadwood/);
    await click('#introBack');assert.ok(await p.locator('#freeMenu').isVisible());
    await click('[data-lesson="1"]');await click('#introLang');await shot('intro');
    await click('#introStart');
    assert.equal(await read('#ruleHeading'),'セット');
    assert.equal(await read('#mathTotal'),'1 + 2 + 9 + 10 = 22点');
    await shot('lesson');
    await p.selectOption('#speed','3');
    const card=c=>'#myCards button[data-card="'+c+'"]';
    const target=()=>click('.lesson-target');
    const review=async()=>{
      await p.locator('#playTable').click({position:{x:1,y:1}});
      assert.ok(!await p.locator('#dialog').isVisible());
      assert.match(await read('#nextBtn'),/まとめ/);
      await click('#nextBtn');
      assert.ok(await p.locator('#freeNext').isVisible());
      await click('#freeNext');
    };
    const reveal=async(scores)=>{
      await p.clock.runFor(15000);
      assert.equal(await read('#advanceBtn'),'宣言した手を見る');
      await click('#advanceBtn');
      await p.locator('#playTable').click({position:{x:1,y:1}});
      assert.equal(await read('#advanceBtn'),'もう一方の手を見る');
      assert.equal(await read('#ruleHeading'),scores[0]===37?'ジン':'レイオフ');
      await click('#advanceBtn');
      assert.equal(await read('#mathHeading'),'２人の残り点');
      if(scores[1]===27){
        assert.match(await read('#mathTotal'),/12 − 7 = 5点/);
        assert.match(await read('#ruleHeading'),/７♥/);
        await shot('layoff');
      }
      await click('#advanceBtn');
      assert.match(await read('#mathTotal'),new RegExp('= '+Math.max(...scores)+'点'));
      assert.deepEqual((await state()).scores,scores);
      await review();
    };
    await click(card(12));assert.match(await read('#line1'),/光/);
    await target();assert.equal(await read('#ruleHeading'),'ラン');
    await target();assert.equal(await read('#ruleHeading'),'余り札');
    await target();await review();
    assert.equal((await state()).phase,'opening');
    await click('#discardBtn');assert.equal((await state()).phase,'opening');
    await target();
    const paused=await state();
    await click('#lessonBasics');await p.clock.runFor(6000);
    assert.deepEqual(await state(),paused);
    await p.keyboard.press('Escape');await p.clock.runFor(1200);
    await target();
    await p.setViewportSize({width:390,height:844});
    const slot=()=>p.locator(card(12)).boundingBox();
    const pos=await slot();
    await target();assert.deepEqual(await slot(),pos);
    assert.match(await read('#mathHeading'),/K♠/);
    assert.equal(await read('#mathTotal'),'41点');
    await click('#lessonBasics');await click('#introLang');await click('#introStart');
    assert.match(await read('#mathHeading'),/After discarding K♠/);
    assert.deepEqual(await slot(),pos);
    await click('#langBtn');
    await target();await p.clock.runFor(1400);
    await p.setViewportSize({width:1280,height:720});
    await target();await target();await target();await p.clock.runFor(1300);
    assert.equal((await state()).turns,3);
    await review();
    await target();await target();await target();await reveal([5,0]);
    await target();const before=await state();await target();await target();await reveal([0,27]);
    assert.deepEqual(await state(),before);
    await target();await target();await p.clock.runFor(1400);
    await target();await target();await target();await reveal([37,0]);
    await click('#stockBtn');await click('#hintBtn');
    assert.equal(await p.evaluate(()=>__ginTest.hint().cardId),36);
    await target();await target();await reveal([37,0]);
    assert.deepEqual((await state()).scores,[94,92]);
    // Play using only the advice on the table, never the concealed cards.
    async function finish(){
      for(let i=0;i<900;i++){
        const event=await p.evaluate(()=>{
          const g=__ginTest.game();
          if(g.aiBusy)return 'wait';
          if(!nextBtn.hidden){
            if(/まとめを読む|結果を見る/.test(nextBtn.textContent))return 'done';
            nextBtn.click();return 'deal';
          }
          if(!advanceBtn.hidden){advanceBtn.click();return 'reveal';}
          if(g.current===1)return 'wait';
          hintBtn.click();
          const a=__ginTest.hint();
          if(a.type==='pass')passBtn.click();
          else if(a.type==='draw')(a.source==='stock'?stockBtn:discardBtn).click();
          else {
            const select=()=>myCards.querySelector('button[data-card="'+a.cardId+'"]').click();
            select();if(a.knock)knockBtn.click();else select();
          }
          return 'play';
        });
        if(event==='done'){await click('#nextBtn');return;}
        if(event==='wait')await p.clock.runFor(1100);
      }
      assert.fail('The game did not finish.');
    }
    await finish();await click('#freeNext');
    assert.ok(!await p.locator('#lessonNotes').isVisible());
    assert.match(await read('#roundLabel'),/一局勝負/);
    const guest=await read('#aiName');
    await finish();assert.equal((await state()).round,1);
    await click('#retryBtn');assert.equal(await read('#aiName'),guest);
    await finish();await click('#freeNext');assert.notEqual(await read('#aiName'),guest);
    await click('#leaveBtn');await click('#toList');await click('#freeMatch');
    await finish();assert.ok(Math.max(...(await state()).scores)>=100);
    await click('#toList');await click('#drawJob');await click('#freeBack');
    await p.clock.runFor(50);assert.ok(await p.locator('#drawJob').isVisible());
    await click('#drawJob');await p.clock.runFor(500);
    await click('#freeGoal');await click('#guideClose');
    await click('#redrawJob');await p.clock.runFor(500);
    await shot('preview');await click('#acceptJob');
    const start=await state();
    await click('#hintBtn');await click('#historyBtn');await click('#closeBtn');
    await finish();assert.match(await read('#result'),/本人が続けていたら/);
    const comparison=await read('#result');
    await click('#retryBtn');assert.deepEqual(await state(),start);
    await finish();assert.equal(await read('#result'),comparison);
    await click('#freeNext');await p.clock.runFor(500);await click('#acceptJob');
    await click('#leaveBtn');await click('#toRoom');
    assert.equal(await invites(),room);
    assert.deepEqual(await save(),saved);
    assert.deepEqual(await p.evaluate(()=>writes),[]);
    await click('#rankingSheet');await click('[data-play]');
    assert.deepEqual(await state(),league);
    assert.deepEqual(errors,[]);
    console.log('PASS: six lessons + rewind, random round and match, improvised requests, replay, zero writes and league resume');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
