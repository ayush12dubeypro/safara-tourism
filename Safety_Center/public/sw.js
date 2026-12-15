const CACHE = 'safara-shell-v2';
const SHELL = ['/', '/index.html', '/manifest.webmanifest', '/icon.svg'];
self.addEventListener('install', (event) => event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL))));
self.addEventListener('activate', (event) => event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((key) => key.startsWith('safara-shell-') && key !== CACHE).map((key) => caches.delete(key))))));
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const pathname = new URL(event.request.url).pathname;
  if (pathname.startsWith('/api/map/tile/')) {
    event.respondWith(
      caches.match(event.request).then((hit) => hit || fetch(event.request).catch(() => Response.error())),
    );
    return;
  }
  if (pathname.startsWith('/api/')) return;
  event.respondWith(fetch(event.request).catch(() => caches.match(event.request).then((hit) => hit || (event.request.mode === 'navigate' ? caches.match('/index.html') : Response.error()))));
});
self.addEventListener('sync', (event) => {
  if (event.tag === 'safara-outbox') self.clients.matchAll().then((clients) => clients.forEach((client) => client.postMessage({ type: 'SYNC_OUTBOX' })));
});
self.addEventListener('push', (event) => {
  let payload = { title: 'SAFARA Safety Center', body: 'You have a safety update.', url: '/' };
  try { if (event.data) payload = { ...payload, ...event.data.json() }; } catch { /* use privacy-safe fallback */ }
  event.waitUntil(self.registration.showNotification(payload.title, { body: payload.body, icon: '/icon.svg', badge: '/icon.svg', tag: 'safara-safety', data: { url: payload.url } }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data?.url || '/'));
});
