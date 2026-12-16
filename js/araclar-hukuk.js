// Ceza ve dava araçları: ekran tanımları. Hesaplar: ceza-kurallar.js
import * as c from './ceza-kurallar.js';
import { tarihYaz, tl } from './ortak.js';
import { ikon } from './ikonlar.js';
import { kutu, uyari, say, satirlar, maddeler, gunKutusu } from './sonuc.js';

const SURE = (ad) => [{ ad: 'yil', etiket: 'Yıl', baslik: ad, tip: 'number', yan: true }, { ad: 'ay', etiket: 'Ay', tip: 'number', yan: true }, { ad: 'gun', etiket: 'Gün', tip: 'number', yan: true }];
const YAS = { ad: 'yas', etiket: 'Suç tarihindeki yaş', tip: 'select', secenekler: [['yetiskin', '18 ve üstü'], ['15-18', '15–18'], ['12-15', '12–15']] };
const ayYaz = (ay) => c.sureYaz({ yil: Math.floor(ay / 12), ay: Math.floor(ay % 12), gun: 0 });
const ustSinir = (v) => (v.tur === 'sureli' ? +v.yil : v.tur);
const ORANLAR = {
  genel: ['1/2', 'Genel kural: yarısı'],
  ucte2: ['2/3', 'Öldürme, işkence, özel hayata karşı suçlar, örgüt: üçte ikisi'],
  tekerrur: ['2/3', 'Tekerrür: üçte ikisi'],
  dortte3: ['3/4', 'Nitelikli cinsel suçlar, uyuşturucu ticareti: dörtte üçü'],
  ikinci: ['3/4', 'İkinci defa tekerrür: dörtte üçü'],
};

