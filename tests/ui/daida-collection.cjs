const { chromium, rootUrl, outputDir } = require('./runtime.cjs');
const assert = require('node:assert/strict');
const path = require('node:path');

// No fixed offer order, seed override, localStorage injection or test API.
const plays={
  four:'17 s 28 s 0!', granny:'50 s 7 s 4 d 11!', nightcap:'30 s 3 s 36 d 13!',
  'twenty-one':'51 s 33 s 48 s 31!', trap:'6 s 16 s 45 s 38', one:'37!',
  zero:'19 s 31 s 17 s 16 s 15!', thirty:'31 d 6 d 42!', 'last-call':'19 d 28 s 22 s 13 d 14!'
};
(async()=>{
  const {extraRoutes}=await import('../routes.mjs');
  for(const [id,paths] of Object.entries(extraRoutes)) plays[id]=paths[0][1];
  const browser=await chromium.launch({headless:true});
  try {
    const p=await browser.newPage({offline:true,viewport:{width:1280,height:800},reducedMotion:'reduce'});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(3000);
    await p.clock.install({time:new Date('2026-10-20T08:30:00Z')});
    await p.clock.pauseAt(new Date('2026-10-20T08:31:00Z'));
    await p.goto(rootUrl+'dist/gin_rummy.html');
    const click=s=>p.locator(s).click();
    const cleared=new Set();
    while(cleared.size<48){
      const ids=await p.locator('.offer').evaluateAll(nodes=>nodes.map(n=>n.dataset.id));
      const id=ids.find(id=>!cleared.has(id));
      assert.ok(id,'missing fresh request '+ids);
      await click('.offer[data-id="'+id+'"] .take');
      await p.selectOption('#speed','3');
      if(cleared.size%2)await click('#langBtn');
      for(const step of plays[id].split(' ')){
        if(['s','d'].includes(step)){
          await click(step==='s'?'#stockBtn':'#discardBtn');
        }else{
          await click('#myCards button[data-card="'+parseInt(step)+'"]');
          await click(step.endsWith('!')?'#knockBtn':'#normalBtn');
          await p.clock.runFor(1100);
        }
      }
      await p.clock.runFor(4000);
      const status=await p.locator('#status').innerText();
      console.log(id,status);
      assert.match(status,/クリア|cleared/);
      await click('#nextBtn');
      assert.equal(await p.locator('#result article').count(),2);
      assert.doesNotMatch(await p.locator('#result').innerText(),/undefined|NaN/);
      await click('#toRoom');
      cleared.add(id);
    }
    await p.reload();await click('#collectionBtn');
    assert.equal(await p.locator('.slot.cleared').count(),48);
    assert.match(await p.locator('#subtitle').innerText(),/全要請クリア/);
    await p.screenshot({path:path.join(outputDir,'complete.png')});
    await p.setViewportSize({width:390,height:844});
    await click('#langBtn');
    await p.screenshot({path:path.join(outputDir,'complete-mobile.png')});
    await click('.slot[data-id=trap]');await click('#previewPlay');
    assert.match(await p.locator('#requestGoal').innerText(),/Undercut/);
    assert.deepEqual(errors,[]);
    console.log('Full collection persisted and playable.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
