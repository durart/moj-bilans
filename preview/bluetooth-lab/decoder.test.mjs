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

test('Reject non-byte input',()=>assert.equal(decodeWeight(null),null));
test('Reject oversized frame',()=>assert.equal(decodeWeight(new Uint8Array(21)),null));
for (const index of [1,2,3,18]) test('Reject unexpected field '+index,()=>{const b=frame([0,0,0],0);b[index]^=1;assert.equal(decodeWeight(b),null);});
test('Accept upper limit',()=>assert.deepEqual(decodeWeight(frame([0x4c,0x4b,0x40],0)),{milligrams:5000000,grams:5000}));
test('Reject one milligram above limit',()=>assert.equal(decodeWeight(frame([0x4c,0x4b,0x41],0)),null));
test('Round half gram',()=>assert.equal(decodeWeight(frame([0,1,244],0)).grams,1));
test('Round below half gram',()=>assert.equal(decodeWeight(frame([0,1,243],0)).grams,0));
