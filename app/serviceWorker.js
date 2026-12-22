const VERSION = '4ef4521b32cc';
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

async function switchAnswer(asker, { mayAct, until }) {
  const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  if (windows.some(({ id, url }) => id !== asker?.id && url.startsWith(self.registration.scope))) return 'others';
  if (!mayAct) return 'busy';
  return Date.now() < until ? 'switching' : 'late';
}

self.addEventListener('message', (event) => {
  const { data, source, ports: [reply] } = event;
  if (data?.type !== 'switch-version' || !reply) return;
  event.waitUntil((async () => {
    const answer = await switchAnswer(source, data);
    reply.postMessage(answer);
    if (answer === 'switching') await self.skipWaiting();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin) return;
  event.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(pathname);
    if (saved || !pathname.includes('/letters/')) return saved ?? fetch(request);
    const letters = await caches.open(LETTERS);
    const kept = await letters.match(request);
    if (kept) return kept;
    const fresh = await fetch(request);
    if (fresh.ok) event.waitUntil(letters.put(request, fresh.clone()).catch(() => {}));
    return fresh;
  })());
});
