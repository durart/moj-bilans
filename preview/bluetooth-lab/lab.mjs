import { decodeWeight } from './decoder.mjs';
const connect = document.getElementById('connect');
const disconnect = document.getElementById('disconnect');
const status = document.getElementById('status');
const weight = document.getElementById('weight');
const raw = document.getElementById('raw');
const packet = document.getElementById('packet');
let device, characteristic, timer;
function clearReading() {
  clearTimeout(timer);
  weight.textContent = '—';
  raw.textContent = '';
}
function reset(message) {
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
  connect.disabled = true;
  try {
    if (!navigator.bluetooth) throw new Error('Web Bluetooth niedostępny');
    status.textContent = 'Wybierz wagę';
    device = await navigator.bluetooth.requestDevice({filters:[{name:'MY_SCALE'}],optionalServices:[0xffb0]});
    device.addEventListener('gattserverdisconnected', disconnected);
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(0xffb0);
    characteristic = await service.getCharacteristic(0xffb2);
    characteristic.addEventListener('characteristicvaluechanged', receive);
    await characteristic.startNotifications();
    disconnect.disabled = false;
    status.textContent = 'Połączono — oczekiwanie na pomiar';
  } catch (error) {
    device?.gatt?.disconnect();
    reset('Nie udało się połączyć: ' + error.message);
  }
});
disconnect.addEventListener('click', () => { device?.gatt?.disconnect(); reset('Rozłączono'); });
window.addEventListener('pagehide', () => device?.gatt?.disconnect());
