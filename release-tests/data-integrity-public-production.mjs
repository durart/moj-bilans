import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const root=process.cwd();
const base='https://durart.github.io/moj-bilans/';
const productionKey='moj-bilans-v1', previewKey='moj-bilans-preview-v27';
const date=new Date().toISOString().slice(0,10);
const fixture={entries:[{id:'old',name:'Existing',date,meal:'lunch',grams:100,nutrients:{kcal:100,protein:5,carbs:15,fat:2}}],custom:[],recent:[],water:[],goals:{kcal:2300,protein:160,carbs:240,fat:75,water:2500}};
let browser;
async function fetchPublic(url){
  for(let attempt=1;attempt<=4;attempt++){
    try{
      const response=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)});
      if(![429,500,502,503,504].includes(response.status)||attempt===4)return response;
      console.log('RETRY HTTP '+response.status+' '+url+' attempt '+attempt);
      await response.body?.cancel();
    }catch(error){if(attempt===4)throw error;console.log('RETRY '+error.message+' '+url);}
    await new Promise(resolve=>setTimeout(resolve,attempt*1000));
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
  console.log('PASS 64/64 public preview and 64/64 public production assets by SHA256');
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
  assert.match(await prod.locator('#appVersion').innerText(),/3\.2\.1/);
  assert.match(await preview.locator('#appVersion').innerText(),/3\.2\.1/);
  const originalProd=await read(prod,productionKey),originalPreview=await read(preview,previewKey);
  assert.deepEqual(JSON.parse(originalProd),fixture);
  assert.deepEqual(JSON.parse(originalPreview),fixture);
  console.log('PASS existing synthetic diary preserved at startup');
  await water(preview);assert.equal(await read(prod,productionKey),originalProd);
  assert.notEqual(await read(preview,previewKey),originalPreview);
  const newPreview=await read(preview,previewKey);
  await water(prod);assert.equal(await read(preview,previewKey),newPreview);
  assert.notEqual(await read(prod,productionKey),originalProd);
  const newProd=await read(prod,productionKey);
  const second=await context.newPage();await second.goto(base+'preview/');
  await second.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('Inne okno'));
  await water(second);assert.equal(await read(preview,previewKey),newPreview);
  await second.close();
  console.log('PASS second public staging tab cannot overwrite writer');
  const secondProd=await context.newPage();await secondProd.goto(base);
  await secondProd.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('Inne okno'));
  await water(secondProd);assert.equal(await read(prod,productionKey),newProd);
  await secondProd.close();
  console.log('PASS second public production tab cannot overwrite writer');
  const scopes=await Promise.all([prod,preview].map(p=>p.evaluate(async()=>({scope:(await navigator.serviceWorker.getRegistration()).scope,caches:await caches.keys()}))));
  assert.equal(scopes[0].scope,base);assert.equal(scopes[1].scope,base+'preview/');
  for(const s of scopes){assert.ok(s.caches.includes('moj-bilans-cache-v321-data-integrity-7'));assert.ok(s.caches.includes('moj-bilans-preview-recipes-v321-data-integrity-preview-7'));}
  await preview.locator('.nav-item[data-page="settings"]').click();
  const snapshot={app:'MojBilans',version:6,...JSON.parse(newPreview),goals:{...JSON.parse(newPreview).goals,kcal:2001}};
  await preview.locator('#importData').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(snapshot))});
  await preview.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).goals.kcal===2001,previewKey);
  assert.equal(await read(prod,productionKey),newProd);
  const checkpoint=await preview.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('moj-bilans-preview-copies-v27',1);
    req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,q=db.transaction('copies').objectStore('copies').getAll();q.onsuccess=()=>{db.close();resolve(q.result.find(x=>x.kind==='before-restore'));};q.onerror=()=>{db.close();reject(q.error);};};
  }));
  assert.equal(checkpoint.originalRaw,newPreview);
  const prodCheckpoints=await prod.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('moj-bilans-kopie-lokalne-v1',1);req.onerror=()=>reject(req.error);
    req.onupgradeneeded=()=>req.result.createObjectStore('copies',{keyPath:'id'});
    req.onsuccess=()=>{const db=req.result,q=db.transaction('copies').objectStore('copies').getAll();q.onsuccess=()=>{db.close();resolve(q.result.filter(x=>x.kind==='before-restore').length);};q.onerror=()=>{db.close();reject(q.error);};};
  }));
  assert.equal(prodCheckpoints,0);
  const previewRestored=await read(preview,previewKey);
  await prod.locator('.nav-item[data-page="settings"]').click();
  const productionSnapshot={app:'MojBilans',version:6,...JSON.parse(newProd),goals:{...JSON.parse(newProd).goals,kcal:2101}};
  const importFile=payload=>({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
  await prod.locator('#importData').setInputFiles(importFile({...productionSnapshot,entries:[{...productionSnapshot.entries[0],date:'2026-02-30'}]}));
  await prod.waitForFunction(()=>document.querySelector('#importData').value==='');
  assert.equal(await read(prod,productionKey),newProd);
  await prod.locator('#importData').setInputFiles(importFile(productionSnapshot));
  await prod.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).goals.kcal===2101,productionKey);
  const restoredProd=await read(prod,productionKey);
  assert.equal(await read(preview,previewKey),previewRestored);
  const productionPoint=await prod.evaluate(()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('moj-bilans-kopie-lokalne-v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{
      const db=req.result,q=db.transaction('copies').objectStore('copies').getAll();
      q.onsuccess=()=>{db.close();resolve(q.result.find(x=>x.kind==='before-restore'));};q.onerror=()=>{db.close();reject(q.error);};
    };
  }));
  assert.equal(productionPoint.originalRaw,newProd);
  assert.deepEqual(JSON.parse(productionPoint.json).entries,JSON.parse(newProd).entries);
  console.log('PASS production invalid import rejected, valid import creates verified checkpoint without touching staging');
  await context.setOffline(true);
  await prod.goto(base+'?offline=1');await writable(prod);await preview.goto(base+'preview/?offline=1');await writable(preview);
  assert.equal(await read(prod,productionKey),restoredProd);
  assert.equal(JSON.parse(await read(preview,previewKey)).goals.kcal,2001);
  await water(preview);assert.equal(await read(prod,productionKey),restoredProd);
  const offlinePreview=await read(preview,previewKey);
  await water(prod);assert.equal(await read(preview,previewKey),offlinePreview);
  assert.equal(JSON.parse(await read(prod,productionKey)).water.length,JSON.parse(restoredProd).water.length+1);
  assert.deepEqual(errors,[]);
  console.log('PASS public mixed version: production 3.2.1, preview 3.2.1, scoped caches, independent writes, verified checkpoints and offline restart');
  await context.close();
}finally{if(browser)await browser.close();}
