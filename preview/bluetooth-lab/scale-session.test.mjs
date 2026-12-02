import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeScaleFrame } from '../domain/kitchen-scale.mjs';
import { createScaleSession } from '../domain/kitchen-scale-session.mjs';
import { capturedFrames, createSimulatedScale } from './scale-fixtures.mjs';

for (const frame of capturedFrames) test('captured frame ' + frame.grams, () => {
  assert.equal(decodeScaleFrame(frame.bytes).grams, frame.grams);
});
test('reject corrupted checksum and truncated frame', () => {
  const bytes = capturedFrames[1].bytes.slice(); bytes[19] ^= 1;
  assert.equal(decodeScaleFrame(bytes), null);
  assert.equal(decodeScaleFrame(bytes.slice(0,19)), null);
});
test('session requires fresh positive reading and invalidates on disconnect', async () => {
  const sim = createSimulatedScale(); let time = 0;
  const session = createScaleSession({ bluetooth: sim.bluetooth, now: () => time });
  try {
    await session.connect();
    assert.equal(session.getGrams(), null);
    sim.send(capturedFrames[0].bytes); assert.equal(session.getGrams(), null);
    sim.send(capturedFrames[5].bytes); assert.equal(session.getGrams(), 344);
    time = 10000; assert.equal(session.getGrams(), null);
    sim.send(capturedFrames[3].bytes); assert.equal(session.getGrams(), 47);
    sim.send(new Uint8Array(20)); assert.equal(session.getGrams(), null);
    sim.send(capturedFrames[4].bytes); sim.drop(); assert.equal(session.getGrams(), null);
    await session.connect(); assert.equal(session.getGrams(), null);
  } finally { session.close(); }
});
test('unsupported and denied permission do not yield weight', async () => {
  for (const bluetooth of [undefined, {requestDevice: async () => { throw Error('denied'); }}]) {
    const session = createScaleSession({bluetooth});
    await session.connect(); assert.equal(session.getGrams(), null); session.close();
  }
});

test('cancel pending chooser blocks overlapping attempt and ignores late result', async () => {
  const sim = createSimulatedScale(); let resolve, calls=0;
  const session=createScaleSession({bluetooth:{requestDevice:()=>{calls++;return new Promise(r=>resolve=r);}}});
  const first=session.connect(); session.close(); await session.connect();
  assert.equal(calls,1); resolve(await sim.bluetooth.requestDevice()); await first;
  assert.equal(session.getGrams(),null);
});
test('permission failure remains visible after pending operation completes', async () => {
  let state;
  const session=createScaleSession({bluetooth:{requestDevice:async()=>{throw Error('denied');}},onChange:s=>state=s});
  await session.connect(); assert.equal(state.status,'error'); assert.equal(state.busy,false);
});
test('cancel during GATT connection disconnects late completion', async () => {
  const sim=createSimulatedScale(), device=await sim.bluetooth.requestDevice();
  let resolve; device.gatt.connect=()=>new Promise(r=>resolve=()=>{device.gatt.connected=true;r(device.gatt);});
  const session=createScaleSession({bluetooth:sim.bluetooth});
  const pending=session.connect(); await Promise.resolve(); session.close(); resolve(); await pending;
  assert.equal(device.gatt.connected,false); assert.equal(session.getGrams(),null);
});

test('remembered authorized device connects without opening chooser', async () => {
  const sim = createSimulatedScale();
  const device = await sim.bluetooth.requestDevice();
  const session = createScaleSession({ bluetooth: { requestDevice: () => { throw Error('chooser must not open'); } } });
  await session.connect(device);
  sim.send(capturedFrames[5].bytes);
  assert.equal(session.getGrams(), 344);
  session.close();
});
test('remembered device can reconnect after dropping connection', async () => {
  const sim = createSimulatedScale();
  const device = await sim.bluetooth.requestDevice();
  const session = createScaleSession({ bluetooth: sim.bluetooth });
  await session.connect(device);
  sim.drop();
  assert.equal(session.getGrams(), null);
  await session.connect(device);
  sim.send(capturedFrames[3].bytes);
  assert.equal(session.getGrams(), 47);
  session.close();
});

test('diagnostics count notifications and rejected frames without persisting identifiers', async () => {
  const sim = createSimulatedScale();
  let state;
  const session = createScaleSession({ bluetooth: sim.bluetooth, onChange: next => { state = next; } });
  await session.connect();
  sim.send(capturedFrames[5].bytes);
  assert.equal(state.diagnostics.packets, 1);
  assert.equal(state.diagnostics.rejected, 0);
  assert.equal(state.reading.grams, 344);
  assert.match(state.diagnostics.lastHex, /^AC 41 /);
  sim.send(new Uint8Array(20));
  assert.equal(state.diagnostics.packets, 2);
  assert.equal(state.diagnostics.rejected, 1);
  assert.equal(state.status, 'invalid');
  assert.equal('deviceId' in state.diagnostics, false);
  session.close();
});
