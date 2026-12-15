// Service worker: dosyaları önbelleğe alır, internet yokken de açılır.
// Dosya eklediğinde/değiştirdiğinde SURUM'u artır.
const SURUM = 'arzuhalci-v9';
const DOSYALAR = [
  './', 'index.html', 'manifest.webmanifest', 'css/stil.css', 'img/ikon.svg', 'img/ikon-192.png', 'img/ikon-512.png',
  'js/app.js', 'js/cuzdan.js', 'js/hesapla.js', 'js/gundelik.js', 'js/hazir-metin.js', 'js/gorsel3d.js', 'js/ikonlar.js', 'js/yil.js', 'js/yil-ekran.js', 'js/kitaplik.js', 'js/kitap3d.js', 'js/film.js', 'js/film-kurallar.js', 'js/afis.js', 'js/defter.js', 'js/depo.js',
  'js/kurallar.js', 'js/sabitler.js', 'js/turler.js', 'js/ortak.js', 'js/takvim.js', 'js/paylas.js', 'js/sablonlar.js', 'js/sablon-ekran.js', 'js/foto.js', 'js/kart.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== SURUM).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Önce ağ, olmazsa önbellek: güncelleme varsa hemen gelir, internet yoksa yine çalışır.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        const kopya = r.clone();
        caches.open(SURUM).then((c) => c.put(e.request, kopya));
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))),
  );
});
