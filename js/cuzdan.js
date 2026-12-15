// Cüzdan: kayıtlar ve yaklaşan süreler
import { TURLER, yaklasanlar } from './turler.js';
import * as depo from './depo.js';
import { takvimeEkle } from './takvim.js';
import { gunFarki } from './kurallar.js';
import { turIcinSablonlar } from './sablonlar.js';
import * as foto from './foto.js';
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
    <button class="dugme ikincil kucuk-dugme" style="margin-top:.6rem" data-takvim
      data-baslik="${esc(s.etiket + ' — ' + s.kayit.baslik)}" data-tarih="${s.tarih}" data-aciklama="${esc(s.aciklama)}">📅 Takvimime ekle</button>
  </div>`;
}

const FOTO_IPUCU = {
  siparis: 'Fatura, sipariş ekranı, kusurlu ürünün fotoğrafı.',
  kira: 'Taşındığın gün evin her odasını, duvarları, eşyaları çek; çıkışta depozito tartışmasında kanıtın olur.',
  is: 'Bordrolar, iş sözleşmesi, giriş-çıkış kaydı, mesai mesajları.',
  ceza: 'Ceza tutanağı, tebliğ zarfı.',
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
  const { kayitlar } = depo.oku();
  const b = bugun();
  const liste = yaklasanlar(kayitlar, b);
  const yakin = liste.filter((s) => s.kalan <= 60);

  // iPhone'da Safari, ana ekrana eklenmemiş sitelerin verisini bir süre girilmezse silebilir.
  const iosTarayici = /iPhone|iPad|iPod/.test(navigator.userAgent) && !navigator.standalone
    && !matchMedia('(display-mode: standalone)').matches && !localStorage.getItem('arzuhalci.iosUyari');
  el.innerHTML = `
    ${iosTarayici ? `<div class="sonuc uyari kucuk" id="ios-uyari"><strong>iPhone kullanıyorsan:</strong> Arzuhalci'yi ana ekrana ekle.
      Eklemezsen Safari, siteye bir süre girmediğinde kayıtlarını silebilir. <a href="#/ayarlar">Nasıl?</a>
      <button class="dugme ikincil kucuk-dugme" style="margin-top:.4rem" id="ios-kapat">Tamam</button></div>` : ''}
    <h1>Hakların cebinde.</h1>
    <p class="soluk">Aldığın ürünü, kira sözleşmeni, işini ekle. Kanuni süreleri biz sayalım, sen kaçırma.</p>

    <div class="bolum-baslik"><h2>Yaklaşan süreler</h2><span class="kucuk soluk">60 gün</span></div>
    ${yakin.length ? yakin.map((s) => sureKarti(s)).join('') : `
      <div class="kart bos-durum"><div class="buyuk-ikon">⏳</div>
        <p>${kayitlar.length ? 'Önümüzdeki 60 günde süre yok. Rahat ol.' : 'Henüz kayıt yok. İlk kaydını ekle; cayma, garanti, kira zammı gibi tarihleri otomatik çıkaralım.'}</p></div>`}

    <div class="bolum-baslik"><h2>Kayıtlarım</h2><span class="kucuk soluk">${kayitlar.length}</span></div>
    ${kayitlar.map((r) => {
      const t = TURLER[r.tur];
      return `<a class="kart kart-baglanti" href="#/kayit/${r.id}"><div class="satir">
        <div class="ikon-kutu">${t.ikon}</div>
        <div class="genis"><strong>${esc(r.baslik)}</strong><div class="kucuk soluk">${t.ad}</div></div><span aria-hidden="true">›</span>
      </div></a>`;
    }).join('')}
    <a class="dugme tam" href="#/yeni">＋ Yeni kayıt ekle</a>
  `;
  takvimDugmeleri(el);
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
    <p class="kucuk soluk">🔒 Bu bilgiler yalnız bu telefonda saklanır, hiçbir yere gönderilmez.</p>`;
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
  if (!r) { location.hash = '#/cuzdan'; return; }
  const t = TURLER[r.tur];
  const b = bugun();
  const sureler = t.sureler(r, b).map((s) => ({ ...s, kalan: gunFarki(b, s.tarih), kayit: r }));
  const bilgiler = t.bilgi(r, b).filter(Boolean);
  const sablonlar = turIcinSablonlar(r);
  el.innerHTML = `
    <a class="geri" href="#/cuzdan">‹ Cüzdan</a>
    <div class="satir" style="margin-bottom:1rem"><div class="ikon-kutu">${t.ikon}</div>
      <div class="genis"><h1 style="margin:0">${esc(r.baslik)}</h1><span class="etiket">${t.ad}</span></div></div>
    <h2>Süreler</h2>
    ${sureler.map((s) => sureKarti(s, false)).join('')}
    ${bilgiler.length ? `<h2 style="margin-top:1.2rem">Bilmen gerekenler</h2>
      <div class="kart"><ul class="bilgi-listesi">${bilgiler.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    <h2 style="margin-top:1.2rem">Fotoğraflar ve belgeler</h2>
    <div class="kart">
      <p class="kucuk soluk" style="margin-top:0">${FOTO_IPUCU[r.tur] || 'İlgili belge ya da fotoğrafları ekle.'} Tarih otomatik kaydedilir.</p>
      <div class="foto-izgara" id="fotolar"></div>
      <label class="dugme ikincil kucuk-dugme" style="margin:.6rem 0 0;display:inline-flex">📷 Fotoğraf ekle
        <input type="file" accept="image/*" multiple hidden id="foto-sec"></label>
    </div>
    ${sablonlar.length ? `<h2 style="margin-top:1.2rem">Hazır yazılar</h2>
      ${sablonlar.map(([ad, s]) => `<a class="kart kart-baglanti" href="#/sablon/${ad}/${r.id}"><div class="satir">
        <div class="ikon-kutu">📝</div><div class="genis"><strong>${esc(s.ad)}</strong>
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
