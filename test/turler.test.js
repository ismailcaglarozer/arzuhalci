import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TURLER, yaklasanlar } from '../js/turler.js';

const B = '2026-12-14';

test('kira: ilk süre bitmiş sözleşmede bildirim son günü yine görünür', () => {
  const s = TURLER.kira.sureler({ baslangic: '2025-01-05', sureYil: '1', kira: 20000 }, B);
  const bildirim = s.find((x) => x.etiket.startsWith('Çıkacaksan'));
  assert.ok(bildirim, 'bildirim süresi yok');
  assert.equal(bildirim.tarih, '2026-12-21');
});

test('kira: süresi süren sözleşme', () => {
  const s = TURLER.kira.sureler({ baslangic: '2026-06-01', sureYil: '2', kira: 20000 }, B);
  assert.equal(s.find((x) => x.etiket.startsWith('Çıkacaksan')).tarih, '2028-05-17');
});

test('sipariş: cayma yalnız internetten alışverişte', () => {
  assert.equal(TURLER.siparis.sureler({ teslim: '2026-12-08', internet: true }).length, 2);
  assert.equal(TURLER.siparis.sureler({ teslim: '2026-12-08', internet: false }).length, 1);
});

test('abonelik: geçmiş yenileme tarihi ileri sarılır', () => {
  const [s] = TURLER.abonelik.sureler({ yenileme: '2026-10-20', periyotAy: '1' }, B);
  assert.equal(s.tarih, '2026-12-20');
});

test('yaklaşanlar sıralı ve eski süreler elenir', () => {
  const l = yaklasanlar([
    { tur: 'ozel', baslik: 'a', tarih: '2026-12-30' },
    { tur: 'ozel', baslik: 'b', tarih: '2026-12-15' },
    { tur: 'ozel', baslik: 'eski', tarih: '2026-11-01' },
  ], B);
  assert.deepEqual(l.map((x) => x.etiket), ['b', 'a']);
});
