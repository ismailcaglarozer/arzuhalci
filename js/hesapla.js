// Hesaplayıcılar
import * as k from './kurallar.js';
import { kidemTavaniBul } from './sabitler.js';
import { esc, bugun, tarihYaz, tl, formVerisi, alanHtml, UYARI_NOTU } from './ortak.js';

const ARACLAR = {
  kira: {
    ad: 'Kira artışı', ikon: '🏠', ozet: 'Ev sahibi ne kadar zam yapabilir?',
    alanlar: [
      { ad: 'kira', etiket: 'Şu anki aylık kira (TL)', tip: 'number', zorunlu: true },
      { ad: 'oran', etiket: '12 aylık TÜFE ortalaması (%)', tip: 'number', zorunlu: true,
        ipucu: 'Örn. 32,03' },
      { ad: 'istenen', etiket: 'Ev sahibinin istediği yeni kira (varsa)', tip: 'number' },
    ],
    ek: `<p class="kucuk soluk">Oran her ay TÜİK enflasyon bülteninde açıklanır: <a href="https://data.tuik.gov.tr/Kategori/GetKategori?p=enflasyon-ve-fiyat-106" target="_blank" rel="noopener">TÜİK → Enflasyon</a>. Kira yılın Haziran'da doluyorsa Mayıs ayına ait (Haziran başında yayımlanan) "12 aylık ortalama" oranını gir.</p>`,
    hesapla(v) {
      const r = k.kiraArtisi(+v.kira, +v.oran);
      let h = `<div class="sonuc"><div class="kucuk">Yasal en yüksek yeni kira</div><div class="buyuk">${tl(r.yeniKira)}</div>
        <div class="kucuk">Artış en fazla ${tl(r.artis)} (%${Number(v.oran).toLocaleString('tr-TR')})</div></div>`;
      if (v.istenen) {
        const fark = +v.istenen - r.yeniKira;
        h += fark > 0
          ? `<div class="sonuc uyari"><strong>İstenen kira sınırın ${tl(fark)} üstünde.</strong>
             <p class="kucuk" style="margin:.3rem 0 0">Konut kirasında artış 12 aylık TÜFE ortalamasını geçemez (TBK m.344). Fazlasını ödemek zorunda değilsin. 5 yılı dolduran kiralarda hâkim yeni kirayı emsallere göre belirleyebilir; bu durumda bir avukata danış.</p></div>`
          : `<div class="sonuc">İstenen kira yasal sınırın içinde.</div>`;
      }
      return h;
    },
  },
  kidem: {
    ad: 'Kıdem ve ihbar tazminatı', ikon: '💼', ozet: 'İşten ayrılırsam ne alırım?',
    alanlar: [
      { ad: 'giris', etiket: 'İşe giriş tarihi', tip: 'date', zorunlu: true },
      { ad: 'cikis', etiket: 'Çıkış tarihi', tip: 'date', zorunlu: true },
      { ad: 'brut', etiket: 'Aylık brüt ücret (yol, yemek gibi düzenli ödemeler dahil)', tip: 'number', zorunlu: true },
      { ad: 'tavan', etiket: 'Kıdem tavanı (TL, isteğe bağlı)', tip: 'number', ipucu: 'Boş bırak: çıkış tarihine göre otomatik' },
    ],
    ek: `<p class="kucuk soluk">Tavan, çıkış tarihine göre otomatik seçilir. Yeni dönemin tavanını biliyorsan kendin yazabilirsin.</p>`,
    hesapla(v) {
      const tv = kidemTavaniBul(v.cikis);
      const kd = k.kidemTazminati(v.giris, v.cikis, +v.brut, +v.tavan || tv.tutar);
      const ih = k.ihbarTazminati(v.giris, v.cikis, +v.brut);
      const s = kd.sure;
      let h = `<p class="soluk">Çalışma süren: <strong>${s.yil} yıl ${s.ay} ay ${s.gun} gün</strong><br>
        <span class="kucuk">Kullanılan tavan: ${tl(+v.tavan || tv.tutar)}${v.tavan ? ' (senin yazdığın)' : ` (${tv.donem})`}</span></p>`;
      if (!v.tavan && tv.guncelDegil) h += `<div class="sonuc uyari kucuk">Çıkış tarihinin dönemi için yeni tavan henüz uygulamaya girilmedi; son bilinen tavan kullanıldı. Ücretin tavana yakınsa güncel tavanı kendin yaz.</div>`;
      h += kd.hakVar
        ? `<div class="sonuc"><div class="kucuk">Kıdem tazminatı (net, damga vergisi sonrası)</div><div class="buyuk">${tl(kd.net)}</div>
           <div class="kucuk">Brüt ${tl(kd.brut)} − damga vergisi ${tl(kd.damga)}${kd.tavanUygulandi ? ' · tavan uygulandı' : ''}</div></div>`
        : `<div class="sonuc uyari">Kıdem tazminatı için en az 1 yıl çalışmış olmak gerekir.</div>`;
      h += `<div class="sonuc"><div class="kucuk">İhbar tazminatı (brüt)</div><div class="buyuk">${tl(ih.brut)}</div>
        <div class="kucuk">İhbar süren ${ih.hafta} hafta. İşveren bu süreyi tanımadan çıkarırsa ödenir; gelir ve damga vergisi kesilir.</div></div>`;
      h += `<div class="kart kucuk"><strong>Ne zaman hak edilir?</strong><ul class="bilgi-listesi">
        <li>İşveren haklı sebep olmadan çıkarırsa: kıdem + ihbar.</li>
        <li>Sen istifa edersen: kural olarak kıdem yok. Ama maaş/mesai ödenmiyorsa, mobbing, askerlik, kadın çalışanın evlilikten itibaren 1 yıl içinde ayrılması gibi durumlarda kıdem alınır.</li>
        <li>Önce arabulucuya başvurmak zorunlu. Zamanaşımı 5 yıl.</li></ul></div>`;
      return h;
    },
  },
  izin: {
    ad: 'Yıllık izin', ikon: '🏖️', ozet: 'Kaç gün iznim var?',
    alanlar: [
      { ad: 'giris', etiket: 'İşe giriş tarihi', tip: 'date', zorunlu: true },
      { ad: 'dogum', etiket: 'Doğum tarihin', tip: 'date' },
    ],
    hesapla(v) {
      const r = k.yillikIzin(v.giris, v.dogum, bugun());
      return r.gun
        ? `<div class="sonuc"><div class="kucuk">Yıllık izin hakkın (en az)</div><div class="buyuk">${r.gun} gün</div>
           <div class="kucuk">${r.kidem} yıllık kıdem. ${esc(r.not)}</div></div>
           <p class="kucuk soluk">İzin ancak anlaşmanızla bölünebilir ve bir bölümü en az 10 gün olmalıdır. İzne denk gelen hafta tatili ve resmi tatiller izinden sayılmaz (İş K. m.56). Kullanılmayan izin ücreti iş bitince ödenir.</p>`
        : `<div class="sonuc uyari">${esc(r.not)}</div>`;
    },
  },
  mesai: {
    ad: 'Fazla mesai', ikon: '⏱️', ozet: 'Fazla çalıştığımın parası ne kadar?',
    alanlar: [
      { ad: 'brut', etiket: 'Aylık brüt ücret (TL)', tip: 'number', zorunlu: true },
      { ad: 'saat', etiket: 'Haftada toplam kaç saat çalışıyorsun?', tip: 'number', zorunlu: true },
      { ad: 'hafta', etiket: 'Kaç haftalık hesap?', tip: 'number', varsayilan: 4 },
    ],
    hesapla(v) {
      const saatlik = k.saatlikUcret(+v.brut);
      const r = k.fazlaMesai(saatlik, +v.saat, +v.hafta || 1);
      if (!r.fazlaSaat) return `<div class="sonuc">Haftalık 45 saati aşmıyorsun; kanuni fazla mesai yok.</div>`;
      return `<div class="sonuc"><div class="kucuk">${r.fazlaSaat} saat fazla çalışma karşılığı (brüt)</div><div class="buyuk">${tl(r.ucret)}</div>
        <div class="kucuk">Saatlik ücret ${tl(saatlik)} × 1,5</div></div>
        <p class="kucuk soluk">Fazla mesai yılda 270 saati geçemez ve senin onayın gerekir. Bordroda görünmüyorsa giriş-çıkış kayıtlarını, mesajları, tanıkları sakla.</p>`;
    },
  },
  sure: {
    ad: 'Süre hesaplayıcı', ikon: '📆', ozet: 'Tebliğden itibaren 15 gün ne zaman biter?',
    alanlar: [
      { ad: 'baslangic', etiket: 'Başlangıç (tebliğ) tarihi', tip: 'date', zorunlu: true },
      { ad: 'miktar', etiket: 'Süre', tip: 'number', zorunlu: true, varsayilan: 15 },
    ],
    ekAlan: `<label>Birim<select name="birim"><option value="gun">gün</option><option value="hafta">hafta</option><option value="ay">ay</option><option value="yil">yıl</option></select></label>`,
    hesapla(v) {
      const ham = k.sureSonu(v.baslangic, +v.miktar, v.birim, false);
      const son = k.isGununeKaydir(ham);
      return `<div class="sonuc"><div class="kucuk">Son gün</div><div class="buyuk">${tarihYaz(son)}</div>
        ${ham !== son ? `<div class="kucuk">${tarihYaz(ham)} tatil olduğu için ilk iş gününe kaydı.</div>` : ''}</div>
        <p class="kucuk soluk">Süre, başladığı gün sayılmadan hesaplanır. Son gün resmi tatile denk gelirse ilk iş günü biter. Dini bayram tarihlerini Diyanet takviminden kontrol et.</p>`;
    },
  },
  ceza: {
    ad: 'Trafik cezası', ikon: '🚦', ozet: 'İndirimli ödeme ve itiraz ne zamana kadar?',
    alanlar: [
      { ad: 'teblig', etiket: 'Tebliğ tarihi', tip: 'date', zorunlu: true },
      { ad: 'tutar', etiket: 'Ceza tutarı (TL)', tip: 'number', zorunlu: true },
    ],
    hesapla(v) {
      const t = k.idariCezaTarihleri(v.teblig, +v.tutar);
      return `<div class="sonuc"><div class="kucuk">${tarihYaz(t.indirimSonGun)} tarihine kadar öde</div><div class="buyuk">${tl(t.indirimliTutar)}</div>
        <div class="kucuk">%25 indirimli</div></div>
        <div class="kart kucuk"><ul class="bilgi-listesi">
          <li>İtiraz son günü: <strong>${tarihYaz(t.itirazSonGun)}</strong> (sulh ceza hâkimliği).</li>
          <li>İndirimli ödemek itiraz hakkını ortadan kaldırmaz.</li>
          <li>Trafik cezasında 1 aydan sonra indirim kalkar ve her ay %5 faiz eklenir.</li></ul></div>`;
    },
  },
};

