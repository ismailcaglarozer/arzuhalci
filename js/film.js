// Dizi ve film portfolyosu: afiş duvarı, bölüm takibi, replikler, yıl özeti
import * as depo from './depo.js';
import { esc, bugun, formVerisi, bildir, tarihYaz } from './ortak.js';
import { paylas } from './paylas.js';
import { kartPaylas, ozetPaylas } from './kart.js';
import { ikon } from './ikonlar.js';
import { afisSvg, TURLER, RENKLER } from './afis.js';
import { bolumIlerlet, bolumGeriAl, geriAlinabilir, sezonYuzde, yilOzeti, yillar } from './film-kurallar.js';

const DURUMLAR = { izliyorum: 'İzliyorum', izledim: 'İzledim', izleyecegim: 'İzleyeceğim' };
const yildiz = (p) => '★'.repeat(Math.min(5, Math.max(0, Math.round(Number(p)) || 0)));
const konum = (f) => (f.tur === 'dizi' && Number(f.bolum) ? `S${Number(f.sezon) || 1} B${Number(f.bolum)}` : '');

// Arşiv sekmesinin üst geçişi (kitaplık ekranı da kullanır)
export function arsivSekmeleri(secili) {
  return `<nav class="sekmeler ikili" aria-label="Arşiv bölümleri">
    <a href="#/kitaplik" class="${secili === 'kitap' ? 'aktif' : ''}" ${secili === 'kitap' ? 'aria-current="page"' : ''}>${ikon('kitap')} Kitaplar</a>
    <a href="#/filmler" class="${secili === 'film' ? 'aktif' : ''}" ${secili === 'film' ? 'aria-current="page"' : ''}>${ikon('film')} Dizi ve film</a></nav>`;
}

function afisHtml(f) {
  const yuzde = f.durum === 'izliyorum' ? sezonYuzde(f) : null;
  const alt = f.durum === 'izledim' ? `<span class="yildiz" aria-label="${Number(f.puan) || 0} yıldız">${yildiz(f.puan)}</span>` : esc(konum(f));
  return `<a class="afis" href="#/film/${f.id}" aria-label="${esc(f.ad)}${f.tur === 'dizi' ? ', dizi' : ', film'}">
    <span class="afis-resim">${afisSvg(f)}${yuzde !== null ? `<span class="afis-cubuk"><i style="width:${yuzde}%"></i></span>` : ''}</span>
    <span class="afis-alt">${alt}</span></a>`;
}

function duvar(baslik, liste) {
  return liste.length ? `<div class="raf-etiket">${baslik} · ${liste.length}</div><div class="afis-duvar">${liste.map(afisHtml).join('')}</div>` : '';
}

export function ana(el, suzgec) {
  const { filmler } = depo.oku();
  const yil = bugun().slice(0, 4);
  const o = yilOzeti(filmler, yil);
  const liste = filmler.filter((f) => !suzgec || f.tur === suzgec);
  const grup = (d) => liste.filter((f) => f.durum === d);
  const bitenler = grup('izledim').sort((a, b) => (b.bitis || '').localeCompare(a.bitis || ''));
  const ozetYili = yillar(filmler)[0];
  el.innerHTML = `
    ${arsivSekmeleri('film')}
    <a class="geri" href="#/kayitlar">‹ Kayıtlar</a>
    <h1>Dizi ve filmlerim</h1>
    ${filmler.length ? `
      <div class="kart istatistik">
        <div><b>${o.film}</b><span class="kucuk soluk">${yil} filmi</span></div>
        <div><b>${o.dizi}</b><span class="kucuk soluk">biten dizi</span></div>
        <div><b>${o.bolum}</b><span class="kucuk soluk">bölüm</span></div>
      </div>
      <nav class="sekmeler" aria-label="Süzgeç">
        ${[['', 'Hepsi', ''], ['film', 'Film', '/film'], ['dizi', 'Dizi', '/dizi']].map(([d, ad, yol]) =>
          `<a href="#/filmler${yol}" class="${(suzgec || '') === d ? 'aktif' : ''}">${ad}</a>`).join('')}
        ${ozetYili ? `<a href="#/film-ozet/${ozetYili}">${ikon('yildiz')} ${ozetYili} özetim</a>` : ''}
      </nav>
      ${duvar('İzliyorum', grup('izliyorum'))}
      ${duvar('İzledim', bitenler)}
      ${duvar('İzleyeceğim', grup('izleyecegim'))}
      ${liste.length ? '' : '<div class="kart bos-durum"><p>Bu türde kayıt yok.</p></div>'}` : `
      <div class="kart bos-durum"><div class="buyuk-ikon">${ikon('film')}</div>
        <p>Duvarın boş. İzlediğin, izlemekte olduğun ya da izleyeceğin bir yapımı ekle; ona özel bir afiş çizelim.</p></div>`}
    <div style="margin-top:1.2rem"><a class="dugme tam" href="#/film-yeni">＋ Dizi ya da film ekle</a></div>`;
}

