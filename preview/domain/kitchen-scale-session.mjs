import { decodeScaleFrame } from './kitchen-scale.mjs';

export function createScaleSession({ bluetooth, onChange = () => {}, now = Date.now, schedule = setTimeout, cancel = clearTimeout }) {
  let active = null, pending = false, timer, reading = null, fresh = false, status = 'idle';
  let packets = 0, rejected = 0, lastHex = '', lastError = '';
  const emit = next => { status = next; onChange({ status, reading, fresh, busy: pending, connected: !!active?.ready,
    diagnostics: { packets, rejected, lastHex, lastError } }); };
  const invalidate = () => { cancel(timer); timer = undefined; fresh = false; };
  function close(status = 'disconnected') {
    const old = active;
    active = null;
    invalidate();
    if (old) {
      old.characteristic?.removeEventListener('characteristicvaluechanged', old.receive);
      old.device?.removeEventListener('gattserverdisconnected', old.disconnect);
      old.device?.gatt?.disconnect();
    }
    emit(status);
  }
  async function connect(rememberedDevice = null) {
    if (pending || active) return;
    if (!bluetooth) { emit('unsupported'); return; }
    pending = true;
    reading = null;
    packets = 0; rejected = 0; lastHex = ''; lastError = '';
    const session = {};
    active = session;
    emit('connecting');
    try {
      const device = rememberedDevice || await bluetooth.requestDevice({ filters: [{ name: 'MY_SCALE' }], optionalServices: [0xffb0] });
      if (active !== session) return;
      session.device = device;
      session.disconnect = () => { if (active === session) close(); };
      device.addEventListener('gattserverdisconnected', session.disconnect);
      const server = await device.gatt.connect();
      if (active !== session) { device.gatt.disconnect(); return; }
      const service = await server.getPrimaryService(0xffb0);
      if (active !== session) return;
      const characteristic = await service.getCharacteristic(0xffb2);
      if (active !== session) return;
      session.characteristic = characteristic;
      session.receive = event => {
        if (active !== session || event.target !== characteristic || !device.gatt.connected) return;
        invalidate();
        const view = characteristic.value;
        const bytes = view && new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
        packets += 1;
        lastHex = bytes ? Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join(' ').toUpperCase() : '';
        const decoded = bytes && decodeScaleFrame(bytes);
        if (!decoded) { rejected += 1; emit('invalid'); return; }
        reading = { ...decoded, timestamp: now() };
        fresh = true;
        const captured = reading;
        timer = schedule(() => { if (active === session && fresh && reading === captured) { fresh = false; emit('stale'); } }, 10000);
        emit('reading');
      };
      characteristic.addEventListener('characteristicvaluechanged', session.receive);
      await characteristic.startNotifications();
      if (active !== session) return;
      session.ready = true;
    } catch (error) {
      lastError = error instanceof Error ? error.name : 'UnknownError';
      if (active === session) close('error');
    }
    finally { pending = false; emit(active === session && session.ready && status === 'connecting' ? 'connected' : status); }
  }
  function getGrams() {
    return active?.ready && active.device.gatt.connected && fresh && reading &&
      now() - reading.timestamp >= 0 && now() - reading.timestamp < 10000 && reading.grams > 0 ? reading.grams : null;
  }
  return { connect, close, getGrams };
}
