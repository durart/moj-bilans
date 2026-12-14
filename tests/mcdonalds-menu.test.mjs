import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MCDONALDS_MENU, isMcDonaldsMenuQuery } from '../mcdonalds-menu.mjs';
import { searchBasicFoods } from '../wyszukiwarka.mjs';
import { requireCachedSearch } from '../release-tests/release-contract.mjs';

test('Polish menu has unique local entries, source and clearly separated portions', () => {
  assert.equal(MCDONALDS_MENU.length, 230);
  assert.equal(new Set(MCDONALDS_MENU.map(r => r.id)).size, 230);
  assert.equal(searchBasicFoods('McDonald’s', 300).filter(r => r.category === 'mcdonalds').length, 230);
  for (const q of ["McDonald's", 'mcdonalds', 'menu McDonald’s', 'mcd']) assert.ok(isMcDonaldsMenuQuery(q));
  assert.ok(!isMcDonaldsMenuQuery('mcdonalds frytki'));
  for (const item of MCDONALDS_MENU) {
    assert.ok(item.sourceUrl.startsWith('https://cdn.mcdonalds.pl/'));
    for (const k of ['kcal', 'protein', 'fat', 'carbs']) assert.ok(Number.isFinite(item.serving[k]) && item.serving[k] >= 0);
  }
  for (const [q,kcal,b,t,w] of [
    ['drwal',923,39,53,71], ['big mac',544,27,29,42],
    ['stripsy 3 szt',377,26,18,28], ['frytki srednie mcdonalds',327,4.1,15,41],
    ['mcwrap chrupiacy bekon deluxe',648,25,33,59], ['coca cola zero 500 ml',2,0,0,0]
  ]) {
    const [item] = searchBasicFoods(q);
    assert.deepEqual(['kcal','protein','fat','carbs'].map(k => item.serving[k]), [kcal,b,t,w], q);
    assert.equal(item.code, null);
  }
});

test('both servings and versioned menu module remain available offline', () => {
  for (const prefix of ['', 'preview/']) {
    const app = readFileSync(prefix+'app.js','utf8'), worker = readFileSync(prefix+'sw.js','utf8');
    requireCachedSearch(app, worker);
    assert.throws(() => requireCachedSearch(app, worker.replace(/interfejs-wyszukiwarki\.mjs\?v=[^']+/, 'interfejs-wyszukiwarki.mjs?v=invalid')));
    assert.ok(worker.includes("'./mcdonalds-menu.mjs'"));
    assert.deepEqual(readFileSync(prefix+'mcdonalds-menu.mjs'),readFileSync('mcdonalds-menu.mjs'));
  }
});
