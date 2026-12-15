// Hukuk kuralları: saf fonksiyonlar (ekrana dokunmaz). Testleri: test/kurallar.test.js
// Tarihler 'YYYY-MM-DD' metni olarak girer ve çıkar (saat dilimi kaymasını önlemek için UTC ile hesaplanır).

import { SABITLER, SABIT_TATILLER, DINI_BAYRAMLAR, kidemTavaniBul } from './sabitler.js';

// ---------- Tarih yardımcıları ----------
export function tarih(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function metin(dt) {
  return dt.toISOString().slice(0, 10);
}
export function gunEkle(s, n) {
  const dt = tarih(s);
  dt.setUTCDate(dt.getUTCDate() + n);
  return metin(dt);
}
export function ayEkle(s, n) {
  const dt = tarih(s);
  const gun = dt.getUTCDate();
  dt.setUTCDate(1);
  dt.setUTCMonth(dt.getUTCMonth() + n);
  // Ay sonu taşmasını önle (31 Ocak + 1 ay = 28/29 Şubat)
  const sonGun = new Date(Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth() + 1, 0)).getUTCDate();
  dt.setUTCDate(Math.min(gun, sonGun));
  return metin(dt);
}
export function yilEkle(s, n) {
  return ayEkle(s, n * 12);
}
export function gunFarki(a, b) {
  return Math.round((tarih(b) - tarih(a)) / 86400000);
}
export function tatilMi(s) {
  const dt = tarih(s);
  const hg = dt.getUTCDay();
  if (hg === 0 || hg === 6) return true;
  return SABIT_TATILLER.includes(s.slice(5)) || DINI_BAYRAMLAR.includes(s);
}
// Sürenin son günü tatile denk gelirse ilk iş gününe kayar (HMK m.93, TBK m.93 mantığı).
export function isGununeKaydir(s) {
  let t = s;
  while (tatilMi(t)) t = gunEkle(t, 1);
  return t;
}

// Tam yıl / ay / gün farkı (kıdem hesabı için)
export function sureParcala(bas, son) {
  const a = tarih(bas), b = tarih(son);
  let yil = b.getUTCFullYear() - a.getUTCFullYear();
  let ay = b.getUTCMonth() - a.getUTCMonth();
  let gun = b.getUTCDate() - a.getUTCDate();
  if (gun < 0) {
    ay -= 1;
    gun += new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), 0)).getUTCDate();
  }
  if (ay < 0) { yil -= 1; ay += 12; }
  return { yil, ay, gun };
}

// ---------- Genel süre hesaplayıcı ----------
// birim: 'gun' | 'hafta' | 'ay' | 'yil'
export function sureSonu(baslangic, miktar, birim, kaydir = true) {
  let son;
  if (birim === 'gun') son = gunEkle(baslangic, miktar);
  else if (birim === 'hafta') son = gunEkle(baslangic, miktar * 7);
  else if (birim === 'ay') son = ayEkle(baslangic, miktar);
  else son = yilEkle(baslangic, miktar);
  return kaydir ? isGununeKaydir(son) : son;
}

// ---------- Tüketici ----------
// Mesafeli satışta cayma: malın teslimden itibaren 14 gün (6502 s. TKHK m.48, Mesafeli Söz. Yön. m.9).
export function caymaSonGun(teslim) {
  return gunEkle(teslim, 14);
}
// Garanti en az 2 yıl (TKHK m.56). Ayıplı mal zamanaşımı da teslimden itibaren 2 yıl (TKHK m.12).
export function garantiBitis(teslim, yil = 2) {
  return yilEkle(teslim, yil);
}
export function hakemHeyetiMi(tutar) {
  return tutar < SABITLER.hakemHeyetiSiniri;
}

// ---------- Kira ----------
// Konut kirasında artış, önceki kira yılının 12 aylık TÜFE ortalamasını geçemez (TBK m.344).
export function kiraArtisi(mevcutKira, oranYuzde) {
  const yeni = mevcutKira * (1 + oranYuzde / 100);
  return { yeniKira: yuvarla(yeni), artis: yuvarla(yeni - mevcutKira) };
}
// Bugünden sonraki ilk kira yılı başlangıcı (sözleşme yıldönümü).
export function sonrakiKiraYili(baslangic, bugun) {
  let n = 1;
  let t = yilEkle(baslangic, n);
  while (t <= bugun) { n += 1; t = yilEkle(baslangic, n); }
  return t;
}
// Kiracı belirli süreli sözleşmeyi bitirmek isterse sürenin bitiminden en az 15 gün önce bildirmeli (TBK m.347).
export function kiraciBildirimSonGun(sozlesmeBitis) {
  return gunEkle(sozlesmeBitis, -15);
}
// Güvence bedeli (depozito) en fazla 3 aylık kira (TBK m.342).
export function depozitoKontrol(depozito, aylikKira) {
  const azami = aylikKira * 3;
  return { azami, fazla: depozito > azami, fark: yuvarla(Math.max(0, depozito - azami)) };
}

