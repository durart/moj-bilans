import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
const port = 4198;
const base = 'http://127.0.0.1:' + port + '/';
const prodKey = 'moj-bilans-v1', testKey = 'moj-bilans-preview-v27';
const date = '2026-11-30';
const fixture = {entries:[{id:'old',name:'Existing',date,meal:'lunch',grams:100,nutrients:{kcal:100,protein:5,carbs:15,fat:2}}],custom:[],recent:[],water:[],goals:{kcal:2300,protein:160,carbs:240,fat:75,water:2500}};
const wait = ms => new Promise(resolve => setTimeout(resolve,ms));
let browser, server;
let passed = 0;
async function check(label, run) { await run(); passed++; console.log('PASS '+label); }
try {
  server = spawn(process.execPath,['preview-server.mjs'],{env:{...process.env,PORT:String(port)},stdio:'ignore'});
  let ready=false;
  for(let i=0;i<50;i++){try{if((await fetch(base)).ok){ready=true;break;}}catch{}await wait(200);}
  assert.ok(ready);
  browser=await chromium.launch({headless:true,ignoreDefaultArgs:['--disable-back-forward-cache'],executablePath:process.env.CHROMIUM_PATH||undefined});
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,acceptDownloads:true,serviceWorkers:'allow'});
  await context.route('https://world.openfoodfacts.org/**',r=>r.abort());
  await context.addInitScript(({fixture,prodKey,testKey})=>{
    if(!localStorage.getItem(prodKey))localStorage.setItem(prodKey,JSON.stringify(fixture));
    if(!localStorage.getItem(testKey))localStorage.setItem(testKey,JSON.stringify(fixture));
  },{fixture,prodKey,testKey});
  const a=await context.newPage(), b=await context.newPage();
  const errors=[];
  for(const p of [a,b]) {p.on('pageerror',e=>errors.push(String(e)));p.on('dialog',d=>d.accept());}
  const read=(page,key=prodKey)=>page.evaluate(k=>localStorage.getItem(k),key);
  const writable=p=>p.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('gotowy do bezpiecznego zapisu'));
  const settings=p=>p.locator('.nav-item[data-page="settings"]').click();
  const water=p=>p.locator('[data-water="250"]').first().click();
  await a.goto(base); await writable(a);
  await b.goto(base);
  await b.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('Inne okno'));
  await check('DI-01/02 second tab cannot overwrite first writer',async()=>{
    const initial=await read(a);
    await water(b);assert.equal(await read(a),initial);
    await water(a);const changed=await read(a);
    assert.equal(JSON.parse(changed).water.length,1);
    await b.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('Dane zmieniono w innym oknie'));
    await water(b);assert.equal(await read(a),changed);
  });
  await check('DI-03 independent preview writer and storage',async()=>{
    const staging=await context.newPage();await staging.goto(base+'preview/');await writable(staging);
    const before=await read(a);await water(staging);
    assert.equal(await read(a),before);
    assert.equal(JSON.parse(await read(staging,testKey)).water.length,1);
    await staging.close();
  });
  await check('DI-04 writer handover after reload retains changes',async()=>{
    await a.close();await b.reload();await writable(b);await water(b);
    assert.equal(JSON.parse(await read(b)).water.length,2);
  });
  await check('B14 two mutations in one tab and page lifecycle',async()=>{
    const initial=JSON.parse(await read(b)).water.length;
    await b.evaluate(()=>{const button=document.querySelector('[data-water="250"]');button.click();button.click();});
    assert.equal(JSON.parse(await read(b)).water.length,initial+2);
    await b.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
    const raw=await read(b);await water(b);assert.equal(await read(b),raw);
    await b.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
    await writable(b);await water(b);assert.equal(JSON.parse(await read(b)).water.length,initial+3);
  });
  await check('DI-05 unsupported lock API is read-only',async()=>{
    const unsupported=await browser.newContext({serviceWorkers:'block'});
    await unsupported.addInitScript(()=>Object.defineProperty(navigator,'locks',{value:undefined}));
    const p=await unsupported.newPage();await p.goto(base);
    await p.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('Brak bezpiecznej blokady'));
    await water(p);assert.equal(await read(p),null);await unsupported.close();
  });
  const backup=()=>b.evaluate(k=>({app:'MojBilans',version:6,...JSON.parse(localStorage.getItem(k))}),prodKey);
  const file=payload=>({name:'candidate.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});
  const importFile=async payload=>{await b.locator('#importData').setInputFiles(file(payload));await b.waitForFunction(()=>document.querySelector('#importData').value==='');};
  await settings(b);
  await check('DI-06 invalid or oversized candidate cannot replace original',async()=>{
    const original=await read(b), payload=await backup();
    await importFile({...payload,entries:[{...payload.entries[0],date:'2026-02-30'}]});
    assert.equal(await read(b),original);
    await importFile({...payload,productFavorites:Array(501).fill('name:too-many')});
    assert.equal(await read(b),original);
  });
  await check('DI-07 failed IndexedDB checkpoint blocks import',async()=>{
    const original=await read(b),payload=await backup();
    await b.evaluate(()=>{window.originalAdd=IDBObjectStore.prototype.add;IDBObjectStore.prototype.add=function(){throw new DOMException('Injected checkpoint failure','QuotaExceededError');};});
    await importFile({...payload,goals:{...payload.goals,kcal:2000}});
    assert.equal(await read(b),original);
    await b.evaluate(()=>IDBObjectStore.prototype.add=window.originalAdd);
  });
  await check('DI-07b checkpoint readback mismatch blocks import',async()=>{
    const original=await read(b),payload=await backup();
    await b.evaluate(()=>{window.originalGet=IDBObjectStore.prototype.get;IDBObjectStore.prototype.get=function(key){return window.originalGet.call(this,typeof key==='string'&&key.startsWith('before-restore-')?'missing-checkpoint':key);};});
    await importFile({...payload,goals:{...payload.goals,kcal:1999}});
    assert.equal(await read(b),original);
    await b.evaluate(()=>IDBObjectStore.prototype.get=window.originalGet);
  });
  await check('DI-08 verified checkpoint retains exact original bytes and normalized backup',async()=>{
    const original=await read(b), payload=await backup();
    await importFile({...payload,goals:{...payload.goals,kcal:2050}});
    assert.equal(JSON.parse(await read(b)).goals.kcal,2050);
    const records=await b.evaluate(()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('moj-bilans-kopie-lokalne-v1',1);
      req.onerror=()=>reject(req.error);req.onsuccess=()=>{
        const db=req.result;const q=db.transaction('copies','readonly').objectStore('copies').getAll();
        q.onerror=()=>{db.close();reject(q.error);};q.onsuccess=()=>{db.close();resolve(q.result);};
      };
    }));
    const point=records.find(r=>r.kind==='before-restore'&&r.originalRaw===original);
    assert.ok(point);assert.deepEqual(JSON.parse(point.json).entries,JSON.parse(original).entries);
    assert.equal(new TextEncoder().encode(point.json).length,point.bytes);
  });
  await check('DI-09 final write failure retains original and checkpoint',async()=>{
    const original=await read(b),payload=await backup();
    await b.evaluate(k=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){if(key===k)throw new DOMException('Injected quota failure','QuotaExceededError');return window.originalSet.call(this,key,value);};},prodKey);
    await importFile({...payload,goals:{...payload.goals,kcal:1900}});
    assert.equal(await read(b),original);
    await b.evaluate(()=>Storage.prototype.setItem=window.originalSet);
  });
  await check('B15 normal mutation and parallel import are blocked while restore is pending',async()=>{
    const payload=await backup(), originalWater=payload.water;
    await b.evaluate(alternate=>{
      window.originalConfirm=window.confirm;
      window.confirm=()=>{
        queueMicrotask(()=>{
          document.querySelector('[data-water="250"]').click();
          const input=document.querySelector('#importData');
          const dt=new DataTransfer();
          dt.items.add(new File([JSON.stringify(alternate)],'parallel.json',{type:'application/json'}));
          input.files=dt.files;input.dispatchEvent(new Event('change'));
        });
        window.confirm=window.originalConfirm;return true;
      };
    },{...payload,goals:{...payload.goals,kcal:1990}});
    await b.locator('#importData').setInputFiles(file({...payload,goals:{...payload.goals,kcal:2040}}));
    await b.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).goals.kcal===2040,prodKey);
    await b.waitForFunction(()=>document.querySelector('#importData').value==='');
    assert.deepEqual(JSON.parse(await read(b)).water,originalWater);
    assert.equal(JSON.parse(await read(b)).goals.kcal,2040);
  });
  await check('B16 daily rotation preserves all pre-restore checkpoints',async()=>{
    const checkpointIds=await b.evaluate(()=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('moj-bilans-kopie-lokalne-v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{
        const db=req.result;const tx=db.transaction('copies','readwrite');const store=tx.objectStore('copies');const q=store.getAll();let ids=[];
        q.onsuccess=()=>{ids=q.result.filter(x=>x.kind==='before-restore').map(x=>x.id);const point=q.result.find(x=>x.kind==='before-restore');
          if(!point){tx.abort();return;}
          for(let i=0;i<31;i++){const id='2000-01-'+String(i+1).padStart(2,'0');store.put({id,name:id+'.json',savedAt:id+'T12:00:00.000Z',bytes:point.bytes,json:point.json});}
        };
        tx.oncomplete=()=>{db.close();resolve(ids);};tx.onabort=()=>{db.close();reject(tx.error||Error('Cannot seed daily copies'));};tx.onerror=()=>{db.close();reject(tx.error);};
      };
    }));
    assert.ok(checkpointIds.length>=2);assert.equal(new Set(checkpointIds).size,checkpointIds.length);
    await b.locator('.nav-item[data-page="journal"]').click();await water(b);
    await b.waitForFunction(ids=>new Promise(resolve=>{
      const req=indexedDB.open('moj-bilans-kopie-lokalne-v1',1);req.onsuccess=()=>{
        const db=req.result,q=db.transaction('copies').objectStore('copies').getAll();
        q.onsuccess=()=>{const rows=q.result;resolve(rows.filter(x=>x.kind!=='before-restore').length===30&&ids.every(id=>rows.some(x=>x.id===id)));db.close();};
      };
    }),checkpointIds);
    await settings(b);
  });
  await check('B17 untrusted imported text remains inert and prototype keys are rejected',async()=>{
    const payload=await backup(), name='<img src=x onerror=window.__attackExecuted=1>';
    await importFile({...payload,custom:[{name,nutrients:{kcal:100,protein:1,carbs:2,fat:3}}]});
    await b.locator('.nav-item[data-page="products"]').click();
    assert.ok((await b.locator('#customProductsList').innerText()).includes(name));
    assert.equal(await b.locator('#customProductsList img').count(),0);
    assert.equal(await b.evaluate(()=>window.__attackExecuted),undefined);
    await settings(b);
    const original=await read(b);
    await importFile({...await backup(),portions:JSON.parse('{"__proto__":1}')});
    assert.equal(await read(b),original);
  });
  await check('DI-10 normal export is validated and preserves diary collections',async()=>{
    const event=b.waitForEvent('download');await b.locator('#exportData').click();const d=await event;
    const {readFile}=await import('node:fs/promises');const exported=JSON.parse(await readFile(await d.path(),'utf8'));
    assert.equal(exported.version,6);assert.deepEqual(exported.entries,JSON.parse(await read(b)).entries);
  });
  await check('DI-11 offline reload preserves writer and data',async()=>{
    await b.evaluate(()=>navigator.serviceWorker.ready);await b.reload();await writable(b);
    await context.setOffline(true);await b.goto(base+'?offline=1');await writable(b);
    const before=JSON.parse(await read(b)).water.length;await water(b);
    assert.equal(JSON.parse(await read(b)).water.length,before+1);
    await settings(b);
    const payload=await backup();await importFile({...payload,goals:{...payload.goals,kcal:2060}});
    assert.equal(JSON.parse(await read(b)).goals.kcal,2060);
    await context.setOffline(false);await b.locator('.nav-item[data-page="journal"]').click();
  });
  await check('DI-12 legacy external change during restore cannot be overwritten',async()=>{
    await settings(b);const payload=await backup();
    const changed=await b.evaluate(k=>{
      const s=JSON.parse(localStorage.getItem(k));s.goals.kcal=2100;const raw=JSON.stringify(s);
      window.originalConfirm=window.confirm;window.confirm=()=>{localStorage.setItem(k,raw);window.confirm=window.originalConfirm;return true;};return raw;
    },prodKey);
    await importFile({...payload,goals:{...payload.goals,kcal:1800}});
    assert.equal(await read(b),changed);
    await b.locator('#exportData').click();
    assert.match(await b.locator('#downloadStatus').innerText(),/innym oknie/);
    await b.locator('.nav-item[data-page="journal"]').click();
    await water(b);assert.equal(await read(b),changed);assert.match(await b.locator('#np21SaveStatus').innerText(),/innym oknie/);
  });
  await check('DI-13 corrupt stored bytes are downloadable without mutation',async()=>{
    const rescue=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
    await rescue.addInitScript(()=>{if(!localStorage.getItem('moj-bilans-v1'))localStorage.setItem('moj-bilans-v1','{"entries":[null]}');});
    const p=await rescue.newPage();p.on('dialog',d=>d.accept());await p.goto(base);await settings(p);
    assert.match(await p.locator('#np21SaveStatus').innerText(),/Zapis zablokowano/);
    const event=p.waitForEvent('download');await p.locator('#exportData').click();const d=await event;
    const {readFile}=await import('node:fs/promises');
    assert.equal(await readFile(await d.path(),'utf8'),'{"entries":[null]}');
    assert.equal(await read(p),'{"entries":[null]}');await rescue.close();
  });
  await check('B18 large valid diary round-trip preserves 10000 records',async()=>{
    const large=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
    await large.addInitScript(fixture=>{
      const key='moj-bilans-v1';if(localStorage.getItem(key))return;
      const entries=Array.from({length:10000},(_,i)=>({...fixture.entries[0],id:'large-'+i,date:new Date(Date.UTC(2020,0,1)+Math.floor(i/10)*86400000).toISOString().slice(0,10)}));
      localStorage.setItem(key,JSON.stringify({...fixture,entries}));
    },fixture);
    const p=await large.newPage();p.on('dialog',d=>d.accept());await p.goto(base);await writable(p);
    await water(p);assert.equal(JSON.parse(await read(p)).entries.length,10000);
    await settings(p);const event=p.waitForEvent('download');await p.locator('#exportData').click();
    const d=await event,{readFile}=await import('node:fs/promises');const exported=JSON.parse(await readFile(await d.path(),'utf8'));
    assert.equal(exported.entries.length,10000);assert.equal(new Set(exported.entries.map(x=>x.id)).size,10000);
    await p.locator('#importData').setInputFiles(file(exported));
    await p.waitForFunction(()=>document.querySelector('#importData').value==='');
    const restored=JSON.parse(await read(p));assert.deepEqual(restored.entries.map(x=>x.id),exported.entries.map(x=>x.id));
    assert.equal(restored.water.length,1);await large.close();
  });
  await check('B19 actual tab close during checkpoint prevents replacement and permits recovery',async()=>{
    const crash=await browser.newContext({serviceWorkers:'block'});
    await crash.addInitScript(({fixture,prodKey})=>{
      if(!localStorage.getItem(prodKey))localStorage.setItem(prodKey,JSON.stringify(fixture));
    },{fixture,prodKey});
    const p=await crash.newPage();p.on('dialog',d=>d.accept());await p.goto(base);await writable(p);
    await water(p);const original=await read(p);
    await settings(p);
    await p.evaluate(()=>{
      const add=IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add=function(record,...args){
        const request=add.call(this,record,...args);
        if(record?.kind==='before-restore'){
          const tx=this.transaction;
          // Hold the application continuation after the real transaction commits.
          Object.defineProperty(tx,'oncomplete',{configurable:true,set(callback){window.__heldCheckpointCallback=callback;}});
          tx.addEventListener('complete',()=>{window.__checkpointCommitted=record.id;});
        }
        return request;
      };
    });
    const candidate={app:'MojBilans',version:6,...JSON.parse(original),goals:{...JSON.parse(original).goals,kcal:1995}};
    await p.locator('#importData').setInputFiles(file(candidate));
    await p.waitForFunction(()=>typeof window.__checkpointCommitted==='string');
    const checkpointId=await p.evaluate(()=>window.__checkpointCommitted);
    assert.equal(await read(p),original);
    await p.close();
    const recovery=await crash.newPage();recovery.on('dialog',d=>d.accept());await recovery.goto(base);await writable(recovery);
    assert.equal(await read(recovery),original);
    const checkpoint=await recovery.evaluate(id=>new Promise((resolve,reject)=>{
      const req=indexedDB.open('moj-bilans-kopie-lokalne-v1',1);req.onerror=()=>reject(req.error);req.onsuccess=()=>{
        const db=req.result,q=db.transaction('copies').objectStore('copies').get(id);
        q.onsuccess=()=>{db.close();resolve(q.result);};q.onerror=()=>{db.close();reject(q.error);};
      };
    }),checkpointId);
    assert.equal(checkpoint.originalRaw,original);
    await settings(recovery);await recovery.locator('#importData').setInputFiles(file(candidate));
    await recovery.waitForFunction(k=>JSON.parse(localStorage.getItem(k)).goals.kcal===1995,prodKey);
    await crash.close();
  });
  await check('B20 actual back navigation after another writer changes diary',async()=>{
    const history=await browser.newContext({serviceWorkers:'block'});
    await history.addInitScript(({fixture,prodKey})=>{
      if(!localStorage.getItem(prodKey))localStorage.setItem(prodKey,JSON.stringify(fixture));
      window.__restoredFromBFCache=false;
      window.addEventListener('pageshow',e=>{window.__restoredFromBFCache=e.persisted;});
    },{fixture,prodKey});
    const p=await history.newPage();await p.goto(base);await writable(p);
    await water(p);const before=await read(p);
    await p.goto(base+'preview/');await writable(p);
    const writer=await history.newPage();await writer.goto(base);await writable(writer);await water(writer);
    const newer=await read(writer);assert.notEqual(newer,before);await writer.close();
    await p.goBack();await p.waitForFunction(()=>document.querySelector('#np21SaveStatus'));
    await p.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('gotowy do bezpiecznego zapisu')||document.querySelector('#np21SaveStatus').textContent.includes('innym oknie'));
    const persisted=await p.evaluate(()=>window.__restoredFromBFCache);
    if(persisted){
      await water(p);assert.equal(await read(p),newer);
      await p.reload();await writable(p);
      console.log('EVIDENCE actual BFCache restore: stale write blocked');
    }else{
      assert.equal(await read(p),newer);
      await writable(p);
      console.log('EVIDENCE back navigation reloaded document; actual BFCache not exercised');
    }
    await water(p);assert.equal(JSON.parse(await read(p)).water.length,JSON.parse(newer).water.length+1);
    await history.close();
  });
  assert.deepEqual(errors,[]);
  console.log(passed+' data integrity browser scenarios passed');
  await context.close();
} finally {if(browser)await browser.close();if(server){server.kill('SIGTERM');await wait(100);}}
