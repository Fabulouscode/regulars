// Network-only: the app always shows live rewards. Handles push notifications from the restaurant.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});

self.addEventListener('push', (e) => {
  const data = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(data.title || 'New reward', {
    body: data.body,
    icon: data.icon,
    badge: data.icon,
    data: { url: data.url || '/' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((wins) => {
    const open = wins.find((w) => w.url.split('?')[0] === url.split('?')[0]);
    return open ? open.focus().then((w) => w.navigate(url)) : self.clients.openWindow(url);
  }));
});
