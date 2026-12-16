// Yarı-sabit rakamlar. Değiştiğinde yalnız bu dosya güncellenir.
// Her değerin yanında geçerlilik tarihi ve kaynağı var.

export const SABITLER = {
  // Varsayılan (en güncel bilinen) kıdem tavanı. Dönem tablosu aşağıda: KIDEM_TAVANLARI.
  kidemTavani: 73729.87,
  kidemTavaniDonem: '1 Temmuz – 31 Aralık 2026',

  // Tüketici hakem heyeti parasal sınırı, 2026 (RG 23.12.2025). Altındaki uyuşmazlıklar hakem heyetine.
  // 1 Ocak 2027'de değişecek: Aralık sonunda Resmi Gazete'deki yeni tebliğe göre güncelle.
  hakemHeyetiSiniri: 186000,
  hakemHeyetiYil: 2026,

  // Damga vergisi oranı (binde 7,59) — kıdem tazminatından kesilir.
  damgaVergisi: 0.00759,
};

// Kıdem tazminatı tavanları (Hazine ve Maliye Bakanlığı genelgeleri). Çıkış tarihine göre seçilir.
// Yeni dönem açıklanınca başa ekle. Ocak 2027 tavanı henüz yok → 2027 çıkışlarında son bilinen kullanılır, ekranda uyarı çıkar.
export const KIDEM_TAVANLARI = [
  { baslangic: '2026-07-01', tutar: 73729.87, donem: '1 Temmuz – 31 Aralık 2026' }, // 3.7.2026 genelgesi (haber kaynakları; RG'den teyit et)
  { baslangic: '2026-01-01', tutar: 64948.77, donem: '1 Ocak – 30 Haziran 2026' },
];
export function kidemTavaniBul(cikis) {
  const t = KIDEM_TAVANLARI.find((x) => cikis >= x.baslangic) || KIDEM_TAVANLARI.at(-1);
  const guncelDegil = cikis >= '2027-01-01' && t === KIDEM_TAVANLARI[0];
  return { ...t, guncelDegil };
}

// Resmi tatiller (YYYY-MM-DD). Sabit tatiller her yıl; dini bayramlar yıl yıl eklenir.
// Dini bayram tarihleri Diyanet takvimine göre kontrol edilmeli.
export const SABIT_TATILLER = ['01-01', '04-23', '05-01', '05-19', '07-15', '08-30', '10-29'];
export const DINI_BAYRAMLAR = [
  // 2026 Ramazan Bayramı ve Kurban Bayramı
  '2026-03-20', '2026-03-21', '2026-03-22',
  '2026-05-27', '2026-05-28', '2026-05-29', '2026-05-30',
  // 2027 (tahmini, kontrol edilmeli)
  '2027-03-09', '2027-03-10', '2027-03-11',
  '2027-05-16', '2027-05-17', '2027-05-18', '2027-05-19',
];

// Bordro rakamları, 2026. Her Ocak'ta yenilenir.
// Dilimler: GVK m.103, ücret gelirleri (332 seri no.lu Tebliğ; docs/mevzuat/gvk.txt). Asgari ücret ve SGK tavanı: 2025/1 Komisyon kararı, SGK Genelgesi 2026/2 (ikincil kaynaktan okundu).
export const BORDRO = {
  yil: 2026, asgariBrut: 33030, sgkTavan: 297270, sgk: 0.14, issizlik: 0.01,
  dilimler: [[190000, 0.15], [400000, 0.2], [1500000, 0.27], [5300000, 0.35], [Infinity, 0.4]],
};

// Yasal faiz (3095 s.K. m.1). 31.7.2026'dan beri kanunda formül var: önceki 31 Aralık reeskont oranının %80'i (7589 s.K.).
// 2026 için %38,75 × 0,80 = %31 (reeskont oranı ikincil kaynaktan). Ocak 2027'de yeni oranı { baslangic: '2027-01-01', oran: … } olarak ekle.
export const YASAL_FAIZ = [
  { baslangic: '2006-01-01', oran: 9 }, { baslangic: '2024-06-01', oran: 24 }, { baslangic: '2026-07-31', oran: 31 },
];
export const YASAL_FAIZ_YIL = 2026; // son dönemin geçerli olduğu yıl; yeni oran eklenince artır

// Yıla bağlı rakam kullanan araçlar. Rakamın yılı geçmişse sonucun üstünde uyarı çıkar; site geç güncellense de kimse yanılmaz.
// Kıdem tavanı ayrıca çıkış tarihine göre uyarır (kidemTavaniBul).
const ARAC_YILI = { netmaas: BORDRO.yil, issizlik: BORDRO.yil, rapor: BORDRO.yil, yasalfaiz: YASAL_FAIZ_YIL, iade: SABITLER.hakemHeyetiYil };
export function eskiRakamYili(arac, bugun) {
  const yil = Object.hasOwn(ARAC_YILI, arac) ? ARAC_YILI[arac] : 0;
  return yil && Number(bugun.slice(0, 4)) > yil ? yil : 0;
}
