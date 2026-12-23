/* Budget+ · service worker
   Ambil dari jaringan lebih dulu supaya versi terbaru selalu dipakai, lalu simpan salinannya.
   cache: 'no-cache' meminta browser memeriksa ulang ke server, jadi aplikasi yang sudah terpasang
   langsung memakai versi terbaru begitu dibuka saat online (tidak perlu pasang ulang).
   Bila sedang luring, pakai salinan terakhir. Data catatan tidak lewat sini: data tetap di localStorage. */
var CACHE = 'budgetplus-v9';
var INTI = [
  './', './index.html', './manifest.webmanifest',
  './css/style.css', './fonts/PlusJakartaSans-latin.woff2',
  './js/parameter.js', './js/hitung.js', './js/ikon.js', './js/academy.js',
  './js/app.js', './js/contoh.js', './js/pemilih.js', './js/halaman-1.js', './js/halaman-2.js', './js/dompet.js', './js/tren.js',
  './ikon/hilal.svg', './ikon/hilal-192.png', './ikon/hilal-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(INTI); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nama) {
    return Promise.all(nama.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(function (res) {
    if (res && res.ok) {
      var salinan = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, salinan); });
    }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (r) {
      return r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined);
    });
  }));
});
