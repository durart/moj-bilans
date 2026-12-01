import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
const server = spawn(process.execPath, ['preview-server.mjs'], { env:{...process.env,PORT:'4199'}, stdio:'inherit' });
let browser;
try {
  const base='http://127.0.0.1:4199/preview/';
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch();
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'});
  await context.addInitScript(async()=> {
    if (!localStorage.getItem('moj-bilans-v1')) localStorage.setItem('moj-bilans-v1', JSON.stringify({ sentinel: 'production-untouched' }));
    const characteristic=new EventTarget();
    characteristic.startNotifications=async()=>characteristic;
    const device=new EventTarget();device.name='MY_SCALE';
    device.gatt={connected:false,async connect(){this.connected=true;return this;},disconnect(){this.connected=false;},async getPrimaryService(){return {getCharacteristic:async()=>characteristic};}};
    Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>device,getDevices:async()=>[device]}});
    window.sendZeroFrame=()=>{characteristic.value=new DataView(Uint8Array.from([0xac,0x41,1,0,...Array(14).fill(0),0xa6,0xa7]).buffer);characteristic.dispatchEvent(new Event('characteristicvaluechanged'));};
    window.sendScaleFrame=()=>{characteristic.value=new DataView(Uint8Array.from([0xac,0x41,1,0,5,0x41,0xa0,...Array(11).fill(0),0xa6,0x8d]).buffer);characteristic.dispatchEvent(new Event('characteristicvaluechanged'));};
  });
  const page=await context.newPage();
  await page.goto(base);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await page.reload();
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert.match(await page.locator('#appVersion').textContent(),/3\.5\.0-alpha\.5/);
  const cached=await page.evaluate(async()=>{const cache=await caches.open('moj-bilans-preview-recipes-v350-kitchen-scale-preview-4');return Promise.all(['ui/kitchen-scale.mjs?v=3.5.0-alpha.5','domain/kitchen-scale-session.mjs','domain/kitchen-scale.mjs'].map(async p=>!!(await cache.match(new URL(p,location.href)))));});
  assert.deepEqual(cached,[true,true,true]);
  await context.setOffline(true);
  await page.reload();
  await page.locator('#npQuickAdd').waitFor();

  await page.locator('#npQuickAdd').click();
  await page.locator('.pfs-tabs [data-mode="manual"]').click();
  const before=await page.evaluate(()=>JSON.stringify(localStorage));
  await page.waitForFunction(()=>document.querySelector('#scaleStatus').textContent.includes('Połączono'));
  await page.evaluate(()=>window.sendZeroFrame());
  await page.waitForTimeout(900);
  assert.notEqual(await page.locator('#productGrams').inputValue(),'0');
  await page.evaluate(()=>window.sendScaleFrame());
  await page.waitForTimeout(150);
  await page.evaluate(()=>window.sendScaleFrame());
  assert.notEqual(await page.locator('#productGrams').inputValue(),'344');
  await page.waitForFunction(()=>document.querySelector('#productGrams').value==='344');
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before);
  await page.locator('#productGrams').fill('200');
  await page.evaluate(()=>window.sendScaleFrame());
  await page.waitForTimeout(1000);
  assert.equal(await page.locator('#productGrams').inputValue(),'200');
  await page.locator('#backToLookup').click();
  await page.waitForFunction(()=>document.querySelector('#scaleLiveStatus').textContent==='');
  assert.equal(await page.evaluate(()=>localStorage.getItem('moj-bilans-v1')),JSON.stringify({sentinel:'production-untouched'}));
  await page.locator('#modalClose').click();
  await context.setOffline(false);
  console.log('PASS remembered scale offline auto weight, manual override, no storage mutation');
} finally { await browser?.close(); server.kill(); }
