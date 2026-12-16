// Tek satırdan kayıt: "market 250", "yarın 15:00 dişçi", "20 aralık ceza sınavı", "süt, ekmek, peynir".
// Yalnız kurallarla çalışır, hiçbir şey dışarı gitmez. Sonuç formu doldurur; son sözü kullanıcı söyler.
// Testi: test/hizli.test.js
import { gunEkle, gunFarki } from './kurallar.js';
import { sayiOku } from './ortak.js';
import { sade } from './yil.js';

const AYLAR = ['ocak', 'subat', 'mart', 'nisan', 'mayis', 'haziran', 'temmuz', 'agustos', 'eylul', 'ekim', 'kasim', 'aralik'];
const GUNLER = ['pazartesi', 'sali', 'carsamba', 'persembe', 'cuma', 'cumartesi', 'pazar'];
// Kelime başlangıcına bakılır: "sınavı", "sınavım" da "sinav" sayılır. "=" ile biten tam eşleşir.
const TUR_KELIME = [
  ['sinav', ['sinav', 'vize', 'final', 'butunleme', 'odev', 'yazili', 'quiz']],
  ['dava', ['durusma']],
  ['gun', ['dogum', 'yildonum']],
  ['fatura', ['fatura']],
  ['yolculuk', ['ucus', 'ucak', 'ucag', 'bilet', 'otobus', 'tren=', 'treni']],
  ['randevu', ['randevu', 'disci', 'doktor', 'hastane', 'muayene', 'kuafor', 'berber', 'toplanti', 'gorusme', 'mulakat', 'veteriner']],
];
const KATEGORI_KELIME = [
  ['Fatura', ['fatura', 'elektrik', 'dogalgaz', 'su=', 'internet', 'telefon', 'aidat']],
  ['Market', ['market', 'migros', 'bim=', 'a101', 'sok=', 'carrefour', 'manav', 'kasap', 'firin', 'ekmek', 'bakkal', 'pazar=']],
  ['Yemek', ['yemek', 'kahve', 'cay=', 'doner', 'pizza', 'burger', 'lokanta', 'restoran', 'kafe', 'tatli', 'simit', 'kahvalti']],
  ['Ulaşım', ['taksi', 'otobus', 'metro', 'dolmus', 'benzin', 'mazot', 'yakit', 'otopark', 'kart dolum', 'tramvay']],
  ['Sağlık', ['eczane', 'ilac', 'doktor', 'disci', 'hastane', 'muayene', 'gozluk']],
  ['Giyim', ['ayakkabi', 'pantolon', 'gomlek', 'kazak', 'mont=', 'elbise', 'tisort', 'ceket', 'kiyafet']],
  ['Eğitim', ['kitap', 'kirtasiye', 'kurs', 'defter', 'fotokopi', 'harc=', 'harci']],
  ['Eğlence', ['sinema', 'konser', 'tiyatro', 'oyun', 'netflix', 'spotify', 'mac=']],
  ['Ev', ['kira', 'mobilya', 'temizlik', 'deterjan', 'tamir', 'esya']],
  ['Seyahat', ['ucak', 'ucus', 'bilet', 'otel', 'tren=']],
];
const CESIT = [['vize', 'Vize'], ['final', 'Final'], ['butunleme', 'Bütünleme'], ['odev', 'Ödev teslimi'], ['yazili', 'Yazılı']];
const uyar = (s, k) => (k.endsWith('=') ? s === k.slice(0, -1) : s.startsWith(k));
const esle = (tablo, kelimeler) => tablo.find(([, l]) => kelimeler.some((s) => l.some((k) => uyar(s, k))))?.[0];
const iki = (n) => String(n).padStart(2, '0');
const tarihYap = (y, a, g) => { const d = new Date(Date.UTC(y, a - 1, g)); return d.getUTCMonth() === a - 1 && d.getUTCDate() === g ? `${y}-${iki(a)}-${iki(g)}` : ''; };
const buyut = (s) => s.charAt(0).toLocaleUpperCase('tr') + s.slice(1);

