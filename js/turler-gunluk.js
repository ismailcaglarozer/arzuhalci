// Gündelik kayıt türleri: çoğunda kanuni süre yok, ama unutulmaması gereken her şey. Biçim: turler.js
import * as k from './kurallar.js';
import { BASVURULAR, basvuruSonGun } from './ceza-kurallar.js';
import { devamsizlik } from './gundelik.js';
import { ikon } from './ikonlar.js';

const tl = (x) => Number(x).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';
const NOT = { ad: 'not', etiket: 'Not', tip: 'textarea' };
const tek = (etiket, tarih, aciklama = '', saat = '') => (tarih ? [{ etiket, tarih, onem: 'normal', aciklama, saat }] : []);
const saatli = (r) => [r.saat && `Saat ${r.saat}`, r.yer].filter(Boolean).join(', ');
const yok = () => [];

export const KATEGORILER = ['Market', 'Yemek', 'Ulaşım', 'Fatura', 'Giyim', 'Sağlık', 'Eğitim', 'Eğlence', 'Ev', 'Seyahat', 'Diğer'];
const HAZIR_LISTELER = {
  bos: ['Boş liste', ''],
  market: ['Haftalık market', 'Süt\nYumurta\nEkmek\nPeynir\nMeyve\nSebze\nMakarna\nDeterjan'],
  bavul: ['Bavul', 'Kimlik / pasaport\nBilet\nŞarj aleti\nİlaçlar\nDiş fırçası\nİç çamaşırı\nPijama\nMont'],
  tasinma: ['Taşınma günü', 'Boş evin fotoğraflarını çek\nSayaçları fotoğrafla\nElektrik, su, gaz aboneliği\nAnahtar teslim tutanağı\nAdres değişikliği (e-Devlet)\nİnternet nakli'],
  sinav: ['Sınav günü', 'Kimlik\nSınav giriş belgesi\nKalem, silgi\nSu\nSalonun yerini önceden bul'],
};

// Taksit kaydının bugünkü durumu
export function taksitDurumu(r, bugun) {
  const s = Math.min(600, Math.max(1, Math.round(Number(r.sayi)) || 1));
  if (!r.tarih) return { gecen: 0, kalan: s, sonraki: null };
  let n = 0;
  while (n < s && k.ayEkle(r.tarih, n) < bugun) n += 1;
  return { gecen: n, kalan: s - n, sonraki: n < s ? k.ayEkle(r.tarih, n) : null };
}

