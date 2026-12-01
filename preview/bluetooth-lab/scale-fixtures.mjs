export const capturedFrames = [
  [0,0,0,0xa7,0], [1,0xb0,0x80,0xd8,111], [6,0xa1,0xd0,0x1e,435],
  [0,0xb6,0x9e,0xfb,47], [4,0xf1,0x5a,0xf6,324], [5,0x41,0xa0,0x8d,344]
].map(([a,b,c,checksum,grams]) => ({
  grams, bytes: Uint8Array.from([0xac,0x41,1,0,a,b,c,...Array(11).fill(0),0xa6,checksum])
}));
export function createSimulatedScale() {
  const characteristic = new EventTarget();
  characteristic.startNotifications = async () => characteristic;
  const device = new EventTarget();
  device.gatt = {
    connected: false,
    async connect() { this.connected = true; return this; },
    disconnect() { this.connected = false; },
    async getPrimaryService() { return { getCharacteristic: async () => characteristic }; }
  };
  return {
    bluetooth: { requestDevice: async () => device },
    send(bytes) { characteristic.value = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); characteristic.dispatchEvent(new Event('characteristicvaluechanged')); },
    drop() { device.gatt.connected = false; device.dispatchEvent(new Event('gattserverdisconnected')); }
  };
}
