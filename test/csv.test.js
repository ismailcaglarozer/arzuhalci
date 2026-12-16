import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csvMetni, tabloSatirlari } from '../js/csv.js';

test('csv: ayırıcı, ondalık, tırnak, formül', () => {
  assert.equal(csvMetni([['a;b', 'de "x"', 1234.5, '=1+1', null]]), '\uFEFF"a;b";"de ""x""";1234,5;\'=1+1;\r\n');
});
test('tablo satırları', () => {
  const s = tabloSatirlari({
    kayitlar: [{ id: 'a', tur: 'harcama', baslik: 'Market', tarih: '2026-12-01', tutar: 120.5, kategori: 'Market', olusturma: '2026-12-02T10:00:00Z' }, { id: 'l', tur: 'liste', baslik: 'Pazar', maddeler: 'Süt\nEkmek' }, { id: 'x', tur: 'bilinmeyen', baslik: 'x' }],
    kitaplar: [{ baslik: 'Kitap', yazar: 'Y', durum: 'okudum', bitis: '2026-11-03', puan: '4' }], filmler: [{ ad: 'D', tur: 'dizi', durum: 'izliyorum', sezon: 2, bolum: 3 }], yazilar: [{ baslik: 'G', metin: 'm', olusturma: '2026-12-02T10:00:00Z' }],
  });
  assert.equal(s.length, 6);
  assert.ok(s.every((r) => r.length === 7));
  assert.deepEqual(s[1].slice(0, 5), ['Harcama', 'Market', '01.12.2026', 120.5, 'Market']);
  assert.equal(s[1][6], '02.12.2026');
  assert.equal(s[2][5], 'Süt, Ekmek');
  assert.equal(s[4][5], 'sezon 2, bölüm 3');
});
