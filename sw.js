// Lets the site install as an app and open offline. Always tries the network first,
// so a new deploy shows up on the next load.
const CACHE = 'calendar-1';
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'data.js', 'firebase-config.js', 'vendor/firebase.js', 'manifest.webmanifest', 'icons/192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async err => (await caches.match(e.request)) || (e.request.mode === 'navigate' && await caches.match('./')) || Promise.reject(err)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./')));
});
