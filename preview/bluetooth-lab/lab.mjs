import { decodeWeight } from './decoder.mjs';
const connect = document.getElementById('connect');
const disconnect = document.getElementById('disconnect');
const status = document.getElementById('status');
const weight = document.getElementById('weight');
const raw = document.getElementById('raw');
const packet = document.getElementById('packet');
let device, characteristic, timer, generation = 0;
function clearReading() {
  clearTimeout(timer);
  weight.textContent = '—';
  raw.textContent = '';
}
function reset(message) {
  generation++;
  characteristic?.removeEventListener('characteristicvaluechanged', receive);
  characteristic = undefined;
  device?.removeEventListener('gattserverdisconnected', disconnected);
  device = undefined;
  clearReading();
  packet.textContent = '';
  status.textContent = message;
  connect.disabled = false;
  disconnect.disabled = true;
}
function disconnected() { reset('Rozłączono — połącz ponownie.'); }
function receive(event) {
  if (event.target !== characteristic || !device?.gatt?.connected) return;
  const view = event.target.value;
  const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
  packet.textContent = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join(' ').toUpperCase();
  clearReading();
  const reading = decodeWeight(bytes);
  if (!reading) { status.textContent = 'Nieznany lub nieprawidłowy pakiet'; return; }
  status.textContent = 'Odczyt eksperymentalny — porównaj z wyświetlaczem wagi';
  weight.textContent = reading.grams + ' g';
  raw.textContent = (reading.milligrams / 1000).toFixed(3) + ' g';
  timer = setTimeout(() => { clearReading(); status.textContent = 'Brak świeżego odczytu'; }, 10000);
}
connect.addEventListener('click', async () => {
  if (connect.disabled) return;
  connect.disabled = true;
  const attempt = ++generation;
  const current = () => attempt === generation;
  let selected;
  try {
    if (!navigator.bluetooth) throw new Error('Web Bluetooth niedostępny');
    status.textContent = 'Wybierz wagę';
    selected = await navigator.bluetooth.requestDevice({filters:[{name:'MY_SCALE'}],optionalServices:[0xffb0]});
    if (!current()) return;
    device = selected;
    device.addEventListener('gattserverdisconnected', disconnected);
    const server = await device.gatt.connect();
    if (!current()) { if (device !== selected) selected.gatt.disconnect(); return; }
    const service = await server.getPrimaryService(0xffb0);
    if (!current()) return;
    const next = await service.getCharacteristic(0xffb2);
    if (!current()) return;
    characteristic = next;
    characteristic.addEventListener('characteristicvaluechanged', receive);
    await characteristic.startNotifications();
    if (!current()) return;
    disconnect.disabled = false;
    if (weight.textContent === '—') status.textContent = 'Połączono — oczekiwanie na pomiar';
  } catch (error) {
    if (!current()) return;
    device?.gatt?.disconnect();
    reset('Nie udało się połączyć: ' + error.message);
  }
});
disconnect.addEventListener('click', () => { device?.gatt?.disconnect(); reset('Rozłączono'); });
window.addEventListener('pagehide', () => { const previous = device; reset('Rozłączono'); previous?.gatt?.disconnect(); });
