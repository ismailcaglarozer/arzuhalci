import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as k from '../js/kurallar.js';
import { TURLER } from '../js/turler.js';
import { finalNotu, devamsizlik, hesabiBol } from '../js/gundelik.js';
import { ucusMetni } from '../js/hazir-metin.js';

const u = (x) => k.ucusHakki({ kapsam: 'kalkis', mesafe: 'ic', sebep: 'bilmiyorum', ...x });

test('uçuş iptali: haber verme sınırları (m.6/2)', () => {
  assert.equal(u({ olay: 'iptal', gunOnce: 14 }).neden, 'erken-haber'); // "en az iki hafta öncesinde"
  assert.equal(u({ olay: 'iptal', gunOnce: 13 }).durum, 'var');
  assert.equal(u({ olay: 'iptal', gunOnce: '' }).durum, 'var');
  // 7–14 gün: en fazla 2 saat erken, en fazla 4 saat geç
  assert.equal(u({ olay: 'iptal', gunOnce: 7, alternatif: true, erken: 2, gec: 4 }).neden, 'uygun-alternatif');
  assert.equal(u({ olay: 'iptal', gunOnce: 7, alternatif: true, erken: 2, gec: 4.5 }).durum, 'var');
  // 7 günden kısa: en fazla 1 saat erken, en fazla 2 saat geç
  assert.equal(u({ olay: 'iptal', gunOnce: 6, alternatif: true, erken: 2, gec: 1 }).durum, 'var');
  assert.equal(u({ olay: 'iptal', gunOnce: 6, alternatif: true, erken: '', gec: 2 }).neden, 'uygun-alternatif');
  assert.equal(u({ olay: 'iptal', gunOnce: 1, sebep: 'olaganustu' }).durum, 'yok');
});

test('uçuş tutarları ve yarıya indirme (m.8)', () => {
  assert.deepEqual(['ic', 'd1', 'd2', 'd3'].map((mesafe) => u({ olay: 'alinmadi', mesafe }).tutar), [100, 250, 400, 600]);
  assert.equal(u({ olay: 'alinmadi', mesafe: 'd2', alternatif: true, gec: 3 }).enAz, 200);
  assert.equal(u({ olay: 'alinmadi', mesafe: 'd2', alternatif: true, gec: 3.5 }).yarim, false);
  assert.equal(u({ olay: 'alinmadi', mesafe: 'd3', alternatif: true, gec: 4 }).yarim, true);
});

test('uçuş gecikmesi: 3 saat ve sebep (m.7/3), ikram ve iade eşikleri (m.7/1)', () => {
  assert.equal(u({ olay: 'gecikme', varis: 2.9, sebep: 'havayolu' }).neden, 'kisa-gecikme');
  assert.equal(u({ olay: 'gecikme', varis: 3, sebep: 'havayolu' }).durum, 'var');
  assert.equal(u({ olay: 'gecikme', varis: 3 }).durum, 'sebebe-bagli');
  assert.equal(u({ olay: 'gecikme', varis: 8, sebep: 'olaganustu' }).durum, 'yok');
  assert.equal(u({ olay: 'gecikme', varis: 1, kalkis: 2 }).ikram, true);
  assert.equal(u({ olay: 'gecikme', varis: 1, kalkis: 2, mesafe: 'd2' }).ikram, false);
  assert.equal(u({ olay: 'gecikme', varis: 1, kalkis: 5 }).iade, true);
  assert.equal(u({ olay: 'gecikme', varis: 1, kalkis: 4.9 }).iade, false);
});

test('uçuş kapsamı (m.2)', () => {
  assert.equal(u({ olay: 'iptal', kapsam: 'yabanci-gelis' }).kapsamda, false);
  assert.equal(u({ olay: 'iptal', kapsam: 'turk-gelis' }).kapsamda, true);
});

test('uçuş talep metni boş alanla da düzgün', () => {
  for (const v of [{ olay: 'iptal', gunOnce: '' }, { olay: 'iptal', gunOnce: 3, sebep: 'havayolu' }, { olay: 'gecikme', varis: 3.5 }, { olay: 'alinmadi' }]) {
    const m = ucusMetni(v, u(v));
    assert.doesNotMatch(m, /undefined|NaN|null/, m);
    assert.match(m, /100 Avro/);
  }
});

