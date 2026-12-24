// Lets the site install as an app and open offline. Always tries the network first,
// so a new deploy shows up on the next load.
const CACHE = 'calendar-4';
const FILES = ['./', 'index.html', 'style.css?v=4', 'app.js?v=4', 'data.js', 'icons.js', 'firebase-config.js', 'vendor/firebase.js', 'manifest.webmanifest', 'icons/192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('calendar-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async err => (await caches.match(e.request)) || (e.request.mode === 'navigate' && await caches.match('./')) || Promise.reject(err)));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : self.clients.openWindow('./')));
});
