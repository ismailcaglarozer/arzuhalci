// Bugün ekranı, kayıt formu ve kayıt sayfası
import { TURLER, yaklasanlar, kayitSureleri, okunamadi } from './turler.js';
import * as depo from './depo.js';
import { gunEkle } from './kurallar.js';
import { cozumle } from './hizli.js';
import { takvimeEkle } from './takvim.js';
import { turIcinSablonlar } from './sablonlar.js';
import * as foto from './foto.js';
import { ikon } from './ikonlar.js';
import { takvimYapragi } from './gorsel3d.js';
import { gununCumlesi } from './yil.js';
import { bolumIlerlet, sezonYuzde } from './film-kurallar.js';
import { afisSvg } from './afis.js';
import { kucukKitap } from './kitap3d.js';
import { kartPaylas } from './kart.js';
import { maddeleri, dersProgrami, dersDevami, haftaGunu, rutinGunuMu, rutinKez, rutinYapilan, rutinDokun, rutinSerisi, RUTIN_KURALI, duzenliOdemeler } from './turler-gunluk.js';
import { odemeSatirlari, odemeleriKur } from './odeme.js';
import { ARACLAR, alanlariYaz } from './hesapla.js';
import { esc, bugun, tl, tarihYaz, sayacHtml, formVerisi, alanHtml, UYARI_NOTU, bildir } from './ortak.js';

export function sureKarti(s, kayitGoster = true) {
  const tur = TURLER[s.kayit.tur];
  return `<div class="kart">
    <div class="sure">
      ${sayacHtml(s.kalan)}
      <div class="genis" style="flex:1;min-width:0">
        <strong>${esc(s.etiket)}</strong>
        ${kayitGoster ? `<a class="kucuk sure-baglanti" href="#/kayit/${s.kayit.id}">${tur.ikon} ${esc(s.kayit.baslik)}</a>` : ''}
        <div class="kucuk soluk">${tarihYaz(s.tarih)}${s.saat ? `, ${esc(s.saat)}` : ''}</div>
      </div>
    </div>
    ${s.aciklama && !kayitGoster ? `<p class="kucuk" style="margin:.6rem 0 0">${esc(s.aciklama)}</p>` : ''}
    ${s.kalan < 0 ? '' : `<button class="dugme ikincil kucuk-dugme" style="margin-top:.6rem" data-takvim
      data-baslik="${esc(s.etiket + ' — ' + s.kayit.baslik)}" data-tarih="${s.tarih}" data-aciklama="${esc(s.aciklama)}" data-saat="${esc(s.saat)}">${ikon('takvim')} Takvimime ekle</button>`}
  </div>`;
}

// En yakın süre: koparmalı takvimle, bugünden o güne doğru.
const bozukUyari = (r) => `<a class="sonuc uyari kart-baglanti" href="#/duzenle/${r.id}"><strong>${esc(r.baslik || 'Bir kayıt')}: tarihleri okunamadı.</strong>
  <div class="kucuk">Bu kayıttaki süreler hesaplanamıyor. Dokunup tarihleri düzelt.</div></a>`;

let cevrildi = false; // yapraklar oturumda bir kez çevrilir; her dönüşte tekrarı yorar
function enYakin(s, b) {
  const tur = TURLER[s.kayit.tur];
  const ne = s.kalan === 0 ? 'Bugün son gün' : s.kalan === 1 ? 'Yarın' : `${s.kalan} gün kaldı`;
  return `<div class="kart yakin-kart ${s.kalan <= 3 ? 'acil' : ''}"><div class="takvimli-satir">${takvimYapragi(s.tarih, cevrildi ? null : b)}
      <div class="genis"><div class="yakin-kalan">${ne}</div><strong>${esc(s.etiket)}</strong>
        <div class="kucuk soluk">${tarihYaz(s.tarih)}${s.saat ? `, ${esc(s.saat)}` : ''}</div>
        <a class="kucuk" href="#/kayit/${s.kayit.id}">${tur.ikon} ${esc(s.kayit.baslik)}</a></div></div>
    <button class="dugme ikincil kucuk-dugme" style="margin-top:.8rem" data-takvim data-baslik="${esc(s.etiket + ' — ' + s.kayit.baslik)}" data-tarih="${s.tarih}" data-aciklama="${esc(s.aciklama)}" data-saat="${esc(s.saat)}">${ikon('takvim')} Takvimime ekle</button></div>`;
}

