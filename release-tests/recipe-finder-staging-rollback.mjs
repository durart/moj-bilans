import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtemp, rm, cp, readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const baseline='1c67cb7ff52cfd6d7b10e2af259812a139b429c6';
const candidate='122e755109ad9804e44ea7bdf19f8fa2bf6ecea5';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const root=await mkdtemp(join(tmpdir(),'recipe-finder-'));
const live=join(root,'live'), rollback=join(root,'rollback');
const base='http://127.0.0.1:4199/', preview=base+'preview/';
const prodKey='moj-bilans-v1', previewKey='moj-bilans-preview-v27';
const finderKey='moj-bilans-preview-recipe-finder-v1', prodFinderKey='moj-bilans-recipe-finder-v1';
const date=new Date().toISOString().slice(0,10);
const fixture={entries:[{id:'existing',name:'Synthetic existing meal',date,meal:'lunch',grams:100,nutrients:{kcal:100,protein:5,carbs:15,fat:2}}],custom:[],recent:[],water:[],goals:{kcal:2300,protein:160,carbs:240,fat:75,water:2500},dayConfirmations:[],energyExpenditure:[]};
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
let server,browser;
try{
  assert.equal(git('rev-parse',candidate+'^'),baseline);
  const changed=git('diff','--name-only',baseline,candidate).split('\n');
  assert.equal(changed.length,8);assert.ok(changed.every(p=>p.startsWith('preview/')));
  const outside=ref=>git('ls-tree','-r',ref).split('\n').filter(line=>!line.split('\t')[1].startsWith('preview/'));
  assert.equal(outside(baseline).length,283);assert.deepEqual(outside(candidate),outside(baseline));
  assert.equal(git('rev-parse',candidate+':preview'),git('rev-parse','HEAD:preview'));
  for(const [ref,dest] of [[candidate,live],[baseline,rollback]]){
    await mkdir(dest);
    const archive=join(root,ref+'.tar');
    execFileSync('git',['archive','--output',archive,ref]);
    execFileSync('tar',['-xf',archive,'-C',dest]);
  }
  // Build rollback from exact 3.5.0 production sources, not from stale alpha.5 preview.
  execFileSync(process.execPath,['build-staging.mjs'],{cwd:rollback});
  // A rollback is a new deployment, not a reuse of a previously activated cache.
  // Preserve all 3.5.0 application bytes; change only the preview cache revision.
  const rollbackWorkerPath=join(rollback,'preview/sw.js');
  const rollbackWorker=await readFile(rollbackWorkerPath,'utf8');
  assert.ok(rollbackWorker.includes("const CACHE = PREFIX + 'v350-smart-kitchen-scale-preview-1';"));
  await writeFile(rollbackWorkerPath,rollbackWorker.replace("const CACHE = PREFIX + 'v350-smart-kitchen-scale-preview-1';","const CACHE = PREFIX + 'v350-smart-kitchen-scale-rollback-preview-1';"));
  server=spawn(process.execPath,['preview-server.mjs'],{cwd:live,env:{...process.env,PORT:'4199'},stdio:'inherit'});
  let ready=false;
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok){ready=true;break;}}catch{}await pause(200);}
  assert.ok(ready);
  const worker=await readFile(join(live,'preview/sw.js'),'utf8');
  const assets=[...new Set(['index.html','sw.js',...[...worker.matchAll(/'\.\/([^']+)'/g)].map(m=>m[1].split('?')[0])])].filter(p=>p&&!p.endsWith('/'));
  assert.equal(assets.length,73);
  for(const file of assets){
    const res=await fetch(preview+file);assert.equal(res.status,200,file);
    assert.equal(sha(Buffer.from(await res.arrayBuffer())),sha(await readFile(join(live,'preview',file))),file);
  }
  console.log('PASS exact staging archive: 283 unchanged production files and 73 served preview assets');
  browser=await chromium.launch();
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'allow'});
  await context.route('https://world.openfoodfacts.org/**',r=>r.abort());
  await context.addInitScript(({fixture,prodKey,previewKey,finderKey})=>{
    if(!localStorage.getItem(prodKey))localStorage.setItem(prodKey,JSON.stringify(fixture));
    if(!localStorage.getItem(previewKey))localStorage.setItem(previewKey,JSON.stringify(fixture));
    if(location.pathname.includes('/preview/')&&localStorage.getItem(finderKey)===null)
      localStorage.setItem(finderKey,JSON.stringify(['base:egg','base:egg','unknown','<img onerror=alert(1)>',null]));
  },{fixture,prodKey,previewKey,finderKey});
  const prod=await context.newPage(),errors=[];let page=await context.newPage();
  for(const p of [prod,page])p.on('pageerror',e=>errors.push(String(e)));
  const load=async(p,url)=>{await p.goto(url);await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForFunction(()=>!!navigator.serviceWorker.controller);};
  const get=(p,k)=>p.evaluate(key=>localStorage.getItem(key),k);
  const writable=p=>p.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('gotowy do bezpiecznego zapisu'));
  await load(prod,base);await writable(prod);await load(page,preview);await writable(page);
  assert.match(await prod.locator('#appVersion').textContent(),/3\.5\.0/);
  assert.match(await page.locator('#appVersion').textContent(),/3\.6\.0/);
  assert.equal(await prod.locator('#recipeFinderPanel').count(),0);
  const prodRaw=await get(prod,prodKey),before=await get(page,previewKey);
  await page.locator('[data-page="recipes"]').click();
  await page.locator('#recipeFinderPanel summary').click();
  assert.match(await page.locator('#recipeFinderSelected').textContent(),/1$/);
  assert.equal(await page.locator('#recipeFinderChips button').count(),1);
  await page.locator('#recipeFinderSearch').fill('jablko');
  await page.locator('input[value="fruit:apple"]').check();
  await page.locator('#recipeFinderFind').click();
  assert.ok(await page.locator('#recipeBookList .rf-match').count()>0);
  assert.equal(await get(page,previewKey),before);assert.equal(await get(prod,prodKey),prodRaw);
  assert.equal(await get(prod,prodFinderKey),null);
  const scopes=await Promise.all([prod,page].map(p=>p.evaluate(async()=>({scope:(await navigator.serviceWorker.getRegistration()).scope,caches:await caches.keys()}))));
  assert.equal(scopes[0].scope,base);assert.equal(scopes[1].scope,preview);
  for(const s of scopes){assert.ok(s.caches.includes('moj-bilans-cache-v350-smart-kitchen-scale-1'));assert.ok(s.caches.includes('moj-bilans-preview-recipes-v360-smart-recipe-finder-preview-1'));}
  await page.locator('#recipeBookList .rb-card').first().click();
  page.once('dialog',d=>d.dismiss());await page.locator('#recipeBookAdd').click();
  assert.equal(await get(page,previewKey),before);
  page.once('dialog',d=>d.accept());await page.locator('#recipeBookAdd').click();
  await page.waitForFunction(()=>document.querySelector('#recipeBookStatus').textContent.includes('Dodano porcję'));
  const added=await get(page,previewKey),state=JSON.parse(added);
  assert.equal(state.entries.length,JSON.parse(before).entries.length+1);
  assert.ok(state.entries.some(e=>e.recipeId?.startsWith('catalog:')));
  assert.equal(await get(prod,prodKey),prodRaw);
  await context.setOffline(true);await page.reload();await writable(page);
  assert.equal(await get(page,previewKey),added);
  await context.setOffline(false);
  console.log('PASS malformed selection sanitized, explicit diary confirmation, separate production keys and mixed-version offline');
  // Simulate deployment rollback on the same origin. Only the temporary preview directory changes.
  await rm(join(live,'preview'),{recursive:true,force:true});
  await cp(join(rollback,'preview'),join(live,'preview'),{recursive:true});
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
  // A waiting worker may activate between separate browser evaluations.
  // Capture it once; otherwise require proof that the rollback worker already activated.
  await page.waitForFunction(async()=>{
    const reg=await navigator.serviceWorker.getRegistration();
    const waiting=reg?.waiting;
    if(waiting){waiting.postMessage({type:'SKIP_WAITING'});return true;}
    const keys=await caches.keys();
    return reg?.active?.state==='activated'&&!reg.installing&&keys.includes('moj-bilans-preview-recipes-v350-smart-kitchen-scale-rollback-preview-1')&&!keys.includes('moj-bilans-preview-recipes-v360-smart-recipe-finder-preview-1');
  });
  // A controlled tab may still be bound to the old worker during its lifecycle transition.
  // Close only the preview tab; retain the browser context, all storage and the production tab.
  await page.close();
  const rollbackCache='moj-bilans-preview-recipes-v350-smart-kitchen-scale-rollback-preview-1';
  const candidateCache='moj-bilans-preview-recipes-v360-smart-recipe-finder-preview-1';
  await prod.waitForFunction(async({preview,rollbackCache,candidateCache})=>{
    const reg=await navigator.serviceWorker.getRegistration(preview);
    const keys=await caches.keys();
    return reg?.scope===preview&&reg.active?.state==='activated'&&!reg.waiting&&!reg.installing&&
      keys.includes(rollbackCache)&&!keys.includes(candidateCache)&&keys.includes('moj-bilans-cache-v350-smart-kitchen-scale-1');
  },{preview,rollbackCache,candidateCache});
  const expectedHtml=await readFile(join(rollback,'preview/index.html'),'utf8');
  assert.match(expectedHtml,/Wersja aplikacji: <strong>3\.5\.0<\/strong>/);
  for(const path of ['', 'index.html']){
    const served=await fetch(preview+path);assert.equal(served.status,200);assert.equal(await served.text(),expectedHtml);
    const cached=await prod.evaluate(async({rollbackCache,url})=>{
      const cache=await caches.open(rollbackCache);const response=await cache.match(url);
      return response?await response.text():null;
    },{rollbackCache,url:preview+path});
    assert.equal(cached===null?null:sha(cached),sha(expectedHtml),'Rollback cache HTML must equal the exact baseline: '+path);
  }
  page=await context.newPage();page.on('pageerror',e=>errors.push(String(e)));
  await load(page,preview);await writable(page);
  assert.equal(await page.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();return reg?.scope;}),preview);
  assert.ok(await page.evaluate(()=>navigator.serviceWorker.controller?.state==='activated'));
  assert.match(await page.locator('#appVersion').textContent(),/3\.5\.0/);
  assert.equal(await page.locator('#recipeFinderPanel').count(),0);
  assert.equal(await get(page,previewKey),added);assert.equal(await get(prod,prodKey),prodRaw);
  await context.setOffline(true);await page.reload();await writable(page);
  assert.equal(await get(page,previewKey),added);assert.equal(await get(prod,prodKey),prodRaw);
  assert.match(await page.locator('#appVersion').textContent(),/3\.5\.0/);
  assert.equal(await page.locator('#recipeFinderPanel').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS actual staging rollback to 3.5.0: scoped cache transition, exact diary preservation and offline reload');
  await context.close();
}finally{await browser?.close();if(server){server.kill();await pause(200);}await rm(root,{recursive:true,force:true});}
