// Cüzdan: kayıtlar ve yaklaşan süreler
import { TURLER, yaklasanlar, kayitSureleri, okunamadi } from './turler.js';
import * as depo from './depo.js';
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
import { esc, bugun, tarihYaz, sayacHtml, formVerisi, alanHtml, UYARI_NOTU, bildir } from './ortak.js';

function sureKarti(s, kayitGoster = true) {
  const tur = TURLER[s.kayit.tur];
  return `<div class="kart">
    <div class="sure">
      ${sayacHtml(s.kalan)}
      <div class="genis" style="flex:1;min-width:0">
        <strong>${esc(s.etiket)}</strong>
        ${kayitGoster ? `<div class="kucuk soluk">${tur.ikon} ${esc(s.kayit.baslik)}</div>` : ''}
        <div class="kucuk soluk">${tarihYaz(s.tarih)}</div>
      </div>
    </div>
    ${s.aciklama && !kayitGoster ? `<p class="kucuk" style="margin:.6rem 0 0">${esc(s.aciklama)}</p>` : ''}
    ${s.kalan < 0 ? '' : `<button class="dugme ikincil kucuk-dugme" style="margin-top:.6rem" data-takvim
      data-baslik="${esc(s.etiket + ' — ' + s.kayit.baslik)}" data-tarih="${s.tarih}" data-aciklama="${esc(s.aciklama)}">${ikon('takvim')} Takvimime ekle</button>`}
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
        <div class="kucuk soluk">${tarihYaz(s.tarih)}</div>
        <a class="kucuk" href="#/kayit/${s.kayit.id}">${tur.ikon} ${esc(s.kayit.baslik)}</a></div></div>
    <button class="dugme ikincil kucuk-dugme" style="margin-top:.8rem" data-takvim data-baslik="${esc(s.etiket + ' — ' + s.kayit.baslik)}" data-tarih="${s.tarih}" data-aciklama="${esc(s.aciklama)}">${ikon('takvim')} Takvimime ekle</button></div>`;
}

// Kullanıcı derdini kanunun diliyle değil kendi cümlesiyle bulsun.
const DERTLER = [
  ['ev', 'Ev sahibi zam istedi', '#/hesapla/kira'],
  ['torba', 'Aldığımı iade edeceğim', '#/yeni/siparis'],
  ['ucak', 'Uçağım gecikti', '#/hesapla/ucus'],
  ['kutu', 'İşten çıkarıldım', '#/yeni/cikarildim'],
  ['isik', 'Trafik cezası geldi', '#/hesapla/ceza'],
  ['saat', 'Mesaim ödenmiyor', '#/hesapla/mesai'],
  ['borc', 'Borcunu ödemiyor', '#/yeni/borc'],
  ['hedef', 'Finalden kaç lazım?', '#/hesapla/final'],
];
const dertler = () => `<div class="bolum-baslik"><h2>Ne oldu?</h2></div>
  <div class="dertler">${DERTLER.map(([i, ad, yol]) => `<a href="${yol}">${ikon(i)}<span>${ad}</span></a>`).join('')}</div>`;

