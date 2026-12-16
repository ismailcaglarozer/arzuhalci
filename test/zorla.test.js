// Uç değerler: hiçbir araç donmaz, ekrana NaN yazmaz; bozuk yedek biçime girer, sağlam yedek değişmez.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARACLAR, eksiAlan } from '../js/hesapla.js';
import { yedekTemizle } from '../js/temizle.js';

const deger = (a, n) => {
  if (a.tip === 'number') return n;
  if (a.tip === 'tablo') return [0, 1].map(() => Object.fromEntries(a.sutunlar.map((s) => [s.ad, deger(s, n)])));
  return { date: '2026-12-15', time: '10:00', checkbox: true }[a.tip] ?? (a.tip === 'select' ? String([a.secenekler[0]].flat()[0]) : 'Ayşe ' + n);
};
const BILEREK = ['sure', 'kosullu']; // dev sayıda tarih taşar; ekran "hesap yapılamadı" der
test('araçlar uç sayılarda donmaz, anlamsız yazmaz', () => {
  for (const [ad, t] of Object.entries(ARACLAR)) for (const n of [0, 0.5, 12, 99999999, '']) {
    const v = Object.fromEntries(t.alanlar.map((a) => [a.ad, deger(a, n)])), t0 = Date.now();
    let s = '';
    try { s = String(t.hesapla(v)); } catch (e) { assert.ok(BILEREK.includes(ad) && n === 99999999, `${ad} ${n}: ${e.message}`); }
    assert.ok(Date.now() - t0 < 2000, `${ad} ${n} yavaş`);
    assert.doesNotMatch(s, /NaN|undefined|Infinity|Invalid/, `${ad} ${n}`);
  }
});
test('eksi sayı yakalanır, yüzde aracında serbesttir', () => {
  assert.equal(eksiAlan(ARACLAR.mesai, Object.fromEntries(ARACLAR.mesai.alanlar.map((a) => [a.ad, deger(a, -5)]))), ARACLAR.mesai.alanlar.find((a) => a.tip === 'number').etiket);
  assert.equal(eksiAlan(ARACLAR.yuzde, { a: -5, b: -5 }), ''); assert.notEqual(eksiAlan(ARACLAR.net, Object.fromEntries(ARACLAR.net.alanlar.map((a) => [a.ad, deger(a, -5)]))), '');
});
test('yedek temizliği', () => {
  const saglam = { kayitlar: [{ id: 'a', tur: 'harcama', baslik: 'Market', tutar: 120.5, tarih: '2026-12-01', kategori: 'Market', notlar: '', olusturma: '2026-12-01T10:00:00Z' }, { id: 'b', tur: 'rutin', baslik: 'Su', yapilan: { '2026-12-01': 2 } }],
    filmler: [{ id: 'f', ad: 'Dizi', tur: 'dizi', bolum: 3, izlenme: [{ tarih: '2026-12-01', sezon: 1, bolum: 3, onceki: { bolum: 2 } }], notlar: [] }], hedefler: [{ id: 'butce', tutar: 5, kategoriler: { Market: 3 } }] };
  assert.deepEqual(yedekTemizle(saglam), saglam);
  const [k] = yedekTemizle({ kayitlar: [{ id: 'a', tur: 'yolculuk', baslik: 7, tarih: '2026-02-30', saat: 'x', tutar: { a: 1 }, yapilan: null, girdi: [1] }, null, 5] }).kayitlar;
  assert.deepEqual([k.baslik, k.tarih, k.saat, k.tutar, k.yapilan, k.girdi], ['7', '', '', '', {}, {}]);
  assert.equal(yedekTemizle({ kayitlar: [{ id: 'a', tur: 'constructor' }] }).kayitlar[0].baslik, '');
});
