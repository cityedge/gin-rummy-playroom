const { chromium, rootUrl, outputDir } = require('./runtime.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');

(async()=>{
  const {ROSTER}=await import('../../src/ui/roster.mjs');
  const {characterName}=await import('../../src/ui/characters.mjs');
  const {profiles}=await import('../../src/ui/profiles.mjs');
  const browser=await chromium.launch({headless:true});
  try {
    const p=await browser.newPage({offline:true,viewport:{width:1536,height:1024},reducedMotion:'reduce'});
    p.setDefaultTimeout(4500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(['warning','error'].includes(m.type()))errors.push(m.text());});
    await p.addInitScript(()=>{Math.random=()=>0;});
    await p.clock.install({time:new Date('2026-10-20T08:30:00Z')});
    await p.clock.pauseAt(new Date('2026-10-20T08:31:00Z'));
    const click=s=>p.locator(s).click();
    const shot=name=>p.screenshot({path:path.join(outputDir,name+'.png')});
    const read=s=>p.locator(s).innerText();
    await p.goto(rootUrl+'dist/gin_rummy.html');
    assert.equal(await p.title(),'Gin Rummy Playroom v'+require('../../package.json').version);
    assert.equal(await p.locator('dialog[open],iframe,vite-error-overlay').count(),0);
    await click('#castBtn');
    assert.equal(await p.locator('#castGrid button').count(),32);
    await shot('sheet-desktop');
    for(const [width,height,locale] of [[1536,1024,'ja'],[390,844,'en']]){
      await p.setViewportSize({width,height});
      if(locale==='en')await click('#castLang');
      for(const {definition:{id},standing,play} of ROSTER){
        await click('[data-person="'+id+'"]');
        assert.equal(await p.locator('#castGrid [aria-pressed=true]').getAttribute('data-person'),id);
        const text=await read('#castPage');
        assert.ok(text.includes(characterName(id,locale)));
        for(const sentence of profiles[id][locale])assert.ok(text.includes(sentence),sentence);
        for(const value of [standing.winRate,play.discardDraws/play.discardDrawOpportunities,play.knocks/play.knockOpportunities]){
          assert.ok(text.includes((value*100).toFixed(1)+'%'));
        }
        assert.ok(await p.locator('#castPage').evaluate(n=>n.scrollWidth<=n.clientWidth+1),id);
      }
    }
    await click('#castPage summary');
    await shot('sheet-mobile');
    await click('#castLang');
    await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    await click('.offer[data-id=four] .duel button:last-child');
    assert.match(await read('#castPage h3'),/ユキノ/);
    await click('#castClose');
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    await click('.offer[data-id=four] .take');
    await click('#myCards button[data-card="17"]');
    await click('#normalBtn');
    await click('#aiName');
    await p.clock.runFor(15000);
    assert.equal(await read('#aiFocusLabel'),'');
    assert.equal(await p.locator('#oppCards .back').count(),10);
    await click('#castClose');
    await p.clock.runFor(900);
    assert.equal(await read('#aiFocusLabel'),'PICK');
    await p.clock.runFor(3500);
    await click('#youName');
    assert.match(await read('#castPage h3'),/ソウタ/);
    await click('#castClose');
    await click('#leaveBtn');await click('#toRoom');
    // Simulate an old save on this disposable offline context only.
    await p.evaluate(()=>localStorage.setItem('gin-rummy.daida.v1',JSON.stringify({four:1345,zero:null,'twenty-one':null})));
    await p.reload();
    await click('.offer[data-id=snow] .take');
    assert.match(await read('#youName'),/ユキノ/);
    assert.match(await read('#aiName'),/ソウタ/);
    await click('#hintBtn');
    assert.match(await read('#asideHint'),/ユキノ/);
    await click('#castBtn');
    assert.match(await read('#castPage h3'),/ユキノ/);
    await click('#castClose');
    await click('#leaveBtn');await click('#toList');
    assert.match(await read('.slot[data-id=four]'),/1,345/);
    assert.equal(await p.locator('.slot.revealed').count(),3);
    assert.deepEqual(errors,[]);
    console.log('32 profiles x 2 languages, public stats, old save, client reversal and timer pause/resume PASS');
  }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
