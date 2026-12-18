// Service worker de l'Atelier (portée : admin/ seulement, séparé de celui de son site).
// view/<chemin du dépôt> → sert le fichier tel qu'il est sur GitHub (brouillons et file d'attente compris,
// que GitHub Pages ne publie pas), avec le bon type, depuis la même origine : les œuvres s'affichent
// comme sur son site (images, polices, canvas…).
const CACHE = 'atelier-v8';
const SHELL = ['./', 'index.html', 'admin.css', 'app.js', 'theme.js', 'manifest.webmanifest', 'icon.svg', 'sc-idea.png', 'sc-notif.png', 'models/photo.html', 'models/lettre.html', 'models/ciel.html', 'models/compte.html'];
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', txt: 'text/plain', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', mp3: 'audio/mpeg', ogg: 'audio/ogg', mp4: 'video/mp4', webm: 'video/webm' };

self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(f => c.add(f).catch(() => {}))))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n !== CACHE && n !== 'atelier-cfg').map(n => caches.delete(n)))));
  self.clients.claim();
});

// Le jeton : en mémoire, sinon dans le cache 'atelier-cfg', sinon demandé à une fenêtre de l'Atelier ouverte.
let CFG = null;
function askWindows() {
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => new Promise(res => {
    const mine = list.filter(w => w.url.startsWith(self.registration.scope));
    if (!mine.length) return res(null);
    let left = mine.length;
    const t = setTimeout(() => res(null), 3000);
    for (const w of mine) {
      const ch = new MessageChannel();
      ch.port1.onmessage = ev => { if (ev.data?.token) { clearTimeout(t); res(ev.data); } else if (!--left) { clearTimeout(t); res(null); } };
      w.postMessage({ type: 'atelier-cfg?' }, [ch.port2]);
    }
  }));
}
async function getCfg() {
  if (CFG?.token) return CFG;
  try { const r = await (await caches.open('atelier-cfg')).match(new URL('cfg', self.registration.scope)); if (r) CFG = await r.json(); } catch (_) {}
  if (!CFG?.token) CFG = await askWindows();
  return CFG?.token ? CFG : null;
}
self.addEventListener('message', e => { if (e.data?.type === 'atelier-cfg') CFG = e.data.cfg || null; });

async function fromRepo(path) {
  // son site affiché dans l'Atelier : pas de bouton 🔔 ni de service worker à elle
  if (path === 'push.js') return new Response('', { headers: { 'Content-Type': 'text/javascript' } });
  const cfg = await getCfg();
  if (!cfg) return new Response('Pas de jeton : ouvre l\'Atelier et connecte-toi.', { status: 401, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const { owner, repo, branch, token } = cfg;
  const r = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}?ref=${branch}`, {
    cache: 'no-store', headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.raw+json', 'X-GitHub-Api-Version': '2022-11-28' },
  });
  if (r.status === 401) CFG = null;
  if (!r.ok) return new Response(`Introuvable : ${path} (${r.status})`, { status: r.status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const ext = path.split('.').pop().toLowerCase();
  const type = (TYPES[ext] || 'application/octet-stream') + (/^(text|application\/json)/.test(TYPES[ext] || '') ? '; charset=utf-8' : '');
  return new Response(await r.arrayBuffer(), { headers: { 'Content-Type': type, 'Cache-Control': 'no-store' } });
}

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const view = new URL('view/', self.registration.scope);
  if (url.href.startsWith(view.href)) { e.respondWith(fromRepo(decodeURIComponent(url.pathname.slice(view.pathname.length)))); return; }
  if (!url.href.startsWith(self.registration.scope)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});

// ---- Alertes du propriétaire (push/owner.mjs) ----
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Atelier', { body: d.body || '', icon: 'icon.svg', badge: 'icon.svg', tag: 'atelier', data: { url: d.url || self.registration.scope } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list.find(w => w.url.startsWith(self.registration.scope));
    return c ? c.focus() : self.clients.openWindow(e.notification.data?.url || self.registration.scope);
  }));
});
