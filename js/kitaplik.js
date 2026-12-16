// Kitaplık: yazıhanedeki yıl rafı, öteki raflar, katalog kartı, notlar ve alıntılar
import * as depo from './depo.js';
import { esc, bugun, formVerisi, bildir, tarihYaz } from './ortak.js';
import { paylas } from './paylas.js';
import { kartPaylas } from './kart.js';
import { arsivSekmeleri } from './film.js';
import { ikon } from './ikonlar.js';
import { yazihane, hedefOku, kitapKondu } from './yazihane.js';
import { RENKLER, raflaraBol, rafKitabi, rafBagla, buyukKitap, kucukKitap, kitapBagla, yilRafi } from './kitap3d.js';

const DURUMLAR = { okuyorum: 'Okuyorum', okudum: 'Okudum', okuyacagim: 'Okuyacağım' };

const yuzdeOku = (b) => (Number(b.sayfa) && Number(b.okunan) ? Math.min(100, Math.round(Number(b.okunan) / Number(b.sayfa) * 100)) : null);

function rafHtml(etiket, kitaplar, genislik) {
  if (!kitaplar.length) return '';
  let sira = 0;
  return `<section class="kitaplik-bolum"><div class="raf-etiket">${etiket} · ${kitaplar.length}</div>
    ${raflaraBol(kitaplar, genislik).map(({ kitaplar: raf, bos }) => `<div class="raf3d"><div class="raf3d-ic">${raf.map((b, i) =>
      // Rafta yer varsa son kitap yanındakine yaslanır.
      rafKitabi(b, sira++, i > 0 && i === raf.length - 1 && bos > 50)).join('')}</div><div class="raf3d-tahta"></div></div>`).join('')}</section>`;
}

export function ana(el) {
  const { kitaplar } = depo.oku();
  const yil = bugun().slice(0, 4);
  const buYil = kitaplar.filter((b) => b.durum === 'okudum' && (b.bitis || '').startsWith(yil));
  const sayfa = buYil.reduce((t, b) => t + (Number(b.sayfa) || 0), 0);
  const genislik = Math.min(608, el.clientWidth - 32) - 24; // raf içi boşluk

  el.innerHTML = `
    ${arsivSekmeleri('kitap')}
    <a class="geri" href="#/kayitlar">‹ Kayıtlar</a>
    <h1>Kitaplığım</h1>
    <div id="yazihane"></div>
    <div style="margin:.2rem 0 1rem"><a class="dugme tam" href="#/kitap-yeni">＋ Kitap ekle</a></div>
    ${buYil.length ? `<div class="kart istatistik">
        <div><b>${buYil.length}</b><span class="kucuk soluk">bu yıl biten</span></div>
        <div><b>${sayfa.toLocaleString('tr-TR')}</b><span class="kucuk soluk">sayfa</span></div>
        <div><b>${kitaplar.filter((b) => b.durum === 'okuyorum').length}</b><span class="kucuk soluk">okunuyor</span></div>
      </div>` : ''}
    ${rafHtml('Okuyacağım', kitaplar.filter((b) => b.durum === 'okuyacagim'), genislik)}
    ${rafHtml('Daha önce okuduklarım', kitaplar.filter((b) => b.durum === 'okudum' && !buYil.includes(b)), genislik)}`;
  yazihane(el.querySelector('#yazihane'), () => ana(el));
  rafBagla(el);
}

