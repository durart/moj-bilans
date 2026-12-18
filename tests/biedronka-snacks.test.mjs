import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BIEDRONKA_SNACKS } from '../przekaski-biedronka.mjs';
import { searchBasicFoods } from '../wyszukiwarka.mjs';

test('the Biedronka bakery search has all 19 snack products and no estimated macros disguised as verified', () => {
  const found = searchBasicFoods('wypieki biedronka',30,'biedronka');
  assert.equal(BIEDRONKA_SNACKS.length,19);
  assert.deepEqual(new Set(found.map(x=>x.id)),new Set(BIEDRONKA_SNACKS.map(x=>x.id)));
  for (const product of found) {
    const { serving } = product;
    assert.equal(serving.kind,'piece');
    assert.equal(serving.unit,'g');
    assert.ok(serving.amount >= 60 && serving.amount <= 320);
    for(const key of ['kcal','protein','fat','carbs']) {
      assert.ok(Number.isFinite(product[key]) && product[key] > 0);
      assert.equal(serving[key],product[key] * serving.amount / 100);
    }
    assert.equal(product.isEstimate,product.id.endsWith(':duet-truskawka'));
  }
  const curry=found.find(x=>x.id.endsWith(':kurczak-curry'));
  assert.equal(curry.serving.amount,95);
  assert.equal(curry.serving.kcal,230.85);
  assert.equal(curry.protein,8.91);
  assert.equal(searchBasicFoods('borek ze szpinakiem',30,'biedronka')[0].serving.amount,75);
  assert.equal(searchBasicFoods('hot dog z berlinką',30,'biedronka')[0].serving.amount,120);
});

test('both applications ship identical bakery data and cache it offline', () => {
  assert.deepEqual(readFileSync('preview/przekaski-biedronka.mjs'),readFileSync('przekaski-biedronka.mjs'));
  for(const path of ['', 'preview/']) {
    assert.match(readFileSync(path+'sw.js','utf8'), /'\.\/przekaski-biedronka\.mjs'/);
    assert.match(readFileSync(path+'produkty-podstawowe.mjs','utf8'), /\.\.\.BIEDRONKA_SNACKS/);
  }
});
