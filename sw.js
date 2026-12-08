const CACHE = 'eces-live-20261208-analytics-1';
const SHELL = ["./","app.js?v=20261208-analytics-1","assets/east-central-seal.png","assets/east-central-seal.webp","assets/favicon-48.png","assets/icons/apple-touch-icon.png","assets/icons/icon-192.png","assets/icons/icon-512.png","assets/icons/icon-maskable-512.png","connection.js","design.js","examples.js","fil.js?v=20261208-analytics-1","i18n.js?v=20261207-taglish-2","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","manifest.webmanifest","portal.css","scan.js","store.js?v=20261208-analytics-1","styles.css","workflows.js?v=20261207-5"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('eces-live-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || /\/admin\.(html|js)$/.test(url.pathname)) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: false }).then(r => r || (e.request.mode === 'navigate' ? caches.match('./') : undefined) || Response.error())));
});