// Katalog kartı: eski kütüphane fişi gibi. Solda kitabın kapağı yazdıkça oluşur.
export function form(el, id) {
  const b = id ? depo.bul('kitaplar', id) : null;
  const { kitaplar } = depo.oku(), yil = bugun().slice(0, 4);
  const renk = b?.renk || RENKLER[Math.floor(Math.random() * RENKLER.length)];
  const { dolu } = yilRafi(kitaplar, hedefOku(yil), yil, 300);
  const no = b ? dolu.findIndex((x) => x.id === b.id) + 1 : dolu.length + 1;
  const yazarlar = [...new Set(kitaplar.map((x) => x.yazar).filter(Boolean))];
  el.innerHTML = `
    <a class="geri" href="${b ? '#/kitap/' + b.id : '#/kitaplik'}">‹ Geri</a>
    <h1>${b ? 'Kitabı düzenle' : 'Kitap ekle'}</h1>
    <form class="katalog" id="kitap-form">
      <div class="katalog-ust"><span id="katalog-no">${no ? `No. ${String(no).padStart(2, '0')}` : ''}</span><span>Katalog kartı</span></div>
      <div class="katalog-bas"><div id="onizleme" aria-hidden="true"></div><div class="genis">
        <label>Kitabın adı<input name="baslik" required autocomplete="off" value="${esc(b?.baslik)}"></label>
        <label>Yazar<input name="yazar" list="yazarlar" autocomplete="off" value="${esc(b?.yazar)}"></label></div></div>
      <datalist id="yazarlar">${yazarlar.map((y) => `<option value="${esc(y)}"></option>`).join('')}</datalist>
      <label>Durum<select name="durum">${Object.entries(DURUMLAR).map(([d, ad]) =>
        `<option value="${d}" ${(b?.durum || 'okuyorum') === d ? 'selected' : ''}>${ad}</option>`).join('')}</select></label>
      <label>Sayfa sayısı<input name="sayfa" inputmode="numeric" value="${esc(b?.sayfa)}"></label>
      <label data-durum="okuyorum">Kaçıncı sayfadasın?<input name="okunan" inputmode="numeric" value="${esc(b?.okunan)}"></label>
      <label data-durum="okudum">Bitirdiğin tarih<input type="date" name="bitis" value="${esc(b?.bitis)}"></label>
      <fieldset data-durum="okudum"><legend>Puanın</legend><div class="yildiz-secici">${[1, 2, 3, 4, 5].map((p) =>
        `<label><input type="radio" name="puan" value="${p}" aria-label="${p} yıldız" ${String(b?.puan) === String(p) ? 'checked' : ''}><span aria-hidden="true">★</span></label>`).join('')}
        <button type="button" class="kucuk" id="puan-sil">Puanı sil</button></div></fieldset>
      <fieldset><legend>Cilt rengi</legend>
        <div class="renk-secici">${RENKLER.map((r) =>
        `<label style="margin:0"><input type="radio" name="renk" value="${r}" ${r === renk ? 'checked' : ''}><span style="background:${r}"></span></label>`).join('')}</div></fieldset>
      <button class="dugme tam" type="submit">${b ? 'Kaydet' : 'Rafa koy'}</button>
    </form>`;
  const f = el.querySelector('#kitap-form');
  const secili = (ad) => f.querySelector(`input[name=${ad}]:checked`)?.value || '';
  const onizle = () => {
    el.querySelector('#onizleme').innerHTML = kucukKitap({ baslik: f.baslik.value.trim() || 'Kitabın adı', yazar: f.yazar.value.trim(), sayfa: f.sayfa.value, renk: secili('renk') || renk }, 92, 138);
  };
  const alanlar = () => f.querySelectorAll('[data-durum]').forEach((x) => { x.hidden = x.dataset.durum !== f.durum.value; });
  f.addEventListener('input', onizle);
  f.durum.addEventListener('change', () => {
    if (f.durum.value === 'okudum' && !f.bitis.value) f.bitis.value = bugun();
    alanlar();
  });
  el.querySelector('#puan-sil').addEventListener('click', () => f.querySelectorAll('input[name=puan]').forEach((x) => { x.checked = false; }));
  onizle();
  alanlar();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = { ...formVerisi(f), renk: secili('renk') || renk, puan: secili('puan') };
    depo.kaydet('kitaplar', { ...(b || { notlar: [] }), ...v });
    if (b) { location.hash = '#/kitap/' + b.id; return; }
    kitapKondu(depo.oku().kitaplar.at(-1).id);
    location.hash = '#/kitaplik';
    bildir(v.durum === 'okuyacagim' ? 'Okuyacağım rafına kondu.' : v.durum === 'okudum' && !v.bitis.startsWith(yil) ? 'Daha önce okuduklarının yanına kondu.' : 'Kitap rafa kondu.');
  });
}

