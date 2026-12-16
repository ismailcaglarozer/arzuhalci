// 3D kitap: gerçek bir kutu (kapak, sırt, sayfa kenarları). Rafta sırtı görünür, dokununca çekilip kapağı döner.
// Ölçüler sayfa sayısından, kapak deseni kitabın adından çıkar; aynı kitap hep aynı görünür.
import { esc } from './ortak.js';

export const RENKLER = ['#2f6f5e', '#b23a2e', '#1f4e79', '#8a5a2b', '#5b3f8c', '#a8741a', '#3d3d3d', '#2a7f9e'];
export const hareketAz = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function sayi(s) {
  let h = 7;
  for (const c of String(s)) h = (Math.imul(h, 31) + c.codePointAt(0)) >>> 0;
  return h;
}
export const renkOku = (b) => (/^#[0-9a-f]{6}$/i.test(b.renk) ? b.renk : RENKLER[0]);

export function olculer(b) {
  const h = sayi(b.baslik + '|' + b.yazar);
  const sayfa = Number(b.sayfa) || 250;
  return {
    kalinlik: b.kalinlik || Math.max(22, Math.min(52, Math.round(14 + sayfa / 17))),
    yukseklik: 138 + (h % 7) * 6,
    desen: h % 5,
  };
}

// Kapak desenleri (viewBox 100×150, yazı alt yarıda)
const ALTIN = '#e9c46a', KREM = '#f6f1e7';
const DESENLER = [
  `<rect x="7" y="7" width="86" height="136" fill="none" stroke="${ALTIN}" stroke-width="1.2"/><rect x="10" y="10" width="80" height="130" fill="none" stroke="${ALTIN}" stroke-width=".5"/><circle cx="50" cy="42" r="17" fill="none" stroke="${ALTIN}" stroke-width="1.2"/><path d="M50 27 L54 38 L65 42 L54 46 L50 57 L46 46 L35 42 L46 38Z" fill="${ALTIN}"/>`,
  `<rect y="0" width="100" height="62" fill="${KREM}" opacity=".92"/><circle cx="50" cy="62" r="24" fill="${ALTIN}"/><rect y="62" width="100" height="88" fill="var(--renk)"/>`,
  Array.from({ length: 7 }, (_, i) => `<path d="M${50 - 6 * (i + 1)} 70 V${40 - i * 2} a${6 * (i + 1)} ${6 * (i + 1)} 0 0 1 ${12 * (i + 1)} 0 V70" fill="none" stroke="${KREM}" stroke-width="1.4" opacity="${1 - i * 0.12}"/>`).join(''),
  Array.from({ length: 9 }, (_, i) => `<rect x="${8 + i * 9.6}" y="${12 + Math.abs(4 - i) * 6}" width="5" height="${56 - Math.abs(4 - i) * 12}" rx="2.5" fill="${i === 4 ? ALTIN : KREM}" opacity="${i === 4 ? 1 : 0.55}"/>`).join(''),
  `<path d="M0 66 Q25 40 50 58 T100 46 V0 H0Z" fill="${KREM}" opacity=".16"/><path d="M0 74 Q30 52 55 68 T100 58" fill="none" stroke="${ALTIN}" stroke-width="1.6"/><circle cx="72" cy="26" r="9" fill="${KREM}" opacity=".9"/>`,
];

// Kapakta bir satıra yaklaşık 10 harf sığar: uzun kelime ortadan bölünmesin diye yazı küçülür.
const kapakBoyu = (ad) => Math.max(0.5, Math.min(boyut(ad, 1, 0.62, 18), 9.6 / Math.max(...ad.split(/\s+/).map((x) => x.length))));
const boyut = (metin, buyuk, kucuk, esik) => (metin.length <= esik ? buyuk : Math.max(kucuk, buyuk * esik / metin.length));

function sirtHtml(b, o) {
  const genis = o.kalinlik >= 30;
  const ad = String(b.baslik);
  const boy = boyut(ad, genis ? 13 : 11.5, 7.5, genis ? 20 : 16);
  return `<span class="k-yuz k-sirt sirt-${o.desen}"><b style="font-size:${boy.toFixed(1)}px">${esc(ad)}</b>${genis && b.yazar ? `<i>${esc(String(b.yazar).split(/\s+/).at(-1))}</i>` : ''}</span>`;
}

function kapakHtml(b, o) {
  const ad = String(b.baslik);
  return `<span class="k-yuz k-kapak"><svg viewBox="0 0 100 150" preserveAspectRatio="none" aria-hidden="true">${DESENLER[o.desen]}</svg>
    <span class="k-yazi"><b style="font-size:${kapakBoyu(ad).toFixed(2)}em">${esc(ad)}</b><i>${esc(b.yazar)}</i></span></span>`;
}

// Raftaki kitap: yalnız görünen yüzler çizilir (çok kitapta telefon yorulmasın).
export function rafKitabi(b, sira, yatik = false, sinif = '') {
  const o = olculer(b);
  const en = Math.round(o.yukseklik * 0.66);
  return `<a class="k-yuva ${yatik ? 'yatik' : ''} ${sinif}" href="#/kitap/${b.id}" data-kitap aria-label="${esc(b.baslik)}${b.yazar ? ', ' + esc(b.yazar) : ''}"
      style="--renk:${renkOku(b)};--t:${o.kalinlik}px;--h:${o.yukseklik}px;--w:${en}px;--i:${Math.min(sira, 14)}">
    <span class="k3d rafta">${sirtHtml(b, o)}${kapakHtml(b, o)}<span class="k-yuz k-arka"></span><span class="k-yuz k-ust"></span>
      ${b.durum === 'okuyorum' ? '<span class="k-ayrac"></span>' : ''}</span></a>`;
}

// Kitapları raf genişliğine göre sıralara böler.
export function raflaraBol(kitaplar, genislik, bosluk = 3) {
  const raflar = [[]];
  let dolu = 0;
  for (const b of kitaplar) {
    const t = olculer(b).kalinlik + bosluk;
    if (dolu + t > genislik && raflar.at(-1).length) { raflar.push([]); dolu = 0; }
    raflar.at(-1).push(b);
    dolu += t;
  }
  return raflar.map((r) => ({ kitaplar: r, bos: genislik - r.reduce((t, b) => t + olculer(b).kalinlik + bosluk, 0) }));
}

// Hedefte ayrılmış yer: numaralı boş cilt. Klavyeyle gezerken yalnız ilki durak olur, hepsi aynı karta açılır.
export function bosCilt(b, sira) {
  const o = olculer(b);
  return `<a class="k-yuva bos-cilt" href="#/kitap-yeni" data-kitap ${b.ilk ? `aria-label="${b.bos}. kitabın yeri boş, kitap ekle"` : 'tabindex="-1" aria-hidden="true"'}
      style="--renk:#efe8d8;--t:${o.kalinlik}px;--h:${o.yukseklik}px;--w:${Math.round(o.yukseklik * 0.66)}px;--i:${Math.min(sira, 40)}">
    <span class="k3d rafta"><span class="k-yuz k-sirt"><em>${b.bos}</em></span><span class="k-yuz k-kapak"><span class="bos-no">No. ${b.bos}</span></span><span class="k-yuz k-arka"></span><span class="k-yuz k-ust"></span></span></a>`;
}

// Yılın rafı: önce bitenler (bitiş sırasıyla), sonra okunanlar, kalan yerlere hedef kadar boş cilt.
// Çok büyük hedefte raf uzayıp gitmesin: en çok 3 sıra, kitaplar daha çoksa ilk boş yerin sırasına kadar.
export function yilRafi(kitaplar, hedef, yil, genislik) {
  const bitenler = kitaplar.filter((b) => b.durum === 'okudum' && (b.bitis || '').startsWith(yil)).sort((a, b) => a.bitis.localeCompare(b.bitis));
  const dolu = [...bitenler, ...kitaplar.filter((b) => b.durum === 'okuyorum')];
  const yer = hedef ? Math.max(0, hedef - dolu.length) : 1;
  // Boş ciltler biraz incelince tek sıraya sığıyorsa ince çizilir; son cilt alt rafa yalnız düşmesin.
  const kalan = genislik - dolu.reduce((t, b) => t + olculer(b).kalinlik + 3, 0);
  const ince = Math.floor(kalan / yer) - 3;
  const kalinlik = ince >= 16 ? Math.min(25, ince) : 22;
  const bos = Array.from({ length: yer }, (_, i) => ({ bos: dolu.length + i + 1, ilk: i === 0, baslik: 'boş' + i, kalinlik }));
  const hepsi = raflaraBol([...dolu, ...bos], genislik).map((r) => r.kitaplar);
  const ilkBos = hepsi.findIndex((r) => r.some((b) => b.bos));
  const sinir = Math.max(3, ilkBos < 0 ? hepsi.length : ilkBos + 1);
  return { raflar: hepsi.slice(0, sinir), dolu, biten: bitenler.length, gizli: hepsi.slice(sinir).reduce((t, r) => t + r.length, 0) };
}

// Ayrıntı sayfasındaki büyük kitap. ic: açılınca sayfada görünen metin.
export function buyukKitap(b, ic) {
  const o = olculer(b);
  const t = Math.round(o.kalinlik * 0.95);
  return `<div class="k-sahne" style="--renk:${renkOku(b)};--t:${t}px;--h:${Math.round(o.yukseklik * 1.32)}px;--w:${Math.round(o.yukseklik * 0.88)}px">
    <button type="button" class="k-tut" aria-label="Kapağı aç ya da kapat" aria-expanded="false">
      <span class="k3d buyuk">${sirtHtml(b, { ...o, kalinlik: t })}<span class="k-yuz k-arka"></span><span class="k-yuz k-ust"></span><span class="k-yuz k-alt"></span><span class="k-yuz k-yan"></span>
        <span class="k-yuz k-sayfa"><span>${ic}</span></span>
        <span class="k-kanat">${kapakHtml(b, o)}<span class="k-yuz k-ic"></span></span></span></button>
    <p class="kucuk soluk k-ipucu">Çevirmek için sürükle, açmak için dokun</p></div>`;
}

// Küçük kitap: kapağı görünür, süs (ana ekran ve yıl hikâyesi)
export function kucukKitap(b, en = 64, boy = 96) {
  const o = olculer(b);
  return `<span class="k-mini" style="--renk:${renkOku(b)};--t:${Math.round(o.kalinlik * en / 150)}px;--h:${boy}px;--w:${en}px"><span class="k3d">${kapakHtml(b, o)}<span class="k-yuz k-yan"></span><span class="k-yuz k-ust"></span></span></span>`;
}

// Sürükleyince döner, dokununca kapak açılır.
export function kitapBagla(kok) {
  const tut = kok.querySelector('.k-tut');
  if (!tut) return;
  const kitap = tut.querySelector('.k3d');
  let bas = null, aci = -28, egim = 0, surukledi = false;
  const uygula = () => { kitap.style.setProperty('--ry', aci + 'deg'); kitap.style.setProperty('--rx', egim + 'deg'); };
  tut.addEventListener('pointerdown', (e) => { bas = { x: e.clientX, y: e.clientY, aci, egim }; surukledi = false; tut.setPointerCapture(e.pointerId); });
  tut.addEventListener('pointermove', (e) => {
    if (!bas) return;
    const dx = e.clientX - bas.x, dy = e.clientY - bas.y;
    if (Math.abs(dx) + Math.abs(dy) > 8) { surukledi = true; kitap.classList.add('elde'); }
    if (!surukledi) return;
    aci = bas.aci + dx * 0.7;
    egim = Math.max(-25, Math.min(25, bas.egim - dy * 0.3));
    uygula();
  });
  const birak = () => { bas = null; kitap.classList.remove('elde'); };
  tut.addEventListener('pointerup', birak);
  tut.addEventListener('pointercancel', birak);
  tut.addEventListener('click', () => {
    if (surukledi) { surukledi = false; return; } // sürükleme sonundaki tıklama sayılmaz
    const acik = kitap.classList.toggle('acik');
    tut.setAttribute('aria-expanded', acik);
    aci = acik ? -8 : -28; egim = acik ? 8 : 0;
    uygula();
  });
}

// Rafta dokunulan kitap önce çekilir, sonra sayfası açılır.
export function rafBagla(kok) {
  kok.querySelectorAll('[data-kitap]').forEach((a) => a.addEventListener('click', (e) => {
    if (hareketAz() || e.ctrlKey || e.metaKey || e.shiftKey || a.classList.contains('cekildi')) return;
    e.preventDefault();
    a.classList.add('cekildi');
    setTimeout(() => { location.hash = a.getAttribute('href'); }, 430);
  }));
}