// Kullanıcı derdini kanunun diliyle değil kendi cümlesiyle bulsun.
const DERTLER = [
  ['ev', 'Ev sahibi zam istedi', '#/hesapla/kira'],
  ['torba', 'Aldığımı iade edeceğim', '#/yeni/siparis'],
  ['ucak', 'Uçağım gecikti', '#/hesapla/ucus'],
  ['kutu', 'İşten çıkarıldım', '#/yeni/cikarildim'],
  ['isik', 'Trafik cezası geldi', '#/hesapla/ceza'],
  ['saat', 'Mesaim ödenmiyor', '#/hesapla/mesai'],
  ['takvim', 'Mahkeme kararı geldi', '#/hesapla/basvuru'],
  ['hedef', 'Finalden kaç lazım?', '#/hesapla/final'],
];
const dertler = () => `<div class="bolum-baslik"><h2>Ne oldu?</h2></div>
  <div class="dertler">${DERTLER.map(([i, ad, yol]) => `<a href="${yol}">${ikon(i)}<span>${ad}</span></a>`).join('')}</div>`;

// Bir günün dersleri (Bugün ekranı ve ders programı)
export const dersSatirlari = (l) => `<div class="kart dokum dersler">${l.map((x) => {
  const d = dersDevami(x.ders), az = d && d.kalan < Number(x.ders.haftalik);
  return `<a href="#/kayit/${x.ders.id}"><b>${esc(x.saat)}${x.bitis ? `<small>${esc(x.bitis)}</small>` : ''}</b><span>${esc(x.ders.baslik)}<small class="soluk">${[x.yer, x.ders.hoca].filter(Boolean).map(esc).join(' · ')}</small>${az ? `<small class="az-hak">${d.kalan < 0 ? 'Devamsızlık sınırı aşıldı' : `Devamsızlık hakkı: ${d.kalan} saat`}</small>` : ''}</span></a>`;
}).join('')}</div>`;

// Bugünün rutinleri: dokununca bir kez işaretlenir
function rutinleriKur(kutu) {
  const b = bugun(), l = depo.oku().kayitlar.filter((r) => r.tur === 'rutin' && rutinGunuMu(r, b)).sort((x, y) => String(x.saat || '99').localeCompare(String(y.saat || '99')));
  kutu.innerHTML = l.length ? `<div class="bolum-baslik"><h2>Bugün yapacakların</h2></div><div class="kart rutinler">${l.map((r) => {
    const n = rutinYapilan(r, b), kez = rutinKez(r), seri = rutinSerisi(r, b);
    return `<div class="satir"><button type="button" class="rutin-tik" data-rutin="${r.id}" aria-pressed="${n >= kez}" aria-label="${esc(r.baslik)}, ${n} / ${kez}">${n >= kez ? '✓' : kez > 1 ? `${n}/${kez}` : ''}</button>
      <a class="genis" href="#/kayit/${r.id}"><strong>${esc(r.baslik)}</strong><small class="soluk">${[r.saat && esc(r.saat), seri > 1 && `${seri} gündür aksatmadın`].filter(Boolean).join(' · ')}</small></a></div>`;
  }).join('')}</div>` : '';
  kutu.querySelectorAll('[data-rutin]').forEach((d) => d.addEventListener('click', () => {
    depo.kaydet('kayitlar', rutinDokun(depo.bul('kayitlar', d.dataset.rutin), b));
    rutinleriKur(kutu);
    kutu.querySelector(`[data-rutin="${d.dataset.rutin}"]`)?.focus();
  }));
}

