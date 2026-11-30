import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const candidate = '2a4a5457de36b2178b316fd5a7cd76cae63c371e';
const baseCommit = '5174ebe8599cb0b8b36f31088552491f5cfee5b8';
const root = await mkdtemp(join(tmpdir(),'bilans-mixed-'));
const archive = join(root,'candidate.tar');
const port=4199, base='http://127.0.0.1:'+port+'/';
const productionKey='moj-bilans-v1', previewKey='moj-bilans-preview-v27';
const date=new Date().toISOString().slice(0,10);
const shift=(day,offset)=>new Date(Date.parse(day)+offset*86400000).toISOString().slice(0,10);
const weekEnd=shift(date,-((new Date(date+'T12:00:00Z').getUTCDay()+6)%7)-1);
const weekStart=shift(weekEnd,-6);
const allDates=Array.from({length:28},(_,i)=>shift(date,i-28));
const food=(d,kcal)=>({id:'food-'+d,name:'Synthetic meal',date:d,meal:'lunch',grams:100,nutrients:{kcal,protein:100,carbs:250,fat:70}});
const recipe={id:'mixed-recipe',name:'Mixed fixture recipe',yieldGrams:400,verification:'recipe-explicit-values',ingredients:[{name:'Rice fixture',grams:200,kcal:200,protein:10,carbs:30,fat:4}]};
const fixture={recipes:[recipe],favorites:[{id:'unknown-macro',name:'Partial favorite',meal:'lunch',items:[{name:'Unknown protein',grams:100,nutrients:{kcal:100,protein:null,carbs:10,fat:5}}]}],entries:[{id:'old',name:'Existing',date,meal:'lunch',grams:100,nutrients:{kcal:100,protein:5,carbs:15,fat:2}}],custom:[],recent:[],water:[],goals:{kcal:2300,protein:160,carbs:240,fat:75,water:2500}};
let server,browser;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try{
  assert.equal(execFileSync('git',['rev-parse',candidate+'^'],{encoding:'utf8'}).trim(),baseCommit);
  const changed=execFileSync('git',['diff','--name-only',baseCommit,candidate],{encoding:'utf8'}).trim().split('\n');
  assert.equal(changed.length,10);assert.ok(changed.every(p=>p.startsWith('preview/')));
  execFileSync('git',['archive','--output',archive,candidate]);
  execFileSync('tar',['-xf',archive,'-C',root]);
  // Use the archive's own server and files, never rebuild preview from root.
  server=spawn(process.execPath,['preview-server.mjs'],{cwd:root,env:{...process.env,PORT:String(port)},stdio:'ignore'});
  let ready=false;for(let i=0;i<50;i++){try{if((await fetch(base)).ok){ready=true;break;}}catch{}await pause(200);}
  assert.ok(ready);
  const worker=await readFile(join(root,'preview/sw.js'),'utf8');
  const prodWorker=await readFile(join(root,'sw.js'),'utf8');
  const assetList=worker=>[...new Set(['index.html','sw.js',...[...worker.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1].split('?')[0])])].filter(x=>x&&!x.endsWith('/'));
  const hash=x=>createHash('sha256').update(x).digest('hex');
  for(const [prefix,list,count] of [['',assetList(prodWorker),64],['preview/',assetList(worker),67]]){
    assert.equal(list.length,count);
    for(const file of list){
      const response=await fetch(base+prefix+file);assert.equal(response.status,200,prefix+file);
      assert.equal(hash(Buffer.from(await response.arrayBuffer())),hash(await readFile(join(root,prefix,file))),prefix+file);
    }
    const response=await fetch(base+prefix);assert.equal(response.status,200);
    assert.equal(hash(Buffer.from(await response.arrayBuffer())),hash(await readFile(join(root,prefix,'index.html'))));
  }
  console.log('PASS 67/67 exact committed preview and 64/64 production assets on mixed-version test origin');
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
  assert.match(await preview.locator('#appVersion').innerText(),/3\.4\.0/);
  const originalProd=await read(prod,productionKey),originalPreview=await read(preview,previewKey);
  assert.deepEqual(JSON.parse(originalProd),fixture);assert.deepEqual(JSON.parse(originalPreview),fixture);
  assert.equal(await prod.locator('#nutritionAssistant').count(),0);
  await preview.locator('#nutritionAssistant summary').click();
  const recipeCard=()=>preview.locator('#assistantMeals article').filter({has:preview.getByText('Mixed fixture recipe',{exact:true})});
  await recipeCard().waitFor();
  const partial=preview.locator('#assistantMeals article').filter({has:preview.getByText('Partial favorite',{exact:true})});
  assert.match(await partial.innerText(),/B —/);assert.match(await partial.innerText(),/Bez punktowej oceny/);
  await preview.locator('#assistantAllergies').selectOption('milk');assert.equal(await preview.locator('#assistantMeals article').count(),0);
  await preview.locator('#assistantAllergies').selectOption([]);
  await preview.locator('#assistantExcluded').fill('rice');await preview.locator('#assistantRefresh').click();assert.equal(await recipeCard().count(),0);
  await preview.locator('#assistantExcluded').fill('');await preview.locator('#assistantRefresh').click();
  await preview.locator('#assistantScale').selectOption('1.5');await preview.locator('#assistantMeal').selectOption('dinner');
  assert.match(await recipeCard().innerText(),/300 g/);
  preview.removeAllListeners('dialog');preview.once('dialog',d=>d.dismiss());
  await recipeCard().locator('button').click();assert.equal(await read(preview,previewKey),originalPreview);
  preview.on('dialog',d=>d.accept());
  await recipeCard().locator('button').click();
  const added=JSON.parse(await read(preview,previewKey));
  assert.equal(added.entries.length,2);assert.equal(added.entries.at(-1).grams,300);
  assert.equal(added.entries.at(-1).nutrients.kcal,100);assert.equal(added.entries.at(-1).meal,'dinner');
  assert.deepEqual(added.goals,fixture.goals);assert.equal(await read(prod,productionKey),originalProd);
  const second=await context.newPage();second.on('dialog',d=>d.accept());second.on('pageerror',e=>errors.push(String(e)));
  await second.goto(base+'preview/');await second.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('Inne okno'));
  await second.locator('#nutritionAssistant summary').click();
  await second.locator('#assistantMeals article').filter({has:second.getByText('Mixed fixture recipe',{exact:true})}).locator('button').click();
  assert.deepEqual(JSON.parse(await read(preview,previewKey)),added);assert.match(await second.locator('#assistantStatus').innerText(),/Nie zapisano/);await second.close();
  await preview.locator('#dayConfirmation').click();
  assert.equal(await preview.locator('#assistantMeals article').count(),0);
  assert.match(await preview.locator('#assistantAdvice').innerText(),/Dzień potwierdzony/);
  console.log('PASS mixed assistant unknown macros, allergy and exclusion, cancel, 150% scaling, writer lock, confirmed day and unchanged goals');
  assert.deepEqual(JSON.parse(await read(preview,previewKey)).dayConfirmations,[date]);
  assert.equal(await read(prod,productionKey),originalProd);
  await water(preview);assert.equal(await read(prod,productionKey),originalProd);
  assert.notEqual(await read(preview,previewKey),originalPreview);
  const newPreview=await read(preview,previewKey);
  await water(prod);assert.equal(await read(preview,previewKey),newPreview);
  assert.notEqual(await read(prod,productionKey),originalProd);
  const newProd=await read(prod,productionKey);
  const scopes=await Promise.all([prod,preview].map(p=>p.evaluate(async()=>({scope:(await navigator.serviceWorker.getRegistration()).scope,caches:await caches.keys()}))));
  assert.equal(scopes[0].scope,base);assert.equal(scopes[1].scope,base+'preview/');
  for(const s of scopes){assert.ok(s.caches.includes('moj-bilans-cache-v330-intelligent-energy-5'));assert.ok(s.caches.includes('moj-bilans-preview-recipes-v340-nutrition-assistant-preview-7'));}
  await preview.locator('.nav-item[data-page="settings"]').click();
  const importedEntries=allDates.map(d=>food(d,d>=weekStart&&d<=weekEnd?2300:2500));
  const snapshot={app:'MojBilans',version:7,...JSON.parse(newPreview),
    entries:[...importedEntries,food(date,200)],
    dayConfirmations:allDates,
    energyExpenditure:allDates.map(d=>({date:d,restingKcal:2300,activeKcal:500,source:'manual'})),
    weights:allDates.filter((_,i)=>i%3===0).map(d=>({date:d,kg:100})),
    goals:{...JSON.parse(newPreview).goals,kcal:2001}};
  const importFile=payload=>({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
  const missing={...snapshot};delete missing.dayConfirmations;
  const future=shift(date,1);
  for(const bad of [
    missing,
    {...snapshot,entries:[...snapshot.entries,food(future,200)],dayConfirmations:[future]},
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
  console.log('PASS ten malformed v7 imports leave both diary namespaces unchanged');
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
  await context.setOffline(true);
  await prod.goto(base+'?offline=1');await preview.goto(base+'preview/?offline=1');await writable(preview);
  assert.equal(await read(prod,productionKey),newProd);
  assert.equal(JSON.parse(await read(preview,previewKey)).goals.kcal,2001);
  assert.deepEqual(JSON.parse(await read(preview,previewKey)).dayConfirmations,allDates);
  await preview.locator('#nutritionAssistant summary').click();
  await recipeCard().waitFor();await preview.locator('#assistantScale').selectOption('0.5');
  const beforeOffline=JSON.parse(await read(preview,previewKey));
  await recipeCard().locator('button').click();
  const afterOffline=JSON.parse(await read(preview,previewKey));
  assert.equal(afterOffline.entries.length,beforeOffline.entries.length+1);assert.equal(afterOffline.entries.at(-1).grams,100);
  assert.deepEqual(afterOffline.goals,beforeOffline.goals);assert.equal(await read(prod,productionKey),newProd);
  await preview.locator('#dayConfirmation').click();
  assert.deepEqual(JSON.parse(await read(preview,previewKey)).dayConfirmations,[...allDates,date]);
  assert.equal(await preview.locator('#assistantMeals article').count(),0);
  await water(preview);assert.equal(await read(prod,productionKey),newProd);
  const offlinePreview=await read(preview,previewKey);
  await writable(prod);await water(prod);assert.equal(await read(preview,previewKey),offlinePreview);
  assert.deepEqual(errors,[]);
  console.log('PASS actual committed mixed version: production 3.3.0, preview 3.4.0, scoped caches, independent writes, v7 checkpoint, offline assistant and confirmation');
  await context.close();
}finally{if(browser)await browser.close();if(server){server.kill('SIGTERM');await pause(200);}await rm(root,{recursive:true,force:true});}
