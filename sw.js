// Service worker — Monitor Oro Kalshi 15m
// App shell en caché; las llamadas a la API de Kalshi (vía puentes) siempre van
// a la red, nunca se sirve dato viejo de la API desde caché.
var CACHE = 'oro-kalshi-v4'; // v4: sin filtro de distancia (v3: sonido de señal; v2: bloques :00)
var SHELL = ['index.html', 'manifest.json', 'icon-512.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isApiRequest(url) {
  return url.hostname.indexOf('corsproxy.link') !== -1 ||
    url.hostname.indexOf('allorigins.win') !== -1 ||
    url.hostname.indexOf('codetabs.com') !== -1 ||
    url.hostname.indexOf('kalshi.com') !== -1;
}

self.addEventListener('fetch', function (e) {
  // API y métodos no-GET: siempre a la red, sin caché.
  if (e.request.method !== 'GET' || isApiRequest(new URL(e.request.url))) { return; }
  e.respondWith(
    caches.match(e.request).then(function (cached) {
      if (cached) { return cached; }
      return fetch(e.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        return res;
      });
    })
  );
});
