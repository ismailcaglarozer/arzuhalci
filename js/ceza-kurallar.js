// Ceza ve yargılama süreleri: saf fonksiyonlar. Metinler: docs/mevzuat (tck, cmk, infaz, hmk, iyuk, iik).
import { ayEkle, yilEkle, gunEkle, gunFarki, isGununeKaydir } from './kurallar.js';

// 30 günlük ay, 12 aylık yıl üzerinden sade gösterim (TCK m.61/6: ay otuz gündür, günün artığı hesaba katılmaz).
export const sureAc = (g) => ({ yil: Math.floor(g / 360), ay: Math.floor(g % 360 / 30), gun: g % 30 });
export const sureKapa = ({ yil = 0, ay = 0, gun = 0 }) => (Number(yil) || 0) * 360 + (Number(ay) || 0) * 30 + (Number(gun) || 0);
export const sureYaz = ({ yil, ay, gun }) => [yil && `${yil} yıl`, ay && `${ay} ay`, gun && `${gun} gün`].filter(Boolean).join(' ') || '0 gün';

// Temel cezaya sırayla artırım/indirim uygular. adimlar: [{ islem: 'artir'|'indir', oran: '1/6', neden }]
export function cezaHesapla(temel, adimlar) {
  let g = sureKapa(temel);
  if (!g) return { hata: 'Temel cezayı yaz.' };
  const sonuc = [];
  for (const a of adimlar.filter((x) => String(x.oran || '').trim())) {
    const m = String(a.oran).trim().match(/^(\d+)\s*\/\s*(\d+)$/), pay = m && Number(m[1]), payda = m && Number(m[2]);
    if (!m || !payda || (a.islem !== 'artir' && pay > payda)) return { hata: `"${a.oran}" oranını anlayamadım. Kesir olarak yaz: 1/6` };
    g = Math.floor(g * (payda + (a.islem === 'artir' ? pay : -pay)) / payda);
    sonuc.push({ ...a, sonra: sureAc(g) });
  }
  const sinir = g > 30 * 360; // m.61/7
  return { adimlar: sonuc, sonuc: sureAc(sinir ? 30 * 360 : g), sinir };
}

// TCK m.66 (dava) ve m.68 (ceza). ust: yıl | 'muebbet' | 'agir'. yas: 'yetiskin' | '15-18' | '12-15'
const YAS_PAYI = { yetiskin: 1, '15-18': 2 / 3, '12-15': 1 / 2 };
const ayOlarak = (yil, yas) => Math.round(yil * 12 * YAS_PAYI[yas]);
export function davaZamanasimi(ust, yas, sucTarihi) {
  const yil = ust === 'agir' ? 30 : ust === 'muebbet' ? 25 : ust >= 20 ? 20 : ust > 5 ? 15 : 8;
  const ay = ayOlarak(yil, yas);
  // m.67/4: kesilme hâlinde süre en fazla yarısı kadar uzar.
  return { ay, son: ayEkle(sucTarihi, ay), uzamisAy: ay * 1.5, uzamisSon: ayEkle(sucTarihi, Math.round(ay * 1.5)) };
}
export function cezaZamanasimi(ceza, yas, kesinlesme) {
  const yil = ceza === 'agir' ? 40 : ceza === 'muebbet' ? 30 : ceza >= 20 ? 24 : ceza > 5 ? 20 : 10;
  const ay = ayOlarak(yil, yas);
  return { ay, son: ayEkle(kesinlesme, ay) };
}

// TCK m.73: öğrenmeden itibaren 6 ay; hakarette fiilden itibaren en çok 2 yıl. Tatile göre kaydırılmaz: erken göstermek güvenlidir.
export function sikayetSonGun(ogrenme, fiil, hakaret) {
  const alti = ayEkle(ogrenme, 6), iki = hakaret && fiil ? yilEkle(fiil, 2) : null;
  return { son: iki && iki < alti ? iki : alti, ikiYil: !!iki && iki < alti };
}

// CGTİHK m.107, 108: koşullu salıverilme. Denetimli serbestlik bilerek hesaplanmaz (suç tarihine ve kurum durumuna bağlı).
export function kosulluSaliverme(ceza, oran, giris, mahsup = 0) {
  const bihakkin = gunEkle(ayEkle(giris, (Number(ceza.yil) || 0) * 12 + (Number(ceza.ay) || 0)), Number(ceza.gun) || 0);
  const toplam = gunFarki(giris, bihakkin);
  if (toplam <= 0) return { hata: 'Ceza süresini yaz.' };
  const [p, q] = oran.split('/').map(Number), gereken = Math.ceil(toplam * p / q);
  return { toplam, gereken, kosullu: gunEkle(giris, Math.max(0, gereken - mahsup)), bihakkin: gunEkle(giris, Math.max(0, toplam - mahsup)) };
}

