import assert from 'node:assert/strict';
import './domain/storage.js';

const { read, write } = globalThis.MojBilansStorage;
const records = new Map();
const storage = {
  getItem: key => records.has(key) ? records.get(key) : null,
  setItem: (key, value) => records.set(key, value)
};
assert.deepEqual(read(storage, 'diary'), { data: {}, error: null });
const fixture = { entries: [{ id: '1' }], recipes: [{ id: 'r' }] };
write(storage, 'diary', JSON.stringify(fixture));
assert.deepEqual(read(storage, 'diary'), { data: fixture, error: null });
for (const invalid of ['{', 'null', '[]', '{}', '{"entries":{}}']) {
  records.set('diary', invalid);
  const result = read(storage, 'diary');
  assert.deepEqual(result.data, {});
  assert.match(result.error, /Zapis zablokowano/);
  assert.equal(records.get('diary'), invalid, 'Unreadable data must not be overwritten');
}
const unavailable = { getItem: () => { throw Error('denied'); } };
assert.match(read(unavailable, 'diary').error, /denied/);
assert.throws(() => write({ setItem: () => { throw Error('quota'); } }, 'diary', '{}'), /quota/);
assert.throws(() => write({ setItem: () => {}, getItem: () => 'different' }, 'diary', '{}'), /Odczyt po zapisie/);
const productionKey = 'moj-bilans-v1';
const previewKey = 'moj-bilans-preview-v27';
const original = JSON.stringify({entries:[{id:'production'}]});
const preview = JSON.stringify({entries:[{id:'preview'}]});
records.set(productionKey, original);
write(storage, previewKey, preview);
assert.equal(records.get(productionKey), original);
assert.equal(records.get(previewKey), preview);
assert.throws(() => write({
  setItem: () => { throw new DOMException('No space', 'QuotaExceededError'); },
  getItem: storage.getItem
}, previewKey, '{}'), {name:'QuotaExceededError'});
assert.equal(records.get(productionKey), original);
assert.equal(records.get(previewKey), preview);
console.log('Guarded persistence and non-destructive failure behavior verified.');

const { createWriteGuard } = globalThis.MojBilansStorage;
const tick = () => new Promise(resolve => setImmediate(resolve));
const held = new Set();
const locks = { async request(name, options, callback) {
  if (held.has(name)) return callback(null);
  held.add(name);
  try { return await callback({ name }); } finally { held.delete(name); }
} };
const initial = storage.getItem(productionKey);
const first = createWriteGuard(storage, productionKey, initial, locks);
const second = createWriteGuard(storage, productionKey, initial, locks);
const isolated = createWriteGuard(storage, previewKey, storage.getItem(previewKey), locks);
assert.throws(() => first.write('{}'), /blokady/);
first.acquire(); await tick(); second.acquire(); isolated.acquire(); await tick();
assert.ok(first.isWriter()); assert.ok(!second.isWriter()); assert.ok(isolated.isWriter());
first.write('{"entries":[{"id":"new"}]}');
assert.throws(() => second.write(initial), /blokady/);
assert.equal(storage.getItem(productionKey), '{"entries":[{"id":"new"}]}');
first.close(); await tick(); second.acquire(); await tick();
assert.ok(!second.isWriter(), 'Stale second tab must reload before acquiring');
const fresh = createWriteGuard(storage, productionKey, storage.getItem(productionKey), locks);
fresh.acquire(); await tick(); assert.ok(fresh.isWriter());
storage.setItem(productionKey, '{"entries":[]}');
assert.throws(() => fresh.write(initial), /innym oknie/);
assert.throws(() => fresh.assertUnchanged(), /innym oknie/);
fresh.close(); isolated.close();
const unsupported = createWriteGuard(storage, productionKey, storage.getItem(productionKey), undefined);
unsupported.acquire(); assert.throws(() => unsupported.write(initial), /blokady/);
console.log('PASS exclusive writer, stale writer, unsupported locks, independent staging and legacy external change');

const denied = createWriteGuard(storage, productionKey, storage.getItem(productionKey), {request:()=>Promise.reject(Error('denied'))});
denied.acquire(); await tick(); assert.ok(!denied.isWriter()); assert.throws(()=>denied.write(initial),/blokady/);
console.log('PASS rejected Web Locks request fails closed');