// ---------- İş ----------
// Kıdem tazminatı: en az 1 yıl çalışma; her tam yıl için 30 günlük giydirilmiş brüt ücret; tavan uygulanır.
export function kidemTazminati(giris, cikis, brutUcret, tavan = kidemTavaniBul(cikis).tutar) {
  const s = sureParcala(giris, cikis);
  if (s.yil < 1) return { hakVar: false, sure: s, brut: 0, damga: 0, net: 0, tavanUygulandi: false };
  const esas = Math.min(brutUcret, tavan);
  const brut = esas * s.yil + (esas / 12) * s.ay + (esas / 365) * s.gun;
  const damga = brut * SABITLER.damgaVergisi;
  return {
    hakVar: true, sure: s, esas,
    brut: yuvarla(brut), damga: yuvarla(damga), net: yuvarla(brut - damga),
    tavanUygulandi: brutUcret > tavan,
  };
}
// İhbar süreleri (İş K. m.17): <6 ay 2 hf, 6 ay–1,5 yıl 4 hf, 1,5–3 yıl 6 hf, 3 yıl+ 8 hf.
export function ihbarSuresiHafta(giris, cikis) {
  const ayToplam = (() => { const s = sureParcala(giris, cikis); return s.yil * 12 + s.ay + s.gun / 31; })();
  // "bir buçuk yıla kadar", "üç yıla kadar" sınırları dahil; "üç yıldan fazla" 8 hafta.
  if (ayToplam < 6) return 2;
  if (ayToplam <= 18) return 4;
  if (ayToplam <= 36) return 6;
  return 8;
}
export function ihbarTazminati(giris, cikis, brutUcret) {
  const hafta = ihbarSuresiHafta(giris, cikis);
  const gunluk = brutUcret / 30;
  return { hafta, gun: hafta * 7, brut: yuvarla(gunluk * hafta * 7) };
}
// Yıllık izin (İş K. m.53): 1–5 yıl 14, 5–15 yıl 20, 15+ yıl 26 gün; 18 yaş altı ve 50 yaş+ en az 20 gün.
export function yillikIzin(giris, dogum, bugun) {
  const kidem = sureParcala(giris, bugun).yil;
  if (kidem < 1) return { gun: 0, kidem, not: 'İzin hakkı 1 yıl çalıştıktan sonra doğar.' };
  // "Beş yıl dahil" 14 gün; beş yıldan fazla on beş yıldan az 20 gün; 15 yıl ve üstü 26 gün.
  let gun = kidem <= 5 ? 14 : kidem < 15 ? 20 : 26;
  let not = '';
  if (dogum) {
    const yas = sureParcala(dogum, bugun).yil;
    // m.53/4: "onsekiz ve daha küçük yaştaki" ve "elli ve daha yukarı yaştaki" işçiler
    if ((yas <= 18 || yas >= 50) && gun < 20) { gun = 20; not = 'Yaşın nedeniyle en az 20 gün.'; }
  }
  return { gun, kidem, not };
}
// Fazla çalışma (İş K. m.41): haftalık 45 saati aşan her saat %50 zamlı ödenir.
export function fazlaMesai(saatlikBrut, haftalikSaat, hafta = 1) {
  const fazlaSaat = Math.max(0, haftalikSaat - 45) * hafta;
  return { fazlaSaat, ucret: yuvarla(fazlaSaat * saatlikBrut * 1.5) };
}
export function saatlikUcret(aylikBrut) {
  // Aylık ücret 30 gün, günlük 7,5 saat (225 saat) üzerinden.
  return aylikBrut / 225;
}

// ---------- İdari ceza / trafik ----------
// Ödeme süresi tebliğden itibaren 1 ay; bu süre içinde ödenirse %25 indirim
// (Kabahatler K. m.17/6, 7417 s.K. ile değişik; KTK m.115). İtiraz 15 gün (m.27/1, sulh ceza hâkimliği).
// Trafik cezasında 1 aydan sonra her ay %5 faiz işler, toplam cezanın iki katını geçemez (KTK m.115).
export function idariCezaTarihleri(teblig, tutar) {
  return {
    // İndirimli ödemede tatil kaydırması yapılmaz: geç gösterilen tarih kullanıcıya para kaybettirir.
    indirimSonGun: ayEkle(teblig, 1),
    itirazSonGun: isGununeKaydir(gunEkle(teblig, 15)),
    indirimliTutar: tutar ? yuvarla(tutar * 0.75) : null,
  };
}

