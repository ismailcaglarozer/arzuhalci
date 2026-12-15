// Yıl hikâyesi, okuma hedefi ve arama ekranları. Hesaplar: yil.js
import * as depo from './depo.js';
import { esc, bugun, bildir } from './ortak.js';
import { ikon } from './ikonlar.js';
import { TURLER } from './turler.js';
import { afisSvg } from './afis.js';
import { kucukKitap, olculer, RENKLER } from './kitap3d.js';
import { sutunlar, sayarakYaz } from './gorsel3d.js';
import { yilPaylas } from './kart.js';
import { yilim, yillar, hedefDurumu, ara } from './yil.js';

const AY_HARF = ['O', 'Ş', 'M', 'N', 'M', 'H', 'T', 'A', 'E', 'E', 'K', 'A'];
const AY_AD = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];

// ---- Okuma hedefi (kitaplıkta) ----
const hedefOku = (yil) => Number(depo.bul('hedefler', 'h' + yil)?.kitap) || 0;

export function hedefHtml(yil, biten) {
  const h = hedefOku(yil), d = hedefDurumu(biten, h, bugun());
  const ozet = `<a class="dugme ikincil kucuk-dugme" href="#/yil/${yil}">${ikon('yildiz')} ${yil} hikâyem</a>`;
  if (!d) return `<div class="dugmeler" style="margin:0 0 .8rem"><button class="dugme ikincil kucuk-dugme" id="hedef-koy">${ikon('hedef')} Yıllık hedef koy</button>${ozet}</div>`;
  const soz = d.tamam ? 'Hedefine ulaştın.' : d.fark > 0 ? `Takvimin ${d.fark} kitap önündesin.` : d.kalan === 1 ? 'Bir kitap kaldı.' : `${d.kalan} kitap kaldı.`;
  return `<div class="kart"><strong>${yil} hedefin: ${biten} / ${h} kitap</strong>
      <div class="ilerleme" role="progressbar" aria-valuenow="${d.yuzde}" aria-valuemin="0" aria-valuemax="100" aria-label="Okuma hedefi"><i style="width:${d.yuzde}%"></i></div>
      <div class="kucuk soluk" style="margin-top:.35rem">${soz}</div>
    <div class="dugmeler" style="margin-top:.7rem"><button class="dugme ikincil kucuk-dugme" id="hedef-koy">Hedefi değiştir</button>${ozet}</div></div>`;
}

export function hedefBagla(el, yil, yenile) {
  el.querySelector('#hedef-koy')?.addEventListener('click', () => {
    const y = prompt(`${yil} yılında kaç kitap bitirmek istiyorsun? (Hedefi kaldırmak için 0 yaz)`, hedefOku(yil) || 12);
    if (y === null) return;
    const n = Number(y.trim());
    if (!y.trim() || !Number.isInteger(n) || n < 0 || n > 999) { bildir('Hedef için 0 ile 999 arasında bir sayı yaz.'); return; }
    if (n) depo.kaydet('hedefler', { id: 'h' + yil, kitap: String(n) }); else depo.sil('hedefler', 'h' + yil);
    yenile();
  });
}

