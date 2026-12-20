const { chromium, rootUrl, outputDir }=require('./runtime.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');

(async()=>{
  const {requests,castFor,goalLabel}=await import('../../src/daida/requests.mjs');
  const {recordsKey,clubKey}=await import('../../src/daida/records.mjs');
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1280,height:720}});
    p.setDefaultTimeout(4200);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message);});
    await p.addInitScript(()=>{Math.random=()=>0;});
    const click=s=>p.locator(s).first().click();
    const read=s=>p.innerText(s);
    const storage=()=>p.evaluate(()=>JSON.stringify({...localStorage}));
    const closed=async()=>assert.ok(await p.evaluate(()=>ginApp.classList.contains('inRoom')&&!seatPreview.open));
    const shot=name=>p.screenshot({path:path.join(outputDir,'preview-'+name+'.png')});
    await p.goto(rootUrl+'dist/gin_rummy.html');
    const empty=await storage();
    for(const area of ['.headshot','.invitation p','.pairArt','.offerInfo b','.currentScore']){
      await click(area);
      assert.ok(await p.locator('#seatPreview').isVisible());
      assert.match(await read('.previewRecord'),/未挑戦|未対戦/);
      await p.keyboard.press('Escape');await closed();
    }
    assert.equal(await storage(),empty);
    await click('.offer[data-id=four] .pairArt');await click('#previewGoal');
    assert.match(await read('#guideText'),/100/);
    await click('#guideClose');await click('.previewPerson:last-child');
    assert.match(await read('#castPage h3'),/ユキノ/);
    await click('#castClose');await click('#previewBack');await closed();
    assert.equal(await storage(),empty);
    await click('#collectionBtn');assert.equal(await p.locator('.slot:disabled').count(),48);
    await click('#collectionBtn');await click('.offer[data-id=four] .pairArt');await click('#previewPlay');
    assert.equal(await p.locator('#myCards button').count(),11);
    await click('#leaveBtn');await click('#toList');await click('.slot.revealed');
    assert.match(await read('.previewRecord'),/未クリア/);
    assert.match(await read('.previewRecord strong'),/—/);
    await click('#previewClose');await closed();
    const records=Object.fromEntries(requests.map((r,i)=>[r.id,i%2?null:1345]));
    assert.equal(await p.locator('.slot.revealed').count(),1);
    await p.evaluate(([key,records,club])=>{
      localStorage.setItem(key,JSON.stringify(records));
      localStorage.setItem(club,JSON.stringify({matches:{'candidate-134':{wins:3,losses:2,best:2020,last:'win'}},memories:{}}));
    },[recordsKey,records,clubKey]);
    await p.reload();await click('#collectionBtn');
    const before=await storage();
    await click('.slot[data-id=four]');await shot('request');await click('#previewBack');
    for(const [width,height,locale] of [[1280,720,'ja'],[320,568,'en'],[390,844,'ja'],[667,375,'en']]){
      await p.setViewportSize({width,height});
      if(await p.locator('html').getAttribute('lang')!==locale)await click('#langBtn');
      for(const req of requests){
        const data=await p.evaluate(id=>{
          const card=document.querySelector('.slot[data-id="'+id+'"]');
          card.click();
          return {
            open:seatPreview.open, title:previewTitle.innerText,
            pair:[...previewBody.querySelectorAll('[data-profile]')].map(el=>el.dataset.profile),
            goal:previewGoal.innerText, score:document.querySelector('.previewPair strong').innerText,
            best:document.querySelector('.previewRecord strong').innerText,
            fits:[seatPreview,previewBody,previewPlay,previewBack].every(el=>el.scrollWidth<=el.clientWidth+1) &&
              previewPlay.getBoundingClientRect().bottom<=innerHeight
          };
        },req.id);
        assert.ok(data.open && data.fits,JSON.stringify({width,id:req.id,data}));
        assert.deepEqual(data.pair,castFor(req));
        assert.equal(data.title,req.title[locale==='ja'?0:1]);
        assert.ok(data.goal.includes(goalLabel(req.goal,locale)));
        assert.equal(data.score,req.scores.join(' – '));
        assert.equal(data.best,records[req.id]?'1,345':'—');
        await p.evaluate(()=>previewBack.click());
      }
      await click('.slot[data-id=till]');
      const top=await p.evaluate(()=>entries.scrollTop);
      assert.ok(top>0);
      await shot('list-'+width);await click('#previewBack');
      assert.equal(await p.evaluate(()=>entries.scrollTop),top);
      await closed();
    }
    await click('#rivalsBtn');await click('.rival.cleared');
    assert.match(await read('.previewRecord'),/3 W · 2 L/);
    assert.equal(await read('.previewRecord strong'),'2,020');
    await click('.previewPerson');await click('#castLang');await click('#castClose');
    assert.match(await read('.previewRecord'),/3勝 2敗/);
    await click('#previewBack');await closed();
    assert.equal(await storage(),before);assert.deepEqual(errors,[]);
    console.log('Previews OK: 48 requests x 4 viewports, JA/EN, opponent record, profiles, guide, list position and unchanged saves');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
