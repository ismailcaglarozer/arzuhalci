// Defter: kullanıcının yazıları. Paylaşım cihazdan (telefonun paylaş menüsü).
import * as depo from './depo.js';
import { esc, bugun, formVerisi, tarihYaz, bildir } from './ortak.js';
import { paylas } from './paylas.js';
import { kartPaylas } from './kart.js';
import { ikon } from './ikonlar.js';

const TURLER = { deneme: 'Deneme', siir: 'Şiir', oyku: 'Öykü', gunluk: 'Günlük', inceleme: 'İnceleme' };

export function ana(el, filtre) {
  const { yazilar } = depo.oku();
  const liste = yazilar.filter((y) => !filtre || y.tur === filtre).sort((a, b) => (b.guncelleme || '').localeCompare(a.guncelleme || ''));
  el.innerHTML = `
    <a class="geri" href="#/kayitlar">‹ Kayıtlar</a>
    <h1>Defterim</h1>
    <p class="soluk">Yaz, sakla, istediğinde tek dokunuşla paylaş.</p>
    ${yazilar.length ? `<nav class="sekmeler">
      <a href="#/defter" class="${!filtre ? 'aktif' : ''}">Hepsi</a>
      ${Object.entries(TURLER).map(([t, ad]) => `<a href="#/defter/${t}" class="${filtre === t ? 'aktif' : ''}">${ad}</a>`).join('')}
    </nav>` : ''}
    ${liste.map((y) => `
      <a class="kart kart-baglanti" href="#/yazi/${y.id}">
        <strong style="font-family:var(--baslik-font);font-size:1.1rem">${esc(y.baslik || 'Adsız')}</strong>
        <div class="kucuk soluk">${TURLER[y.tur] || ''} · ${tarihYaz((y.guncelleme || '').slice(0, 10))}</div>
        <p class="kucuk" style="margin:.4rem 0 0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${esc(y.metin)}</p>
      </a>`).join('') || `<div class="kart bos-durum"><div class="buyuk-ikon">${ikon('defter')}</div><p>${filtre ? 'Bu türde yazı yok.' : 'Defterin boş. İlk satırı yaz.'}</p></div>`}
    <a class="dugme tam" href="#/yazi-yeni">＋ Yeni yazı</a>`;
}

export function duzenle(el, id) {
  const y = id ? depo.bul('yazilar', id) : null;
  el.innerHTML = `
    <a class="geri" href="#/defter">‹ Defter</a>
    <form id="yazi-form">
      <label>Başlık<input name="baslik" value="${esc(y?.baslik)}" placeholder="Adsız"></label>
      <label>Tür<select name="tur">${Object.entries(TURLER).map(([t, ad]) =>
        `<option value="${t}" ${(y?.tur || 'deneme') === t ? 'selected' : ''}>${ad}</option>`).join('')}</select></label>
      <label>Yazı<textarea name="metin" required style="min-height:50vh;font-family:var(--baslik-font);font-size:1.05rem;line-height:1.7">${esc(y?.metin)}</textarea></label>
      <div class="kucuk soluk" id="sayac"></div>
      <div class="dugmeler">
        <button class="dugme" type="submit">Kaydet</button>
        ${y ? `<button class="dugme ikincil" type="button" id="paylas">Paylaş</button>
               <button class="dugme ikincil" type="button" id="kart">${ikon('resim')} Görsel kart</button>
               <button class="dugme tehlike" type="button" id="sil">Sil</button>` : ''}
      </div>
    </form>`;
  const f = el.querySelector('#yazi-form');
  const say = () => {
    const kelime = (f.metin.value.trim().match(/\S+/g) || []).length;
    el.querySelector('#sayac').textContent = `${kelime} kelime · yaklaşık ${Math.max(1, Math.round(kelime / 200))} dk okuma`;
  };
  f.metin.addEventListener('input', say);
  say();
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = { ...(y || {}), ...formVerisi(f), guncelleme: new Date().toISOString() };
    depo.kaydet('yazilar', v);
    bildir('Kaydedildi.');
    location.hash = '#/yazi/' + (y ? y.id : depo.oku().yazilar.at(-1).id);
  });
  el.querySelector('#paylas')?.addEventListener('click', () =>
    paylas({ baslik: f.baslik.value, metin: `${f.baslik.value ? f.baslik.value + '\n\n' : ''}${f.metin.value}` }));
  el.querySelector('#kart')?.addEventListener('click', () =>
    kartPaylas({ metin: f.metin.value, alt: f.baslik.value || '' }));
  el.querySelector('#sil')?.addEventListener('click', () => {
    if (confirm('Bu yazı silinsin mi? Geri alınamaz.')) { depo.sil('yazilar', y.id); location.hash = '#/defter'; }
  });
}