// Kaldığın yer: sürmekte olan diziler ve kitaplar
function devamEt({ kitaplar, filmler }) {
  const an = (f) => f.izlenme?.at(-1)?.tarih || f.olusturma || '';
  const dizi = filmler.filter((f) => f.tur === 'dizi' && f.durum === 'izliyorum').sort((x, y) => an(y).localeCompare(an(x))).slice(0, 2);
  const kitap = kitaplar.filter((k) => k.durum === 'okuyorum').slice(-2).reverse();
  if (!dizi.length && !kitap.length) return '';
  const cubuk = (y) => (y === null ? '' : `<div class="ilerleme"><i style="width:${y}%"></i></div>`);
  return `<div class="bolum-baslik"><h2>Kaldığın yer</h2><a class="kucuk soluk" href="#/kitaplik">Arşiv</a></div>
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
    return `<figure><a href="${u}" target="_blank" rel="noopener"><img src="${u}" alt="Belge fotoğrafı" loading="lazy"></a>
      <figcaption>${new Date(f.tarih).toLocaleDateString('tr-TR')} <button type="button" data-foto-sil="${f.id}" aria-label="Fotoğrafı sil">✕</button></figcaption></figure>`;
  }).join('');
  kutu.querySelectorAll('[data-foto-sil]').forEach((b) => b.addEventListener('click', async () => {
    if (!confirm('Bu fotoğraf silinsin mi?')) return;
    await foto.sil(b.dataset.fotoSil);
    fotolariGoster(el, kayitId);
  }));
}

function takvimDugmeleri(el) {
  el.querySelectorAll('[data-takvim]').forEach((b) =>
    b.addEventListener('click', () => {
      takvimeEkle({ baslik: b.dataset.baslik, tarih: b.dataset.tarih, aciklama: b.dataset.aciklama });
      bildir('Takvim dosyası indi. Açınca telefonun takvimine eklenir.');
    }));
}

export function ana(el) {
  const veri = depo.oku();
  const { kayitlar } = veri;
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
    <h1>${bosMu ? 'Hakların cebinde.' : new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}</h1>
    ${bosMu ? '<p class="soluk">Aldığın ürünü, kira sözleşmeni, işini ekle. Kanuni süreleri biz sayalım, sen kaçırma. Kitapların ve dizilerin de burada dursun.</p>' : ''}
    ${kayitlar.filter((r) => TURLER[r.tur] && okunamadi(r, b)).map(bozukUyari).join('')}
    ${ilk ? enYakin(ilk, b) : kayitlar.length ? '<p class="soluk">Önümüzdeki 60 günde süre yok. Rahat ol.</p>' : ''}
    ${dertler()}
    ${devamEt(veri)}
    ${cumle ? `<div class="cumle"><blockquote>“${esc(cumle.metin.length > 220 ? cumle.metin.slice(0, 220) + '…' : cumle.metin)}”</blockquote>
      <div class="satir kucuk"><a class="genis soluk" href="${cumle.yol}">${esc(cumle.kaynak)}</a><button class="dugme ikincil kucuk-dugme" id="cumle-kart" aria-label="Bugünün cümlesini görsel kart olarak paylaş">${ikon('resim')}</button></div></div>` : ''}
    ${diger.length ? `<div class="bolum-baslik"><h2>Öteki süreler</h2><span class="kucuk soluk">60 gün</span></div>${diger.map((s) => sureKarti(s)).join('')}` : ''}

    <div class="bolum-baslik"><h2>Kayıtlarım</h2><span class="kucuk soluk">${kayitlar.length}</span></div>
    ${kayitlar.filter((r) => TURLER[r.tur]).map((r) => {
      const t = TURLER[r.tur];
      return `<a class="kart kart-baglanti" href="#/kayit/${r.id}"><div class="satir">
        <div class="ikon-kutu">${t.ikon}</div>
        <div class="genis"><strong>${esc(r.baslik)}</strong><div class="kucuk soluk">${t.ad}</div></div><span aria-hidden="true">›</span>
      </div></a>`;
    }).join('')}
    <a class="dugme tam" href="#/yeni">＋ Yeni kayıt ekle</a>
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
    bildir(y.durum === 'izledim' ? `${y.ad} bitti. Arşivden puan verebilirsin.` : `Sezon ${y.sezon}, bölüm ${y.bolum} işaretlendi.`);
  }));
  el.querySelector('#cumle-kart')?.addEventListener('click', () => kartPaylas({ metin: cumle.metin, alinti: true, alt: cumle.kaynak }));
  el.querySelector('#ios-kapat')?.addEventListener('click', () => {
    localStorage.setItem('arzuhalci.iosUyari', '1');
    el.querySelector('#ios-uyari').remove();
  });
}

export function turSec(el) {
  el.innerHTML = `
    <a class="geri" href="#/cuzdan">‹ Cüzdan</a>
    <h1>Ne eklemek istiyorsun?</h1>
    <div class="izgara">
      ${Object.entries(TURLER).map(([anahtar, t]) => `
        <a class="kart kart-baglanti" href="#/yeni/${anahtar}">
          <div class="ikon-kutu">${t.ikon}</div><strong>${t.ad}</strong>
        </a>`).join('')}
    </div>`;
}

export function form(el, turAnahtar, id) {
  const mevcut = id ? depo.bul('kayitlar', id) : null;
  const anahtar = mevcut ? mevcut.tur : turAnahtar;
  const t = TURLER[anahtar];
  if (!t) { location.hash = '#/yeni'; return; }
  el.innerHTML = `
    <a class="geri" href="${mevcut ? '#/kayit/' + mevcut.id : '#/yeni'}">‹ Geri</a>
    <h1>${t.ikon} ${t.ad}</h1>
    <form id="kayit-form" class="kart">
      ${t.alanlar.map((a) => alanHtml(a, mevcut ? mevcut[a.ad] : undefined)).join('')}
      <button class="dugme tam" type="submit">${mevcut ? 'Kaydet' : 'Ekle ve süreleri hesapla'}</button>
    </form>
    <p class="kucuk soluk">${ikon('kilit')} Bu bilgiler yalnız bu telefonda saklanır, hiçbir yere gönderilmez.</p>`;
  el.querySelector('#kayit-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = { ...(mevcut || {}), ...formVerisi(e.target), tur: anahtar };
    depo.kaydet('kayitlar', v);
    const kayitli = mevcut || depo.oku().kayitlar.at(-1);
    location.hash = '#/kayit/' + kayitli.id;
  });
}

export function detay(el, id) {
  const r = depo.bul('kayitlar', id);
  if (!r || !TURLER[r.tur]) { location.hash = '#/cuzdan'; return; }
  const t = TURLER[r.tur];
  const b = bugun();
  const sureler = kayitSureleri(r, b);
  const bilgiler = t.bilgi(r, b).filter(Boolean);
  const sablonlar = turIcinSablonlar(r);
  el.innerHTML = `
    <a class="geri" href="#/cuzdan">‹ Cüzdan</a>
    <div class="satir" style="margin-bottom:1rem"><div class="ikon-kutu">${t.ikon}</div>
      <div class="genis"><h1 style="margin:0">${esc(r.baslik)}</h1><span class="etiket">${t.ad}</span></div></div>
    <h2>Süreler</h2>
    ${okunamadi(r, b) ? bozukUyari(r) : ''}
    ${sureler.map((s) => sureKarti(s, false)).join('') || okunamadi(r, b) ? sureler.map((s) => sureKarti(s, false)).join('') : '<p class="kucuk soluk">Bu kayıtta takip edilecek tarih yok.</p>'}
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
    ${UYARI_NOTU}`;
  takvimDugmeleri(el);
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
      location.hash = '#/cuzdan';
    }
  });
}