export function cozumle(yazi, bugun) {
  const ham = String(yazi).trim();
  if (!ham) return null;
  // Rakamsız, virgüllü sıralama: liste
  const parcalar = ham.split(/[,\n]/).map((x) => x.trim()).filter(Boolean);
  if (parcalar.length >= 3 && !/\d{1,2}:\d{2}/.test(ham)) return { tur: 'liste', alanlar: { baslik: 'Liste', maddeler: parcalar.map(buyut).join('\n') } };

  // Her kelime: yazıldığı hâli (o), sadeleşmişi (s), kullanıldı mı (x). Sayıların kesme ekleri atılır: 15:00'te
  const k = ham.split(/\s+/).map((o) => { const t = /^\d/.test(o) ? o.replace(/['’].*$/, '') : o; return { o, s: sade(t).replace(/[.,;!?]+$/, ''), x: false }; });
  const al = (...i) => i.forEach((n) => { if (k[n]) k[n].x = true; });
  const yil = Number(bugun.slice(0, 4)), haftaGunu = (new Date(bugun + 'T12:00Z').getUTCDay() + 6) % 7;
  let tarih = '', saat = '', tutar = '', yilsiz = false, gunAdi = false;

  k.forEach(({ s }, i) => {
    const onceki = k[i - 1]?.s, sonraki = k[i + 1]?.s || '', sonra2 = k[i + 2]?.s || '';
    let m;
    if (!saat && (m = s.match(/^(\d{1,2})([:.])(\d{2})$/)) && +m[1] < 24 && +m[3] < 60 && (m[2] === ':' || onceki === 'saat')) { saat = `${iki(m[1])}:${m[3]}`; al(i); if (onceki === 'saat') al(i - 1); return; }
    if (!saat && onceki === 'saat' && /^\d{1,2}$/.test(s) && +s < 24) { saat = iki(s) + ':00'; al(i, i - 1); return; }
    if (!tutar && (m = s.match(/^([\d.,]+)(tl|lira|₺)$/))) { tutar = sayiOku(m[1]); al(i); return; }
    if (!tutar && /^[\d.,]+$/.test(s) && /^(tl|lira|₺)/.test(sonraki)) { tutar = sayiOku(s); al(i, i + 1); return; }
    if (tarih) return;
    if (s === 'bugun') { tarih = bugun; al(i); } else if (s === 'yarin') { tarih = gunEkle(bugun, 1); al(i); } else if (s === 'dun') { tarih = gunEkle(bugun, -1); al(i); }
    else if (s === 'obur' && sonraki.startsWith('gun')) { tarih = gunEkle(bugun, 2); al(i, i + 1); }
    else if (/^\d{1,3}$/.test(s) && /^(gun|hafta)$/.test(sonraki) && sonra2 === 'sonra') { tarih = gunEkle(bugun, +s * (sonraki === 'gun' ? 1 : 7)); al(i, i + 1, i + 2); }
    else if (s === 'haftaya') {
      const g = GUNLER.indexOf(sonraki); al(i);
      if (g >= 0) { tarih = gunEkle(bugun, 7 - haftaGunu + g); al(i + 1); if (sonra2.startsWith('gun')) al(i + 2); } else tarih = gunEkle(bugun, 7);
    } else if (GUNLER.includes(s)) {
      // Aynı gün yazıldıysa gelecek haftaki o gün. "pazar 300" alışveriş sayılır, gün değil.
      if (s === 'pazar' && /^[\d.,]+(tl)?$/.test(sonraki)) return;
      tarih = gunEkle(bugun, (GUNLER.indexOf(s) - haftaGunu + 7) % 7 || 7); gunAdi = true; al(i); if (/^gunu?$/.test(sonraki)) al(i + 1);
    } else if (/^\d{1,2}$/.test(s) && AYLAR.some((a) => sonraki.startsWith(a))) {
      const a = AYLAR.findIndex((x) => sonraki.startsWith(x)) + 1, y = /^20\d{2}$/.test(sonra2) ? +sonra2 : 0;
      tarih = tarihYap(y || yil, a, +s); yilsiz = !y; if (tarih) al(i, i + 1, y ? i + 2 : i);
    } else if ((m = s.match(/^(\d{1,2})[./](\d{1,2})(?:[./](20\d{2}))?$/)) && +m[2] <= 12 && (m[3] || s.includes('/') || m[2].length === 2)) {
      const t = tarihYap(m[3] ? +m[3] : yil, +m[2], +m[1]); if (t) { tarih = t; yilsiz = !m[3]; al(i); }
    }
  });

  const kelimeler = k.filter((x) => !x.x).map((x) => x.s), turu = esle(TUR_KELIME, kelimeler);
  const sayiVar = k.some((x) => !x.x && /^\d[\d.,]*$/.test(x.s));
  // "cuma taksi 300": saat ve tür yokken para yazıldıysa gün geçmiştedir (bugün ya da en yakın geçmiş gün)
  if (gunAdi && !saat && !turu && (tutar !== '' || sayiVar)) { tarih = gunEkle(tarih, -7); }
  const gecmisYaDaYok = !tarih || tarih <= bugun;
  // Birimsiz sayı yalnız harcamada tutar sayılır: sonuncusu
  const sayi = k.findLastIndex((x, i) => !x.x && !AYLAR.some((a) => k[i + 1]?.s.startsWith(a)) && /^\d[\d.,]*$/.test(x.s) && Number(sayiOku(x.s)) > 0);
  const harcama = !saat && gecmisYaDaYok && turu !== 'sinav' && turu !== 'dava' && turu !== 'gun' && (tutar !== '' || sayi >= 0);
  if (harcama && tutar === '') { tutar = sayiOku(k[sayi].s); al(sayi); }
  // Yılı yazılmamış ve geçmişte kalan gün: harcamada bu yıl, ötekilerde gelecek yıl
  if (!harcama && yilsiz && tarih && gunFarki(bugun, tarih) < 0) tarih = tarihYap(yil + 1, +tarih.slice(5, 7), +tarih.slice(8)) || tarih;

  const tur = harcama ? 'harcama' : turu || (saat ? 'randevu' : 'ozel');
  let kalan = k.filter((x) => !x.x);
  if (tur === 'sinav') { const d = kalan.filter((x) => !TUR_KELIME[0][1].some((w) => uyar(x.s, w))); if (d.length) kalan = d; }
  const kategori = esle(KATEGORI_KELIME, kelimeler) || 'Diğer';
  const baslik = buyut(kalan.map((x) => x.o).join(' ').replace(/^[\s,;-]+|[\s,;-]+$/g, '')) || { harcama: 'Harcama', sinav: 'Sınav', randevu: 'Randevu' }[tur] || 'Kayıt';
  const alanlar = { baslik };
  if (tarih) alanlar.tarih = tarih;
  if (saat) alanlar.saat = saat;
  if (tutar !== '') alanlar.tutar = tutar;
  if (tur === 'harcama') { alanlar.kategori = kategori; alanlar.tarih = tarih || bugun; }
  if (tur === 'sinav') { const c = esle(CESIT.map(([a, b]) => [b, [a]]), k.map((x) => x.s)); if (c) alanlar.cesit = c; }
  return { tur, alanlar };
}
