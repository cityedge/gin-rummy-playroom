const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium,rootUrl,outputDir}=require('./runtime.cjs');

(async()=>{
  const {runMatch}=await import('../../src/simulation/runner.mjs');
  const {baselineV4,policyFromDefinition}=await import('../../src/agents/policies.mjs');
  const {ROSTER}=await import('../../src/ui/roster.mjs');
  const {clubKey,recordsKey}=await import('../../src/daida/records.mjs');
  const browser=await chromium.launch({headless:true});
  try {
    const p=await browser.newPage({offline:true,viewport:{width:1586,height:992},reducedMotion:'reduce'});
    p.setDefaultTimeout(3500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(!/^(file:|data:)/.test(r.url()))errors.push(r.url());});
    // Only the browser's random inputs are fixed. No test hooks in the shipped file.
    await p.addInitScript(()=>{
      Math.random=()=>0;
      const seeds=[8,15,16];
      const original=crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues=a=>{
        if(a instanceof Uint32Array && a.length===2 && seeds.length){
          a.set([123,seeds.shift()]);return a;
        }
        return original(a);
      };
    });
    await p.clock.install({time:new Date('2026-10-20T08:30:00Z')});
    await p.clock.pauseAt(new Date('2026-10-20T08:31:00Z'));
    const click=s=>p.locator(s).click();
    const read=s=>p.locator(s).innerText();
    const run=()=>p.clock.runFor(5200);
    const shot=name=>p.screenshot({path:path.join(outputDir,name+'.png')});
    const saved=key=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
    const cast=()=>p.locator('#lounge [data-portrait]').evaluateAll(ns=>ns.map(n=>n.dataset.portrait));
    const id='candidate-134',opponent=ROSTER.find(e=>e.definition.id===id);
    const scores=()=>p.locator('.scores strong').evaluateAll(ns=>ns.map(n=>Number(n.textContent)));
    const card=n=>'#myCards button[data-card="'+n+'"]';
    await p.goto(rootUrl+'dist/gin_rummy.html');
    const lineup=await cast();
    assert.equal(lineup.length,10);
    assert.equal(new Set(lineup).size,10);
    assert.equal(await p.locator('.invitation').count(),4);
    assert.equal(await p.locator('.offer').count(),3);
    await click('.invitation:first-child .guestName');
    assert.match(await read('#castPage h3'),/レイコ/);
    await click('#castClose');await click('#matchProgress');
    assert.equal(await p.locator('.slot:disabled').count(),32);
    await click('#collectionBtn');
    assert.equal(await p.locator('.slot:disabled').count(),48);
    await click('#collectionBtn');await click('#langBtn');
    assert.deepEqual(await cast(),lineup);
    assert.equal(await saved(clubKey),null);
    await click('#langBtn');await click('.invitation:first-child .take');
    assert.equal(await read('#aiName'),'レイコ');
    assert.equal(await read('#youName'),'あなた');
    assert.deepEqual(await scores(),[0,0]);
    assert.equal((await saved(clubKey)).matches[id].last,null);
    await p.selectOption('#speed','3');
    await click('#hintBtn');
    const advice=await read('#asideHint');
    await click('#historyBtn');
    assert.equal(await p.locator('#beforeSeat').isVisible(),false);
    assert.match(await read('#scoringRule'),/最終点差/);
    await click('#closeBtn');await click('#hintBtn');
    assert.equal(await read('#asideHint'),advice);
    await shot('regular-table');

    async function play(seed) {
      const archive=runMatch({policies:[baselineV4,policyFromDefinition(opponent.definition)],seed,logLevel:'debug'});
      for(const r of archive.rounds){
        if(r.round>1)await click('#nextBtn');
        await run();
        for(const step of archive.decisions.filter(d=>d.round===r.round && d.player===0)){
          const action=step.action;
          if(action.type==='pass')await click('#passBtn');
          else if(action.type==='draw')await click(action.source==='stock'?'#stockBtn':'#discardBtn');
          else{
            await click(card(action.cardId));
            await click(action.knock?'#knockBtn':card(action.cardId));
          }
          if(action.type!=='draw')await run();
        }
        assert.deepEqual(await scores(),r.scores,seed+' round '+r.round);
      }
      await click('#nextBtn');
      assert.doesNotMatch(await read('#result'),/undefined|NaN/);
      console.log(seed,archive.match.scores,archive.match.roundCount+' rounds, '+archive.match.actions+' actions');
    }
    await play('123-8');
    assert.match(await read('#result'),/0勝 1敗/);
    await click('#toList');
    assert.equal(await p.locator('.slot:disabled').count(),31);
    assert.match(await read('.rival.revealed'),/レイコ/);
    await click('.rival.revealed');await click('#previewPlay');
    assert.deepEqual(await scores(),[0,0]);
    assert.match(await read('#line0'),/追いつ/);
    await play('123-15');
    assert.match(await read('#result'),/2,110/);
    await shot('regular-result');
    await click('#closeBtn');await click('#playTable');
    assert.match(await read('#result'),/1勝 1敗/);
    await click('#retryBtn');await run();
    assert.deepEqual(await scores(),[0,0]);
    await click('#historyBtn');
    assert.match(await read('#history'),/五分/);
    await click('#closeBtn');await click('#leaveBtn');await click('#toRoom');await run();
    assert.deepEqual((await saved(clubKey)).matches[id],{wins:1,losses:1,last:'win',best:2110});
    assert.equal(await saved(recordsKey),null);
    await p.reload();
    assert.match(await read('.invitation[data-id="'+id+'"] p'),/主役/);
    await click('#rivalsBtn');
    assert.match(await read('.rival.cleared'),/2,110/);
    await shot('opponents');
    await click('#langBtn');
    assert.match(await read('.rival.cleared'),/1 W · 1 L/);
    await click('#langBtn');

    // Force a known request featuring Reiko using a disposable, old-format save.
    await p.evaluate(k=>localStorage.setItem(k,JSON.stringify({curtain:null})),recordsKey);
    await p.reload();await click('#collectionBtn');await click('.slot[data-id=curtain]');await click('#previewPlay');
    assert.match(await read('#line0'),/最後の場面/);
    await click('#historyBtn');
    assert.equal(await p.locator('#history article').count(),1);
    assert.ok(await p.locator('#beforeSeat').isVisible());
    await click('#closeBtn');await p.selectOption('#speed','3');
    for(const n of [1,32,41]){
      if(n!==1)await click(n===32?'#stockBtn':'#discardBtn');
      await click(card(n));await click(n===41?'#knockBtn':'#normalBtn');await run();
      if(n===1)assert.match(await read('#line0'),/負かされた/);
    }
    assert.equal((await saved(recordsKey)).curtain,1355);
    await click('#nextBtn');await click('#toRoom');await p.reload();
    assert.match(await read('.invitation[data-id="'+id+'"] p'),/オサム.*助か/);
    await shot('remember');
    await click('#rivalsBtn');await click('.rival.cleared');await click('#previewPlay');
    assert.match(await read('#line0'),/主役/);
    await click('#leaveBtn');await click('#toList');
    assert.equal((await saved(clubKey)).matches[id].losses,1);
    // Visit the remaining 31 guests through the room, switching sizes and
    // languages. Every seat must start, persist, and be replayable without a loss.
    await click('#rivalsBtn');
    const seen=new Set([id]);
    for(let n=1;n<32;n++){
      const guest=p.locator('.invitation:not(:has(small))').first();
      const [width,height]=[[1586,992],[390,844],[320,568],[667,375]][n%4];
      await p.setViewportSize({width,height});
      await click('#langBtn');
      const next=await guest.getAttribute('data-id'),name=await guest.locator('.guestName').innerText();
      assert.ok(!seen.has(next));
      seen.add(next);
      assert.equal(new Set(await cast()).size,10);
      await guest.locator('.take').click();
      assert.equal(await read('#aiName'),name);
      assert.equal(await read('#speaker0'),name);
      assert.equal(await p.locator('#oppCards .back').count(),10);
      assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await click('#leaveBtn');await click('#toRoom');
    }
    await p.reload();await click('#rivalsBtn');
    assert.equal(await p.locator('.rival.revealed').count(),31);
    assert.equal(await p.locator('.rival.cleared').count(),1);
    const {matches}=await saved(clubKey);
    assert.equal(Object.values(matches).reduce((sum,r)=>sum+r.losses+r.wins,0),2);
    assert.deepEqual(errors,[]);
    console.log('Offline club: 32 opponents, both outcomes, rematch, leave, both directions of recall, lists and reload OK.');
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
