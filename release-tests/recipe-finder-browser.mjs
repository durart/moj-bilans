import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
const server=spawn(process.execPath,['preview-server.mjs'],{env:{...process.env,PORT:'4199'},stdio:'inherit'});
const base='http://127.0.0.1:4199/';
let browser;
try{
  let ready=false;
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}
  assert.ok(ready);
  browser=await chromium.launch();
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'allow'});
  await context.route('https://world.openfoodfacts.org/**',r=>r.abort());
  const prod=await context.newPage(),page=await context.newPage(),errors=[];
  for(const p of [prod,page])p.on('pageerror',e=>errors.push(String(e)));
  const load=async(p,url)=>{await p.goto(url);await p.evaluate(()=>navigator.serviceWorker.ready);await p.reload();await p.waitForFunction(()=>!!navigator.serviceWorker.controller);};
  await load(prod,base);await load(page,base+'preview/');
  const snapshot=()=>page.evaluate(()=>[localStorage.getItem('moj-bilans-v1'),localStorage.getItem('moj-bilans-preview-v27')]);
  const before=await snapshot();
  const nav=p=>p.locator('[data-page="recipes"]').click();
  await nav(page);await page.locator('#recipeFinderPanel summary').click();
  await page.locator('#recipeFinderCategory').selectOption('dairy');
  await page.locator('#recipeFinderSearch').fill('jajka');
  await page.locator('input[value="base:egg"]').check();
  await page.locator('#recipeFinderCategory').selectOption('fruit');
  await page.locator('#recipeFinderSearch').fill('jablko');
  await page.locator('input[value="fruit:apple"]').check();
  assert.match(await page.locator('#recipeFinderSelected').textContent(),/2$/);
  await page.locator('#recipeFinderFind').click();
  assert.ok(await page.locator('#recipeBookList .rf-match').count()>0);
  assert.match(await page.locator('#recipeBookList .rb-card').first().textContent(),/dopasowania/);
  const first=await page.locator('#recipeBookList .rb-card strong').first().textContent();
  await page.locator('#recipeBookList .rb-card').first().click();
  await page.locator('#recipeBookBack').click();
  assert.equal(await page.locator('#recipeBookList .rb-card strong').first().textContent(),first);
  await page.locator('#recipeFinderMissing').selectOption('0');
  for(const node of await page.locator('#recipeBookList .rf-match').all())assert.match(await node.textContent(),/^100%/);
  await page.locator('#recipeFinderMissing').selectOption('all');
  await page.locator('#recipeFinderKcal').selectOption('300');
  for(const node of await page.locator('#recipeBookList .rb-card').all()){
    const kcal=Number((await node.textContent()).match(/(\d+) kcal/)?.[1]);assert.ok(kcal<=300);
  }
  assert.deepEqual(await snapshot(),before);
  await nav(prod);await prod.locator('#recipeFinderPanel summary').click();
  assert.match(await prod.locator('#recipeFinderSelected').textContent(),/0$/);
  await context.setOffline(true);
  await page.reload();await nav(page);await page.locator('#recipeFinderPanel summary').click();
  assert.match(await page.locator('#recipeFinderSelected').textContent(),/2$/);
  await page.locator('#recipeFinderFind').click();
  assert.ok(await page.locator('#recipeBookList .rf-match').count()>0);
  await page.locator('#recipeFinderPanel summary').click();
  await page.locator('#recipeFinderClear').click();
  assert.match(await page.locator('#recipeFinderSelected').textContent(),/0$/);
  assert.equal(await page.locator('#recipeBookList .rf-match').count(),0);
  assert.deepEqual(await snapshot(),before);
  assert.deepEqual(errors,[]);
  console.log('PASS recipe finder multi-category search, ranking, filters, back, offline, storage isolation, unchanged diary');
  await context.close();
}finally{await browser?.close();server.kill();}