// Son dört hafta: unutulan gün sonradan da işaretlenebilir
function rutinGecmisi(kutu, id) {
  const r = depo.bul('kayitlar', id), b = bugun(), bas = gunEkle(b, -haftaGunu(b) - 21), kez = rutinKez(r);
  kutu.innerHTML = `<div class="satir"><strong class="genis">${rutinSerisi(r, b)} gün üst üste</strong><span class="kucuk soluk">Son 4 hafta</span></div>
    <div class="ay-izgara" style="padding:0">${['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((g) => `<span class="ay-gunadi" aria-hidden="true">${g}</span>`).join('')}${Array.from({ length: 28 }, (_, i) => {
      const t = gunEkle(bas, i), n = rutinYapilan(r, t);
      return t > b || !rutinGunuMu(r, t) ? `<span class="ay-gun hafta-sonu">${Number(t.slice(8))}</span>` : `<button type="button" class="ay-gun dolu ${n ? '' : 'bos'} ${t === b ? 'bugun' : ''}" data-tarih="${t}" aria-pressed="${n >= kez}" aria-label="${tarihYaz(t)}, ${n} / ${kez}">${Number(t.slice(8))}${kez > 1 && n ? `<i>${n}</i>` : ''}</button>`;
    }).join('')}</div>
    <button type="button" class="dugme ikincil kucuk-dugme" id="rutin-takvim">${ikon('takvim')} Telefon takvimine ekle</button>`;
  kutu.querySelectorAll('[data-tarih]').forEach((d) => d.addEventListener('click', () => {
    depo.kaydet('kayitlar', rutinDokun(depo.bul('kayitlar', id), d.dataset.tarih));
    rutinGecmisi(kutu, id);
    kutu.querySelector(`[data-tarih="${d.dataset.tarih}"]`)?.focus();
  }));
  kutu.querySelector('#rutin-takvim').addEventListener('click', () => {
    let t = r.bas > b ? r.bas : b;
    while (!rutinGunuMu(r, t)) t = gunEkle(t, 1);
    takvimeEkle({ baslik: r.baslik, tarih: t, aciklama: r.notlar || '', saat: r.saat, kural: RUTIN_KURALI[r.siklik] || RUTIN_KURALI.her });
  });
}

// Tek satırdan kayıt: yazılan çözülür, altında ne anlaşıldığı görünür, form dolu açılır.
let dolu = null; // forma taşınan { tur, alanlar }, bir kez kullanılır
export const hizliSatir = () => `<form class="hizli-satir" id="hizli"><label for="hizli-yazi" class="gizli-metin">Tek satırda kaydet</label>
  <input id="hizli-yazi" type="text" autocomplete="off" enterkeyhint="go" maxlength="300" placeholder="market 250 · yarın 15:00 dişçi"><button class="dugme" type="submit">Ekle</button>
  <p class="kucuk soluk" id="hizli-anlam" role="status"></p></form>`;
const anlam = ({ tur, alanlar: a }) => [TURLER[tur].ad, a.maddeler ? a.maddeler.split('\n').join(', ') : a.baslik, a.tutar !== undefined && a.tutar !== '' && tl(a.tutar), a.tarih && tarihYaz(a.tarih), a.saat].filter(Boolean).join(' · ');
export function hizliKur(el) {
  const f = el.querySelector('#hizli'), g = f.querySelector('input'), p = f.querySelector('p');
  const coz = () => cozumle(g.value, bugun());
  g.addEventListener('input', () => { const c = coz(); p.textContent = c ? anlam(c) : ''; });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const c = coz();
    if (!c) { g.focus(); return; }
    dolu = c;
    location.hash = '#/yeni/' + c.tur;
  });
}

// En sık eklenenler tek dokunuşta
const HIZLI = [['harcama', 'Harcama'], ['siparis', 'Alışveriş'], ['yolculuk', 'Uçuş'], ['sinav', 'Sınav'], ['randevu', 'Randevu'], ['liste', 'Liste']];
const hizliEkle = () => `<div class="bolum-baslik"><h2>Kaydet</h2><a class="kucuk soluk" href="#/yeni">Hepsi</a></div>
  ${hizliSatir()}
  <div class="ekle-izgara uclu">${HIZLI.map(([t, ad]) => `<a class="ekle-dugme" href="#/yeni/${t}">${TURLER[t].ikon}<span>${ad}</span></a>`).join('')}</div>`;