export function detay(el, id) {
  const b = depo.bul('kitaplar', id);
  if (!b) { location.hash = '#/kitaplik'; return; }
  const notlar = b.notlar || [];
  const sonAlinti = notlar.filter((n) => n.alinti).at(-1);
  const yuzde = yuzdeOku(b);
  el.innerHTML = `
    <a class="geri" href="#/kitaplik">‹ Kitaplık</a>
    ${buyukKitap(b, sonAlinti ? `“${esc(sonAlinti.metin.slice(0, 150))}${sonAlinti.metin.length > 150 ? '…' : ''}”` : 'Altını çizdiğin ilk cümle burada duracak.')}
    <div class="kitap-kunye">
      <h1 style="margin:0">${esc(b.baslik)}</h1>
      <div class="soluk">${esc(b.yazar)}</div>
      <span class="etiket">${DURUMLAR[b.durum] || ''}</span>
      ${b.puan ? `<span class="yildiz" aria-label="${esc(b.puan)} yıldız">${'★'.repeat(Math.min(5, Math.max(0, Math.round(Number(b.puan)) || 0)))}</span>` : ''}
      ${b.bitis && b.durum === 'okudum' ? `<div class="kucuk soluk">${tarihYaz(b.bitis)}</div>` : ''}
    </div>
    ${b.durum === 'okuyorum' ? `<form class="kart" id="sayfa-form">
      <div class="satir" style="align-items:flex-end"><label class="genis" style="margin:0">Kaçıncı sayfadasın?
        <input name="okunan" inputmode="numeric" value="${esc(b.okunan)}" placeholder="${Number(b.sayfa) ? 'Toplam ' + Number(b.sayfa) : 'Sayfa'}"></label>
        <button class="dugme" type="submit">İşaretle</button></div>
      ${yuzde !== null ? `<div class="ilerleme" role="progressbar" aria-valuenow="${yuzde}" aria-valuemin="0" aria-valuemax="100" aria-label="Okuma ilerlemesi"><i style="width:${yuzde}%"></i></div><div class="kucuk soluk" style="margin-top:.3rem">%${yuzde} bitti</div>` : ''}
    </form>` : ''}

    <h2>Notlar ve alıntılar</h2>
    <form class="kart" id="not-form">
      <label>Yeni not<textarea name="metin" required placeholder="Altını çizdiğin cümle ya da aklına gelen düşünce"></textarea></label>
      <label class="onay"><input type="checkbox" name="alinti"> Bu bir alıntı</label>
      <label>Sayfa<input name="sayfa" inputmode="numeric" style="max-width:8rem"></label>
      <button class="dugme" type="submit">Ekle</button>
    </form>
    ${notlar.slice().reverse().map((n) => `
      <div class="kart">
        ${n.alinti ? `<p class="alinti">“${esc(n.metin)}”</p>` : `<p style="margin:0;white-space:pre-wrap">${esc(n.metin)}</p>`}
        <div class="satir kucuk soluk" style="margin-top:.4rem">
          <span class="genis">${n.sayfa ? 's. ' + esc(n.sayfa) + ' · ' : ''}${tarihYaz(n.tarih)}</span>
          <button class="dugme ikincil kucuk-dugme" data-kart="${n.id}" aria-label="Görsel kart olarak paylaş">${ikon('resim')}</button>
          <button class="dugme ikincil kucuk-dugme" data-paylas="${n.id}">Paylaş</button>
          <button class="dugme tehlike kucuk-dugme" data-sil="${n.id}" aria-label="Notu sil">✕</button>
        </div>
      </div>`).join('')}
    ${b.durum !== 'okudum' && Number(b.sayfa) ? `<a class="ekle-dugme" href="#/hesapla/okuma/${b.id}">${ikon('takvim')}<span>Bu kitap ne zaman biter?</span></a>` : ''}
    <div class="dugmeler">
      <a class="dugme ikincil" href="#/kitap-duzenle/${b.id}">Düzenle</a>
      <button class="dugme tehlike" id="kitap-sil">Kitabı sil</button>
    </div>`;

  kitapBagla(el);
  el.querySelector('#sayfa-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const okunan = Math.max(0, parseInt(formVerisi(e.target).okunan, 10) || 0);
    const bitti = Number(b.sayfa) && okunan >= Number(b.sayfa) && confirm('Son sayfaya geldin. Kitap bitti olarak işaretlensin mi?');
    depo.kaydet('kitaplar', { ...b, okunan: String(okunan), ...(bitti ? { durum: 'okudum', bitis: bugun() } : {}) });
    detay(el, id);
    bildir(bitti ? 'Kitap bitti, rafa kalktı.' : 'Kaldığın sayfa kaydedildi.');
  });
  el.querySelector('#not-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = formVerisi(e.target);
    b.notlar = [...notlar, { ...v, id: depo.yeniId(), tarih: bugun() }];
    depo.kaydet('kitaplar', b);
    detay(el, id);
    bildir('Not eklendi.');
  });
  el.querySelectorAll('[data-sil]').forEach((d) => d.addEventListener('click', () => {
    if (!confirm('Bu not silinsin mi?')) return;
    b.notlar = notlar.filter((n) => n.id !== d.dataset.sil);
    depo.kaydet('kitaplar', b);
    detay(el, id);
  }));
  el.querySelectorAll('[data-paylas]').forEach((d) => d.addEventListener('click', () => {
    const n = notlar.find((x) => x.id === d.dataset.paylas);
    const metin = n.alinti ? `“${n.metin}”\n— ${b.yazar ? b.yazar + ', ' : ''}${b.baslik}${n.sayfa ? ', s. ' + n.sayfa : ''}` : `${n.metin}\n(${b.baslik} okurken)`;
    paylas({ baslik: b.baslik, metin });
  }));
  el.querySelectorAll('[data-kart]').forEach((d) => d.addEventListener('click', () => {
    const n = notlar.find((x) => x.id === d.dataset.kart);
    kartPaylas({ metin: n.metin, alinti: !!n.alinti, alt: `${b.yazar ? b.yazar + ', ' : ''}${b.baslik}${n.sayfa ? ', s. ' + n.sayfa : ''}` });
  }));
  el.querySelector('#kitap-sil').addEventListener('click', () => {
    if (confirm(`"${b.baslik}" ve notları silinsin mi? Geri alınamaz.`)) {
      depo.sil('kitaplar', b.id);
      location.hash = '#/kitaplik';
    }
  });
}
