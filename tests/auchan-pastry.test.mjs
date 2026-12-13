import test from 'node:test';
import assert from 'node:assert/strict';
import {searchBasicFoods} from '../wyszukiwarka.mjs';

test('Auchan puff pastry: text, verified EAN and 100 g label values', () => {
  const product = searchBasicFoods('ciasto francuskie', 10, 'auchan')[0];
  assert.equal(product.id, 'auchan:ciasto-francuskie-275g');
  assert.deepEqual(searchBasicFoods('5904215110378'), [product]);
  assert.deepEqual([product.unit, product.kcal, product.protein, product.fat, product.carbs], ['g', 378, 4.9, 23, 33]);
  assert.equal(product.isEstimate, false);
  assert.match(product.note, /przed pieczeniem/);
});

test('Auchan sausage pastry: plural, no synthetic barcode, explicit estimate', () => {
  const [product] = searchBasicFoods('parowki w ciescie francuskim', 10, 'auchan');
  assert.equal(product.id, 'auchan:parowka-w-ciescie-francuskim-estimate');
  assert.equal(product.code, null);
  assert.equal(product.isEstimate, true);
  assert.equal(product.verification, 'comparable-product-estimate');
  assert.match(product.note, /110 g.*nie etykieta/);
  assert.equal(Math.round(product.kcal * 1.1), 447);
});

test('Auchan crumble bun: both common names find the same product and nutritional values', () => {
  const [product] = searchBasicFoods('bulka z kruszonka', 10, 'auchan');
  assert.equal(product.id, 'auchan:bulka-z-kruszonka-100g');
  assert.equal(searchBasicFoods('drożdżówka z kruszonką')[0].id, product.id);
  assert.deepEqual([product.unit, product.kcal, product.protein, product.fat, product.carbs], ['g', 396, 9.3, 13, 58]);
  assert.equal(product.verification, 'retailer-product-card');
  assert.equal(product.isEstimate, false);
});

test('Biedronka Culineo sauce: exact 520 g variant is searchable with unverified OFF provenance', () => {
  const [product] = searchBasicFoods('sos slodko kwasny z biedronki', 10, 'biedronka');
  assert.equal(product.id, 'biedronka:culineo-sos-slodko-kwasny-520g');
  assert.deepEqual(searchBasicFoods('5900397735880'), [product]);
  assert.deepEqual([product.kcal, product.protein, product.fat, product.carbs], [92, 0.7, 0.5, 21]);
  assert.equal(product.verification, 'community-label-reference');
  assert.equal(product.isEstimate, true);
});
