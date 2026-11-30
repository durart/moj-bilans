import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { spawn } from 'node:child_process';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const candidate = '73979c66a71daad1b4d3e6d401613fcd2eadc0d1';
const baseCommit = 'd69e8ff18a9396858dcd3a3a0b2241b82ffca312';
const root = await mkdtemp(join(tmpdir(),'bilans-mixed-'));
const archive = join(root,'candidate.tar');
const port=4199, base='http://127.0.0.1:'+port+'/';
const productionKey='moj-bilans-v1', previewKey='moj-bilans-preview-v27';
const date=new Date().toISOString().slice(0,10);
const fixture={entries:[{id:'old',name:'Existing',date,meal:'lunch',grams:100,nutrients:{kcal:100,protein:5,carbs:15,fat:2}}],custom:[],recent:[],water:[],goals:{kcal:2300,protein:160,carbs:240,fat:75,water:2500}};
let server,browser;
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try{
  assert.equal(execFileSync('git',['rev-parse',candidate+'^'],{encoding:'utf8'}).trim(),baseCommit);
  const changed=execFileSync('git',['diff','--name-only',baseCommit,candidate],{encoding:'utf8'}).trim().split('\n');
  assert.equal(changed.length,6);assert.ok(changed.every(p=>p.startsWith('preview/')));
  execFileSync('git',['archive','--output',archive,candidate]);
  execFileSync('tar',['-xf',archive,'-C',root]);
  // Use the archive's own server and files, never rebuild preview from root.
  server=spawn(process.execPath,['preview-server.mjs'],{cwd:root,env:{...process.env,PORT:String(port)},stdio:'ignore'});
  let ready=false;for(let i=0;i<50;i++){try{if((await fetch(base)).ok){ready=true;break;}}catch{}await pause(200);}
  assert.ok(ready);
  const worker=await readFile(join(root,'preview/sw.js'),'utf8');
  const files=[...new Set(['index.html','sw.js',...[...worker.matchAll(/'\.\/([^']+)'/g)].map(x=>x[1].split('?')[0])])].filter(x=>x&&!x.endsWith('/'));
  assert.equal(files.length,64);
  const hash=x=>createHash('sha256').update(x).digest('hex');
  for(const file of files){
    for(const prefix of ['', 'preview/']){
      const r=await fetch(base+prefix+file);assert.equal(r.status,200,prefix+file);
      assert.equal(hash(Buffer.from(await r.arrayBuffer())),hash(await readFile(join(root,prefix,file))),prefix+file);
    }
  }
  console.log('PASS 64/64 exact committed preview and 64/64 production assets on mixed-version test origin');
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
  await load(prod,base);await load(preview,base+'preview/');await writable(preview);
  assert.match(await prod.locator('#appVersion').innerText(),/3\.2\.0/);
  assert.match(await preview.locator('#appVersion').innerText(),/3\.2\.1/);
  const originalProd=await read(prod,productionKey),originalPreview=await read(preview,previewKey);
  await water(preview);assert.equal(await read(prod,productionKey),originalProd);
  assert.notEqual(await read(preview,previewKey),originalPreview);
  const newPreview=await read(preview,previewKey);
  await water(prod);assert.equal(await read(preview,previewKey),newPreview);
  assert.notEqual(await read(prod,productionKey),originalProd);
  const newProd=await read(prod,productionKey);
  const scopes=await Promise.all([prod,preview].map(p=>p.evaluate(async()=>({scope:(await navigator.serviceWorker.getRegistration()).scope,caches:await caches.keys()}))));
  assert.equal(scopes[0].scope,base);assert.equal(scopes[1].scope,base+'preview/');
  for(const s of scopes){assert.ok(s.caches.includes('moj-bilans-cache-v320-smart-barcode-2'));assert.ok(s.caches.includes('moj-bilans-preview-recipes-v321-data-integrity-preview-7'));}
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
  await context.setOffline(true);
  await prod.goto(base+'?offline=1');await preview.goto(base+'preview/?offline=1');await writable(preview);
  assert.equal(await read(prod,productionKey),newProd);
  assert.equal(JSON.parse(await read(preview,previewKey)).goals.kcal,2001);
  await water(preview);assert.equal(await read(prod,productionKey),newProd);
  assert.deepEqual(errors,[]);
  console.log('PASS actual committed mixed version: production 3.2.0, preview 3.2.1, scoped caches, independent writes, verified preview checkpoint and offline restart');
  await context.close();
}finally{if(browser)await browser.close();if(server){server.kill('SIGTERM');await pause(200);}await rm(root,{recursive:true,force:true});}
