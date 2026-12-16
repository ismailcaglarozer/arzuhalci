// Hatırlatma: .ics dosyası üretir; telefon onu kendi takvimine alarmlı ekler.
// Saat yoksa etkinlik son günün sabahı 09:00, alarm 3 gün önce ve aynı gün. Saat varsa (uçuş, randevu) alarm 1 gün ve 2 saat önce.

import { dosyaVer } from './ortak.js';

function kacis(s) {
  return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function icsMetni({ baslik, tarih, aciklama, saat, kural }) {
  const gun = tarih.replace(/-/g, '');
  const uid = `${gun}-${Math.random().toString(36).slice(2)}@arzuhalci`;
  const simdi = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Arzuhalci//TR', 'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`, `DTSTAMP:${simdi}`,
    `DTSTART:${gun}T${saat ? saat.replace(':', '') : '0900'}00`, `DURATION:PT${saat ? '1H' : '30M'}`,
    ...(kural ? [`RRULE:${kural}`] : []),
    `SUMMARY:${kacis(baslik)}`,
    `DESCRIPTION:${kacis(aciklama || '')}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${kacis(baslik)}`, `TRIGGER:${kural ? 'PT0M' : saat ? '-P1D' : '-P3D'}`, 'END:VALARM',
    ...(kural ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${kacis(baslik)}`, `TRIGGER:${saat ? '-PT2H' : 'PT0M'}`, 'END:VALARM']),
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

export async function takvimeEkle(olay) {
  const blob = new Blob([icsMetni(olay)], { type: 'text/calendar;charset=utf-8' });
  const ad = `${olay.baslik.replace(/[^\wçğıöşüÇĞİÖŞÜ -]/g, '').slice(0, 40) || 'hatirlatma'}.ics`;
  return dosyaVer(blob, ad, olay.baslik);
}
