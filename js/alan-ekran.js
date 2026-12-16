// Alan ekranları: Araçlar (bütün alanlar + arama), tek alan, Ekle, Kayıtlar, Harcamalar
import { ALANLAR, alanaGir, turunAlani } from './alanlar.js';
import { ARACLAR, sonAraclar } from './hesapla.js';
import { TURLER, kayitSureleri } from './turler.js';
import { aylikHarcama, butceDurumu, duzenliOdemeler, KATEGORILER, dersProgrami, haftaGunu, GUNLER } from './turler-gunluk.js';
import { kayitSatiri, hizliSatir, hizliKur, dersSatirlari, sureKarti, takvimDugmeleri } from './cuzdan.js';
import { odemeSatirlari, odemeleriKur } from './odeme.js';
import * as depo from './depo.js';
import { sade } from './yil.js';
import { ikon } from './ikonlar.js';
import { sutunlar, sayarakYaz } from './gorsel3d.js';
import { ayEkle, gunEkle, gunFarki, tatilMi } from './kurallar.js';
import { esc, bugun, tl, tarihYaz, sayiOku, bildir } from './ortak.js';

const tus = (a, alan) => `<a class="tus tus-${alan}" href="#/hesapla/${a}"><span class="tus-ikon">${ARACLAR[a].ikon}</span><strong>${ARACLAR[a].ad}</strong><span class="kucuk">${ARACLAR[a].ozet}</span></a>`;
const ekleDugme = (t) => `<a class="ekle-dugme" href="#/yeni/${t}">${TURLER[t].ikon}<span>${TURLER[t].ad}</span></a>`;
const karo = (yol, ik, ad, alt) => `<a class="kart kart-baglanti" href="${yol}"><div class="ikon-kutu">${ikon(ik)}</div><strong>${ad}</strong><div class="kucuk soluk">${alt}</div></a>`;
const araclari = (a) => [...new Set(ALANLAR[a].gruplar.flatMap(([, l]) => l))];
const gosterilir = (r) => TURLER[r.tur];
const yeniden = (a, b) => (b.olusturma || '').localeCompare(a.olusturma || '');
const alani = (r) => (r.tur === 'hesap' ? Object.keys(ALANLAR).find((a) => araclari(a).includes(r.arac)) : turunAlani(r.tur));

export function liste(el) {
  const sonlar = sonAraclar();
  el.innerHTML = `
    <h1>Araçlar</h1>
    <form role="search" class="arama-kutu"><label for="arac-ara" class="gizli-metin">Araç ara</label>
      <input type="search" id="arac-ara" placeholder="Ne lazım? Maaş, iade, net…" autocomplete="off">${ikon('ara')}</form>
    <div id="arac-sonuc" aria-live="polite"></div>
    <div id="alanlar">${sonlar.length ? `<div class="cipler son-araclar" aria-label="Son kullandıkların">${sonlar.map((a) => `<a class="cip" href="#/hesapla/${a}">${ARACLAR[a].ikon} ${ARACLAR[a].ad}</a>`).join('')}</div>` : ''}<div class="alan-izgara">${Object.entries(ALANLAR).map(([a, x]) => `<a class="alan-kart tus-${a}" href="#/alan/${a}"><span class="alan-ikon">${ikon(x.ikon)}</span><strong>${x.ad}</strong><span class="kucuk">${x.ozet}</span><span class="kucuk alan-sayi">${araclari(a).length} araç</span></a>`).join('')}</div></div>`;
  const g = el.querySelector('#arac-ara'), s = el.querySelector('#arac-sonuc'), hepsi = el.querySelector('#alanlar');
  el.querySelector('form').addEventListener('submit', (e) => e.preventDefault());
  g.addEventListener('input', () => {
    const k = sade(g.value).split(/\s+/).filter(Boolean);
    hepsi.hidden = k.length > 0;
    if (!k.length) { s.innerHTML = ''; return; }
    const uyar = (m) => k.every((x) => sade(m).includes(x));
    const arac = Object.entries(ARACLAR).filter(([a, t]) => uyar(`${t.ad} ${t.ozet} ${Object.entries(ALANLAR).filter(([x]) => araclari(x).includes(a)).map(([, x]) => x.ad).join(' ')}`));
    const tur = Object.entries(TURLER).filter(([, t]) => !t.gizli && uyar(t.ad));
    s.innerHTML = arac.length || tur.length
      ? `${arac.length ? `<div class="tuslar">${arac.map(([a]) => tus(a, Object.keys(ALANLAR).find((x) => araclari(x).includes(a)))).join('')}</div>` : ''}${tur.length ? `<div class="raf-etiket">Kaydet</div><div class="ekle-izgara">${tur.map(([t]) => ekleDugme(t)).join('')}</div>` : ''}`
      : '<p class="soluk">Bu adla araç yok. Başka bir kelime dene: “vize”, “kira”, “yakıt”.</p>';
  });
}