export default {
  basvuru: {
    ad: 'Karar geldi, son gün ne?', ikon: ikon('takvim'), ozet: 'İtiraz, istinaf, temyiz, dava açma',
    alanlar: [
      { ad: 'tur', etiket: 'Ne yapacaksın?', tip: 'select', secenekler: Object.entries(c.BASVURULAR).map(([a, [ad]]) => [a, ad]) },
      { ad: 'teblig', etiket: 'Tebliğ tarihi (eline geçtiği gün)', tip: 'date', zorunlu: true },
    ],
    hesapla(v) {
      const r = c.basvuruSonGun(v.tur, v.teblig), [, miktar, birim, dayanak, nereye] = c.BASVURULAR[v.tur];
      return gunKutusu(r.son, 'Son gün', `Süre ${miktar} ${birim === 'hafta' ? 'hafta' : 'gün'}.${r.son !== r.ham ? ` ${tarihYaz(r.ham)} tatil olduğu için kaydı.` : ''}`, { sonGun: true })
        + (r.adliTatil ? uyari('Son gün adli tatile (20 Temmuz–31 Ağustos) rastlıyor.', 'Bazı işlerde süre uzar, bazılarında uzamaz. Uzayacağına güvenme, bu tarihe kadar başvur.') : '')
        + maddeler('Nereye, nasıl?', [nereye, 'Zarfı sakla, tebliğ tarihinin fotoğrafını çek.', 'Kararın sonunda yazan süreyi de oku. Farklıysa hemen bir avukata göster.'], dayanak);
    },
  },
  sikayet: {
    ad: 'Şikâyet süresi', ikon: ikon('saat'), ozet: 'Şikâyete bağlı suçta son gün',
    alanlar: [
      { ad: 'ogrenme', etiket: 'Olayı ve yapanı öğrendiğin gün', tip: 'date', zorunlu: true },
      { ad: 'hakaret', etiket: 'Suç hakaret', tip: 'checkbox' },
      { ad: 'fiil', etiket: 'Hakaretin yapıldığı gün', tip: 'date', zorunlu: true, kosul: (v) => v.hakaret },
    ],
    hesapla(v) {
      const r = c.sikayetSonGun(v.ogrenme, v.fiil, v.hakaret);
      return gunKutusu(r.son, 'Şikâyet için son gün', r.ikiYil ? 'Hakarette fiilden itibaren 2 yıl sınırı daha önce doluyor.' : 'Öğrenmeden itibaren 6 ay.', { sonGun: true })
        + maddeler('Bilmen gerekenler', ['Savcılığa, polise ya da jandarmaya başvurabilirsin.', 'Bu süre yalnız şikâyete bağlı suçlar içindir. Hangisi olduğunu bilmiyorsan bekleme, hemen başvur.', 'Deliller (mesaj, kamera kaydı) kaybolabilir; son günü bekleme.'], 'TCK m.73');
    },
  },
  zamanasimi: {
    ad: 'Zamanaşımı', ikon: ikon('kumsaati'), ozet: 'Dava ve ceza zamanaşımı',
    alanlar: [
      { ad: 'cesit', etiket: 'Hangisi?', tip: 'select', secenekler: [['dava', 'Dava zamanaşımı (kesin hüküm yok)'], ['ceza', 'Ceza zamanaşımı (hüküm kesinleşti)']] },
      { ad: 'tur', etiket: 'Ceza', tip: 'select', secenekler: [['sureli', 'Süreli hapis ya da adli para'], ['muebbet', 'Müebbet'], ['agir', 'Ağırlaştırılmış müebbet']] },
      { ad: 'yil', etiket: 'Dava: kanundaki üst sınır. Ceza: verilen ceza (yıl)', tip: 'number', zorunlu: true, kosul: (v) => v.tur === 'sureli', ipucu: 'Yalnız adli para ise 0' },
      YAS,
      { ad: 'tarih', etiket: 'Dava: suç tarihi. Ceza: kesinleşme tarihi', tip: 'date', zorunlu: true },
    ],
    hesapla(v) {
      if (v.cesit === 'ceza') {
        const r = c.cezaZamanasimi(ustSinir(v), v.yas, v.tarih);
        return gunKutusu(r.son, 'Ceza zamanaşımı dolar', ayYaz(r.ay)) + maddeler('Dikkat', ['Yakalama gibi işlemler zamanaşımını keser; süre yeniden işler.', 'İnfaz kesilirse süre kalan cezaya göre ayrıca hesaplanır.'], 'TCK m.68, 71');
      }
      const r = c.davaZamanasimi(ustSinir(v), v.yas, v.tarih);
      return gunKutusu(r.son, 'Kesilme yoksa dolar', ayYaz(r.ay)) + gunKutusu(r.uzamisSon, 'Kesilme varsa en geç', ayYaz(r.uzamisAy))
        + maddeler('Nasıl okunur?', ['Savcıda ifade, sorgu, tutuklama, iddianame ve mahkûmiyet süreyi keser. Süre baştan başlar, ama toplamda en çok yarısı kadar uzar.', 'Nitelikli hâl varsa üst sınırı ona göre yaz.', 'Zamanaşımının durduğu hâller ve çocuğa karşı bazı suçlardaki özel başlangıç hesapta yok.'], 'TCK m.66, 67');
    },
  },
  cezahesap: {
    ad: 'Ceza artırım ve indirim', ikon: ikon('terazi'), ozet: 'Temel cezadan sonuç cezaya',
    alanlar: [...SURE('Temel ceza'),
      { ad: 'adimlar', etiket: 'Artırım ve indirimler, uygulanma sırasıyla', tip: 'tablo', satir: 2, ekle: 'Adım ekle',
        sutunlar: [{ ad: 'islem', etiket: 'İşlem', tip: 'select', secenekler: [['indir', 'İndir'], ['artir', 'Artır']], varsayilan: 'indir', gen: 1.5 }, { ad: 'oran', etiket: 'Oran', tip: 'text', ipucu: '1/6' }, { ad: 'neden', etiket: 'Neden', tip: 'text', gen: 1.6 }] }],
    hesapla(v) {
      const r = c.cezaHesapla(v, v.adimlar);
      if (r.hata) return uyari(r.hata);
      return kutu('Sonuç ceza', c.sureYaz(r.sonuc), r.sinir ? 'Süreli hapiste sonuç ceza 30 yılı geçemez (m.61/7).' : '')
        + satirlar([['Temel ceza', c.sureYaz(c.sureAc(c.sureKapa(v)))], ...r.adimlar.map((a) => [`${a.oran} ${a.islem === 'artir' ? 'artırım' : 'indirim'}${a.neden ? ` (${a.neden})` : ''}`, c.sureYaz(a.sonra)])])
        + maddeler('Uygulama sırası', ['Temel ceza; olası kast ve bilinçli taksir buna uygulanır.', 'Nitelikli hâllerde önce artırım, sonra indirim.', 'Sonra sırayla: teşebbüs, iştirak, zincirleme suç, haksız tahrik, yaş küçüklüğü, akıl hastalığı, şahsi sebepler, takdiri indirim (en çok 1/6).', 'Ay 30 gün sayıldı, günün kesri atıldı.'], 'TCK m.61, 62');
    },
  },
  cezasecenek: {
    ad: 'HAGB, erteleme olur mu?', ikon: ikon('bilgi'), ozet: 'Sonuç cezaya göre ihtimaller',
    alanlar: [...SURE('Sonuç ceza'),
      { ad: 'yas', etiket: 'Suç tarihindeki yaş', tip: 'select', secenekler: [['yetiskin', '18–65'], ['ozel', '18’den küçük ya da 65’ini bitirmiş']] },
      { ad: 'kasitli', etiket: 'Daha önce kasıtlı suçtan mahkûmiyet var', tip: 'checkbox' },
      { ad: 'ucAy', etiket: 'Kasıtlı suçtan 3 aydan fazla hapis cezası var', tip: 'checkbox' }],
    hesapla(v) {
      if (!c.sureKapa(v)) return uyari('Sonuç cezayı yaz.');
      const r = c.cezaSecenekleri(v, { yas: v.yas, kasitli: v.kasitli || v.ucAy, ucAy: v.ucAy });
      const s = (tamam, ad, evet, hayir) => `<div class="sonuc ${tamam ? '' : 'uyari'}"><strong>${ad}</strong><div class="kucuk">${tamam ? `Yazdıkların engel değil. ${evet}` : `Mümkün görünmüyor. ${hayir}`}</div></div>`;
      return s(r.hagb, 'Hükmün açıklanmasının geri bırakılması', 'Zararın giderilmesi ve mahkemenin kanaati de gerekir.', r.hagbNeden === 'sure' ? 'Ceza 2 yılı aşıyor.' : 'Kasıtlı suçtan önceki mahkûmiyet engel.')
        + s(r.erteleme, 'Erteleme', 'Mahkemenin kanaati gerekir; 1–3 yıl denetim süresi belirlenir.', r.ertelemeNeden === 'sure' ? `Ceza ${r.sinir} yılı aşıyor.` : '3 aydan fazla hapis mahkûmiyeti engel.')
        + s(r.secenek, 'Para cezasına ya da başka yaptırıma çevirme', 'Kısa süreli hapis sayılıyor (1 yıl ve altı). Kanun hapis ile parayı seçenek gösterip hapis seçildiyse paraya çevrilmez.', 'Ceza 1 yılı aşıyor.')
        + maddeler('Dikkat', ['Karar hâkimindir; şartların tutması sonuç garantisi değildir.', 'HAGB; işkence, eziyet ve kamu görevlisinin kötü muamele sayılan suçlarında uygulanmaz. Temmuz 2026’dan beri HAGB kararına karşı istinafa gidilir.', 'Taksirli suçlarda daha uzun hapis de paraya çevrilebilir (bilinçli taksir hariç); bu araç onu göstermez.'], 'CMK m.231, TCK m.49–51');
    },
  },
  kosullu: {
    ad: 'Koşullu salıverilme', ikon: ikon('kilit'), ozet: 'Cezanın ne kadarı infaz edilir?',
    alanlar: [...SURE('Kesinleşen ceza'),
      { ad: 'oran', etiket: 'Suç ve durum', tip: 'select', secenekler: Object.entries(ORANLAR).map(([a, [, ad]]) => [a, ad]) },
      { ad: 'giris', etiket: 'Cezaevine giriş tarihi', tip: 'date', zorunlu: true },
      { ad: 'mahsup', etiket: 'Önceden gözaltı ve tutuklulukta geçen gün', tip: 'number', varsayilan: 0 }],
    hesapla(v) {
      const oran = ORANLAR[v.oran][0], r = c.kosulluSaliverme(v, oran, v.giris, +v.mahsup || 0);
      if (r.hata) return uyari(r.hata);
      return `<div class="sonuc"><div class="kucuk">Tahmini koşullu salıverilme</div><div class="buyuk">${tarihYaz(r.kosullu)}</div><div class="kucuk">${say(r.toplam)} günün ${oran} oranı: ${say(r.gereken)} gün</div></div>`
        + satirlar([['Cezanın tamamı biter', tarihYaz(r.bihakkin)]])
        + uyari('Resmî tarih, savcılığın müddetnamesinde yazar.', 'Denetimli serbestlikle daha erken çıkış mümkün olabilir. Suç tarihine ve kurumdaki duruma bağlı olduğu için bilerek hesaplanmadı. Müddetnameyi iste ve bir avukata göster.')
        + maddeler('Hangi oran?', ['Üçte iki: kasten öldürme (81–83), ölümle sonuçlanan yaralama (87/2-d), işkence ve eziyet (94–96), 102/1, 104/1, 105, özel hayata karşı suçlar (132–138), devlet sırrı ve casusluk (326–339), örgüt suçları.', 'Dörtte üç: 102/2, 103, 104/2-3 ve 188.', 'Ötekiler kural olarak yarısı.', 'Müebbet, birden çok ceza, çocuk hükümlü ve terör suçları için kurallar farklı; bu araç onları hesaplamaz.'], '5275 s.K. m.107, 108');
    },
  },
  adlipara: {
    ad: 'Adli para cezası', ikon: ikon('borc'), ozet: 'Gün sayısından tutara',
    alanlar: [
      { ad: 'gun', etiket: 'Gün sayısı', tip: 'number', zorunlu: true },
      { ad: 'miktar', etiket: 'Bir gün karşılığı (TL)', tip: 'number', zorunlu: true, varsayilan: 100, ipucu: '100–500' },
      { ad: 'taksit', etiket: 'Taksit sayısı (varsa)', tip: 'number' },
    ],
    hesapla(v) {
      const g = Math.floor(v.gun), t = g * +v.miktar, n = Math.round(+v.taksit || 0), not = [];
      if (+v.miktar < 100 || +v.miktar > 500) not.push('Bir gün karşılığı 100 ile 500 TL arasındadır. Eski tarihli suçta önceki, daha düşük sınırlar uygulanabilir.');
      if (g < 5 || g > 730) not.push('Gün sayısı, kanunda aksi yazmıyorsa 5 ile 730 arasındadır.');
      if (n && (n < 4 || n > 24)) not.push('Taksit sayısı 4’ten az olamaz, süre 2 yılı geçemez.');
      return kutu('Toplam', tl(t), n ? `${n} taksit, taksidi ${tl(t / n)}` : `${say(g)} gün × ${tl(v.miktar)}`) + not.map((x) => uyari(x)).join('')
        + maddeler('Bilmen gerekenler', ['Hâkim ödeme için en çok 1 yıl süre verebilir ya da taksitlendirebilir.', 'Bir taksit zamanında ödenmezse kalanın tamamı istenir; ödenmeyen kısım hapse çevrilebilir.'], 'TCK m.52');
    },
  },
};
