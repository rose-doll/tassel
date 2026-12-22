export function createSignal() {
  const listeners = new Set();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    notify(...args) {
      for (const listener of [...listeners]) {
        try { listener(...args); } catch (error) { console.error('A change was not handled everywhere', error); }
      }
    },
    clear() { listeners.clear(); },
  };
}
