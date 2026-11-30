import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const port = 4197;
const base = 'http://127.0.0.1:' + port + '/preview/';
const key = 'moj-bilans-preview-v27';
const code = '012345678905';
const second = '5901234123457';
const unknown = '9876543210128';
const legacy = { name: 'Legacy product', source: 'Własny', brand: '', ean: '', nutrients: { kcal: 100, protein: 5, carbs: 20, fat: 0 } };
const fixture = { entries: [], custom: [legacy], recent: [], productFavorites: ['name:legacy product|'], portions: {'name:legacy product|': 150} };
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let browser, server;
try {
  server = spawn(process.execPath, ['preview-server.mjs'], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  let ready = false;
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(base)).ok) { ready = true; break; } } catch {}
    await sleep(200);
  }
  assert.ok(ready, 'Preview server unavailable');
  browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined });
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true, serviceWorkers: 'allow' });
  let networkCalls = 0;
  let holdLookup = null;
  let markLookupStarted = null;
  await context.route('https://world.openfoodfacts.org/**', async route => {
    networkCalls++;
    if (holdLookup) { markLookupStarted?.(); await holdLookup; }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 0 }) });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(String(error)));
  page.on('dialog', dialog => dialog.accept());
  await page.addInitScript(({ fixture, key, code }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(fixture));
    if (!localStorage.getItem('moj-bilans-v1')) localStorage.setItem('moj-bilans-v1', 'production-sentinel');
    window.BarcodeDetector = class {
      static async getSupportedFormats() { return ['ean_13', 'upc_a']; }
      async detect() { return [{ rawValue: code }]; }
    };
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', { configurable: true, value: async () => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 32;
      const ctx = canvas.getContext('2d');
      ctx.fillRect(0, 0, 32, 32);
      const stream = canvas.captureStream(10);
      window.testCameraStream = stream;
      const timer = setInterval(() => {
        if (stream.getTracks().every(track => track.readyState === 'ended')) { clearInterval(timer); return; }
        ctx.fillStyle = ctx.fillStyle === '#000000' ? '#ffffff' : '#000000';
        ctx.fillRect(0, 0, 32, 32);
      }, 100);
      return stream;
    } });
  }, { fixture, key, code });
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  const ownForm = async () => {
    await page.locator('.nav-item[data-page="products"]').click();
    await page.locator('#newOwnProduct').click();
    await page.locator('#ownBarcode').waitFor();
  };
  const nutrition = async name => {
    await page.locator('#productName').fill(name);
    await page.locator('#productKcal').fill('100');
    await page.locator('#productProtein').fill('5');
    await page.locator('#productCarbs').fill('20');
    await page.locator('#productFat').fill('0');
  };
  const save = async () => {
    await page.locator('#saveOwnOnly').click();
    await page.locator('#modalBackdrop').waitFor({ state: 'hidden' });
  };
  const lookup = async value => {
    await page.locator('.nav-item[data-page="journal"]').click();
    await page.locator('#npQuickEan').click();
    await page.locator('#eanInput').fill(value);
    await page.locator('#eanForm button[type="submit"]').click();
  };
  await ownForm();
  assert.equal(await page.locator('#modalTitle').innerText(), 'Własny produkt');
  await page.locator('#ownScanButton').click();
  await page.waitForFunction(value => document.querySelector('#ownBarcode').value === value, code);
  assert.ok(await page.evaluate(() => window.testCameraStream.getTracks().every(t => t.readyState === 'ended')));
  await nutrition('Test variant');
  await save();
  assert.equal((await stored()).entries.length, 0);
  assert.equal((await stored()).custom[0].ean, code);
  console.log('PASS camera capture, leading zero, camera release and catalog-only save');
  await ownForm();
  await page.locator('#ownBarcode').fill(second);
  await nutrition('Test variant');
  await save();
  assert.equal((await stored()).custom.filter(p => p.name === 'Test variant').length, 2);
  await ownForm();
  await page.locator('#ownBarcode').fill(second);
  await nutrition('Duplicate');
  await page.locator('#saveOwnOnly').click();
  assert.match(await page.locator('#feedback').innerText(), /już/);
  assert.equal((await stored()).custom.length, 3);
  await page.locator('#ownBarcode').fill('bad');
  await page.locator('#saveOwnOnly').click();
  assert.match(await page.locator('#feedback').innerText(), /8–14/);
  await page.locator('#modalClose').click();
  console.log('PASS distinct variants and duplicate/invalid rejection');
  await page.reload();
  await context.setOffline(true);
  await lookup(code);
  await page.locator('#productForm').waitFor();
  assert.equal(await page.locator('#productName').inputValue(), 'Test variant');
  assert.equal(networkCalls, 0);
  await page.locator('#pfsSubmit').click();
  await page.locator('#modalBackdrop').waitFor({ state: 'hidden' });
  assert.equal((await stored()).entries[0].ean, code);
  await context.setOffline(false);
  console.log('PASS own EAN offline after reload and diary add');
  // A stale network response must not supersede a newer camera session.
  let releaseLookup;
  holdLookup = new Promise(resolve => { releaseLookup = resolve; });
  const lookupStarted = new Promise(resolve => { markLookupStarted = resolve; });
  await lookup(unknown);
  await lookupStarted;
  await page.locator('#scanButton').click();
  await page.waitForFunction(value => document.querySelector('#productName').value === value && !document.querySelector('#productForm').classList.contains('hidden'), 'Test variant');
  releaseLookup();
  holdLookup = null;
  markLookupStarted = null;
  await sleep(200);
  assert.equal(await page.locator('#productName').inputValue(), 'Test variant');
  assert.equal(await page.locator('#eanCreateOwn').isVisible(), false);
  await page.locator('#modalClose').click();
  console.log('PASS newer scan supersedes delayed online lookup');
  await lookup(unknown);
  await page.locator('#eanCreateOwn').click();
  assert.equal(await page.locator('#ownBarcode').inputValue(), unknown);
  await nutrition('Missing product');
  await save();
  assert.equal((await stored()).custom[0].ean, unknown);
  console.log('PASS unknown code retained in new product form');
  await page.locator('#customProductsList .compact-item').filter({ hasText: 'Legacy product' }).locator('[data-edit-custom]').click();
  await page.locator('#ownBarcode').fill('12345678');
  await save();
  const edited = await stored();
  assert.equal(edited.custom.find(p => p.name === 'Legacy product').ean, '12345678');
  assert.ok(edited.productFavorites.includes('ean:12345678'));
  assert.equal(edited.portions['ean:12345678'], 150);
  assert.equal(edited.entries.length, 1);
  console.log('PASS assigning code to legacy product preserves diary, favorite and portion');
  await page.locator('.nav-item[data-page="settings"]').click();
  const downloading = page.waitForEvent('download');
  await page.locator('#exportData').click();
  const download = await downloading;
  const backup = JSON.parse(await readFile(await download.path(), 'utf8'));
  assert.ok(backup.custom.some(p => p.ean === code));
  assert.equal(backup.entries[0].ean, code);
  await page.locator('#importData').setInputFiles({ name: 'smart-barcode.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) });
  await page.waitForFunction(() => document.querySelector('#importData').value === '');
  assert.deepEqual((await stored()).custom, edited.custom);
  assert.equal(await page.evaluate(() => localStorage.getItem('moj-bilans-v1')), 'production-sentinel');
  assert.deepEqual(errors, []);
  console.log('PASS JSON export/restore and preview namespace isolation');
} finally {
  if (browser) await browser.close();
  if (server) { server.kill('SIGTERM'); await sleep(100); }
}
