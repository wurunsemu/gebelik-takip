// Gebelik Takip — service worker: uygulamayı çevrimdışı da açar. Ölçüm verisi burada saklanmaz.
var SURUM = 'gebelik-takip-v2';
var KABUK = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png',
  './icons/icon-maskable-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(SURUM).then(function (c) { return c.addAll(KABUK); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (anahtarlar) {
    return Promise.all(anahtarlar.filter(function (k) { return k !== SURUM; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var istek = e.request;
  if (istek.method !== 'GET' || new URL(istek.url).origin !== self.location.origin) return; // Google'a giden kayıtlara dokunma
  if (istek.mode === 'navigate') {
    e.respondWith(fetch(istek).then(function (r) {
      // Yalnızca başarılı yanıtı sakla: 404/500 gibi bir hata sayfası çevrimdışı kopyanın yerine geçmesin.
      if (r && r.ok && r.type === 'basic') {
        var kopya = r.clone();
        e.waitUntil(caches.open(SURUM).then(function (c) { return c.put('./index.html', kopya); }));
        return r;
      }
      return caches.match('./index.html').then(function (eski) { return eski || r; });
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(istek).then(function (r) { return r || fetch(istek); }));
});
