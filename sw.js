const CACHE_NAME = 'letup-pasar-malam-v1.1.9';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/fonts.css',
  './css/style.css',
  './js/bgfx.js',
  './js/game.js',
  './js/app-bridge.js',
  './assets/home-bg.jpg',
  './assets/fx/fire-dragon.png',
  './assets/chars/char-0.png',
  './assets/chars/char-1.png',
  './assets/chars/char-2.png',
  './assets/chars/char-3.png',
  './assets/chars/char-4.png',
  './assets/chars/char-5.png',
  './assets/chars/char-6.png',
  './assets/chars/char-7.png',
  './assets/chars/char-8.png',
  './assets/chars/char-9.png',
  './assets/chars/char-10.png',
  './assets/chars/char-11.png',
  './assets/chars/char-12.png',
  './assets/chars/char-13.png',
  './assets/chars/char-14.png',
  './assets/chars/char-15.png',
  './fonts/lilita-one-400-latin-ext-1.woff2',
  './fonts/lilita-one-400-latin-2.woff2',
  './fonts/nunito-600-latin-ext-3.woff2',
  './fonts/nunito-600-latin-4.woff2',
  './fonts/nunito-800-latin-ext-5.woff2',
  './fonts/nunito-800-latin-6.woff2',
  './fonts/nunito-900-latin-ext-7.woff2',
  './fonts/nunito-900-latin-8.woff2',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        PRECACHE_ASSETS.map((url) =>
          fetch(new Request(url, { cache: 'reload' }))
            .then((res) => {
              if (!res.ok) throw new Error('Precache failed: ' + url);
              return cache.put(url, res);
            })
        )
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(new Request(req.url, { cache: 'no-cache' }))
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
