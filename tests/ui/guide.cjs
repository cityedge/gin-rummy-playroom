const { chromium, rootUrl, outputDir } = require('./runtime.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');

(async () => {
  const browser = await chromium.launch({headless:true});
  const errors = [];
  try {
    const p = await browser.newPage({ offline:true, reducedMotion:'reduce', viewport:{width:1280,height:720} });
    p.setDefaultTimeout(4000);
    p.on('pageerror', e=>errors.push(e.message));
    p.on('console', m=>{ if (['warning','error'].includes(m.type())) errors.push(m.text()); });
    p.on('request', r=>{ if (!/^(file:|data:)/.test(r.url())) errors.push(r.url()); });
    await p.clock.install({time:new Date('2026-10-20T08:30:00Z')});
    await p.clock.pauseAt(new Date('2026-10-20T08:31:00Z'));
    await p.addInitScript(()=>{ Math.random = ()=>0.084; });
    const click = s=>p.locator(s).click();
    const text = s=>p.locator(s).innerText();
    const shot = name=>p.screenshot({path:path.join(outputDir,name+'.png')});
    const resize = (width,height)=>p.setViewportSize({width,height});
    const guide = section=>click('#playGuide [data-page="'+section+'"]');
    const storage = ()=>p.evaluate(()=>JSON.stringify(localStorage));
    const lineup = ()=>p.locator('#lounge [data-portrait]').evaluateAll(ns=>ns.map(n=>n.dataset.portrait));
    const checkLayout = async () => {
      const overflow=await p.evaluate(()=>Array.from(document.querySelectorAll(
        'header nav button, #guideText, .guide-pages button, .offer .goal, #playGuide, .picker-header'
      )).filter(n=>n.offsetWidth && (n.scrollWidth>n.clientWidth+2 || n.getBoundingClientRect().right>innerWidth+1 ||
        n.matches('nav button') && n.scrollHeight>n.clientHeight+3)).map(n=>n.id || n.className));
      assert.deepEqual(overflow,[],JSON.stringify(p.viewportSize()));
    };
    await p.goto(rootUrl+'dist/gin_rummy.html');
    assert.match(await p.title(),/Gin Rummy/);
    const start=await lineup();
    assert.equal(start.length,10);
    assert.equal(await storage(),'{}');
    await shot('club-guide-entry');
    for (const lang of ['ja','en']) {
      if (lang==='en') await click('#langBtn');
      await click('#guideBtn');
      assert.equal(await text('#guideTitle'),lang==='ja'?'プレイガイド':'Play guide');
      assert.equal(await p.locator('.guide-cards span').count(),6);
      await resize(1280,720);
      if(lang==='ja')await shot('club-guide-basics');
      for (const [width,height] of [[320,568],[390,844],[640,960],[720,960],[844,390],[1280,720]]) {
        await resize(width,height);
        await checkLayout();
        await p.locator('#guideText').evaluate(n=>n.scrollTop=n.scrollHeight);
        await guide('terms');
        assert.equal(await p.locator('#guideText').evaluate(n=>n.scrollTop),0);
        assert.match(await text('#guideText'),lang==='ja'?/アンダーカット/:/Undercut/);
        assert.match(await text('#guideText'),lang==='ja'?/レイオフ/:/Layoff/);
        await guide('score');
        assert.match(await text('#guideText'),/27/);
        assert.match(await text('#guideText'),/37/);
        await guide('basics');
      }
      await p.keyboard.press('Escape');
      assert.equal(await p.locator('dialog[open]').count(),0);
      await resize(390,844);
      await click('.offer[data-id="trap"] .goal');
      assert.match(await text('#guideText h3'),lang==='ja'?/アンダーカット/:/undercut/);
      assert.match(await text('#guideText'),lang==='ja'?/同士でもあなたに25点/:/tie still gives you 25/);
      if(lang==='ja')await shot('club-guide-undercut');
      for(const goal of ['match','round','gin','points','five','undercut']) {
        await click('#playGuide [data-goal="'+goal+'"]');
        assert.equal(await p.locator('#playGuide [data-goal][aria-pressed=true]').getAttribute('data-goal'),goal);
        await checkLayout();
      }
      await click('#guideClose');
      assert.deepEqual(await lineup(),start);
      assert.equal(await storage(),'{}');
    }
    await click('.offer[data-id="trap"] .take');
    const records=await storage();
    await click('#requestGoal');
    assert.match(await text('#guideText h3'),/undercut/);
    await p.keyboard.press('Escape');
    assert.equal(await storage(),records);
    await click('#leaveBtn'); await click('#toRoom');
    await click('.invitation:first-child .take');
    await click('#guideBtn');
    assert.equal(await p.locator('#playGuide').isVisible(),true);
    await click('#guideClose');

    // A fresh game with a known handoff, no saved state from the first page.
    const q=await browser.newPage({offline:true,reducedMotion:'reduce'});
    q.setDefaultTimeout(4000);
    q.on('pageerror',e=>errors.push(e.message));
    await q.addInitScript(()=>{Math.random=()=>0;});
    await q.clock.install({time:new Date('2026-10-20T08:30:00Z')});
    await q.clock.pauseAt(new Date('2026-10-20T08:31:00Z'));
    await q.goto(rootUrl+'dist/gin_rummy.html');
    await q.click('.offer[data-id="four"] .take');
    await q.click('#guideBtn'); await q.click('#guideClose');
    assert.ok(await q.locator('#myCards .drawn').isVisible());
    await q.click('#myCards [data-card="17"]');
    const preview=await q.innerText('#status');
    await q.click('#guideBtn'); await q.keyboard.press('Escape');
    assert.equal(await q.innerText('#status'),preview);
    await q.click('#normalBtn'); await q.click('#guideBtn');
    await q.clock.runFor(15000);
    assert.equal(await q.innerText('#aiFocusLabel'),'');
    await q.click('#guideClose'); await q.clock.runFor(900);
    assert.equal(await q.innerText('#aiFocusLabel'),'PICK');
    await q.close();

    assert.deepEqual(errors,[]);
    console.log('Offline guide OK: JA/EN, six widths, all goal types, no reveal, same hand, pause/resume.');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
