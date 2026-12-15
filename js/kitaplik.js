// Kitaplık: 3D raf, okuma durumu, notlar ve alıntılar
import * as depo from './depo.js';
import { esc, bugun, formVerisi, bildir, tarihYaz } from './ortak.js';
import { paylas } from './paylas.js';
import { kartPaylas } from './kart.js';
import { arsivSekmeleri } from './film.js';
import { ikon } from './ikonlar.js';
import { hedefHtml, hedefBagla } from './yil-ekran.js';
import { RENKLER, raflaraBol, rafKitabi, rafBagla, buyukKitap, kitapBagla } from './kitap3d.js';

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
  const grup = (d) => kitaplar.filter((b) => b.durum === d);
  const genislik = Math.min(608, el.clientWidth - 32) - 24; // raf içi boşluk

  el.innerHTML = `
    ${arsivSekmeleri('kitap')}
    <h1>Kitaplığım</h1>
    ${kitaplar.length ? `
      <div class="kart istatistik">
        <div><b>${buYil.length}</b><span class="kucuk soluk">bu yıl biten</span></div>
        <div><b>${sayfa.toLocaleString('tr-TR')}</b><span class="kucuk soluk">sayfa</span></div>
        <div><b>${grup('okuyorum').length}</b><span class="kucuk soluk">okunuyor</span></div>
      </div>
      ${hedefHtml(yil, buYil.length)}
      ${rafHtml('Okuyorum', grup('okuyorum'), genislik)}
      ${rafHtml('Okudum', grup('okudum'), genislik)}
      ${rafHtml('Okuyacağım', grup('okuyacagim'), genislik)}` : `
      <div class="kart bos-durum"><div class="buyuk-ikon">${ikon('kitap')}</div>
        <p>Rafın boş. Okuduğun, okumakta olduğun ya da okumak istediğin bir kitabı ekle; rafa dizilsin.</p></div>`}
    <div style="margin-top:1.2rem"><a class="dugme tam" href="#/kitap-yeni">＋ Kitap ekle</a></div>`;
  rafBagla(el);
  hedefBagla(el, yil, () => ana(el));
}

export function form(el, id) {
  const b = id ? depo.bul('kitaplar', id) : null;
  const renk = b?.renk || RENKLER[Math.floor(Math.random() * RENKLER.length)];
  el.innerHTML = `
    <a class="geri" href="${b ? '#/kitap/' + b.id : '#/kitaplik'}">‹ Geri</a>
    <h1>${b ? 'Kitabı düzenle' : 'Kitap ekle'}</h1>
    <form class="kart" id="kitap-form">
      <label>Kitabın adı<input name="baslik" required value="${esc(b?.baslik)}"></label>
      <label>Yazar<input name="yazar" value="${esc(b?.yazar)}"></label>
      <label>Durum<select name="durum">${Object.entries(DURUMLAR).map(([d, ad]) =>
        `<option value="${d}" ${(b?.durum || 'okuyorum') === d ? 'selected' : ''}>${ad}</option>`).join('')}</select></label>
      <label>Sayfa sayısı<input name="sayfa" inputmode="numeric" value="${esc(b?.sayfa)}"></label>
      <label>Kaçıncı sayfadasın?<input name="okunan" inputmode="numeric" value="${esc(b?.okunan)}"></label>
      <label>Bitirdiğin tarih<input type="date" name="bitis" value="${esc(b?.bitis)}"></label>
      <label>Puanın<select name="puan"><option value="">—</option>${[5, 4, 3, 2, 1].map((p) =>
        `<option value="${p}" ${String(b?.puan) === String(p) ? 'selected' : ''}>${'★'.repeat(p)}</option>`).join('')}</select></label>
      <fieldset style="border:0;padding:0;margin:0 0 .9rem"><legend class="kucuk" style="font-weight:600">Sırt rengi</legend>
        <div class="renk-secici">${RENKLER.map((r) =>
        `<label style="margin:0"><input type="radio" name="renk" value="${r}" ${r === renk ? 'checked' : ''}><span style="background:${r}"></span></label>`).join('')}</div></fieldset>
      <button class="dugme tam" type="submit">${b ? 'Kaydet' : 'Rafa koy'}</button>
    </form>`;
  const f = el.querySelector('#kitap-form');
  f.durum.addEventListener('change', () => {
    if (f.durum.value === 'okudum' && !f.bitis.value) f.bitis.value = bugun();
  });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = formVerisi(f);
    v.renk = f.querySelector('input[name=renk]:checked')?.value || renk;
    const yeni = { ...(b || { notlar: [] }), ...v };
    depo.kaydet('kitaplar', yeni);
    location.hash = '#/kitap/' + (b ? b.id : depo.oku().kitaplar.at(-1).id);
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
      ${b.puan ? `<span class="yildiz" aria-label="${esc(b.puan)} yıldız">${'★'.repeat(Number(b.puan) || 0)}</span>` : ''}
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
