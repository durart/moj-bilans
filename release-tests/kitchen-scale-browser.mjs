import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';
const server = spawn(process.execPath, ['preview-server.mjs'], { env:{...process.env,PORT:'4199'}, stdio:'inherit' });
let browser;
try {
  const base='http://127.0.0.1:4199/preview/';
  for(let i=0;i<60;i++){try{if((await fetch(base)).ok)break;}catch{}await new Promise(r=>setTimeout(r,200));}
  browser=await chromium.launch();
  const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
  await context.addInitScript(async()=> {
    const characteristic=new EventTarget();
    characteristic.startNotifications=async()=>characteristic;
    const device=new EventTarget();
    device.gatt={connected:false,async connect(){this.connected=true;return this;},disconnect(){this.connected=false;},async getPrimaryService(){return {getCharacteristic:async()=>characteristic};}};
    Object.defineProperty(navigator,'bluetooth',{value:{requestDevice:async()=>device}});
    window.sendScaleFrame=()=>{characteristic.value=new DataView(Uint8Array.from([0xac,0x41,1,0,5,0x41,0xa0,...Array(11).fill(0),0xa6,0x8d]).buffer);characteristic.dispatchEvent(new Event('characteristicvaluechanged'));};
  });
  const page=await context.newPage();
  await page.goto(base);
  await page.locator('#npQuickAdd').click();
  await page.locator('.pfs-tabs [data-mode="manual"]').click();
  await page.locator('#productGrams').fill('150');
  const before=await page.evaluate(()=>JSON.stringify(localStorage));
  await page.locator('#scaleConnect').click();
  await page.waitForFunction(()=>document.querySelector('#scaleStatus').textContent.includes('Połączono'));
  await page.evaluate(()=>window.sendScaleFrame());
  assert.equal(await page.locator('#productGrams').inputValue(),'150');
  await page.locator('#scaleApply').click();
  assert.equal(await page.locator('#productGrams').inputValue(),'344');
  assert.equal(await page.evaluate(()=>JSON.stringify(localStorage)),before);
  await page.locator('#productGrams').fill('200');
  assert.equal(await page.locator('#productGrams').inputValue(),'200');
  await page.locator('#scaleDisconnect').click();
  assert.equal(await page.locator('#scaleApply').isDisabled(),true);
  await page.locator('#modalClose').click();
  console.log('PASS exact preview scale form: explicit apply, manual override, no storage mutation, disconnect');
} finally { await browser?.close(); server.kill(); }
