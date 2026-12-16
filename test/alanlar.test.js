import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ALANLAR } from '../js/alanlar.js';
import { ARACLAR, eskiUyari } from '../js/hesapla.js';
import { BORDRO, eskiRakamYili } from '../js/sabitler.js';
import { TURLER, kayitSureleri } from '../js/turler.js';
import { ayinSureleri } from '../js/alan-ekran.js';
import { yedekDurumu } from '../js/depo.js';
import { ara } from '../js/yil.js';
import { icsMetni } from '../js/takvim.js';
import { rutinDokun, rutinSerisi, rutinYapilan, butceDurumu, dersProgrami, dersDevami, haftaGunu, aylikHarcama, maddeleri, taksitDurumu } from '../js/turler-gunluk.js';

const araclar = Object.values(ALANLAR).flatMap((a) => a.gruplar.flatMap(([, l]) => l));
const turler = Object.values(ALANLAR).flatMap((a) => a.turler);

test('her araç ve tür bir alanda, her anahtar gerçek', () => {
  assert.deepEqual(araclar.filter((a) => !ARACLAR[a]), []);
  assert.deepEqual(Object.keys(ARACLAR).filter((a) => !araclar.includes(a)), []);
  assert.deepEqual(turler.filter((t) => !TURLER[t]), []);
  assert.deepEqual(Object.keys(TURLER).filter((t) => !TURLER[t].gizli && !turler.includes(t)), []);
  assert.ok(Object.keys(ARACLAR).every((a) => /^\w+$/.test(a)));
});
test('kayıttan araca giden alanlar araçta var', () => {
  for (const [ad, t] of Object.entries(TURLER)) {
    for (const ek of [{}, { arac: 'ucak' }, { arac: 'araba' }, { karar: 'kyok' }, { cesit: 'Vize' }]) {
      for (const [a, v] of t.hesaplar?.({ ...ek }, '2026-12-15') || []) {
        assert.ok(ARACLAR[a], `${ad} → ${a}`);
        for (const k of Object.keys(v)) assert.ok(ARACLAR[a].alanlar.some((x) => x.ad === k), `${ad} → ${a}.${k}`);
      }
    }
  }
});
test('bütün modüller çevrimdışı listede', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.deepEqual(readdirSync(new URL('../js/', import.meta.url)).filter((x) => x.endsWith('.js') && !sw.includes(`'js/${x}'`)), []);
});
test('taksit, yıllık gün ve aylık fatura ileriye bakar', () => {
  const b = '2026-12-15';
  assert.deepEqual(taksitDurumu({ tarih: '2026-10-31', sayi: 4 }, b), { gecen: 2, kalan: 2, sonraki: '2026-12-31' });
  assert.equal(taksitDurumu({ tarih: '2025-01-01', sayi: 3 }, b).sonraki, null);
  assert.equal(kayitSureleri({ tur: 'gun', baslik: 'x', tarih: '1990-02-10' }, b)[0].tarih, '2027-02-10');
  assert.equal(kayitSureleri({ tur: 'fatura', tarih: '2026-01-31', tekrar: true }, b)[0].tarih, '2026-12-31');
  assert.equal(kayitSureleri({ tur: 'dava', karar: 'icra-itiraz', teblig: '2026-12-14' }, b)[0].tarih, '2026-12-21');
  assert.equal(kayitSureleri({ tur: 'ozel', baslik: 'x' }, b).length, 0);
});
test('aylık harcama üç kaynaktan toplanır', () => {
  const r = aylikHarcama([{ tur: 'harcama', tarih: '2026-12-01', tutar: 100, kategori: 'Market' }, { tur: 'siparis', teslim: '2026-12-05', tutar: 250 }, { tur: 'yolculuk', tarih: '2026-11-30', tutar: 999 }, { tur: 'borc', tarih: '2026-12-01', tutar: 5 }], '2026-12');
  assert.equal(r.toplam, 350); assert.deepEqual(r.kategoriler[0], ['Alışveriş', 250]); assert.equal(r.satirlar[0].tarih, '2026-12-05');
});
test('liste maddeleri', () => {
  assert.deepEqual(maddeleri({ maddeler: 'Süt\r\n\nEkmek\nSüt', isaretli: ['Ekmek'] }), [{ ad: 'Süt', tamam: false }, { ad: 'Ekmek', tamam: true }]);
});
test('takvim dosyasında gerçek saat', () => {
  const t = icsMetni({ baslik: 'Kalkış', tarih: '2026-12-20', saat: '07:05' });
  assert.match(t, /DTSTART:20261220T070500/); assert.match(t, /TRIGGER:-PT2H/);
  assert.match(icsMetni({ baslik: 'x', tarih: '2026-12-20', saat: '' }), /DTSTART:20261220T090000/);
  assert.equal(kayitSureleri({ tur: 'yolculuk', tarih: '2026-12-20', saat: '07:05' }, '2026-12-15')[0].saat, '07:05');
});
test('ay takvimi yinelenen kayıtları ileri aylarda da bulur', () => {
  const k = [{ tur: 'fatura', baslik: 'Elektrik', tarih: '2026-01-10', tekrar: true }, { tur: 'gun', baslik: 'Doğum günü', tarih: '2000-03-05' }, { tur: 'taksit', baslik: 'T', tarih: '2026-12-01', sayi: 3, tutar: 1 }];
  const g = (ay) => ayinSureleri(k, ay, '2026-12-15').map((s) => s.tarih);
  assert.deepEqual(g('2027-03'), ['2027-03-05', '2027-03-10']); assert.deepEqual(g('2027-02'), ['2027-02-01', '2027-02-10']); assert.deepEqual(g('2026-12'), ['2026-12-01', '2026-12-10']);
});
test('yedek uyarısı: 5 yeni kayıt ve 14 gün', () => {
  const v = (n) => ({ kayitlar: Array.from({ length: n }, () => ({ olusturma: '2026-12-10T00:00:00Z' })), kitaplar: [], filmler: [], yazilar: [] }), b = '2026-12-15T00:00:00Z';
  assert.equal(yedekDurumu(v(4), null, null, b).uyar, false); assert.equal(yedekDurumu(v(5), null, null, b).uyar, true);
  assert.equal(yedekDurumu(v(5), null, '2026-12-14T00:00:00Z', b).uyar, false);
  assert.equal(yedekDurumu(v(9), '2026-12-11T00:00:00Z', null, b).yeni, 0); assert.equal(yedekDurumu(v(9), '2026-11-01T00:00:00Z', null, b).uyar, true);
});
test('arama PNR, dosya no ve liste maddesini bulur', () => {
  const veri = { kayitlar: [{ id: 'a', tur: 'yolculuk', baslik: 'Ankara – İzmir', pnr: 'ABC123' }, { id: 'b', tur: 'dava', baslik: 'Alacak', dosya: '2026/45 E.' }, { id: 'c', tur: 'liste', baslik: 'Pazar', maddeler: 'Süt\nPeynir' }, { id: 'd', tur: 'hesap', arac: 'kira', baslik: 'Ev', girdi: { kira: 5 } }], kitaplar: [], filmler: [], yazilar: [] };
  const b = (q) => ara(veri, q).map((x) => x.yol);
  assert.deepEqual([b('abc123'), b('2026/45'), b('peynir')], [['#/kayit/a'], ['#/kayit/b'], ['#/kayit/c']]);
  assert.equal(ara(veri, 'abc123')[0].alt, 'ABC123'); assert.equal(ara(veri, 'izmir')[0].alt, '');
});
test('ders programı: iki günlük ders, saat sırası, devamsızlık', () => {
  const r = { tur: 'ders', baslik: 'Ceza', gun: '1', saat: '13:00', gun2: '3', saat2: '09:00', haftalik: 4, hafta: 14, zorunlu: 70, kacan: 15 };
  const p = dersProgrami([r, { tur: 'ders', baslik: 'Borçlar', gun: '1', saat: '09:00', gun2: '' }]);
  assert.deepEqual(p.map((l) => l.map((x) => x.ders.baslik)), [[], ['Borçlar', 'Ceza'], [], ['Ceza'], [], [], []]);
  assert.equal(haftaGunu('2026-12-15'), 1); assert.equal(haftaGunu('2026-12-20'), 6);
  assert.equal(dersDevami(r).kalan, dersDevami({ ...r, kacan: 0 }).hak - 15); assert.equal(dersDevami({ baslik: 'x' }), null);
});
test('bütçe: kalan, aşım, günlük pay', () => {
  const o = { toplam: 1500, kategoriler: [['Market', 1200], ['Yemek', 300]] };
  const d = butceDurumu(o, { tutar: 3000, kategoriler: { Market: 1000, Giyim: 500 } }, 10);
  assert.equal(d.toplam.kalan, 1500); assert.equal(d.gunluk, 150);
  assert.deepEqual(d.kategoriler.map((x) => [x.ad, x.kalan, x.yuzde]), [['Market', -200, 120], ['Giyim', 500, 0]]);
  assert.equal(butceDurumu(o, { tutar: 1000 }, 10).gunluk, null); assert.deepEqual(butceDurumu(o, null), { toplam: null, gunluk: null, acik: 0, kategoriler: [] });
});
test('rutin: dokunma, seri, hafta içi', () => {
  let r = { tur: 'rutin', baslik: 'İlaç', siklik: 'her', kez: 2, bas: '2026-12-01' };
  r = rutinDokun(r, '2026-12-15'); assert.equal(rutinYapilan(r, '2026-12-15'), 1);
  r = rutinDokun(r, '2026-12-15'); assert.equal(rutinSerisi(r, '2026-12-15'), 1);
  assert.equal(rutinYapilan(rutinDokun(r, '2026-12-15'), '2026-12-15'), 0);
  // Cuma ve Pazartesi tamam, bugün (Salı) henüz değil: hafta sonu seriyi bozmaz
  const i = { tur: 'rutin', siklik: 'ici', kez: 1, bas: '2026-12-01', yapilan: { '2026-12-11': 1, '2026-12-14': 1 } };
  assert.equal(rutinSerisi(i, '2026-12-15'), 2); assert.equal(rutinSerisi({ ...i, yapilan: {} }, '2026-12-15'), 0);
  assert.match(icsMetni({ baslik: 'İlaç', tarih: '2026-12-15', saat: '08:00', kural: 'FREQ=DAILY' }), /RRULE:FREQ=DAILY[\s\S]*TRIGGER:PT0M/);
});
test('yeni yılda eskiyen rakam uyarı verir', () => {
  const yeni = `${BORDRO.yil + 1}-01-01`;
  assert.equal(eskiRakamYili('netmaas', `${BORDRO.yil}-12-31`), 0); assert.equal(eskiRakamYili('netmaas', yeni), BORDRO.yil); assert.equal(eskiRakamYili('yuzde', yeni), 0);
  assert.match(eskiUyari(BORDRO.yil, yeni), /henüz eklenmedi/); assert.equal(eskiUyari(0, yeni), '');
  for (const a of ['netmaas', 'issizlik', 'rapor', 'yasalfaiz', 'iade']) assert.ok(ARACLAR[a] && eskiRakamYili(a, '2099-01-01'), a);
});
