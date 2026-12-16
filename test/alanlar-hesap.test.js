import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as p from '../js/para.js';
import * as c from '../js/ceza-kurallar.js';
import * as e from '../js/egitim.js';

test('asgari ücretin neti her ay 28.075,50 TL', () => {
  const r = p.netMaas(33030);
  assert.ok(r.aylar.every((a) => a.net === 28075.5 && a.vergi === 0));
});
test('yüksek maaş: SGK tavanı ve dilim geçişi', () => {
  const r = p.netMaas(400000);
  assert.equal(r.kesinti, 44590.5); // 297.270 × %15
  // Ocak: matrah 355.409,50 → 28.500 + 165.409,50 × %20 = 61.581,90; istisna 4.211,33 (4.211,325)
  assert.ok(Math.abs(r.aylar[0].vergi - 57370.58) < 0.02, String(r.aylar[0].vergi));
  assert.ok(r.aylar[11].net < r.aylar[0].net);
  // Yıllık vergi = tarife(12 × matrah) − tarife(12 × 28.075,50)
  const yil = 367500 + (355409.5 * 12 - 1500000) * 0.35 - 57881.2;
  assert.ok(Math.abs(r.aylar.reduce((t, a) => t + a.vergi, 0) - yil) < 0.2);
});
test('yasal faiz 31.7.2026’da bölünür', () => {
  const r = p.yasalFaiz(100000, '2026-07-01', '2026-08-31');
  assert.deepEqual(r.donemler.map((d) => [d.oran, d.gun, d.faiz]), [[24, 30, 1972.6], [31, 31, 2632.88]]);
  assert.equal(r.faiz, 4605.48);
  assert.ok(p.yasalFaiz(1, '2005-01-01', '2026-01-01').hata);
});
test('işsizlik ödeneği tavanı ve rapor parası', () => {
  assert.equal(p.issizlikOdenegi(40000).tutar, 16000);
  assert.equal(p.issizlikOdenegi(90000).tutar, 26424);
  assert.deepEqual(p.raporParasi(45000, 10), { odenen: 8, gunluk: 1000, tutar: 8000 });
  assert.equal(p.raporParasi(45000, 2).tutar, 0);
  assert.equal(p.raporParasi(45000, 10, { kaza: true, yatarak: true }).tutar, 7500);
});
test('kredi: plan sıfırlanır, gizli faiz aynı oranı bulur', () => {
  const r = p.krediTaksit(100000, 3, 12);
  assert.ok(Math.abs(r.taksit - 10046.21) < 0.01);
  assert.equal(r.plan.at(-1).kalan, 0);
  assert.ok(Math.abs(p.gizliFaiz(100000, 10046.21, 12) - 3) < 0.001);
  assert.equal(p.gizliFaiz(1200, 100, 12), 0);
  assert.equal(p.krediTaksit(1200, 0, 12).taksit, 100);
});
test('birikim, KDV, reel zam', () => {
  assert.equal(p.birikim({ hedef: 12000, ay: 12 }).aylik, 1000);
  assert.equal(p.birikim({ hedef: 100, mevcut: 200, ay: 3 }).aylik, 0);
  assert.deepEqual(p.kdv(120, 20, true), { haric: 100, kdv: 20, dahil: 120 });
  assert.ok(Math.abs(p.reelDegisim(100, 130, 30).reel) < 1e-9);
});
test('ceza artırım ve indirim', () => {
  const r = c.cezaHesapla({ yil: 10 }, [{ islem: 'indir', oran: '1/6' }]);
  assert.deepEqual(r.sonuc, { yil: 8, ay: 4, gun: 0 });
  // 5 yıl, 1/2 artır → 7 yıl 6 ay; 1/4 indir → 5 yıl 7 ay 15 gün; 1/6 indir → 4 yıl 8 ay 7 gün (artan gün atılır)
  assert.deepEqual(c.cezaHesapla({ yil: 5 }, [{ islem: 'artir', oran: '1/2' }, { islem: 'indir', oran: '1/4' }, { islem: 'indir', oran: '1/6' }]).sonuc, { yil: 4, ay: 8, gun: 7 });
  assert.ok(c.cezaHesapla({ yil: 25 }, [{ islem: 'artir', oran: '1/2' }]).sinir);
  assert.ok(c.cezaHesapla({ yil: 1 }, [{ islem: 'indir', oran: 'altıda bir' }]).hata);
});
test('zamanaşımı sınırları (TCK m.66, 68)', () => {
  const d = (u, y = 'yetiskin') => c.davaZamanasimi(u, y, '2020-01-01').ay / 12;
  assert.deepEqual([d(5), d(5.5), d(19), d(20), d('muebbet'), d('agir')], [8, 15, 15, 20, 25, 30]);
  assert.equal(d(5, '12-15'), 4); assert.equal(c.davaZamanasimi(5, '15-18', '2020-01-01').ay, 64);
  assert.equal(c.davaZamanasimi(5, 'yetiskin', '2020-01-01').uzamisSon, '2032-01-01');
  assert.equal(c.cezaZamanasimi(5, 'yetiskin', '2020-01-01').son, '2030-01-01');
  assert.equal(c.cezaZamanasimi(6, 'yetiskin', '2020-01-01').son, '2040-01-01');
});
test('şikâyet süresi, hakarette iki yıl sınırı', () => {
  assert.equal(c.sikayetSonGun('2026-08-31', '', false).son, '2027-02-28');
  assert.deepEqual(c.sikayetSonGun('2026-12-01', '2025-01-10', true), { son: '2027-01-10', ikiYil: true });
});
test('koşullu salıverilme', () => {
  const r = c.kosulluSaliverme({ yil: 4 }, '1/2', '2026-01-01');
  assert.equal(r.bihakkin, '2030-01-01'); assert.equal(r.toplam, 1461); assert.equal(r.gereken, 731);
  assert.equal(c.kosulluSaliverme({ yil: 4 }, '1/2', '2026-01-01', 31).kosullu, '2027-12-02');
});
test('HAGB, erteleme, seçenek yaptırım sınırları', () => {
  assert.deepEqual([c.cezaSecenekleri({ yil: 1 }).secenek, c.cezaSecenekleri({ yil: 1, gun: 1 }).secenek], [true, false]);
  assert.ok(c.cezaSecenekleri({ yil: 2 }).hagb); assert.ok(!c.cezaSecenekleri({ yil: 2, ay: 1 }).hagb);
  assert.ok(c.cezaSecenekleri({ yil: 3 }, { yas: 'ozel' }).erteleme); assert.ok(!c.cezaSecenekleri({ yil: 3 }).erteleme);
  assert.ok(!c.cezaSecenekleri({ yil: 1 }, { kasitli: true }).hagb);
});
test('başvuru süreleri tatilden kayar, adli tatili haber verir', () => {
  assert.equal(c.basvuruSonGun('ceza-istinaf', '2026-12-15').son, '2026-12-29');
  assert.equal(c.basvuruSonGun('icra-itiraz', '2026-12-25').son, '2027-01-04'); // 1 Ocak cuma
  assert.ok(c.basvuruSonGun('hukuk-istinaf', '2026-07-15').adliTatil);
});
test('üniversite ortalaması', () => {
  const r = e.donemOrtalamasi([{ kredi: 6, harf: 'BA' }, { kredi: 4, harf: 'CC' }], { gno: 3, kredi: 30 });
  assert.equal(r.donem, 2.9); assert.equal(r.genel, 2.98);
  assert.equal(e.hedefOrtalama({ gno: 2.5, kredi: 120, hedef: 2.75, kalan: 60 }).gerekli, 3.25);
  assert.ok(e.hedefOrtalama({ gno: 2, kredi: 200, hedef: 3, kalan: 40 }).imkansiz);
  assert.deepEqual([4, 3.99, 3.98, 3.5, 3, 2].map(e.dortten), [100, 99.76, 99.53, 88.33, 76.66, 53.33]);
  assert.equal(e.yuzden(88.33), 3.5);
});
test('lise yıl sonu ve netler', () => {
  const r = e.liseYilSonu([{ ad: 'Mat', saat: 6, d1: 30, d2: 70 }, { ad: 'Fizik', saat: 2, d1: 40, d2: 50 }]);
  assert.ok(r.dersler[0].gecti); assert.equal(r.kalan.length, 1); assert.equal(r.puani, 48.75); assert.equal(r.durum, 'tekrar');
  assert.equal(e.liseYilSonu([{ ad: 'a', saat: 1, d1: 85, d2: 70 }]).belge1, 'Takdir');
  assert.equal(e.sinavNeti([{ ad: 'Türkçe', dogru: 30, yanlis: 10 }], 4).toplam, 27.5);
  assert.equal(e.sinavNeti([{ ad: 'Mat', dogru: 10, yanlis: 3 }], 3).toplam, 9);
  assert.deepEqual(e.liseDevam(4, 10), { ozursuz: 6, toplam: 16, asildi: false });
});
