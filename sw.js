const CACHE = 'cute-v13';
const FILES = ['./', 'index.html', 'fleurs.html', 'stage.js', 'push.js', 'wallpaper.js', 'archive.js', 'moment.js', 'moment.json', 'app.js', 'manifest.webmanifest', 'icon.svg', 'art/live/index.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});
// Réseau d'abord (pour voir les mises à jour), cache en secours hors-ligne.
// Chaque fichier chargé avec succès est gardé en cache (les œuvres restent visibles sans réseau).
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  // no-cache : on ignore le cache HTTP du navigateur pour toujours voir la dernière version
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// ---- Notifications push ----
self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil(self.registration.showNotification(data.title || 'Pour toi 💌', {
    body: data.body || 'Une petite surprise t\'attend 🌸',
    icon: 'icon.svg',
    badge: 'icon.svg',
    data: { url: data.url || './' },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if (c.url.startsWith(self.registration.scope) && 'focus' in c) return c.focus();
    return clients.openWindow(url);
  }));
});
