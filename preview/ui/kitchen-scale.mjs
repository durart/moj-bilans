import { createScaleSession } from '../domain/kitchen-scale-session.mjs';
const panel = document.getElementById('kitchenScale');
const modal = document.getElementById('modalBackdrop');
const form = document.getElementById('productForm');
const grams = document.getElementById('productGrams');
const connect = document.getElementById('scaleConnect');
const disconnect = document.getElementById('scaleDisconnect');
const apply = document.getElementById('scaleApply');
const status = document.getElementById('scaleStatus');
const messages = { idle:'', connecting:'Wybierz wagę', connected:'Połączono — oczekiwanie na pomiar', reading:'Odczyt eksperymentalny — sprawdź wagę', stale:'Pomiar nieaktualny', invalid:'Nieprawidłowy pakiet', error:'Nie udało się połączyć', disconnected:'Rozłączono', unsupported:'Bluetooth niedostępny' };
const visible = () => !form.classList.contains('hidden') && !modal.classList.contains('hidden') && modal.getAttribute('aria-hidden') !== 'true';
const session = createScaleSession({ bluetooth: navigator.bluetooth, onChange(state) {
  connect.disabled = state.busy || state.connected;
  disconnect.disabled = !state.busy && !state.connected;
  apply.disabled = !state.connected || !state.fresh || !(state.reading?.grams > 0);
  status.textContent = (messages[state.status] || '') + (state.reading ? ' · ' + state.reading.grams + ' g' : '');
}});
if (navigator.bluetooth && window.isSecureContext) {
  panel.hidden = false;
  connect.addEventListener('click', () => { if (visible()) void session.connect(); });
  disconnect.addEventListener('click', () => session.close());
  apply.addEventListener('click', () => {
    const value = session.getGrams();
    if (!visible() || value === null) return;
    grams.value = String(value);
    grams.dispatchEvent(new Event('input', { bubbles: true }));
  });
  const observer = new MutationObserver(() => { if (!visible()) session.close(); });
  observer.observe(modal, { attributes:true, attributeFilter:['class','aria-hidden'] });
  observer.observe(form, { attributes:true, attributeFilter:['class'] });
  window.addEventListener('pagehide', () => session.close());
}
