import { createScaleSession } from '../domain/kitchen-scale-session.mjs';

const settings = document.getElementById('scaleSettings');
const form = document.getElementById('productForm');
const modal = document.getElementById('modalBackdrop');
const grams = document.getElementById('productGrams');
const connectButton = document.getElementById('scaleConnect');
const disconnectButton = document.getElementById('scaleDisconnect');
const forgetButton = document.getElementById('scaleForget');
const status = document.getElementById('scaleStatus');
const liveStatus = document.getElementById('scaleLiveStatus');
const diagnosticsOutput = document.getElementById('scaleDiagnosticsOutput');
const supported = !!navigator.bluetooth && window.isSecureContext;
const enabledKey = 'moj-bilans-preview-scale-enabled-v1';
const visible = () => !form.classList.contains('hidden') && !modal.classList.contains('hidden') && modal.getAttribute('aria-hidden') !== 'true';
let enabled = localStorage.getItem(enabledKey) !== 'false';
let connecting = false;
let connected = false;
let manualOverride = false;
let lastGrams = null;
let settleTimer = null;
let retryTimer = null;
let currentDevice = null;
let lastAttempt = 0;
const messages = {
  idle: 'Nie skonfigurowano', connecting: 'Łączenie z wagą…',
  connected: 'Połączono — oczekiwanie na pomiar',
  reading: 'Odczyt wagi', stale: 'Odczyt nieaktualny',
  invalid: 'Nieprawidłowy pakiet', error: 'Nie udało się połączyć',
  disconnected: 'Waga rozłączona', unsupported: 'Bluetooth niedostępny'
};

function clearPending() {
  clearTimeout(settleTimer);
  settleTimer = null;
  lastGrams = null;
}
function applyReading(value) {
  if (!visible() || manualOverride || !connected || !enabled || value <= 0) return;
  if (session.getGrams() !== value) return;
  grams.value = String(value);
  grams.dispatchEvent(new Event('input', { bubbles: true }));
  liveStatus.textContent = 'Z wagi: ' + value + ' g. Możesz poprawić ręcznie.';
}
function receiveReading(state) {
  if (!visible() || manualOverride || !state.fresh || !state.reading || state.reading.grams <= 0) {
    clearPending();
    return;
  }
  if (lastGrams === state.reading.grams && settleTimer !== null) return;
  clearPending();
  lastGrams = state.reading.grams;
  const candidate = lastGrams;
  // No stability bit is known: use a short quiet window, not a fabricated stable flag.
  settleTimer = setTimeout(() => { if (lastGrams === candidate) applyReading(candidate); }, 800);
}
const session = createScaleSession({
  bluetooth: navigator.bluetooth,
  onChange(state) {
    connecting = state.busy;
    connected = state.connected;
    connectButton.disabled = state.busy || state.connected;
    disconnectButton.disabled = !state.busy && !state.connected;
    status.textContent = messages[state.status] || '';
    if (diagnosticsOutput) {
      const details = state.diagnostics;
      diagnosticsOutput.textContent = [
        'Status: ' + state.status,
        'Połączono: ' + (state.connected ? 'tak' : 'nie'),
        'Pakiety BLE: ' + details.packets,
        'Odrzucone: ' + details.rejected,
        'Ostatni HEX: ' + (details.lastHex || 'brak'),
        'Odczyt: ' + (state.reading?.grams ?? 'brak') + (state.reading ? ' g' : ''),
        'Błąd: ' + (details.lastError || 'brak')
      ].join('\n');
    }
    if (state.status === 'reading') receiveReading(state);
    else if (state.status === 'invalid' || state.status === 'stale' || state.status === 'disconnected' || state.status === 'error') clearPending();
  }
});
async function permittedDevice() {
  if (!navigator.bluetooth?.getDevices) return null;
  const devices = await navigator.bluetooth.getDevices();
  return devices.find(device => device.name === 'MY_SCALE') || null;
}
async function reconnect() {
  if (!enabled || connecting || connected || document.hidden || !supported) return;
  if (Date.now() - lastAttempt < 15000) return;
  lastAttempt = Date.now();
  try {
    const device = await permittedDevice();
    if (!device || !enabled || document.hidden) return;
    currentDevice = device;
    await session.connect(device);
  } catch {
    status.textContent = 'Automatyczne łączenie niedostępne — wybierz wagę w Ustawieniach.';
  }
}
async function configure() {
  if (!supported) return;
  enabled = true;
  localStorage.setItem(enabledKey, 'true');
  try {
    session.close();
    currentDevice = null;
    // The chooser must be called directly from the user click.
    await session.connect();
  } finally {
    lastAttempt = Date.now();
  }
}
async function forget() {
  enabled = false;
  localStorage.setItem(enabledKey, 'false');
  clearPending();
  session.close();
  try {
    const device = currentDevice || await permittedDevice();
    if (device?.forget) await device.forget();
  } catch { /* Local disable still prevents automatic reconnect. */ }
  currentDevice = null;
  status.textContent = 'Waga wyłączona. Aby ponownie połączyć, wybierz ją w Ustawieniach.';
}
if (supported) {
  settings.hidden = false;
  connectButton.addEventListener('click', () => { void configure(); });
  disconnectButton.addEventListener('click', () => { session.close(); clearPending(); });
  forgetButton.addEventListener('click', () => { void forget(); });
  grams.addEventListener('input', event => { if (event.isTrusted && visible()) manualOverride = true; });
  document.querySelectorAll('[data-np-grams]').forEach(button => {
    button.addEventListener('click', () => { if (visible()) manualOverride = true; });
  });
  const observer = new MutationObserver(() => {
    if (!visible()) { clearPending(); manualOverride = false; liveStatus.textContent = ''; }
    else { manualOverride = false; clearPending(); liveStatus.textContent = 'Oczekiwanie na nowy pomiar wagi'; }
  });
  observer.observe(form, { attributes: true, attributeFilter: ['class'] });
  observer.observe(modal, { attributes: true, attributeFilter: ['class', 'aria-hidden'] });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) void reconnect(); });
  retryTimer = setInterval(() => { void reconnect(); }, 20000);
  window.addEventListener('pagehide', () => { clearInterval(retryTimer); clearPending(); session.close(); });
  void reconnect();
} else {
  liveStatus.textContent = 'Wpisz gramaturę ręcznie.';
}
