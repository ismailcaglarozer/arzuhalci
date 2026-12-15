// Dizi/film hesapları: saf fonksiyonlar (ekrana dokunmaz). Testleri: test/film.test.js
const sayi = (x) => Number(x) || 0;

// Bir bölüm ilerlet. f.sezon/f.bolum = son izlenen bölüm; sezonBolum = bu sezondaki bölüm sayısı (biliniyorsa).
// Her işaret izlenme listesine yazılır: yıllık sayı buradan çıkar, geri alma da buradan çalışır.
export function bolumIlerlet(f, bugun) {
  let sezon = sayi(f.sezon) || 1;
  let bolum = sayi(f.bolum) + 1;
  let sezonBolum = f.sezonBolum;
  if (sayi(f.sezonBolum) && bolum > sayi(f.sezonBolum)) { // sezon bitmişti: yeni sezona geç
    sezon += 1; bolum = 1; sezonBolum = ''; // yeni sezonun bölüm sayısını bilmiyoruz
  }
  const onceki = { sezon: f.sezon ?? '', bolum: f.bolum ?? '', sezonBolum: f.sezonBolum ?? '', durum: f.durum, bitis: f.bitis ?? '' };
  const y = { ...f, sezon, bolum, sezonBolum, durum: 'izliyorum', izlenme: [...(f.izlenme || []), { tarih: bugun, sezon, bolum, onceki }] };
  if (sonBolumMu(y)) { y.durum = 'izledim'; y.bitis = bugun; }
  return y;
}
export function bolumGeriAl(f) {
  const liste = f.izlenme || [];
  if (!liste.length) return f;
  return { ...f, ...liste.at(-1).onceki, izlenme: liste.slice(0, -1) };
}
// Son işaretten sonra sezon/bölüm elle değiştirildiyse geri alma eski yere döndürür ve kafa karıştırır: kapat.
export function geriAlinabilir(f) {
  const s = (f.izlenme || []).at(-1);
  return !!s && s.sezon === sayi(f.sezon) && s.bolum === sayi(f.bolum);
}
export function sonBolumMu(f) {
  return sayi(f.toplamSezon) > 0 && sayi(f.sezonBolum) > 0
    && sayi(f.sezon) >= sayi(f.toplamSezon) && sayi(f.bolum) >= sayi(f.sezonBolum);
}
export function sezonYuzde(f) {
  return sayi(f.sezonBolum) ? Math.min(100, Math.round(sayi(f.bolum) / sayi(f.sezonBolum) * 100)) : null;
}

export function yilOzeti(filmler, yil) {
  const y = String(yil);
  const biten = filmler.filter((f) => f.durum === 'izledim' && (f.bitis || '').startsWith(y))
    .sort((a, b) => sayi(b.puan) - sayi(a.puan) || b.bitis.localeCompare(a.bitis));
  const film = biten.filter((f) => f.tur !== 'dizi');
  const puanli = biten.filter((f) => sayi(f.puan));
  const dakika = film.reduce((t, f) => t + sayi(f.sure), 0);
  return {
    yil: y, biten, film: film.length, dizi: biten.length - film.length,
    bolum: filmler.reduce((t, f) => t + (f.izlenme || []).filter((i) => i.tarih.startsWith(y)).length, 0),
    filmSaat: Math.round(dakika / 60),
    ortalama: puanli.length ? Math.round(puanli.reduce((t, f) => t + sayi(f.puan), 0) / puanli.length * 10) / 10 : null,
  };
}
// Özet gösterilebilecek yıllar (yeni → eski)
export function yillar(filmler) {
  const k = new Set();
  for (const f of filmler) {
    if (f.durum === 'izledim' && f.bitis) k.add(f.bitis.slice(0, 4));
    for (const i of f.izlenme || []) k.add(i.tarih.slice(0, 4));
  }
  return [...k].sort().reverse();
}
