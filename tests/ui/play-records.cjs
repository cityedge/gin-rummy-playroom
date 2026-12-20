const { chromium,rootUrl,outputDir }=require('./runtime.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
  const {ROSTER}=await import('../../src/ui/roster.mjs');
  const {newClub,choices,begin,record,settle,CLUB_LEAGUE_KEY:key}=await import('../../src/league/club.mjs');
  const {clubKey,recordsKey}=await import('../../src/daida/records.mjs');
  const {TENDENCIES_KEY:style}=await import('../../src/ui/tendency-storage.mjs');
  const {emptyTendencies}=await import('../../src/evaluation/play-tendencies.mjs');
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({offline:true,viewport:{width:1280,height:720}});
    p.setDefaultTimeout(4600);
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
    const click=s=>p.locator(s).first().click(), read=s=>p.innerText(s);
    const save=()=>p.evaluate(()=>({...localStorage}));
    const shot=name=>p.screenshot({path:path.join(outputDir,'records-'+name+'.png')});
    await p.goto(rootUrl+'dist/gin_rummy.html?seed=records-test');
    await click('#recordsBtn');
    assert.equal(await p.locator('[data-dot]').count(),32);
    assert.deepEqual(await save(),{});
    await click('#recordsClose');
    const stats={...emptyTendencies(),actions:320,openingChoices:15,openingPasses:10,drawChoices:140,discardDrawChoices:45,stockThrowbacks:38,stockDiscardTurns:95,discardTurns:160,knockChances:20,knocks:11,normalKnocks:9,normalKnockDeadwood:37,gins:2};
    let league=newClub(ROSTER,'records-test');
    league=begin(league,choices(league)[0].id);
    for(let i=0;i<16;i++)league=record(league,i,{winner:0,status:'complete',scores:[101,80]});
    league=settle(league);
    const fixture={
      [key]:JSON.stringify({league,active:null}),[style]:JSON.stringify(stats),
      [clubKey]:JSON.stringify({matches:{'candidate-134':{wins:4,losses:4,best:2050,last:'win'}},memories:{'candidate-242':{id:'four',recent:true,success:true}}}),
      [recordsKey]:JSON.stringify({four:1345,granny:null}),unrelated:'keep'
    };
    const inject=async data=>{await p.evaluate(data=>{for(const [k,v] of Object.entries(data))localStorage.setItem(k,v);},data);await p.reload();};
    await inject(fixture);
    await click('#recordsBtn');
    assert.equal(await p.locator('[data-dot]').count(),33);
    assert.equal(await p.locator('[data-peer]').count(),3);
    assert.match(await read('#mapFocus'),/55.6%/);
    assert.match(await read('.mapKey'),/ノック率/);
    assert.deepEqual(await p.locator('#mapFocus dd').allTextContents(),['32.1%','40.0%','55.0%','55.6%']);
    const point=()=>p.locator('[data-dot=you]').evaluate(el=>[parseFloat(el.style.left),parseFloat(el.style.bottom),el.getBoundingClientRect().width,getComputedStyle(el).borderStyle]);
    const initial=await point();
    assert.ok(Math.abs(initial[0]-(45/140*100-10)/45*100)<.01);
    assert.equal(initial[1],50);
    assert.ok(Math.abs(initial[2]-Math.sqrt(49+527*.55))<.02);
    await shot('sample');
    await click('[data-peer]');
    const who=await p.inputValue('#mapPicker');
    await click('[data-sheet]');await click('#castLang');await click('#castClose');
    assert.equal(await p.inputValue('#mapPicker'),who);assert.match(await read('#mapFocus'),/Profile/);
    for(const [width,height] of [[320,568],[390,844],[667,375],[768,1024],[1280,720]]){
      await p.setViewportSize({width,height});
      for(let i=0;i<2;i++){
        await click('#recordsLang');
        assert.ok(await p.evaluate(()=>recordsContent.scrollWidth<=recordsContent.clientWidth+1));
        for(const id of [who,'you','candidate-251']){
          await p.selectOption('#mapPicker',id);
          assert.equal(await p.getAttribute('[data-dot][aria-pressed=true]','data-dot'),id);
        }
      }
    }
    await click('#recordsLang');await click('[data-view=style]');
    assert.equal(await p.locator('.myStyle dt').count(),5);
    assert.match(await read('.myStyle'),/4.1 点/);
    await click('#recordsClose');assert.deepEqual(await save(),fixture);
    await click('#rankingSheet');await click('[data-tab=stats]');
    assert.doesNotMatch(await read('#boardBody'),/傾向/);
    await click('[data-tab=play]');await click('[data-play]');
    assert.equal(await p.locator('#recordsBtn').isVisible(),false);
    await click('#leaveBtn');await click('#toRoom');
    const paused=await save();assert.ok(JSON.parse(paused[key]).active);
    const reset=async type=>{await click('[data-view=reset]');await click('[data-erase='+type+']');};
    await click('#recordsBtn');
    await reset('all');assert.match(await read('#eraseText'),/2件発見/);await p.keyboard.press('Escape');
    assert.deepEqual(await save(),paused);
    await reset('style');await click('#doErase');
    const afterStyle={...paused};delete afterStyle[style];assert.deepEqual(await save(),afterStyle);
    await click('[data-view=map]');assert.equal(await p.locator('[data-dot]').count(),32);
    await inject({[style]:fixture[style]});
    await click('#recordsBtn');await reset('league');await click('#cancelErase');
    assert.deepEqual(await save(),paused);
    await reset('league');await click('#doErase');
    const afterLeague={...fixture};delete afterLeague[key];assert.deepEqual(await save(),afterLeague);
    await click('[data-view=map]');assert.match(await read('#mapFocus'),/50.0%/);
    assert.deepEqual(await point(),initial);
    await click('#recordsClose');assert.match(await read('#rankingSheet'),/33位/);
    await p.reload();await click('#rankingSheet');assert.equal(await p.locator('[data-play]').count(),3);
    await click('#boardBack');await click('#recordsBtn');await reset('all');await click('#doErase');
    await click('#recordsClose');assert.deepEqual(await save(),{unrelated:'keep'});
    assert.match(await read('#matchProgress'),/0\/32/);assert.match(await read('#jobProgress'),/0\/48/);
    await p.reload();assert.deepEqual(await save(),{unrelated:'keep'});
    // Reset while other tables are computing. Old callbacks must never restore a deleted league.
    const pending=record(begin(league,choices(league)[0].id),0,{status:'complete',winner:0,scores:[110,70]});
    await inject({[key]:JSON.stringify({league:pending,active:null})});
    await p.evaluate(()=>{
      rankingSheet.click();boardBack.click();recordsBtn.click();
      document.querySelector('[data-view=reset]').click();
      document.querySelector('[data-erase=league]').click();doErase.click();
    });
    await p.evaluate(()=>new Promise(resolve=>setTimeout(resolve,100)));
    assert.deepEqual(await save(),{unrelated:'keep'});
    await inject({[style]:JSON.stringify({...stats,discardDrawChoices:140,stockThrowbacks:95,knocks:20,gins:11})});
    await click('#recordsBtn');assert.deepEqual(await point(),[100,100,24,'solid']);
    assert.match(await read('#mapFocus'),/100.0%/);
    for(const knockChances of [0,1]){
      await inject({[style]:JSON.stringify({...emptyTendencies(),actions:2,drawChoices:1,stockDiscardTurns:1,discardTurns:1,knockChances})});
      await click('#recordsBtn');
      assert.deepEqual(await point(),knockChances?[0,0,7,'solid']:[0,0,12,'dashed']);
    }
    assert.deepEqual(errors,[]);
    console.log('Play records OK · five viewports · 33 dots · scoped resets, cancel, reload, suspended week and unrelated data preserved');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
