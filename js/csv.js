// Kayıtları tabloya aktarma. Türkçe Excel için: noktalı virgül ayırır, virgül ondalıktır, baştaki BOM harfleri korur.
import { TURLER } from './turler.js';
import { ayrintilar } from './cuzdan.js';

// "=", "+", "-", "@" ile başlayan metin Excel'de formül sayılır: başına kesme konur.
function hucre(d) {
  if (typeof d === 'number') return String(d).replace('.', ',');
  let s = String(d ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[";\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const csvMetni = (satirlar) => '\uFEFF' + satirlar.map((r) => r.map(hucre).join(';')).join('\r\n') + '\r\n';

const TARIH_ALANI = ['tarih', 'teslim', 'teblig', 'giris', 'baslangic', 'yenileme', 'bas'];
const gun = (t) => (/^\d{4}-\d{2}-\d{2}/.test(t || '') ? t.slice(0, 10).split('-').reverse().join('.') : '');
const sayi = (t) => (t === '' || t === undefined || t === null || !Number.isFinite(Number(t)) ? '' : Number(t));

// Her kayıt bir satır. Türe özel alanlar "Ayrıntı" sütununda okunur hâlde toplanır.
export function tabloSatirlari(veri) {
  const s = [['Tür', 'Ad', 'Tarih', 'Tutar (TL)', 'Kategori', 'Ayrıntı', 'Eklendiği gün']];
  for (const r of veri.kayitlar) {
    const t = TURLER[r.tur];
    if (!t) continue;
    const alan = TARIH_ALANI.find((a) => r[a]);
    const ayrinti = r.tur === 'liste' ? String(r.maddeler || '').split(/\r?\n/).filter(Boolean).join(', ') : ayrintilar(t, r).map(([e, d]) => `${e}: ${d}`).join(' | ');
    s.push([t.ad, r.baslik, gun(r[alan]), sayi(r.tutar ?? r.kira ?? ''), r.kategori || '', ayrinti, gun(r.olusturma)]);
  }
  for (const b of veri.kitaplar) s.push(['Kitap', b.baslik, gun(b.bitis), '', { okudum: 'Okudum', okuyorum: 'Okuyorum', okuyacagim: 'Okuyacağım' }[b.durum] || '', [b.yazar, b.sayfa && `${b.sayfa} sayfa`, b.puan && `${b.puan} yıldız`].filter(Boolean).join(' | '), gun(b.olusturma)]);
  for (const f of veri.filmler) s.push([f.tur === 'dizi' ? 'Dizi' : 'Film', f.ad, gun(f.bitis), '', { izledim: 'İzledim', izliyorum: 'İzliyorum' }[f.durum] || 'İzleyeceğim', [f.kisi, Number(f.bolum) && `sezon ${Number(f.sezon) || 1}, bölüm ${Number(f.bolum)}`, f.puan && `${f.puan} yıldız`].filter(Boolean).join(' | '), gun(f.olusturma)]);
  for (const y of veri.yazilar) s.push(['Yazı', y.baslik, gun(y.olusturma), '', '', y.metin, gun(y.olusturma)]);
  return s;
}
