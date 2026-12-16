import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TURLER, yaklasanlar, okunamadi } from '../js/turler.js';

test('abonelik: ay sonu günü kaymaz', () => {
  const r = { tur: 'abonelik', baslik: 'x', yenileme: '2026-01-31', periyotAy: 1 };
  assert.equal(TURLER.abonelik.sureler(r, '2026-02-10')[0].tarih, '2026-02-28');
  assert.equal(TURLER.abonelik.sureler(r, '2026-03-10')[0].tarih, '2026-03-31');
});

test('abonelik: anlamsız periyot sayfayı dondurmaz', { timeout: 2000 }, () => {
  for (const periyotAy of ['0.5', '-1', '0', '', 'abc']) {
    assert.equal(TURLER.abonelik.sureler({ yenileme: '2026-01-10', periyotAy }, '2026-12-15')[0].tarih, '2027-01-10');
  }
});

test('eksik tarihli bozuk kayıt ötekilerin sürelerini engellemez', () => {
  const liste = yaklasanlar([
    { id: 'a', tur: 'abonelik', baslik: 'bozuk' }, { id: 'b', tur: 'yok', baslik: 'bilinmeyen tür' },
    { id: 'c', tur: 'kira', baslik: 'bozuk', baslangic: 'abc' },
    { id: 'd', tur: 'ozel', baslik: 'sağlam', tarih: '2026-12-20' }], '2026-12-15');
  assert.deepEqual(liste.map((s) => s.kayit.id), ['d']);
});

test('okunamayan kayıt işaretlenir, tarihsiz ama sağlam kayıt işaretlenmez', () => {
  const b = '2026-12-15';
  assert.equal(okunamadi({ tur: 'kira', baslangic: 'abc' }, b), true);
  assert.equal(okunamadi({ tur: 'ozel', baslik: 'x' }, b), false); // tarihi isteğe bağlı
  assert.equal(okunamadi({ tur: 'abonelik', baslik: 'x' }, b), true);
  assert.equal(okunamadi({ tur: 'ozel', baslik: 'x', tarih: '2026-12-20' }, b), false);
  assert.equal(okunamadi({ tur: 'borc', yon: 'verdim', tutar: 5, tarih: b }, b), false); // vade konuşulmamış: süre yok, hata da yok
});
