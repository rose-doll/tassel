const DROPPED = new Set(['InvalidStateError', 'UnknownError']);

const settle = (request) => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

function writeThrough(database, names, run, more) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(names, 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Could not save'));
    run(...names.map((name) => transaction.objectStore(name)));
    if (!more) transaction.commit?.();
  });
}

export function createDatabaseConnection({ name: databaseName, version, stores }) {
  let opening = null;
  let connection = null;

  function forgetConnection() {
    opening = null;
    connection = null;
  }

  async function sturdily(task) {
    try {
      return await task();
    } catch (error) {
      if (!DROPPED.has(error?.name)) throw error;
      forgetConnection();
      return task();
    }
  }

  function open() {
    opening ??= new Promise((resolve, reject) => {
      const request = indexedDB.open(databaseName, version);
      request.onupgradeneeded = () => stores.forEach((store) => request.result.createObjectStore(store, { keyPath: 'id' }));
      request.onsuccess = () => {
        const database = request.result;
        connection = database;
        database.onclose = forgetConnection;
        database.onversionchange = () => { database.close(); forgetConnection(); };
        resolve(database);
      };
      request.onerror = () => { opening = null; reject(request.error); };
    });
    return opening;
  }

  return {
    read: (name, ask) => sturdily(async () => settle(ask((await open()).transaction(name, 'readonly').objectStore(name)))),
    write: (names, run, more = false) => sturdily(() => (connection ? writeThrough(connection, names, run, more)
      : open().then((database) => writeThrough(database, names, run, more)))),
  };
}
