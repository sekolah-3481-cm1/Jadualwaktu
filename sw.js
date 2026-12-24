// Rangkaian dahulu; guna salinan simpanan hanya apabila tiada internet.
const CACHE = 'loceng-2';
const FAIL = ['./', 'gaya.css', 'js/aplikasi.js', 'js/logik.js', 'js/stor.js', 'js/contoh.js', 'js/jana.js', 'ikon/ikon.svg', 'ikon/ikon-192.png', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FAIL)).then(() => self.skipWaiting()));
});

// Turut buang simpanan 'vj-' daripada aplikasi terdahulu di alamat yang sama.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(nama => Promise.all(nama.filter(n => /^(loceng|vj)-/.test(n) && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const jawapan = await fetch(e.request.url, { cache: 'no-cache' });
      if (jawapan.ok) await cache.put(e.request.url, jawapan.clone());
      return jawapan;
    } catch (ralat) {
      const salinan = await cache.match(e.request, { ignoreSearch: true });
      if (salinan) return salinan;
      throw ralat;
    }
  })());
});
