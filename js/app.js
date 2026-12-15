// Yönlendirici: adres çubuğundaki #/... kısmına göre sayfayı çizer.
import * as cuzdan from './cuzdan.js';
import * as hesapla from './hesapla.js';
import * as kitaplik from './kitaplik.js';
import * as film from './film.js';
import * as defter from './defter.js';
import * as depo from './depo.js';
import * as sablonEkran from './sablon-ekran.js';
import { ikon } from './ikonlar.js';
import * as yilEkran from './yil-ekran.js';
import { bildir } from './ortak.js';

const sayfa = document.getElementById('sayfa');

const ROTALAR = [
  [/^#\/cuzdan$/, 'cuzdan', () => cuzdan.ana(sayfa)],
  [/^#\/yeni$/, 'cuzdan', () => cuzdan.turSec(sayfa)],
  [/^#\/yeni\/(\w+)$/, 'cuzdan', (t) => cuzdan.form(sayfa, t)],
  [/^#\/duzenle\/(\w+)$/, 'cuzdan', (id) => cuzdan.form(sayfa, null, id)],
  [/^#\/kayit\/(\w+)$/, 'cuzdan', (id) => cuzdan.detay(sayfa, id)],
  [/^#\/sablon\/(\w+)\/(\w+)$/, 'cuzdan', (ad, id) => sablonEkran.goster(sayfa, ad, id)],
  [/^#\/hesapla$/, 'hesapla', () => hesapla.liste(sayfa)],
  [/^#\/hesapla\/(\w+)$/, 'hesapla', (a) => hesapla.arac(sayfa, a)],
  [/^#\/kitaplik$/, 'kitaplik', () => kitaplik.ana(sayfa)],
  [/^#\/kitap-yeni$/, 'kitaplik', () => kitaplik.form(sayfa)],
  [/^#\/kitap-duzenle\/(\w+)$/, 'kitaplik', (id) => kitaplik.form(sayfa, id)],
  [/^#\/kitap\/(\w+)$/, 'kitaplik', (id) => kitaplik.detay(sayfa, id)],
  [/^#\/filmler$/, 'kitaplik', () => film.ana(sayfa)],
  [/^#\/filmler\/(film|dizi)$/, 'kitaplik', (t) => film.ana(sayfa, t)],
  [/^#\/film-yeni$/, 'kitaplik', () => film.form(sayfa)],
  [/^#\/film-duzenle\/(\w+)$/, 'kitaplik', (id) => film.form(sayfa, id)],
  [/^#\/film-ozet\/(\d{4})$/, 'kitaplik', (y) => film.ozet(sayfa, y)],
  [/^#\/film\/(\w+)$/, 'kitaplik', (id) => film.detay(sayfa, id)],
  [/^#\/yil\/(\d{4})$/, 'kitaplik', (y) => yilEkran.hikaye(sayfa, y)],
  [/^#\/ara$/, '', () => yilEkran.arama(sayfa)],
  [/^#\/defter$/, 'defter', () => defter.ana(sayfa)],
  [/^#\/defter\/(\w+)$/, 'defter', (t) => defter.ana(sayfa, t)],
  [/^#\/yazi-yeni$/, 'defter', () => defter.duzenle(sayfa)],
  [/^#\/yazi\/(\w+)$/, 'defter', (id) => defter.duzenle(sayfa, id)],
  [/^#\/ayarlar$/, '', () => ayarlar()],
];

function ciz() {
  const h = location.hash || '#/cuzdan';
  for (const [desen, bolum, fn] of ROTALAR) {
    const m = h.match(desen);
    if (m) {
      try { fn(...m.slice(1)); } catch (hata) { console.error(hata); acilamadi(); }
      document.querySelectorAll('.alt-menu a').forEach((a) => a.classList.toggle('aktif', a.dataset.bolum === bolum));
      sayfa.focus({ preventScroll: true });
      window.scrollTo(0, 0);
      return;
    }
  }
  location.hash = '#/cuzdan';
}

// Beklenmeyen bir hata olursa kullanıcı verisine yine ulaşabilsin.
function acilamadi() {
  sayfa.innerHTML = `<h1>Bu ekran açılamadı</h1>
    <div class="kart"><p style="margin-top:0">Kayıtların duruyor. Önce yedeğini indir, sonra sayfayı yenile.</p>
    <div class="dugmeler"><button class="dugme" id="acil-yedek">Yedeği indir</button><button class="dugme ikincil" id="yenile">Yenile</button></div></div>`;
  sayfa.querySelector('#acil-yedek').addEventListener('click', () => depo.yedekIndir().catch(() => bildir('Yedek alınamadı.')));
  sayfa.querySelector('#yenile').addEventListener('click', () => location.reload());
}

function ayarlar() {
  const v = depo.oku();
  sayfa.innerHTML = `
    <a class="geri" href="#/cuzdan">‹ Cüzdan</a>
    <h1>Ayarlar ve yedek</h1>
    <div class="kart">
      <h2>${ikon('kilit')} Verilerin nerede?</h2>
      <p>Her şey yalnız bu telefonun tarayıcısında saklanır. Sunucumuz, hesabın, reklamımız yok. Tarayıcı verisini silersen kayıtlar da silinir; ara sıra yedek al. Yedek dosyası fotoğraflarını da içerir; güvendiğin bir yerde sakla.</p>
      <p class="kucuk soluk">${v.kayitlar.length} kayıt · ${v.kitaplar.length} kitap · ${v.filmler.length} dizi/film · ${v.yazilar.length} yazı</p>
      <div class="dugmeler">
        <button class="dugme" id="yedek-al">Yedeği indir</button>
        <label class="dugme ikincil" style="margin:0">Yedekten yükle<input type="file" accept="application/json" id="yedek-yukle" hidden></label>
      </div>
    </div>
    <div class="kart">
      <h2>${ikon('telefon')} Telefona uygulama gibi ekle</h2>
      <p class="kucuk"><strong>iPhone:</strong> Safari'de paylaş düğmesi → "Ana Ekrana Ekle".<br>
      <strong>Android:</strong> Chrome menüsü (⋮) → "Ana ekrana ekle" / "Uygulamayı yükle".</p>
      <p class="kucuk soluk">Ekledikten sonra internet olmadan da açılır.</p>
    </div>
    <div class="kart kucuk">
      <h2>${ikon('bilgi')} Arzuhalci nedir?</h2>
      <p>Arzuhalci, gündelik hayattaki hukuki süreleri kaçırmaman için yapılmış bir araçtır. Hesaplar kanundaki genel kurallara dayanır; kişiye özel hukuki görüş değildir ve avukatın yerini tutmaz.</p>
      <p>Ücretsiz hukuki yardım için bulunduğun ilin barosunun adli yardım bürosuna başvurabilirsin.</p>
    </div>`;
  sayfa.querySelector('#yedek-al').addEventListener('click', () => depo.yedekIndir().catch(() => bildir('Yedek alınamadı.')));
  sayfa.querySelector('#yedek-yukle').addEventListener('change', async (e) => {
    const dosya = e.target.files[0];
    if (!dosya) return;
    if (!confirm('Yedek yüklenirse bu telefondaki mevcut veriler yedektekilerle değiştirilir. Devam edilsin mi?')) return;
    try {
      await depo.yedekYukle(dosya);
      bildir('Yedek yüklendi.');
      ayarlar();
    } catch (err) {
      bildir(err.message || 'Dosya okunamadı.');
    }
  });
}

window.addEventListener('hashchange', ciz);
ciz();

// Çevrimdışı çalışma (yalnız https veya localhost'ta)
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
