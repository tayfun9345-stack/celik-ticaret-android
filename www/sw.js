const CACHE_NAME = 'celik-ticaret-v187';
const APP_SHELL = ['/', '/index.html', '/manifest.webmanifest', '/update-config.json', '/icons/icon-192.png', '/icons/icon-512.png', '/vendor/gsap.min.js'];
const OPTIONAL_ASSETS = ['/vendor/supabase-client.js','/vendor/html2pdf.bundle.min.js', '/vendor/native-pdf-bridge.js', '/vendor/native-backup-bridge.js', '/vendor/native-update-bridge.js', '/vendor/xlsx.full.min.js', '/vendor/jspdf.umd.min.js'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(APP_SHELL);
    await Promise.all(OPTIONAL_ASSETS.map(asset => cache.add(asset).catch(() => null)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('celik-ticaret-v') && key !== CACHE_NAME).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  // Supabase/auth/realtime and all cross-origin requests always go to the network; never cache private data.
  if (url.origin !== self.location.origin || request.method !== 'GET') return;
  if (url.pathname === '/update-config.json') {
    event.respondWith(fetch(request, { cache: 'no-store' }).then(response => {
      if (response && response.ok) caches.open(CACHE_NAME).then(cache => cache.put('/update-config.json', response.clone()));
      return response;
    }).catch(() => caches.match('/update-config.json')));
    return;
  }
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put('/index.html', copy));
      }
      return response;
    }).catch(() => caches.match('/index.html')));
    return;
  }
  if (APP_SHELL.includes(url.pathname) || OPTIONAL_ASSETS.includes(url.pathname)) {
    event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(response => {
      if (response && response.ok) caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
      return response;
    })));
  }
});