test('işten çıkarıldım: süreler tatile göre kaydırılmaz, koşullar sınırda doğru', () => {
  const r = { baslik: 'X', teblig: '2026-12-10', cikis: '2026-12-17', giris: '2026-06-17', isci30: 'bilmiyorum', brut: '', primGun: 600 };
  const [iade, issizlik] = TURLER.cikarildim.sureler(r);
  assert.equal(iade.tarih, '2027-01-10'); // pazar
  assert.equal(issizlik.tarih, '2027-01-16');
  assert.equal(TURLER.cikarildim.sureler({ ...r, giris: '2026-06-18' }).length, 1); // 6 aydan 1 gün eksik
  assert.equal(TURLER.cikarildim.sureler({ ...r, isci30: 'hayir' }).length, 1);
  assert.deepEqual([599, 600, 899, 900, 1079, 1080].map(k.issizlikSuresi), [0, 180, 180, 240, 240, 300]);
});

test('borç: vade yoksa ilk istemden altı hafta', () => {
  const r = { yon: 'verdim', baslik: 'Can', tutar: 100, tarih: '2026-06-01' };
  assert.equal(TURLER.borc.sureler({ ...r, istem: '2026-12-01' })[0].tarih, '2027-01-12');
  assert.equal(TURLER.borc.sureler({ ...r, istem: '2026-12-01', vade: '2026-12-20' })[0].tarih, '2026-12-20');
  assert.equal(TURLER.borc.sureler(r).length, 0);
});

test('araç: MTV taksiti sıradaki aya gider', () => {
  const t = (b) => TURLER.arac.sureler({ mtv: true }, b)[0].tarih;
  assert.equal(t('2026-01-31'), '2026-01-31');
  assert.equal(t('2026-02-01'), '2026-07-31');
  assert.equal(t('2026-12-15'), '2027-01-31');
});

test('deneme süresi en çok iki ay, geçince görünmez', () => {
  const bul = (giris) => TURLER.is.sureler({ giris }, '2026-12-15').find((x) => x.etiket.startsWith('Deneme'));
  assert.equal(bul('2026-12-01').tarih, '2027-02-01');
  assert.equal(bul('2026-10-15'), undefined);
});

test('final notu', () => {
  assert.equal(finalNotu({ vize: 45, vizeOran: 40, gecme: 60 }).gerekli, 70);
  assert.equal(finalNotu({ vize: 90, vizeOran: 40, gecme: 60, baraj: 50 }).gerekli, 50);
  assert.equal(finalNotu({ vize: 90, vizeOran: 40, gecme: 60, baraj: 50 }).barajBelirledi, true);
  assert.equal(finalNotu({ vize: 0, vizeOran: 50, gecme: 60 }).imkansiz, true);
  assert.equal(finalNotu({ vize: 50, vizeOran: 30, ek: 80, ekOran: 20, gecme: 60 }).gerekli, 58);
  assert.ok(finalNotu({ vize: 50, vizeOran: 60, ekOran: 40, ek: 1, gecme: 60 }).hata);
});

test('devamsızlık', () => {
  assert.deepEqual(devamsizlik({ haftalik: 3, hafta: 14, zorunlu: 70, kacan: 6 }), { toplam: 42, hak: 12, kalan: 6 });
  assert.equal(devamsizlik({ haftalik: 5, hafta: 14, zorunlu: 70 }).hak, 21); // kayan nokta 20'ye düşürmemeli
});

test('ortak hesap: ödemeler dengeler, kuruş kaybolmaz', () => {
  const r = hesabiBol('Ayşe 1.000\ncan 100\nDeniz\nCan 50');
  assert.equal(r.kisi, 3);
  assert.equal(r.toplam, 1150);
  assert.equal(Math.round(r.odemeler.reduce((t, o) => t + o.tutar, 0) * 100), 61666); // artan 1 kuruş ilk kişinin payına yazılır
  assert.equal(hesabiBol('A 100\nB 100').odemeler.length, 0);
  assert.ok(hesabiBol('A 100').hata);
  assert.ok(hesabiBol('A 100\n300 B').hata);
});
