import { releaseVersion } from './release-tests/release-contract.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import './domain/products.js';

const { productKey, provenance, normalizeBarcode, findOwnBarcode, ownProductUpdate } = globalThis.MojBilansProducts;
assert.equal(productKey({ ean: '5901234123457', name: 'Test' }), 'ean:5901234123457');
assert.equal(productKey({ ean: 'bad', name: '  ŻÓŁTY Ser ', brand: ' Firma ' }), 'name:żółty ser|firma');
assert.equal(productKey({ name: 'Produkt' }), 'name:produkt|');
assert.deepEqual(provenance({}), {});
assert.deepEqual(provenance({ recipeId: 'recipe', isEstimate: false, verification: 'verified', sourceName: 'label', sourceUrl: 'https://example.org' }), {
  recipeId: 'recipe', isEstimate: false, verification: 'verified', sourceName: 'label', sourceUrl: 'https://example.org'
});
assert.deepEqual(provenance({ sourceUrl: 'javascript:alert(1)', isEstimate: 'false' }), {});
assert.equal(provenance({ verification: 'x'.repeat(100) }).verification.length, 80);
assert.equal(provenance({ sourceName: 'x'.repeat(300) }).sourceName.length, 200);
assert.equal(provenance({ sourceUrl: 'https://example.org/' + 'x'.repeat(800) }).sourceUrl.length, 600);
const first = { name: 'Same name', ean: '012345678905' };
const second = { name: 'Same name', ean: '5901234123457' };
const legacy = { name: 'Legacy product', ean: '' };
assert.equal(normalizeBarcode(' 012345678905 '), '012345678905');
assert.equal(normalizeBarcode('0123 4567'), '01234567');
for (const invalid of ['', 12345678, '1234567', '123456789012345', '<script>']) assert.equal(normalizeBarcode(invalid), null);
assert.equal(findOwnBarcode([first, second], '012345678905'), first);
assert.equal(findOwnBarcode([first], second.ean), null);
assert.equal(findOwnBarcode([first, { ...second, ean: first.ean }], first.ean), null);
assert.deepEqual(ownProductUpdate([first], second).products, [second, first]);
assert.equal(ownProductUpdate([first], { ...second, ean: first.ean }).error, 'duplicate');
assert.equal(ownProductUpdate([first, second], { ...first, ean: second.ean }, first).error, 'duplicate');
assert.deepEqual(ownProductUpdate([legacy, first], { ...legacy, ean: second.ean }, legacy).products, [{ ...legacy, ean: second.ean }, first]);
assert.equal(ownProductUpdate([first], second, legacy).error, 'missing');
assert.equal(ownProductUpdate([first], { ...second, ean: 'invalid' }).error, 'invalid');
assert.equal(ownProductUpdate(Array.from({ length: 5000 }, () => legacy), second).error, 'capacity');
assert.deepEqual(ownProductUpdate([legacy], second).products, [second, legacy]);
const html = readFileSync('index.html', 'utf8');
const sw = readFileSync('sw.js', 'utf8');
assert.ok(html.indexOf('domain/products.js?v=3.2.0') < html.indexOf('app.js?v=' + releaseVersion + ''));
assert.match(sw, /domain\/products\.js\?v=3\.2\.0/);
console.log('Product identity and source provenance compatibility verified.');
