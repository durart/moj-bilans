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
