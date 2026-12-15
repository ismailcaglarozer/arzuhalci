// Çalıştır: site klasöründe `node --test`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as k from '../js/kurallar.js';

test('gün ve ay ekleme, ay sonu taşması', () => {
  assert.equal(k.gunEkle('2026-12-25', 10), '2027-01-04');
  assert.equal(k.ayEkle('2026-01-31', 1), '2026-02-28');
  assert.equal(k.yilEkle('2024-02-29', 1), '2025-02-28');
});

test('tatile denk gelen son gün iş gününe kayar', () => {
  assert.equal(k.isGununeKaydir('2026-12-19'), '2026-12-21'); // cumartesi -> pazartesi
  assert.equal(k.isGununeKaydir('2026-10-29'), '2026-10-30'); // Cumhuriyet Bayramı
  assert.equal(k.isGununeKaydir('2026-12-16'), '2026-12-16'); // çarşamba
});

test('cayma ve garanti', () => {
  assert.equal(k.caymaSonGun('2026-12-01'), '2026-12-15');
  assert.equal(k.garantiBitis('2026-12-01'), '2028-12-01');
  assert.equal(k.hakemHeyetiMi(185999), true);
  assert.equal(k.hakemHeyetiMi(186000), false);
});

test('kira', () => {
  assert.deepEqual(k.kiraArtisi(15000, 34.88), { yeniKira: 20232, artis: 5232 });
  assert.equal(k.sonrakiKiraYili('2024-03-10', '2026-12-14'), '2027-03-10');
  assert.equal(k.kiraciBildirimSonGun('2027-03-10'), '2027-02-23');
  assert.equal(k.depozitoKontrol(50000, 15000).fazla, true);
  assert.equal(k.depozitoKontrol(45000, 15000).fazla, false);
});

test('kıdem tazminatı', () => {
  const az = k.kidemTazminati('2026-03-01', '2026-12-01', 40000);
  assert.equal(az.hakVar, false);
  const r = k.kidemTazminati('2023-12-01', '2026-12-01', 40000, 64948.77);
  assert.equal(r.brut, 120000);
  assert.equal(r.damga, 910.8);
  const tavan = k.kidemTazminati('2024-12-01', '2026-12-01', 100000, 64948.77);
  assert.equal(tavan.tavanUygulandi, true);
  assert.equal(tavan.brut, 129897.54);
});

test('ihbar süreleri', () => {
  assert.equal(k.ihbarSuresiHafta('2026-08-01', '2026-12-01'), 2);
  assert.equal(k.ihbarSuresiHafta('2026-01-01', '2026-12-01'), 4);
  assert.equal(k.ihbarSuresiHafta('2024-12-01', '2026-12-01'), 6);
  assert.equal(k.ihbarSuresiHafta('2020-12-01', '2026-12-01'), 8);
  assert.equal(k.ihbarSuresiHafta('2025-06-01', '2026-12-01'), 4); // tam 1,5 yıl
  assert.equal(k.ihbarSuresiHafta('2023-12-01', '2026-12-01'), 6); // tam 3 yıl
  assert.equal(k.ihbarTazminati('2020-12-01', '2026-12-01', 30000).brut, 56000);
});

test('yıllık izin', () => {
  assert.equal(k.yillikIzin('2026-03-01', '2000-01-01', '2026-12-14').gun, 0);
  assert.equal(k.yillikIzin('2023-01-01', '2000-01-01', '2026-12-14').gun, 14);
  assert.equal(k.yillikIzin('2021-01-01', '2000-01-01', '2026-12-14').gun, 14); // 5 yıl
  assert.equal(k.yillikIzin('2020-01-01', '2000-01-01', '2026-12-14').gun, 20); // 6 yıl
  assert.equal(k.yillikIzin('2010-01-01', '1980-01-01', '2026-12-14').gun, 26);
  assert.equal(k.yillikIzin('2024-01-01', '1970-01-01', '2026-12-14').gun, 20); // 50+ yaş
  assert.equal(k.yillikIzin('2024-01-01', '2008-06-01', '2026-12-14').gun, 20); // tam 18 yaş
  assert.equal(k.yillikIzin('2024-01-01', '2007-06-01', '2026-12-14').gun, 14); // 19 yaş
});

test('fazla mesai', () => {
  assert.deepEqual(k.fazlaMesai(100, 50, 4), { fazlaSaat: 20, ucret: 3000 });
  assert.equal(k.fazlaMesai(100, 40).fazlaSaat, 0);
});

test('idari ceza', () => {
  const r = k.idariCezaTarihleri('2026-12-01', 2000);
  assert.equal(r.indirimSonGun, '2027-01-01'); // 1 ay, tatile göre kaydırılmaz
  assert.equal(r.itirazSonGun, '2026-12-16');
  assert.equal(k.idariCezaTarihleri('2026-12-10', 100).indirimSonGun, '2027-01-10'); // pazar, kaydırılmaz
  assert.equal(r.indirimliTutar, 1500);
});

test('kıdem tavanı çıkış tarihine göre seçilir', async () => {
  const { kidemTavaniBul } = await import('../js/sabitler.js');
  assert.equal(kidemTavaniBul('2026-03-01').tutar, 64948.77);
  assert.equal(kidemTavaniBul('2026-12-14').tutar, 73729.87);
  assert.equal(kidemTavaniBul('2027-02-01').guncelDegil, true);
  assert.equal(k.kidemTazminati('2024-12-14', '2026-12-14', 100000).brut, 147459.74);
});
