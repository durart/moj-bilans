// Small persistence boundary. Never overwrite an unreadable diary.
(() => {
  'use strict';

  function read(storage, key) {
    try {
      const raw = storage.getItem(key);
      if (raw === null) return { data: {}, error: null };
      const data = JSON.parse(raw);
      if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.entries)) {
        throw Error('Niepoprawny format dziennika');
      }
      return { data, error: null };
    } catch (error) {
      return { data: {}, error: 'Błąd odczytu: ' + (error?.message || 'pamięć niedostępna') + '. Zapis zablokowano, aby nie nadpisać wcześniejszych danych.' };
    }
  }

  function write(storage, key, json) {
    storage.setItem(key, json);
    if (storage.getItem(key) !== json) {
      throw Error('Odczyt po zapisie nie zgadza się z zapisaną treścią.');
    }
  }

  // An exclusive writer session preserves synchronous mutation callers. Other tabs are read-only.
  function createWriteGuard(storage, key, initialRaw, locks, notify = () => {}) {
    let baseline = initialRaw, held = false, pending = false, release = null, generation = 0;
    function acquire() {
      if (held || pending) return;
      if (!locks?.request) { notify('Brak bezpiecznej blokady zapisu. Użyj aktualnej przeglądarki Chrome.'); return; }
      pending = true;
      const attempt = ++generation;
      Promise.resolve().then(() => locks.request('moj-bilans:writer:' + key, { ifAvailable: true }, lock => {
        if (attempt !== generation) return;
        pending = false;
        if (!lock) { notify('Inne okno edytuje dziennik. Zamknij je i odśwież aplikację.'); return; }
        if (storage.getItem(key) !== baseline) { notify('Dane zmieniono w innym oknie. Odśwież aplikację przed zapisem.'); return; }
        held = true;
        notify('');
        return new Promise(resolve => { release = resolve; });
      })).catch(() => {
        if (attempt === generation) { pending = false; held = false; notify('Nie można uzyskać bezpiecznej blokady zapisu.'); }
      });
    }
    function close() {
      generation++; pending = false; held = false;
      const done = release; release = null; done?.();
    }
    function assertUnchanged() {
      if (storage.getItem(key) !== baseline) throw Error('Dane zmieniono w innym oknie. Odśwież aplikację przed zapisem lub eksportem.');
      return baseline;
    }
    function assertCurrent() {
      if (!held) throw Error('Brak blokady zapisu. Zamknij inne okno i odśwież aplikację.');
      return assertUnchanged();
    }
    function guardedWrite(json) {
      assertCurrent();
      write(storage, key, json);
      baseline = json;
    }
    return Object.freeze({ acquire, close, assertCurrent, assertUnchanged, write: guardedWrite, isWriter: () => held });
  }

  globalThis.MojBilansStorage = Object.freeze({ read, write, createWriteGuard });
})();