const secenekler = (nesne, secili) => Object.entries(nesne).map(([d, ad]) =>
  `<option value="${d}" ${secili === d ? 'selected' : ''}>${ad}</option>`).join('');
const sayiAlani = (ad, etiket, deger, azami) =>
  `<label>${etiket}<input name="${ad}" type="number" inputmode="numeric" min="0" max="${azami}" step="1" value="${esc(deger)}"></label>`;

export function form(el, id) {
  const f = id ? depo.bul('filmler', id) : null;
  if (id && !f) { location.hash = '#/filmler'; return; }
  const renk = f?.renk || RENKLER[Math.floor(Math.random() * RENKLER.length)];
  const tur = f?.tur || 'film';
  el.innerHTML = `
    <a class="geri" href="${f ? '#/film/' + f.id : '#/filmler'}">‹ Geri</a>
    <h1>${f ? 'Düzenle' : 'Dizi ya da film ekle'}</h1>
    <div class="afis-onizleme" id="onizleme"></div>
    <form class="kart" id="film-form">
      <div class="ikili-secim" role="radiogroup" aria-label="Dizi mi film mi?">
        ${[['film', ikon('film') + ' Film'], ['dizi', ikon('ekran') + ' Dizi']].map(([d, ad]) =>
          `<label><input type="radio" name="tur" value="${d}" ${tur === d ? 'checked' : ''}><span>${ad}</span></label>`).join('')}
      </div>
      <label>Adı<input name="ad" required maxlength="90" value="${esc(f?.ad)}"></label>
      <label>Durum<select name="durum">${secenekler(DURUMLAR, f?.durum || 'izledim')}</select></label>
      <label>Türü<select name="janr">${secenekler(TURLER, f?.janr || 'dram')}</select></label>
      <div data-yalniz="dizi">
        <p class="kucuk soluk" style="margin:0 0 .5rem">Son izlediğin bölüm. Başlamadıysan boş bırak.</p>
        <div class="yan-yana">
          ${sayiAlani('sezon', 'Sezon', f?.sezon, 99)}
          ${sayiAlani('bolum', 'Bölüm', f?.bolum, 9999)}
        </div>
        <div class="yan-yana">
          ${sayiAlani('sezonBolum', 'Bu sezon kaç bölüm?', f?.sezonBolum, 9999)}
          ${sayiAlani('toplamSezon', 'Toplam sezon', f?.toplamSezon, 99)}
        </div>
      </div>
      <label data-durum="izledim">Bitirdiğin tarih<input type="date" name="bitis" value="${esc(f ? f.bitis : bugun())}"></label>
      <label data-durum="izledim">Puanın<select name="puan"><option value="">—</option>${[5, 4, 3, 2, 1].map((p) =>
        `<option value="${p}" ${String(f?.puan) === String(p) ? 'selected' : ''}>${yildiz(p)}</option>`).join('')}</select></label>
      <details ${f && (f.kisi || f.yapimYili || f.sure || f.nerede) ? 'open' : ''}><summary>Ayrıntılar (isteğe bağlı)</summary>
        <label>Yönetmen ya da yaratıcı<input name="kisi" maxlength="60" value="${esc(f?.kisi)}"></label>
        <div class="yan-yana">
          ${sayiAlani('yapimYili', 'Yapım yılı', f?.yapimYili, 2100)}
          <div data-yalniz="film">${sayiAlani('sure', 'Süre (dk)', f?.sure, 2000)}</div>
        </div>
        <label>Nerede izledin?<input name="nerede" maxlength="40" value="${esc(f?.nerede)}" placeholder="Sinema, ev, platform adı…"></label>
      </details>
      <fieldset style="border:0;padding:0;margin:.9rem 0"><legend class="kucuk" style="font-weight:600">Afiş rengi</legend>
        <div class="renk-secici">${RENKLER.map((r, i) =>
          `<label style="margin:0"><input type="radio" name="renk" value="${r}" aria-label="Renk ${i + 1}" ${r === renk ? 'checked' : ''}><span style="background:${r}"></span></label>`).join('')}</div></fieldset>
      <button class="dugme tam" type="submit">${f ? 'Kaydet' : 'Duvara as'}</button>
    </form>`;
  const form = el.querySelector('#film-form');
  const oku = () => {
    const v = formVerisi(form);
    v.tur = form.querySelector('input[name=tur]:checked').value;
    v.renk = form.querySelector('input[name=renk]:checked')?.value || renk;
    return v;
  };
  const guncelle = () => {
    const v = oku();
    el.querySelector('#onizleme').innerHTML = afisSvg({ ...v, ad: v.ad || 'Afişin burada' });
    form.querySelectorAll('[data-yalniz]').forEach((x) => { x.hidden = x.dataset.yalniz !== v.tur; });
    form.querySelectorAll('[data-durum]').forEach((x) => { x.hidden = x.dataset.durum !== v.durum; });
  };
  form.addEventListener('input', guncelle);
  guncelle();
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = oku();
    if (v.durum !== 'izledim') v.bitis = '';
    const yeni = { ...(f || { notlar: [], izlenme: [] }), ...v };
    depo.kaydet('filmler', yeni);
    location.hash = '#/film/' + (f ? f.id : depo.oku().filmler.at(-1).id);
  });
}