export function alan(el, a) {
  const x = Object.hasOwn(ALANLAR, a) && ALANLAR[a];
  if (!x) { location.hash = '#/hesapla'; return; }
  alanaGir(a);
  const kayitlar = depo.oku().kayitlar.filter((r) => gosterilir(r) && (r.tur === 'hesap' ? araclari(a).includes(r.arac) : x.turler.includes(r.tur))).sort(yeniden);
  el.innerHTML = `
    <a class="geri" href="#/hesapla">‹ Araçlar</a>
    <div class="alan-bas tus-${a}"><span class="alan-ikon">${ikon(x.ikon)}</span><div><h1>${x.ad}</h1><div class="kucuk">${x.ozet}</div></div></div>
    ${x.sayfalar ? `<div class="izgara alan-sayfalar">${x.sayfalar.map(([yol, ik, ad]) => `<a class="kart kart-baglanti" href="${yol}"><div class="ikon-kutu">${ikon(ik)}</div><strong>${ad}</strong></a>`).join('')}</div>` : ''}
    ${x.gruplar.length > 2 ? `<div class="cipler" role="group" aria-label="Alt başlıklar"><button type="button" class="cip" data-grup="" aria-pressed="true">Hepsi</button>${x.gruplar.map(([ad], i) => `<button type="button" class="cip" data-grup="${i}" aria-pressed="false">${ad}</button>`).join('')}</div>` : ''}
    ${x.gruplar.map(([ad, l], i) => `<section data-bolum-grup="${i}"><div class="raf-etiket">${ad}</div><div class="tuslar">${l.map((t) => tus(t, a)).join('')}</div></section>`).join('')}
    ${x.turler.length ? `<div class="bolum-baslik"><h2>Kaydet</h2></div><div class="ekle-izgara">${x.turler.map(ekleDugme).join('')}</div>` : ''}
    ${kayitlar.length ? `<div class="bolum-baslik"><h2>Buradaki kayıtların</h2><a class="kucuk soluk" href="#/kayitlar/${a}">${kayitlar.length}</a></div>${kayitlar.slice(0, 5).map(kayitSatiri).join('')}` : ''}`;
  el.querySelectorAll('[data-grup]').forEach((d) => d.addEventListener('click', () => {
    el.querySelectorAll('[data-grup]').forEach((y) => y.setAttribute('aria-pressed', y === d));
    el.querySelectorAll('[data-bolum-grup]').forEach((y) => { y.hidden = d.dataset.grup !== '' && y.dataset.bolumGrup !== d.dataset.grup; });
  }));
}

export function ekle(el) {
  const keyif = [['#/kitap-yeni', 'kitap', 'Kitap'], ['#/film-yeni', 'film', 'Dizi / film'], ['#/yazi-yeni', 'defter', 'Yazı, günlük']];
  const gorulen = new Set();
  el.innerHTML = `
    <h1>Ne kaydedelim?</h1>
    ${hizliSatir()}
    ${Object.entries(ALANLAR).map(([a, x]) => {
      const l = x.turler.filter((t) => !gorulen.has(t) && gorulen.add(t));
      const ic = a === 'keyif' ? keyif.map(([yol, ik, ad]) => `<a class="ekle-dugme" href="${yol}">${ikon(ik)}<span>${ad}</span></a>`).join('') : l.map(ekleDugme).join('');
      return ic && `<div class="raf-etiket">${x.ad}</div><div class="ekle-izgara">${ic}</div>`;
    }).join('')}
    <p class="kucuk soluk" style="margin-top:1.2rem">${ikon('kilit')} Yazdığın her şey yalnız bu telefonda durur.</p>`;
  hizliKur(el);
}