// Sonuç cezanın süresine göre hangi kurumlar gündeme gelebilir? Karar hâkimindir.
export function cezaSecenekleri(ceza, { yas = 'yetiskin', kasitli = false, ucAy = false } = {}) {
  const g = sureKapa(ceza), sinir = yas === 'yetiskin' ? 2 : 3;
  return {
    secenek: g <= 360, // TCK m.49/2, 50
    hagb: g <= 720 && !kasitli, hagbNeden: g > 720 ? 'sure' : kasitli ? 'gecmis' : '', // CMK m.231/5-6
    erteleme: g <= sinir * 360 && !ucAy, ertelemeNeden: g > sinir * 360 ? 'sure' : ucAy ? 'gecmis' : '', sinir, // TCK m.51/1
  };
}

// Karar ya da evrak eline geçti: son gün. [ad, miktar, birim, dayanak, nereye]
export const BASVURULAR = {
  'ceza-istinaf': ['Ceza davasında istinaf', 2, 'hafta', 'CMK m.273', 'Hükmü veren mahkemeye dilekçe ya da zabıt kâtibine beyan. Süre, gerekçeli hükmün tebliğinden başlar.'],
  'ceza-temyiz': ['Ceza davasında temyiz', 2, 'hafta', 'CMK m.291', 'Hükmü veren mahkemeye. Her karar temyiz edilemez; kararın sonunda yazar.'],
  'ceza-itiraz': ['Hâkim kararına itiraz (tutuklama, HAGB gibi)', 2, 'hafta', 'CMK m.268', 'Kararı veren mercie dilekçe. Süre, kararı öğrendiğin günden başlar.'],
  kyok: ['Takipsizlik kararına itiraz (mağdursan)', 2, 'hafta', 'CMK m.173', 'Ağır ceza mahkemesinin bulunduğu yerdeki sulh ceza hâkimliğine.'],
  'hukuk-istinaf': ['Hukuk davasında istinaf', 2, 'hafta', 'HMK m.345', 'Özel kanunlarda farklı süre olabilir; kararın sonuna bak.'],
  'hukuk-temyiz': ['Hukuk davasında temyiz', 2, 'hafta', 'HMK m.361', 'Her karar temyiz edilemez; kararın sonuna bak.'],
  'icra-itiraz': ['İcra ödeme emrine itiraz', 7, 'gun', 'İİK m.62', 'İcra dairesine dilekçeyle ya da sözlü. Süre geçerse takip kesinleşir.'],
  kambiyo: ['Senet, çek takibinde itiraz ve şikâyet', 5, 'gun', 'İİK m.168', 'İcra mahkemesine. Yalnız “kambiyo senetlerine özgü” ödeme emri için.'],
  'idari-dava': ['İdari işleme karşı dava', 60, 'gun', 'İYUK m.7', 'Özel kanunlarda daha kısa süre olabilir (sınav, ihale, imar gibi). Kararın altındaki süreye bak.'],
  'vergi-dava': ['Vergi mahkemesinde dava', 30, 'gun', 'İYUK m.7', 'Vergi, harç ve bunların cezaları için.'],
  'idari-istinaf': ['İdari davada istinaf', 30, 'gun', 'İYUK m.45', 'Bölge idare mahkemesine. Küçük tutarlı bazı kararlar kesindir.'],
  hakem: ['Tüketici hakem heyeti kararına itiraz', 2, 'hafta', '6502 s.K. m.70', 'Tüketici mahkemesine.'],
  'idari-ceza': ['İdari para cezasına itiraz', 15, 'gun', 'Kabahatler K. m.27', 'Sulh ceza hâkimliğine.'],
};
export function basvuruSonGun(tur, teblig) {
  const [, miktar, birim] = BASVURULAR[tur], ham = gunEkle(teblig, birim === 'hafta' ? miktar * 7 : miktar);
  const son = isGununeKaydir(ham), ag = ham.slice(5);
  return { son, ham, adliTatil: ag >= '07-20' && ag <= '08-31' };
}