export const GUNLER = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const haftaGunu = (t) => (new Date(t + 'T12:00').getDay() + 6) % 7; // 0: Pazartesi
// Ders kayıtlarından haftalık program: yedi gün, her gün saat sırasıyla. Bir ders haftada iki kez olabilir.
export function dersProgrami(kayitlar) {
  const g = GUNLER.map(() => []);
  for (const r of kayitlar.filter((x) => x.tur === 'ders')) {
    for (const [gun, saat, bitis, yer] of [[r.gun, r.saat, r.bitis, r.yer], [r.gun2, r.saat2, r.bitis2, r.yer2 || r.yer]]) if (g[gun] && gun !== '') g[gun].push({ ders: r, saat: saat || '', bitis: bitis || '', yer: yer || '' });
  }
  g.forEach((l) => l.sort((a, b) => a.saat.localeCompare(b.saat)));
  return g;
}
export const dersDevami = (r) => (Number(r.haftalik) > 0 ? devamsizlik({ haftalik: +r.haftalik, hafta: +r.hafta || 14, zorunlu: r.zorunlu === '' || r.zorunlu === undefined ? 70 : +r.zorunlu, kacan: +r.kacan || 0 }) : null);
// Rutin: ilaç, su, spor. yapilan: { '2026-12-15': 2 } (o gün kaç kez)
const SIKLIK = [['her', 'Her gün'], ['ici', 'Hafta içi'], ['sonu', 'Hafta sonu']];
export const rutinGunuMu = (r, t) => (!r.bas || t >= r.bas) && (r.siklik === 'ici' ? haftaGunu(t) < 5 : r.siklik === 'sonu' ? haftaGunu(t) > 4 : true);
export const rutinKez = (r) => Math.min(20, Math.max(1, Math.floor(Number(r.kez)) || 1));
export const rutinYapilan = (r, t) => Math.min(rutinKez(r), Math.max(0, Number(r.yapilan?.[t]) || 0));
// Bir dokunuş bir kez ekler; tamamlanmış güne dokununca sıfırlanır.
export function rutinDokun(r, t) {
  const n = rutinYapilan(r, t), yapilan = { ...r.yapilan };
  if (n >= rutinKez(r)) delete yapilan[t]; else yapilan[t] = n + 1;
  return { ...r, yapilan };
}
// Üst üste tamamlanan gün sayısı. Bugün henüz tamamlanmadıysa seri bozulmaz.
export function rutinSerisi(r, b) {
  let seri = 0;
  for (let i = 0, t = b; i < 1500 && (!r.bas || t >= r.bas); i++, t = k.gunEkle(t, -1)) {
    if (!rutinGunuMu(r, t)) continue;
    if (rutinYapilan(r, t) >= rutinKez(r)) seri++;
    else if (t !== b) break;
  }
  return seri;
}
export const RUTIN_KURALI = { her: 'FREQ=DAILY', ici: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', sonu: 'FREQ=WEEKLY;BYDAY=SA,SU' };
const gunSec = GUNLER.map((x, i) => [String(i), x]);

export const GUNLUK_TURLER = {
  ders: {
    ad: 'Ders', ikon: ikon('kitap'),
    alanlar: [
      { ad: 'baslik', etiket: 'Ders', tip: 'text', zorunlu: true, ipucu: 'Ceza Hukuku Genel' },
      { ad: 'gun', etiket: 'Gün', tip: 'select', secenekler: gunSec }, { ad: 'saat', etiket: 'Başlangıç', tip: 'time', zorunlu: true }, { ad: 'bitis', etiket: 'Bitiş', tip: 'time' },
      { ad: 'yer', etiket: 'Sınıf / amfi', tip: 'text' },
      { ad: 'gun2', etiket: 'Haftada ikinci gün (varsa)', tip: 'select', secenekler: [['', 'Yok'], ...gunSec] }, { ad: 'saat2', etiket: 'İkinci gün başlangıç', tip: 'time' }, { ad: 'bitis2', etiket: 'İkinci gün bitiş', tip: 'time' }, { ad: 'yer2', etiket: 'İkinci gün sınıfı (farklıysa)', tip: 'text' },
      { ad: 'hoca', etiket: 'Hoca', tip: 'text' },
      { ad: 'haftalik', etiket: 'Haftalık ders saati (devamsızlık için)', tip: 'number', ipucu: 'Örn. 4' }, { ad: 'hafta', etiket: 'Dönem kaç hafta?', tip: 'number', varsayilan: 14 }, { ad: 'zorunlu', etiket: 'Devam zorunluluğu (%)', tip: 'number', varsayilan: 70 }, { ad: 'kacan', etiket: 'Kaçırdığın saat', tip: 'number', varsayilan: 0 }, NOT],
    sureler: yok,
    bilgi(r) {
      const d = dersDevami(r);
      return d ? [d.kalan < 0 ? `Devamsızlık sınırını ${-d.kalan} saat aştın. Yoklama kaydını kontrol et.` : `Daha ${d.kalan} saat kaçırabilirsin (toplam hak ${d.hak} saat).`, 'Devam oranı okula ve derse göre değişir; yönetmeliğinden kontrol et.'] : ['Haftalık ders saatini yazarsan devamsızlık hakkını sayarız.'];
    },
    ozet: (r) => [GUNLER[r.gun], r.saat].filter(Boolean).join(' '),
    hesaplar: (r) => [['devam', { haftalik: r.haftalik, hafta: r.hafta, zorunlu: r.zorunlu, kacan: r.kacan }], ['final', {}]],
  },
  harcama: {
    ad: 'Harcama', ikon: ikon('hesap'),
    alanlar: [
      { ad: 'baslik', etiket: 'Neye harcadın?', tip: 'text', zorunlu: true },
      { ad: 'tutar', etiket: 'Tutar (TL)', tip: 'number', zorunlu: true },
      { ad: 'kategori', etiket: 'Kategori', tip: 'select', secenekler: KATEGORILER.map((x) => [x, x]) },
      { ad: 'tarih', etiket: 'Tarih', tip: 'date', zorunlu: true, varsayilan: 'bugun' }, NOT],
    sureler: yok, bilgi: yok, ozet: (r) => `${tl(r.tutar)} · ${r.kategori}`,
  },
  yolculuk: {
    ad: 'Uçuş / yolculuk', ikon: ikon('ucak'),
    alanlar: [
      { ad: 'baslik', etiket: 'Nereden nereye?', tip: 'text', zorunlu: true, ipucu: 'Ankara – İzmir' },
      { ad: 'arac', etiket: 'Neyle?', tip: 'select', secenekler: [['ucak', 'Uçak'], ['otobus', 'Otobüs'], ['tren', 'Tren'], ['araba', 'Araba'], ['diger', 'Başka']] },
      { ad: 'tarih', etiket: 'Kalkış günü', tip: 'date', zorunlu: true }, { ad: 'saat', etiket: 'Kalkış saati', tip: 'time' },
      { ad: 'firma', etiket: 'Firma', tip: 'text' }, { ad: 'sefer', etiket: 'Uçuş / sefer no', tip: 'text' },
      { ad: 'pnr', etiket: 'Rezervasyon kodu (PNR)', tip: 'text' }, { ad: 'koltuk', etiket: 'Koltuk', tip: 'text' },
      { ad: 'donus', etiket: 'Dönüş günü (varsa)', tip: 'date' }, { ad: 'tutar', etiket: 'Bilet ücreti (TL)', tip: 'number' }, NOT],
    sureler: (r) => [...tek('Kalkış', r.tarih, [saatli(r), r.firma, r.sefer].filter(Boolean).join(', '), r.saat), ...tek('Dönüş', r.donus)],
    bilgi: (r) => (r.arac === 'ucak' ? ['Uçuş gecikir, iptal olur ya da uçağa alınmazsan tazminat ve iade hakkın olabilir. Aşağıdaki araçtan bak.', 'Biniş kartını uçuştan sonra da sakla; fotoğrafını buraya ekleyebilirsin.'] : []),
    ozet: (r) => [r.saat, r.firma, r.sefer].filter(Boolean).join(' · '),
    hesaplar: (r) => (r.arac === 'ucak' ? [['ucus', {}]] : r.arac === 'araba' ? [['yakit', {}]] : []),
  },
  sinav: {
    ad: 'Sınav / ödev', ikon: ikon('kep'),
    alanlar: [
      { ad: 'baslik', etiket: 'Ders ya da sınav', tip: 'text', zorunlu: true },
      { ad: 'cesit', etiket: 'Tür', tip: 'select', secenekler: ['Vize', 'Final', 'Bütünleme', 'Ödev teslimi', 'Yazılı', 'Merkezi sınav'].map((x) => [x, x]) },
      { ad: 'tarih', etiket: 'Gün', tip: 'date', zorunlu: true }, { ad: 'saat', etiket: 'Saat', tip: 'time' },
      { ad: 'yer', etiket: 'Salon / yer', tip: 'text' }, { ad: 'sayfa', etiket: 'Çalışılacak sayfa', tip: 'number' },
      { ad: 'puan', etiket: 'Aldığın not (sonuç gelince)', tip: 'number' }, NOT],
    sureler: (r) => tek(r.cesit || 'Sınav', r.tarih, saatli(r), r.saat), bilgi: yok,
    ozet: (r) => [r.cesit, r.saat, r.puan !== '' && r.puan !== undefined && `not ${r.puan}`].filter(Boolean).join(' · '),
    hesaplar: (r) => [['calisma', { tarih: r.tarih, toplam: r.sayfa }], ['final', r.cesit === 'Vize' ? { vize: r.puan } : {}]],
  },
  randevu: {
    ad: 'Randevu', ikon: ikon('saat'),
    alanlar: [
      { ad: 'baslik', etiket: 'Ne randevusu?', tip: 'text', zorunlu: true, ipucu: 'Diş, muayene, berber…' },
      { ad: 'tarih', etiket: 'Gün', tip: 'date', zorunlu: true }, { ad: 'saat', etiket: 'Saat', tip: 'time' }, { ad: 'yer', etiket: 'Yer', tip: 'text' }, NOT],
    sureler: (r) => tek('Randevu', r.tarih, saatli(r), r.saat), bilgi: yok, ozet: saatli,
  },
  fatura: {
    ad: 'Fatura', ikon: ikon('simsek'),
    alanlar: [
      { ad: 'baslik', etiket: 'Ne faturası?', tip: 'text', zorunlu: true, ipucu: 'Elektrik, internet…' },
      { ad: 'tutar', etiket: 'Tutar (TL)', tip: 'number' }, { ad: 'tarih', etiket: 'Son ödeme günü', tip: 'date', zorunlu: true },
      { ad: 'tekrar', etiket: 'Her ay tekrar eder', tip: 'checkbox', varsayilan: true }, { ad: 'abone', etiket: 'Abone / müşteri no', tip: 'text' }],
    sureler(r, bugun) {
      let t = r.tarih;
      for (let n = 1; r.tekrar && t < bugun; n += 1) t = k.ayEkle(r.tarih, n);
      return tek('Son ödeme', t, r.tekrar && t !== r.tarih ? 'Her ay aynı gün varsayıldı; yeni faturadaki tarihe bak.' : '');
    },
    bilgi: yok, ozet: (r) => (r.tutar ? tl(r.tutar) : ''),
  },
  taksit: {
    ad: 'Kredi / taksit', ikon: ikon('borc'),
    alanlar: [
      { ad: 'baslik', etiket: 'Ne taksidi?', tip: 'text', zorunlu: true }, { ad: 'tutar', etiket: 'Aylık taksit (TL)', tip: 'number', zorunlu: true },
      { ad: 'tarih', etiket: 'İlk taksit günü', tip: 'date', zorunlu: true }, { ad: 'sayi', etiket: 'Taksit sayısı', tip: 'number', zorunlu: true }],
    sureler(r, bugun) {
      const d = taksitDurumu(r, bugun);
      return d.sonraki ? tek(`${d.gecen + 1}. taksit`, d.sonraki, `${tl(r.tutar)}. Bununla birlikte ${d.kalan} taksit var.`) : [];
    },
    bilgi(r, bugun) {
      const d = taksitDurumu(r, bugun);
      return d.kalan ? [`Günü gelmemiş ${d.kalan} taksit, toplam ${tl(d.kalan * r.tutar)}.`] : ['Bütün taksitlerin günü geçti.'];
    },
    ozet: (r) => `Ayda ${tl(r.tutar)}`,
  },
  belge: {
    ad: 'Belge süresi', ikon: ikon('kimlik'),
    alanlar: [
      { ad: 'baslik', etiket: 'Hangi belge?', tip: 'text', zorunlu: true, ipucu: 'Pasaport, ehliyet, vize…' },
      { ad: 'tarih', etiket: 'Geçerlilik sonu', tip: 'date', zorunlu: true }, { ad: 'nerede', etiket: 'Belge nerede duruyor?', tip: 'text' }, NOT],
    sureler: (r) => tek('Geçerlilik bitiyor', r.tarih),
    bilgi: () => ['Yurt dışına çıkacaksan bazı ülkeler pasaportun dönüşten sonra da birkaç ay geçerli olmasını ister.'], ozet: (r) => r.nerede || '',
  },
  dava: {
    ad: 'Dava / soruşturma', ikon: ikon('terazi'), hukuki: true,
    alanlar: [
      { ad: 'baslik', etiket: 'Konu', tip: 'text', zorunlu: true }, { ad: 'yer', etiket: 'Mahkeme / savcılık', tip: 'text' },
      { ad: 'dosya', etiket: 'Dosya numarası', tip: 'text', ipucu: '2026/123 E.' },
      { ad: 'tarih', etiket: 'Duruşma günü', tip: 'date' }, { ad: 'saat', etiket: 'Duruşma saati', tip: 'time' },
      { ad: 'karar', etiket: 'Karar geldiyse ne yapacaksın?', tip: 'select', secenekler: [['', 'Henüz karar yok'], ...Object.entries(BASVURULAR).map(([a, [ad]]) => [a, ad])] },
      { ad: 'teblig', etiket: 'Kararın tebliğ tarihi', tip: 'date' }, { ad: 'avukat', etiket: 'Avukat ve telefonu', tip: 'text' }, NOT],
    sureler(r) {
      const s = tek('Duruşma', r.tarih, saatli(r), r.saat);
      if (BASVURULAR[r.karar] && r.teblig) s.push({ etiket: 'Başvuru için son gün', tarih: basvuruSonGun(r.karar, r.teblig).son, onem: 'yuksek', aciklama: `${BASVURULAR[r.karar][0]} (${BASVURULAR[r.karar][3]}). Kararın sonunda yazan süreyi de kontrol et, son günü bekleme.` });
      return s;
    },
    bilgi: () => ['Dosyanı UYAP Vatandaş’tan takip edebilirsin.', 'Avukat tutacak durumun yoksa baronun adli yardım bürosuna başvur.'], ozet: (r) => r.dosya || r.yer || '',
    hesaplar: (r) => [['basvuru', r.karar ? { tur: r.karar, teblig: r.teblig } : {}], ['sikayet', {}], ['zamanasimi', {}]],
  },
  gun: {
    ad: 'Doğum günü / özel gün', ikon: ikon('pasta'),
    alanlar: [
      { ad: 'baslik', etiket: 'Kimin, ne günü?', tip: 'text', zorunlu: true, ipucu: 'Annemin doğum günü' },
      { ad: 'tarih', etiket: 'Tarih', tip: 'date', zorunlu: true }, { ad: 'not', etiket: 'Hediye fikri, not', tip: 'textarea' }],
    sureler(r, bugun) {
      let t = r.tarih;
      for (let n = 1; t < bugun; n += 1) t = k.yilEkle(r.tarih, n);
      return tek(r.baslik, t, r.not);
    },
    bilgi: yok,
  },
  rutin: {
    ad: 'İlaç / alışkanlık', ikon: ikon('dongu'),
    alanlar: [
      { ad: 'baslik', etiket: 'Ne?', tip: 'text', zorunlu: true, ipucu: 'D vitamini, su, yürüyüş…' },
      { ad: 'siklik', etiket: 'Ne sıklıkla?', tip: 'select', secenekler: SIKLIK },
      { ad: 'kez', etiket: 'Günde kaç kez?', tip: 'number', varsayilan: 1 }, { ad: 'saat', etiket: 'Saat (isteğe bağlı)', tip: 'time' }, { ad: 'bas', etiket: 'Başlangıç', tip: 'date', varsayilan: 'bugun' }, NOT],
    sureler: yok,
    bilgi: () => ['Arzuhalci kendiliğinden bildirim göndermez. Unutmaman gereken bir ilaçsa aşağıdan telefonunun takvimine ekle ya da alarm kur.'],
    ozet: (r) => [SIKLIK.find(([a]) => a === r.siklik)?.[1], r.saat].filter(Boolean).join(' '),
  },
  liste: {
    ad: 'Liste', ikon: ikon('liste'),
    alanlar: [
      { ad: 'baslik', etiket: 'Listenin adı', tip: 'text', zorunlu: true, ipucu: 'Market, bavul…' },
      { ad: 'hazir', etiket: 'Hazır listeden başla', tip: 'select', yalnizYeni: true, secenekler: Object.entries(HAZIR_LISTELER).map(([a, [ad]]) => [a, ad]) },
      { ad: 'maddeler', etiket: 'Maddeler (her satıra bir tane)', tip: 'textarea' }],
    // Hazır liste seçilince maddeler dolar; kullanıcının kendi yazdığının üstüne yazılmaz.
    degisti(ad, v) {
      const dokunulmamis = !v.maddeler || Object.values(HAZIR_LISTELER).some(([, m]) => m === v.maddeler.replace(/\r/g, ''));
      return ad === 'hazir' && dokunulmamis ? { maddeler: HAZIR_LISTELER[v.hazir][1], ...(v.baslik ? {} : { baslik: v.hazir === 'bos' ? '' : HAZIR_LISTELER[v.hazir][0] }) } : null;
    },
    sureler: yok, bilgi: yok,
    ozet: (r) => { const m = maddeleri(r); return `${m.filter((x) => x.tamam).length} / ${m.length} tamam`; },
  },
};
export const maddeleri = (r) => [...new Set(String(r.maddeler || '').split('\n').map((x) => x.trim()).filter(Boolean))].map((ad) => ({ ad, tamam: (r.isaretli || []).includes(ad) }));

// Ay içindeki harcamalar: harcama, alışveriş ve bilet kayıtlarından. ay: 'YYYY-MM'
export function aylikHarcama(kayitlar, ay) {
  const KAYNAK = { harcama: (r) => [r.tarih, r.kategori], siparis: (r) => [r.teslim, 'Alışveriş'], yolculuk: (r) => [r.tarih, 'Seyahat'] };
  const satirlar = kayitlar.flatMap((r) => {
    const [tarih, kategori] = KAYNAK[r.tur]?.(r) || [];
    return tarih?.startsWith(ay) && Number(r.tutar) > 0 ? [{ kayit: r, tarih, kategori, tutar: Number(r.tutar) }] : [];
  }).sort((a, b) => b.tarih.localeCompare(a.tarih));
  const gruplar = {};
  for (const x of satirlar) gruplar[x.kategori] = (gruplar[x.kategori] || 0) + x.tutar;
  return { satirlar, kategoriler: Object.entries(gruplar).sort((a, b) => b[1] - a[1]), toplam: satirlar.reduce((t, x) => t + x.tutar, 0) };
}

// Aylık bütçe: { tutar, kategoriler: { Market: 5000 } }. kalanGun: bugün dahil ay sonuna kadar; geçmiş ayda 0.
export function butceDurumu(ozet, butce, kalanGun = 0) {
  const satir = (ad, sinir, harcanan) => ({ ad, sinir, harcanan, kalan: sinir - harcanan, yuzde: Math.round(harcanan / sinir * 100) });
  const harcanan = Object.fromEntries(ozet.kategoriler), toplamSinir = Number(butce?.tutar) || 0;
  const toplam = toplamSinir > 0 ? satir('Toplam', toplamSinir, ozet.toplam) : null;
  return {
    toplam,
    gunluk: toplam && toplam.kalan > 0 && kalanGun > 0 ? toplam.kalan / kalanGun : null,
    kategoriler: Object.entries(butce?.kategoriler || {}).filter(([, t]) => Number(t) > 0).map(([ad, t]) => satir(ad, Number(t), harcanan[ad] || 0)).sort((a, b) => b.yuzde - a.yuzde),
  };
}
