// Paylaşılabilir görsel kart: alıntı / yazı → 1080×1350 PNG (Instagram dikey gönderi boyutu)
import { bildir } from './ortak.js';
import { afisSvg } from './afis.js';
import { olculer } from './kitap3d.js';

const G = 1080, Y = 1350, KENAR = 110;
const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';

function sar(ctx, metin, genislik) {
  const satirlar = [];
  for (const paragraf of metin.split('\n')) {
    let satir = '';
    for (const kelime of paragraf.split(/\s+/)) {
      const dene = satir ? satir + ' ' + kelime : kelime;
      if (ctx.measureText(dene).width > genislik && satir) { satirlar.push(satir); satir = kelime; } else satir = dene;
    }
    satirlar.push(satir);
  }
  return satirlar;
}

export function kartCiz({ metin, alt, alinti = false }) {
  const c = document.createElement('canvas');
  c.width = G; c.height = Y;
  const ctx = c.getContext('2d');
  // kâğıt
  ctx.fillStyle = '#f6f1e7'; ctx.fillRect(0, 0, G, Y);
  ctx.strokeStyle = '#e3dccd'; ctx.lineWidth = 4; ctx.strokeRect(40, 40, G - 80, Y - 80);

  // Metni sığdır: uzunsa yazı küçülür, yine sığmazsa kesilir.
  let boy = 60, satirlar;
  const alan = Y - 2 * KENAR - 220;
  do {
    ctx.font = `${alinti ? 'italic ' : ''}${boy}px ${SERIF}`;
    satirlar = sar(ctx, metin, G - 2 * KENAR);
    if (satirlar.length * boy * 1.45 <= alan || boy <= 34) break;
    boy -= 4;
  } while (true);
  const azami = Math.floor(alan / (boy * 1.45));
  if (satirlar.length > azami) { satirlar = satirlar.slice(0, azami); satirlar[azami - 1] += ' …'; }

  const yuk = satirlar.length * boy * 1.45;
  let y = Math.max(KENAR + 60, (Y - yuk) / 2 - 40);
  if (alinti) {
    ctx.fillStyle = '#b23a2e'; ctx.font = `bold 160px ${SERIF}`;
    ctx.fillText('“', KENAR - 20, y + 40);
    y += 40;
  }
  ctx.fillStyle = '#1f2a37'; ctx.font = `${alinti ? 'italic ' : ''}${boy}px ${SERIF}`;
  for (const s of satirlar) { y += boy * 1.45; ctx.fillText(s, KENAR, y); }

  if (alt) {
    ctx.fillStyle = '#5b6573'; ctx.font = `36px ${SERIF}`;
    ctx.fillText('— ' + alt, KENAR, y + 90);
  }
  marka(ctx);
  return c;
}

