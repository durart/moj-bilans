import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const root=process.cwd();
const base='https://durart.github.io/moj-bilans/';
const productionKey='moj-bilans-v1', previewKey='moj-bilans-preview-v27';
const date=new Date().toISOString().slice(0,10);
const shift=(day,offset)=>new Date(Date.parse(day)+offset*86400000).toISOString().slice(0,10);
const weekEnd=shift(date,-((new Date(date+'T12:00:00Z').getUTCDay()+6)%7)-1);
const weekStart=shift(weekEnd,-6);
const allDates=Array.from({length:28},(_,i)=>shift(date,i-28));
const food=(d,kcal)=>({id:'food-'+d,name:'Synthetic meal',date:d,meal:'lunch',grams:100,nutrients:{kcal,protein:100,carbs:250,fat:70}});
const fixture={entries:[{id:'old',name:'Existing',date,meal:'lunch',grams:100,nutrients:{kcal:100,protein:5,carbs:15,fat:2}}],custom:[],recent:[],water:[],goals:{kcal:2300,protein:160,carbs:240,fat:75,water:2500}};
let browser;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
async function fetchPublic(url){
  for(let i=1;i<=4;i++){
    try{
      const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});
      if(![429,500,502,503,504].includes(response.status)||i===4)return response;
      console.log('RETRY HTTP '+response.status+' '+url);await response.body?.cancel();
    }catch(error){if(i===4)throw error;console.log('RETRY '+error.message+' '+url);}
    await pause(i*1000);
  }
}
try{
  const worker=await readFile(join(root,'preview/sw.js'),'utf8');
  const files=[...new Set(['index.html','sw.js',...[...worker.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1].split('?')[0])])].filter(x=>x&&!x.endsWith('/'));
  assert.equal(files.length,64);
  const hash=x=>createHash('sha256').update(x).digest('hex');
  for(const file of files){
    for(const prefix of ['', 'preview/']){
      const r=await fetchPublic(base+prefix+file);assert.equal(r.status,200,prefix+file);
      assert.equal(hash(Buffer.from(await r.arrayBuffer())),hash(await readFile(join(root,prefix,file))),prefix+file);
    }
  }
  for(const prefix of ['', 'preview/']){
    const r=await fetchPublic(base+prefix);assert.equal(r.status,200);
    assert.equal(hash(Buffer.from(await r.arrayBuffer())),hash(await readFile(join(root,prefix,'index.html'))));
  }
  console.log('PASS 64/64 public preview and 64/64 production assets by SHA256');
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'allow'});
  await context.route('https://world.openfoodfacts.org/**',r=>r.abort());
  await context.addInitScript(({fixture,productionKey,previewKey})=>{
    if(!localStorage.getItem(productionKey))localStorage.setItem(productionKey,JSON.stringify(fixture));
    if(!localStorage.getItem(previewKey))localStorage.setItem(previewKey,JSON.stringify(fixture));
  },{fixture,productionKey,previewKey});
  const prod=await context.newPage(),preview=await context.newPage();
  const errors=[];for(const p of [prod,preview]){p.on('pageerror',e=>errors.push(String(e)));p.on('dialog',d=>d.accept());}
  const read=(p,k)=>p.evaluate(key=>localStorage.getItem(key),k);
  const load=async(p,url)=>{await p.goto(url);await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForFunction(()=>navigator.serviceWorker.controller!==null);};
  const writable=p=>p.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('gotowy do bezpiecznego zapisu'));
  const water=p=>p.locator('[data-water="250"]').first().click();
  await load(prod,base);await writable(prod);await load(preview,base+'preview/');await writable(preview);
  assert.match(await prod.locator('#appVersion').innerText(),/3\.3\.0/);
  assert.match(await preview.locator('#appVersion').innerText(),/3\.3\.0/);
  const originalProd=await read(prod,productionKey),originalPreview=await read(preview,previewKey);
  assert.deepEqual(JSON.parse(originalProd),fixture);assert.deepEqual(JSON.parse(originalPreview),fixture);
  console.log('PASS existing synthetic legacy diary preserved on startup');
  await preview.locator('#dayConfirmation').click();
  assert.deepEqual(JSON.parse(await read(preview,previewKey)).dayConfirmations,[date]);
  assert.equal(await read(prod,productionKey),originalProd);
  await water(preview);assert.equal(await read(prod,productionKey),originalProd);
  assert.notEqual(await read(preview,previewKey),originalPreview);
  const newPreview=await read(preview,previewKey);
  await prod.locator('#dayConfirmation').click();
  assert.deepEqual(JSON.parse(await read(prod,productionKey)).dayConfirmations,[date]);
  await water(prod);assert.equal(await read(preview,previewKey),newPreview);
  assert.notEqual(await read(prod,productionKey),originalProd);
  const newProd=await read(prod,productionKey);
  const second=await context.newPage();await second.goto(base+'preview/');
  await second.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('Inne okno'));
  await water(second);assert.equal(await read(preview,previewKey),newPreview);
  await second.close();
  console.log('PASS public staging second tab cannot overwrite writer');
  const secondProd=await context.newPage();await secondProd.goto(base);
  await secondProd.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('Inne okno'));
  await water(secondProd);assert.equal(await read(prod,productionKey),newProd);
  await secondProd.close();
  console.log('PASS public production second tab cannot overwrite writer');
  const scopes=await Promise.all([prod,preview].map(p=>p.evaluate(async()=>({scope:(await navigator.serviceWorker.getRegistration()).scope,caches:await caches.keys()}))));
  assert.equal(scopes[0].scope,base);assert.equal(scopes[1].scope,base+'preview/');
  for(const s of scopes){assert.ok(s.caches.includes('moj-bilans-cache-v330-intelligent-energy-5'));assert.ok(s.caches.includes('moj-bilans-preview-recipes-v330-intelligent-energy-preview-5'));}
  await preview.locator('.nav-item[data-page="settings"]').click();
  const importedEntries=allDates.map(d=>food(d,d>=weekStart&&d<=weekEnd?2300:2500));
  const snapshot={app:'MojBilans',version:7,...JSON.parse(newPreview),
    entries:[...importedEntries,food(date,200)],
    dayConfirmations:allDates,
    energyExpenditure:allDates.map(d=>({date:d,restingKcal:2300,activeKcal:500,source:'manual'})),
    weights:allDates.filter((_,i)=>i%3===0).map(d=>({date:d,kg:100})),
    goals:{...JSON.parse(newPreview).goals,kcal:2001}};
  const importFile=payload=>({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
  for(const bad of [
    {...snapshot,version:6},
    {...snapshot,dayConfirmations:[allDates[0],allDates[0]]},
    {...snapshot,dayConfirmations:['2026-02-30']},
    {...snapshot,dayConfirmations:[shift(date,-60)]},
    {...snapshot,dayConfirmations:{date:true}},
    {...snapshot,dayConfirmations:['__proto__']},
    {...snapshot,version:8},
    {...snapshot,entries:[...snapshot.entries,{...snapshot.entries[0]}]}
  ]){
    await preview.locator('#importData').setInputFiles(importFile(bad));
    await preview.waitForFunction(()=>document.querySelector('#importData').value==='');
    assert.equal(await read(preview,previewKey),newPreview);
    assert.equal(await read(prod,productionKey),newProd);
  }
  console.log('PASS eight malformed v7 imports leave both diary namespaces unchanged');
  await preview.locator('#importData').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(snapshot))});
  await preview.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).goals.kcal===2001,previewKey);
  assert.equal(await read(prod,productionKey),newProd);
  const checkpoint=await preview.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('moj-bilans-preview-copies-v27',1);
    req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('copies').objectStore('copies').getAll();q.onsuccess=()=>{db.close();resolve(q.result.find(x=>x.kind==='before-restore'));};q.onerror=()=>{db.close();reject(q.error);};};
  }));
  assert.equal(checkpoint.originalRaw,newPreview);
  assert.deepEqual(JSON.parse(checkpoint.json).dayConfirmations,[date]);
  assert.equal(JSON.parse(checkpoint.json).version,7);
  const restored=await read(preview,previewKey);
  assert.deepEqual(JSON.parse(restored).dayConfirmations,allDates);
  await preview.locator('.nav-item[data-page="history"]').click();
  await preview.locator('[data-history-period="lastWeek"]').click();
  const normalized=txt=>txt.replace(/[\u00a0\u202f ]/g,'');
  const current=normalized(await preview.locator('#energyConfirmed').innerText());
  const previous=normalized(await preview.locator('#energyPreviousWeek').innerText());
  assert.ok(current.includes('7/7')&&current.includes('-3500kcal'),current);
  assert.ok(previous.includes('-2100kcal')&&previous.includes('Różnicasum:-1400kcal'),previous);
  assert.match(await preview.locator('#energyTdee').innerText(),/Orientacyjne TDEE/);
  const contextSnapshot=await preview.evaluate(()=>globalThis.MojBilansNutritionContext.read());
  assert.equal(contextSnapshot.targets.kcal,2001);assert.equal(contextSnapshot.consumed.kcal,200);assert.equal(contextSnapshot.remaining.kcal,1801);
  assert.ok(contextSnapshot.estimatedTdee>2300);
  assert.equal(await read(preview,previewKey),restored);
  console.log('PASS complete weekly comparison -3500 vs -2100, difference -1400; TDEE and context read-only');
  await preview.locator('.nav-item[data-page="settings"]').click();
  const legacy={...snapshot,version:6};delete legacy.dayConfirmations;
  await preview.locator('#importData').setInputFiles(importFile(legacy));
  await preview.waitForFunction(()=>document.querySelector('#importData').value==='');
  const legacyRaw=JSON.parse(await read(preview,previewKey));
  assert.equal(legacyRaw.dayConfirmations,undefined);
  assert.deepEqual(legacyRaw.entries,JSON.parse(restored).entries);
  const savedPoints=await preview.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('moj-bilans-preview-copies-v27',1);
    req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('copies').objectStore('copies').getAll();q.onsuccess=()=>{db.close();resolve(q.result.filter(x=>x.kind==='before-restore'));};q.onerror=()=>{db.close();reject(q.error);};};
  }));
  assert.ok(savedPoints.some(x=>x.originalRaw===restored&&JSON.parse(x.json).dayConfirmations.length===28));
  await preview.locator('#importData').setInputFiles(importFile(snapshot));
  await preview.waitForFunction(()=>document.querySelector('#importData').value==='');
  assert.deepEqual(JSON.parse(await read(preview,previewKey)).dayConfirmations,allDates);
  assert.equal(await read(prod,productionKey),newProd);
  console.log('PASS legacy v6 restore clears confirmations only after verified v7 checkpoint; v7 reimport restores metadata');
  const prodCheckpoints=await prod.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('moj-bilans-kopie-lokalne-v1',1);req.onerror=()=>reject(req.error);
    req.onupgradeneeded=()=>req.result.createObjectStore('copies',{keyPath:'id'});
    req.onsuccess=()=>{const db=req.result,q=db.transaction('copies').objectStore('copies').getAll();q.onsuccess=()=>{db.close();resolve(q.result.filter(x=>x.kind==='before-restore').length);};q.onerror=()=>{db.close();reject(q.error);};};
  }));
  assert.equal(prodCheckpoints,0);
  const previewFinal=await read(preview,previewKey);
  const prodSnapshot={...snapshot,...JSON.parse(newProd),app:'MojBilans',version:7,
    entries:snapshot.entries,dayConfirmations:allDates,energyExpenditure:snapshot.energyExpenditure,
    weights:snapshot.weights,goals:{...snapshot.goals,kcal:2101}};
  await prod.locator('.nav-item[data-page="settings"]').click();
  for(const bad of [
    {...prodSnapshot,version:6},
    {...prodSnapshot,dayConfirmations:[allDates[0],allDates[0]]},
    {...prodSnapshot,dayConfirmations:['2026-02-30']},
    {...prodSnapshot,dayConfirmations:[shift(date,-60)]},
    {...prodSnapshot,dayConfirmations:{date:true}},
    {...prodSnapshot,dayConfirmations:['__proto__']},
    {...prodSnapshot,version:8},
    {...prodSnapshot,entries:[...prodSnapshot.entries,{...prodSnapshot.entries[0]}]}
  ]){
    await prod.locator('#importData').setInputFiles(importFile(bad));
    await prod.waitForFunction(()=>document.querySelector('#importData').value==='');
    assert.equal(await read(prod,productionKey),newProd);
    assert.equal(await read(preview,previewKey),previewFinal);
  }
  await prod.locator('#importData').setInputFiles(importFile(prodSnapshot));
  await prod.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).goals.kcal===2101,productionKey);
  const prodRestored=await read(prod,productionKey);
  assert.deepEqual(JSON.parse(prodRestored).dayConfirmations,allDates);
  assert.equal(await read(preview,previewKey),previewFinal);
  const productionPoints=()=>prod.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('moj-bilans-kopie-lokalne-v1',1);req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{const db=req.result,q=db.transaction('copies').objectStore('copies').getAll();
      q.onsuccess=()=>{db.close();resolve(q.result.filter(x=>x.kind==='before-restore'));};q.onerror=()=>{db.close();reject(q.error);};};
  }));
  assert.ok((await productionPoints()).some(x=>x.originalRaw===newProd&&JSON.parse(x.json).version===7&&JSON.parse(x.json).dayConfirmations[0]===date));
  await prod.locator('.nav-item[data-page="history"]').click();
  await prod.locator('[data-history-period="lastWeek"]').click();
  const pc=normalized(await prod.locator('#energyConfirmed').innerText()), pp=normalized(await prod.locator('#energyPreviousWeek').innerText());
  assert.ok(pc.includes('7/7')&&pc.includes('-3500kcal'),pc);
  assert.ok(pp.includes('-2100kcal')&&pp.includes('Różnicasum:-1400kcal'),pp);
  assert.match(await prod.locator('#energyTdee').innerText(),/Orientacyjne TDEE/);
  const pctx=await prod.evaluate(()=>globalThis.MojBilansNutritionContext.read());
  assert.equal(pctx.targets.kcal,2101);assert.equal(pctx.consumed.kcal,200);assert.equal(pctx.remaining.kcal,1901);
  assert.ok(pctx.estimatedTdee>2300);assert.equal(await read(prod,productionKey),prodRestored);
  await prod.locator('.nav-item[data-page="settings"]').click();
  const plegacy={...prodSnapshot,version:6};delete plegacy.dayConfirmations;
  await prod.locator('#importData').setInputFiles(importFile(plegacy));
  await prod.waitForFunction(()=>document.querySelector('#importData').value==='');
  const plegacyRaw=JSON.parse(await read(prod,productionKey));
  assert.equal(plegacyRaw.dayConfirmations,undefined);
  assert.deepEqual(plegacyRaw.entries,JSON.parse(prodRestored).entries);
  assert.ok((await productionPoints()).some(x=>x.originalRaw===prodRestored&&JSON.parse(x.json).dayConfirmations.length===28));
  await prod.locator('#importData').setInputFiles(importFile(prodSnapshot));
  await prod.waitForFunction(()=>document.querySelector('#importData').value==='');
  assert.deepEqual(JSON.parse(await read(prod,productionKey)).dayConfirmations,allDates);
  const prodFinal=await read(prod,productionKey);
  assert.equal(await read(preview,previewKey),previewFinal);
  console.log('PASS production eight malformed imports, v7 checkpoint, weekly comparison, TDEE, v6 compatibility and isolated v7 reimport');
  await context.setOffline(true);
  await prod.goto(base+'?offline=1');await preview.goto(base+'preview/?offline=1');await writable(preview);
  await writable(prod);assert.equal(await read(prod,productionKey),prodFinal);
  assert.equal(JSON.parse(await read(preview,previewKey)).goals.kcal,2001);
  assert.deepEqual(JSON.parse(await read(preview,previewKey)).dayConfirmations,allDates);
  await preview.locator('#dayConfirmation').click();
  assert.deepEqual(JSON.parse(await read(preview,previewKey)).dayConfirmations,[...allDates,date]);
  await water(preview);assert.equal(await read(prod,productionKey),prodFinal);
  const offlinePreview=await read(preview,previewKey);
  await prod.locator('#dayConfirmation').click();
  assert.deepEqual(JSON.parse(await read(prod,productionKey)).dayConfirmations,[...allDates,date]);
  await water(prod);assert.equal(await read(preview,previewKey),offlinePreview);
  assert.equal(JSON.parse(await read(prod,productionKey)).water.length,JSON.parse(prodFinal).water.length+1);
  assert.deepEqual(errors,[]);
  console.log('PASS public mixed version: production 3.3.0, preview 3.3.0, scoped caches, independent writes, v7 checkpoint and offline confirmation');
  await context.close();
}finally{if(browser)await browser.close();}
