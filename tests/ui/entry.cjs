const {chromium,rootUrl}=require('./runtime.cjs');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');

// Serve the same tree at both Pages locations. Unknown files must fail, not fall back to the root.
const root=path.resolve(__dirname,'../..');
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.css':'text/css','.png':'image/png'};
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const route=url.pathname.replace(/^\/gin-rummy\//,'/');
  if(route==='/favicon.ico')return res.writeHead(204).end();
  const file=path.resolve(root,'.'+route+(route.endsWith('/')?'index.html':''));
  const type=types[path.extname(file)];
  if(!file.startsWith(root+path.sep)||!type)return res.writeHead(404).end();
  try{
    const data=await fs.readFile(file);
    res.writeHead(200,{'Content-Type':type}).end(data);
  }catch{res.writeHead(404).end();}
});

(async()=>{
  const browser=await chromium.launch();
  try{
    await new Promise((ok,fail)=>server.once('error',fail).listen(0,'127.0.0.1',ok));
    const host='http://127.0.0.1:'+server.address().port;
    const suffix='?seed=entry-check#lounge';
    for(const base of [rootUrl,host+'/',host+'/gin-rummy/']){
      const offline=base===rootUrl;
      const page=await browser.newPage({offline,viewport:{width:1280,height:720}});
      page.setDefaultTimeout(6500);
      const errors=[],requests=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('request',r=>requests.push(r.url()));
      page.on('response',r=>{if(!r.ok()&&r.status()!==304)errors.push(r.url());});
      page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
      await page.goto(base+(offline?'index.html':'')+suffix,{waitUntil:'commit'});
      if(offline)await page.waitForURL(base+'dist/gin_rummy.html'+suffix);
      await page.waitForSelector('.invitation');
      const title='Gin Rummy Playroom v'+require('../../package.json').version;
      assert.equal(await page.title(),title);
      assert.equal(await page.innerText('#brand'),title);
      assert.equal(await page.locator('vite-error-overlay, nextjs-portal').count(),0);
      assert.equal(page.url(),base+(offline?'dist/gin_rummy.html':'')+suffix);
      assert.equal(requests.includes(base+'src/ui/app.mjs'),!offline);
      if(offline)assert.ok(requests.every(url=>/^(file:|data:)/.test(url)));
      assert.equal(await page.locator('.invitation').count(),4);
      assert.equal(await page.locator('.offer').count(),3);
      await page.click('#freeSign');
      assert.equal(await page.locator('[data-lesson]').count(),6);
      await page.click('#firstLesson');
      await page.click('#introStart');
      assert.equal(await page.locator('#myCards .lesson-target').count(),3);
      await page.click('#leaveBtn');
      await page.click('#toRoom');
      // The paper and both labels share one transform. Only the background is filtered.
      const sheet=page.locator('#rankingSheet');
      const checkSheet=async(angle,scale)=>{
        assert.match(await sheet.innerText(),/ランキング戦\s*あなた\s*33位/);
        const state=await sheet.evaluate(async el=>{
          await Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished));
          const css=getComputedStyle(el), matrix=new DOMMatrix(css.transform);
          return {
            angle:Math.round(Math.atan2(matrix.b,matrix.a)*180/Math.PI),
            scale:Math.round(Math.hypot(matrix.a,matrix.b)*100)/100,
            filter:css.filter, paper:getComputedStyle(el,'::before').transform,
            labels:[...el.children].every(node=>getComputedStyle(node).transform==='none' &&
              node.checkVisibility({opacityProperty:true,visibilityProperty:true}))
          };
        });
        assert.deepEqual(state,{angle,scale,filter:'none',paper:'none',labels:true});
      };
      await checkSheet(-6,1);
      await sheet.hover();
      await checkSheet(-2,1.04);
      await page.mouse.move(0,0);
      await checkSheet(-6,1);
      await page.click('#recordsBtn');
      assert.equal(await page.locator('[data-dot]').count(),32);
      assert.match(await page.innerText('.mapKey'),/ノック率/);
      await page.click('#recordsClose');
      await page.click('#rankingSheet');
      await page.locator('[data-play]').first().click();
      await page.waitForSelector('#myCards .card');
      assert.equal(await page.locator('#myCards .card').count(),10);
      assert.deepEqual(errors,[]);
      console.log(offline?'Offline index.html OK':base+' OK');
      await page.close();
    }
  }finally{
    server.close();
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
