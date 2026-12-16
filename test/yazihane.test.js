import test from 'node:test';
import assert from 'node:assert/strict';
import { yilRafi } from '../js/kitap3d.js';

const k = (id, durum, bitis = '') => ({ id, baslik: id, yazar: '', sayfa: '300', durum, bitis });
const duz = (r) => r.raflar.flat();

test('yıl rafı: bitenler bitiş sırasıyla, sonra okunan, sonra boş yerler', () => {
  const r = yilRafi([k('c', 'okuyorum'), k('b', 'okudum', '2026-05-01'), k('a', 'okudum', '2026-02-01'), k('eski', 'okudum', '2025-12-31'), k('tarihsiz', 'okudum'), k('sonra', 'okuyacagim')], 5, '2026', 320);
  assert.deepEqual(duz(r).map((x) => x.id || x.bos), ['a', 'b', 'c', 4, 5]);
  assert.equal(r.biten, 2);
  assert.equal(duz(r).filter((x) => x.ilk).length, 1);
});
test('hedef yoksa tek boş yer, hedef dolduysa boş yer yok', () => {
  assert.deepEqual(duz(yilRafi([], 0, '2026', 320)).map((x) => x.bos), [1]);
  const r = yilRafi([k('a', 'okudum', '2026-02-01'), k('b', 'okudum', '2026-03-01')], 1, '2026', 320);
  assert.deepEqual(duz(r).map((x) => x.id), ['a', 'b']);
});
test('büyük hedefte en çok 3 sıra çizilir, gizlenen sayılır', () => {
  const r = yilRafi([], 999, '2026', 320);
  assert.equal(r.raflar.length, 3);
  assert.equal(duz(r).length + r.gizli, 999);
});
test('çok kitapta hiçbir gerçek kitap gizlenmez', () => {
  const r = yilRafi(Array.from({ length: 60 }, (_, i) => k('k' + i, 'okudum', '2026-03-01')), 200, '2026', 320);
  assert.equal(duz(r).filter((x) => x.id).length, 60);
  assert.ok(duz(r).some((x) => x.bos));
  assert.equal(duz(r).length + r.gizli, 200);
});
test('12 kitaplık hedef telefonda tek sıraya sığar', () => {
  assert.equal(yilRafi([], 12, '2026', 319).raflar.length, 1);
  assert.equal(yilRafi([{ ...k('kalın', 'okuyorum'), sayfa: '900' }], 12, '2026', 319).raflar.length, 1);
});
