const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, rootUrl, outputDir } = require('./runtime.cjs');

(async()=>{
  const {ROSTER}=await import('../../src/ui/roster.mjs');
  const {baselineV4,policyFromDefinition}=await import('../../src/agents/policies.mjs');
  const {observe,legalActions}=await import('../../src/core/engine.mjs');
  const {stream}=await import('../../src/simulation/random.mjs');
  const {runMatch}=await import('../../src/simulation/runner.mjs');
  const {matchSeed,CLUB_LEAGUE_KEY,validClub}=await import('../../src/league/club.mjs');
  const {clubKey,recordsKey}=await import('../../src/daida/records.mjs');
  const ai=id=>policyFromDefinition(ROSTER.find(r=>r.definition.id===id).definition);
  const browser=await chromium.launch();
  try{
    const p=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:1280,height:720}});
    const errors=[];
    p.on('pageerror',e=>{errors.push(e.message);console.error(e);});
    p.on('request',r=>{if(!/^(file:|data:)/.test(r.url()))errors.push(r.url());});
    p.setDefaultTimeout(4800);
    const click=s=>p.locator(s).first().click();
    const read=s=>p.locator(s).innerText();
    const shot=name=>p.screenshot({path:path.join(outputDir,name+'.png')});
    const raw=k=>p.evaluate(k=>localStorage.getItem(k),k);
    const save=async()=>JSON.parse(await raw(CLUB_LEAGUE_KEY));
    const offers=()=>p.locator('[data-play]').evaluateAll(bs=>bs.map(b=>b.dataset.play));
    const test=()=>p.evaluate(()=>({state:__ginTest.engine(),phase:__ginTest.game().phase,busy:__ginTest.game().aiBusy,step:__ginTest.game().showdownStep}));
    await p.clock.install({time:new Date('2026-10-20T08:30:00Z')});
    await p.clock.pauseAt(new Date('2026-10-20T08:31:00Z'));
    await p.goto(rootUrl+'dist/gin_rummy.html?test=1&seed=club-33-47');
    const old='gin-rummy:league:v1';
    await p.evaluate(k=>localStorage.setItem(k,'original'),old);
    assert.equal(await raw(CLUB_LEAGUE_KEY),null);
    assert.equal(await p.locator('.invitation').count(),4);
    assert.equal(await p.locator('.offer').count(),3);
    await click('#rankingSheet');
    const rivals=await offers();
    assert.equal(new Set(rivals).size,3);
    await click('[data-bio]');await click('#castClose');
    await click('#boardRules');assert.match(await read('#guideText'),/33/);await click('#guideClose');
    await click('#boardLang');assert.match(await read('#boardTitle'),/Club League/);
    await click('#boardLang');await click('[data-tab=ranks]');
    assert.equal(await p.locator('#boardBody tbody tr').count(),33);
    assert.match(await read('tr.mine'),/あなた/);
    assert.ok(await p.evaluate(()=>document.querySelector('tr.mine').getBoundingClientRect().bottom<=boardBody.getBoundingClientRect().bottom+1));
    await p.keyboard.press('Escape');
    for(const [width,height] of [[320,640],[390,844],[768,1024],[1024,768],[1280,720]]){
      await p.setViewportSize({width,height});
      assert.ok(await p.evaluate(()=>{const r=rankingSheet.getBoundingClientRect();
        return r.x>=0 && r.right<=innerWidth && (r.bottom<=invites.getBoundingClientRect().top+4||r.right<invites.getBoundingClientRect().left);}));
      await click('#rankingSheet');assert.deepEqual(await offers(),rivals);
      assert.ok(await p.evaluate(()=>boardBody.scrollWidth<=boardBody.clientWidth+1));
      if(width===390||width===1280)await shot('challenges-'+width);
      await click('#boardBack');
    }
    await p.reload();await click('#rankingSheet');assert.deepEqual(await offers(),rivals);
    await click('[data-play]');
    const initial=(await save()).league, seed=matchSeed(initial,0),rng=stream(seed,'policy','A');
    assert.equal(await p.locator('#restartBtn').isVisible(),false);
    assert.match(await read('#youName'),/あなた.*33位/);
    const resume=async()=>{
      await p.reload();await click('#rankingSheet');
      assert.deepEqual(await offers(),[rivals[0]]);
      await click('[data-play]');
    };
    let checkedHint=false,checkedCall=false,checkedAI=false,final;
    for(let i=0;i<900;i++){
      const {state,busy,phase,step}=await test();
      if(busy){
        if(!checkedAI && state.phase==='discard' && state.current===1){
          await resume();assert.deepEqual((await test()).state,state);checkedAI=true;
        }
        await p.clock.runFor(900);continue;
      }
      if(phase==='matchEnd'){final=state;break;}
      if(phase==='roundEnd'){if(state.round===1)await resume();await click('#nextBtn');continue;}
      if(phase==='showdown'){
        if(step===0&&!checkedCall){
          assert.match(await read('.declaration .impact'),/ノック！|ジン！/);
          assert.ok(await p.locator('.impact').evaluate(el=>parseFloat(getComputedStyle(el).fontSize)>40));
          await shot('official-declaration');await resume();
          assert.deepEqual((await test()).state,state);
          assert.equal((await test()).step,0);
          await p.clock.runFor(1400);assert.equal((await test()).step,1);
          checkedCall=true;
        }else await click('#advanceBtn');
        continue;
      }
      if(state.current===1){await p.clock.runFor(900);continue;}
      if(!checkedHint && phase==='discard'){
        await click('#hintBtn');const hint=await p.evaluate(()=>__ginTest.hint());assert.ok(hint);
        await shot('official-table');await click('#leaveBtn');await click('#toRoom');
        assert.match(await read('#rankingSheet'),/続きから/);
        await resume();assert.deepEqual((await test()).state,state);
        await click('#hintBtn');assert.deepEqual(await p.evaluate(()=>__ginTest.hint()),hint);
        checkedHint=true;
      }
      const action=baselineV4.chooseAction(observe(state,0),legalActions(state),rng);
      if(action.type==='pass')await click('#passBtn');
      else if(action.type==='draw')await click(action.source==='stock'?'#stockBtn':'#discardBtn');
      else{
        const card='#myCards button[data-card="'+action.cardId+'"]';
        await click(card);await click(action.knock?'#knockBtn':card);
      }
    }
    assert.ok(checkedHint && checkedCall && checkedAI && final);
    const expected=runMatch({policies:[baselineV4,ai(rivals[0])],seed,logLevel:'summary'}).match;
    assert.deepEqual(final.scores,expected.scores);assert.equal(final.round,expected.roundCount);
    await resume();assert.match(await read('#nextBtn'),/今節の結果/);await click('#nextBtn');
    for(let i=0;i<90&&(await save()).league.pending?.results.length<3;i++)await p.clock.runFor(2);
    const partial=(await save()).league;
    assert.ok(partial.pending.results.length>=3 && partial.pending.results.length<16);
    await p.reload();await click('#rankingSheet');await p.clock.resume();
    await p.locator('.lastResult').waitFor({timeout:45000});
    const {league,active}=await save();assert.equal(active,null);
    assert.equal(league.week,1);assert.equal(league.pending,null);assert.ok(validClub(league,ROSTER));
    assert.deepEqual(league.last.results.slice(0,partial.pending.results.length),partial.pending.results);
    for(let i=1;i<=15;i++){
      const match=runMatch({policies:league.last.pairs[i].map(ai),seed:matchSeed(initial,i),maxActions:2000,logLevel:'summary'}).match;
      assert.deepEqual(league.last.results[i].scores,match.scores);
    }
    await shot('official-week');
    const voices=await p.locator('.rivalIntro p').allTextContents();
    assert.equal(new Set(voices).size,3);
    await click('[data-tab=results]');
    assert.equal(await p.locator('.fixtures>div').count(),16);
    await click('[data-tab=stats]');assert.match(await read('#boardBody'),/100.0%/);
    assert.equal(await raw(old),'original');assert.equal(await raw(clubKey),null);assert.equal(await raw(recordsKey),null);
    await p.evaluate(k=>localStorage.setItem(k,'{broken'),CLUB_LEAGUE_KEY);await p.reload();
    await click('#rankingSheet');assert.match(await read('#boardNotice'),/元の記録/);assert.equal(await raw(CLUB_LEAGUE_KEY),'{broken');
    assert.deepEqual(errors,[]);
    console.log('Offline 33-player league OK · club-33-47',final.scores,final.round,'rounds · all 16 scores matched · reload after',partial.pending.results.length,'results');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
