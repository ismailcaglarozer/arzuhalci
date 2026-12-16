// Service worker: dosyaları önbelleğe alır, internet yokken de açılır.
// Dosya eklediğinde/değiştirdiğinde SURUM'u artır.
const SURUM = 'arzuhalci-v24';
const DOSYALAR = [
  './', 'index.html', 'manifest.webmanifest', 'css/stil.css', 'img/ikon.svg', 'img/ikon-192.png', 'img/ikon-512.png',
  'js/app.js', 'js/cuzdan.js', 'js/hesapla.js', 'js/alanlar.js', 'js/alan-ekran.js', 'js/araclar-okul.js', 'js/araclar-para.js', 'js/araclar-hukuk.js', 'js/araclar-gunluk.js', 'js/sonuc.js', 'js/para.js', 'js/egitim.js', 'js/ceza-kurallar.js', 'js/turler-gunluk.js', 'js/gundelik.js', 'js/hazir-metin.js', 'js/gorsel3d.js', 'js/ikonlar.js', 'js/yil.js', 'js/yil-ekran.js', 'js/kitaplik.js', 'js/kitap3d.js', 'js/yazihane.js', 'js/salon.js', 'js/vendor/three.min.js', 'js/film.js', 'js/film-kurallar.js', 'js/afis.js', 'js/defter.js', 'js/depo.js', 'js/temizle.js', 'js/hizli.js', 'js/odeme.js', 'js/csv.js',
  'js/kurallar.js', 'js/sabitler.js', 'js/turler.js', 'js/ortak.js', 'js/takvim.js', 'js/paylas.js', 'js/sablonlar.js', 'js/sablon-ekran.js', 'js/foto.js', 'js/kart.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(SURUM).then((c) => c.addAll(DOSYALAR.map((d) => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k !== SURUM).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Önce ağ, olmazsa önbellek: güncelleme varsa hemen gelir, internet yoksa yine çalışır.
// no-cache: sunucu dosyaları 10 dakika tarayıcıda tutturuyor; sormadan kullanılırsa eski ve yeni dosya karışır.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then((r) => {
        const kopya = r.clone();
        caches.open(SURUM).then((c) => c.put(e.request, kopya));
        return r;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html'))),
  );
});
