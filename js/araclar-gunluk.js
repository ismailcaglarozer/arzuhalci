// Gündelik araçlar: yol, sağlık, tarih, kitap ve dizi
import { bugun, tarihYaz, tl } from './ortak.js';
import { gunFarki, gunEkle, yilEkle, sureParcala, tatilMi } from './kurallar.js';
import { ikon } from './ikonlar.js';
import { kutu, uyari, say, satirlar } from './sonuc.js';

const sureMetni = (dk) => (dk >= 60 ? `${say(Math.floor(dk / 60))} saat${Math.round(dk % 60) ? ` ${Math.round(dk % 60)} dk` : ''}` : `${Math.round(dk)} dk`);

export default {
  yakit: {
    hukuki: false, ad: 'Yol masrafı', ikon: ikon('araba'), ozet: 'Yakıt, köprü, kişi başı',
    alanlar: [
      { ad: 'km', etiket: 'Yol (km)', tip: 'number', zorunlu: true },
      { ad: 'tuketim', etiket: '100 km’de tüketim (litre)', tip: 'number', zorunlu: true, ipucu: 'Örn. 6,5' },
      { ad: 'fiyat', etiket: 'Litre fiyatı (TL)', tip: 'number', zorunlu: true },
      { ad: 'ek', etiket: 'Köprü, otoyol, otopark (TL)', tip: 'number' },
      { ad: 'kisi', etiket: 'Kaç kişi paylaşacak?', tip: 'number', varsayilan: 1 },
      { ad: 'donus', etiket: 'Gidiş dönüş (yol iki katı)', tip: 'checkbox' },
    ],
    hesapla(v) {
      const km = +v.km * (v.donus ? 2 : 1), l = km * v.tuketim / 100, t = l * v.fiyat + (+v.ek || 0), k = Math.max(1, Math.round(+v.kisi || 1));
      return kutu(k > 1 ? 'Kişi başı' : 'Toplam masraf', tl(t / k), `${say(km)} km, ${say(l, 1)} litre`) + satirlar([['Yakıt', tl(l * v.fiyat)], ['Köprü, otoyol, otopark', tl(+v.ek || 0)], ['Toplam', tl(t)]]);
    },
  },
  yas: {
    hukuki: false, ad: 'Yaş hesabı', ikon: ikon('pasta'), ozet: 'Yıl, ay, gün ve sonraki doğum günü',
    alanlar: [
      { ad: 'dogum', etiket: 'Doğum tarihi', tip: 'date', zorunlu: true },
      { ad: 'tarih', etiket: 'Hangi tarihteki yaş?', tip: 'date', zorunlu: true, varsayilan: 'bugun' },
    ],
    hesapla(v) {
      if (v.dogum > v.tarih) return uyari('Doğum tarihi, öteki tarihten önce olmalı.');
      const s = sureParcala(v.dogum, v.tarih);
      return kutu('Yaş', String(s.yil), `${s.yil} yıl ${s.ay} ay ${s.gun} gün`)
        + satirlar([['Yaşanan gün', say(gunFarki(v.dogum, v.tarih))], ['Sonraki doğum günü', `${gunFarki(v.tarih, yilEkle(v.dogum, s.yil + 1))} gün sonra`], ['18 yaşını doldurma', tarihYaz(yilEkle(v.dogum, 18))]]);
    },
  },
  gunfarki: {
    hukuki: false, ad: 'İki tarih arası', ikon: ikon('takvim'), ozet: 'Kaç gün, kaç iş günü?',
    alanlar: [{ ad: 'bas', etiket: 'Başlangıç', tip: 'date', zorunlu: true, varsayilan: 'bugun' }, { ad: 'son', etiket: 'Bitiş', tip: 'date', zorunlu: true }],
    hesapla(v) {
      const [a, b] = [v.bas, v.son].sort(), g = gunFarki(a, b), s = sureParcala(a, b);
      if (g > 40000) return uyari('Aradaki süre çok uzun.');
      let is = 0;
      for (let i = 1; i <= g; i += 1) if (!tatilMi(gunEkle(a, i))) is += 1;
      return kutu('Aradaki süre', `${say(g)} gün`, [s.yil && `${s.yil} yıl`, s.ay && `${s.ay} ay`, `${s.gun} gün`].filter(Boolean).join(' '))
        + satirlar([['Hafta', `${say(Math.floor(g / 7))} hafta ${g % 7} gün`], ['İş günü', say(is)]])
        + '<p class="kucuk soluk">Başlangıç günü sayılmaz. İş gününde hafta sonu ve resmî tatiller çıkarıldı; dinî bayramlar yalnız yakın yıllar için girili.</p>';
    },
  },
  yuzde: {
    hukuki: false, ad: 'Yüzde hesabı', ikon: ikon('yuzde'), ozet: 'Yüzde kaçı, yüzde kaç arttı?',
    alanlar: [
      { ad: 'tur', etiket: 'Ne arıyorsun?', tip: 'select', secenekler: [['kaci', 'Birinci sayının yüzde (ikinci) kadarı'], ['oran', 'Birinci, ikincinin yüzde kaçı'], ['degisim', 'Birinciden ikinciye yüzde kaç değişti']] },
      { ad: 'a', etiket: 'Birinci sayı', tip: 'number', eksi: true, zorunlu: true },
      { ad: 'b', etiket: 'İkinci sayı (ya da yüzde)', tip: 'number', eksi: true, zorunlu: true },
    ],
    hesapla(v) {
      const a = +v.a, b = +v.b;
      if (v.tur === 'kaci') return kutu(`${say(a)} sayısının %${say(b)} kadarı`, say(a * b / 100), `Eklersen ${say(a * (1 + b / 100))}, çıkarırsan ${say(a * (1 - b / 100))}`);
      if (!(v.tur === 'oran' ? b : a)) return uyari('Bölünecek sayı sıfır olamaz.');
      return v.tur === 'oran' ? kutu(`${say(a)}, ${say(b)} sayısının`, `%${say(a / b * 100)}`) : kutu(b >= a ? 'Artış' : 'Azalış', `%${say(Math.abs(b / a - 1) * 100)}`);
    },
  },
  vki: {
    hukuki: false, ad: 'Vücut kitle indeksi', ikon: ikon('kalp'), ozet: 'Boya göre kilo aralığı',
    alanlar: [{ ad: 'boy', etiket: 'Boy (cm)', tip: 'number', zorunlu: true }, { ad: 'kilo', etiket: 'Kilo (kg)', tip: 'number', zorunlu: true }],
    hesapla(v) {
      const b = +v.boy / 100;
      if (b < 1 || b > 2.5 || !(+v.kilo > 0)) return uyari('Boyu santimetre, kiloyu kilogram olarak yaz.');
      const i = v.kilo / b ** 2, s = i < 18.5 ? 'Zayıf aralığı' : i < 25 ? 'Normal aralık' : i < 30 ? 'Fazla kilo aralığı' : 'Obezite aralığı';
      return kutu('İndeks', say(i, 1), s) + satirlar([['Boyun için normal aralık', `${say(18.5 * b ** 2, 0)}–${say(24.9 * b ** 2, 0)} kg`]])
        + '<p class="kucuk soluk">Dünya Sağlık Örgütü’nün yetişkin sınırlarıdır; çocuklar ve hamileler için kullanılmaz. Kas oranını hesaba katmaz, tanı değildir.</p>';
    },
  },
  okuma: {
    hukuki: false, ad: 'Kitap ne zaman biter?', ikon: ikon('kitap'), ozet: 'Günlük sayfa planı',
    alanlar: [
      { ad: 'sayfa', etiket: 'Kitap kaç sayfa?', tip: 'number', zorunlu: true },
      { ad: 'okunan', etiket: 'Kaçıncı sayfadasın?', tip: 'number', varsayilan: 0 },
      { ad: 'gunluk', etiket: 'Günde kaç sayfa okursun?', tip: 'number', ipucu: 'Örn. 20' },
      { ad: 'hedef', etiket: 'Ya da şu güne bitsin', tip: 'date' },
    ],
    hesapla(v) {
      const kalan = Math.max(0, +v.sayfa - (+v.okunan || 0)), b = bugun();
      if (!kalan) return uyari('Kitap bitmiş görünüyor.');
      let h = '';
      if (+v.gunluk > 0) { const g = Math.ceil(kalan / v.gunluk); h += kutu('Bu hızla biter', tarihYaz(gunEkle(b, g - 1)), `${say(g)} gün, ${say(kalan)} sayfa`).replace(' data-say', ''); }
      if (v.hedef > b) h += kutu(`${tarihYaz(v.hedef)} için günde`, `${say(Math.ceil(kalan / gunFarki(b, v.hedef)))} sayfa`);
      return h || uyari('Günlük sayfa sayını ya da bitirmek istediğin günü yaz.');
    },
  },
  dizi: {
    hukuki: false, ad: 'Dizi ne zaman biter?', ikon: ikon('ekran'), ozet: 'Toplam saat ve bitiş günü',
    alanlar: [
      { ad: 'bolum', etiket: 'Kaç bölüm kaldı?', tip: 'number', zorunlu: true },
      { ad: 'sure', etiket: 'Bir bölüm kaç dakika?', tip: 'number', zorunlu: true, varsayilan: 45 },
      { ad: 'gunluk', etiket: 'Günde kaç bölüm?', tip: 'number', zorunlu: true, varsayilan: 2 },
    ],
    hesapla(v) {
      if (!(+v.gunluk > 0) || !(+v.bolum > 0)) return uyari('Bölüm sayılarını yaz.');
      const g = Math.ceil(v.bolum / v.gunluk);
      return kutu('Biter', tarihYaz(gunEkle(bugun(), g - 1)), `${say(g)} gün, toplam ${sureMetni(v.bolum * v.sure)}`).replace(' data-say', '');
    },
  },
};
