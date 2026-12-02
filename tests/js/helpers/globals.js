/**
 * Helper stub untuk global browser APIs (localStorage, navigator.onLine, fetch) di Node.js.
 */

export function installBrowserStubs({ online = true } = {}) {
  const store = new Map();

  const localStorageStub = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      store.set(String(key), String(value));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
    key(index) {
      return Array.from(store.keys())[index] ?? null;
    },
    get length() {
      return store.size;
    },
  };

  Object.defineProperty(globalThis, 'localStorage', {
    value: localStorageStub,
    configurable: true,
    writable: true,
  });

  // Override Object.keys(localStorage) compatibility in offlineStore.clearUserCache
  // by proxying ownKeys on localStorageStub
  const proxiedLocalStorage = new Proxy(localStorageStub, {
    ownKeys() {
      return Array.from(store.keys());
    },
    getOwnPropertyDescriptor(target, prop) {
      if (store.has(prop)) {
        return { enumerable: true, configurable: true, value: store.get(prop) };
      }
      return Object.getOwnPropertyDescriptor(target, prop);
    },
  });

  Object.defineProperty(globalThis, 'localStorage', {
    value: proxiedLocalStorage,
    configurable: true,
    writable: true,
  });

  setOnlineStatus(online);

  return { store, localStorage: proxiedLocalStorage };
}

export function setOnlineStatus(online) {
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: online },
    configurable: true,
    writable: true,
  });
}

export function mockFetch(handler) {
  const calls = [];
  globalThis.fetch = async (url, options = {}) => {
    calls.push({ url, options });
    return handler(url, options, calls);
  };
  return calls;
}

export function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status,
    async json() {
      return body;
    },
  };
}
