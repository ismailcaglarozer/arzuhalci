// Şablon ekranı: profil + ek alanlar → canlı önizleme → kopyala / paylaş / yazdır
import { SABLONLAR } from './sablonlar.js';
import * as depo from './depo.js';
import { paylas } from './paylas.js';
import { esc, bugun, formVerisi, alanHtml, bildir } from './ortak.js';

const PROFIL = 'arzuhalci.profil';
const profilOku = () => JSON.parse(localStorage.getItem(PROFIL) || '{}');

function secimHtml(a) {
  return `<label>${esc(a.etiket)}<select name="${a.ad}">${a.secenekler.map((s) => `<option>${esc(s)}</option>`).join('')}</select></label>`;
}

export function goster(el, ad, kayitId) {
  const s = SABLONLAR[ad];
  const r = depo.bul('kayitlar', kayitId);
  if (!s || !r) { location.hash = '#/cuzdan'; return; }
  const p = profilOku();
  el.innerHTML = `
    <a class="geri" href="#/kayit/${r.id}">‹ ${esc(r.baslik)}</a>
    <h1>${esc(s.ad)}</h1>
    <form class="kart" id="sablon-form">
      <label>Adın soyadın<input name="adSoyad" value="${esc(p.adSoyad)}" autocomplete="name"></label>
      <label>Adresin<input name="adres" value="${esc(p.adres)}" autocomplete="street-address"></label>
      <label>Telefon (isteğe bağlı)<input name="telefon" value="${esc(p.telefon)}" autocomplete="tel" inputmode="tel"></label>
      ${(s.ekAlanlar || []).map((a) => (a.tip === 'select' ? secimHtml(a) : alanHtml(a))).join('')}
      <p class="kucuk soluk" style="margin:0">Adın ve adresin bir dahaki şablon için yalnız bu telefonda hatırlanır.</p>
    </form>
    <h2>Önizleme</h2>
    <div class="kart yazi-onizleme" id="onizleme"></div>
    <div class="dugmeler">
      <button class="dugme" id="kopyala">Kopyala / paylaş</button>
      <button class="dugme ikincil" id="yazdir">Yazdır / PDF</button>
    </div>
    <div class="kart kucuk" style="margin-top:1rem"><strong>Nasıl gönderilir?</strong><p style="margin:.3rem 0 0">${esc(s.nasil)}</p></div>
    <p class="uyari-notu">Bu yazı kanundaki genel hakkı kullanmana yardım eden bir şablondur, kişiye özel hukuki görüş değildir. Göndermeden önce bilgilerin doğru olduğunu kontrol et; durumun karışıksa baronun adli yardım bürosuna danış.</p>`;

  const f = el.querySelector('#sablon-form');
  const on = el.querySelector('#onizleme');
  let sonMetin = '';
  const guncelle = () => {
    const v = formVerisi(f);
    const profil = { adSoyad: v.adSoyad, adres: v.adres, telefon: v.telefon };
    localStorage.setItem(PROFIL, JSON.stringify(profil));
    sonMetin = s.metin(r, profil, v, bugun());
    on.textContent = sonMetin;
  };
  f.addEventListener('input', guncelle);
  f.addEventListener('change', guncelle);
  f.addEventListener('submit', (e) => e.preventDefault());
  guncelle();

  el.querySelector('#kopyala').addEventListener('click', async () => {
    if (navigator.share) return paylas({ baslik: s.ad, metin: sonMetin, imzasiz: true });
    try { await navigator.clipboard.writeText(sonMetin); bildir('Kopyalandı.'); } catch { prompt('Kopyala:', sonMetin); }
  });
  el.querySelector('#yazdir').addEventListener('click', () => window.print());
}
