import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SABLONLAR, turIcinSablonlar } from '../js/sablonlar.js';

const B = '2026-12-14';
const KAYIT = {
  siparis: { tur: 'siparis', baslik: 'Kulaklık', satici: 'X Mağaza', teslim: '2026-12-08', tutar: 2499.9, internet: true },
  kira: { tur: 'kira', baslik: 'Kadıköy ev', baslangic: '2025-01-05', sureYil: '1', kira: 20000, depozito: 60000 },
  abonelik: { tur: 'abonelik', baslik: 'Spotify', yenileme: '2026-12-20', periyotAy: 1 },
  is: { tur: 'is', baslik: 'Y Ltd.', giris: '2024-02-01' },
  cikarildim: { tur: 'cikarildim', baslik: 'Y Ltd.', giris: '2024-02-01', teblig: '2026-12-01', cikis: '2026-12-10' },
  borc: { tur: 'borc', yon: 'verdim', baslik: 'Can', tutar: 5000, tarih: '2026-06-01' },
};

test('her şablon boş ek alanla da düzgün metin üretir', () => {
  for (const [ad, s] of Object.entries(SABLONLAR)) {
    for (const ek of [{}, { oran: 32.03, istenen: 30000, siparisNo: '123', cikis: '2026-12-01', donem: 'Kasım' }]) {
      const m = s.metin(KAYIT[s.tur], { adSoyad: 'Ayşe Y.', adres: 'İstanbul' }, ek, B);
      assert.ok(m.length > 100, ad);
      assert.doesNotMatch(m, /undefined|NaN|null|\[object/, `${ad}: ${m}`);
    }
  }
});

test('zam şablonu yasal tutarı hesaplar', () => {
  const m = SABLONLAR.zam.metin(KAYIT.kira, {}, { oran: 32.03, istenen: 30000 }, B);
  assert.match(m, /26\.406,00 TL/);
});

test('cayma şablonu yalnız internet alışverişinde önerilir', () => {
  assert.ok(turIcinSablonlar(KAYIT.siparis).some(([ad]) => ad === 'cayma'));
  assert.ok(!turIcinSablonlar({ ...KAYIT.siparis, internet: false }).some(([ad]) => ad === 'cayma'));
});
