/* Lets the iPhone page open without internet. It stores only the empty app page:
   the vault never passes through here. Newest page first, saved copy if offline. */
const CACHE = 'vault-page-v1';
const PAGE = new URL('./', self.location).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(PAGE, {cache:'reload'}))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('vault-page-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE), saved = await cache.match(PAGE);
    try {
      const fresh = await fetch(PAGE, {cache:'no-cache', signal:AbortSignal.timeout(saved ? 4000 : 30000)});
      if (!fresh.ok) throw Error(fresh.status);
      await cache.put(PAGE, fresh.clone());
      return fresh;
    } catch (err) { if (saved) return saved; throw err; }
  })());
});
