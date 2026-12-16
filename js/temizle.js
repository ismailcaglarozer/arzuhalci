// Yedek dosyasından gelen veriyi biçime sokar: bozuk ya da elle değiştirilmiş dosya hiçbir ekranı kilitlemesin.
// Sağlam veriyi olduğu gibi bırakır (uçtan uca denemede yedek gidiş-dönüşü bunu sınar).
import { TURLER } from './turler.js';

const nesneMi = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const metin = (v) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
const sayi = (v) => ((typeof v === 'number' || (typeof v === 'string' && v.trim())) && Number.isFinite(Number(v)) ? v : '');
const tarih = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
  const d = new Date(v + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : '';
};
const saat = (v) => (typeof v === 'string' && /^\d{2}:\d{2}$/.test(v) ? v : '');
const BICIM = { number: sayi, date: tarih, time: saat, checkbox: (v) => (typeof v === 'boolean' ? v : !!v) };

// Yalnız var olan alanlara dokunur: { alan: düzelten }. eksik: hiç yoksa eklenecekler (alan sırası bozulmaz).
function uygula(x, kurallar, eksik = {}) {
  const y = { ...x };
  for (const [ad, v] of Object.entries(eksik)) y[ad] ??= v;
  for (const [ad, f] of Object.entries(kurallar)) if (ad in y && y[ad] !== undefined) y[ad] = f(y[ad]);
  return y;
}
const basit = (v) => ['string', 'number', 'boolean'].includes(typeof v);
const satirlar = (v) => (Array.isArray(v) ? v.filter(nesneMi).map((s) => Object.fromEntries(Object.entries(s).filter(([, d]) => basit(d)))) : null);
const girdi = (v) => (nesneMi(v) ? Object.fromEntries(Object.entries(v).map(([a, d]) => [a, basit(d) ? d : satirlar(d)]).filter(([, d]) => d !== null)) : {});
const gunler = (v) => (nesneMi(v) ? Object.fromEntries(Object.entries(v).filter(([t, n]) => tarih(t) && Number(n) > 0)) : {});
const puan = (v) => (Number(v) >= 1 && Number(v) <= 5 ? (typeof v === 'number' ? Math.round(v) : String(Math.round(Number(v)))) : '');
// Dizinin izlenme geçmişi: { tarih, sezon, bolum, onceki: { … } }
const izlenme = (v) => (Array.isArray(v) ? v.filter((i) => nesneMi(i) && tarih(i.tarih) && (i.onceki === undefined || nesneMi(i.onceki))) : []);
const not = (n) => uygula(n, { metin, tarih, sayfa: metin, soyleyen: metin, konum: metin });
const notlar = (v) => (Array.isArray(v) ? v.filter((n) => nesneMi(n) && /^\w+$/.test(n.id)).map(not) : []);

function kayit(r) {
  const alanlar = Object.hasOwn(TURLER, r.tur) ? TURLER[r.tur].alanlar : [];
  return uygula(r, {
    ...Object.fromEntries(alanlar.map((a) => [a.ad, BICIM[a.tip] || metin])),
    baslik: metin, arac: metin, olusturma: metin, kaynak: metin, donem: metin, girdi, yapilan: gunler, isaretli: (v) => (Array.isArray(v) ? v.filter((m) => typeof m === 'string') : []),
  }, { baslik: '' });
}
const ORTAK = { olusturma: metin, bitis: tarih, puan, notlar, renk: metin, durum: metin };
const DUZELT = {
  kayitlar: kayit,
  kitaplar: (b) => uygula(b, { ...ORTAK, baslik: metin, yazar: metin, sayfa: sayi, okunan: sayi, baslangic: tarih }, { baslik: '', notlar: [] }),
  filmler: (f) => uygula(f, { ...ORTAK, ad: metin, tur: metin, kisi: metin, janr: metin, nerede: metin, izlenme, yapimYili: sayi, sure: sayi, sezon: sayi, bolum: sayi, sezonBolum: sayi, toplamSezon: sayi }, { ad: '', notlar: [] }),
  yazilar: (y) => uygula(y, { baslik: metin, metin, tur: metin, olusturma: metin, guncelleme: metin }, { baslik: '', metin: '' }),
  hedefler: (h) => uygula(h, { kitap: sayi, tutar: sayi, kategoriler: (v) => (nesneMi(v) ? Object.fromEntries(Object.entries(v).filter(([, t]) => Number(t) > 0)) : {}) }),
};

export const yedekTemizle = (veri) => Object.fromEntries(Object.entries(DUZELT).filter(([l]) => Array.isArray(veri[l])).map(([l, f]) => [l, veri[l].filter(nesneMi).map(f)]));
