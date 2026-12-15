// Afiş çizimi: gerçek afişler telifli olduğu için her yapıma kendi afişimizi çiziyoruz.
// afisSvg(film) → SVG metni. Saf fonksiyon; hem ekranda hem paylaşılan görselde kullanılır.
import { esc } from './ortak.js';

export const TURLER = {
  dram: 'Dram', komedi: 'Komedi', suc: 'Suç / gizem', bilimkurgu: 'Bilim kurgu', fantastik: 'Fantastik', korku: 'Korku',
  romantik: 'Romantik', aksiyon: 'Aksiyon', animasyon: 'Animasyon', tarih: 'Tarih / dönem', belgesel: 'Belgesel',
};
export const RENKLER = ['#1f4e79', '#b23a2e', '#2f6f5e', '#5b3f8c', '#b9770e', '#3a3f4a', '#8c2f5b', '#1d7a8c'];

const ACIK = '#f6f1e7';
const UZAKLIK = 0.0001;

// Aynı ad hep aynı afişi versin diye addan üretilen sabit sayılar (rastgele değil).
function tohum(s) {
  let h = 2166136261;
  for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519) + 1 | 0;
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  };
}
const n = (x) => Math.round(x * 10) / 10;
const cember = (x, y, r, ek) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" ${ek}/>`;
const yildizlar = (r, adet, tavan) => Array.from({ length: adet }, () =>
  cember(r() * 200, r() * tavan, 0.5 + r() * 1.2, `fill="${ACIK}" opacity="${n(0.4 + r() * 0.6)}"`)).join('');
const daglar = (r, taban, yuk, renk, op) => {
  let d = `M0 ${taban}`;
  for (let x = 0; x <= 200; x += 40) d += ` L${x + 20} ${n(taban - yuk * (0.4 + r() * 0.6))} L${x + 40} ${n(taban - yuk * 0.15)}`;
  return `<path d="${d} L240 300 L0 300Z" fill="${renk}" opacity="${op}"/>`;
};

// Her motif 200×300 alanın üst ~190 birimini kullanır; alt kısım yazıya kalır.
const MOTIFLER = {
  dram: (r) => { // pencerede tek ışık
    const x = 50 + r() * 60;
    let s = '';
    for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) {
      s += `<rect x="${24 + i * 40}" y="${22 + j * 32}" width="28" height="22" fill="${ACIK}" opacity=".13"/>`;
    }
    const i = Math.floor((x - 50) / 15) % 4, j = 1 + Math.floor(r() * 3);
    return `${s}<rect x="${24 + i * 40}" y="${22 + j * 32}" width="28" height="22" fill="#f2c14e"/>`;
  },
  komedi: (r) => {
    let s = '';
    const cx = 100, cy = 180;
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * (1 + i / 14), b = Math.PI * (1 + (i + 0.5) / 14);
      s += `<path d="M${cx} ${cy} L${n(cx + 230 * Math.cos(a))} ${n(cy + 230 * Math.sin(a))} L${n(cx + 230 * Math.cos(b))} ${n(cy + 230 * Math.sin(b))}Z" fill="${ACIK}" opacity=".16"/>`;
    }
    return s + cember(cx, cy, 46 + r() * 12, 'fill="#f2c14e"');
  },
  suc: (r) => { // parmak izi
    let s = '';
    const x = 80 + r() * 40, y = 100;
    for (let i = 1; i < 11; i++) {
      s += `<ellipse cx="${n(x)}" cy="${y}" rx="${i * 7}" ry="${i * 9.4}" fill="none" stroke="${ACIK}" stroke-width="2.4" opacity="${n(0.75 - i * 0.05)}" stroke-dasharray="${n(20 + r() * 40)} ${n(4 + r() * 8)}"/>`;
    }
    return s;
  },
  bilimkurgu: (r) => {
    const x = 60 + r() * 80, y = 90, b = 34 + r() * 14;
    return yildizlar(r, 45, 200) + cember(x, y, b, `fill="${ACIK}"`)
      + cember(x - b * 0.25, y - b * 0.1, b * 0.9, 'fill="#000" opacity=".12"')
      + `<ellipse cx="${n(x)}" cy="${y}" rx="${n(b * 1.9)}" ry="${n(b * 0.42)}" fill="none" stroke="#f2c14e" stroke-width="4" transform="rotate(-18 ${n(x)} ${y})"/>`;
  },
  fantastik: (r) => yildizlar(r, 25, 90) + cember(60 + r() * 80, 62, 20, 'fill="#f2c14e"')
    + daglar(r, 190, 110, ACIK, 0.25) + daglar(r, 215, 80, '#000', 0.3),
  korku: (r) => {
    let s = cember(100, 92, 48, `fill="${ACIK}" opacity=".9"`);
    for (let i = 0; i < 11; i++) {
      const x = i * 20 + r() * 8, y = 95 + r() * 60;
      s += `<path d="M${n(x)} ${n(y)} l9 ${n(220 - y)} l-18 0Z" fill="#0d0d12"/>`;
    }
    return s;
  },
  romantik: (r) => {
    const b = 44 + r() * 8;
    return cember(78, 100, b, 'fill="#f2c14e" opacity=".85"') + cember(122, 100, b, `fill="${ACIK}" opacity=".7"`);
  },
  aksiyon: (r) => {
    let s = '';
    for (let i = 0; i < 7; i++) {
      const x = -60 + i * 42 + r() * 10, g = 8 + r() * 18;
      s += `<path d="M${n(x - 45)} 300 l135 -300 l${n(g)} 0 l-135 300Z" fill="${i % 3 === 1 ? '#f2c14e' : ACIK}" opacity="${i % 3 === 1 ? 0.9 : 0.2}"/>`;
    }
    return s;
  },
  animasyon: (r) => {
    const renk = ['#f2c14e', ACIK, '#7fd1c7', '#f28f79'];
    let s = '';
    for (let i = 0; i < 9; i++) {
      const x = 20 + r() * 160, y = 20 + r() * 150, b = 10 + r() * 20, c = renk[i % 4];
      s += i % 3 === 0 ? cember(x, y, b, `fill="${c}" opacity=".9"`)
        : i % 3 === 1 ? `<rect x="${n(x - b)}" y="${n(y - b)}" width="${n(b * 2)}" height="${n(b * 2)}" rx="5" fill="${c}" opacity=".9" transform="rotate(${n(r() * 60)} ${n(x)} ${n(y)})"/>`
          : `<path d="M${n(x)} ${n(y - b)} L${n(x + b)} ${n(y + b)} L${n(x - b)} ${n(y + b)}Z" fill="${c}" opacity=".9"/>`;
    }
    return s;
  },
  tarih: () => { // sütunlar
    let s = `<path d="M22 58 L100 22 L178 58Z" fill="${ACIK}" opacity=".85"/><rect x="22" y="62" width="156" height="9" fill="${ACIK}" opacity=".85"/>`;
    for (let i = 0; i < 5; i++) s += `<rect x="${30 + i * 31}" y="76" width="16" height="96" fill="${ACIK}" opacity="${i === 3 ? 0.35 : 0.75}"/>`;
    return s + `<rect x="16" y="176" width="168" height="9" fill="${ACIK}" opacity=".85"/>`;
  },
  belgesel: (r) => { // yükselti çizgileri
    let s = '';
    for (let j = 0; j < 12; j++) {
      const y = 30 + j * 14, t = r() * 100, g = 6 + r() * 12;
      s += `<path d="M0 ${y} C50 ${n(y - g)} ${n(50 + t / 2)} ${n(y + g)} 110 ${y} S170 ${n(y - g)} 200 ${y}" fill="none" stroke="${j === 5 ? '#f2c14e' : ACIK}" stroke-width="${j === 5 ? 4 : 1.8}" opacity="${j === 5 ? 1 : 0.5}"/>`;
    }
    return s;
  },
};

