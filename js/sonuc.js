// Araç sonuçlarının ortak parçaları
import { esc, tarihYaz, bugun } from './ortak.js';
import { takvimYapragi } from './gorsel3d.js';

export const say = (x, hane = 2) => Number(x).toLocaleString('tr-TR', { maximumFractionDigits: hane });
export const kutu = (ust, buyuk, alt = '', kotu = false) => `<div class="sonuc ${kotu ? 'uyari' : ''}"><div class="kucuk">${ust}</div><div class="buyuk" data-say>${buyuk}</div>${alt ? `<div class="kucuk">${alt}</div>` : ''}</div>`;
export const uyari = (baslik, alt = '') => `<div class="sonuc uyari"><strong>${esc(baslik)}</strong>${alt ? `<p class="kucuk" style="margin:.3rem 0 0">${alt}</p>` : ''}</div>`;
// Takvim yaprağıyla gösterilen gün. sonGun: geçmişse uyarı rengi alır.
export const gunKutusu = (tarih, ust, alt = '', { bas = null, sonGun = false } = {}) => {
  const gecti = sonGun && tarih < bugun();
  return `<div class="sonuc takvimli ${gecti ? 'uyari' : ''}">${takvimYapragi(tarih, bas)}<div><div class="kucuk">${ust}</div><div class="buyuk">${tarihYaz(tarih)}</div><div class="kucuk">${gecti ? 'Bu tarih geçmiş. ' : ''}${alt}</div></div></div>`;
};
// [ad, değer] ikilileri; ad kullanıcıdan gelebilir
export const satirlar = (s) => `<div class="kart dokum">${s.map(([a, d]) => `<div><span>${esc(a)}</span><strong>${d}</strong></div>`).join('')}</div>`;
export const maddeler = (baslik, l, dayanak = '') => `<div class="kart kucuk"><strong>${baslik}</strong><ul class="bilgi-listesi">${l.map((x) => `<li>${x}</li>`).join('')}</ul>${dayanak ? `<p class="soluk" style="margin:.5rem 0 0">Dayanak: ${dayanak}</p>` : ''}</div>`;