// ---- Yıl hikâyesi ----
const renkOku = (b) => (/^#[0-9a-f]{6}$/i.test(b.renk) ? b.renk : RENKLER[0]);

function yigin(kitaplar) {
  return `<div class="yigin">${kitaplar.slice(-12).map((b, i) => {
    const o = olculer(b);
    return `<span style="--renk:${renkOku(b)};--y:${Math.round(13 + o.kalinlik * 0.28)}px;--e:${Math.round((o.yukseklik - 138) * 1.2)};--k:${((o.yukseklik * 7 + i * 5) % 17) - 8};--i:${i}">${esc(b.baslik)}</span>`;
  }).join('')}</div>`;
}
const yelpaze = (filmler) => `<div class="yelpaze">${filmler.slice(0, 3).map((f, i, d) => {
  const s = i - (d.length - 1) / 2;
  return `<span class="afis-resim" style="--s:${s};--m:${Math.abs(s)}">${afisSvg(f)}</span>`;
}).join('')}</div>`;

export function hikaye(el, yil) {
  const { kitaplar, filmler } = depo.oku();
  const y = yilim(kitaplar, filmler, yil), digerleri = yillar(kitaplar, filmler);
  const secim = digerleri.length > 1 ? `<nav class="sekmeler" aria-label="Yıllar">${digerleri.map((x) => `<a href="#/yil/${x}" class="${x === yil ? 'aktif' : ''}">${x}</a>`).join('')}</nav>` : '';
  const bas = `<a class="geri" href="#/kitaplik">‹ Arşiv</a><h1>${yil} hikâyem</h1>${secim}`;
  if (!y.toplam && !y.film.bolum) {
    el.innerHTML = `${bas}<div class="kart bos-durum"><div class="buyuk-ikon">${ikon('yildiz')}</div><p>Bu yıl henüz biten kitap, film ya da dizi yok. İlkini bitirince hikâyen burada başlar.</p></div>`;
    return;
  }
  const enCok = Math.max(...y.aylar), enAylar = y.aylar.flatMap((n, i) => (n === enCok ? [AY_AD[i]] : []));
  const sayilar = [y.film.film && `${y.film.film} film`, y.film.dizi && `${y.film.dizi} dizi`];
  const sayfalar = [
    `<p>${yil} yılında</p><div class="h-dev" data-say>${y.toplam || y.film.bolum}</div><h2>${y.toplam ? 'hikâye bitirdin' : 'bölüm izledin'}</h2>
     <p>${[y.kitap.length && `${y.kitap.length} kitap`, ...sayilar].filter(Boolean).join(', ')}</p>`,
    y.kitap.length && `<h2>Üst üste koysan</h2>${yigin(y.kitap)}<p><strong>${y.kitap.length} kitap</strong>${y.sayfa ? `, ${y.sayfa.toLocaleString('tr-TR')} sayfa` : ''}</p>`,
    (y.film.biten.length || y.film.bolum) && `<h2>Ekranın karşısında</h2>${yelpaze(y.film.biten)}<p>${[...sayilar, y.film.bolum && `${y.film.bolum} bölüm`].filter(Boolean).join(', ')}.${y.film.filmSaat ? ` Filmlerde yaklaşık ${y.film.filmSaat} saat.` : ''}</p>`,
    y.toplam > 1 && `<h2>Yılın ritmi</h2>${sutunlar(y.aylar.map((n, i) => ({ ad: AY_HARF[i], deger: n, yazi: n ? String(n) : '', ton: n === enCok ? 'sari' : 'yesil' })), { boy: 130, ince: true })}
     <p>${enAylar.length === 1 ? `En dolu ayın ${enAylar[0]}: ${enCok} hikâye.` : `En dolu aylarında ${enCok} hikâye bitirdin.`}</p>`,
    (y.enIyiKitap || y.enIyiFilm) && `<h2>En sevdiklerin</h2><div class="h-ikili">
      ${y.enIyiKitap ? `<div>${kucukKitap(y.enIyiKitap, 108, 162)}<small>${esc(y.enIyiKitap.baslik)}</small></div>` : ''}
      ${y.enIyiFilm ? `<div><span class="afis-resim">${afisSvg(y.enIyiFilm)}</span><small>${esc(y.enIyiFilm.ad)}</small></div>` : ''}</div>`,
  ].filter(Boolean);
  el.innerHTML = `${bas}
    <div class="hikaye" tabindex="0" role="region" aria-label="${yil} hikâyesi, ${sayfalar.length} sayfa, yana kaydır">${sayfalar.map((s) => `<section class="h-sayfa">${s}</section>`).join('')}</div>
    <div class="noktalar">${sayfalar.map((_, i) => `<button type="button" aria-label="${i + 1}. sayfa"></button>`).join('')}</div>
    <button class="dugme tam" id="yil-paylas">${ikon('resim')} Görsel olarak paylaş</button>`;
  const serit = el.querySelector('.hikaye'), noktalar = [...el.querySelectorAll('.noktalar button')], parca = [...serit.children];
  const gozcu = new IntersectionObserver((girisler) => girisler.forEach((g) => {
    if (!g.isIntersecting) return;
    if (!g.target.classList.contains('gorunur')) { g.target.classList.add('gorunur'); sayarakYaz(g.target); }
    noktalar.forEach((n, i) => (parca[i] === g.target ? n.setAttribute('aria-current', 'true') : n.removeAttribute('aria-current')));
  }), { root: serit, threshold: 0.6 });
  parca.forEach((p) => gozcu.observe(p));
  const hareket = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const git = (i) => serit.scrollTo({ left: i * serit.clientWidth, behavior: hareket });
  noktalar.forEach((n, i) => n.addEventListener('click', () => git(i)));
  // Dokununca sonraki sayfa
  serit.addEventListener('click', () => { const i = Math.round(serit.scrollLeft / serit.clientWidth); if (i < parca.length - 1) git(i + 1); });
  el.querySelector('#yil-paylas').addEventListener('click', () => yilPaylas(y).catch(() => bildir('Görsel hazırlanamadı.')));
}

// ---- Arama ----
const BOLUMLER = { kayit: 'Kayıt', kitap: 'Kitap', film: 'Dizi / film', yazi: 'Yazı' };
const BOLUM_IKON = { kitap: 'kitap', film: 'film', yazi: 'defter' };
let sonSorgu = ''; // sonuçtan geri dönünce arama kaybolmasın

export function arama(el) {
  el.innerHTML = `<h1>Ara</h1><form role="search" class="arama-kutu"><label for="arama" class="gizli-metin">Kayıt, kitap, film ya da yazı ara</label>
    <input id="arama" type="search" autocomplete="off" placeholder="Kitap, replik, kayıt, yazı…" value="${esc(sonSorgu)}">${ikon('ara')}</form>
    <p class="kucuk soluk" id="arama-durum" role="status"></p><div id="arama-sonuc"></div>`;
  const g = el.querySelector('#arama'), k = el.querySelector('#arama-sonuc'), d = el.querySelector('#arama-durum');
  const veri = depo.oku();
  const ciz = () => {
    sonSorgu = g.value;
    const s = ara(veri, g.value);
    d.textContent = g.value.trim() ? (s.length ? `${s.length} sonuç` : 'Bir şey bulunamadı.') : 'Notların ve repliklerin içinde de arar.';
    k.innerHTML = s.slice(0, 60).map((x) => `<a class="kart kart-baglanti" href="${x.yol}"><div class="satir">
      <div class="ikon-kutu">${x.bolum === 'kayit' ? TURLER[x.tur]?.ikon || '' : ikon(BOLUM_IKON[x.bolum])}</div>
      <div class="genis"><strong>${esc(x.ad)}</strong><div class="kucuk soluk tek-satir">${BOLUMLER[x.bolum]}${x.alt ? ' · ' + esc(x.alt) : ''}</div></div></div></a>`).join('');
  };
  g.addEventListener('input', ciz);
  el.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); g.blur(); });
  ciz();
  setTimeout(() => g.focus(), 0); // yönlendirici sayfaya odak verdikten sonra
}