// Kayıt listelerindeki satır (Bugün, Kayıtlar ve alan sayfaları)
export function kayitSatiri(r) {
  const t = TURLER[r.tur];
  let ozet = '';
  try { ozet = t.ozet?.(r) || ''; } catch { /* bozuk kayıt listeyi kilitlemesin */ }
  return `<a class="kart kart-baglanti" href="${r.tur === 'hesap' ? `#/hesapla/${esc(r.arac)}/${r.id}` : '#/kayit/' + r.id}"><div class="satir">
    <div class="ikon-kutu">${ARACLAR[r.arac]?.ikon && r.tur === 'hesap' ? ARACLAR[r.arac].ikon : t.ikon}</div>
    <div class="genis"><strong>${esc(r.baslik)}</strong><div class="kucuk soluk">${[t.ad, esc(ozet)].filter(Boolean).join(' · ')}</div></div><span aria-hidden="true">›</span></div></a>`;
}

// Kaldığın yer: sürmekte olan diziler ve kitaplar
function devamEt({ kitaplar, filmler }) {
  const an = (f) => f.izlenme?.at(-1)?.tarih || f.olusturma || '';
  const dizi = filmler.filter((f) => f.tur === 'dizi' && f.durum === 'izliyorum').sort((x, y) => an(y).localeCompare(an(x))).slice(0, 2);
  const kitap = kitaplar.filter((k) => k.durum === 'okuyorum').slice(-2).reverse();
  if (!dizi.length && !kitap.length) return '';
  const cubuk = (y) => (y === null ? '' : `<div class="ilerleme"><i style="width:${y}%"></i></div>`);
  return `<div class="bolum-baslik"><h2>Kaldığın yer</h2><a class="kucuk soluk" href="#/kayitlar">Kayıtlar</a></div>
    <div class="devam">${dizi.map((f) => `<div class="kart devam-kart"><a href="#/film/${f.id}" aria-label="${esc(f.ad)}"><span class="afis-resim">${afisSvg(f)}</span></a>
        <div class="genis"><strong>${esc(f.ad)}</strong><div class="kucuk soluk">${Number(f.bolum) ? `Sezon ${Number(f.sezon) || 1}, bölüm ${Number(f.bolum)}` : 'Henüz başlamadın'}</div>${cubuk(sezonYuzde(f))}
        <button class="dugme kucuk-dugme" data-bolum-arti="${f.id}" aria-label="${esc(f.ad)}, bir bölüm izledim">+1 bölüm</button></div></div>`).join('')}
      ${kitap.map((k) => {
        const y = Number(k.sayfa) && Number(k.okunan) ? Math.min(100, Math.round(k.okunan / k.sayfa * 100)) : null;
        return `<div class="kart devam-kart"><a href="#/kitap/${k.id}" aria-label="${esc(k.baslik)}">${kucukKitap(k)}</a>
        <div class="genis"><strong>${esc(k.baslik)}</strong><div class="kucuk soluk">${Number(k.okunan) ? `${Number(k.okunan)}. sayfa` : esc(k.yazar)}</div>${cubuk(y)}
        <a class="dugme kucuk-dugme ikincil" href="#/kitap/${k.id}">Sayfayı işaretle</a></div></div>`;
      }).join('')}</div>`;
}


const FOTO_IPUCU = {
  siparis: 'Fatura, sipariş ekranı, kusurlu ürünün fotoğrafı.',
  kira: 'Taşındığın gün evin her odasını, duvarları, eşyaları çek; çıkışta depozito tartışmasında kanıtın olur.',
  is: 'Bordrolar, iş sözleşmesi, giriş-çıkış kaydı, mesai mesajları.',
  cikarildim: 'Fesih bildirimi, bordrolar, banka dökümü, mesajlar.',
  ceza: 'Ceza tutanağı, tebliğ zarfı.',
  arac: 'Ruhsat, poliçe, muayene raporu.',
  borc: 'Dekont, mesaj ekran görüntüsü, imzalı kâğıt.',
  abonelik: 'Sözleşme, iptal onayı.',
  yolculuk: 'Bilet, biniş kartı, gecikme panosu.',
  harcama: 'Fiş, fatura.',
  dava: 'Tebliğ zarfı, karar, dilekçeler.',
  belge: 'Belgenin ön ve arka yüzü. Fotoğraf yalnız bu telefonda durur.',
};

let acikUrller = [];
async function fotolariGoster(el, kayitId) {
  const kutu = el.querySelector('#fotolar');
  if (!kutu) return;
  acikUrller.forEach((u) => URL.revokeObjectURL(u));
  acikUrller = [];
  let liste = [];
  try { liste = await foto.listele(kayitId); } catch { kutu.innerHTML = '<p class="kucuk soluk">Bu tarayıcı fotoğraf saklamayı desteklemiyor.</p>'; return; }
  kutu.innerHTML = liste.map((f) => {
    const u = URL.createObjectURL(f.blob);
    acikUrller.push(u);
    return `<figure><a href="${u}" target="_blank" rel="noopener" aria-label="${new Date(f.tarih).toLocaleDateString('tr-TR')} tarihli fotoğrafı aç"><img src="${u}" alt="" loading="lazy"></a>
      <figcaption>${new Date(f.tarih).toLocaleDateString('tr-TR')} <button type="button" data-foto-sil="${f.id}" aria-label="Fotoğrafı sil">✕</button></figcaption></figure>`;
  }).join('');
  kutu.querySelectorAll('[data-foto-sil]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Bu fotoğraf silinsin mi?')) return;
    await foto.sil(b.dataset.fotoSil);
    fotolariGoster(el, kayitId);
  }));
}

export function takvimDugmeleri(el) {
  el.querySelectorAll('[data-takvim]').forEach((b) =>
    b.addEventListener('click', () => {
      takvimeEkle({ baslik: b.dataset.baslik, tarih: b.dataset.tarih, aciklama: b.dataset.aciklama, saat: b.dataset.saat });
      bildir('Takvim dosyası indi. Açınca telefonun takvimine eklenir.');
    }));
}

export function ana(el) {
  const veri = depo.oku();
  const { kayitlar } = veri;
  const yedek = depo.yedekNe();
  const dersler = dersProgrami(kayitlar)[haftaGunu(bugun())];
  const gorunen = kayitlar.filter((r) => TURLER[r.tur]);
  const b = bugun();
  const bosMu = !kayitlar.length && !veri.kitaplar.length && !veri.filmler.length;
  const cumle = gununCumlesi(veri.kitaplar, veri.filmler, b);
  const liste = yaklasanlar(kayitlar, b);
  const yakin = liste.filter((s) => s.kalan <= 60);
  const ilk = yakin.find((s) => s.kalan >= 0); // geçmiş süreler öne çıkmaz, listede kalır
  const diger = yakin.filter((s) => s !== ilk);

  // iPhone'da Safari, ana ekrana eklenmemiş sitelerin verisini bir süre girilmezse silebilir.
  const iosTarayici = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone
    && !matchMedia('(display-mode: standalone)').matches && !localStorage.getItem('arzuhalci.iosUyari');
  el.innerHTML = `
    ${iosTarayici ? `<div class="sonuc uyari kucuk" id="ios-uyari"><strong>iPhone kullanıyorsan:</strong> Arzuhalci'yi ana ekrana ekle.
      Eklemezsen Safari, siteye bir süre girmediğinde kayıtlarını silebilir. <a href="#/ayarlar">Nasıl?</a>
      <button class="dugme ikincil kucuk-dugme" style="margin-top:.4rem" id="ios-kapat">Tamam</button></div>` : ''}
    <h1>${bosMu ? 'Her şeyin cebinde.' : new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}</h1>
    ${yedek.uyar ? `<div class="sonuc uyari kucuk" id="yedek-uyari"><strong>${yedek.yeni} kaydın yedeği yok.</strong> Telefon bozulur ya da tarayıcı verisi silinirse geri gelmez.
      <div class="dugmeler" style="margin-top:.5rem"><button class="dugme kucuk-dugme" id="yedek-simdi">Yedeği indir</button><button class="dugme ikincil kucuk-dugme" id="yedek-sonra">Sonra</button></div></div>` : ''}
    ${kayitlar.length ? `<a class="dugme ikincil kucuk-dugme takvim-ac" href="#/takvim">${ikon('bugun')} Takvimim</a>` : ''}
    ${bosMu ? '<p class="soluk">Alışverişini, biletini, sınavını, kiranı, kitabını kaydet. Süreleri biz sayalım, hesabı biz yapalım.</p>' : ''}
    ${kayitlar.filter((r) => TURLER[r.tur] && okunamadi(r, b)).map(bozukUyari).join('')}
    ${ilk ? enYakin(ilk, b) : kayitlar.length ? '<p class="soluk">Önümüzdeki 60 günde süre yok. Rahat ol.</p>' : ''}
    <div id="rutinler"></div>
    ${dersler.length ? `<div class="bolum-baslik"><h2>Bugünkü derslerin</h2><a class="kucuk soluk" href="#/program">Program</a></div>${dersSatirlari(dersler)}` : ''}
    ${hizliEkle()}
    ${dertler()}
    ${devamEt(veri)}
    ${cumle ? `<div class="cumle"><blockquote>“${esc(cumle.metin.length > 220 ? cumle.metin.slice(0, 220) + '…' : cumle.metin)}”</blockquote>
      <div class="satir kucuk"><a class="genis soluk" href="${cumle.yol}">${esc(cumle.kaynak)}</a><button class="dugme ikincil kucuk-dugme" id="cumle-kart" aria-label="Bugünün cümlesini görsel kart olarak paylaş">${ikon('resim')}</button></div></div>` : ''}
    ${diger.length ? `<div class="bolum-baslik"><h2>Öteki süreler</h2><span class="kucuk soluk">60 gün</span></div>${diger.map((s) => sureKarti(s)).join('')}` : ''}

    ${gorunen.length ? `<div class="bolum-baslik"><h2>Son kayıtların</h2><a class="kucuk soluk" href="#/kayitlar">Hepsi (${gorunen.length})</a></div>${gorunen.slice(-4).reverse().map(kayitSatiri).join('')}` : ''}
  `;
  cevrildi = true;
  takvimDugmeleri(el);
  el.querySelectorAll('[data-bolum-arti]').forEach((d) => d.addEventListener('click', () => {
    const y = bolumIlerlet(depo.bul('filmler', d.dataset.bolumArti), b);
    depo.kaydet('filmler', y);
    const yer = window.scrollY;
    ana(el);
    window.scrollTo(0, yer);
    el.querySelector(`[data-bolum-arti="${y.id}"]`)?.focus({ preventScroll: true });
    bildir(y.durum === 'izledim' ? `${y.ad} bitti. Sayfasından puan verebilirsin.` : `Sezon ${y.sezon}, bölüm ${y.bolum} işaretlendi.`);
  }));
  rutinleriKur(el.querySelector('#rutinler'));
  hizliKur(el);
  el.querySelector('#yedek-simdi')?.addEventListener('click', async () => {
    try { if (await depo.yedekIndir()) { el.querySelector('#yedek-uyari')?.remove(); bildir('Yedek dosyası hazır. Güvendiğin bir yerde sakla.'); } } catch { bildir('Yedek alınamadı.'); }
  });
  el.querySelector('#yedek-sonra')?.addEventListener('click', () => { depo.yedekErtele(); el.querySelector('#yedek-uyari').remove(); });
  el.querySelector('#cumle-kart')?.addEventListener('click', () => kartPaylas({ metin: cumle.metin, alinti: true, alt: cumle.kaynak }));
  el.querySelector('#ios-kapat')?.addEventListener('click', () => {
    localStorage.setItem('arzuhalci.iosUyari', '1');
    el.querySelector('#ios-uyari').remove();
  });
}

export function form(el, turAnahtar, id) {
  const mevcut = id ? depo.bul('kayitlar', id) : null;
  const anahtar = mevcut ? mevcut.tur : turAnahtar;
  const t = Object.hasOwn(TURLER, anahtar) && !TURLER[anahtar].gizli && TURLER[anahtar];
  if (!t) { location.hash = '#/yeni'; return; }
  const hazir = !mevcut && dolu?.tur === anahtar ? dolu.alanlar : {};
  dolu = null;
  el.innerHTML = `
    <a class="geri" href="${mevcut ? '#/kayit/' + mevcut.id : '#/yeni'}">‹ Geri</a>
    <h1>${t.ikon} ${t.ad}</h1>
    <form id="kayit-form" class="kart">
      ${t.alanlar.filter((a) => !(mevcut && a.yalnizYeni)).map((a) => alanHtml(a, mevcut ? mevcut[a.ad] : hazir[a.ad])).join('')}
      ${mevcut ? '' : `<div class="form-foto"><label class="dugme ikincil kucuk-dugme">${ikon('foto')} <span id="form-foto-yazi">${anahtar === 'harcama' ? 'Fişi ekle' : 'Fotoğraf ekle'}</span>
        <input type="file" accept="image/*" multiple class="gizli-metin" id="form-foto"></label></div>`}
      <button class="dugme tam" type="submit">${mevcut ? 'Kaydet' : 'Ekle'}</button>
    </form>
    <p class="kucuk soluk">${ikon('kilit')} Bu bilgiler yalnız bu telefonda saklanır, hiçbir yere gönderilmez.</p>`;
  const f = el.querySelector('#kayit-form');
  if (t.degisti) f.addEventListener('change', (e) => alanlariYaz(f, t.alanlar, t.degisti(e.target.name, formVerisi(f))));
  const secilen = el.querySelector('#form-foto');
  secilen?.addEventListener('change', () => { if (secilen.files.length) el.querySelector('#form-foto-yazi').textContent = `${secilen.files.length} fotoğraf seçildi`; });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (f.dataset.bitti) return; // fotoğraf yazılırken ikinci dokunuş ikinci kayıt açmasın
    const v = { ...(mevcut || {}), ...formVerisi(e.target), tur: anahtar };
    depo.kaydet('kayitlar', v);
    f.dataset.bitti = '1';
    const kayitli = mevcut || depo.oku().kayitlar.at(-1);
    // Kayıt önce yazılır: fotoğraf sığmasa da bilgiler kaybolmaz.
    try { for (const d of secilen?.files || []) await foto.ekle(kayitli.id, d); } catch { bildir('Kayıt eklendi ama fotoğraf kaydedilemedi. Telefon hafızası dolu olabilir.'); }
    location.hash = '#/kayit/' + kayitli.id;
  });
}

// Formda yazılanlar, okunur hâlde. Başlık ve liste maddeleri zaten ekranda.
export function ayrintilar(t, r) {
  return t.alanlar.filter((a) => !['baslik', 'maddeler', 'hazir'].includes(a.ad)).flatMap((a) => {
    const d = r[a.ad];
    if (d === '' || d === undefined || d === null || d === false) return [];
    const yazi = a.tip === 'checkbox' ? 'Evet' : a.tip === 'date' ? tarihYaz(d) : a.tip === 'select' ? a.secenekler.find(([x]) => x === d)?.[1] || d
      : a.tip === 'number' ? Number(d).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) : d;
    return [[a.etiket.replace(/\s*\([^)]*\)\s*$/, ''), yazi]];
  });
}

// Tiklenebilir liste: her dokunuş hemen kaydedilir.
function listeKur(kutu, id) {
  const r = depo.bul('kayitlar', id), m = maddeleri(r);
  const yaz = (x) => { depo.kaydet('kayitlar', { ...depo.bul('kayitlar', id), ...x }); listeKur(kutu, id); };
  kutu.innerHTML = `<div class="kucuk soluk">${m.filter((x) => x.tamam).length} / ${m.length} tamam</div>
    ${m.map((x, i) => `<label class="onay liste-madde"><input type="checkbox" data-i="${i}" ${x.tamam ? 'checked' : ''}><span>${esc(x.ad)}</span></label>`).join('')}
    <form class="liste-ekle"><input type="text" aria-label="Yeni madde" placeholder="Madde ekle"><button class="dugme kucuk-dugme">Ekle</button></form>
    ${m.some((x) => x.tamam) ? '<button type="button" class="dugme ikincil kucuk-dugme" data-temizle>İşaretleri kaldır</button>' : ''}`;
  kutu.querySelectorAll('[data-i]').forEach((c) => c.addEventListener('change', () => {
    yaz({ isaretli: m.filter((x, i) => (i === Number(c.dataset.i) ? c.checked : x.tamam)).map((x) => x.ad) });
    kutu.querySelector(`[data-i="${c.dataset.i}"]`)?.focus();
  }));
  kutu.querySelector('form').addEventListener('submit', (e) => {
    e.preventDefault();
    const yeni = e.target.querySelector('input').value.trim();
    if (!yeni) return;
    yaz({ maddeler: [...m.map((x) => x.ad), yeni].join('\n') });
    kutu.querySelector('form input').focus();
  });
  kutu.querySelector('[data-temizle]')?.addEventListener('click', () => yaz({ isaretli: [] }));
}

export function detay(el, id) {
  const r = depo.bul('kayitlar', id);
  if (!r || !TURLER[r.tur]) { location.hash = '#/kayitlar'; return; }
  if (r.tur === 'hesap') { location.hash = `#/hesapla/${r.arac}/${r.id}`; return; }
  const t = TURLER[r.tur];
  const b = bugun();
  const sureler = kayitSureleri(r, b);
  const bilgiler = t.bilgi(r, b).filter(Boolean);
  const sablonlar = turIcinSablonlar(r);
  const araclar = t.hesaplar?.(r, b) || [];
  const ayrinti = ayrintilar(t, r);
  const odemeler = duzenliOdemeler(depo.oku().kayitlar, b.slice(0, 7)).filter((x) => x.kayit.id === r.id);
  el.innerHTML = `
    <a class="geri" href="#/kayitlar">‹ Kayıtlar</a>
    <div class="satir" style="margin-bottom:1rem"><div class="ikon-kutu">${t.ikon}</div>
      <div class="genis"><h1 style="margin:0">${esc(r.baslik)}</h1><span class="etiket">${t.ad}</span></div></div>
    ${r.tur === 'ders' && Number(r.haftalik) ? `<div class="kart satir"><div class="genis"><strong>${Number(r.kacan) || 0} saat kaçırdın</strong><div class="kucuk soluk">Gitmediğin her ders saati için dokun</div></div><button class="dugme ikincil" data-kacan="-1" aria-label="Bir saat azalt">−1</button><button class="dugme" data-kacan="1" aria-label="Bir saat artır">＋1</button></div>` : ''}
    ${r.tur === 'rutin' ? '<div class="kart" id="rutin-kutu"></div>' : ''}
    ${r.tur === 'liste' ? '<div class="kart" id="liste-kutu"></div>' : ''}
    ${okunamadi(r, b) ? bozukUyari(r) : ''}
    ${odemeler.length ? `<h2>Bu ayın ödemesi</h2><div class="kart" id="odemeler">${odemeSatirlari(odemeler)}</div>` : ''}
    ${sureler.length ? `<h2>${t.hukuki ? 'Süreler' : 'Takvim'}</h2>${sureler.map((s) => sureKarti(s, false)).join('')}` : ''}
    ${t.hukuki && !sureler.length && !okunamadi(r, b) ? '<p class="kucuk soluk">Bu kayıtta takip edilecek tarih yok.</p>' : ''}
    ${araclar.length ? `<h2 style="margin-top:1.2rem">İşine yarayacak araçlar</h2>
      <div class="ekle-izgara">${araclar.map(([a]) => `<a class="ekle-dugme" href="#/hesapla/${a}/${r.id}">${ARACLAR[a].ikon}<span>${ARACLAR[a].ad}</span></a>`).join('')}</div>` : ''}
    ${ayrinti.length ? `<h2 style="margin-top:1.2rem">Ayrıntılar</h2><div class="kart dokum">${ayrinti.map(([ad, d]) => `<div><span>${esc(ad)}</span><strong>${esc(d)}</strong></div>`).join('')}</div>` : ''}
    ${bilgiler.length ? `<h2 style="margin-top:1.2rem">Bilmen gerekenler</h2>
      <div class="kart"><ul class="bilgi-listesi">${bilgiler.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <h2 style="margin-top:1.2rem">Fotoğraflar ve belgeler</h2>
    <div class="kart">
      <p class="kucuk soluk" style="margin-top:0">${FOTO_IPUCU[r.tur] || 'İlgili belge ya da fotoğrafları ekle.'} Tarih otomatik kaydedilir.</p>
      <div class="foto-izgara" id="fotolar"></div>
      <label class="dugme ikincil kucuk-dugme" style="margin:.6rem 0 0;display:inline-flex">${ikon('foto')} Fotoğraf ekle
        <input type="file" accept="image/*" multiple hidden id="foto-sec"></label>
    </div>
    ${sablonlar.length ? `<h2 style="margin-top:1.2rem">Hazır yazılar</h2>
      ${sablonlar.map(([ad, s]) => `<a class="kart kart-baglanti" href="#/sablon/${ad}/${r.id}"><div class="satir">
        <div class="ikon-kutu">${ikon('belge')}</div><div class="genis"><strong>${esc(s.ad)}</strong>
        <div class="kucuk soluk">Bilgilerin dolu gelir, kopyala ya da yazdır</div></div><span aria-hidden="true">›</span></div></a>`).join('')}` : ''}
    <div class="dugmeler">
      <a class="dugme ikincil" href="#/duzenle/${r.id}">Düzenle</a>
      <button class="dugme tehlike" id="sil">Sil</button>
    </div>
    ${t.hukuki ? UYARI_NOTU : ''}`;
  takvimDugmeleri(el);
  el.querySelectorAll('[data-kacan]').forEach((d) => d.addEventListener('click', () => {
    depo.kaydet('kayitlar', { ...r, kacan: Math.max(0, (Number(r.kacan) || 0) + Number(d.dataset.kacan)) });
    detay(el, id);
    el.querySelector(`[data-kacan="${d.dataset.kacan}"]`).focus();
  }));
  odemeleriKur(el, odemeler, () => detay(el, id));
  if (r.tur === 'rutin') rutinGecmisi(el.querySelector('#rutin-kutu'), r.id);
  if (r.tur === 'liste') listeKur(el.querySelector('#liste-kutu'), r.id);
  fotolariGoster(el, r.id);
  el.querySelector('#foto-sec').addEventListener('change', async (e) => {
    try {
      for (const d of e.target.files) await foto.ekle(r.id, d);
      bildir('Fotoğraf kaydedildi.');
    } catch {
      bildir('Fotoğraf kaydedilemedi. Telefon hafızası dolu olabilir.');
    }
    e.target.value = '';
    fotolariGoster(el, r.id);
  });
  el.querySelector('#sil').addEventListener('click', async () => {
    if (confirm(`"${r.baslik}" ve fotoğrafları silinsin mi? Geri alınamaz.`)) {
      await foto.kayidinHepsiniSil(r.id).catch(() => {});
      depo.sil('kayitlar', r.id);
      location.hash = '#/kayitlar';
    }
  });
}