export function kayitlar(el, a) {
  const v = depo.oku(), hepsi = v.kayitlar.filter(gosterilir).sort(yeniden);
  const dolu = Object.keys(ALANLAR).filter((x) => hepsi.some((r) => alani(r) === x));
  const secili = dolu.includes(a) ? a : '';
  const l = secili ? hepsi.filter((r) => alani(r) === secili) : hepsi;
  const ay = aylikHarcama(v.kayitlar, bugun().slice(0, 7));
  el.innerHTML = `
    <h1>Kayıtlar</h1>
    <div class="izgara">
      ${karo('#/kitaplik', 'arsiv', 'Kitaplığım', `${v.kitaplar.length} kitap`)}
      ${karo('#/filmler', 'film', 'Dizi ve film', `${v.filmler.length} kayıt`)}
      ${karo('#/defter', 'defter', 'Defterim', `${v.yazilar.length} yazı`)}
      ${karo('#/harcamalar', 'hesap', 'Harcamalarım', `Bu ay ${tl(ay.toplam)}`)}
    </div>
    <a class="ekle-dugme" style="margin-top:.6rem" href="#/takvim">${ikon('bugun')}<span>Takvimim: bütün günlerin tek yerde</span></a>
    <div class="bolum-baslik"><h2>Her şey</h2><span class="kucuk soluk">${l.length}</span></div>
    ${dolu.length > 1 ? `<div class="cipler">${['', ...dolu].map((x) => `<a class="cip" href="#/kayitlar${x ? '/' + x : ''}" ${x === secili ? 'aria-current="true"' : ''}>${x ? ALANLAR[x].ad : 'Hepsi'}</a>`).join('')}</div>` : ''}
    ${l.map(kayitSatiri).join('') || '<p class="soluk">Henüz kayıt yok. Aldığın bir şeyi, biletini, sınavını ya da randevunu ekle.</p>'}
    <a class="dugme tam" href="#/yeni">＋ Yeni kayıt</a>`;
}

const ayAdi = (ay) => new Date(Number(ay.slice(0, 4)), Number(ay.slice(5)) - 1, 1).toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' });
const aySec = (yol, ay, ileri = true) => `<div class="satir ay-sec"><a class="dugme ikincil kucuk-dugme" href="${yol}/${ayEkle(ay + '-01', -1).slice(0, 7)}" aria-label="Önceki ay">‹</a><strong class="genis">${ayAdi(ay)}</strong>
  ${ileri ? `<a class="dugme ikincil kucuk-dugme" href="${yol}/${ayEkle(ay + '-01', 1).slice(0, 7)}" aria-label="Sonraki ay">›</a>` : '<span class="ay-bos"></span>'}</div>`;

// Bir ayın bütün günleri. Yinelenen kayıtlar (fatura, taksit, doğum günü) o ayın başından bakılarak bulunur.
export function ayinSureleri(kayitlar, ay, b) {
  const bas = ay + '-01';
  return kayitlar.filter(gosterilir).flatMap((r) => kayitSureleri(r, bas)).filter((s) => s.tarih.startsWith(ay))
    .map((s) => ({ ...s, kalan: gunFarki(b, s.tarih) })).sort((x, y) => x.tarih.localeCompare(y.tarih) || (x.saat || '').localeCompare(y.saat || ''));
}

export function program(el) {
  const p = dersProgrami(depo.oku().kayitlar), b = haftaGunu(bugun());
  el.innerHTML = `
    <a class="geri" href="#/alan/ogrenci">‹ Öğrenci</a>
    <h1>Ders programım</h1>
    ${p.some((l) => l.length) ? p.map((l, i) => (l.length ? `<div class="raf-etiket">${GUNLER[i]}${i === b ? ' · bugün' : ''}</div>${dersSatirlari(l)}` : '')).join('')
      : '<p class="soluk">Derslerini ekle: her gün hangi derse, hangi sınıfa gideceğin ana ekranda dursun, devamsızlığını sayalım.</p>'}
    <a class="dugme tam" href="#/yeni/ders">＋ Ders ekle</a>`;
}