// Adı satırlara böler, sığan en büyük yazı boyunu seçer.
export function baslikSatirlari(ad, azamiSatir = 4) {
  const kelimeler = String(ad).trim().split(/\s+/);
  for (const boy of [27, 23, 19, 16, 13]) {
    const sigar = Math.floor(176 / (boy * 0.58));
    const satirlar = [];
    for (const k of kelimeler) {
      const son = satirlar.at(-1);
      if (son !== undefined && (son + ' ' + k).length <= sigar) satirlar[satirlar.length - 1] = son + ' ' + k;
      else satirlar.push(k);
    }
    if (satirlar.length * boy * 1.1 <= 82 && satirlar.length <= azamiSatir && satirlar.every((s) => s.length <= sigar)) return { boy, satirlar };
  }
  // Çok uzun ad: en küçük boyda kes.
  const sigar = 23, tam = String(ad).trim(), satirlar = [];
  for (let i = 0; i < tam.length && satirlar.length < azamiSatir; i += sigar) satirlar.push(tam.slice(i, i + sigar).trim());
  if (tam.length > sigar * azamiSatir) satirlar[azamiSatir - 1] = satirlar[azamiSatir - 1].slice(0, sigar - 1) + '…';
  return { boy: 13, satirlar };
}

export function afisSvg(f) {
  const r = tohum(f.ad + '|' + (f.yapimYili || ''));
  const renk = /^#[0-9a-f]{6}$/i.test(f.renk) ? f.renk : RENKLER[0];
  const motif = Object.hasOwn(MOTIFLER, f.janr) ? MOTIFLER[f.janr] : MOTIFLER.dram;
  const { boy, satirlar } = baslikSatirlari(f.ad || 'Adsız');
  const ilk = 282 - (satirlar.length - 1) * boy * 1.1 - 14;
  const alt = [f.yapimYili, f.kisi].filter(Boolean).join(' · ').slice(0, 34);
  const id = 'g' + Math.floor(r() / UZAKLIK);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="200" height="300" aria-hidden="true">
<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset=".72" stop-color="#000" stop-opacity=".6"/><stop offset="1" stop-color="#000" stop-opacity=".8"/></linearGradient></defs>
<rect width="200" height="300" fill="${renk}"/>${motif(r)}<rect width="200" height="300" fill="url(#${id})"/>
<g fill="${ACIK}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"><g font-size="${boy}" font-weight="800">${satirlar.map((s, i) =>
    `<text x="12" y="${n(ilk + i * boy * 1.1)}">${esc(s)}</text>`).join('')}</g>
<text x="12" y="287" font-size="9.5" opacity=".85">${esc(alt)}</text></g></svg>`;
}
