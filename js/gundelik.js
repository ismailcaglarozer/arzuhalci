// Hukuki olmayan gündelik hesaplar: saf fonksiyonlar. Oranları kullanıcı girer, güncelleme gerektirmez.
import { sayiOku } from './ortak.js';

const EPS = 1e-9; // kayan nokta hatası tam sayıyı bir yukarı/aşağı itmesin

// Finalden en az kaç? Ağırlıklar yüzde; finalin ağırlığı kalan yüzdedir.
export function finalNotu({ vize, vizeOran, ek = 0, ekOran = 0, gecme, baraj = 0 }) {
  const finalOran = 100 - vizeOran - ekOran;
  if (finalOran <= 0) return { hata: 'Ağırlıkların toplamı 100’den küçük olmalı; kalan kısım finalin ağırlığıdır.' };
  const ham = (gecme * 100 - vize * vizeOran - ek * ekOran) / finalOran;
  const gerekli = Math.max(0, baraj, Math.ceil(ham - EPS));
  return { finalOran, gerekli, imkansiz: gerekli > 100, barajBelirledi: baraj > 0 && baraj >= ham };
}

export function devamsizlik({ haftalik, hafta, zorunlu, kacan = 0 }) {
  const toplam = haftalik * hafta;
  const hak = Math.floor(toplam * (100 - zorunlu) / 100 + EPS);
  return { toplam, hak, kalan: hak - kacan };
}

// "Ayşe 1.250,50" satırları → kim kime ne kadar öder (eşit paylaşım). Kuruşla hesaplanır.
export function hesabiBol(metin) {
  const kisiler = new Map();
  for (const satir of metin.split('\n').map((s) => s.trim()).filter(Boolean)) {
    const m = satir.match(/^(.*\D)\s+([\d.,]+)\s*(?:tl|₺)?$/i) || (/\d/.test(satir) ? null : [null, satir, '0']);
    const tutar = m ? sayiOku(m[2]) : '';
    if (!m || tutar === '') return { hata: `Bu satırı anlayamadım: "${satir}". Önce ad, sonra tutar yaz: Ayşe 450` };
    const ad = m[1].trim().replace(/[:=-]+$/, '').trim();
    const anahtar = ad.toLocaleLowerCase('tr');
    const k = kisiler.get(anahtar) || { ad, odedi: 0 };
    k.odedi += Math.round(tutar * 100);
    kisiler.set(anahtar, k);
  }
  const liste = [...kisiler.values()];
  if (liste.length < 2) return { hata: 'En az iki kişi yaz. Hiç ödemeyenin yalnız adını yaz.' };
  const toplam = liste.reduce((t, k) => t + k.odedi, 0);
  const pay = Math.floor(toplam / liste.length), artan = toplam % liste.length;
  const denge = liste.map((k, i) => ({ ad: k.ad, b: k.odedi - pay - (i < artan ? 1 : 0) }));
  const odemeler = [];
  for (;;) {
    const borclu = denge.reduce((a, x) => (x.b < a.b ? x : a));
    const alacakli = denge.reduce((a, x) => (x.b > a.b ? x : a));
    const tutar = Math.min(-borclu.b, alacakli.b);
    if (tutar <= 0) break;
    odemeler.push({ kimden: borclu.ad, kime: alacakli.ad, tutar: tutar / 100 });
    borclu.b += tutar; alacakli.b -= tutar;
  }
  return { toplam: toplam / 100, pay: pay / 100, kisi: liste.length, odemeler, kisiler: liste.map((k) => ({ ad: k.ad, odedi: k.odedi / 100 })) };
}
