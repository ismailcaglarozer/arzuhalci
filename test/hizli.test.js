import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cozumle } from '../js/hizli.js';
import { TURLER } from '../js/turler.js';

const B = '2026-12-15'; // Salı
const c = (s) => { const r = cozumle(s, B); return [r.tur, r.alanlar]; };
test('harcama', () => {
  assert.deepEqual(c('market 250'), ['harcama', { baslik: 'Market', tarih: B, tutar: 250, kategori: 'Market' }]);
  assert.deepEqual(c('dün taksi 1.250,50 tl'), ['harcama', { baslik: 'Taksi', tarih: '2026-12-14', tutar: 1250.5, kategori: 'Ulaşım' }]);
  assert.deepEqual(c('2 kahve 180₺'), ['harcama', { baslik: '2 kahve', tarih: B, tutar: 180, kategori: 'Yemek' }]);
  assert.deepEqual(c('doktor 800'), ['harcama', { baslik: 'Doktor', tarih: B, tutar: 800, kategori: 'Sağlık' }]);
  assert.equal(c('pazar 300')[0], 'harcama'); assert.equal(c('A101 90')[1].kategori, 'Market');
  assert.equal(c('3 aralık kitap 400')[1].tarih, '2026-12-03');
});
test('gün adı: para yazıldıysa geçmiş, yoksa gelecek', () => {
  assert.deepEqual(c('pazartesi market 200'), ['harcama', { baslik: 'Market', tarih: '2026-12-14', tutar: 200, kategori: 'Market' }]);
  assert.equal(c('salı taksi 90')[1].tarih, B); assert.equal(c('cuma taksi 300 tl')[1].tarih, '2026-12-11'); assert.equal(c('cuma 15:00 dişçi')[1].tarih, '2026-12-18');
});
test('randevu, sınav, gün', () => {
  assert.deepEqual(c('yarın 15:00 dişçi'), ['randevu', { baslik: 'Dişçi', tarih: '2026-12-16', saat: '15:00' }]);
  assert.deepEqual(c("cuma günü saat 9'da Ali ile buluşma"), ['randevu', { baslik: 'Ali ile buluşma', tarih: '2026-12-18', saat: '09:00' }]);
  assert.deepEqual(c('20 aralık ceza genel vizesi'), ['sinav', { baslik: 'Ceza genel', tarih: '2026-12-20', cesit: 'Vize' }]);
  assert.deepEqual(c('4 ocak ceza sınavı 10:30'), ['sinav', { baslik: 'Ceza', tarih: '2027-01-04', saat: '10:30' }]);
  assert.deepEqual(c('annemin doğum günü 5 mart'), ['gun', { baslik: 'Annemin doğum günü', tarih: '2027-03-05' }]);
  assert.equal(c('haftaya cuma toplantı')[1].tarih, '2026-12-25'); assert.equal(c('salı berber')[1].tarih, '2026-12-22');
  assert.equal(c('3 gün sonra kargo')[1].tarih, '2026-12-18'); assert.equal(c('22.12.2026 uçuş 07:05')[0], 'yolculuk');
  assert.deepEqual(c('elektrik faturası 450 tl 20 aralık'), ['fatura', { baslik: 'Elektrik faturası', tarih: '2026-12-20', tutar: 450 }]);
});
test('liste, belirsiz ve bozuk girdiler', () => {
  assert.deepEqual(c('süt, ekmek, peynir'), ['liste', { baslik: 'Liste', maddeler: 'Süt\nEkmek\nPeynir' }]);
  assert.deepEqual(c('kütüphane kartı'), ['ozel', { baslik: 'Kütüphane kartı' }]);
  assert.equal(cozumle('   ', B), null); assert.equal(c('31 şubat toplantı')[1].tarih, undefined);
  assert.equal(c('250')[1].baslik, 'Harcama');
  for (const s of ['99:99', '...', '₺', '0', '-5', '1e9', '20.13', '<b>x</b> 5', "'", '999 gün sonra x']) assert.ok(TURLER[c(s)[0]], s);
});
