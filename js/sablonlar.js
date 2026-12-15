// Boşluk doldurmalı yazı şablonları. Kişiye özel hukuki görüş değil; kanundaki genel hakkı yazıya döker.
// metin(kayit, profil, ek, bugun) → düz metin
import * as k from './kurallar.js';

const tlYaz = (x) => (x || x === 0) && x !== '' ? Number(x).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL' : '______ TL';
const tYaz = (s) => {
  if (!s) return '__/__/____';
  const [y, m, d] = s.split('-');
  return `${d}.${m}.${y}`;
};
const bosluk = (x, n = 12) => (x && String(x).trim()) || '_'.repeat(n);

function imza(p, bugun) {
  return `\n\nTarih: ${tYaz(bugun)}\n\n${bosluk(p.adSoyad, 20)}\nAdres: ${bosluk(p.adres, 30)}${p.telefon ? '\nTelefon: ' + p.telefon : ''}\nİmza:`;
}

export const SABLONLAR = {
  cayma: {
    ad: 'Cayma bildirimi', tur: 'siparis', kosul: (r) => r.internet,
    nasil: 'Satıcının cayma bildirim adresine e-posta ile, sitedeki "iade/cayma" bölümünden ya da iadeli taahhütlü mektupla gönder. Gönderdiğini ispatlayabileceğin bir yol seç.',
    ekAlanlar: [{ ad: 'siparisNo', etiket: 'Sipariş numarası', tip: 'text' }],
    metin: (r, p, e, b) => `${bosluk(r.satici)} Yetkilisine,

${tYaz(r.teslim)} tarihinde teslim aldığım "${bosluk(r.baslik)}" ürününe ilişkin${e.siparisNo ? ` ${e.siparisNo} numaralı siparişime konu` : ''} mesafeli sözleşmeden, 6502 sayılı Tüketicinin Korunması Hakkında Kanun'un 48. maddesi ve Mesafeli Sözleşmeler Yönetmeliği uyarınca cayma hakkımı kullandığımı bildiririm.

Ürünü bu bildirimden itibaren on dört gün içinde iade edeceğim. Ödediğim ${tlYaz(r.tutar)} bedelin, varsa teslimat masrafı dahil olmak üzere, Yönetmeliğin 12. maddesi uyarınca ürünün iade için belirttiğiniz taşıyıcıya teslim edildiği tarihten itibaren on dört gün içinde, ödeme aracıma uygun şekilde ve kesintisiz iadesini talep ederim.${imza(p, b)}`,
  },

  ayip: {
    ad: 'Ayıplı ürün talebi', tur: 'siparis',
    nasil: 'Satıcıya yazılı ve ispatlanabilir şekilde gönder. Cevap gelmezse ya da reddedilirse Tüketici Hakem Heyeti\'ne e-Devlet\'ten başvurabilirsin.',
    ekAlanlar: [
      { ad: 'sorun', etiket: 'Üründeki sorun', tip: 'textarea', ipucu: 'Sol kulaklık ses vermiyor…' },
      { ad: 'talep', etiket: 'Talebin', tip: 'select', secenekler: ['ayıpsız yenisiyle değiştirilmesini', 'ücretsiz onarılmasını', 'sözleşmeden dönerek bedelin iadesini', 'ayıp oranında bedelden indirim yapılmasını'] },
    ],
    metin: (r, p, e, b) => `${bosluk(r.satici)} Yetkilisine,

${tYaz(r.teslim)} tarihinde tarafınızdan satın aldığım "${bosluk(r.baslik)}" üründe şu ayıp ortaya çıkmıştır: ${bosluk(e.sorun, 30)}.

6502 sayılı Tüketicinin Korunması Hakkında Kanun'un 11. maddesi uyarınca seçimlik hakkımı kullanarak ürünün ${e.talep || 'ayıpsız yenisiyle değiştirilmesini'} talep ederim.${imza(p, b)}`,
  },

  depozito: {
    ad: 'Depozito iade talebi', tur: 'kira',
    nasil: 'Ev sahibine iadeli taahhütlü posta, noter ya da yazılı mesajla gönder. Evi teslim ederken çektiğin fotoğrafları sakla.',
    ekAlanlar: [{ ad: 'cikis', etiket: 'Evi teslim ettiğin tarih', tip: 'date' }],
    metin: (r, p, e, b) => `Sayın Kiraya Veren,

${tYaz(r.baslangic)} başlangıç tarihli kira sözleşmesine konu "${bosluk(r.baslik)}" adresindeki konutu ${tYaz(e.cikis)} tarihinde tahliye ederek anahtarlarını teslim ettim. Konutu, olağan kullanımdan doğan yıpranma dışında hasarsız olarak iade ettim.

Sözleşme kapsamında güvence bedeli olarak ödediğim ${tlYaz(r.depozito)} tutarın aşağıdaki hesaba iadesini talep ederim.

IBAN: TR__ ____ ____ ____ ____ ____ __${imza(p, b)}`,
  },

  fesih: {
    ad: 'Sözleşmeyi yenilemiyorum bildirimi', tur: 'kira',
    nasil: 'Dönem bitiminden en az 15 gün önce ev sahibine ulaşmalı. Noter, iadeli taahhütlü posta ya da KEP gibi ispatlanabilir bir yol kullan.',
    metin: (r, p, e, b) => {
      let son = k.yilEkle(r.baslangic, Number(r.sureYil) || 1);
      if (son <= b) son = k.sonrakiKiraYili(r.baslangic, b);
      return `Sayın Kiraya Veren,

${tYaz(r.baslangic)} başlangıç tarihli kira sözleşmesine konu "${bosluk(r.baslik)}" adresindeki konutun kira süresi ${tYaz(son)} tarihinde sona erecektir.

6098 sayılı Türk Borçlar Kanunu'nun 347. maddesi uyarınca sözleşmeyi yenilemeyeceğimi, konutu bu tarihte tahliye ederek teslim edeceğimi bildiririm.${imza(p, b)}`;
    },
  },

  zam: {
    ad: 'Fazla kira artışına itiraz', tur: 'kira',
    nasil: 'Ev sahibine yazılı gönder. Yasal tutarı ödemeye devam et; fazlasını ödemek zorunda değilsin. 5 yılı dolduran sözleşmelerde durum farklı olabilir, danış.',
    ekAlanlar: [
      { ad: 'istenen', etiket: 'İstenen yeni kira (TL)', tip: 'number' },
      { ad: 'oran', etiket: '12 aylık TÜFE ortalaması (%)', tip: 'number' },
    ],
    metin: (r, p, e, b) => {
      const yasal = e.oran !== '' && e.oran !== undefined && r.kira ? k.kiraArtisi(Number(r.kira), Number(e.oran)).yeniKira : '';
      return `Sayın Kiraya Veren,

"${bosluk(r.baslik)}" adresindeki konut için ${tYaz(k.sonrakiKiraYili(r.baslangic, b))} tarihinden itibaren kira bedelinin ${tlYaz(e.istenen)} olarak ödenmesini talep ettiniz.

6098 sayılı Türk Borçlar Kanunu'nun 344. maddesi uyarınca konut kiralarında yenilenen kira yılındaki artış, bir önceki kira yılının on iki aylık tüketici fiyat endeksi ortalamasını geçemez. Bu oran (%${e.oran ? Number(e.oran).toLocaleString('tr-TR') : '____'}) uygulandığında ${tlYaz(r.kira)} olan aylık kiranın yeni dönemde en fazla ${tlYaz(yasal)} olabileceğini hatırlatır, kira bedelini bu tutar üzerinden ödeyeceğimi bildiririm.${imza(p, b)}`;
    },
  },

  abonelikIptal: {
    ad: 'Abonelik iptal bildirimi', tur: 'abonelik',
    nasil: 'Çoğu hizmette uygulama/site içinden iptal edebilirsin. Olmuyorsa bu yazıyı müşteri hizmetlerinin e-posta adresine gönder ve iptal onayını sakla. Bu yazı belirsiz süreli veya 1 yıldan uzun abonelikler içindir; 1 yıldan kısa süreli ya da taahhütlü abonelikte önce sözleşmene bak.',
    ekAlanlar: [{ ad: 'aboneNo', etiket: 'Abone / üyelik numarası (varsa)', tip: 'text' }],
    metin: (r, p, e, b) => `${bosluk(r.baslik)} Müşteri Hizmetlerine,

${e.aboneNo ? e.aboneNo + ' numaralı ' : ''}aboneliğimi, 6502 sayılı Tüketicinin Korunması Hakkında Kanun'un 52. maddesi ve Abonelik Sözleşmeleri Yönetmeliği uyarınca feshettiğimi bildiririm. Feshin yönetmelikte öngörülen süre içinde yerine getirilmesini, peşin ödediğim ücretin kullanılmayan kısmının fesih hüküm ifade ettikten sonra on beş gün içinde kesintisiz iadesini ve işlemin tarafıma yazılı olarak teyit edilmesini talep ederim.${imza(p, b)}`,
  },

  alacak: {
    ad: 'İşçilik alacakları talebi', tur: 'cikarildim',
    nasil: 'İşverene noter, KEP ya da iadeli taahhütlü posta gibi ispatlanabilir bir yolla gönder. Bu yazı süreleri durdurmaz: işe iade istiyorsan 1 ay içinde ayrıca arabulucuya başvurman gerekir.',
    ekAlanlar: [{ ad: 'kalemler', etiket: 'Ödenmeyenler', tip: 'textarea', ipucu: 'Kasım ücreti, kıdem ve ihbar tazminatı, kullanılmayan 6 gün izin ücreti' }],
    metin: (r, p, e, b) => `${bosluk(r.baslik)} İşveren Yetkilisine,

${tYaz(r.giris)} – ${tYaz(r.cikis)} tarihleri arasında işyerinizde çalıştım. İş sözleşmem, ${tYaz(r.teblig)} tarihinde tarafıma yapılan bildirimle işverence feshedilmiştir.

Aşağıda belirtilen işçilik alacaklarım ödenmemiştir: ${bosluk(e.kalemler, 30)}.

Söz konusu alacaklarımın ödenmesini, fesih sebebinin ve hesap dökümünün tarafıma yazılı olarak bildirilmesini talep ederim. İşe iade dahil tüm yasal haklarım saklıdır.${imza(p, b)}`,
  },

  borcIste: {
    ad: 'Borcun ödenmesi talebi', tur: 'borc', kosul: (r) => r.yon !== 'aldim',
    nasil: 'Önce mesajla, sonuç çıkmazsa noter ya da iadeli taahhütlü postayla gönder. Gönderdiğin tarihi kayda "ilk istendiği tarih" olarak yaz.',
    metin: (r, p, e, b) => `Sayın ${bosluk(r.baslik)},

${tYaz(r.tarih)} tarihinde tarafınıza borç olarak verdiğim ${tlYaz(r.tutar)} bugüne kadar geri ödenmemiştir.

${r.vade ? `Kararlaştırılan ${tYaz(r.vade)} ödeme günü ${r.vade < b ? 'geçtiğinden' : 'dikkate alınarak'} borcun` : 'Ödeme günü kararlaştırılmadığından, 6098 sayılı Türk Borçlar Kanunu\'nun 392. maddesi uyarınca borcun bu istemden itibaren altı hafta içinde'} aşağıdaki hesaba ödenmesini talep ederim.

IBAN: TR__ ____ ____ ____ ____ ____ __${imza(p, b)}`,
  },

  mesai: {
    ad: 'Ödenmeyen fazla mesai talebi', tur: 'is',
    nasil: 'İşverene yazılı ver ve bir kopyasını imzalatarak al ya da noter / KEP ile gönder. İşten ayrılmayı düşünüyorsan önce bir hukukçuya danış: ödenmeyen ücret haklı fesih sebebi olabilir.',
    ekAlanlar: [{ ad: 'donem', etiket: 'Hangi dönem?', tip: 'text', ipucu: 'Eylül–Kasım 2026' }],
    metin: (r, p, e, b) => `${bosluk(r.baslik)} İşveren Yetkilisine,

${tYaz(r.giris)} tarihinden bu yana işyerinizde çalışmaktayım. ${bosluk(e.donem)} döneminde haftalık 45 saati aşan çalışmalarımın karşılığı olan fazla çalışma ücretleri, 4857 sayılı İş Kanunu'nun 41. maddesine aykırı olarak tarafıma ödenmemiştir.

Söz konusu fazla çalışma ücretlerimin yüzde elli zamlı olarak hesaplanıp ödenmesini talep ederim.${imza(p, b)}`,
  },
};

export function turIcinSablonlar(r) {
  return Object.entries(SABLONLAR).filter(([, s]) => s.tur === r.tur && (!s.kosul || s.kosul(r)));
}
