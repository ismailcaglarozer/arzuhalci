// Hesaplayıcılar
import * as k from './kurallar.js';
import { kidemTavaniBul } from './sabitler.js';
import { esc, bugun, tarihYaz, tl, formVerisi, alanHtml, UYARI_NOTU } from './ortak.js';
import { finalNotu, devamsizlik, hesabiBol } from './gundelik.js';
import { paylas } from './paylas.js';
import { ucusMetni, hesapMetni } from './hazir-metin.js';
import { ikon } from './ikonlar.js';
import { sutunlar, takvimYapragi, kupler, binisKarti, sayarakYaz } from './gorsel3d.js';

const kisaTl = (x) => Math.floor(Number(x)).toLocaleString('tr-TR', { maximumFractionDigits: 0 }) + ' TL';

// grup: listedeki başlık; hukuki: false → yasal uyarı notu gösterilmez
// alan.kosul(v) → alan yalnız koşul sağlanınca görünür; yazi(v) → sonuçtan sonra paylaşılacak metin
const GRUPLAR = { ev: 'Ev', is: 'İş', yol: 'Yol', okul: 'Okul', genel: 'Genel' };
const iptalMi = (v) => v.olay === 'iptal';
const alternatifSorulur = (v) => v.olay !== 'gecikme';

