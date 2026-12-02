import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeScaleFrame as productionDecoder } from '../domain/kitchen-scale.mjs';
import { decodeScaleFrame as previewDecoder } from '../preview/domain/kitchen-scale.mjs';
import { createScaleSession } from '../domain/kitchen-scale-session.mjs';
import { capturedFrames, createSimulatedScale } from '../preview/bluetooth-lab/scale-fixtures.mjs';

for (const frame of capturedFrames) {
  test('production decoder preserves validated alpha.5 frame ' + frame.grams, () => {
    assert.deepEqual(productionDecoder(frame.bytes), previewDecoder(frame.bytes));
  });
}

test('production session accepts authorized device and rejects invalid notifications', async () => {
  const sim = createSimulatedScale();
  const device = await sim.bluetooth.requestDevice();
  const session = createScaleSession({ bluetooth: { requestDevice: () => { throw Error('chooser must not reopen'); } } });
  try {
    await session.connect(device);
    sim.send(capturedFrames.find(frame => frame.grams === 344).bytes);
    assert.equal(session.getGrams(), 344);
    sim.send(new Uint8Array(20));
    assert.equal(session.getGrams(), null);
  } finally { session.close(); }
});
