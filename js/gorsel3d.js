// Hesap sonuçlarının üç boyutlu görselleri. Hepsi süs: sayının kendisi sonuç kutusunda metin olarak da yazar.
// Kural: CSS'teki temel hâl = son hâl. Hareket kapalıysa kullanıcı doğrudan sonucu görür.
import { esc } from './ortak.js';

const AYLAR = ['OCAK', 'ŞUBAT', 'MART', 'NİSAN', 'MAYIS', 'HAZİRAN', 'TEMMUZ', 'AĞUSTOS', 'EYLÜL', 'EKİM', 'KASIM', 'ARALIK'];
const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
const GUN_MS = 86400000;
const utc = (iso) => Date.parse(iso + 'T00:00:00Z');

// Sütunların boyu değerle orantılı (sıfırdan başlar); sıfır olmayan değer en az 4 px görünür.
export function sutunBoylari(degerler, azamiPx, tepe = 0) {
  const enBuyuk = Math.max(tepe, ...degerler, 0);
  return degerler.map((d) => (d > 0 && enBuyuk ? Math.max(4, Math.round(d / enBuyuk * azamiPx)) : 0));
}

// veriler: [{ ad, deger, yazi, ton }]  ton: 'yesil' | 'muhur' | 'sari' | 'gri'
export function sutunlar(veriler, { tepe = 0, boy = 112, ince = false } = {}) {
  const b = sutunBoylari(veriler.map((v) => v.deger), boy, tepe);
  return `<div class="s3-sahne ${ince ? 'ince' : ''}" style="--n:${veriler.length}" aria-hidden="true">${veriler.map((v, i) =>
    `<div class="s3-hucre"><b>${esc(v.yazi)}</b><span class="s3 ton-${v.ton || 'gri'}" style="--b:${b[i]}px;--i:${i}"><i></i><i></i><i></i></span><small>${esc(v.ad)}</small></div>`).join('')}</div>`;
}

// Başlangıçtan son güne eşit aralıklı ara günler: yapraklar bunları gösterip düşer.
export function araGunler(bas, son, adet) {
  const a = utc(bas), z = utc(son);
  if (!(z > a)) return [];
  const gun = Math.round((z - a) / GUN_MS), n = Math.min(adet, gun);
  return Array.from({ length: n }, (_, i) => new Date(a + Math.floor(gun * i / n) * GUN_MS).toISOString().slice(0, 10));
}

function yaprak(iso, ek = '', stil = '') {
  const d = new Date(utc(iso));
  return `<span class="t3-yaprak ${ek}" style="${stil}"><em>${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}</em><b>${d.getUTCDate()}</b><small>${GUNLER[d.getUTCDay()]}</small></span>`;
}

// Duvar takvimi: yapraklar başlangıçtan son güne doğru kopar.
export function takvimYapragi(son, bas) {
  const ara = bas ? araGunler(bas, son, 4) : [];
  return `<div class="t3" aria-hidden="true"><span class="t3-blok"></span>${yaprak(son)}
    ${ara.map((g, i) => yaprak(g, 'kopan', `--i:${i};z-index:${ara.length - i + 1}`)).join('')}<span class="t3-tel"></span></div>`;
}

// Küp dizisi: her küp bir gün/saat. Harcanan küpler yere yatar.
export function kupler(toplam, harcanan = 0) {
  if (!(toplam > 0) || toplam > 70) return '';
  return `<div class="kup-sahne" aria-hidden="true">${Array.from({ length: Math.round(toplam) }, (_, i) =>
    `<span class="kup ${i < harcanan ? 'bos' : ''}" style="--i:${i}"><i></i><i></i><i></i></span>`).join('')}</div>`;
}

// Biniş kartı: ön yüzde uçuşun durumu, dönünce arkada sonuç.
export function binisKarti({ ust, satirlar, arka }) {
  return `<div class="bk-sahne"><div class="bk"><div class="bk-yuz bk-on" aria-hidden="true"><strong>${esc(ust)}</strong>
      <dl>${satirlar.map(([a, d]) => `<div><dt>${esc(a)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl><span class="bk-barkod"></span></div>
    <div class="bk-yuz bk-arka">${arka}</div></div></div>`;
}

// "1.234,56 TL" gibi bir metnin içindeki sayı (yalnız ilk sayı) ve biçimi
export function sayiParcala(metin) {
  const m = String(metin).match(/^(\D*?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?(.*)$/s);
  if (!m) return null;
  const basamak = m[3]?.length || 0;
  return { on: m[1], deger: Number(m[2].replace(/\./g, '') + (m[3] ? '.' + m[3] : '')), basamak, son: m[4] };
}

// Sayıyı sıfırdan sayarak yazar. Ekran okuyucu yalnız son değeri duyar.
export function sayarakYaz(kok) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  kok.querySelectorAll('[data-say]').forEach((el) => {
    const tam = el.textContent, p = sayiParcala(tam);
    if (!p || !p.deger) return;
    el.innerHTML = `<span class="gizli-metin">${esc(tam)}</span><span aria-hidden="true">${esc(tam)}</span>`;
    const hedef = el.lastElementChild, bas = performance.now(), sure = 750;
    const yaz = (x) => { hedef.textContent = p.on + x.toLocaleString('tr-TR', { minimumFractionDigits: p.basamak, maximumFractionDigits: p.basamak }) + p.son; };
    const adim = (t) => {
      const o = Math.min(1, Math.max(0, (t - bas) / sure));
      if (o >= 1 || !el.isConnected) { hedef.textContent = tam; return; }
      yaz(p.deger * (1 - (1 - o) ** 3));
      requestAnimationFrame(adim);
    };
    requestAnimationFrame(adim);
    setTimeout(() => { hedef.textContent = tam; }, sure + 250); // sekme arkadaysa kare gelmez; doğru sayı yine yazılsın
  });
}