const ARACLAR = {
  kira: {
    grup: 'ev',
    ad: 'Kira artışı', ikon: ikon('ev'), ozet: 'Ev sahibi ne kadar zam yapabilir?',
    alanlar: [
      { ad: 'kira', etiket: 'Şu anki aylık kira (TL)', tip: 'number', zorunlu: true },
      { ad: 'oran', etiket: '12 aylık TÜFE ortalaması (%)', tip: 'number', zorunlu: true,
        ipucu: 'Örn. 32,03' },
      { ad: 'istenen', etiket: 'Ev sahibinin istediği yeni kira (varsa)', tip: 'number' },
    ],
    ek: `<p class="kucuk soluk">Oran her ay TÜİK enflasyon bülteninde açıklanır: <a href="https://data.tuik.gov.tr/Kategori/GetKategori?p=enflasyon-ve-fiyat-106" target="_blank" rel="noopener">TÜİK → Enflasyon</a>. Kira yılın Haziran'da doluyorsa Mayıs ayına ait (Haziran başında yayımlanan) "12 aylık ortalama" oranını gir.</p>`,
    hesapla(v) {
      const r = k.kiraArtisi(+v.kira, +v.oran);
      let h = `<div class="sonuc"><div class="kucuk">Yasal en yüksek yeni kira</div><div class="buyuk" data-say>${tl(r.yeniKira)}</div>
        <div class="kucuk">Artış en fazla ${tl(r.artis)} (%${Number(v.oran).toLocaleString('tr-TR')})</div></div>
        ${sutunlar([{ ad: 'Şimdi', deger: +v.kira, yazi: kisaTl(v.kira) }, { ad: 'Yasal sınır', deger: r.yeniKira, yazi: kisaTl(r.yeniKira), ton: 'yesil' },
          ...(v.istenen ? [{ ad: 'İstenen', deger: +v.istenen, yazi: kisaTl(v.istenen), ton: +v.istenen > r.yeniKira ? 'muhur' : 'sari' }] : [])])}`;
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
    grup: 'is',
    ad: 'Kıdem ve ihbar tazminatı', ikon: ikon('canta'), ozet: 'İşten ayrılırsam ne alırım?',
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
        ? `<div class="sonuc"><div class="kucuk">Kıdem tazminatı (net, damga vergisi sonrası)</div><div class="buyuk" data-say>${tl(kd.net)}</div>
           <div class="kucuk">Brüt ${tl(kd.brut)} − damga vergisi ${tl(kd.damga)}${kd.tavanUygulandi ? ' · tavan uygulandı' : ''}</div></div>`
        : `<div class="sonuc uyari">Kıdem tazminatı için en az 1 yıl çalışmış olmak gerekir.</div>`;
      h += `<div class="sonuc"><div class="kucuk">İhbar tazminatı (brüt)</div><div class="buyuk" data-say>${tl(ih.brut)}</div>
        <div class="kucuk">İhbar süren ${ih.hafta} hafta. İşveren bu süreyi tanımadan çıkarırsa ödenir; gelir ve damga vergisi kesilir.</div></div>`;
      if (kd.hakVar) h += sutunlar([{ ad: 'Aylık brüt', deger: +v.brut, yazi: kisaTl(v.brut) }, { ad: 'Kıdem (net)', deger: kd.net, yazi: kisaTl(kd.net), ton: 'yesil' }, { ad: 'İhbar (brüt)', deger: ih.brut, yazi: kisaTl(ih.brut), ton: 'sari' }]);
      h += `<div class="kart kucuk"><strong>Ne zaman hak edilir?</strong><ul class="bilgi-listesi">
        <li>İşveren haklı sebep olmadan çıkarırsa: kıdem + ihbar.</li>
        <li>Sen istifa edersen: kural olarak kıdem yok. Ama maaş/mesai ödenmiyorsa, mobbing, askerlik, kadın çalışanın evlilikten itibaren 1 yıl içinde ayrılması gibi durumlarda kıdem alınır.</li>
        <li>Önce arabulucuya başvurmak zorunlu. Zamanaşımı 5 yıl.</li></ul></div>`;
      return h;
    },
  },
  izin: {
    grup: 'is',
    ad: 'Yıllık izin', ikon: ikon('gunes'), ozet: 'Kaç gün iznim var?',
    alanlar: [
      { ad: 'giris', etiket: 'İşe giriş tarihi', tip: 'date', zorunlu: true },
      { ad: 'dogum', etiket: 'Doğum tarihin', tip: 'date' },
    ],
    hesapla(v) {
      const r = k.yillikIzin(v.giris, v.dogum, bugun());
      return r.gun
        ? `<div class="sonuc"><div class="kucuk">Yıllık izin hakkın (en az)</div><div class="buyuk" data-say>${r.gun} gün</div>
           <div class="kucuk">${r.kidem} yıllık kıdem. ${esc(r.not)}</div>${kupler(r.gun)}</div>
           <p class="kucuk soluk">İzin ancak anlaşmanızla bölünebilir ve bir bölümü en az 10 gün olmalıdır. İzne denk gelen hafta tatili ve resmi tatiller izinden sayılmaz (İş K. m.56). Kullanılmayan izin ücreti iş bitince ödenir.</p>`
        : `<div class="sonuc uyari">${esc(r.not)}</div>`;
    },
  },
  mesai: {
    grup: 'is',
    ad: 'Fazla mesai', ikon: ikon('saat'), ozet: 'Fazla çalıştığımın parası ne kadar?',
    alanlar: [
      { ad: 'brut', etiket: 'Aylık brüt ücret (TL)', tip: 'number', zorunlu: true },
      { ad: 'saat', etiket: 'Haftada toplam kaç saat çalışıyorsun?', tip: 'number', zorunlu: true },
      { ad: 'hafta', etiket: 'Kaç haftalık hesap?', tip: 'number', varsayilan: 4 },
    ],
    hesapla(v) {
      const saatlik = k.saatlikUcret(+v.brut);
      const r = k.fazlaMesai(saatlik, +v.saat, +v.hafta || 1);
      if (!r.fazlaSaat) return `<div class="sonuc">Haftalık 45 saati aşmıyorsun; kanuni fazla mesai yok.</div>`;
      return `<div class="sonuc"><div class="kucuk">${r.fazlaSaat} saat fazla çalışma karşılığı (brüt)</div><div class="buyuk" data-say>${tl(r.ucret)}</div>
        <div class="kucuk">Saatlik ücret ${tl(saatlik)} × 1,5</div></div>
        ${sutunlar([{ ad: 'Haftalık sınır', deger: 45, yazi: '45 saat', ton: 'yesil' }, { ad: 'Senin haftan', deger: +v.saat, yazi: Number(v.saat).toLocaleString('tr-TR') + ' saat', ton: 'muhur' }])}
        <p class="kucuk soluk">Fazla mesai yılda 270 saati geçemez ve senin onayın gerekir. Bordroda görünmüyorsa giriş-çıkış kayıtlarını, mesajları, tanıkları sakla.</p>`;
    },
  },
  sure: {
    grup: 'genel',
    ad: 'Süre hesaplayıcı', ikon: ikon('takvim'), ozet: 'Tebliğden itibaren 15 gün ne zaman biter?',
    alanlar: [
      { ad: 'baslangic', etiket: 'Başlangıç (tebliğ) tarihi', tip: 'date', zorunlu: true },
      { ad: 'miktar', etiket: 'Süre', tip: 'number', zorunlu: true, varsayilan: 15 },
    ],
    ekAlan: `<label>Birim<select name="birim"><option value="gun">gün</option><option value="hafta">hafta</option><option value="ay">ay</option><option value="yil">yıl</option></select></label>`,
    hesapla(v) {
      const ham = k.sureSonu(v.baslangic, +v.miktar, v.birim, false);
      const son = k.isGununeKaydir(ham);
      return `<div class="sonuc takvimli">${takvimYapragi(son, v.baslangic)}<div><div class="kucuk">Son gün</div><div class="buyuk">${tarihYaz(son)}</div>
        ${ham !== son ? `<div class="kucuk">${tarihYaz(ham)} tatil olduğu için ilk iş gününe kaydı.</div>` : ''}</div></div>
        <p class="kucuk soluk">Süre, başladığı gün sayılmadan hesaplanır. Son gün resmi tatile denk gelirse ilk iş günü biter. Dini bayram tarihlerini Diyanet takviminden kontrol et.</p>`;
    },
  },
  bol: {
    grup: 'ev', hukuki: false,
    ad: 'Ortak hesap', ikon: ikon('hesap'), ozet: 'Kim kime ne kadar verecek?',
    alanlar: [
      { ad: 'satirlar', etiket: 'Kim ne kadar ödedi? Her satıra bir kişi ve tutar', tip: 'textarea', zorunlu: true, ipucu: 'Ayşe 1.250\nCan 300\nDeniz' },
    ],
    ek: '<p class="kucuk soluk">Aynı kişiyi birden çok satıra yazabilirsin, toplanır. Hiç ödemeyenin yalnız adını yaz.</p>',
    hesapla(v) {
      const r = hesabiBol(v.satirlar);
      if (r.hata) return `<div class="sonuc uyari">${esc(r.hata)}</div>`;
      return `<div class="sonuc"><div class="kucuk">Kişi başı</div><div class="buyuk" data-say>${tl(r.pay)}</div>
        <div class="kucuk">Toplam ${tl(r.toplam)}, ${r.kisi} kişi</div></div>
        ${r.kisi <= 6 ? sutunlar(r.kisiler.map((x) => ({ ad: x.ad, deger: x.odedi, yazi: kisaTl(x.odedi), ton: x.odedi >= r.pay ? 'yesil' : 'sari' }))) : ''}
        <div class="kart">${r.odemeler.length ? r.odemeler.map((o) => `<div class="satir" style="padding:.35rem 0"><div class="genis"><strong>${esc(o.kimden)}</strong>, ${esc(o.kime)} kişisine</div><strong>${tl(o.tutar)}</strong></div>`).join('') : 'Herkes eşit ödemiş, kimsenin borcu yok.'}</div>`;
    },
    yazi(v) { const r = hesabiBol(v.satirlar); return r.hata ? null : hesapMetni(r); },
    yaziDugme: 'Gruba gönder',
  },
  final: {
    grup: 'okul', hukuki: false,
    ad: 'Finalden kaç lazım?', ikon: ikon('hedef'), ozet: 'Geçmek için gereken en düşük final notu',
    alanlar: [
      { ad: 'vize', etiket: 'Vize notun', tip: 'number', zorunlu: true },
      { ad: 'vizeOran', etiket: 'Vizenin ağırlığı (%)', tip: 'number', zorunlu: true, varsayilan: 40 },
      { ad: 'ek', etiket: 'Ödev / quiz notun (varsa)', tip: 'number' },
      { ad: 'ekOran', etiket: 'Ödev / quiz ağırlığı (%)', tip: 'number' },
      { ad: 'gecme', etiket: 'Geçmek için gereken ortalama', tip: 'number', zorunlu: true, varsayilan: 60 },
      { ad: 'baraj', etiket: 'Final barajı (varsa)', tip: 'number', ipucu: 'Örn. 50' },
    ],
    ek: '<p class="kucuk soluk">Ağırlıklar ve baraj okuldan okula değişir; dersin izlencesinden kontrol et. Çan eğrisi uygulanan derslerde sonuç farklı olabilir.</p>',
    hesapla(v) {
      const r = finalNotu({ vize: +v.vize, vizeOran: +v.vizeOran, ek: +v.ek || 0, ekOran: +v.ekOran || 0, gecme: +v.gecme, baraj: +v.baraj || 0 });
      if (r.hata) return `<div class="sonuc uyari">${esc(r.hata)}</div>`;
      if (r.imkansiz) return `<div class="sonuc uyari"><strong>Finalden 100 alsan da ${esc(v.gecme)} ortalamaya ulaşılmıyor.</strong><p class="kucuk" style="margin:.3rem 0 0">Gereken not ${r.gerekli}. Bütünleme ya da çan eğrisi varsa durumu değiştirebilir.</p></div>`;
      return `<div class="sonuc"><div class="kucuk">Finalden en az</div><div class="buyuk" data-say>${r.gerekli}</div>
        <div class="kucuk">Finalin ağırlığı %${r.finalOran.toLocaleString('tr-TR')}${r.barajBelirledi ? ' · notu baraj belirliyor' : ''}</div></div>
        ${sutunlar([{ ad: 'Vize', deger: +v.vize, yazi: String(v.vize).replace('.', ',') }, { ad: 'Final (en az)', deger: r.gerekli, yazi: String(r.gerekli), ton: r.gerekli > 75 ? 'muhur' : 'yesil' }, { ad: 'Geçme', deger: +v.gecme, yazi: String(v.gecme).replace('.', ','), ton: 'sari' }], { tepe: 100 })}`;
    },
  },
  devam: {
    grup: 'okul', hukuki: false,
    ad: 'Devamsızlık hakkı', ikon: ikon('sira'), ozet: 'Daha kaç ders kaçırabilirim?',
    alanlar: [
      { ad: 'haftalik', etiket: 'Bu dersin haftalık saati', tip: 'number', zorunlu: true, ipucu: 'Örn. 3' },
      { ad: 'hafta', etiket: 'Dönem kaç hafta?', tip: 'number', zorunlu: true, varsayilan: 14 },
      { ad: 'zorunlu', etiket: 'Devam zorunluluğu (%)', tip: 'number', zorunlu: true, varsayilan: 70 },
      { ad: 'kacan', etiket: 'Şimdiye kadar kaçırdığın saat', tip: 'number', varsayilan: 0 },
    ],
    ek: '<p class="kucuk soluk">Devam oranı okula ve derse göre değişir (uygulamalı derslerde daha yüksek olabilir). Yönetmeliğinden kontrol et.</p>',
    hesapla(v) {
      const r = devamsizlik({ haftalik: +v.haftalik, hafta: +v.hafta, zorunlu: +v.zorunlu, kacan: +v.kacan || 0 });
      if (r.kalan < 0) return `<div class="sonuc uyari"><strong>Sınırı ${(-r.kalan).toLocaleString('tr-TR')} saat aştın.</strong><p class="kucuk" style="margin:.3rem 0 0">Toplam hakkın ${r.hak} saatti. Yoklama kaydını kontrol et, raporun varsa öğrenci işlerine sor.</p></div>`;
      return `<div class="sonuc ${r.kalan < +v.haftalik ? 'uyari' : ''}"><div class="kucuk">Daha kaçırabileceğin</div><div class="buyuk" data-say>${r.kalan.toLocaleString('tr-TR')} saat</div>
        <div class="kucuk">${r.toplam.toLocaleString('tr-TR')} saatlik derste toplam hakkın ${r.hak} saat</div>${kupler(r.hak, +v.kacan || 0)}</div>`;
    },
  },
  ucus: {
    grup: 'yol',
    ad: 'Uçuşum gecikti / iptal oldu', ikon: ikon('ucak'), ozet: 'Tazminat, iade, ikram hakkın var mı?',
    alanlar: [
      { ad: 'olay', etiket: 'Ne oldu?', tip: 'select', secenekler: [['gecikme', 'Uçuş gecikti'], ['iptal', 'Uçuş iptal edildi'], ['alinmadi', 'Biletim vardı, uçağa alınmadım']] },
      { ad: 'kapsam', etiket: 'Hangi uçuş?', tip: 'select', secenekler: [['kalkis', 'Türkiye’den kalkan uçuş'], ['turk-gelis', 'Türkiye’ye gelen uçuş, Türk hava yolu'], ['yabanci-gelis', 'Türkiye’ye gelen uçuş, yabancı hava yolu']] },
      { ad: 'mesafe', etiket: 'Mesafe', tip: 'select', secenekler: [['ic', 'İç hat'], ['d1', 'Dış hat, 1500 km’ye kadar'], ['d2', 'Dış hat, 1500–3500 km'], ['d3', 'Dış hat, 3500 km’den uzun']] },
      { ad: 'sebep', etiket: 'Sebep ne dendi?', tip: 'select', kosul: (v) => v.olay !== 'alinmadi', secenekler: [['bilmiyorum', 'Bilmiyorum / söylemediler'], ['havayolu', 'Teknik arıza, ekip, operasyon'], ['olaganustu', 'Kötü hava, güvenlik, grev, doğal afet']] },
      { ad: 'varis', etiket: 'Varışta kaç saat geç indin?', tip: 'number', zorunlu: true, kosul: (v) => v.olay === 'gecikme', ipucu: 'Örn. 3,5' },
      { ad: 'kalkis', etiket: 'Kalkış kaç saat gecikti?', tip: 'number', kosul: (v) => v.olay === 'gecikme' },
      { ad: 'gunOnce', etiket: 'İptali kaç gün önce haber verdiler?', tip: 'number', kosul: iptalMi, ipucu: 'Haber vermedilerse boş bırak' },
      { ad: 'alternatif', etiket: 'Başka bir uçuş önerdiler', tip: 'checkbox', kosul: alternatifSorulur },
      { ad: 'erken', etiket: 'Yeni uçuş kaç saat erken kalkıyor?', tip: 'number', kosul: (v) => iptalMi(v) && v.alternatif, ipucu: 'Erken değilse boş bırak' },
      { ad: 'gec', etiket: 'Yeni uçuş kaç saat geç varıyor?', tip: 'number', zorunlu: true, kosul: (v) => alternatifSorulur(v) && v.alternatif },
    ],
    hesapla(v) {
      const r = k.ucusHakki(v);
      if (!r.kapsamda) return `<div class="sonuc uyari"><strong>Bu uçuş Türkiye’deki yönetmeliğin kapsamında değil.</strong><p class="kucuk" style="margin:.3rem 0 0">Yabancı hava yollarında yalnız Türkiye’den kalkan uçuşlar kapsamda. Kalkış ülkesinin yolcu hakları kurallarına bak.</p></div>`;
      const NEDEN = {
        'erken-haber': 'İptal en az iki hafta önce haber verilmiş; bu durumda tazminat yok.',
        'uygun-alternatif': 'Önerilen uçuşun saatleri planlanana yeterince yakın; bu durumda tazminat yok.',
        olaganustu: 'Hava yolu, bütün tedbirleri aldığını ve iptalin olağanüstü bir sebepten olduğunu ispatlarsa tazminat ödemez. Sadece söylemesi yetmez; yazılı açıklama iste.',
        'olaganustu-gecikme': 'Gecikme tazminatı teknik ve operasyonel sebepler için geçerli. Sebep gerçekten kötü hava ya da güvenlikse tazminat yok; yazılı açıklama iste.',
        'kisa-gecikme': 'Gecikme tazminatı için son varış yerine en az 3 saat geç ulaşmış olman gerekir.',
      };
      const yarim = r.yarim ? `<div class="kucuk">Önerilen uçuş kısa gecikmeyle vardığı için hava yolu bunu yarıya (${r.enAz} €) düşürebilir.</div>` : '';
      let h = r.durum === 'yok'
        ? `<div class="sonuc uyari"><strong>Tazminat görünmüyor.</strong><p class="kucuk" style="margin:.3rem 0 0">${NEDEN[r.neden]}</p></div>`
        : `${binisKarti({ ust: 'BİNİŞ KARTI', satirlar: [['Durum', secilen('ucus', 'olay', v)], ['Uçuş', secilen('ucus', 'mesafe', v)], ...(v.varis ? [['Varış', `${Number(v.varis).toLocaleString('tr-TR')} saat geç`]] : [])],
          arka: `<div class="kucuk">${r.durum === 'var' ? 'Kişi başı tazminat' : 'Sebep teknik ya da operasyonelse kişi başı'}</div><div class="buyuk" data-say>${r.tutar} €</div>${yarim}
           <div class="kucuk">Türk lirası karşılığı, ödeme günündeki Merkez Bankası döviz satış kurundan hesaplanır.</div>` })}`;
      const haklar = [
        r.secim ? 'Seçim senin: bilet ücretinin iadesi (en geç 7 gün içinde), ilk uygun uçuşla varış yerine gitmek ya da sana uyan sonraki bir tarihte uçmak.'
          : r.iade ? 'Kalkış 5 saat ve üzeri geciktiği için uçmaktan vazgeçip bilet ücretinin iadesini isteyebilirsin (en geç 7 gün içinde ödenir).'
            : 'Kalkış 5 saat ve üzeri gecikirse uçmaktan vazgeçip bilet ücretini geri isteyebilirsin.',
        r.ikram ? 'Beklerken: 2–3 saatte içecek, 3–5 saatte ayrıca yemek, 5 saat ve üzerinde ek ikram. Gece kalman gerekirse otel ve ulaşım. Hepsi ücretsiz.'
          : `Bu mesafede ücretsiz ikram hakkı, kalkış ${r.ikramEsik} saat ve üzeri gecikince başlar.`,
        'Kupon ya da mil kabul etmek zorunda değilsin; imzan olmadan tazminat yerine geçmez.',
      ];
      h += `<div class="kart kucuk"><strong>Bunlar da hakkın</strong><ul class="bilgi-listesi">${haklar.map((x) => `<li>${x}</li>`).join('')}</ul></div>
        <div class="kart kucuk"><strong>Ne yap?</strong><ul class="bilgi-listesi"><li>Biniş kartını, bileti, mesajları ve panonun fotoğrafını sakla.</li>
        <li>Önce hava yoluna yazılı başvur; sebebi yazılı iste.</li><li>Sonuç çıkmazsa, tüketici olarak uçtuysan Tüketici Hakem Heyeti’ne e-Devlet’ten başvurabilirsin.</li></ul>
        <p class="soluk" style="margin:.5rem 0 0">Dayanak: Havayolu ile Seyahat Eden Yolcuların Haklarına Dair Yönetmelik (SHY-YOLCU) m.2, 5–10.</p></div>`;
      return h;
    },
    yazi(v) { const r = k.ucusHakki(v); return r.kapsamda && r.durum !== 'yok' ? ucusMetni(v, r) : null; },
    yaziDugme: 'Hava yoluna yazılacak metni al',
  },
  ceza: {
    grup: 'yol',
    ad: 'Trafik cezası', ikon: ikon('isik'), ozet: 'İndirimli ödeme ve itiraz ne zamana kadar?',
    alanlar: [
      { ad: 'teblig', etiket: 'Tebliğ tarihi', tip: 'date', zorunlu: true },
      { ad: 'tutar', etiket: 'Ceza tutarı (TL)', tip: 'number', zorunlu: true },
    ],
    hesapla(v) {
      const t = k.idariCezaTarihleri(v.teblig, +v.tutar);
      return `<div class="sonuc takvimli">${takvimYapragi(t.indirimSonGun, v.teblig)}<div><div class="kucuk">${tarihYaz(t.indirimSonGun)} tarihine kadar öde</div><div class="buyuk" data-say>${tl(t.indirimliTutar)}</div>
        <div class="kucuk">%25 indirimli</div></div></div>
        <div class="kart kucuk"><ul class="bilgi-listesi">
          <li>İtiraz son günü: <strong>${tarihYaz(t.itirazSonGun)}</strong> (sulh ceza hâkimliği).</li>
          <li>İndirimli ödemek itiraz hakkını ortadan kaldırmaz.</li>
          <li>Trafik cezasında 1 aydan sonra indirim kalkar ve her ay %5 faiz eklenir.</li></ul></div>`;
    },
  },
};