export function liste(el) {
  el.innerHTML = `
    <h1>Hesapla</h1>
    <p class="soluk">Kanundaki genel kurallara göre hızlı hesap. Sonucu cüzdanına kaydetmek istersen oradan kayıt ekle.</p>
    ${Object.entries(ARACLAR).map(([a, t]) => `
      <a class="kart kart-baglanti" href="#/hesapla/${a}"><div class="satir">
        <div class="ikon-kutu">${t.ikon}</div>
        <div class="genis"><strong>${t.ad}</strong><div class="kucuk soluk">${t.ozet}</div></div><span aria-hidden="true">›</span>
      </div></a>`).join('')}`;
}

export function arac(el, anahtar) {
  const t = ARACLAR[anahtar];
  if (!t) { location.hash = '#/hesapla'; return; }
  el.innerHTML = `
    <a class="geri" href="#/hesapla">‹ Hesapla</a>
    <h1>${t.ikon} ${t.ad}</h1>
    <form class="kart" id="hesap-form">
      ${t.alanlar.map((a) => alanHtml(a)).join('')}
      ${t.ekAlan || ''}
      <button class="dugme tam" type="submit">Hesapla</button>
    </form>
    ${t.ek || ''}
    <div id="sonuc" aria-live="polite"></div>`;
  el.querySelector('#hesap-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const s = el.querySelector('#sonuc');
    s.innerHTML = t.hesapla(formVerisi(e.target)) + UYARI_NOTU;
    s.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}