export function takvim(el, secilen) {
  const b = bugun(), ay = secilen || b.slice(0, 7), bas = ay + '-01';
  const l = ayinSureleri(depo.oku().kayitlar, ay, b);
  const gunSayisi = gunFarki(bas, ayEkle(bas, 1)), kayma = (new Date(bas + 'T12:00').getDay() + 6) % 7;
  const haftaSonu = (t) => [0, 6].includes(new Date(t + 'T12:00').getDay());
  el.innerHTML = `
    <a class="geri" href="#/cuzdan">‹ Bugün</a>
    <h1>Takvimim</h1>
    ${aySec('#/takvim', ay)}
    <div class="kart ay-izgara">${['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'].map((g) => `<span class="ay-gunadi" aria-hidden="true">${g}</span>`).join('')}${'<span></span>'.repeat(kayma)}${Array.from({ length: gunSayisi }, (_, i) => {
      const t = gunEkle(bas, i), n = l.filter((s) => s.tarih === t).length;
      const sinif = `ay-gun ${t === b ? 'bugun' : ''} ${tatilMi(t) ? (haftaSonu(t) ? 'hafta-sonu' : 'tatil') : ''}`;
      return n ? `<button type="button" class="${sinif} dolu" data-gun="${t}" aria-label="${tarihYaz(t)}, ${n} kayıt">${i + 1}<i>${n > 1 ? n : ''}</i></button>` : `<span class="${sinif}">${i + 1}</span>`;
    }).join('')}</div>
    <div id="ay-liste">${l.map((s) => `<div data-gunu="${s.tarih}">${sureKarti(s)}</div>`).join('') || '<p class="soluk">Bu ay için kayıtlı gün yok.</p>'}</div>
    <a class="dugme tam" href="#/yeni">＋ Yeni kayıt</a>`;
  takvimDugmeleri(el);
  el.querySelectorAll('[data-gun]').forEach((d) => d.addEventListener('click', () => {
    const acik = d.getAttribute('aria-pressed') === 'true';
    el.querySelectorAll('[data-gun]').forEach((x) => x.setAttribute('aria-pressed', !acik && x === d));
    el.querySelectorAll('[data-gunu]').forEach((x) => { x.hidden = !acik && x.dataset.gunu !== d.dataset.gun; });
  }));
}

const BUTCE = 'butce', BUTCE_KATEGORI = [...KATEGORILER.slice(0, -1), 'Alışveriş', 'Diğer'];
const butceSatiri = (x) => `<div class="butce-satir ${x.kalan < 0 ? 'asildi' : x.yuzde >= 80 ? 'yaklasti' : ''}"><div class="satir"><strong class="genis">${esc(x.ad)}</strong><span class="kucuk">${tl(x.harcanan)} / ${tl(x.sinir)}</span></div>
  <div class="ilerleme" role="progressbar" aria-label="${esc(x.ad)} bütçesi" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, x.yuzde)}"><i style="width:${Math.min(100, x.yuzde)}%"></i></div>
  <div class="kucuk">${x.kalan < 0 ? `${tl(-x.kalan)} aştın` : `${tl(x.kalan)} kaldı`}</div></div>`;
const butceFormu = (b) => `<details class="kart" id="butce-kutu"><summary>${b ? 'Bütçeyi değiştir' : 'Aylık bütçe koy'}</summary>
  <form id="butce-form"><label>Bir ayda en çok (TL)<input name="tutar" inputmode="decimal" value="${esc(String(b?.tutar ?? '').replace('.', ','))}" placeholder="Örn. 20.000"></label>
    <p class="kucuk soluk">İstersen kategori sınırı da koy. Boş bıraktığın sayılmaz.</p>
    <div class="butce-izgara">${BUTCE_KATEGORI.map((k, i) => `<label>${k}<input name="k${i}" inputmode="decimal" value="${esc(String(b?.kategoriler?.[k] ?? '').replace('.', ','))}"></label>`).join('')}</div>
    <button class="dugme" type="submit">Kaydet</button></form></details>`;

