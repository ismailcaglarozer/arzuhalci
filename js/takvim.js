// Hatırlatma: .ics dosyası üretir; telefon onu kendi takvimine alarmlı ekler.
// Etkinlik son günün sabahı 09:00; alarm 3 gün önce ve aynı gün.

function kacis(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function icsMetni({ baslik, tarih, aciklama }) {
  const gun = tarih.replace(/-/g, '');
  const uid = `${gun}-${Math.random().toString(36).slice(2)}@arzuhalci`;
  const simdi = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Arzuhalci//TR', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`, `DTSTAMP:${simdi}`,
    `DTSTART:${gun}T090000`, `DTEND:${gun}T093000`,
    `SUMMARY:${kacis(baslik)}`,
    `DESCRIPTION:${kacis(aciklama || '')}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${kacis(baslik)}`, 'TRIGGER:-P3D', 'END:VALARM',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${kacis(baslik)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

export async function takvimeEkle(olay) {
  const blob = new Blob([icsMetni(olay)], { type: 'text/calendar;charset=utf-8' });
  const ad = `${olay.baslik.replace(/[^\wçğıöşüÇĞİÖŞÜ -]/g, '').slice(0, 40) || 'hatirlatma'}.ics`;
  // Ana ekrana eklenmiş uygulamada (özellikle iPhone) indirme çalışmayabilir: paylaş menüsünü dene.
  const uygulamaModu = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (uygulamaModu && navigator.canShare) {
    const dosya = new File([blob], ad, { type: 'text/calendar' });
    if (navigator.canShare({ files: [dosya] })) {
      try { await navigator.share({ files: [dosya], title: olay.baslik }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = ad;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
