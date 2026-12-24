// The old app's service worker, retired. Devices that still have it installed get this
// version, which drops the old caches, unregisters itself and reloads open pages so they
// pick up the redirect to /app/ (Pulpit has its own service worker in app/sw.js).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('dashboard-')).map((k) => caches.delete(k)));
    await self.registration.unregister();
    const clients = await self.clients.matchAll({ type: 'window' });
    clients.forEach((c) => c.navigate(c.url));
  })());
});
