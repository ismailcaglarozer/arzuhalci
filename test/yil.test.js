import { test } from 'node:test';
import assert from 'node:assert/strict';
import { yilim, yillar, hedefDurumu, gununCumlesi, ara, sade } from '../js/yil.js';
import { sutunBoylari, araGunler, sayiParcala } from '../js/gorsel3d.js';

const K = [
  { id: 'a', baslik: 'Kürk Mantolu Madonna', yazar: 'Sabahattin Ali', durum: 'okudum', bitis: '2026-03-02', sayfa: '160', puan: '4', notlar: [{ metin: 'deneme alıntısı', alinti: true }] },
  { id: 'b', baslik: 'Huzur', yazar: 'Tanpınar', durum: 'okudum', bitis: '2026-11-30', sayfa: '400', puan: '5' },
  { id: 'c', baslik: 'Eski', durum: 'okudum', bitis: '2025-12-31', sayfa: '100' },
  { id: 'd', baslik: 'Yarım', durum: 'okuyorum', bitis: '2026-01-01', sayfa: '100' },
];
const F = [{ id: 'f', ad: 'Işık', tur: 'film', durum: 'izledim', bitis: '2026-03-10', puan: '3', notlar: [{ metin: 'uydurma replik', replik: true, soyleyen: 'Ali' }, { metin: 'sıradan not' }] }];

test('yıl özeti kitap ve filmi birleştirir', () => {
  const y = yilim(K, F, 2026);
  assert.equal(y.kitap.length, 2);
  assert.equal(y.sayfa, 560);
  assert.equal(y.toplam, 3);
  assert.deepEqual([y.aylar[2], y.aylar[10], y.aylar[0]], [2, 1, 0]);
  assert.equal(y.enIyiKitap.id, 'b');
  assert.equal(yilim([], [], 2026).enIyiKitap, null);
  assert.deepEqual(yillar(K, F), ['2026', '2025']);
});

test('hedef: yılın gününe göre önde mi geride mi', () => {
  assert.equal(hedefDurumu(3, 0, '2026-06-01'), null);
  const s = hedefDurumu(12, 12, '2026-12-31');
  assert.ok(s.tamam); assert.equal(s.kalanGun, 0); assert.equal(s.fark, 0);
  const o = hedefDurumu(8, 12, '2026-07-02'); // 183. gün: beklenen 6
  assert.deepEqual([o.yuzde, o.kalan, o.fark], [67, 4, 2]);
  assert.equal(hedefDurumu(20, 12, '2026-07-02').yuzde, 100);
});

test('günün cümlesi: yalnız alıntı ve replik, gün içinde sabit, ertesi gün değişir', () => {
  const a = gununCumlesi(K, F, '2026-12-15'), b = gununCumlesi(K, F, '2026-12-16');
  assert.deepEqual(a, gununCumlesi(K, F, '2026-12-15'));
  assert.notEqual(a.metin, b.metin);
  assert.equal(gununCumlesi([], [{ id: 'x', notlar: [{ metin: 'not' }] }], '2026-12-15'), null);
});

test('arama Türkçe harfleri ve büyük/küçük harfi ayırmaz', () => {
  assert.equal(sade('IŞIK İğne'), 'isik igne');
  const v = { kayitlar: [{ id: 'k1', tur: 'kira', baslik: 'Şişli daire', olusturma: 'x' }], kitaplar: K, filmler: F, yazilar: [{ id: 'y', baslik: '', metin: 'Deniz kıyısı' }] };
  assert.equal(ara(v, 'sisli')[0].yol, '#/kayit/k1');
  assert.equal(ara(v, 'madonna ali')[0].yol, '#/kitap/a');
  assert.equal(ara(v, 'isik')[0].yol, '#/film/f');
  assert.equal(ara(v, 'kiyisi')[0].ad, 'Adsız');
  assert.deepEqual(ara(v, '  '), []);
  assert.deepEqual(ara(v, 'kira'), []); // iç alan adları aranmaz
});

test('görsel yardımcıları: orantı, ara günler, sayı biçimi', () => {
  assert.deepEqual(sutunBoylari([50, 100, 0], 100), [50, 100, 0]);
  assert.deepEqual(sutunBoylari([50], 100, 200), [25]);
  assert.equal(sutunBoylari([0.001, 100], 100)[0], 4);
  assert.deepEqual(araGunler('2026-12-15', '2026-12-15', 4), []);
  assert.deepEqual(araGunler('2026-12-15', '2026-12-17', 4), ['2026-12-15', '2026-12-16']);
  assert.equal(araGunler('2026-12-01', '2026-12-30', 4).length, 4);
  assert.deepEqual(sayiParcala('1.234,56 TL'), { on: '', deger: 1234.56, basamak: 2, son: ' TL' });
  assert.deepEqual(sayiParcala('14 gün'), { on: '', deger: 14, basamak: 0, son: ' gün' });
  assert.equal(sayiParcala('yok'), null);
});
