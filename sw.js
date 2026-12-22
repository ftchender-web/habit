const CACHE_NAME = 'space-cache-v26';

// Fichye lokal yo: DWE antre nan cache la (si youn manke, SW pa enstale).
const LOCAL_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './i18n.js?v=26',
  './app.js?v=25',
  './report.js?v=25',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];

// Resous ekstèn yo: nou eseye kache yo, men si youn echwe, enstalasyon an pa bloke.
const CDN_ASSETS = [
  'https://unpkg.com/lucide@0.468.0/dist/umd/lucide.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js',
  'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Montserrat:wght@700;800&display=swap'
];

async function cacheCdn(cache, url) {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (res && res.ok) return cache.put(url, res);
  } catch (e) { /* eseye ankò an no-cors */ }
  try {
    const res = await fetch(url, { mode: 'no-cors' });
    if (res) return cache.put(url, res);
  } catch (e) { /* offline pandan enstalasyon: l ap kache pita nan fetch */ }
}

// Yon repons ki "redirected" pa ka sèvi pou yon navigasyon -> nou refè l.
async function cleanResponse(res) {
  if (!res || !res.redirected) return res;
  const body = await res.clone().blob();
  return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(LOCAL_ASSETS);
    await Promise.all(CDN_ASSETS.map((u) => cacheCdn(cache, u)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Les rappels programmés arrivent même quand l'application est fermée.
self.addEventListener('push', (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : '' };
  }
  const url = new URL(payload.url || '/', self.location.origin);
  const target = url.origin === self.location.origin ? url.href : self.location.origin;
  event.waitUntil(self.registration.showNotification(payload.title || 'Space', {
    body: payload.body || '',
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: payload.tag || 'space-reminder',
    data: { url: target }
  }));
});

// Un clic sur une notification de rappel ramène l'utilisateur dans l'application.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) { if ('focus' in c) return c.focus(); }
    return self.clients.openWindow(event.notification.data?.url || './index.html');
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith('http')) return;
  if (new URL(req.url).pathname.startsWith('/api/')) return;

  const isNav = req.mode === 'navigate';

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = isNav
      ? (await cache.match('./index.html')) || (await cache.match(req, { ignoreSearch: true }))
      : await cache.match(req, { ignoreSearch: false });

    // Stale-while-revalidate: reponn touswit ak cache la, mete l ajou an background.
    const network = fetch(req).then(async (res) => {
      if (res && (res.status === 200 || res.type === 'opaque')) {
        const copy = await cleanResponse(res.clone());
        await cache.put(isNav ? './index.html' : req, copy).catch(() => {});
      }
      return res;
    }).catch(() => null);

    if (cached) {
      event.waitUntil(network);
      return cleanResponse(cached);
    }

    const res = await network;
    if (res) return cleanResponse(res);
    if (isNav) return (await cache.match('./index.html')) || Response.error();
    return Response.error();
  })());
});
