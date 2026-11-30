// Pure product identity and provenance helpers; retain legacy diary field semantics.
(() => {
  'use strict';

  function productKey(product) {
    return product.ean && /^\d{8,14}$/.test(product.ean)
      ? `ean:${product.ean}`
      : `name:${String(product.name || '').trim().toLocaleLowerCase('pl')}|${String(product.brand || '').trim().toLocaleLowerCase('pl')}`;
  }

  function normalizeBarcode(raw) {
    if (typeof raw !== 'string') return null;
    const value = raw.trim().replace(/\s/g, '');
    return /^\d{8,14}$/.test(value) ? value : null;
  }

  function findOwnBarcode(products, raw) {
    const code = normalizeBarcode(raw);
    const matches = code ? products.filter(product => normalizeBarcode(product?.ean) === code) : [];
    return matches.length === 1 ? matches[0] : null;
  }

  // Never silently replace a different package or discard a record at the capacity limit.
  function ownProductUpdate(products, product, editing = null) {
    const code = normalizeBarcode(product.ean);
    if (product.ean && !code) return { error: 'invalid' };
    const index = editing === null ? -1 : products.indexOf(editing);
    if (editing !== null && index < 0) return { error: 'missing' };
    const collision = products.findIndex((item, i) => i !== index &&
      (code ? normalizeBarcode(item.ean) === code : !normalizeBarcode(item.ean) && productKey(item) === productKey(product)));
    if (collision >= 0) return { error: 'duplicate' };
    if (index < 0 && products.length >= 5000) return { error: 'capacity' };
    return { products: index < 0 ? [product, ...products] : products.map((item, i) => i === index ? product : item) };
  }

  function provenance(product) {
    const result = {};
    if (typeof product?.recipeId === 'string') result.recipeId = product.recipeId;
    if (typeof product?.isEstimate === 'boolean') result.isEstimate = product.isEstimate;
    if (typeof product?.verification === 'string' && product.verification) result.verification = product.verification.slice(0, 80);
    if (typeof product?.sourceName === 'string' && product.sourceName) result.sourceName = product.sourceName.slice(0, 200);
    if (typeof product?.sourceUrl === 'string' && /^https:\/\//i.test(product.sourceUrl)) result.sourceUrl = product.sourceUrl.slice(0, 600);
    return result;
  }

  globalThis.MojBilansProducts = Object.freeze({ productKey, provenance, normalizeBarcode, findOwnBarcode, ownProductUpdate });
})();
