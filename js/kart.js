// Paylaşılabilir görsel kart: alıntı / yazı → 1080×1350 PNG (Instagram dikey gönderi boyutu)
import { bildir } from './ortak.js';

const G = 1080, Y = 1350, KENAR = 110;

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
  const serif = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
  let boy = 60, satirlar;
  const alan = Y - 2 * KENAR - 220;
  do {
    ctx.font = `${alinti ? 'italic ' : ''}${boy}px ${serif}`;
    satirlar = sar(ctx, metin, G - 2 * KENAR);
    if (satirlar.length * boy * 1.45 <= alan || boy <= 34) break;
    boy -= 4;
  } while (true);
  const azami = Math.floor(alan / (boy * 1.45));
  if (satirlar.length > azami) { satirlar = satirlar.slice(0, azami); satirlar[azami - 1] += ' …'; }

  const yuk = satirlar.length * boy * 1.45;
  let y = Math.max(KENAR + 60, (Y - yuk) / 2 - 40);
  if (alinti) {
    ctx.fillStyle = '#b23a2e'; ctx.font = `bold 160px ${serif}`;
    ctx.fillText('“', KENAR - 20, y + 40);
    y += 40;
  }
  ctx.fillStyle = '#1f2a37'; ctx.font = `${alinti ? 'italic ' : ''}${boy}px ${serif}`;
  for (const s of satirlar) { y += boy * 1.45; ctx.fillText(s, KENAR, y); }

  if (alt) {
    ctx.fillStyle = '#5b6573'; ctx.font = `36px ${serif}`;
    ctx.fillText('— ' + alt, KENAR, y + 90);
  }
  // marka
  ctx.fillStyle = '#b23a2e'; ctx.beginPath(); ctx.arc(KENAR + 14, Y - KENAR + 2, 14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1f2a37'; ctx.font = `600 34px ${serif}`;
  ctx.fillText('Arzuhalci', KENAR + 42, Y - KENAR + 14);
  return c;
}

export async function kartPaylas(veri, dosyaAdi = 'arzuhalci-kart.png') {
  const blob = await new Promise((coz) => kartCiz(veri).toBlob(coz, 'image/png'));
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