// ---------- İşten çıkarılma ----------
// İşe iade: fesih bildiriminin tebliğinden itibaren 1 ay içinde arabulucuya başvuru (İş K. m.20/1).
// Tatile göre kaydırılmaz: geç gösterilen tarih hak kaybettirebilir.
export function iseIadeSonGun(teblig) {
  return ayEkle(teblig, 1);
}
// m.18/1: "otuz veya daha fazla işçi", "en az altı aylık kıdemi".
export function iseIadeKidemiVar(giris, cikis) {
  const s = sureParcala(giris, cikis);
  return s.yil * 12 + s.ay >= 6;
}
// İşsizlik ödeneği: feshi izleyen günden itibaren 30 gün içinde İŞKUR'a başvuru (4447 m.48).
export function issizlikBasvuruSonGun(cikis) {
  return gunEkle(cikis, 30);
}
// 4447 m.50: son üç yılda 600 gün prim → 180 gün, 900 → 240, 1080 → 300.
export function issizlikSuresi(primGun) {
  return primGun >= 1080 ? 300 : primGun >= 900 ? 240 : primGun >= 600 ? 180 : 0;
}

// ---------- Uçuş (SHY-YOLCU, 10.12.2024 değişikliğiyle) ----------
// mesafe: 'ic' iç hat | 'd1' dış ≤1500 km | 'd2' 1500–3500 km | 'd3' >3500 km
const UCUS_TAZMINAT = { ic: 100, d1: 250, d2: 400, d3: 600 }; // Avro, m.8/1
const UCUS_ESIK = { ic: 2, d1: 2, d2: 3, d3: 4 }; // saat: ikram eşiği m.7/1, yarım tazminat eşiği m.8/3

// olay: 'iptal' | 'gecikme' | 'alinmadi'; sebep: 'havayolu' | 'olaganustu' | 'bilmiyorum'
// gunOnce: iptal kaç gün önce bildirildi ('' = hiç); alternatif: başka uçuş önerildi mi;
// erken: yeni uçuş kaç saat erken kalkıyor; gec: kaç saat geç varıyor; varis/kalkis: gecikme (saat)
export function ucusHakki({ kapsam, olay, mesafe, sebep, gunOnce, alternatif, erken, gec, varis, kalkis }) {
  // m.2: Türk hava yolunun Türkiye'ye/Türkiye'den, yabancı hava yolunun yalnız Türkiye'den uçuşları.
  if (kapsam === 'yabanci-gelis') return { kapsamda: false };
  const sonuc = { kapsamda: true, tutar: UCUS_TAZMINAT[mesafe], yarim: false, durum: 'yok', neden: '' };
  const yarimMi = !!alternatif && gec !== '' && gec !== undefined && Number(gec) <= UCUS_ESIK[mesafe];

  if (olay === 'alinmadi') { // m.5/3: irade dışı kabul edilmeme → m.8, 9, 10
    Object.assign(sonuc, { durum: 'var', neden: 'alinmadi', yarim: yarimMi });
  } else if (olay === 'iptal') { // m.6/2
    const gun = gunOnce === '' || gunOnce === undefined ? 0 : Number(gunOnce);
    const saatVar = !!alternatif && gec !== '' && gec !== undefined;
    const uygun = (e, g) => saatVar && (Number(erken) || 0) <= e && Number(gec) <= g;
    if (gun >= 14) sonuc.neden = 'erken-haber'; // "en az iki hafta öncesinde"
    else if (gun >= 7 ? uygun(2, 4) : uygun(1, 2)) sonuc.neden = 'uygun-alternatif'; // (2) ve (3) numaralı alt bentler
    else if (sebep === 'olaganustu') sonuc.neden = 'olaganustu'; // m.6/4, ispat hava yolunda
    else Object.assign(sonuc, { durum: 'var', neden: 'iptal', yarim: yarimMi });
  } else if (Number(varis) >= 3) { // m.7/3: "teknik ve operasyonel nedenlerle" ve varış "3 saat ve daha fazla"
    if (sebep === 'olaganustu') sonuc.neden = 'olaganustu-gecikme';
    else Object.assign(sonuc, { durum: sebep === 'havayolu' ? 'var' : 'sebebe-bagli', neden: 'gecikme' });
  } else sonuc.neden = 'kisa-gecikme';

  if (sonuc.yarim) sonuc.enAz = sonuc.tutar / 2;
  const k = Number(kalkis) || 0;
  // m.5/3 ve m.6/1: ikram ve seçim hakkı; gecikmede ikram m.7/1, iade 5 saat m.7/1-(3), m.7/3 hâlinde m.9'un tamamı
  sonuc.ikram = olay !== 'gecikme' || k >= UCUS_ESIK[mesafe];
  sonuc.ikramEsik = UCUS_ESIK[mesafe];
  sonuc.secim = olay !== 'gecikme' || sonuc.durum === 'var';
  sonuc.iade = sonuc.secim || k >= 5;
  return sonuc;
}

// ---------- Borç ----------
// Geri ödeme günü kararlaştırılmamışsa ilk istemden başlayarak altı hafta (TBK m.392).
export function oduncIadeGunu(ilkIstem) {
  return gunEkle(ilkIstem, 42);
}

export function yuvarla(x) {
  return Math.round(x * 100) / 100;
}