function marka(ctx) {
  ctx.fillStyle = '#b23a2e'; ctx.beginPath(); ctx.arc(KENAR + 14, Y - KENAR + 2, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f2a37'; ctx.font = `600 34px ${SERIF}`;
  ctx.fillText('Arzuhalci', KENAR + 42, Y - KENAR + 14);
}

// Yıl özeti: sayılar + en fazla 9 afiş (en yüksek puanlılar önde)
export async function ozetCiz(o) {
  const c = document.createElement('canvas');
  c.width = G; c.height = Y;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6f1e7'; ctx.fillRect(0, 0, G, Y);
  ctx.strokeStyle = '#e3dccd'; ctx.lineWidth = 4; ctx.strokeRect(40, 40, G - 80, Y - 80);
  ctx.fillStyle = '#1f2a37'; ctx.font = `700 72px ${SERIF}`;
  ctx.fillText(`${o.yil} özetim`, KENAR, 165);
  ctx.fillStyle = '#5b6573'; ctx.font = `36px ${SERIF}`;
  ctx.fillText([o.film && `${o.film} film`, o.dizi && `${o.dizi} dizi`, o.bolum && `${o.bolum} bölüm`].filter(Boolean).join('  ·  '), KENAR, 222);

  const liste = o.biten.slice(0, 9);
  const sutun = liste.length <= 4 ? Math.min(2, liste.length) : 3;
  const satir = Math.ceil(liste.length / sutun), bosluk = 24, ustu = 265, alan = Y - ustu - 150;
  const gen = Math.min((G - 2 * KENAR - (sutun - 1) * bosluk) / sutun, (alan - (satir - 1) * bosluk) / satir / 1.5);
  const sol = (G - sutun * gen - (sutun - 1) * bosluk) / 2;
  for (const [i, f] of liste.entries()) {
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(afisSvg(f));
    await img.decode();
    ctx.drawImage(img, sol + (i % sutun) * (gen + bosluk), ustu + Math.floor(i / sutun) * (gen * 1.5 + bosluk), gen, gen * 1.5);
  }
  marka(ctx);
  return c;
}
// Yıl hikâyesi: bitirilen kitaplar rafta, filmler duvarda, tek görselde
export async function yilCiz(y) {
  const c = document.createElement('canvas');
  c.width = G; c.height = Y;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6f1e7'; ctx.fillRect(0, 0, G, Y);
  ctx.strokeStyle = '#e3dccd'; ctx.lineWidth = 4; ctx.strokeRect(40, 40, G - 80, Y - 80);
  ctx.fillStyle = '#1f2a37'; ctx.font = `700 76px ${SERIF}`;
  ctx.fillText(`${y.yil} hikâyem`, KENAR, 175);
  ctx.fillStyle = '#5b6573'; ctx.font = `36px ${SERIF}`;
  ctx.fillText([y.kitap.length && `${y.kitap.length} kitap`, y.film.film && `${y.film.film} film`, y.film.dizi && `${y.film.dizi} dizi`, y.film.bolum && `${y.film.bolum} bölüm`].filter(Boolean).join('  ·  '), KENAR, 235);

  const EN = G - 2 * KENAR, ustu = 285, altSinir = 1165;
  const filmler = y.film.biten.slice(0, y.kitap.length ? 3 : 6);
  const rafTaban = filmler.length ? altSinir : 860;
  const alan = altSinir - ustu - (y.kitap.length ? 390 : 0);
  if (filmler.length) {
    const sutun = Math.min(3, filmler.length), satir = Math.ceil(filmler.length / sutun), bos = 24;
    const gen = Math.min((EN - (sutun - 1) * bos) / sutun, (alan - (satir - 1) * bos) / satir / 1.5);
    const sol = (G - sutun * gen - (sutun - 1) * bos) / 2, ust = ustu + (alan - satir * gen * 1.5 - (satir - 1) * bos) / 2;
    for (const [i, f] of filmler.entries()) {
      const img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(afisSvg(f));
      await img.decode();
      ctx.drawImage(img, sol + (i % sutun) * (gen + bos), ust + Math.floor(i / sutun) * (gen * 1.5 + bos), gen, gen * 1.5);
    }
  }
  if (y.kitap.length) rafCiz(ctx, y.kitap, rafTaban, EN);
  marka(ctx);
  return c;
}

function rafCiz(ctx, kitaplar, taban, en) {
  const raf = [];
  let dolu = 0;
  for (const b of kitaplar.slice().reverse()) { // en son bitenler önce; raf dolunca dur
    const o = olculer(b), t = o.kalinlik * 2;
    if (dolu + t + 6 > en) break;
    raf.push([b, t, o.yukseklik * 1.85]);
    dolu += t + 6;
  }
  let x = (G - dolu) / 2;
  for (const [b, t, h] of raf) {
    ctx.fillStyle = /^#[0-9a-f]{6}$/i.test(b.renk) ? b.renk : '#2f6f5e'; ctx.fillRect(x, taban - h, t, h);
    const g = ctx.createLinearGradient(x, 0, x + t, 0);
    [[0, 'rgba(0,0,0,.35)'], [0.3, 'rgba(255,255,255,.16)'], [0.65, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.32)']].forEach(([d, r]) => g.addColorStop(d, r));
    ctx.fillStyle = g; ctx.fillRect(x, taban - h, t, h);
    ctx.fillStyle = '#e9c46a'; ctx.fillRect(x, taban - h + 22, t, 4); ctx.fillRect(x, taban - 20, t, 4);
    ctx.save();
    ctx.translate(x + t / 2, taban - 34); ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle';
    let boy = Math.min(30, t * 0.5), ad = String(b.baslik);
    const sigmaz = () => { ctx.font = `700 ${boy}px ${SERIF}`; return ctx.measureText(ad).width > h - 80; };
    while (sigmaz() && boy > 21) boy -= 1;
    while (sigmaz() && ad.length > 3) ad = ad.slice(0, -2).trimEnd() + '…';
    ctx.fillText(ad, 0, 0);
    ctx.restore();
    x += t + 6;
  }
  ctx.fillStyle = '#8f673f'; ctx.fillRect(KENAR - 20, taban, en + 40, 20);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(KENAR - 20, taban + 14, en + 40, 6);
}
export const yilPaylas = async (y) => gorselPaylas(await yilCiz(y), `arzuhalci-${y.yil}-hikayem.png`);
export const ozetPaylas = async (o) => gorselPaylas(await ozetCiz(o), `arzuhalci-${o.yil}-ozet.png`);
export const kartPaylas = (veri) => gorselPaylas(kartCiz(veri), 'arzuhalci-kart.png');

async function gorselPaylas(canvas, dosyaAdi) {
  const blob = await new Promise((coz) => canvas.toBlob(coz, 'image/png'));
  const dosya = new File([blob], dosyaAdi, { type: 'image/png' });
  if (navigator.canShare?.({ files: [dosya] })) {
    try { await navigator.share({ files: [dosya] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = dosyaAdi;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  bildir('Görsel indirildi. Galeriden paylaşabilirsin.');
}