export function detay(el, id) {
  const f = depo.bul('filmler', id);
  if (!f) { location.hash = '#/filmler'; return; }
  const notlar = f.notlar || [];
  const dizi = f.tur === 'dizi';
  const yuzde = sezonYuzde(f);
  const kaynak = [f.ad, f.yapimYili && `(${f.yapimYili})`].filter(Boolean).join(' ');
  const bilgi = [TURLER[f.janr], f.yapimYili, !dizi && f.sure ? f.sure + ' dk' : '', f.nerede].filter(Boolean).map(esc).join(' · ');
  el.innerHTML = `
    <a class="geri" href="#/filmler">‹ Dizi ve film</a>
    <div class="film-ust">
      <div class="afis-resim">${afisSvg(f)}</div>
      <div class="genis">
        <h1 style="margin:0">${esc(f.ad)}</h1>
        ${f.kisi ? `<div class="soluk">${esc(f.kisi)}</div>` : ''}
        <div class="kucuk soluk" style="margin:.2rem 0 .4rem">${bilgi}</div>
        <span class="etiket">${DURUMLAR[f.durum] || ''}</span>
        ${f.durum === 'izledim' && f.puan ? `<div class="yildiz" aria-label="${esc(f.puan)} yıldız">${yildiz(f.puan)}</div>` : ''}
        ${f.durum === 'izledim' && f.bitis ? `<div class="kucuk soluk">${tarihYaz(f.bitis)}</div>` : ''}
      </div>
    </div>
    ${dizi && (f.durum !== 'izledim' || geriAlinabilir(f)) ? `<div class="kart">
      <div class="satir"><div class="genis"><strong>${konum(f) ? `Sezon ${Number(f.sezon) || 1}, bölüm ${Number(f.bolum)}` : 'Henüz başlamadın'}</strong>
        <div class="kucuk soluk">${Number(f.sezonBolum) ? `Bu sezon ${Number(f.sezonBolum)} bölüm` : konum(f) ? 'Bu sezonun bölüm sayısını yazarsan ilerlemen görünür' : 'İlk bölümü izleyince işaretle'}</div></div></div>
      ${yuzde !== null ? `<div class="ilerleme" role="progressbar" aria-valuenow="${yuzde}" aria-valuemin="0" aria-valuemax="100" aria-label="Sezon ilerlemesi"><i style="width:${yuzde}%"></i></div>` : ''}
      <div class="dugmeler" style="margin-top:.7rem">
        ${f.durum !== 'izledim' ? '<button class="dugme" id="bolum-arti">＋1 bölüm izledim</button>' : ''}
        ${geriAlinabilir(f) ? '<button class="dugme ikincil" id="bolum-geri">Geri al</button>' : ''}
      </div></div>` : ''}
    ${dizi && f.durum !== 'izledim' ? `<a class="ekle-dugme" style="margin-bottom:.6rem" href="#/hesapla/dizi/${f.id}">${ikon('takvim')}<span>Bu dizi ne zaman biter?</span></a>` : ''}
    ${f.durum !== 'izledim' ? `<button class="dugme ikincil tam" id="bitti" style="margin-bottom:1rem">✓ ${dizi ? 'Diziyi' : 'Filmi'} bitirdim</button>` : ''}
    ${f.durum === 'izledim' && !f.puan ? `<div class="kart"><strong>Kaç yıldız?</strong>
      <div class="puan-sec">${[1, 2, 3, 4, 5].map((p) => `<button type="button" data-puan="${p}" aria-label="${p} yıldız">★</button>`).join('')}</div></div>` : ''}

    <h2>Notlar ve replikler</h2>
    <form class="kart" id="not-form">
      <label>Yeni not<textarea name="metin" required placeholder="Aklında kalan replik ya da düşüncen"></textarea></label>
      <label class="onay"><input type="checkbox" name="replik"> Bu bir replik</label>
      <label>Kim söylüyor? (isteğe bağlı)<input name="soyleyen" maxlength="60"></label>
      <button class="dugme" type="submit">Ekle</button>
    </form>
    ${notlar.slice().reverse().map((x) => `
      <div class="kart">
        ${x.replik ? `<p class="alinti">“${esc(x.metin)}”</p>` : `<p style="margin:0;white-space:pre-wrap">${esc(x.metin)}</p>`}
        <div class="satir kucuk soluk" style="margin-top:.4rem">
          <span class="genis">${x.soyleyen ? esc(x.soyleyen) + ' · ' : ''}${x.konum ? esc(x.konum) + ' · ' : ''}${tarihYaz(x.tarih)}</span>
          <button class="dugme ikincil kucuk-dugme" data-kart="${x.id}" aria-label="Görsel kart olarak paylaş">${ikon('resim')}</button>
          <button class="dugme ikincil kucuk-dugme" data-paylas="${x.id}">Paylaş</button>
          <button class="dugme tehlike kucuk-dugme" data-sil="${x.id}" aria-label="Notu sil">✕</button>
        </div>
      </div>`).join('')}
    <div class="dugmeler">
      <a class="dugme ikincil" href="#/film-duzenle/${f.id}">Düzenle</a>
      <button class="dugme tehlike" id="film-sil">Sil</button>
    </div>`;

  const kaydet = (yeni) => { depo.kaydet('filmler', yeni); detay(el, id); };
  const notBul = (nid) => notlar.find((x) => x.id === nid);
  const imza = (x) => [x.replik && x.soyleyen, kaynak].filter(Boolean).join(', ');

  el.querySelector('#bolum-arti')?.addEventListener('click', () => {
    const y = bolumIlerlet(f, bugun());
    kaydet(y);
    bildir(y.durum === 'izledim' ? 'Dizi bitti. Kaç yıldız verirsin?' : `Sezon ${y.sezon}, bölüm ${y.bolum} işaretlendi.`);
  });
  el.querySelector('#bolum-geri')?.addEventListener('click', () => kaydet(bolumGeriAl(f)));
  el.querySelector('#bitti')?.addEventListener('click', () => kaydet({ ...f, durum: 'izledim', bitis: bugun() }));
  el.querySelectorAll('[data-puan]').forEach((d) => d.addEventListener('click', () => kaydet({ ...f, puan: d.dataset.puan })));
  el.querySelector('#not-form').addEventListener('submit', (e) => {
    e.preventDefault();
    kaydet({ ...f, notlar: [...notlar, { ...formVerisi(e.target), konum: konum(f), id: depo.yeniId(), tarih: bugun() }] });
    bildir('Not eklendi.');
  });
  el.querySelectorAll('[data-sil]').forEach((d) => d.addEventListener('click', () => {
    if (confirm('Bu not silinsin mi?')) kaydet({ ...f, notlar: notlar.filter((x) => x.id !== d.dataset.sil) });
  }));
  el.querySelectorAll('[data-paylas]').forEach((d) => d.addEventListener('click', () => {
    const x = notBul(d.dataset.paylas);
    paylas({ baslik: f.ad, metin: x.replik ? `“${x.metin}”\n— ${imza(x)}` : `${x.metin}\n(${kaynak})` });
  }));
  el.querySelectorAll('[data-kart]').forEach((d) => d.addEventListener('click', () => {
    const x = notBul(d.dataset.kart);
    kartPaylas({ metin: x.metin, alinti: !!x.replik, alt: imza(x) });
  }));
  el.querySelector('#film-sil').addEventListener('click', () => {
    if (confirm(`"${f.ad}" ve notları silinsin mi? Geri alınamaz.`)) {
      depo.sil('filmler', f.id);
      location.hash = '#/filmler';
    }
  });
}