const secilen = (arac, alan, v) => ARACLAR[arac].alanlar.find((a) => a.ad === alan).secenekler.find(([d]) => d === v[alan])?.[1] || '';

export function liste(el) {
  el.innerHTML = `
    <h1>Hesapla</h1>
    <p class="soluk">Sorunu seç, rakamları yaz, sonucu gör.</p>
    ${Object.entries(GRUPLAR).map(([g, baslik]) => `<div class="raf-etiket">${baslik}</div><div class="tuslar">${Object.entries(ARACLAR).filter(([, t]) => t.grup === g).map(([a, t]) => `
      <a class="tus tus-${g}" href="#/hesapla/${a}"><span class="tus-ikon">${t.ikon}</span><strong>${t.ad}</strong><span class="kucuk">${t.ozet}</span></a>`).join('')}</div>`).join('')}`;
}

export function arac(el, anahtar) {
  const t = Object.hasOwn(ARACLAR, anahtar) && ARACLAR[anahtar];
  if (!t) { location.hash = '#/hesapla'; return; }
  el.innerHTML = `
    <a class="geri" href="#/hesapla">‹ Hesapla</a>
    <h1>${t.ikon} ${t.ad}</h1>
    <form class="kart" id="hesap-form">
      ${t.alanlar.map((a) => `<div data-alan="${a.ad}">${alanHtml(a)}</div>`).join('')}
      ${t.ekAlan || ''}
      <button class="dugme tam" type="submit">Hesapla</button>
    </form>
    ${t.ek || ''}
    <div id="sonuc" aria-live="polite"></div>`;
  const f = el.querySelector('#hesap-form');
  const s = el.querySelector('#sonuc');
  // Koşullu alanlar: gizlenen alan devre dışı kalır, hesaba girmez.
  const kosullar = () => t.alanlar.filter((a) => a.kosul).forEach((a) => {
    const kutu = f.querySelector(`[data-alan="${a.ad}"]`);
    kutu.hidden = !a.kosul(formVerisi(f));
    kutu.querySelector('input, select, textarea').disabled = kutu.hidden;
  });
  kosullar();
  // Girdi değişince eski sonuç ekranda kalıp yanıltmasın.
  f.addEventListener('input', () => { kosullar(); s.innerHTML = ''; });
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = formVerisi(f);
    const yazi = t.yazi?.(v);
    s.innerHTML = t.hesapla(v) + (yazi ? `<button class="dugme tam" id="yazi-al">${t.yaziDugme}</button>` : '') + (t.hukuki === false ? '' : UYARI_NOTU);
    sayarakYaz(s);
    s.querySelector('#yazi-al')?.addEventListener('click', () => paylas({ baslik: t.ad, metin: yazi, imzasiz: true }));
    s.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  });
}
