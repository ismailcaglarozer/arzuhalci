// Düzenli ödemeler: kira, fatura, abonelik ve taksidin bir aylık satırları ve "Ödedim" düğmesi.
import * as depo from './depo.js';
import { TURLER } from './turler.js';
import { odemeKaydi } from './turler-gunluk.js';
import { esc, bugun, tl, tarihYaz, sayiOku, bildir } from './ortak.js';

// Kira kaydında ödeme günü sorulmaz: sözleşmenin başladığı gün varsayılır ve öyle yazılır.
const gunu = (x) => (x.kayit.tur === 'kira' ? 'Ödeme günü sözleşmende yazar' : tarihYaz(x.tarih));
export const odemeSatirlari = (l) => l.map((x, i) => `<div class="satir odeme-satir"><a class="genis" href="#/kayit/${x.kayit.id}"><strong>${esc(x.kayit.baslik)}</strong><small class="soluk">${TURLER[x.kayit.tur].ad} · ${gunu(x)}</small></a>
  <span class="odeme-tutar">${x.odeme ? tl(x.odeme.tutar) : x.tutar ? tl(x.tutar) : ''}</span>${x.odeme ? `<a class="dugme ikincil kucuk-dugme" href="#/kayit/${x.odeme.id}" aria-label="${esc(x.kayit.baslik)} ödendi, harcamayı aç">✓ Ödendi</a>`
    : `<button type="button" class="dugme kucuk-dugme" data-odedim="${i}" aria-label="${esc(x.kayit.baslik)}, ödedim">Ödedim</button>`}</div>`).join('');

export function odemeleriKur(el, l, yenile) {
  el.querySelectorAll('[data-odedim]').forEach((d) => d.addEventListener('click', () => {
    const x = l[d.dataset.odedim];
    let { tutar } = x;
    // Faturanın tutarı her ay değişir; ötekilerde yalnız tutar hiç yazılmamışsa sorulur.
    if (x.kayit.tur === 'fatura' || !tutar) {
      const y = prompt(`${x.kayit.baslik}: ne kadar ödedin? (TL)`, tutar ? String(tutar).replace('.', ',') : '');
      if (y === null) return;
      tutar = sayiOku(y);
      if (!(Number(tutar) > 0)) { bildir('Tutarı anlayamadım. Örnek: 1.250,50'); return; }
    }
    depo.kaydet('kayitlar', odemeKaydi(x, tutar, bugun()));
    const yer = window.scrollY;
    yenile();
    window.scrollTo(0, yer);
    document.querySelector(`.odeme-satir:nth-of-type(${Number(d.dataset.odedim) + 1}) .dugme`)?.focus({ preventScroll: true });
    bildir('Harcamalarına eklendi.');
  }));
}
