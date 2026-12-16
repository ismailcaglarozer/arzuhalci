import test from 'node:test';
import assert from 'node:assert/strict';
import { duzenliOdemeler, odemeKaydi, aylikHarcama, butceDurumu } from '../js/turler-gunluk.js';
import { yaklasanlar } from '../js/turler.js';
import { yedekTemizle } from '../js/temizle.js';

const kira = { id: 'k', tur: 'kira', baslik: 'Ev', baslangic: '2025-08-31', sureYil: 1, kira: 15000 };
const fatura = { id: 'f', tur: 'fatura', baslik: 'Elektrik', tarih: '2026-01-31', tekrar: true, tutar: 500 };
const abone = { id: 'a', tur: 'abonelik', baslik: 'Spor', yenileme: '2026-11-30', periyotAy: 3, tutar: 900 };
const taksit = { id: 't', tur: 'taksit', baslik: 'Telefon', tarih: '2026-10-31', sayi: 3, tutar: 1000 };
const g = (l, ay) => duzenliOdemeler(l, ay).map((x) => [x.kayit.id, x.tarih, x.tutar]);

test('düzenli ödemeler: ay sonu Şubat’ta kaymaz, kira günü sözleşmeden gelir', () => {
  assert.deepEqual(g([kira, fatura], '2027-02'), [['k', '2027-02-28', 15000], ['f', '2027-02-28', 500]]);
  assert.deepEqual(g([kira, fatura], '2027-03'), [['k', '2027-03-31', 15000], ['f', '2027-03-31', 500]]);
  assert.deepEqual(g([kira], '2025-07'), []);
  assert.deepEqual(g([kira], '2025-08'), [['k', '2025-08-31', 15000]]);
});
test('abonelik aralığına uyar, taksit son taksitte durur, başlamadan görünmez', () => {
  assert.deepEqual(['2026-10', '2026-11', '2026-12', '2027-01', '2027-02'].map((ay) => g([abone], ay).length), [0, 1, 0, 0, 1]);
  assert.deepEqual(['2026-09', '2026-10', '2026-12', '2027-01'].map((ay) => g([taksit], ay).length), [0, 1, 1, 0]);
});
test('yinelenmeyen fatura yalnız kendi ayında; tutarsız fatura da listede', () => {
  const tek = { ...fatura, tekrar: false, tarih: '2026-12-20', tutar: '' };
  assert.deepEqual(g([tek], '2026-12'), [['f', '2026-12-20', 0]]);
  assert.deepEqual(g([tek], '2027-01'), []);
});
test('bozuk tarih listeyi kilitlemez', () => {
  assert.deepEqual(g([{ ...kira, baslangic: '' }, { ...abone, yenileme: undefined }, { ...taksit, tarih: 'x' }, fatura], '2026-12').map(([i]) => i), ['f']);
});
test('ödedim: gerçek harcama olur, o ayın satırı ödendi sayılır, öteki ay etkilenmez', () => {
  const [x] = duzenliOdemeler([fatura], '2026-12');
  const h = { ...odemeKaydi(x, 640, '2026-12-16'), id: 'h' };
  assert.equal(h.tur, 'harcama'); assert.equal(h.tarih, '2026-12-16'); assert.equal(h.kategori, 'Fatura');
  assert.equal(duzenliOdemeler([fatura, h], '2026-12')[0].odeme.id, 'h');
  assert.equal(duzenliOdemeler([fatura, h], '2027-01')[0].odeme, undefined);
  assert.equal(aylikHarcama([fatura, kira, h], '2026-12').toplam, 640);
});
test('geçmiş ay son ödeme gününe, erken ödenen ay bugüne yazılır', () => {
  const t = (ay) => odemeKaydi(duzenliOdemeler([fatura], ay)[0], 1, '2026-12-16').tarih;
  assert.equal(t('2026-10'), '2026-10-31'); assert.equal(t('2027-01'), '2026-12-16');
});
test('ödenen fatura ana ekrandan düşer, sıradaki gelir; ödenen tek fatura hiç görünmez', () => {
  const f = { ...fatura, tarih: '2026-12-20' }, od = (r) => ({ ...odemeKaydi(duzenliOdemeler([r], '2026-12')[0], 1, '2026-12-16'), id: 'h' });
  const [s] = yaklasanlar([f, od(f)], '2026-12-16');
  assert.equal(s.tarih, '2027-01-20'); assert.equal(s.kalan, 35);
  const tek = { ...f, tekrar: false };
  assert.equal(yaklasanlar([tek, od(tek)], '2026-12-16').length, 0);
  const son = { ...taksit, tarih: '2026-10-20' };
  assert.equal(yaklasanlar([son, od(son)], '2026-12-16').length, 0);
});
test('kiranın zam ve bildirim süreleri ödemeyle kaybolmaz', () => {
  const h = { ...odemeKaydi(duzenliOdemeler([kira], '2026-08')[0], 1, '2026-08-10'), id: 'h' };
  assert.equal(yaklasanlar([kira, h], '2026-08-10').length, yaklasanlar([kira], '2026-08-10').length);
});
test('abonelik ödense de “bu tarihten önce iptal et” uyarısı kalır', () => {
  const s = { ...abone, yenileme: '2026-12-31', periyotAy: 1 };
  const h = { ...odemeKaydi(duzenliOdemeler([s], '2026-12')[0], 900, '2026-12-16'), id: 'h' };
  assert.equal(yaklasanlar([s, h], '2026-12-16')[0].tarih, '2026-12-31');
});
test('günlük pay, ödenmemiş düzenli ödemeler düşülerek bulunur', () => {
  const o = { toplam: 1000, kategoriler: [] };
  assert.equal(butceDurumu(o, { tutar: 5000 }, 10, 3000).gunluk, 100);
  assert.equal(butceDurumu(o, { tutar: 5000 }, 10).gunluk, 400);
  assert.equal(butceDurumu(o, { tutar: 5000 }, 10, 4500).gunluk, null);
  assert.equal(butceDurumu(o, { tutar: 5000 }, 10, 4500).acik, 500);
});
test('yedekten gelen bozuk bağ metne çevrilir', () => {
  const [h] = yedekTemizle({ kayitlar: [{ id: 'h', tur: 'harcama', kaynak: {}, donem: 5 }] }).kayitlar;
  assert.equal(h.kaynak, ''); assert.equal(h.donem, '5');
});
