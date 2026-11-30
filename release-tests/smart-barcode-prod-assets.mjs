import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const base = 'https://durart.github.io/moj-bilans/';
const preview = new URL('preview/', base);
const worker = await readFile('sw.js', 'utf8');
const refs = [...new Set(['./index.html', './sw.js', ...[...worker.matchAll(/'\.\/([^']+)'/g)].map(x => './' + x[1])])].filter(x => x !== './' && !x.endsWith('/'));
const byPath = new Map(refs.map(ref => [ref.split('?')[0], ref]));
assert.equal(byPath.size, 64);
const hash = data => createHash('sha256').update(data).digest('hex');
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function compare(url, path) {
  const expected = hash(await readFile(path));
  let last;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(20000) });
      assert.equal(response.status, 200);
      const actual = hash(Buffer.from(await response.arrayBuffer()));
      assert.equal(actual, expected, 'SHA256 mismatch');
      return;
    } catch (error) { last = error; if (attempt < 3) await pause(5000); }
  }
  throw Error(String(url) + ': ' + last);
}
let passed = 0;
const items = [...byPath];
for (let i = 0; i < items.length; i += 8) {
  await Promise.all(items.slice(i, i + 8).map(async ([path, ref]) => {
    await compare(new URL(ref, base), path.slice(2));
    passed++;
    console.log('PASS production asset ' + ref);
  }));
}
assert.equal(passed, 64);
await compare(base, 'index.html');
console.log('PASS 64/64 public production assets by SHA256 and directory URL');
for (let i = 0; i < items.length; i += 8) {
  await Promise.all(items.slice(i, i + 8).map(async ([path, ref]) => {
    await compare(new URL(ref, preview), 'preview/' + path.slice(2));
    console.log('PASS staging asset ' + ref);
  }));
}
await compare(preview, 'preview/index.html');
console.log('PASS 64/64 unchanged public staging assets by SHA256 and directory URL');
