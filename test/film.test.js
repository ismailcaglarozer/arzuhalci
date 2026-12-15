import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bolumIlerlet, bolumGeriAl, geriAlinabilir, yilOzeti, yillar, sezonYuzde } from '../js/film-kurallar.js';
import { afisSvg, baslikSatirlari, TURLER } from '../js/afis.js';

const dizi = { tur: 'dizi', ad: 'D', durum: 'izleyecegim', sezon: '', bolum: '', sezonBolum: 2, toplamSezon: 2 };

test('bölüm ilerletme: başlangıç, sezon geçişi, geri alma', () => {
  const a = bolumIlerlet(dizi, '2026-12-14');
  assert.deepEqual([a.sezon, a.bolum, a.durum], [1, 1, 'izliyorum']);
  const b = bolumIlerlet(a, '2026-12-15');
  const c = bolumIlerlet(b, '2026-12-15');
  assert.deepEqual([c.sezon, c.bolum, c.sezonBolum], [2, 1, '']); // yeni sezonun bölüm sayısı bilinmiyor
  assert.equal(c.izlenme.length, 3);
  const g = bolumGeriAl(c);
  assert.deepEqual([g.sezon, g.bolum, g.sezonBolum, g.izlenme.length], [1, 2, 2, 2]);
  assert.equal(bolumGeriAl(bolumGeriAl(g)).durum, 'izleyecegim');
});

test('son sezonun son bölümü diziyi bitirir, geri alınca bitiş silinir', () => {
  const son = bolumIlerlet({ ...dizi, durum: 'izliyorum', sezon: 2, bolum: 1 }, '2026-12-15');
  assert.deepEqual([son.durum, son.bitis], ['izledim', '2026-12-15']);
  const g = bolumGeriAl(son);
  assert.deepEqual([g.durum, g.bitis], ['izliyorum', '']);
});

test('sezon/bölüm elle değişince geri alma kapanır', () => {
  const a = bolumIlerlet(dizi, '2026-12-14');
  assert.equal(geriAlinabilir(a), true);
  assert.equal(geriAlinabilir({ ...a, bolum: '5' }), false);
  assert.equal(geriAlinabilir(dizi), false);
});

test('yıl özeti yalnız o yıl bitenleri ve o yıl işaretlenen bölümleri sayar', () => {
  const l = [
    { tur: 'film', durum: 'izledim', bitis: '2026-03-01', puan: '4', sure: '120' },
    { tur: 'film', durum: 'izledim', bitis: '2026-05-01', puan: '5', sure: '' },
    { tur: 'film', durum: 'izledim', bitis: '2025-12-31', puan: '1', sure: '90' },
    { tur: 'dizi', durum: 'izliyorum', bitis: '', izlenme: [{ tarih: '2025-12-31' }, { tarih: '2026-01-01' }] },
    { tur: 'film', durum: 'izledim', bitis: '' },
  ];
  const o = yilOzeti(l, 2026);
  assert.deepEqual([o.film, o.dizi, o.bolum, o.filmSaat, o.ortalama], [2, 0, 1, 2, 4.5]);
  assert.equal(o.biten[0].puan, '5');
  assert.deepEqual(yillar(l), ['2026', '2025']);
  assert.equal(yilOzeti([], 2026).ortalama, null);
});

test('sezon yüzdesi', () => {
  assert.equal(sezonYuzde({ bolum: 3, sezonBolum: 12 }), 25);
  assert.equal(sezonYuzde({ bolum: 3 }), null);
});

test('afiş: her türde geçerli, kaçışlı ve tekrarlanabilir', () => {
  for (const janr of Object.keys(TURLER)) {
    const f = { ad: 'Kurt & <b>Kuzu</b>', janr, renk: '#1f4e79', kisi: '"x"' };
    const s = afisSvg(f);
    assert.equal(s, afisSvg(f), janr);
    assert.doesNotMatch(s, /NaN|undefined|<b>/, janr);
  }
  assert.doesNotMatch(afisSvg({ ad: 'x', janr: 'constructor', renk: '"><script>' }), /script/);
});

test('afiş başlığı en fazla 4 satır ve alana sığar', () => {
  for (const ad of ['Z', 'Bir Zamanlar Anadolu’da', 'Afyonkarahisarlılaştıramadıklarımızdan', 'a '.repeat(80), 'Uzun bir film adı '.repeat(6)]) {
    const { boy, satirlar } = baslikSatirlari(ad);
    assert.ok(satirlar.length <= 4 && satirlar.every((s) => s.length * boy * 0.58 <= 180), ad);
  }
});
