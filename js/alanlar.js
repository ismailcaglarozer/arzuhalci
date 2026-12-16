// Uygulamanın omurgası: hayatın alanları. Her alanda araçlar, eklenebilecek kayıtlar ve sayfalar yan yana durur.
// Araç adları hesapla.js ARACLAR, tür adları turler.js TURLER anahtarlarıdır; bir araç birden çok alanda olabilir.
// Testi: test/alanlar.test.js (her araç ve tür en az bir alanda, her anahtar gerçek)
export const ALANLAR = {
  ogrenci: { ad: 'Öğrenci', ikon: 'kep', ozet: 'Üniversite, lise, sınavlar', turler: ['ders', 'sinav'], sayfalar: [['#/program', 'takvim', 'Ders programım'], ['#/takvim', 'bugun', 'Takvimim']],
    gruplar: [['Üniversite', ['final', 'ortalama', 'hedefgno', 'devam', 'notcevir']], ['Lise', ['yilsonu', 'lisedevam']], ['Sınav', ['net', 'calisma']]] },
  is: { ad: 'İş', ikon: 'canta', ozet: 'Maaş, izin, tazminat', turler: ['is', 'cikarildim'],
    gruplar: [['Maaş', ['netmaas', 'mesai', 'tatil', 'reel']], ['Ayrılınca', ['kidem', 'issizlik']], ['İzin ve rapor', ['izin', 'rapor', 'dogum']]] },
  alisveris: { ad: 'Alışveriş', ikon: 'torba', ozet: 'İade, indirim, karşılaştırma', turler: ['siparis', 'liste', 'harcama'],
    gruplar: [['Haklarım', ['iade']], ['Fiyat', ['indirim', 'birimfiyat', 'pesin']]] },
  yol: { ad: 'Yol ve araç', ikon: 'ucak', ozet: 'Uçuş, yakıt, trafik', turler: ['yolculuk', 'arac', 'ceza'],
    gruplar: [['Uçuş', ['ucus']], ['Araç', ['yakit', 'ceza']]] },
  para: { ad: 'Para', ikon: 'borc', ozet: 'Kredi, birikim, borç', turler: ['harcama', 'taksit', 'borc'], sayfalar: [['#/harcamalar', 'hesap', 'Harcamalarım']],
    gruplar: [['Kredi ve birikim', ['kredi', 'pesin', 'birikim']], ['Alacak ve ortak gider', ['yasalfaiz', 'bol']], ['Vergi ve zam', ['netmaas', 'kdv', 'reel']]] },
  ev: { ad: 'Ev', ikon: 'ev', ozet: 'Kira, fatura, ortak gider', turler: ['kira', 'fatura', 'abonelik'],
    gruplar: [['Kira ve apartman', ['kira', 'aidat']], ['Gider', ['bol', 'elektrik']]] },
  ceza: { ad: 'Ceza ve dava', ikon: 'terazi', ozet: 'Süreler, hesaplar, başvurular', turler: ['dava', 'ceza'],
    gruplar: [['Süreler', ['basvuru', 'sikayet', 'zamanasimi', 'sure']], ['Ceza hesabı', ['cezahesap', 'cezasecenek', 'adlipara', 'kosullu']], ['Trafik ve idari ceza', ['ceza']]] },
  gunluk: { ad: 'Günlük', ikon: 'gunes', ozet: 'Randevu, tarih, sağlık', turler: ['randevu', 'rutin', 'gun', 'belge', 'liste', 'ozel'],
    gruplar: [['Tarih', ['gunfarki', 'yas', 'sure']], ['Sayı ve sağlık', ['yuzde', 'vki']]] },
  keyif: { ad: 'Kitap, dizi, film', ikon: 'kitap', ozet: 'Okudukların, izlediklerin, yazıların', turler: [], sayfalar: [['#/kitaplik', 'arsiv', 'Kitaplığım'], ['#/filmler', 'film', 'Dizi ve filmlerim'], ['#/defter', 'defter', 'Defterim']],
    gruplar: [['Planla', ['okuma', 'dizi']]] },
};

const icinde = (alan, arac) => !!ALANLAR[alan]?.gruplar.some(([, l]) => l.includes(arac));
let son = ''; // en son gezilen alan: araçtan geri dönüş oraya olsun
export const alanaGir = (alan) => { son = alan; };
export const aracinAlani = (arac) => (icinde(son, arac) ? son : Object.keys(ALANLAR).find((a) => icinde(a, arac)));
export const turunAlani = (tur) => Object.keys(ALANLAR).find((a) => ALANLAR[a].turler.includes(tur)) || 'gunluk';
