import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeWeight} from './decoder.mjs';
function frame(hex, checksum) {
  return Uint8Array.from([0xac,0x41,1,0,...hex,...Array(11).fill(0),0xa6,checksum]);
}
for (const [hex,checksum,mg,g] of [[[0,0,0],0xa7,0,0],[[1,0xb0,0x80],0xd8,110720,111],[[6,0xa1,0xd0],0x1e,434640,435]]) {
  test('Observed frame '+g+' g',()=>assert.deepEqual(decodeWeight(frame(hex,checksum)),{milligrams:mg,grams:g}));
}
test('Reject truncated frame',()=>assert.equal(decodeWeight(new Uint8Array(19)),null));
test('Reject unknown header',()=>{const b=frame([0,0,0],0);b[0]=0;assert.equal(decodeWeight(b),null);});
test('Reject out of range',()=>assert.equal(decodeWeight(frame([255,255,255],0)),null));
