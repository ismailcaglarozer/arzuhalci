// Fotoğraf / fiş saklama: IndexedDB (localStorage büyük dosya taşıyamaz). Yalnız bu cihazda.
const DB = 'arzuhalci-foto';
const DEPO = 'fotolar';

function ac() {
  return new Promise((coz, red) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      const s = r.result.createObjectStore(DEPO, { keyPath: 'id' });
      s.createIndex('kayitId', 'kayitId');
    };
    r.onsuccess = () => coz(r.result);
    r.onerror = () => red(r.error);
  });
}
function islem(mod, fn) {
  return ac().then((db) => new Promise((coz, red) => {
    const t = db.transaction(DEPO, mod);
    const sonuc = fn(t.objectStore(DEPO));
    t.oncomplete = () => coz(sonuc?.result ?? sonuc);
    t.onerror = () => red(t.error);
  }));
}

// Büyük fotoğrafı küçült (en uzun kenar 1600 px, JPEG %80): telefon hafızası dolmasın.
async function kucult(dosya) {
  if (!dosya.type.startsWith('image/')) return dosya;
  const img = await createImageBitmap(dosya);
  const oran = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * oran);
  c.height = Math.round(img.height * oran);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return new Promise((coz) => c.toBlob((b) => coz(b || dosya), 'image/jpeg', 0.8));
}

export async function ekle(kayitId, dosya) {
  const blob = await kucult(dosya);
  const kayit = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), kayitId, blob, tarih: new Date().toISOString(), ad: dosya.name };
  await islem('readwrite', (s) => s.put(kayit));
  return kayit;
}
export function listele(kayitId) {
  return islem('readonly', (s) => s.index('kayitId').getAll(kayitId));
}
export function sil(id) {
  return islem('readwrite', (s) => s.delete(id));
}
export async function kayidinHepsiniSil(kayitId) {
  for (const f of await listele(kayitId)) await sil(f.id);
}

// Yedek için: fotoğraflar metne (data URL) çevrilir, geri yüklerken resme döner.
export async function disaAktar() {
  const hepsi = await islem('readonly', (s) => s.getAll());
  return Promise.all(hepsi.map(({ blob, ...f }) => new Promise((coz, red) => {
    const r = new FileReader();
    r.onload = () => coz({ ...f, veri: r.result });
    r.onerror = () => red(r.error);
    r.readAsDataURL(blob);
  })));
}
export async function iceAktar(liste) {
  const kayitlar = await Promise.all(liste.map(async ({ veri, ...f }) => {
    if (!/^\w+$/.test(f.id) || !/^data:image\/(jpeg|png|webp);base64,/.test(veri)) throw new Error('Yedekteki bir fotoğraf okunamadı.');
    return { ...f, blob: await (await fetch(veri)).blob() };
  }));
  await islem('readwrite', (s) => { s.clear(); kayitlar.forEach((k) => s.put(k)); });
}
