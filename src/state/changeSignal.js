export function createSignal() {
  const listeners = new Set();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    notify(...args) { [...listeners].forEach((listener) => listener(...args)); },
    clear() { listeners.clear(); },
  };
}