export function harcamalar(el, secilen) {
  const buAy = bugun().slice(0, 7), ay = secilen || buAy;
  const { kayitlar } = depo.oku(), r = aylikHarcama(kayitlar, ay), once = ayEkle(ay + '-01', -1).slice(0, 7);
  const onceki = aylikHarcama(kayitlar, once).toplam;
  const butce = depo.bul('hedefler', BUTCE);
  const odemeler = duzenliOdemeler(kayitlar, ay), bekleyen = odemeler.filter((x) => !x.odeme).reduce((t, x) => t + x.tutar, 0);
  const d = butceDurumu(r, butce, ay === buAy ? gunFarki(bugun(), ayEkle(ay + '-01', 1)) : 0, ay === buAy ? bekleyen : 0);
  const pay = d.gunluk ? `Ay sonuna kadar günde ortalama ${tl(d.gunluk)} harcayabilirsin${bekleyen ? `. Ödenmemiş ${tl(bekleyen)} düzenli ödemen ayrıldı` : ''}.`
    : d.acik && ay === buAy ? `Ödenmemiş düzenli ödemelerin bütçeden kalanı ${tl(d.acik)} aşıyor.` : '';
  el.innerHTML = `
    <a class="geri" href="#/kayitlar">‹ Kayıtlar</a>
    <h1>Harcamalarım</h1>
    ${aySec('#/harcamalar', ay, ay < ayEkle(buAy + '-01', 12).slice(0, 7))}
    <div class="sonuc"><div class="kucuk">Toplam</div><div class="buyuk" data-say>${tl(r.toplam)}</div>${onceki ? `<div class="kucuk">Önceki ay ${tl(onceki)}</div>` : ''}</div>
    ${r.kategoriler.length > 1 ? sutunlar(r.kategoriler.slice(0, 5).map(([k, t]) => ({ ad: k, deger: t, yazi: Math.round(t).toLocaleString('tr-TR') + ' TL', ton: 'yesil' }))) : ''}
    ${d.toplam || d.kategoriler.length ? `<div class="kart" id="butce">${[d.toplam, ...d.kategoriler].filter(Boolean).map(butceSatiri).join('')}${pay ? `<p class="kucuk soluk" style="margin:.6rem 0 0">${pay}</p>` : ''}</div>` : ''}
    <div class="bolum-baslik"><h2>Düzenli ödemeler</h2>${bekleyen ? `<span class="kucuk soluk">Ödenecek ${tl(bekleyen)}</span>` : ''}</div>
    ${odemeler.length ? `<div class="kart" id="odemeler">${odemeSatirlari(odemeler)}</div><p class="kucuk soluk">“Ödedim” deyince harcamalarına eklenir. Demezsen toplama girmez.</p>`
      : '<p class="soluk">Kira, fatura, abonelik ya da taksit kaydedersen her ayın ödemesi burada çıkar.</p>'}
    <div class="dugmeler"><a class="dugme ikincil kucuk-dugme" href="#/yeni/fatura">＋ Fatura</a><a class="dugme ikincil kucuk-dugme" href="#/yeni/abonelik">＋ Abonelik</a><a class="dugme ikincil kucuk-dugme" href="#/yeni/taksit">＋ Taksit</a></div>
    <div class="bolum-baslik"><h2>Harcamalar</h2></div>
    <a class="dugme tam" href="#/yeni/harcama">＋ Harcama ekle</a>
    ${r.satirlar.length ? `<div class="kart dokum" style="margin-top:1rem">${r.satirlar.map((x) => `<a href="#/kayit/${x.kayit.id}"><span>${esc(x.kayit.baslik)}<small class="soluk">${tarihYaz(x.tarih)} · ${esc(x.kategori)}</small></span><strong>${tl(x.tutar)}</strong></a>`).join('')}</div>`
      : '<p class="soluk">Bu ay harcama yok. Alışveriş ve bilet kayıtlarının tutarı da buraya kendiliğinden gelir.</p>'}
    ${butceFormu(butce)}`;
  sayarakYaz(el);
  odemeleriKur(el, odemeler, () => harcamalar(el, secilen));
  el.querySelector('#butce-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = new FormData(e.target), oku = (ad) => (String(v.get(ad)).trim() ? sayiOku(String(v.get(ad))) : 0);
    const tutar = oku('tutar'), k = BUTCE_KATEGORI.map((ad, i) => [ad, oku('k' + i)]);
    if ([tutar, ...k.map(([, t]) => t)].some((t) => !(Number(t) >= 0) || t === '')) return bildir('Tutarı anlayamadım. Örnek: 20.000');
    const kategoriler = Object.fromEntries(k.filter(([, t]) => t > 0));
    if (tutar || Object.keys(kategoriler).length) depo.kaydet('hedefler', { id: BUTCE, tutar, kategoriler }); else depo.sil('hedefler', BUTCE);
    harcamalar(el, secilen);
    bildir('Bütçe kaydedildi.');
  });
}
