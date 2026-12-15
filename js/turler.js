// Cüzdan kayıt türleri: hangi alanları sorar, hangi kanuni tarihleri üretir.
// sureler(kayit, bugun) → [{ etiket, tarih, aciklama, onem }]

import * as k from './kurallar.js';
import { SABITLER } from './sabitler.js';

const tl = (x) => Number(x).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';

export const TURLER = {
  siparis: {
    ad: 'Alışveriş / sipariş',
    ikon: '🛍️',
    alanlar: [
      { ad: 'baslik', etiket: 'Ne aldın?', tip: 'text', zorunlu: true, ipucu: 'Kulaklık, ayakkabı…' },
      { ad: 'satici', etiket: 'Nereden?', tip: 'text', ipucu: 'Mağaza / site' },
      { ad: 'teslim', etiket: 'Teslim tarihi', tip: 'date', zorunlu: true },
      { ad: 'tutar', etiket: 'Tutar (TL)', tip: 'number' },
      { ad: 'internet', etiket: 'İnternetten / uzaktan mı aldın?', tip: 'checkbox', varsayilan: true },
      { ad: 'garantiYil', etiket: 'Garanti süresi (yıl)', tip: 'number', varsayilan: 2 },
    ],
    sureler(r) {
      const s = [];
      if (r.internet) {
        s.push({ etiket: 'Cayma hakkı son gün', tarih: k.caymaSonGun(r.teslim), onem: 'yuksek',
          aciklama: 'İnternetten aldığın üründe 14 gün içinde gerekçe göstermeden cayabilirsin. Bildirimi bu tarihe kadar göndermen yeterli. Bazı ürünlerde cayma hakkı yoktur (kişiye özel üretilen, açılmış hijyen ürünü, çabuk bozulan gibi).' });
      }
      s.push({ etiket: 'Garanti bitişi', tarih: k.garantiBitis(r.teslim, Number(r.garantiYil) || 2), onem: 'normal',
        aciklama: 'Garanti süresince ücretsiz onarım isteyebilirsin. Onarım süresi en fazla 20 iş günü.' });
      return s;
    },
    bilgi(r) {
      const b = ['Ayıplı (kusurlu) ürün için seçimlik hakların: iade, indirim, ücretsiz onarım veya değişim.'];
      if (r.tutar) {
        b.push(k.hakemHeyetiMi(Number(r.tutar))
          ? `Sorun çıkarsa: ${tl(r.tutar)} < ${tl(SABITLER.hakemHeyetiSiniri)} → Tüketici Hakem Heyeti'ne e-Devlet'ten ücretsiz başvurabilirsin.`
          : `Sorun çıkarsa: tutar ${tl(SABITLER.hakemHeyetiSiniri)} ve üstü → Tüketici Mahkemesi (önce arabuluculuk).`);
      }
      return b;
    },
  },

  kira: {
    ad: 'Kira sözleşmesi',
    ikon: '🏠',
    alanlar: [
      { ad: 'baslik', etiket: 'Evin adresi', tip: 'text', zorunlu: true, ipucu: 'Moda Cad. No:5 D:3 Kadıköy/İstanbul' },
      { ad: 'baslangic', etiket: 'Sözleşme başlangıcı', tip: 'date', zorunlu: true },
      { ad: 'sureYil', etiket: 'Sözleşme süresi (yıl)', tip: 'number', varsayilan: 1 },
      { ad: 'kira', etiket: 'Aylık kira (TL)', tip: 'number', zorunlu: true },
      { ad: 'depozito', etiket: 'Depozito (TL)', tip: 'number' },
    ],
    sureler(r, bugun) {
      const yeniYil = k.sonrakiKiraYili(r.baslangic, bugun);
      // İlk süre bittiyse sözleşme yıllık uzamıştır (TBK m.347): şimdiki dönemin sonu bir sonraki yıldönümü.
      let bitis = k.yilEkle(r.baslangic, Number(r.sureYil) || 1);
      if (bitis <= bugun) bitis = yeniYil;
      const s = [{ etiket: 'Yeni kira yılı (zam dönemi)', tarih: yeniYil, onem: 'normal',
        aciklama: 'Zam, bir önceki kira yılının 12 aylık TÜFE ortalamasını geçemez. Hesapla → Kira artışı ile kontrol et.' }];
      if (bitis > bugun) {
        s.push({ etiket: 'Çıkacaksan bildirim son günü', tarih: k.kiraciBildirimSonGun(bitis), onem: 'yuksek',
          aciklama: 'Sözleşme bitiminden en az 15 gün önce ev sahibine yazılı bildirmezsen sözleşme 1 yıl uzar.' });
      }
      return s;
    },
    bilgi(r) {
      const b = ['Ev sahibi 10 yıllık uzama süresi dolmadan "süre bitti" diye seni çıkaramaz; çıkarma ancak kanundaki sebeplerle olur (TBK m.347).',
        'Taşınırken evi fotoğrafla/videoya çek; çıkışta depozito tartışmasında işine yarar.'];
      if (r.depozito && r.kira) {
        const d = k.depozitoKontrol(Number(r.depozito), Number(r.kira));
        if (d.fazla) b.unshift(`⚠️ Depozito en fazla 3 aylık kira (${tl(d.azami)}) olabilir. ${tl(d.fark)} fazla alınmış görünüyor.`);
      }
      return b;
    },
  },

  is: {
    ad: 'İş / staj',
    ikon: '💼',
    alanlar: [
      { ad: 'baslik', etiket: 'İşyeri', tip: 'text', zorunlu: true },
      { ad: 'giris', etiket: 'İşe giriş tarihi', tip: 'date', zorunlu: true },
      { ad: 'brut', etiket: 'Aylık brüt ücret (TL)', tip: 'number', ipucu: 'Bordrodaki brüt' },
      { ad: 'dogum', etiket: 'Doğum tarihin (izin için)', tip: 'date' },
      { ad: 'haftalikSaat', etiket: 'Haftada kaç saat çalışıyorsun?', tip: 'number' },
    ],
    sureler(r, bugun) {
      const s = [];
      const birYil = k.yilEkle(r.giris, 1);
      if (birYil > bugun) {
        s.push({ etiket: '1. yıl doluyor (kıdem ve izin hakkı)', tarih: birYil, onem: 'yuksek',
          aciklama: '1 yılı doldurunca kıdem tazminatı ve yıllık izin hakkın doğar.' });
      } else {
        s.push({ etiket: 'İş yıldönümü (yeni izin yılı)', tarih: k.sonrakiKiraYili(r.giris, bugun), onem: 'normal',
          aciklama: 'Her yıldönümünde yeni yıllık izin hakkın doğar.' });
      }
      return s;
    },
    bilgi(r, bugun) {
      const b = [];
      const izin = k.yillikIzin(r.giris, r.dogum, bugun);
      b.push(izin.gun ? `Yıllık izin hakkın: en az ${izin.gun} gün/yıl. ${izin.not}` : izin.not);
      if (r.brut) {
        const kd = k.kidemTazminati(r.giris, bugun, Number(r.brut));
        if (kd.hakVar) b.push(`Bugün kıdem tazminatı hakkı doğsa (yaklaşık): ${tl(kd.net)} net.`);
      }
      if (r.haftalikSaat && Number(r.haftalikSaat) > 45) {
        const fm = r.brut ? k.fazlaMesai(k.saatlikUcret(Number(r.brut)), Number(r.haftalikSaat), 4) : null;
        b.unshift(`⚠️ Haftada 45 saati aşan çalışma fazla mesaidir, %50 zamlı ödenmeli.${fm ? ` Aylık yaklaşık ${tl(fm.ucret)} brüt fazla mesai alacağı.` : ''} Bordronda görünüyor mu?`);
      }
      b.push('İşçilik alacaklarında zamanaşımı 5 yıl. Uyuşmazlıkta dava öncesi arabuluculuk zorunlu.');
      b.push('Not: Okulun zorunlu stajı iş sözleşmesi sayılmaz; kıdem, izin, fazla mesai hakları iş sözleşmesiyle çalışanlar içindir. Zorunlu stajda da iş kazası ve meslek hastalığı sigortası yapılmalıdır.');
      return b;
    },
  },

  ceza: {
    ad: 'Trafik / idari para cezası',
    ikon: '🚦',
    alanlar: [
      { ad: 'baslik', etiket: 'Ceza ne için?', tip: 'text', zorunlu: true, ipucu: 'Hız, park…' },
      { ad: 'teblig', etiket: 'Tebliğ tarihi (eline geçtiği gün)', tip: 'date', zorunlu: true },
      { ad: 'tutar', etiket: 'Tutar (TL)', tip: 'number' },
    ],
    sureler(r) {
      const t = k.idariCezaTarihleri(r.teblig, Number(r.tutar) || 0);
      return [
        { etiket: '%25 indirimli ödeme son gün', tarih: t.indirimSonGun, onem: 'yuksek',
          aciklama: t.indirimliTutar ? `Bu tarihe kadar ${tl(t.indirimliTutar)} ödersen yeter.` : 'Tebliğden itibaren 1 ay içinde ödersen dörtte üçünü ödersin. Trafik cezasında sonrasında her ay %5 faiz eklenir.' },
        { etiket: 'İtiraz son gün', tarih: t.itirazSonGun, onem: 'yuksek',
          aciklama: 'Haksız olduğunu düşünüyorsan sulh ceza hâkimliğine 15 gün içinde itiraz edebilirsin. Ödemek itiraz hakkını kaldırmaz.' },
      ];
    },
    bilgi() { return []; },
  },

  abonelik: {
    ad: 'Abonelik',
    ikon: '🔁',
    alanlar: [
      { ad: 'baslik', etiket: 'Abonelik', tip: 'text', zorunlu: true, ipucu: 'Spotify, spor salonu…' },
      { ad: 'yenileme', etiket: 'Sonraki yenileme tarihi', tip: 'date', zorunlu: true },
      { ad: 'periyotAy', etiket: 'Kaç ayda bir yenileniyor?', tip: 'number', varsayilan: 1 },
      { ad: 'tutar', etiket: 'Tutar (TL)', tip: 'number' },
    ],
    sureler(r, bugun) {
      let t = r.yenileme;
      const p = Number(r.periyotAy) || 1;
      while (t < bugun) t = k.ayEkle(t, p);
      return [{ etiket: 'Otomatik yenileme', tarih: t, onem: 'normal',
        aciklama: 'Kullanmıyorsan bu tarihten önce iptal et. Belirsiz süreli veya 1 yıldan uzun aboneliği istediğin zaman, gerekçesiz ve cezasız feshedebilirsin (6502 s.K. m.52). 1 yıldan kısa süreli veya taahhütlü abonelikte sözleşmendeki koşullara bak.' }];
    },
    bilgi(r) {
      return r.tutar ? [`Yılda yaklaşık ${tl(Number(r.tutar) * (12 / (Number(r.periyotAy) || 1)))}.`] : [];
    },
  },

  ozel: {
    ad: 'Başka bir süre',
    ikon: '📌',
    alanlar: [
      { ad: 'baslik', etiket: 'Ne?', tip: 'text', zorunlu: true, ipucu: 'Burs başvurusu, muayene…' },
      { ad: 'tarih', etiket: 'Son gün', tip: 'date', zorunlu: true },
      { ad: 'not', etiket: 'Not', tip: 'textarea' },
    ],
    sureler(r) {
      return [{ etiket: r.baslik, tarih: r.tarih, onem: 'normal', aciklama: r.not || '' }];
    },
    bilgi() { return []; },
  },
};

// Tüm kayıtlardan yaklaşan süreler (geçmişte kalanlar son 7 gün içinde ise gösterilir).
export function yaklasanlar(kayitlar, bugun) {
  const liste = [];
  for (const r of kayitlar) {
    const tur = TURLER[r.tur];
    if (!tur) continue;
    for (const s of tur.sureler(r, bugun)) {
      const kalan = k.gunFarki(bugun, s.tarih);
      if (kalan >= -7) liste.push({ ...s, kalan, kayit: r });
    }
  }
  return liste.sort((a, b) => a.kalan - b.kalan);
}
