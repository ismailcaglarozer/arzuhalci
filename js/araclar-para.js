// İş, para, ev ve alışveriş araçları: ekran tanımları. Hesaplar: para.js
import * as p from './para.js';
import { BORDRO, SABITLER } from './sabitler.js';
import { tl, esc, tarihYaz, bugun } from './ortak.js';
import { gunEkle, caymaSonGun, garantiBitis, ayEkle, hakemHeyetiMi, issizlikSuresi } from './kurallar.js';
import { ikon } from './ikonlar.js';
import { sutunlar } from './gorsel3d.js';
import { kutu, uyari, say, satirlar, maddeler, gunKutusu } from './sonuc.js';

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const kisa = (x) => say(x, 0) + ' TL';

export default {
  netmaas: {
    ad: 'Brütten nete maaş', ikon: ikon('borc'), ozet: 'Elime ay ay ne geçer?',
    alanlar: [{ ad: 'brut', etiket: 'Aylık brüt ücret (TL)', tip: 'number', zorunlu: true, ipucu: `Asgari ücret: ${say(BORDRO.asgariBrut)}` }],
    hesapla(v) {
      if (+v.brut < BORDRO.asgariBrut) return uyari(`${BORDRO.yil} brüt asgari ücreti ${tl(BORDRO.asgariBrut)}. Tam zamanlı çalışana bunun altı ödenemez.`, 'Yarı zamanlıysan bordrondaki net tutara bak; bu araç tam ay üzerinden hesaplar.');
      const r = p.netMaas(+v.brut), ilk = r.aylar[0].net, son = r.aylar[11].net;
      return kutu('Ocak ayında eline geçen', tl(ilk), ilk === son ? 'Yıl boyunca aynı kalır.' : `Vergi dilimi yükseldikçe düşer; Aralık’ta ${tl(son)}.`)
        + satirlar([['Aylık ortalama net', tl(r.yillik / 12)], ['Yıllık net', tl(r.yillik)], ['SGK ve işsizlik payın (ayda)', tl(r.kesinti)], ['Damga vergisi (ayda)', tl(r.damga)]])
        + `<details class="kart"><summary>Ay ay göster</summary><div class="dokum">${r.aylar.map((a, i) => `<div><span>${AYLAR[i]}</span><strong>${tl(a.net)}</strong></div>`).join('')}</div></details>`
        + `<p class="kucuk soluk">${BORDRO.yil} rakamlarıyla, yıl boyu aynı işte ve aynı ücretle çalıştığın varsayıldı. Engellilik indirimi, BES, sendika aidatı, yemek ve yol ödemesi hesapta yok.</p>`;
    },
  },
  tatil: {
    ad: 'Bayramda çalışma', ikon: ikon('gunes'), ozet: 'Resmî tatilde ek ücretim ne?',
    alanlar: [
      { ad: 'brut', etiket: 'Aylık brüt ücret (TL)', tip: 'number', zorunlu: true },
      { ad: 'gun', etiket: 'Kaç tatil günü çalıştın?', tip: 'number', zorunlu: true, varsayilan: 1 },
    ],
    hesapla: (v) => kutu('Maaşına eklenecek (brüt)', tl(+v.brut / 30 * +v.gun), `${say(+v.gun)} gün × günlük ${tl(+v.brut / 30)}`)
      + maddeler('Nasıl işler?', ['Ulusal bayram ve genel tatilde çalışmazsan o günün ücretini yine alırsın.', 'Çalışırsan her gün için ayrıca bir günlük ücret eklenir.', 'O hafta 45 saati de aştıysan fazla mesai ayrıca hesaplanır.'], 'İş K. m.47'),
  },
  issizlik: {
    ad: 'İşsizlik maaşı', ikon: ikon('kutu'), ozet: 'Ne kadar, kaç ay?',
    alanlar: [
      { ad: 'brut', etiket: 'Son 4 ayın ortalama brüt ücreti (TL)', tip: 'number', zorunlu: true },
      { ad: 'prim', etiket: 'Son 3 yılda prim günün', tip: 'number', zorunlu: true, ipucu: 'e-Devlet hizmet dökümünden' },
    ],
    hesapla(v) {
      const g = issizlikSuresi(+v.prim), r = p.issizlikOdenegi(+v.brut);
      return (g ? kutu('Aylık ödenek (damga vergisi sonrası)', tl(r.net), `${g / 30} ay sürer${r.tavanda ? ' · üst sınır uygulandı' : ''}`)
        : uyari('Son 3 yılda en az 600 gün prim gerekiyor.', `${say(600 - v.prim)} gün eksik görünüyor.`))
        + maddeler('Öteki şartlar', ['Kendi isteğinle ya da kendi kusurunla ayrılmamış olman gerekir.', 'Son 120 gün iş sözleşmesiyle çalışmış olman gerekir.', 'İŞKUR’a ayrılıştan sonraki 30 gün içinde başvur; geciktiğin günler ödenekten düşer.'], '4447 s.K. m.48, 50, 51');
    },
  },
  rapor: {
    ad: 'Rapor parası', ikon: ikon('kalp'), ozet: 'Raporluyken SGK ne öder?',
    alanlar: [
      { ad: 'brut', etiket: 'Son 12 ayın ortalama brüt ücreti (TL)', tip: 'number', zorunlu: true },
      { ad: 'gun', etiket: 'Rapor kaç gün?', tip: 'number', zorunlu: true },
      { ad: 'sebep', etiket: 'Sebep', tip: 'select', secenekler: [['hastalik', 'Hastalık'], ['kaza', 'İş kazası / meslek hastalığı']] },
      { ad: 'yatarak', etiket: 'Hastanede yatarak tedavi', tip: 'checkbox' },
    ],
    hesapla(v) {
      const kaza = v.sebep === 'kaza', r = p.raporParasi(+v.brut, +v.gun, { kaza, yatarak: v.yatarak });
      return (r.odenen ? kutu('SGK’nın ödeyeceği', tl(r.tutar), `${say(r.odenen)} gün × ${tl(r.gunluk)}`) : uyari('Hastalık raporunda ilk 2 gün için SGK ödeme yapmaz.'))
        + maddeler('Bilmen gerekenler', [kaza ? 'İş kazasında ilk günden ödenir, prim günü şartı aranmaz.' : 'Hastalıkta üçüncü günden başlar; son bir yılda en az 90 gün prim gerekir.', 'Ayakta tedavide günlük kazancın üçte ikisi, yatarak tedavide yarısı ödenir.', 'Son 12 ayda 180 günden az primin varsa hesaba katılan günlük kazanç, günlük brüt asgari ücretin iki katını geçemez; tutar burada yazandan düşük çıkabilir.'], '5510 s.K. m.17, 18');
    },
  },
  dogum: {
    ad: 'Doğum izni', ikon: ikon('bebek'), ozet: 'İzin ne zaman başlar, biter?',
    alanlar: [
      { ad: 'tarih', etiket: 'Tahmini doğum tarihi', tip: 'date', zorunlu: true },
      { ad: 'cogul', etiket: 'İkiz ya da daha fazla', tip: 'checkbox' },
      { ad: 'calis', etiket: 'Doktor onayıyla doğuma 2 hafta kalana kadar çalışacağım', tip: 'checkbox' },
    ],
    hesapla(v) {
      const once = v.cogul ? 70 : 56, kalan = v.calis ? 14 : once;
      return gunKutusu(gunEkle(v.tarih, -kalan), 'İzin başlangıcı') + gunKutusu(gunEkle(v.tarih, 112 + once - kalan), 'İzin bitişi', `Toplam ${(once + 112) / 7} hafta`)
        + maddeler('Nasıl sayılır?', [`Doğumdan önce ${once / 7}, sonra 16 hafta.`, 'Doğumdan önce kullanmadığın süre ve erken doğumda kalan süre, sonraya eklenir.', 'Doğum tahmini günden farklı olursa tarihler değişir; kesin gün için raporuna bak.'], 'İş K. m.74');
    },
  },
  kredi: {
    hukuki: false, ad: 'Kredi taksidi', ikon: ikon('hesap'), ozet: 'Ayda kaç, toplam kaç öderim?',
    alanlar: [
      { ad: 'tutar', etiket: 'Kredi tutarı (TL)', tip: 'number', zorunlu: true },
      { ad: 'faiz', etiket: 'Aylık faiz (%)', tip: 'number', zorunlu: true, ipucu: 'Örn. 3,19' },
      { ad: 'ay', etiket: 'Vade (ay)', tip: 'number', zorunlu: true, ipucu: 'Örn. 24' },
      { ad: 'tur', etiket: 'Kredi türü', tip: 'select', secenekler: [['ihtiyac', 'İhtiyaç (faize KKDF ve BSMV eklenir)'], ['konut', 'Konut (vergisiz)']] },
    ],
    hesapla(v) {
      const ay = Math.round(+v.ay);
      if (ay < 1 || ay > 480) return uyari('Vadeyi ay olarak yaz (1–480).');
      const r = p.krediTaksit(+v.tutar, +v.faiz, ay, v.tur === 'konut' ? 0 : 0.3);
      return kutu('Aylık taksit', tl(r.taksit), `Toplam ${tl(r.toplam)}; aldığından ${tl(r.fark)} fazla`)
        + sutunlar([{ ad: 'Aldığın', deger: +v.tutar, yazi: kisa(v.tutar), ton: 'yesil' }, { ad: 'Ödeyeceğin', deger: r.toplam, yazi: kisa(r.toplam), ton: 'muhur' }])
        + `<details class="kart"><summary>Hangi ay ne kadar borcum kalır?</summary><div class="dokum">${r.plan.map((x) => `<div><span>${x.no}. ay</span><strong>${kisa(x.kalan)}</strong></div>`).join('')}</div></details>
        <p class="kucuk soluk">${v.tur === 'konut' ? '' : 'Faizin üstüne %15 KKDF ve %15 BSMV eklendi. '}Dosya masrafı ve sigorta hesapta yok. Bankaları karşılaştırırken yıllık maliyet oranına bak.</p>`;
    },
  },
  pesin: {
    hukuki: false, ad: 'Peşin mi, taksit mi?', ikon: ikon('terazi'), ozet: 'Taksidin gizli faizi',
    alanlar: [
      { ad: 'pesin', etiket: 'Peşin fiyat (TL)', tip: 'number', zorunlu: true },
      { ad: 'taksit', etiket: 'Aylık taksit (TL)', tip: 'number', zorunlu: true },
      { ad: 'ay', etiket: 'Taksit sayısı', tip: 'number', zorunlu: true },
      { ad: 'getiri', etiket: 'Paran ayda net yüzde kaç kazandırıyor? (varsa)', tip: 'number' },
    ],
    hesapla(v) {
      const ay = Math.round(+v.ay);
      if (ay < 1 || !(+v.pesin > 0) || !(+v.taksit > 0)) return uyari('Fiyatı, taksidi ve taksit sayısını yaz.');
      const f = p.gizliFaiz(+v.pesin, +v.taksit, ay), fark = +v.taksit * ay - +v.pesin;
      if (f === 0) return kutu('Taksitle fazladan ödediğin', tl(0), 'Taksit farkı yok; ödemeyi zamana yaymanın maliyeti bulunmuyor.');
      const karsilastir = v.getiri === '' ? 'Paran bundan az kazandırıyorsa peşin ödemek daha ucuza gelir.' : f <= +v.getiri ? 'Paranın getirisi farktan yüksek: taksit daha ucuza geliyor.' : 'Taksidin faizi, paranın getirisinden yüksek: peşin daha ucuza geliyor.';
      return kutu('Taksidin aylık gizli faizi', `%${say(f)}`, `Toplam fark ${tl(fark)}`, v.getiri !== '' && f > +v.getiri)
        + `<div class="kart"><strong>${karsilastir}</strong><p class="kucuk soluk" style="margin:.3rem 0 0">İlk taksidin bir ay sonra ödendiği varsayıldı.</p></div>`;
    },
  },
  birikim: {
    hukuki: false, ad: 'Birikim hedefi', ikon: ikon('hedef'), ozet: 'Ayda ne ayırmalıyım?',
    alanlar: [
      { ad: 'hedef', etiket: 'Hedef tutar (TL)', tip: 'number', zorunlu: true },
      { ad: 'mevcut', etiket: 'Elindeki (TL)', tip: 'number', varsayilan: 0 },
      { ad: 'ay', etiket: 'Kaç ay sonra?', tip: 'number', zorunlu: true, varsayilan: 12 },
      { ad: 'getiri', etiket: 'Yıllık net getiri (%, isteğe bağlı)', tip: 'number' },
    ],
    hesapla(v) {
      const ay = Math.round(+v.ay);
      if (ay < 1) return uyari('Süreyi ay olarak yaz.');
      const r = p.birikim({ hedef: +v.hedef, mevcut: +v.mevcut || 0, ay, getiri: +v.getiri || 0 });
      return r.aylik ? kutu('Ayda ayırman gereken', tl(r.aylik), `${ay} ay boyunca`) + satirlar([['Kendi koyduğun', tl(r.kendi)], ['Getiri', tl(r.getiri)], ['Hedef', tl(v.hedef)]])
        : kutu('Elindeki hedefe yetiyor', tl(v.hedef), 'Ek birikim gerekmiyor.');
    },
  },
  kdv: {
    hukuki: false, ad: 'KDV', ikon: ikon('yuzde'), ozet: 'Dahil, hariç çevir',
    alanlar: [
      { ad: 'tutar', etiket: 'Tutar (TL)', tip: 'number', zorunlu: true },
      { ad: 'oran', etiket: 'KDV oranı', tip: 'select', secenekler: [['20', '%20'], ['10', '%10'], ['1', '%1']] },
      { ad: 'yon', etiket: 'Yazdığın tutar', tip: 'select', secenekler: [['dahil', 'KDV dahil'], ['haric', 'KDV hariç']] },
    ],
    hesapla(v) {
      const dahil = v.yon === 'dahil', r = p.kdv(+v.tutar, +v.oran, dahil);
      return kutu(dahil ? 'KDV hariç' : 'KDV dahil', tl(dahil ? r.haric : r.dahil), `KDV ${tl(r.kdv)}`);
    },
  },
  reel: {
    hukuki: false, ad: 'Zammım eridi mi?', ikon: ikon('cuzdan'), ozet: 'Zam enflasyonu geçti mi?',
    alanlar: [
      { ad: 'eski', etiket: 'Eski maaş (TL)', tip: 'number', zorunlu: true },
      { ad: 'yeni', etiket: 'Yeni maaş (TL)', tip: 'number', zorunlu: true },
      { ad: 'enflasyon', etiket: 'Aradaki enflasyon (%)', tip: 'number', zorunlu: true, ipucu: 'TÜİK tüketici enflasyonu' },
    ],
    hesapla(v) {
      if (!(+v.eski > 0)) return uyari('Eski maaşını yaz.');
      const r = p.reelDegisim(+v.eski, +v.yeni, +v.enflasyon), iyi = r.fark >= 0;
      return kutu(iyi ? 'Alım gücündeki artış' : 'Alım gücündeki kayıp', `%${say(Math.abs(r.reel))}`, `Zam %${say(r.zam)}, enflasyon %${say(+v.enflasyon)}`, !iyi)
        + sutunlar([{ ad: 'Eski', deger: +v.eski, yazi: kisa(v.eski) }, { ad: 'Gereken', deger: r.gereken, yazi: kisa(r.gereken), ton: 'sari' }, { ad: 'Yeni', deger: +v.yeni, yazi: kisa(v.yeni), ton: iyi ? 'yesil' : 'muhur' }]);
    },
  },
  yasalfaiz: {
    ad: 'Yasal faiz', ikon: ikon('yuzde'), ozet: 'Alacağım bugün ne kadar oldu?',
    alanlar: [
      { ad: 'tutar', etiket: 'Anapara (TL)', tip: 'number', zorunlu: true },
      { ad: 'bas', etiket: 'Faiz başlangıcı (temerrüt tarihi)', tip: 'date', zorunlu: true },
      { ad: 'son', etiket: 'Hesap tarihi', tip: 'date', varsayilan: 'bugun', zorunlu: true },
    ],
    hesapla(v) {
      const r = p.yasalFaiz(+v.tutar, v.bas, v.son);
      if (r.hata) return uyari(r.hata);
      return kutu('Faiziyle birlikte', tl(r.toplam), `Faiz ${tl(r.faiz)}`) + satirlar(r.donemler.map((d) => [`Yıllık %${d.oran}, ${say(d.gun)} gün`, tl(d.faiz)]))
        + (v.son > '2027-01-01' ? uyari('2027 oranı henüz girilmedi.', '1 Ocak 2027 sonrası için bilinen son oran kullanıldı.') : '')
        + maddeler('Bilmen gerekenler', ['Basit faizdir, faize faiz işlemez.', 'Oran 31 Temmuz 2026’da değişti: artık Merkez Bankası reeskont oranının %80’i, 2026 için %31. Öncesi %24.', 'Sözleşmede başka oran varsa ya da iş ticariyse faiz farklı olabilir. Kural olarak borçlu temerrüde düşünce başlar.'], '3095 s.K. m.1, 2');
    },
  },
  aidat: {
    ad: 'Aidat gecikmesi', ikon: ikon('ev'), ozet: 'Geciken aidata ne eklenir?',
    alanlar: [{ ad: 'tutar', etiket: 'Geciken aidat (TL)', tip: 'number', zorunlu: true }, { ad: 'gun', etiket: 'Kaç gün gecikti?', tip: 'number', zorunlu: true }],
    hesapla(v) {
      const g = +v.tutar * 0.05 * +v.gun / 30;
      return kutu('Toplam borç', tl(+v.tutar + g), `Gecikme tazminatı ${tl(g)}`) + maddeler('Kural', ['Gecikme tazminatı aylık %5; geciken gün kadar hesaplanır.', 'Fazlası isteniyorsa dayanağını yönetimden yazılı iste.'], 'Kat Mülkiyeti K. m.20');
    },
  },
  elektrik: {
    hukuki: false, ad: 'Bu cihaz ne yakıyor?', ikon: ikon('simsek'), ozet: 'Isıtıcı, klima, bilgisayar',
    alanlar: [
      { ad: 'watt', etiket: 'Güç (watt, etikette yazar)', tip: 'number', zorunlu: true, ipucu: 'Elektrikli ısıtıcı: 2.000' },
      { ad: 'saat', etiket: 'Günde kaç saat?', tip: 'number', zorunlu: true },
      { ad: 'fiyat', etiket: '1 kWh fiyatı (TL)', tip: 'number', zorunlu: true, ipucu: 'Faturandaki toplam ÷ kWh' },
    ],
    hesapla(v) {
      const k = +v.watt / 1000 * +v.saat * 30;
      return kutu('Ayda', tl(k * +v.fiyat), `${say(k, 1)} kWh · günde ${tl(k * +v.fiyat / 30)}`);
    },
  },
  iade: {
    ad: 'İade edebilir miyim?', ikon: ikon('torba'), ozet: 'Süren, hakkın, başvuru yerin',
    alanlar: [
      { ad: 'sorun', etiket: 'Ne oldu?', tip: 'select', secenekler: [['vazgectim', 'Vazgeçtim, istemiyorum'], ['ayipli', 'Bozuk, kusurlu ya da anlatılandan farklı'], ['gelmedi', 'Sipariş gelmedi']] },
      { ad: 'kanal', etiket: 'Nereden aldın?', tip: 'select', kosul: (v) => v.sorun === 'vazgectim', secenekler: [['internet', 'İnternet / telefon'], ['magaza', 'Mağaza']] },
      { ad: 'tarih', etiket: 'Teslim tarihi (gelmediyse sipariş tarihi)', tip: 'date', zorunlu: true },
      { ad: 'tutar', etiket: 'Tutar (TL)', tip: 'number' },
    ],
    hesapla(v) {
      const b = bugun(), nereye = v.tutar ? `<div class="kart kucuk"><strong>Satıcı çözmezse</strong><p style="margin:.3rem 0 0">${hakemHeyetiMi(+v.tutar) ? 'Tüketici Hakem Heyeti’ne e-Devlet’ten ücretsiz başvurabilirsin.' : `Tutar ${tl(SABITLER.hakemHeyetiSiniri)} ve üstünde: önce arabulucu, sonra Tüketici Mahkemesi.`}</p></div>` : '';
      if (v.sorun === 'vazgectim' && v.kanal === 'magaza') return uyari('Mağazadan aldığın sağlam ürünü iade etmek kanuni hak değil.', 'Mağaza kendi iade politikasını uygular; fişte ya da sitesinde yazar. Ürün kusurluysa hakkın var: yukarıdan onu seç.');
      if (v.sorun === 'vazgectim') {
        const son = caymaSonGun(v.tarih);
        return (b <= son ? gunKutusu(son, 'Cayma bildirimini en geç bu gün gönder', 'Gerekçe göstermene gerek yok.', { bas: b }) : uyari('14 günlük cayma süresi geçmiş görünüyor.', 'Satıcı seni cayma hakkı konusunda bilgilendirmediyse süre en fazla 1 yıl uzar.'))
          + maddeler('Dikkat', ['Bildirimi yazılı gönder, sonra ürünü 14 gün içinde yolla.', 'Kişiye özel üretilen, açılmış hijyen ürünü ve çabuk bozulan gibi bazı ürünlerde cayma hakkı yok.'], '6502 s.K. m.48; Mesafeli Sözleşmeler Yön.') + nereye;
      }
      if (v.sorun === 'gelmedi') {
        return gunKutusu(gunEkle(v.tarih, 30), 'En geç teslim günü', 'Satıcı daha kısa süre söz verdiyse o geçerli.', { sonGun: true })
          + maddeler('Süre geçtiyse', ['İnternetten ya da telefonla verdiğin siparişi feshedip paranı geri isteyebilirsin.', 'Feshi yazılı bildir, ekran görüntüsünü sakla.', 'Kişiye özel hazırlanan ürünlerde 30 gün sınırı uygulanmaz.'], 'Mesafeli Sözleşmeler Yön.') + nereye;
      }
      const alti = ayEkle(v.tarih, 6), iki = garantiBitis(v.tarih);
      return (b <= iki ? gunKutusu(iki, 'Hakkını en geç bu güne kadar kullan', b <= alti ? `${tarihYaz(alti)} gününe kadar çıkan kusurda, ürünün sağlam teslim edildiğini satıcı ispatlar.` : 'İlk 6 ay geçtiği için kusurun baştan var olduğunu senin göstermen gerekebilir.') : uyari('2 yıllık süre geçmiş görünüyor.', 'Garanti süresi daha uzunsa ya da kusur hileyle gizlendiyse hakkın sürebilir.'))
        + maddeler('Birini seç, satıcı uymak zorunda', ['Ürünü verip paranı geri al.', 'Üründe kal, indirim iste.', 'Ücretsiz onarım iste (aşırı masraf gerektirmiyorsa).', 'İmkân varsa kusursuz yenisiyle değişim iste.'], '6502 s.K. m.10–12') + nereye;
    },
  },
  birimfiyat: {
    hukuki: false, ad: 'Hangisi daha ucuz?', ikon: ikon('terazi'), ozet: 'Paket boylarını karşılaştır',
    alanlar: [{ ad: 'urunler', etiket: 'Ürünler (miktarı hep aynı birimle yaz: gram, litre, adet)', tip: 'tablo', satir: 2, ekle: 'Ürün ekle',
      sutunlar: [{ ad: 'ad', etiket: 'Ürün', tip: 'text', gen: 2 }, { ad: 'miktar', etiket: 'Miktar', tip: 'number' }, { ad: 'fiyat', etiket: 'Fiyat', tip: 'number' }] }],
    hesapla(v) {
      const u = v.urunler.map((x, i) => ({ ad: x.ad || `${i + 1}. ürün`, b: +x.fiyat / +x.miktar })).filter((x) => x.b > 0 && Number.isFinite(x.b)).sort((a, b) => a.b - b.b);
      if (u.length < 2) return uyari('En az iki ürünün miktarını ve fiyatını yaz.');
      return kutu('Daha ucuz olan', esc(u[0].ad), `En pahalısından %${say((1 - u[0].b / u.at(-1).b) * 100, 0)} ucuz`) + satirlar(u.map((x) => [x.ad, `${say(x.b, 4)} TL / birim`]));
    },
  },
  indirim: {
    hukuki: false, ad: 'İndirimli fiyat', ikon: ikon('etiket'), ozet: 'Üst üste indirim gerçekte kaç?',
    alanlar: [
      { ad: 'fiyat', etiket: 'Etiket fiyatı (TL)', tip: 'number', zorunlu: true },
      { ad: 'bir', etiket: 'İndirim (%)', tip: 'number', zorunlu: true },
      { ad: 'iki', etiket: 'Sepette ek indirim (%, varsa)', tip: 'number' },
      { ad: 'kupon', etiket: 'Kupon (TL, varsa)', tip: 'number' },
    ],
    hesapla(v) {
      if (!(+v.fiyat > 0)) return uyari('Etiket fiyatını yaz.');
      const s = Math.max(0, +v.fiyat * (1 - v.bir / 100) * (1 - (+v.iki || 0) / 100) - (+v.kupon || 0));
      return kutu('Ödeyeceğin', tl(s), `Gerçek indirim %${say((1 - s / +v.fiyat) * 100, 1)} · ${tl(+v.fiyat - s)} daha az`);
    },
  },
};
