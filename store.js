// Tiny external store persisted to localStorage (shared across components via
// useSyncExternalStore). All storage access is guarded: it can be unavailable.
const PREFIX = 'fresnel-beacon:';
const clone = (v) => JSON.parse(JSON.stringify(v));

export function createStore(key, defaults) {
  const listeners = new Set();
  let state = read();

  function read() {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      if (raw) return { ...clone(defaults), ...JSON.parse(raw) };
    } catch { /* storage unavailable or corrupt */ }
    return clone(defaults);
  }

  function write() {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(state)); } catch { /* ignore */ }
  }

  return {
    get: () => state,
    set(updater) {
      state = typeof updater === 'function' ? updater(state) : { ...state, ...updater };
      write();
      listeners.forEach((l) => l());
    },
    reset() {
      state = clone(defaults);
      write();
      listeners.forEach((l) => l());
    },
    subscribe(l) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}
