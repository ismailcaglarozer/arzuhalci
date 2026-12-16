// Cüzdan kayıt türleri: hangi alanları sorar, hangi kanuni tarihleri üretir.
// sureler(kayit, bugun) → [{ etiket, tarih, aciklama, onem }]
// ozet(kayit) → listede tür adının yanında görünen kısa bilgi
// hesaplar(kayit) → [[araç, ön doldurulacak alanlar]]: kayıt sayfasında "İşine yarayacak araçlar"
// hukuki: true → kayıt sayfasında yasal uyarı notu çıkar

import * as k from './kurallar.js';
import { SABITLER } from './sabitler.js';
import { ikon } from './ikonlar.js';
import { GUNLUK_TURLER, odendiMi } from './turler-gunluk.js';

const tl = (x) => Number(x).toLocaleString('tr-TR', { maximumFractionDigits: 2 }) + ' TL';

export const TURLER = {
  siparis: {
    ad: 'Alışveriş / sipariş',
    hukuki: true, ozet: (r) => [r.satici, r.tutar && tl(r.tutar)].filter(Boolean).join(' · '),
    hesaplar: (r) => [['iade', { kanal: r.internet ? 'internet' : 'magaza', tarih: r.teslim, tutar: r.tutar }]],
    ikon: ikon('torba'),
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
        aciklama: 'Garanti süresince ücretsiz onarım isteyebilirsin. Telefon, bilgisayar, beyaz eşya gibi çoğu üründe onarım en fazla 20 iş günü sürebilir; azami süre garanti belgesinde yazar. 10 iş gününde bitmezse onarım bitene kadar benzer bir ürün isteyebilirsin.' });
      return s;
    },
    bilgi(r) {
      const b = ['Ayıplı (kusurlu) ürün için seçimlik hakların: iade, indirim, ücretsiz onarım veya değişim.'];
      if (r.internet) {
        // Mesafeli Sözleşmeler Yön. m.13/1, m.12/1 ve 5, m.10/1 (1.1.2026'da yürürlüğe giren hâli)
        b.push('Caydıysan ürünü, bildirimi gönderdiğin günden itibaren 14 gün içinde geri yolla. Satıcı, ürün belirttiği kargoya verildikten sonra 14 gün içinde teslimat ücreti dahil ödediğini iade eder.');
        b.push('Satıcının belirttiği kargoyla yollarsan iade masrafı senden istenemez.');
        b.push('Satıcı seni cayma hakkı konusunda gerektiği gibi bilgilendirmediyse 14 günle bağlı değilsin; süre en fazla 1 yıl uzar.');
      }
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
    hukuki: true, ozet: (r) => (r.kira ? `Ayda ${tl(r.kira)}` : ''),
    hesaplar: (r) => [['kira', { kira: r.kira }], ['aidat', {}]],
    ikon: ikon('ev'),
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
        if (d.fazla) b.unshift(`Dikkat: Depozito en fazla 3 aylık kira (${tl(d.azami)}) olabilir. ${tl(d.fark)} fazla alınmış görünüyor.`);
      }
      return b;
    },
  },

  is: {
    ad: 'İş / staj',
    hukuki: true,
    hesaplar: (r, bugun) => [['netmaas', { brut: r.brut }], ['kidem', { giris: r.giris, cikis: bugun, brut: r.brut }], ['izin', { giris: r.giris, dogum: r.dogum }], ['mesai', { brut: r.brut, saat: r.haftalikSaat }], ['rapor', { brut: r.brut }]],
    ikon: ikon('canta'),
    alanlar: [
      { ad: 'baslik', etiket: 'İşyeri', tip: 'text', zorunlu: true },
      { ad: 'giris', etiket: 'İşe giriş tarihi', tip: 'date', zorunlu: true },
      { ad: 'brut', etiket: 'Aylık brüt ücret (TL)', tip: 'number', ipucu: 'Bordrodaki brüt' },
      { ad: 'dogum', etiket: 'Doğum tarihin (izin için)', tip: 'date' },
      { ad: 'haftalikSaat', etiket: 'Haftada kaç saat çalışıyorsun?', tip: 'number' },
    ],
    sureler(r, bugun) {
      const s = [];
      const deneme = k.ayEkle(r.giris, 2); // İş K. m.15: deneme süresi en çok iki ay
      if (deneme > bugun) {
        s.push({ etiket: 'Deneme süresi en geç bu gün biter', tarih: deneme, onem: 'normal',
          aciklama: 'Sözleşmende deneme süresi varsa en çok 2 ay olabilir (toplu sözleşmeyle 4 ay). Bu sürede iki taraf da tazminatsız ayrılabilir; çalıştığın günlerin ücreti yine ödenir.' });
      }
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
        b.unshift(`Dikkat: Haftada 45 saati aşan çalışma fazla mesaidir, %50 zamlı ödenmeli.${fm ? ` Aylık yaklaşık ${tl(fm.ucret)} brüt fazla mesai alacağı.` : ''} Bordronda görünüyor mu?`);
      }
      b.push('İşçilik alacaklarında zamanaşımı 5 yıl. Uyuşmazlıkta dava öncesi arabuluculuk zorunlu.');
      b.push('Not: Okulun zorunlu stajı iş sözleşmesi sayılmaz; kıdem, izin, fazla mesai hakları iş sözleşmesiyle çalışanlar içindir. Zorunlu stajda da iş kazası ve meslek hastalığı sigortası yapılmalıdır.');
      return b;
    },
  },

  cikarildim: {
    ad: 'İşten çıkarıldım',
    hukuki: true,
    hesaplar: (r) => [['kidem', { giris: r.giris, cikis: r.cikis, brut: r.brut }], ['issizlik', { brut: r.brut, prim: r.primGun }]],
    ikon: ikon('kutu'),
    alanlar: [
      { ad: 'baslik', etiket: 'İşyeri', tip: 'text', zorunlu: true },
      { ad: 'teblig', etiket: 'Çıkarıldığın sana ne zaman bildirildi?', tip: 'date', zorunlu: true },
      { ad: 'cikis', etiket: 'İşten ayrılış tarihi (son gün)', tip: 'date', zorunlu: true },
      { ad: 'giris', etiket: 'İşe giriş tarihi', tip: 'date', zorunlu: true },
      { ad: 'isci30', etiket: 'İşyerinde (aynı işkolundaki şubelerle) 30 veya daha fazla çalışan var mı?', tip: 'select',
        secenekler: [['bilmiyorum', 'Bilmiyorum'], ['evet', 'Evet'], ['hayir', 'Hayır']] },
      { ad: 'brut', etiket: 'Aylık brüt ücret (TL)', tip: 'number', ipucu: 'Bordrodaki brüt' },
      { ad: 'primGun', etiket: 'Son 3 yılda kaç gün primin var?', tip: 'number', ipucu: 'e-Devlet hizmet dökümünden' },
    ],
    sureler(r) {
      const s = [];
      if (r.isci30 !== 'hayir' && k.iseIadeKidemiVar(r.giris, r.cikis)) {
        s.push({ etiket: 'İşe iade için arabulucu son günü', tarih: k.iseIadeSonGun(r.teblig), onem: 'yuksek',
          aciklama: 'Bildirimin eline geçmesinden itibaren 1 ay (İş K. m.20). Adliyedeki arabuluculuk bürosuna başvurulur. Anlaşma olmazsa son tutanaktan itibaren 2 hafta içinde dava açılır. Bu süre kaçarsa işe iade istenemez.' });
      }
      s.push({ etiket: 'İşsizlik ödeneği başvurusu son gün', tarih: k.issizlikBasvuruSonGun(r.cikis), onem: 'yuksek',
        aciklama: 'İŞKUR’a ayrılıştan sonraki 30 gün içinde başvur (e-Devlet’ten olur). Geç kalırsan hak tamamen yanmaz ama geciktiğin günler ödenekten düşer (4447 m.48).' });
      return s;
    },
    bilgi(r) {
      const b = [];
      if (r.isci30 === 'hayir') b.push('30’dan az çalışanı olan işyerinde işe iade istenemez; kıdem, ihbar ve diğer alacaklar ise istenebilir.');
      else if (!k.iseIadeKidemiVar(r.giris, r.cikis)) b.push('İşe iade için en az 6 aylık kıdem gerekir; ödenmeyen ücret ve ihbar tazminatı yine istenebilir.');
      else b.push('İşe iade koşulları: 30 veya daha fazla çalışan, en az 6 ay kıdem ve belirsiz süreli sözleşme (m.18). Feshin geçerli sebebe dayandığını işveren ispatlar.');
      if (r.brut) {
        const kd = k.kidemTazminati(r.giris, r.cikis, Number(r.brut));
        const ih = k.ihbarTazminati(r.giris, r.cikis, Number(r.brut));
        b.push(kd.hakVar ? `Kıdem tazminatı yaklaşık ${tl(kd.net)} net (haklı bir sebeple çıkarılmadıysan).` : 'Kıdem tazminatı için en az 1 yıl çalışmış olmak gerekir.');
        b.push(`İhbar süren ${ih.hafta} hafta. Bu süre tanınmadan çıkarıldıysan ihbar tazminatı yaklaşık ${tl(ih.brut)} brüt.`);
      }
      if (r.primGun !== '' && r.primGun !== undefined) {
        const g = k.issizlikSuresi(Number(r.primGun));
        b.push(g ? `Prim gününe göre işsizlik ödeneği süresi ${g} gün. Ayrıca son 120 gün hizmet akdiyle çalışmış olman ve kendi isteğinle ya da kendi kusurunla ayrılmamış olman gerekir.`
          : 'İşsizlik ödeneği için son 3 yılda en az 600 gün prim gerekir.');
      }
      b.push('Boş kâğıt, ibraname ya da istifa dilekçesi imzalaman istenirse okumadan ve bir hukukçuya sormadan imzalama.');
      b.push('SGK çıkış kodunu e-Devlet’ten kontrol et; kod işsizlik ödeneğini etkiler.');
      b.push('Alacaklar için de önce arabulucuya gidilir. Kıdem, ihbar ve izin ücretinde zamanaşımı 5 yıl.');
      return b;
    },
  },

  ceza: {
    ad: 'Trafik / idari para cezası',
    hukuki: true, ozet: (r) => (r.tutar ? tl(r.tutar) : ''),
    hesaplar: (r) => [['ceza', { teblig: r.teblig, tutar: r.tutar }]],
    ikon: ikon('isik'),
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

  arac: {
    ad: 'Araç / motor',
    hukuki: true, hesaplar: () => [['yakit', {}]],
    ikon: ikon('araba'),
    alanlar: [
      { ad: 'baslik', etiket: 'Araç', tip: 'text', zorunlu: true, ipucu: 'Plaka ya da model' },
      { ad: 'sigorta', etiket: 'Trafik sigortası bitişi', tip: 'date' },
      { ad: 'kasko', etiket: 'Kasko bitişi (varsa)', tip: 'date' },
      { ad: 'muayene', etiket: 'Muayene geçerlilik sonu (ruhsatta yazar)', tip: 'date' },
      { ad: 'mtv', etiket: 'Motorlu taşıtlar vergisi ödüyorum', tip: 'checkbox', varsayilan: true },
    ],
    sureler(r, bugun) {
      const s = [];
      if (r.sigorta) s.push({ etiket: 'Trafik sigortası bitiyor', tarih: r.sigorta, onem: 'yuksek', aciklama: 'Zorunlu sigortası olmayan araç muayeneye de alınmaz (KTK m.34). Bitmeden birkaç yerden teklif al.' });
      if (r.kasko) s.push({ etiket: 'Kasko bitiyor', tarih: r.kasko, onem: 'normal', aciklama: 'Yenilemeden önce teklifleri karşılaştır.' });
      if (r.muayene) s.push({ etiket: 'Muayene son gün', tarih: r.muayene, onem: 'yuksek', aciklama: 'Randevuyu önceden al. Muayenesiz araçla trafiğe çıkmanın para cezası var (KTK m.34).' });
      if (r.mtv) { // 197 s.K. m.9: Ocak ve Temmuz aylarında iki eşit taksit
        const y = Number(bugun.slice(0, 4));
        const t = [`${y}-01-31`, `${y}-07-31`, `${y + 1}-01-31`].find((x) => x >= bugun);
        s.push({ etiket: `MTV ${t.slice(5, 7) === '01' ? '1' : '2'}. taksit son gün`, tarih: t, onem: 'normal', aciklama: 'Motorlu taşıtlar vergisi Ocak ve Temmuz aylarında iki eşit taksitte ödenir. Ayrıca bildirim gelmez.' });
      }
      return s;
    },
    bilgi(r) { return r.sigorta || r.kasko || r.muayene || r.mtv ? [] : ['Takip etmek için en az bir tarih gir.']; },
  },

  borc: {
    ad: 'Borç (verdim / aldım)',
    hukuki: true, ozet: (r) => `${r.yon === 'aldim' ? 'Aldım' : 'Verdim'} · ${tl(r.tutar)}`,
    hesaplar: (r) => [['yasalfaiz', { tutar: r.tutar, bas: r.vade }]],
    ikon: ikon('borc'),
    alanlar: [
      { ad: 'yon', etiket: 'Hangisi?', tip: 'select', secenekler: [['verdim', 'Borç verdim'], ['aldim', 'Borç aldım']] },
      { ad: 'baslik', etiket: 'Kiminle?', tip: 'text', zorunlu: true },
      { ad: 'tutar', etiket: 'Tutar (TL)', tip: 'number', zorunlu: true },
      { ad: 'tarih', etiket: 'Verildiği tarih', tip: 'date', zorunlu: true },
      { ad: 'vade', etiket: 'Kararlaştırılan ödeme günü (varsa)', tip: 'date' },
      { ad: 'istem', etiket: 'Gün konuşulmadıysa: geri ödeme ilk ne zaman istendi?', tip: 'date' },
    ],
    sureler(r) {
      const verdim = r.yon !== 'aldim';
      if (r.vade) return [{ etiket: verdim ? 'Sana ödeme günü' : 'Ödeme günün', tarih: r.vade, onem: 'yuksek', aciklama: verdim ? 'Bu tarihte ödenmezse yazılı olarak iste.' : 'Gecikeceksen önceden haber ver ve yeni tarihi yazılı kararlaştır.' }];
      if (r.istem) {
        return [{ etiket: 'Altı haftalık ödeme süresi doluyor', tarih: k.oduncIadeGunu(r.istem), onem: 'yuksek',
          aciklama: 'Ödeme günü kararlaştırılmadıysa borçlu, ilk istemden itibaren altı hafta geçmeden ödemek zorunda değildir (TBK m.392).' }];
      }
      return [];
    },
    bilgi(r) {
      const b = [`${r.yon === 'aldim' ? 'Aldığın' : 'Verdiğin'} tutar: ${tl(r.tutar)}.`];
      if (!r.vade && !r.istem) b.push('Ödeme günü konuşulmadıysa, geri ödeme yazılı istendikten altı hafta sonra talep edilebilir hâle gelir. İstendiği tarihi girersen sayalım.');
      b.push('Ticari olmayan borçta faiz, ancak kararlaştırıldıysa istenir (TBK m.387).');
      b.push('Elden verme, havale yap ve açıklamaya "borç" yaz. Mesajlaşmaları sakla.');
      b.push('Genel zamanaşımı, borcun istenebilir olduğu günden itibaren 10 yıl (TBK m.146, 149).');
      return b;
    },
  },

  abonelik: {
    ad: 'Abonelik',
    hukuki: true, ozet: (r) => (r.tutar ? tl(r.tutar) : ''),
    ikon: ikon('dongu'),
    alanlar: [
      { ad: 'baslik', etiket: 'Abonelik', tip: 'text', zorunlu: true, ipucu: 'Spotify, spor salonu…' },
      { ad: 'yenileme', etiket: 'Sonraki yenileme tarihi', tip: 'date', zorunlu: true },
      { ad: 'periyotAy', etiket: 'Kaç ayda bir yenileniyor?', tip: 'number', varsayilan: 1 },
      { ad: 'tutar', etiket: 'Tutar (TL)', tip: 'number' },
    ],
    sureler(r, bugun) {
      // Her dönem ilk tarihten sayılır: 31'inde yenilenen abonelik Şubat'tan sonra 28'e kaymasın.
      const p = Math.max(1, Math.round(Number(r.periyotAy)) || 1);
      let t = r.yenileme;
      for (let n = 1; t < bugun; n += 1) t = k.ayEkle(r.yenileme, n * p);
      return [{ etiket: 'Otomatik yenileme', tarih: t, onem: 'normal',
        aciklama: 'Kullanmıyorsan bu tarihten önce iptal et. Belirsiz süreli veya 1 yıldan uzun aboneliği istediğin zaman, gerekçesiz ve cezasız feshedebilirsin (6502 s.K. m.52). 1 yıldan kısa süreli veya taahhütlü abonelikte sözleşmendeki koşullara bak.' }];
    },
    bilgi(r) {
      const b = r.tutar ? [`Yılda yaklaşık ${tl(Number(r.tutar) * (12 / (Number(r.periyotAy) || 1)))}.`] : [];
      // 6502 m.52/3-5
      b.push('Belirli süreli aboneliğe "süre bitince kendiliğinden uzar" şartı konamaz; uzaması için senin talebin ya da onayın gerekir.');
      b.push('İptal yöntemi, abone olurken kullanılandan daha zor olamaz. Süresinde kapatılmazsa sonrası için ücret istenemez.');
      return b;
    },
  },

  ...GUNLUK_TURLER,

  ozel: {
    ad: 'Başka bir şey',
    ikon: ikon('igne'),
    alanlar: [
      { ad: 'baslik', etiket: 'Ne?', tip: 'text', zorunlu: true, ipucu: 'Burs başvurusu, seri no, fikir…' },
      { ad: 'tarih', etiket: 'Son gün ya da tarih (varsa)', tip: 'date' },
      { ad: 'not', etiket: 'Not', tip: 'textarea' },
    ],
    sureler: (r) => (r.tarih ? [{ etiket: r.baslik, tarih: r.tarih, onem: 'normal', aciklama: r.not || '' }] : []),
    bilgi() { return []; },
  },

  // Araç ekranından kaydedilen hesap: { arac, girdi, ozet }. Elle eklenmez; açılınca araç ekranı dolu gelir.
  hesap: { gizli: true, ad: 'Hesap', ikon: ikon('hesapla'), alanlar: [], sureler: () => [], bilgi: () => [], ozet: (r) => r.sonuc || '' },
};

