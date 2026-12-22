const VERSION = '62ca2cbcd4a3';
const CACHE = `tassel-app-${VERSION}`;
const LETTERS = 'tassel-letters';
const FILE_LIST = './offline-files.json';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const files = await (await fetch(FILE_LIST, { cache: 'reload' })).json();
    await (await caches.open(CACHE)).addAll(files.map(({ file, integrity }) => new Request(file, { cache: 'reload', integrity })));
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((name) => name.startsWith('tassel-') && name !== CACHE && name !== LETTERS);
    await Promise.all(old.map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(request, { ignoreSearch: true });
    if (saved || !new URL(request.url).pathname.includes('/letters/')) return saved ?? fetch(request);
    const letters = await caches.open(LETTERS);
    const kept = await letters.match(request);
    if (kept) return kept;
    const fresh = await fetch(request);
    if (fresh.ok) event.waitUntil(letters.put(request, fresh.clone()).catch(() => {}));
    return fresh;
  })());
});
