// Yönlendirici: adres çubuğundaki #/... kısmına göre sayfayı çizer.
import * as cuzdan from './cuzdan.js';
import * as hesapla from './hesapla.js';
import * as alanEkran from './alan-ekran.js';
import * as kitaplik from './kitaplik.js';
import * as film from './film.js';
import * as defter from './defter.js';
import * as depo from './depo.js';
import * as sablonEkran from './sablon-ekran.js';
import { ikon } from './ikonlar.js';
import * as yilEkran from './yil-ekran.js';
import { bildir, tarihYaz, bugun, dosyaVer } from './ortak.js';
import { csvMetni, tabloSatirlari } from './csv.js';

const sayfa = document.getElementById('sayfa');

const ROTALAR = [
  [/^#\/cuzdan$/, 'cuzdan', () => cuzdan.ana(sayfa)],
  [/^#\/yeni$/, 'yeni', () => alanEkran.ekle(sayfa)],
  [/^#\/yeni\/(\w+)$/, 'yeni', (t) => cuzdan.form(sayfa, t)],
  [/^#\/duzenle\/(\w+)$/, 'kayitlar', (id) => cuzdan.form(sayfa, null, id)],
  [/^#\/kayit\/(\w+)$/, 'kayitlar', (id) => cuzdan.detay(sayfa, id)],
  [/^#\/sablon\/(\w+)\/(\w+)$/, 'kayitlar', (ad, id) => sablonEkran.goster(sayfa, ad, id)],
  [/^#\/hesapla$/, 'hesapla', () => alanEkran.liste(sayfa)],
  [/^#\/alan\/(\w+)$/, 'hesapla', (a) => alanEkran.alan(sayfa, a)],
  [/^#\/hesapla\/(\w+)$/, 'hesapla', (a) => hesapla.arac(sayfa, a)],
  [/^#\/hesapla\/(\w+)\/(\w+)$/, 'hesapla', (a, id) => hesapla.arac(sayfa, a, id)],
  [/^#\/kayitlar$/, 'kayitlar', () => alanEkran.kayitlar(sayfa)],
  [/^#\/kayitlar\/(\w+)$/, 'kayitlar', (a) => alanEkran.kayitlar(sayfa, a)],
  [/^#\/harcamalar$/, 'kayitlar', () => alanEkran.harcamalar(sayfa)],
  [/^#\/harcamalar\/(\d{4}-\d{2})$/, 'kayitlar', (ay) => alanEkran.harcamalar(sayfa, ay)],
  [/^#\/kitaplik$/, 'kayitlar', () => kitaplik.ana(sayfa)],
  [/^#\/kitap-yeni$/, 'kayitlar', () => kitaplik.form(sayfa)],
  [/^#\/kitap-duzenle\/(\w+)$/, 'kayitlar', (id) => kitaplik.form(sayfa, id)],
  [/^#\/kitap\/(\w+)$/, 'kayitlar', (id) => kitaplik.detay(sayfa, id)],
  [/^#\/filmler$/, 'kayitlar', () => film.ana(sayfa)],
  [/^#\/filmler\/(film|dizi)$/, 'kayitlar', (t) => film.ana(sayfa, t)],
  [/^#\/film-yeni$/, 'kayitlar', () => film.form(sayfa)],
  [/^#\/film-duzenle\/(\w+)$/, 'kayitlar', (id) => film.form(sayfa, id)],
  [/^#\/film-ozet\/(\d{4})$/, 'kayitlar', (y) => film.ozet(sayfa, y)],
  [/^#\/film\/(\w+)$/, 'kayitlar', (id) => film.detay(sayfa, id)],
  [/^#\/yil\/(\d{4})$/, 'kayitlar', (y) => yilEkran.hikaye(sayfa, y)],
  [/^#\/program$/, 'cuzdan', () => alanEkran.program(sayfa)],
  [/^#\/takvim$/, 'cuzdan', () => alanEkran.takvim(sayfa)],
  [/^#\/takvim\/(\d{4}-\d{2})$/, 'cuzdan', (ay) => alanEkran.takvim(sayfa, ay)],
  [/^#\/ara$/, '', () => yilEkran.arama(sayfa)],
  [/^#\/defter$/, 'kayitlar', () => defter.ana(sayfa)],
  [/^#\/defter\/(\w+)$/, 'kayitlar', (t) => defter.ana(sayfa, t)],
  [/^#\/yazi-yeni$/, 'kayitlar', () => defter.duzenle(sayfa)],
  [/^#\/yazi\/(\w+)$/, 'kayitlar', (id) => defter.duzenle(sayfa, id)],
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
  const v = depo.oku(), yedek = depo.yedekNe();
  sayfa.innerHTML = `
    <a class="geri" href="#/cuzdan">‹ Bugün</a>
    <h1>Ayarlar ve yedek</h1>
    <div class="kart">
      <h2>${ikon('kilit')} Verilerin nerede?</h2>
      <p>Her şey yalnız bu telefonun tarayıcısında saklanır. Sunucumuz, hesabın, reklamımız yok. Tarayıcı verisini silersen kayıtlar da silinir; ara sıra yedek al. Yedek dosyası fotoğraflarını da içerir; güvendiğin bir yerde sakla.</p>
      <p class="kucuk soluk">${v.kayitlar.length} kayıt · ${v.kitaplar.length} kitap · ${v.filmler.length} dizi/film · ${v.yazilar.length} yazı<br>${yedek.son ? `Son yedek: ${tarihYaz(yedek.son.slice(0, 10))}${yedek.yeni ? `, sonrasında ${yedek.yeni} yeni kayıt` : ''}` : 'Henüz yedek almadın.'}</p>
      <div class="dugmeler">
        <button class="dugme" id="yedek-al">Yedeği indir</button>
        <label class="dugme ikincil" style="margin:0">Yedekten yükle<input type="file" accept="application/json" id="yedek-yukle" hidden></label>
      </div>
    </div>
    <div class="kart">
      <h2>${ikon('liste')} Tabloya aktar</h2>
      <p class="kucuk">Bütün kayıtların, kitapların, dizilerin ve yazıların Excel'de ya da Google E-Tablolar'da açılan tek dosyada. Fotoğraflar girmez; geri yüklemek için yukarıdaki yedeği kullan.</p>
      <button class="dugme ikincil" id="csv-al">CSV dosyasını indir</button>
    </div>
    <div class="kart">
      <h2>${ikon('telefon')} Telefona uygulama gibi ekle</h2>
      <p class="kucuk"><strong>iPhone:</strong> Safari'de paylaş düğmesi → "Ana Ekrana Ekle".<br>
      <strong>Android:</strong> Chrome menüsü (⋮) → "Ana ekrana ekle" / "Uygulamayı yükle".</p>
      <p class="kucuk soluk">Ekledikten sonra internet olmadan da açılır.</p>
    </div>
    <div class="kart kucuk">
      <h2>${ikon('bilgi')} Arzuhalci nedir?</h2>
      <p>Arzuhalci, gündelik hayatını kaydettiğin, hesaplarını yaptığın ve sürelerini takip ettiğin ücretsiz bir araçtır. Hukuki hesaplar kanundaki genel kurallara dayanır; kişiye özel hukuki görüş değildir ve avukatın yerini tutmaz.</p>
      <p>Ücretsiz hukuki yardım için bulunduğun ilin barosunun adli yardım bürosuna başvurabilirsin.</p>
    </div>`;
  sayfa.querySelector('#yedek-al').addEventListener('click', () => depo.yedekIndir().then(ayarlar).catch(() => bildir('Yedek alınamadı.')));
  sayfa.querySelector('#csv-al').addEventListener('click', () => {
    const blob = new Blob([csvMetni(tabloSatirlari(depo.oku()))], { type: 'text/csv;charset=utf-8' });
    dosyaVer(blob, `arzuhalci-kayitlar-${bugun()}.csv`, 'Arzuhalci kayıtları').catch(() => bildir('Dosya hazırlanamadı.'));
  });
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
