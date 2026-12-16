// Öğrenci hesapları: saf fonksiyonlar.
export const HARFLER = [['AA', 4], ['BA', 3.5], ['BB', 3], ['CB', 2.5], ['CC', 2], ['DC', 1.5], ['DD', 1], ['FD', 0.5], ['FF', 0]];
const puan = Object.fromEntries(HARFLER);
const iki = (x) => Math.round((x + 1e-9) * 100) / 100;

export function donemOrtalamasi(dersler, { gno = 0, kredi = 0 } = {}) {
  const d = dersler.filter((x) => Number(x.kredi) > 0 && x.harf in puan);
  if (!d.length) return { hata: 'En az bir dersin kredisini yaz.' };
  const k = d.reduce((t, x) => t + Number(x.kredi), 0), p = d.reduce((t, x) => t + Number(x.kredi) * puan[x.harf], 0);
  return { kredi: k, donem: iki(p / k), genel: iki((p + gno * kredi) / (k + kredi)), toplamKredi: k + kredi };
}
export function hedefOrtalama({ gno, kredi, hedef, kalan }) {
  const gerekli = (hedef * (kredi + kalan) - gno * kredi) / kalan;
  return { gerekli: Math.max(0, Math.ceil((gerekli - 1e-9) * 100) / 100), imkansiz: gerekli > 4 + 1e-9, enCok: iki((gno * kredi + 4 * kalan) / (kredi + kalan)) };
}
// YÖK tablosu doğrusal: 4,00 → 100 · 2,00 → 53,33 · 1,00 → 30. Tablo ikinci haneden sonrasını keser.
export const dortten = (n) => Math.floor((n * 70 / 3 + 20 / 3 + 1e-9) * 100) / 100;
export const yuzden = (n) => iki((n - 20 / 3) * 3 / 70);

export function sinavNeti(satirlar, bolen) {
  const s = satirlar.filter((x) => x.dogru !== '' || x.yanlis !== '').map((x) => {
    const d = Number(x.dogru) || 0, y = Number(x.yanlis) || 0;
    return { ad: x.ad, dogru: d, yanlis: y, net: iki(Math.max(0, d - y / bolen)) };
  });
  return { satirlar: s, toplam: iki(s.reduce((t, x) => t + x.net, 0)) };
}

// MEB Ortaöğretim Kurumları Yön. m.56-58 ve 160
export function liseYilSonu(dersler) {
  const d = dersler.filter((x) => Number(x.saat) > 0 && x.d1 !== '' && x.d2 !== '').map((x) => {
    const d1 = Number(x.d1), d2 = Number(x.d2), ort = (d1 + d2) / 2;
    return { ad: x.ad, saat: Number(x.saat), d1, d2, ort, gecti: ort >= 50 || d2 >= 70 };
  });
  if (!d.length) return { hata: 'En az bir dersin haftalık saatini ve iki dönem puanını yaz.' };
  const saat = d.reduce((t, x) => t + x.saat, 0), agir = (a) => iki(d.reduce((t, x) => t + x.saat * x[a], 0) / saat);
  const kalan = d.filter((x) => !x.gecti), puani = agir('ort');
  const belge = (o) => (o >= 85 ? 'Takdir' : o >= 70 ? 'Teşekkür' : '');
  const durum = !kalan.length || (kalan.length === 1 && puani >= 50) ? 'dogrudan' : kalan.length <= 3 && puani >= 50 ? 'sorumlu' : 'tekrar';
  return { dersler: d, kalan, puani, donem1: agir('d1'), donem2: agir('d2'), belge1: belge(agir('d1')), belge2: belge(agir('d2')), durum };
}
// Aynı yön. m.36: özürsüz 10, toplam 30 gün
export const liseDevam = (ozursuz, ozurlu) => ({ ozursuz: 10 - ozursuz, toplam: 30 - ozursuz - ozurlu, asildi: ozursuz > 10 || ozursuz + ozurlu > 30 });
