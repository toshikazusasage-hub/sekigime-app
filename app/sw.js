/* オフライン用 Service Worker。ファイルを変えたら VERSION を上げる */
var PREFIX = 'sekigime-';
var VERSION = PREFIX + 'v6-20261223';
var FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/logic.js', 'js/store.js', 'js/app.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});

// 同じドメインに置いた別アプリのキャッシュは消さない（PREFIX が付いたものだけ整理する）
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf(PREFIX) === 0 && k !== VERSION; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// キャッシュ優先。キャッシュが消されていたら取り直して入れる
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(VERSION).then(function (c) {
    return c.match(e.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        if (res.ok) c.put(e.request, res.clone());
        return res;
      });
    });
  }));
});
