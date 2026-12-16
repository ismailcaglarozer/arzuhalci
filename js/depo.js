import * as foto from './foto.js';
import { dosyaVer } from './ortak.js';
import { yedekTemizle } from './temizle.js';

// Veri yalnız bu cihazda (localStorage). Sunucu yok.
const ANAHTAR = 'arzuhalci.v1';

const bos = () => ({ kayitlar: [], kitaplar: [], filmler: [], yazilar: [], hedefler: [] });

export function oku() {
  try {
    return { ...bos(), ...JSON.parse(localStorage.getItem(ANAHTAR) || '{}') };
  } catch {
    return bos();
  }
}
function yaz(veri) {
  localStorage.setItem(ANAHTAR, JSON.stringify(veri));
  // Tarayıcıdan verileri kendiliğinden silmemesini iste (destekleyen tarayıcılarda).
  navigator.storage?.persist?.().catch(() => {});
}
export function yeniId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// liste: 'kayitlar' | 'kitaplar' | 'filmler' | 'yazilar' | 'hedefler' (yıl başına bir: { id: 'h2026', kitap: '12' })
export function kaydet(liste, nesne) {
  const veri = oku();
  const i = veri[liste].findIndex((x) => x.id === nesne.id);
  if (i >= 0) veri[liste][i] = nesne;
  else veri[liste].push({ ...nesne, id: nesne.id || yeniId(), olusturma: new Date().toISOString() });
  yaz(veri);
}
export function sil(liste, id) {
  const veri = oku();
  veri[liste] = veri[liste].filter((x) => x.id !== id);
  yaz(veri);
}
export function bul(liste, id) {
  return oku()[liste].find((x) => x.id === id);
}

// Son yedekten beri eklenenler. Uyarı: en az 5 yeni kayıt var ve son yedek (ya da erteleme) 14 günden eski.
const YEDEK = 'arzuhalci.sonYedek', ERTE = 'arzuhalci.yedekErte';
export function yedekDurumu(veri, son, erte, simdi) {
  const yeni = ['kayitlar', 'kitaplar', 'filmler', 'yazilar'].flatMap((l) => veri[l]).filter((x) => !son || (x.olusturma || '') > son).length;
  const gecti = (t) => !t || Date.parse(simdi) - Date.parse(t) >= 14 * 86400000;
  return { yeni, son, uyar: yeni >= 5 && gecti(son) && gecti(erte) };
}
export const yedekNe = () => yedekDurumu(oku(), localStorage.getItem(YEDEK), localStorage.getItem(ERTE), new Date().toISOString());
export const yedekErtele = () => localStorage.setItem(ERTE, new Date().toISOString());
const yedeklendi = () => localStorage.setItem(YEDEK, new Date().toISOString());

// Yedek: kayıtlar + fotoğraflar tek JSON dosyasında
export async function yedekMetni() {
  return JSON.stringify({ ...oku(), fotolar: await foto.disaAktar() });
}
export async function yedekIndir() {
  const blob = new Blob([await yedekMetni()], { type: 'application/json' });
  const verildi = await dosyaVer(blob, `arzuhalci-yedek-${new Date().toISOString().slice(0, 10)}.json`, 'Arzuhalci yedeği');
  if (verildi) yedeklendi();
  return verildi;
}
export async function yedekYukle(dosya) {
  const { fotolar, ...veri } = JSON.parse(await dosya.text());
  const listeler = Object.keys(bos());
  const gecerli = listeler.every((l) => veri[l] === undefined
    || (Array.isArray(veri[l]) && veri[l].every((x) => /^\w+$/.test(x?.id))));
  if (!Array.isArray(veri.kayitlar) || !gecerli) throw new Error('Bu dosya Arzuhalci yedeği değil.');
  if (Array.isArray(fotolar)) await foto.iceAktar(fotolar); // eski yedeklerde fotoğraf yok: mevcutlara dokunma
  yaz({ ...bos(), ...yedekTemizle(veri) });
  yedeklendi();
}
