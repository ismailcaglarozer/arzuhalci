// Para hesapları: saf fonksiyonlar. Yıllık rakamlar sabitler.js'te (BORDRO, YASAL_FAIZ).
import { BORDRO, YASAL_FAIZ, SABITLER } from './sabitler.js';
import { gunFarki, yuvarla } from './kurallar.js';

const vergi = (matrah) => {
  let t = 0, alt = 0;
  for (const [ust, oran] of BORDRO.dilimler) { if (matrah > alt) t += (Math.min(matrah, ust) - alt) * oran; alt = ust; }
  return t;
};

// Brütten nete, ay ay. Vergi yıl içinde birikerek artar (GVK m.103); asgari ücrete düşen vergi alınmaz.
export function netMaas(brut) {
  const aylar = [], asgariMatrah = BORDRO.asgariBrut * (1 - BORDRO.sgk - BORDRO.issizlik);
  const kesinti = Math.min(brut, BORDRO.sgkTavan) * (BORDRO.sgk + BORDRO.issizlik), matrah = brut - kesinti;
  const damga = Math.max(0, brut - BORDRO.asgariBrut) * SABITLER.damgaVergisi;
  for (let i = 1; i <= 12; i += 1) {
    const gv = vergi(matrah * i) - vergi(matrah * (i - 1)), istisna = vergi(asgariMatrah * i) - vergi(asgariMatrah * (i - 1));
    const odenen = Math.max(0, gv - istisna);
    aylar.push({ net: yuvarla(brut - kesinti - odenen - damga), vergi: yuvarla(odenen) });
  }
  return { aylar, kesinti: yuvarla(kesinti), damga: yuvarla(damga), yillik: yuvarla(aylar.reduce((t, a) => t + a.net, 0)) };
}

// 4447 m.50: son dört ay ortalama brüt kazancın %40'ı, asgari ücret brütünün %80'ini geçemez; yalnız damga vergisi kesilir.
export function issizlikOdenegi(brut) {
  const tavan = BORDRO.asgariBrut * 0.8, ham = brut * 0.4, tutar = Math.min(ham, tavan);
  return { tutar: yuvarla(tutar), net: yuvarla(tutar * (1 - SABITLER.damgaVergisi)), tavanda: ham > tavan };
}

// 5510 m.18: hastalıkta üçüncü günden başlar, iş kazasında ilk günden; yatarak yarım, ayakta üçte iki.
export function raporParasi(brut, gun, { kaza = false, yatarak = false } = {}) {
  const gunluk = Math.min(brut, BORDRO.sgkTavan) / 30, odenen = Math.max(0, kaza ? gun : gun - 2);
  return { odenen, gunluk: yuvarla(gunluk * (yatarak ? 1 / 2 : 2 / 3)), tutar: yuvarla(gunluk * (yatarak ? 1 / 2 : 2 / 3) * odenen) };
}

// 3095 s.K.: basit faiz, oran değişince dönemlere bölünür. Başlangıç günü sayılır, bitiş günü sayılmaz.
export function yasalFaiz(anapara, bas, son) {
  if (bas < YASAL_FAIZ[0].baslangic) return { hata: 'Bu araç 1 Ocak 2006 ve sonrasını hesaplar.' };
  if (son <= bas) return { hata: 'Bitiş tarihi başlangıçtan sonra olmalı.' };
  const donemler = YASAL_FAIZ.map((d, i) => {
    const a = bas > d.baslangic ? bas : d.baslangic, sonraki = YASAL_FAIZ[i + 1]?.baslangic, b = sonraki && sonraki < son ? sonraki : son;
    const gun = a < b ? gunFarki(a, b) : 0;
    return { oran: d.oran, gun, bas: a, son: b, faiz: yuvarla(anapara * d.oran / 100 * gun / 365) };
  }).filter((d) => d.gun > 0);
  const faiz = yuvarla(donemler.reduce((t, d) => t + d.faiz, 0));
  return { donemler, faiz, toplam: yuvarla(anapara + faiz) };
}

// Eşit taksitli kredi. vergi: faizin üstüne binen KKDF + BSMV payı (0,30 = %15 + %15).
export function krediTaksit(tutar, aylikFaiz, ay, vergiPayi = 0) {
  const r = aylikFaiz / 100 * (1 + vergiPayi), taksit = r ? tutar * r / (1 - (1 + r) ** -ay) : tutar / ay;
  const plan = [];
  let kalan = tutar;
  for (let i = 1; i <= ay; i += 1) { const f = kalan * r; kalan -= taksit - f; plan.push({ no: i, faiz: yuvarla(f), anapara: yuvarla(taksit - f), kalan: yuvarla(Math.max(0, kalan)) }); }
  return { taksit: yuvarla(taksit), toplam: yuvarla(taksit * ay), fark: yuvarla(taksit * ay - tutar), plan };
}

// Taksitli satışın gizli aylık faizi: peşin fiyatı taksitlerin bugünkü değerine eşitleyen oran (%).
export function gizliFaiz(pesin, taksit, ay) {
  if (taksit * ay <= pesin) return 0;
  const deger = (r) => taksit * (1 - (1 + r) ** -ay) / r;
  let alt = 1e-9, ust = 10;
  for (let i = 0; i < 100; i += 1) { const o = (alt + ust) / 2; if (deger(o) > pesin) alt = o; else ust = o; }
  return alt * 100;
}

// Hedefe ulaşmak için ay sonlarında ayrılacak para. getiri: yıllık net yüzde.
export function birikim({ hedef, mevcut = 0, ay, getiri = 0 }) {
  const r = (1 + getiri / 100) ** (1 / 12) - 1, eldeki = mevcut * (1 + r) ** ay, eksik = Math.max(0, hedef - eldeki);
  const aylik = r ? eksik * r / ((1 + r) ** ay - 1) : eksik / ay;
  return { aylik: yuvarla(aylik), kendi: yuvarla(aylik * ay + mevcut), getiri: yuvarla(eksik ? hedef - aylik * ay - mevcut : eldeki - mevcut) };
}

export function kdv(tutar, oran, dahil) {
  const haric = dahil ? tutar / (1 + oran / 100) : tutar;
  return { haric: yuvarla(haric), kdv: yuvarla(haric * oran / 100), dahil: yuvarla(haric * (1 + oran / 100)) };
}
// Zam enflasyonu karşıladı mı?
export function reelDegisim(eski, yeni, enflasyon) {
  const gereken = eski * (1 + enflasyon / 100);
  return { gereken: yuvarla(gereken), fark: yuvarla(yeni - gereken), zam: (yeni / eski - 1) * 100, reel: (yeni / gereken - 1) * 100 };
}
