// Öğrenci araçları: ekran tanımları. Hesaplar: egitim.js
import * as e from './egitim.js';
import { esc, bugun, tarihYaz } from './ortak.js';
import { gunFarki } from './kurallar.js';
import { ikon } from './ikonlar.js';
import { sutunlar } from './gorsel3d.js';
import { kutu, uyari, say, satirlar } from './sonuc.js';

const harfSutun = { ad: 'harf', etiket: 'Harf', tip: 'select', secenekler: e.HARFLER.map(([h]) => [h, h]), varsayilan: 'BB' };
const SINAVLAR = {
  tyt: ['TYT', 4, ['Türkçe', 'Sosyal', 'Matematik', 'Fen']],
  ayt: ['AYT', 4, ['Matematik', 'Edebiyat-Sosyal 1', 'Fen', 'Sosyal 2']],
  lgs: ['LGS (3 yanlış 1 doğruyu götürür)', 3, ['Türkçe', 'Matematik', 'Fen', 'İnkılap', 'Din', 'İngilizce']],
  diger: ['KPSS, ALES, DGS (4 yanlış 1 doğru)', 4, ['', '']],
  yok: ['Yanlışın doğruyu götürmediği sınav', Infinity, ['', '']],
};

export default {
  ortalama: {
    hukuki: false, ad: 'Dönem ve genel ortalama', ikon: ikon('kep'), ozet: 'Harf notlarından GNO',
    alanlar: [
      { ad: 'dersler', etiket: 'Bu dönemki derslerin', tip: 'tablo', satir: 5, ekle: 'Ders ekle',
        sutunlar: [{ ad: 'ad', etiket: 'Ders', tip: 'text', gen: 2 }, { ad: 'kredi', etiket: 'Kredi', tip: 'number' }, harfSutun] },
      { ad: 'gno', etiket: 'Önceki genel ortalaman (varsa)', tip: 'number', ipucu: 'Örn. 2,75' },
      { ad: 'kredi', etiket: 'Önceki toplam kredin (varsa)', tip: 'number', ipucu: 'Örn. 120' },
    ],
    hesapla(v) {
      const once = v.gno !== '' && +v.kredi > 0;
      const r = e.donemOrtalamasi(v.dersler, once ? { gno: +v.gno, kredi: +v.kredi } : {});
      if (r.hata) return uyari(r.hata);
      return kutu('Dönem ortalaman', say(r.donem), `${say(r.kredi)} kredi${r.donem >= 1 ? ` · 100’lük karşılığı ${say(e.dortten(r.donem))}` : ''}`)
        + (once ? kutu('Yeni genel ortalaman', say(r.genel), `${say(+v.gno)} idi · toplam ${say(r.toplamKredi)} kredi`) : '')
        + '<p class="kucuk soluk">AA 4,00 ile FF 0,00 arası yaygın ölçek kullanıldı. Kredi yerine AKTS yazıyorsan hepsinde AKTS yaz. Dersi tekrar aldıysan eski notu silinir; önce eski ortalamandan o dersi çıkar.</p>';
    },
  },
  hedefgno: {
    hukuki: false, ad: 'Ortalamam yükselir mi?', ikon: ikon('yildiz'), ozet: 'Hedef GNO için gereken not',
    alanlar: [
      { ad: 'gno', etiket: 'Şu anki genel ortalaman', tip: 'number', zorunlu: true, ipucu: 'Örn. 2,40' },
      { ad: 'kredi', etiket: 'Tamamladığın kredi', tip: 'number', zorunlu: true, ipucu: 'Örn. 120' },
      { ad: 'hedef', etiket: 'Hedef ortalaman', tip: 'number', zorunlu: true, ipucu: 'Örn. 3,00' },
      { ad: 'kalan', etiket: 'Önündeki kredi', tip: 'number', zorunlu: true, ipucu: 'Örn. 60' },
    ],
    hesapla(v) {
      if (!(+v.kalan > 0)) return uyari('Önündeki krediyi yaz.');
      const r = e.hedefOrtalama({ gno: +v.gno, kredi: +v.kredi, hedef: +v.hedef, kalan: +v.kalan });
      if (r.imkansiz) return uyari(`Kalan ${say(v.kalan)} kredinin hepsinden AA alsan ortalaman en çok ${say(r.enCok)} olur.`, 'Eski bir dersi tekrar alıp yükseltmek bu hesabı değiştirir.');
      return kutu('Kalan derslerde tutturman gereken ortalama', say(r.gerekli), `Hepsinden AA alırsan en çok ${say(r.enCok)} olur.`)
        + sutunlar([{ ad: 'Şimdi', deger: +v.gno, yazi: say(+v.gno) }, { ad: 'Gereken', deger: r.gerekli, yazi: say(r.gerekli), ton: r.gerekli > 3.5 ? 'muhur' : 'yesil' }, { ad: 'Hedef', deger: +v.hedef, yazi: say(+v.hedef), ton: 'sari' }], { tepe: 4 });
    },
  },
  notcevir: {
    hukuki: false, ad: '4’lük ve 100’lük not', ikon: ikon('dongu'), ozet: 'YÖK tablosuna göre çevir',
    alanlar: [
      { ad: 'yon', etiket: 'Ne çevireceksin?', tip: 'select', secenekler: [['4', '4’lükten 100’lüğe'], ['100', '100’lükten 4’lüğe']] },
      { ad: 'not', etiket: 'Not', tip: 'number', zorunlu: true, ipucu: 'Örn. 3,12' },
    ],
    hesapla(v) {
      const n = +v.not, d = v.yon === '4';
      if (n < (d ? 1 : 30) || n > (d ? 4 : 100)) return uyari(d ? '1,00 ile 4,00 arasında bir not yaz.' : '30 ile 100 arasında bir not yaz.');
      return kutu(d ? '100’lük karşılığı' : '4’lük karşılığı', say(d ? e.dortten(n) : e.yuzden(n)))
        + '<p class="kucuk soluk">YÖK’ün dönüşüm tablosunun oranı kullanıldı. Bazı üniversitelerin kendi tablosu farklıdır; başvuruda transkriptindeki değer geçerlidir.</p>';
    },
  },
  net: {
    hukuki: false, ad: 'Net hesabı', ikon: ikon('belge'), ozet: 'TYT, AYT, LGS, KPSS, ALES, DGS',
    alanlar: [
      { ad: 'sinav', etiket: 'Sınav', tip: 'select', secenekler: Object.entries(SINAVLAR).map(([a, [ad]]) => [a, ad]) },
      { ad: 'dersler', etiket: 'Doğru ve yanlışların', tip: 'tablo', ekle: 'Bölüm ekle', varsayilan: SINAVLAR.tyt[2].map((ad) => ({ ad })),
        sutunlar: [{ ad: 'ad', etiket: 'Bölüm', tip: 'text', gen: 2 }, { ad: 'dogru', etiket: 'Doğru', tip: 'number' }, { ad: 'yanlis', etiket: 'Yanlış', tip: 'number' }] },
    ],
    // Sınav değişince bölümler de değişir (sayı girilmediyse)
    degisti: (ad, v) => (ad === 'sinav' && v.dersler.every((d) => d.dogru === '' && d.yanlis === '') ? { dersler: SINAVLAR[v.sinav][2].map((x) => ({ ad: x })) } : null),
    hesapla(v) {
      const r = e.sinavNeti(v.dersler, SINAVLAR[v.sinav][1]);
      if (!r.satirlar.length) return uyari('En az bir bölümün doğru sayısını yaz.');
      const topla = (a) => r.satirlar.reduce((t, x) => t + x[a], 0);
      return kutu('Toplam netin', say(r.toplam), `${say(topla('dogru'))} doğru, ${say(topla('yanlis'))} yanlış`)
        + satirlar(r.satirlar.map((x) => [x.ad || 'Bölüm', say(x.net)]))
        + '<p class="kucuk soluk">Puan hesaplanmaz: puan, o yıl sınava giren herkesin sonucuna göre belirlenir.</p>';
    },
  },
  calisma: {
    hukuki: false, ad: 'Sınava yetişir miyim?', ikon: ikon('takvim'), ozet: 'Günde kaç sayfa çalışmalıyım?',
    alanlar: [
      { ad: 'tarih', etiket: 'Sınav günü', tip: 'date', zorunlu: true },
      { ad: 'toplam', etiket: 'Toplam sayfa', tip: 'number', zorunlu: true },
      { ad: 'biten', etiket: 'Bitirdiğin sayfa', tip: 'number', varsayilan: 0 },
      { ad: 'haftalik', etiket: 'Haftada kaç gün çalışırsın?', tip: 'number', varsayilan: 6 },
      { ad: 'tekrar', etiket: 'Sona kaç gün tekrar bırakalım?', tip: 'number', varsayilan: 2 },
    ],
    hesapla(v) {
      const gun = gunFarki(bugun(), v.tarih), kalan = Math.max(0, +v.toplam - (+v.biten || 0)), tekrar = +v.tekrar || 0, hafta = Math.min(7, +v.haftalik || 7);
      if (gun <= 0) return uyari('Sınav günü bugünden sonra olmalı.');
      if (!kalan) return kutu('Hepsi bitmiş', 'Tekrara geç', `Sınava ${gun} gün var.`);
      const calis = Math.floor((gun - tekrar) * hafta / 7);
      if (calis < 1) return uyari('Bu tekrar süresiyle çalışma günü kalmıyor.', 'Tekrar gününü azalt.');
      return kutu('Çalıştığın her gün', `${say(Math.ceil(kalan / calis))} sayfa`, `Sınava ${gun} gün, ${calis} çalışma günün var. Son ${tekrar} gün tekrara kalır.`)
        + satirlar([['Haftada', `${say(Math.ceil(kalan / calis * hafta))} sayfa`], ['Kalan', `${say(kalan)} sayfa`], ['Sınav', tarihYaz(v.tarih)]]);
    },
  },
  yilsonu: {
    hukuki: false, ad: 'Yıl sonu ve belge', ikon: ikon('okul'), ozet: 'Geçiyor muyum, takdir alır mıyım?',
    alanlar: [{ ad: 'dersler', etiket: 'Derslerin', tip: 'tablo', satir: 5, ekle: 'Ders ekle',
      sutunlar: [{ ad: 'ad', etiket: 'Ders', tip: 'text', gen: 2 }, { ad: 'saat', etiket: 'Saat', tip: 'number' }, { ad: 'd1', etiket: '1. dön.', tip: 'number' }, { ad: 'd2', etiket: '2. dön.', tip: 'number' }] }],
    ek: '<p class="kucuk soluk">Saat: dersin haftalık ders saati. İki dönem puanı da yazılan dersler hesaba girer.</p>',
    hesapla(v) {
      const r = e.liseYilSonu(v.dersler);
      if (r.hata) return uyari(r.hata);
      const D = { dogrudan: 'Doğrudan geçiyorsun', sorumlu: 'Sorumlu geçiyorsun', tekrar: 'Sınıf tekrarı görünüyor' };
      return kutu(`Yıl sonu başarı puanın ${say(r.puani)}`, D[r.durum], r.kalan.length ? `Başarısız: ${esc(r.kalan.map((x) => x.ad || 'adsız ders').join(', '))}` : 'Yazdığın bütün derslerden başarılısın.', r.durum === 'tekrar')
        + satirlar([['1. dönem ağırlıklı ortalama', `${say(r.donem1)}${r.belge1 ? ` · ${r.belge1}` : ''}`], ['2. dönem ağırlıklı ortalama', `${say(r.donem2)}${r.belge2 ? ` · ${r.belge2}` : ''}`]])
        + '<p class="kucuk soluk">Lise içindir. Ders geçme: iki dönem ortalaması 50 ya da ikinci dönem puanı 70. Belge: ağırlıklı ortalama 70 teşekkür, 85 takdir; davranış puanının 100 olması gerekir. Alt sınıftan sorumlu dersler ve doğrudan başarı aranan dersler hesapta yok. Dayanak: MEB Ortaöğretim Kurumları Yön. m.56–58, 160.</p>';
    },
  },
  lisedevam: {
    hukuki: false, ad: 'Lise devamsızlık', ikon: ikon('sira'), ozet: 'Özürsüz 10, toplam 30 gün',
    alanlar: [
      { ad: 'ozursuz', etiket: 'Özürsüz devamsızlığın (gün)', tip: 'number', zorunlu: true, ipucu: 'Yarım gün için 0,5' },
      { ad: 'ozurlu', etiket: 'Özürlü, raporlu, izinli (gün)', tip: 'number', varsayilan: 0 },
    ],
    hesapla(v) {
      const r = e.liseDevam(+v.ozursuz, +v.ozurlu || 0), kalan = Math.min(r.ozursuz, r.toplam);
      return (r.asildi ? uyari('Devamsızlık sınırını aşmış görünüyorsun.', 'Sınır aşılırsa puanlar ne olursa olsun başarısız sayılırsın. Kaydı okuldan kontrol et; teslim etmediğin rapor varsa hemen sor.')
        : kutu('Daha kaçırabileceğin özürsüz gün', `${say(kalan)} gün`, `Toplam hakkından ${say(r.toplam)} gün kaldı.`, kalan < 2))
        + '<p class="kucuk soluk">Uzun tedavi gibi bazı durumlarda toplam sınır daha yüksektir. Dayanak: MEB Ortaöğretim Kurumları Yön. m.36.</p>';
    },
  },
};
