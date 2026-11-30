import assert from 'node:assert/strict';
import http from 'node:http';
import { readFile, mkdtemp, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { chromium } from 'playwright';
import { buildRollback } from './build-energy-rollback.mjs';
import { releaseVersion, cacheRevision, previewRevision } from './release-contract.mjs';
const root = process.cwd();
const rootRevision = cacheRevision(await readFile(join(root,'sw.js'),'utf8'));
const testRevision = previewRevision(rootRevision);
const baseline = await mkdtemp(join(tmpdir(), 'bilans-baseline-'));
const archive = join(baseline, 'baseline.tar');
execFileSync('git', ['archive', '--output', archive, '56f3b86163eee9bde75674fd09e412f9d9403303']);
execFileSync('tar', ['-xf', archive, '-C', baseline]);
const rollbackRoot = await mkdtemp(join(tmpdir(), 'bilans-rollback-320-'));
const rollbackArchive = join(rollbackRoot,'baseline.tar');
execFileSync('git',['archive','--output',rollbackArchive,'d69e8ff18a9396858dcd3a3a0b2241b82ffca312']);
execFileSync('tar',['-xf',rollbackArchive,'-C',rollbackRoot]);
const currentBaseline = await mkdtemp(join(tmpdir(), 'bilans-baseline-321-'));
execFileSync('git',['archive','--output',join(currentBaseline,'baseline.tar'),'a58071ce47cdbe7d56993265aa529f265635573b']);
execFileSync('tar',['-xf',join(currentBaseline,'baseline.tar'),'-C',currentBaseline]);
const nutritionBaseline = await mkdtemp(join(tmpdir(), 'bilans-baseline-330-'));
execFileSync('git',['archive','--output',join(nutritionBaseline,'baseline.tar'),'5174ebe8599cb0b8b36f31088552491f5cfee5b8']);
execFileSync('tar',['-xf',join(nutritionBaseline,'baseline.tar'),'-C',nutritionBaseline]);
const compatibleRollback = await mkdtemp(join(tmpdir(), 'bilans-rollback-compatible-321-'));
buildRollback(compatibleRollback);
let serving = baseline;
let brokenRequiredAsset = false;
let workerRevision = '1';
let failedAssetRequests = 0;
const mime = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css', '.json':'application/json', '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml' };
const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, 'http://localhost');
  const file = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
  if (brokenRequiredAsset && file.endsWith('/backup-validation.js')) { failedAssetRequests++; response.writeHead(503); response.end(); return; }
  try {
    let bytes = await readFile(join(serving, file));
    if (serving === root && file.endsWith('/sw.js')) {
      const cacheVersion = file.startsWith('/preview/') ? testRevision : rootRevision;
      bytes = Buffer.from(bytes.toString().replaceAll(cacheVersion, cacheVersion + '-rc' + workerRevision));
    }
    if (serving === rollbackRoot && file === '/sw.js') {
      bytes = Buffer.from(bytes.toString().replace('v320-smart-barcode-2','v320-smart-barcode-rollback-1'));
    }
    response.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store' });
    response.end(bytes);
  } catch { response.writeHead(404); response.end(); }
});
await new Promise(resolve => server.listen(4192, '127.0.0.1', resolve));
const base = 'http://127.0.0.1:4192/';
const browser = await chromium.launch({ headless:true, executablePath:process.env.CHROMIUM_PATH || undefined });
let phase = 'starting';
const watchdog = setTimeout(() => { console.error('Timed out during: ' + phase); process.exit(1); }, 150000);
let passed = 0;
const check = async (name, action) => { phase=name; console.log('RUN ' + name); await action(); console.log('PASS ' + name); passed++; };
const today = new Date().toISOString().slice(0,10);
const product = { name:'Fixture product', brand:'Test', source:'manual', ean:'', nutrients:{kcal:200,protein:10,fat:8,carbs:20} };
const recipe = { id:'recipe-fixture', name:'Fixture recipe', favorite:true, yieldGrams:200, ingredients:[{id:'ingredient',name:'Fixture ingredient',grams:100,kcal:200,protein:10,fat:8,carbs:20}] };
const fixture = { goals:{kcal:2300,protein:160,fat:75,carbs:240,water:2500}, entries:[{...product,id:'entry-fixture',date:today,meal:'lunch',grams:100,recipeId:recipe.id}], custom:[product],recent:[product], favorites:[{id:'meal-fixture',name:'Fixture meal',meal:'lunch',items:[{...product,grams:100}]}],productFavorites:['name:fixture product|test'],recipes:[recipe],portions:{'name:fixture product|test':100},weights:[{date:today,kg:99}],measurements:[{date:today,waist:107}],weightGoal:90,water:[{id:'water-fixture',date:today,ml:250}] };
const errors=[];
try {
  const upgrade = await browser.newContext({serviceWorkers:'allow'});
  const page = await upgrade.newPage();
  page.on('pageerror', error => errors.push(error.stack || String(error)));
  await page.addInitScript(fixture => { if (!localStorage.getItem('moj-bilans-v1')) localStorage.setItem('moj-bilans-v1',JSON.stringify(fixture)); }, fixture);
  phase = 'baseline worker registration'; console.log('RUN ' + phase);
  await page.goto(base);
  await page.evaluate(() => Promise.race([navigator.serviceWorker.ready, new Promise((_, reject) => setTimeout(() => reject(Error('Baseline worker not ready')), 20000))]));
  await page.reload();
  await check('Production baseline loaded with original diary intact', async () => {
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('moj-bilans-v1'))),fixture);
    assert.equal(await page.locator('#npFoodCount').innerText(),'1');
  });
  await page.locator('.nav-item[data-page="settings"]').click();
  await page.locator('#goalKcal').fill('2222');
  serving = root;
  await page.evaluate(async () => (await navigator.serviceWorker.getRegistration()).update());
  await page.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);
  await check('2.7.0 to 2.7.1 waits for consent and preserves unfinished form', async () => {
    assert.equal(await page.locator('#goalKcal').inputValue(),'2222');
    const nextNavigation = page.waitForNavigation();
    await page.locator('#np21ReloadUpdate').click();
    await nextNavigation;
    // The legacy updater only reloads. The newly loaded updater then activates the waiting worker.
    if (await page.evaluate(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting)) {
      await page.locator('.nav-item[data-page="settings"]').click();
      const activated = page.waitForNavigation();
      await page.locator('#np21ReloadUpdate').click();
      await activated;
    }
    assert.ok((await page.title()).includes('Mój Bilans '+releaseVersion));
    console.log('Baseline errors before fixed release:', errors.splice(0));
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('moj-bilans-v1'))),fixture);
    assert.ok((await page.evaluate(() => caches.keys())).includes('moj-bilans-cache-'+rootRevision+'-rc1'));
  });
  await check('Offline restart with query string and complete module graph', async () => {
    await upgrade.setOffline(true);
    await page.goto(base + '?offline=1');
    await page.locator('#recipeOpen').waitFor({state:'attached'});
    assert.equal(await page.locator('#npFoodCount').innerText(),'1');
    await page.locator('#npQuickAdd').click();
    await page.locator('#searchName').fill('ziemniaki');
    await page.locator('#searchResults .food-card').first().waitFor();
    await upgrade.setOffline(false);
  });
  await check('Manual energy expenditure persists and supports editing and deletion', async () => {
    await page.reload();
    await page.locator('#modalBackdrop').waitFor({state:'hidden'});
    await page.locator('.nav-item[data-page="history"]').click();
    await page.locator('#energyOpen').click();
    await page.locator('#energyDate').fill(today);
    assert.equal(await page.locator('#energyResting').inputValue(),'2318');
    assert.equal(await page.locator('#energyActive').inputValue(),'');
    await page.locator('#energyResting').fill('2050');
    await page.locator('#energyActive').fill('780');
    await page.locator('#energyForm button[type="submit"]').click();
    const readEnergy = () => page.evaluate(() => JSON.parse(localStorage.getItem('moj-bilans-v1')).energyExpenditure);
    assert.deepEqual(await readEnergy(), [{date:today,restingKcal:2050,activeKcal:780,source:'manual'}]);
    await page.reload();
    await page.locator('.nav-item[data-page="history"]').click();
    await page.locator('#energyOpen').click();
    await page.locator('#energyDate').fill(today);
    assert.equal(await page.locator('#energyResting').inputValue(),'2050');
    await page.locator('#energyActive').fill('800');
    await page.locator('#energyForm button[type="submit"]').click();
    assert.equal((await readEnergy())[0].activeKcal,800);
    assert.equal((await readEnergy())[0].restingKcal,2050);
    await page.locator('#energyOpen').click();
    await page.locator('#energyDate').fill(today);
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#energyDelete').click();
    assert.deepEqual(await readEnergy(),[]);
  });
  await upgrade.close();
  const context = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'allow',acceptDownloads:true});
  const test = await context.newPage();
  test.on('pageerror', error => errors.push(error.stack || String(error)));
  let accept = true;
  test.on('dialog', dialog => accept ? dialog.accept() : dialog.dismiss());
  await test.addInitScript(fixture => {
    if (!localStorage.getItem('moj-bilans-v1')) localStorage.setItem('moj-bilans-v1','production-sentinel');
    if (!localStorage.getItem('moj-bilans-preview-v27')) localStorage.setItem('moj-bilans-preview-v27',JSON.stringify(fixture));
  }, fixture);
  await test.goto(base + 'preview/');
  await test.evaluate(() => navigator.serviceWorker.ready);
  await test.reload();
  const stored = () => test.evaluate(() => JSON.parse(localStorage.getItem('moj-bilans-preview-v27')));
  let uploadNumber = 0;
  const upload = async payload => {
    await test.locator('#importData').setInputFiles([]);
    await test.locator('#importData').setInputFiles({name:'test-backup-' + (++uploadNumber) + '.json',mimeType:'application/json',buffer:Buffer.from(typeof payload === 'string' ? payload : JSON.stringify(payload))});
    await test.waitForFunction(() => document.querySelector('#importData').value === '');
  };
  await check('Preview uses separate diary, IndexedDB, cache and PWA scope', async () => {
    await test.evaluate(async () => { const cache = await caches.open('moj-bilans-cache-production-sentinel'); await cache.put('/production-sentinel',new Response('keep')); });
    assert.equal(await test.evaluate(() => localStorage.getItem('moj-bilans-v1')),'production-sentinel');
    assert.ok((await test.evaluate(() => caches.keys())).includes('moj-bilans-preview-recipes-'+testRevision+'-rc1'));
    assert.ok((await test.evaluate(async () => (await navigator.serviceWorker.getRegistration()).scope)).endsWith('/preview/'));
    await test.waitForFunction(async () => (await indexedDB.databases()).some(db => db.name === 'moj-bilans-preview-copies-v27'));
    assert.ok(!(await test.evaluate(() => indexedDB.databases())).some(db => db.name === 'moj-bilans-kopie-lokalne-v1'));
  });
  await test.locator('.nav-item[data-page="settings"]').click();
  let exported;
  await check('JSON export and restore retain every collection, IDs and recipe links', async () => {
    const downloadPromise = test.waitForEvent('download');
    await test.locator('#exportData').click();
    const download = await downloadPromise;
    exported = JSON.parse(await readFile(await download.path(),'utf8'));
    for (const key of Object.keys(fixture)) assert.deepEqual(exported[key],fixture[key],key);
    await upload(exported);
    const after = await stored();
    for (const key of Object.keys(fixture)) assert.deepEqual(after[key],fixture[key],key);
  });
  await check('Cancelled restore and invalid JSON leave existing data unchanged', async () => {
    const before = await stored();
    accept = false; await upload({...exported,entries:[]}); accept = true;
    assert.deepEqual(await stored(),before);
    await upload('{broken');
    assert.deepEqual(await stored(),before);
  });
  await check('Malformed records in every backup collection are rejected atomically', async () => {
    const before = await stored();
    for (const [key,value] of Object.entries({entries:[{...exported.entries[0],date:'2026-02-30'}],custom:[null],recent:[{}],favorites:[{}],recipes:[{id:'bad'}],productFavorites:[true],weights:[null],water:[null],measurements:[{}],portions:[],goals:{kcal:-1},weightGoal:999})) {
      await upload({...exported,[key]:value});
      assert.deepEqual(await stored(),before,key);
      assert.match(await test.locator('#toast').innerText(),/Błąd importu/);
    }
    await upload({...exported,entries:[exported.entries[0],exported.entries[0]]});
    assert.deepEqual(await stored(),before);
  });
  await check('Quota failure rolls back restore and retry succeeds', async () => {
    const before = await stored();
    await test.evaluate(() => { window.originalSetItem = Storage.prototype.setItem; Storage.prototype.setItem = function(key,value) { if(key === 'moj-bilans-preview-v27') throw new DOMException('Test','QuotaExceededError'); return window.originalSetItem.call(this,key,value); }; });
    await upload({...exported,goals:{...exported.goals,kcal:2100}});
    assert.deepEqual(await stored(),before);
    await test.evaluate(() => Storage.prototype.setItem = window.originalSetItem);
    await upload({...exported,goals:{...exported.goals,kcal:2100}});
    assert.equal((await stored()).goals.kcal,2100);
  });
  await check('Local IndexedDB recovery point verifies, downloads and restores', async () => {
    await test.waitForFunction(() => new Promise(resolve => {
      const request=indexedDB.open('moj-bilans-preview-copies-v27',1);
      request.onsuccess=() => { const db=request.result; const read=db.transaction('copies').objectStore('copies').getAll();
        read.onsuccess=() => { resolve(read.result.some(row => row.kind !== 'before-restore' && JSON.parse(row.json).goals.kcal === 2100)); db.close(); };
      };
    }));
    await test.locator('#localBackupRefresh').click();
    await test.locator('[data-local-restore="'+today+'"]').waitFor();
    await test.locator('#np21VerifyBackup').click();
    await test.waitForFunction(() => document.querySelector('#np21BackupHealth').textContent.includes('Sprawdzono kopię'));
    const promise = test.waitForEvent('download');
    await test.locator('[data-local-download="'+today+'"]').click();
    const copy = JSON.parse(await readFile(await (await promise).path(),'utf8'));
    assert.equal(copy.goals.kcal,2100);
    await test.locator('[data-local-restore="'+today+'"]').click();
    await test.waitForFunction(() => document.querySelector('#localBackupStatus').textContent.includes('Przywrócono lokalny punkt'));
    assert.equal((await stored()).goals.kcal,2100);
  });
  await check('Recipe UI refreshes after restore; concurrent ingredient searches and removal work', async () => {
    await upload({...exported,recipes:[{...recipe,name:'Restored recipe'}]});
    await test.waitForFunction(() => JSON.parse(localStorage.getItem('moj-bilans-preview-v27')).recipes.some(row => row.name === 'Restored recipe'));
    await test.locator('.nav-item[data-page="products"]').click();
    // Surface missing recipe UI as a deterministic integration failure, not a 30s locator timeout.
    await test.waitForFunction(() => Boolean(document.querySelector('#recipeList')), { timeout: 5000 })
      .catch(async () => {
        const diagnostics = await test.evaluate(() => ({
          recipeModule: [...document.scripts].some(script => script.src.includes('recipe-builder.mjs')),
          recipeButton: Boolean(document.querySelector('#recipeOpen')),
          productsPage: Boolean(document.querySelector('#page-products')),
          insertionAnchor: Boolean(document.querySelector('#newOwnProduct')),
          recipeApi: Boolean(window.MojBilansRecipes),
          page: document.querySelector('.nav-item.selected')?.dataset.page,
          scripts: [...document.scripts].filter(script => script.type === 'module').map(script => script.src)
        }));
        throw new Error('Recipe UI missing after restore: ' + JSON.stringify(diagnostics));
      });
    assert.match(await test.locator('#recipeList').innerText(),/Restored recipe/);
    await test.locator('#recipeOpen').click();
    await test.locator('#recipeName').fill('Test recipe');
    await test.locator('#recipeAddIngredient').click();
    const inputs = test.locator('#recipeIngredients input[placeholder="Np. ziemniaki"]');
    await inputs.nth(0).fill('ziemniaki');
    await inputs.nth(1).fill('banan');
    await test.locator('.recipe-search-results').nth(0).locator('button').first().waitFor();
    await test.locator('.recipe-search-results').nth(1).locator('button').first().waitFor();
    await test.locator('.recipe-search-results').nth(0).locator('button').first().click();
    // Selection rerenders all rows; search the second row again before removing it.
    await inputs.nth(1).fill('mleko');
    await test.locator('.recipe-ingredient .danger-quiet').nth(1).click();
    await test.locator('#recipeSave').click();
    assert.ok((await stored()).recipes.some(row => row.name === 'Test recipe'));
  });
  await check('Responsive main pages at 320, 390 and 1280 px with no horizontal overflow', async () => {
    for (const width of [320,390,1280]) {
      await test.setViewportSize({width,height:844});
      for (const name of ['journal','products','history','weight','settings']) {
        await test.locator(`.nav-item[data-page="${name}"]`).click();
        assert.ok(await test.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), `${name} ${width}`);
      }
    }
    await mkdir('test-artifacts',{recursive:true});
    await test.setViewportSize({width:390,height:844});
    await test.locator('.nav-item[data-page="journal"]').click();
    await test.screenshot({path:'test-artifacts/stability-271-mobile.png',fullPage:true});
  });
  await check('Failed worker update keeps active release and cached offline assets', async () => {
    brokenRequiredAsset = true; workerRevision = '2';
    await test.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      await registration.update();
      const installing = registration.installing;
      if (installing) await new Promise(resolve => { installing.addEventListener('statechange', () => { if (installing.state === 'redundant') resolve(); }); });
    });
    assert.ok(failedAssetRequests > 0);
    assert.equal(await test.evaluate(async () => !!(await navigator.serviceWorker.getRegistration()).waiting),false);
    await context.setOffline(true); await test.reload();
    await test.locator('#recipeOpen').waitFor({state:'attached'});
    assert.equal(await test.locator('#npFoodCount').innerText(),'1');
    await context.setOffline(false); brokenRequiredAsset=false;
  });
  await check('Manual worker activation reloads only requesting tab and preserves other edits', async () => {
    const other = await context.newPage();
    await other.goto(base + 'preview/');
    await other.locator('.nav-item[data-page="settings"]').click();
    await other.locator('#goalKcal').fill('2222');
    await test.locator('.nav-item[data-page="settings"]').click();
    await test.locator('#np21CheckUpdate').click();
    await test.waitForFunction(async () => !!(await navigator.serviceWorker.getRegistration())?.waiting);
    assert.equal(await other.locator('#goalKcal').inputValue(),'2222');
    const navigation = test.waitForNavigation();
    await test.locator('#np21ReloadUpdate').click();
    await navigation;
    assert.ok((await test.evaluate(() => caches.keys())).includes('moj-bilans-preview-recipes-'+testRevision+'-rc2'));
    assert.equal(await other.locator('#goalKcal').inputValue(),'2222');
    await other.close();
  });
  await check('Preview offline restart retains data and leaves production sentinel intact', async () => {
    const before=await stored();
    await context.setOffline(true);
    await test.goto(base + 'preview/?offline=1');
    await test.locator('#recipeOpen').waitFor({state:'attached'});
    assert.deepEqual(await stored(),before);
    assert.equal(await test.evaluate(() => localStorage.getItem('moj-bilans-v1')),'production-sentinel');
    assert.equal(await test.evaluate(async () => await (await (await caches.open('moj-bilans-cache-production-sentinel')).match('/production-sentinel')).text()),'keep');
    await context.setOffline(false);
  });
  await check('Incomplete first install fails instead of claiming offline readiness', async () => {
    brokenRequiredAsset = true;
    const incomplete = await browser.newContext();
    const empty = await incomplete.newPage();
    const failuresBefore = failedAssetRequests;
    await empty.goto(base);
    await empty.evaluate(async () => {
      const registration = await navigator.serviceWorker.register('./sw.js');
      const installing = registration.installing;
      if (installing && installing.state !== 'redundant') await new Promise(resolve => installing.addEventListener('statechange', () => { if (installing.state === 'redundant') resolve(); }));
    });
    assert.ok(failedAssetRequests > failuresBefore);
    assert.equal(await empty.evaluate(() => navigator.serviceWorker.controller),null);
    await incomplete.close(); brokenRequiredAsset=false;
  });
  await check('Rollback 3.2.1 to 3.2.0 with fresh cache preserves current data and offline access', async () => {
    const rollbackContext = await browser.newContext({serviceWorkers:'allow'});
    const p = await rollbackContext.newPage();
    p.on('pageerror',error=>errors.push(error.stack||String(error)));
    await p.addInitScript(fixture=>{if(!localStorage.getItem('moj-bilans-v1'))localStorage.setItem('moj-bilans-v1',JSON.stringify(fixture));},fixture);
    await p.goto(base);
    await p.evaluate(()=>navigator.serviceWorker.ready);
    await p.reload();
    await p.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('gotowy do bezpiecznego zapisu'));
    await p.locator('[data-water="250"]').first().click();
    const before=await p.evaluate(()=>localStorage.getItem('moj-bilans-v1'));
    serving=rollbackRoot;
    await p.locator('.nav-item[data-page="settings"]').click();
    await p.locator('#np21CheckUpdate').click();
    await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting);
    const navigation=p.waitForNavigation();
    await p.locator('#np21ReloadUpdate').click();
    await navigation;
    assert.match(await p.locator('#appVersion').innerText(),/3\.2\.0/);
    assert.equal(await p.evaluate(()=>localStorage.getItem('moj-bilans-v1')),before);
    assert.ok((await p.evaluate(()=>caches.keys())).includes('moj-bilans-cache-v320-smart-barcode-rollback-1'));
    await rollbackContext.setOffline(true);
    await p.goto(base+'?rollback=1');
    assert.equal(await p.evaluate(()=>localStorage.getItem('moj-bilans-v1')),before);
    await p.locator('[data-water="250"]').first().click();
    const after=await p.evaluate(()=>JSON.parse(localStorage.getItem('moj-bilans-v1')));
    assert.equal(after.water.length,JSON.parse(before).water.length+1);
    await rollbackContext.close();
    serving=root;
  });
  await check('3.3 confirmed day, v7 round-trip, isolated writer and compatible 3.2.1 rollback', async () => {
    const c=await browser.newContext({serviceWorkers:'allow',acceptDownloads:true});
    const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('dialog',d=>d.accept());
    await p.addInitScript(fixture=>{if(!localStorage.getItem('moj-bilans-v1'))localStorage.setItem('moj-bilans-v1',JSON.stringify(fixture));},fixture);
    const raw=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('moj-bilans-v1')));
    const writable=()=>p.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('gotowy do bezpiecznego zapisu'));
    serving=currentBaseline;
    await p.goto(base);await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await writable();
    const legacy=await raw();assert.deepEqual(legacy,fixture);
    serving=root;
    await p.locator('.nav-item[data-page="settings"]').click();await p.locator('#np21CheckUpdate').click();
    await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting);
    const upgraded=p.waitForNavigation();await p.locator('#np21ReloadUpdate').click();await upgraded;
    await writable();assert.ok((await p.locator('#appVersion').innerText()).includes(releaseVersion));assert.deepEqual(await raw(),legacy);
    await p.locator('.nav-item[data-page="journal"]').click();
    await p.locator('#dayConfirmation').click();
    assert.deepEqual((await raw()).dayConfirmations,[today]);
    const ctx=await p.evaluate(()=>globalThis.MojBilansNutritionContext.read());
    assert.equal(ctx.confirmed,true);assert.equal(ctx.loggedItems,1);assert.equal(ctx.targets.kcal,2300);
    await p.locator('.nav-item[data-page="history"]').click();
    await p.locator('[data-history-period="28d"]').click();
    assert.match(await p.locator('#energyConfirmed').innerText(),/0\/28/);
    await p.locator('.nav-item[data-page="settings"]').click();
    const download=p.waitForEvent('download');await p.locator('#exportData').click();
    const data=JSON.parse(await readFile(await (await download).path(),'utf8'));
    assert.equal(data.version,7);assert.deepEqual(data.dayConfirmations,[today]);
    await p.locator('#importData').setInputFiles({name:'v7.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
    await p.waitForFunction(()=>document.querySelector('#importData').value==='');
    assert.deepEqual((await raw()).dayConfirmations,[today]);
    const good=await raw();
    await p.locator('#importData').setInputFiles({name:'invalid-v7.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...data,dayConfirmations:['2026-02-30']}))});
    await p.waitForFunction(()=>document.querySelector('#importData').value==='');assert.deepEqual(await raw(),good);
    await p.locator('.nav-item[data-page="journal"]').click();
    const meal=p.locator('[data-viewentry]').first();
    if(!(await meal.isVisible()))await p.locator('[data-meal-card="lunch"] button[aria-expanded]').first().click();
    await meal.click();await p.locator('#entryEdit').click();await p.locator('#entryGrams').fill('110');
    await p.locator('#entryEditForm button[type="submit"]').click();
    assert.deepEqual((await raw()).dayConfirmations,[]);
    await p.locator('#dayConfirmation').click();assert.deepEqual((await raw()).dayConfirmations,[today]);
    const prodBeforePreview=await raw();
    const preview=await c.newPage();preview.on('dialog',d=>d.accept());preview.on('pageerror',e=>errors.push(String(e)));
    await preview.addInitScript(fixture=>{if(!localStorage.getItem('moj-bilans-preview-v27'))localStorage.setItem('moj-bilans-preview-v27',JSON.stringify(fixture));},fixture);
    await preview.goto(base+'preview/');await preview.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('gotowy do bezpiecznego zapisu'));
    await preview.locator('#dayConfirmation').click();
    assert.deepEqual(await preview.evaluate(()=>JSON.parse(localStorage.getItem('moj-bilans-preview-v27')).dayConfirmations),[today]);
    assert.deepEqual(await raw(),prodBeforePreview);await preview.close();
    await p.locator('.nav-item[data-page="history"]').click();await p.locator('[data-history-period="lastWeek"]').click();
    assert.match(await p.locator('#energyPreviousWeek').innerText(),/Porównanie pełnych sum niedostępne/);
    await c.setOffline(true);
    await p.goto(base+'?energy-offline=1');await writable();
    assert.deepEqual((await raw()).dayConfirmations,[today]);
    await p.locator('#dayConfirmation').click();assert.deepEqual((await raw()).dayConfirmations,[]);
    await p.locator('#dayConfirmation').click();assert.deepEqual((await raw()).dayConfirmations,[today]);
    await c.setOffline(false);
    const before=await raw();
    serving=compatibleRollback;
    await p.locator('.nav-item[data-page="settings"]').click();await p.locator('#np21CheckUpdate').click();
    await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting);
    const navigation=p.waitForNavigation();await p.locator('#np21ReloadUpdate').click();await navigation;
    await writable();assert.match(await p.locator('#appVersion').innerText(),/3\.2\.1/);
    assert.deepEqual(await raw(),before);
    await c.setOffline(true);await p.goto(base+'?compatible-rollback=1');await writable();
    await p.locator('[data-water="250"]').first().click();assert.deepEqual((await raw()).dayConfirmations,[today]);
    assert.equal((await raw()).water.length,before.water.length+1);
    await c.setOffline(false);
    await p.locator('.nav-item[data-page="settings"]').click();
    const d7=p.waitForEvent('download');await p.locator('#exportData').click();
    const rollbackExport=JSON.parse(await readFile(await (await d7).path(),'utf8'));
    assert.equal(rollbackExport.version,7);assert.deepEqual(rollbackExport.dayConfirmations,[today]);
    await p.locator('#importData').setInputFiles({name:'rollback-v7.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(rollbackExport))});
    await p.waitForFunction(()=>document.querySelector('#importData').value==='');
    assert.deepEqual((await raw()).dayConfirmations,[today]);
    await p.locator('.nav-item[data-page="journal"]').click();
    const entry=p.locator('[data-viewentry]').first();
    if(!(await entry.isVisible()))await p.locator('[data-meal-card="lunch"] button[aria-expanded]').first().click();
    await entry.click();await p.locator('#entryEdit').click();await p.locator('#entryGrams').fill('120');
    await p.locator('#entryEditForm button[type="submit"]').click();assert.deepEqual((await raw()).dayConfirmations,[]);
    console.log('PASS compatible rollback exports/restores v7 and invalidates confirmation on edit');
    await c.close();serving=root;
  });
  await check('3.4 assistant upgrade, guarded portion, strict v7, offline and exact 3.3 rollback',async()=>{
    const c=await browser.newContext({serviceWorkers:'allow',acceptDownloads:true,viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const p=await c.newPage();p.on('pageerror',e=>errors.push(String(e)));p.on('dialog',d=>d.accept());
    const future=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
    const yesterday=new Date(Date.parse(today)-86400000).toISOString().slice(0,10);
    const maliciousName='<img src=x onerror="window.assistantXss=1">';
    const original={...fixture,entries:[...fixture.entries,{...fixture.entries[0],id:'future',date:future},
      {...fixture.entries[0],id:'recent-special',date:yesterday,meal:'breakfast',name:'Unique recent meal',grams:80}],
      favorites:[...fixture.favorites,{id:'xss-favorite',name:maliciousName,meal:'lunch',items:[{...product,name:'Unique favorite ingredient',grams:120}]}],dayConfirmations:[future]};
    await p.addInitScript(f=>{if(!localStorage.getItem('moj-bilans-v1'))localStorage.setItem('moj-bilans-v1',JSON.stringify(f));},original);
    const raw=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('moj-bilans-v1')));
    const writable=()=>p.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('gotowy do bezpiecznego zapisu'));
    const update=async()=>{await p.locator('.nav-item[data-page="settings"]').click();await p.locator('#np21CheckUpdate').click();
      await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.waiting);const nav=p.waitForNavigation();await p.locator('#np21ReloadUpdate').click();await nav;await writable();};
    serving=nutritionBaseline;
    await p.goto(base);await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await writable();
    assert.deepEqual(await raw(),original);
    serving=root;await update();assert.ok((await p.locator('#appVersion').innerText()).includes(releaseVersion));assert.deepEqual(await raw(),original);
    await p.locator('.nav-item[data-page="journal"]').click();
    await p.locator('#futureConfirmationRepair').click();assert.deepEqual((await raw()).dayConfirmations,[]);
    assert.deepEqual((await raw()).entries,original.entries);
    await p.locator('#nutritionAssistant summary').click();await p.locator('#assistantMeals article').first().waitFor();
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
    assert.equal(await p.locator('#assistantMeals img').count(),0);
    assert.equal(await p.evaluate(()=>window.assistantXss),undefined);
    assert.ok((await p.locator('#assistantMeals').innerText()).includes(maliciousName));
    const readOnly=await c.newPage();readOnly.on('dialog',d=>d.accept());readOnly.on('pageerror',e=>errors.push(String(e)));
    await readOnly.goto(base);await readOnly.waitForFunction(()=>document.querySelector('#np21SaveStatus').textContent.includes('Inne okno'));
    await readOnly.locator('#nutritionAssistant summary').click();
    const beforeBlocked=await raw();
    await readOnly.locator('#assistantMeals article').filter({has:readOnly.getByText('Fixture recipe',{exact:true})}).first().locator('button').click();
    assert.deepEqual(await raw(),beforeBlocked);
    assert.match(await readOnly.locator('#assistantStatus').innerText(),/Nie zapisano/);
    await readOnly.close();
    console.log('PASS assistant renders imported names as text and second tab cannot write');
    await p.locator('#assistantAllergies').selectOption('milk');assert.equal(await p.locator('#assistantMeals article').count(),0);
    await p.locator('#assistantAllergies').selectOption([]);await p.locator('#assistantExcluded').fill('Fixture, Unique');await p.locator('#assistantRefresh').click();
    assert.equal(await p.locator('#assistantMeals article').count(),0);
    await p.locator('#assistantExcluded').fill('');await p.locator('#assistantRefresh').click();
    await p.locator('#assistantScale').selectOption('0.5');await p.locator('#assistantMeal').selectOption('dinner');
    const before=await raw();const card=p.locator('#assistantMeals article').filter({has:p.getByText('Fixture recipe',{exact:true})}).first();
    await card.locator('button').click();const after=await raw();
    assert.equal(after.entries.length,before.entries.length+1);assert.equal(after.entries.at(-1).grams,100);assert.equal(after.entries.at(-1).meal,'dinner');
    assert.deepEqual(after.goals,before.goals);
    const fav=p.locator('#assistantMeals article').filter({hasText:maliciousName}).first();
    await fav.locator('button').click();
    const afterFav=await raw();assert.equal(afterFav.entries.length,after.entries.length+1);assert.equal(afterFav.entries.at(-1).grams,60);
    const recent=p.locator('#assistantMeals article').filter({hasText:'Unique recent meal'}).first();
    await recent.locator('button').click();
    const afterGroup=await raw();assert.equal(afterGroup.entries.length,afterFav.entries.length+1);assert.equal(afterGroup.entries.at(-1).grams,40);
    assert.equal(afterGroup.entries.at(-1).meal,'dinner');
    assert.deepEqual(afterGroup.goals,before.goals);
    assert.ok(!Object.hasOwn(afterGroup,'assistantExcluded')&&!Object.hasOwn(afterGroup,'assistantAllergies'));
    console.log('PASS assistant scales favorite and recent meal through guarded diary write');
    await p.locator('.nav-item[data-page="settings"]').click();
    const snapshot={app:'MojBilans',version:7,...afterGroup};const missing={...snapshot};delete missing.dayConfirmations;
    for(const invalid of [missing,{...snapshot,dayConfirmations:[future]}]){
      await p.locator('#importData').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))});
      await p.waitForFunction(()=>document.querySelector('#importData').value==='');assert.deepEqual(await raw(),afterGroup);
    }
    await c.setOffline(true);await p.goto(base+'?assistant-offline=1');await writable();
    await p.locator('#nutritionAssistant summary').click();await p.locator('#assistantMeals article').first().waitFor();
    await p.locator('#assistantMeals article').filter({has:p.getByText('Fixture recipe',{exact:true})}).first().locator('button').click();
    assert.equal((await raw()).entries.length,afterGroup.entries.length+1);
    await c.setOffline(false);const final=await raw();serving=nutritionBaseline;await update();
    assert.match(await p.locator('#appVersion').innerText(),/3\.3\.0/);assert.deepEqual(await raw(),final);
    await c.setOffline(true);await p.goto(base+'?nutrition-rollback=1');await writable();
    await p.locator('[data-water="250"]').first().click();assert.equal((await raw()).water.length,final.water.length+1);
    assert.deepEqual((await raw()).entries,final.entries);await c.close();serving=root;
  });
  assert.deepEqual(errors,[]);
  console.log(`STABILITY 2.7.1: ${passed} browser scenarios passed; no page errors.`);
  await context.close();
} catch (error) { console.error('PAGE ERRORS', errors); throw error; } finally { clearTimeout(watchdog); await browser.close(); server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