// Tek kaydın süreleri. Tarihi eksik ya da bozuk kayıt (elle düzenlenmiş yedek gibi) ekranı kilitlemez;
// ama sessizce de atlanmaz: okunamadi true ise ekran kullanıcıyı uyarır.
function oku(r, bugun) {
  try {
    const hepsi = TURLER[r.tur].sureler(r, bugun).map((s) => ({ ...s, kalan: k.gunFarki(bugun, s.tarih), kayit: r }));
    const sureler = hepsi.filter((s) => Number.isFinite(s.kalan));
    return { sureler, okunamadi: sureler.length < hepsi.length };
  } catch { return { sureler: [], okunamadi: true }; }
}
export const kayitSureleri = (r, bugun) => oku(r, bugun).sureler;
export const okunamadi = (r, bugun) => oku(r, bugun).okunamadi;

// Tüm kayıtlardan yaklaşan süreler (geçmişte kalanlar son 7 gün içinde ise gösterilir).
export function yaklasanlar(kayitlar, bugun) {
  const siradaki = (r) => {
    let l = kayitSureleri(r, bugun);
    // Ödenmiş dönem atlanır, sıradaki gelir. Yinelenmeyen faturada sıradaki yoktur: aynı gün döner ve elenir.
    for (let i = 0; i < 24 && l.length && l.every((s) => odendiMi(kayitlar, r, s.tarih)); i += 1) {
      l = kayitSureleri(r, k.gunEkle(l[0].tarih, 1)).map((s) => ({ ...s, kalan: k.gunFarki(bugun, s.tarih) }));
    }
    return l.filter((s) => !odendiMi(kayitlar, r, s.tarih));
  };
  return kayitlar.flatMap(siradaki).filter((s) => s.kalan >= -7).sort((a, b) => a.kalan - b.kalan);
}