export function ozet(el, yil) {
  const { filmler } = depo.oku();
  const o = yilOzeti(filmler, yil);
  const digerleri = yillar(filmler);
  el.innerHTML = `
    <a class="geri" href="#/filmler">‹ Dizi ve film</a>
    <h1>${yil} özetim</h1>
    ${digerleri.length > 1 ? `<nav class="sekmeler">${digerleri.map((y) => `<a href="#/film-ozet/${y}" class="${y === yil ? 'aktif' : ''}">${y}</a>`).join('')}</nav>` : ''}
    <div class="kart istatistik">
      <div><b>${o.film}</b><span class="kucuk soluk">film</span></div>
      <div><b>${o.dizi}</b><span class="kucuk soluk">biten dizi</span></div>
      <div><b>${o.bolum}</b><span class="kucuk soluk">bölüm</span></div>
    </div>
    <p class="kucuk soluk">${[o.filmSaat ? `Filmlerde yaklaşık ${o.filmSaat} saat (süresini yazdıkların).` : '', o.ortalama ? `Ortalama puanın ${o.ortalama.toLocaleString('tr-TR')}.` : ''].join(' ')}</p>
    ${o.biten.length ? `<div class="afis-duvar">${o.biten.map(afisHtml).join('')}</div>
      <button class="dugme tam" id="ozet-paylas" style="margin-top:1rem">${ikon('resim')} Özeti görsel olarak paylaş</button>` : `
      <div class="kart bos-durum"><p>Bu yıl biten film ya da dizi yok.</p></div>`}`;
  el.querySelector('#ozet-paylas')?.addEventListener('click', () => ozetPaylas(o).catch(() => bildir('Görsel hazırlanamadı.')));
}
