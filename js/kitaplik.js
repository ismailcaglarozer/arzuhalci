// Kitaplık: 3D raf, okuma durumu, notlar ve alıntılar
import * as depo from './depo.js';
import { esc, bugun, formVerisi, bildir, tarihYaz } from './ortak.js';
import { paylas } from './paylas.js';
import { kartPaylas } from './kart.js';

const RENKLER = ['#2f6f5e', '#b23a2e', '#1f4e79', '#8a5a2b', '#5b3f8c', '#c08a1e', '#3d3d3d', '#2a7f9e'];
const DURUMLAR = { okuyorum: 'Okuyorum', okudum: 'Okudum', okuyacagim: 'Okuyacağım' };

function kitapHtml(b) {
  const sayfa = Number(b.sayfa) || 250;
  const kal = Math.max(22, Math.min(56, Math.round(sayfa / 12)));
  const yuk = 140 + ((b.baslik.length * 7) % 40); // raf canlı görünsün diye hafif farklı boylar
  return `<a class="kitap ${b.durum === 'okuyorum' ? 'okunuyor' : ''}" href="#/kitap/${b.id}"
      style="--renk:${esc(b.renk || RENKLER[0])};--kal:${kal}px;--yuk:${yuk}px" title="${esc(b.baslik)} — ${esc(b.yazar)}">
    <span class="sirt">${esc(b.baslik)}</span><span class="kapak"></span>
  </a>`;
}

function rafHtml(etiket, kitaplar) {
  if (!kitaplar.length) return '';
  return `<div class="raf-etiket">${etiket} · ${kitaplar.length}</div>
    <div class="raf-sahne"><div class="raf-arka"><div class="raf">${kitaplar.map(kitapHtml).join('')}</div></div></div>`;
}

export function ana(el) {
  const { kitaplar } = depo.oku();
  const yil = bugun().slice(0, 4);
  const buYil = kitaplar.filter((b) => b.durum === 'okudum' && (b.bitis || '').startsWith(yil));
  const sayfa = buYil.reduce((t, b) => t + (Number(b.sayfa) || 0), 0);
  const grup = (d) => kitaplar.filter((b) => b.durum === d);

  el.innerHTML = `
    <h1>Kitaplığım</h1>
    ${kitaplar.length ? `
      <div class="kart istatistik">
        <div><b>${buYil.length}</b><span class="kucuk soluk">${yil}'te bitti</span></div>
        <div><b>${sayfa.toLocaleString('tr-TR')}</b><span class="kucuk soluk">sayfa</span></div>
        <div><b>${grup('okuyorum').length}</b><span class="kucuk soluk">okunuyor</span></div>
      </div>
      ${rafHtml('Okuyorum', grup('okuyorum'))}
      ${rafHtml('Okudum', grup('okudum'))}
      ${rafHtml('Okuyacağım', grup('okuyacagim'))}` : `
      <div class="kart bos-durum"><div class="buyuk-ikon">📚</div>
        <p>Rafın boş. Okuduğun, okumakta olduğun ya da okumak istediğin bir kitabı ekle; rafa dizilsin.</p></div>`}
    <div style="margin-top:1.2rem"><a class="dugme tam" href="#/kitap-yeni">＋ Kitap ekle</a></div>`;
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
  el.innerHTML = `
    <a class="geri" href="#/kitaplik">‹ Kitaplık</a>
    <div class="satir" style="align-items:flex-end;margin-bottom:1rem">
      <div class="raf-sahne" style="margin:0;padding:0;overflow:visible"><div class="raf" style="min-height:0;padding:0;transform:none">${kitapHtml(b)}</div></div>
      <div class="genis">
        <h1 style="margin:0">${esc(b.baslik)}</h1>
        <div class="soluk">${esc(b.yazar)}</div>
        <span class="etiket">${DURUMLAR[b.durum] || ''}</span>
        ${b.puan ? `<span class="yildiz">${'★'.repeat(b.puan)}</span>` : ''}
        ${b.bitis && b.durum === 'okudum' ? `<div class="kucuk soluk">${tarihYaz(b.bitis)}</div>` : ''}
      </div>
    </div>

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
          <button class="dugme ikincil kucuk-dugme" data-kart="${n.id}" aria-label="Görsel kart olarak paylaş">🖼️</button>
          <button class="dugme ikincil kucuk-dugme" data-paylas="${n.id}">Paylaş</button>
          <button class="dugme tehlike kucuk-dugme" data-sil="${n.id}" aria-label="Notu sil">✕</button>
        </div>
      </div>`).join('')}
    <div class="dugmeler">
      <a class="dugme ikincil" href="#/kitap-duzenle/${b.id}">Düzenle</a>
      <button class="dugme tehlike" id="kitap-sil">Kitabı sil</button>
    </div>`;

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
