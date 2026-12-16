// Yıl, hedef, günün cümlesi ve arama: saf fonksiyonlar. Testleri: test/yil.test.js
import { yilOzeti, yillar as filmYillari } from './film-kurallar.js';

const sayi = (x) => Number(x) || 0;

export function yilim(kitaplar, filmler, yil) {
  const y = String(yil);
  const kitap = kitaplar.filter((b) => b.durum === 'okudum' && (b.bitis || '').startsWith(y))
    .sort((a, b) => a.bitis.localeCompare(b.bitis));
  const film = yilOzeti(filmler, y);
  const aylar = Array(12).fill(0);
  for (const x of [...kitap, ...film.biten]) aylar[Number(x.bitis.slice(5, 7)) - 1] += 1;
  const enIyi = (liste) => liste.filter((x) => sayi(x.puan)).sort((a, b) => sayi(b.puan) - sayi(a.puan) || b.bitis.localeCompare(a.bitis))[0] || null;
  return {
    yil: y, kitap, film, aylar, toplam: kitap.length + film.biten.length,
    sayfa: kitap.reduce((t, b) => t + sayi(b.sayfa), 0),
    enIyiKitap: enIyi(kitap), enIyiFilm: enIyi(film.biten),
  };
}

export function yillar(kitaplar, filmler) {
  return [...new Set([...filmYillari(filmler), ...kitaplar.filter((b) => b.durum === 'okudum' && b.bitis).map((b) => b.bitis.slice(0, 4))])].sort().reverse();
}

// Hedefe göre durum. gunNo: yılın kaçıncı günü, yilGun: yıldaki gün sayısı.
export function hedefDurumu(biten, hedef, bugun) {
  if (!(hedef > 0)) return null;
  const [y, a, g] = bugun.split('-').map(Number);
  const bas = Date.UTC(y, 0, 1), yilGun = (Date.UTC(y + 1, 0, 1) - bas) / 86400000;
  const gunNo = (Date.UTC(y, a - 1, g) - bas) / 86400000 + 1;
  return { yuzde: Math.min(100, Math.round(biten / hedef * 100)), kalan: Math.max(0, hedef - biten), tamam: biten >= hedef,
    fark: biten - Math.floor(hedef * gunNo / yilGun), kalanGun: yilGun - gunNo };
}

// Kullanıcının kendi topladığı alıntı ve repliklerden her gün biri. Aynı gün hep aynısı.
export function gununCumlesi(kitaplar, filmler, bugun) {
  const hepsi = [
    ...kitaplar.flatMap((b) => (b.notlar || []).filter((n) => n.alinti).map((n) => ({ metin: n.metin, kaynak: [b.yazar, b.baslik].filter(Boolean).join(', '), yol: '#/kitap/' + b.id }))),
    ...filmler.flatMap((f) => (f.notlar || []).filter((n) => n.replik).map((n) => ({ metin: n.metin, kaynak: [n.soyleyen, f.ad].filter(Boolean).join(', '), yol: '#/film/' + f.id }))),
  ];
  return hepsi.length ? hepsi[Math.floor(Date.parse(bugun) / 86400000) % hepsi.length] : null;
}

// Arama: büyük/küçük harf ve Türkçe işaret farkı gözetmez ("tutunamayanlar", "sişli" ~ "Şişli").
export const sade = (s) => String(s ?? '').toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[̀-ͯ]/g, '');

export function ara(veri, sorgu) {
  const kelimeler = sade(sorgu).split(/\s+/).filter(Boolean);
  if (!kelimeler.length) return [];
  const uyar = (...alan) => { const m = sade(alan.filter(Boolean).join(' ')); return kelimeler.every((k) => m.includes(k)); };
  const notBul = (notlar) => (notlar || []).find((n) => uyar(n.metin))?.metin;
  const s = [];
  for (const r of veri.kayitlar) {
    const alanlar = Object.entries(r).filter(([a, d]) => typeof d === 'string' && !['id', 'tur', 'olusturma'].includes(a)).map(([, d]) => d);
    if (uyar(...alanlar)) {
      // Başlıkta geçmiyorsa nerede bulunduğu görünsün (PNR, dosya no, liste maddesi)
      const yer = alanlar.filter((d) => d !== r.baslik).find((d) => kelimeler.some((k) => sade(d).includes(k)));
      s.push({ bolum: 'kayit', tur: r.tur, ad: r.baslik, alt: uyar(r.baslik) ? '' : yer, yol: '#/kayit/' + r.id });
    }
  }
  for (const b of veri.kitaplar) {
    const n = notBul(b.notlar);
    if (n || uyar(b.baslik, b.yazar)) s.push({ bolum: 'kitap', ad: b.baslik, alt: n || b.yazar, yol: '#/kitap/' + b.id });
  }
  for (const f of veri.filmler) {
    const n = notBul(f.notlar);
    if (n || uyar(f.ad, f.kisi)) s.push({ bolum: 'film', ad: f.ad, alt: n || f.kisi, yol: '#/film/' + f.id });
  }
  for (const y of veri.yazilar) if (uyar(y.baslik, y.metin)) s.push({ bolum: 'yazi', ad: y.baslik || 'Adsız', alt: y.metin, yol: '#/yazi/' + y.id });
  return s;
}
