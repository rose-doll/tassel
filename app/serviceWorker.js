const VERSION = '0406157f8146';
const CACHE = `tassel-app-${VERSION}`;
const LETTERS = 'tassel-letters';
const FILE_LIST = './offline-files.json';

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const list = await fetch(FILE_LIST, { cache: 'reload' });
    const files = await list.clone().json();
    const kept = await caches.open(CACHE);
    await kept.addAll(files.map(({ file, integrity }) => new Request(file, { cache: 'reload', integrity })));
    await kept.put(FILE_LIST, list);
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

async function putBack(kept, pathname, answer) {
  const list = await kept.match(FILE_LIST);
  const lost = list && (await list.json()).find(({ file }) => new URL(file, self.registration.scope).pathname === pathname);
  if (!lost) return;
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await answer.clone().arrayBuffer()));
  if (lost.integrity === `sha256-${btoa(String.fromCharCode(...digest))}`) await kept.put(pathname, answer);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== self.location.origin) return;
  event.respondWith((async () => {
    const files = await caches.open(CACHE);
    const saved = await files.match(pathname);
    if (saved) return saved;
    if (!pathname.includes('/letters/')) {
      const answer = await fetch(request);
      if (answer.status === 200) event.waitUntil(putBack(files, pathname, answer.clone()).catch(() => {}));
      return answer;
    }
    const letters = await caches.open(LETTERS);
    const kept = await letters.match(request);
    if (kept) return kept;
    const fresh = await fetch(request);
    if (fresh.ok) event.waitUntil(letters.put(request, fresh.clone()).catch(() => {}));
    return fresh;
  })());
});
