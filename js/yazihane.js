// Kitaplığın girişi: kütüphane salonu, altındaki çubuk ve yıllık hedef. 3D sahnenin kendisi: salon.js
import * as depo from './depo.js';
import { esc, bugun, bildir } from './ortak.js';
import { ikon } from './ikonlar.js';
import { hedefDurumu } from './yil.js';
import { yilRafi, rafKitabi, bosCilt, rafBagla } from './kitap3d.js';

// Oturum boyunca hatırlanır: kullanıcı kamerayı nerede bıraktıysa dönünce orada bulur.
let yakin = false, hedefAcik = false, hedefSoruldu = false, yeniKitap = null, yaklas = false;
export function kitapKondu(id) { yeniKitap = id; yakin = true; hedefAcik = false; }

export const hedefOku = (yil) => Math.min(999, Math.max(0, Math.floor(Number(depo.bul('hedefler', 'h' + yil)?.kitap)) || 0));
const RAF_PX = 648; // salon.js'teki bir rafın genişliği

function durumYazisi(yil, biten, hedef) {
  const d = hedefDurumu(biten, hedef, bugun());
  if (!d) return { bas: `${yil} rafın: ${biten} kitap bitti`, alt: 'Boş cilde dokun, kitap ekle.' };
  return { bas: `${yil} rafın: ${biten} / ${hedef} kitap`, yuzde: d.yuzde,
    alt: d.tamam ? 'Hedefine ulaştın.' : d.fark > 0 ? `Takvimin ${d.fark} kitap önündesin.` : d.kalan === 1 ? 'Bir kitap kaldı.' : `${d.kalan} kitap kaldı.` };
}

const hedefFormu = (hedef) => `<form class="salon-hedef" id="hedef-form"><small>Okuma hedefi</small><label for="hedef-sayi">Bu yıl kaç kitap okumak istiyorsun?</label>
  <p class="kucuk">Rafta o kadar yer ayrılır, okuduğun her kitap kendi yerine geçer.</p>
  <div class="satir"><input id="hedef-sayi" name="hedef" type="text" inputmode="numeric" maxlength="3" value="${hedef || 12}"><em>kitap</em>
    ${[12, 24, 50].map((n) => `<button type="button" data-hedef="${n}">${n}</button>`).join('')}</div>
  <div class="satir"><button class="yaldiz" type="submit">Rafımı ayır</button>
    <button type="button" id="hedef-vazgec">${hedef ? 'Vazgeç' : 'Şimdi değil'}</button>
    ${hedef ? '<button type="button" id="hedef-kaldir">Kaldır</button>' : ''}</div></form>`;

// Sahneyi kutuya kurar. yenile: veri değişince bütün kitaplık ekranını yeniden çizer.
export function yazihane(kutu, yenile) {
  const { kitaplar } = depo.oku(), yil = bugun().slice(0, 4), hedef = hedefOku(yil);
  if (!kitaplar.length && !hedef && !hedefSoruldu) { hedefAcik = true; yakin = false; }
  const { raflar, biten, gizli } = yilRafi(kitaplar, hedef, yil, RAF_PX);
  const d = durumYazisi(yil, biten, hedef), liste = raflar.flat();
  kutu.innerHTML = `<div class="salon">
      <div class="salon-perde"></div>
      <ul class="salon-liste" aria-label="${yil} rafın">${liste.map((b, i) => (b.bos && !b.ilk ? '' : `<li><button type="button" data-sira="${i}">${b.bos ? `${b.bos}. kitabın yeri boş, kitap ekle` : esc(b.baslik) + (b.yazar ? ', ' + esc(b.yazar) : '')}</button></li>`)).join('')}</ul>
      <div class="salon-satir" hidden><button type="button" data-yon="-1" aria-label="Üst raf">▲</button><button type="button" data-yon="1" aria-label="Alt raf">▼</button></div>
      ${hedefAcik ? hedefFormu(hedef) : `<div class="salon-cubuk"><div class="genis"><strong id="salon-bas">${d.bas}</strong><span id="salon-alt">${d.alt}${gizli ? ` Rafa sığmayan ${gizli} boş yer daha var.` : ''}</span>
          ${d.yuzde === undefined ? '' : `<div class="salon-cizgi" role="progressbar" aria-valuenow="${d.yuzde}" aria-valuemin="0" aria-valuemax="100" aria-label="Okuma hedefi"><i style="width:${d.yuzde}%"></i></div>`}</div>
        <button type="button" id="kamera"></button><button type="button" id="hedef-koy" aria-label="${hedef ? 'Hedefi değiştir' : 'Yıllık hedef koy'}">${ikon('hedef')}</button></div>`}</div>`;
  const salon = kutu.querySelector('.salon'), kamera = kutu.querySelector('#kamera'), satir = kutu.querySelector('.salon-satir');
  const git = (b) => { location.hash = b.bos ? '#/kitap-yeni' : '#/kitap/' + b.id; };
  const yeni = yeniKitap; yeniKitap = null;

  // Motor yalnız bu ekranda yüklenir; uygulamanın kalanı hafif kalır.
  import('./salon.js').then((s) => {
    if (!salon.isConnected) return;
    const yaz = (y) => { yakin = y; if (kamera) kamera.textContent = y ? 'Geniş bakış' : 'Rafıma yaklaş'; satir.hidden = !y || raflar.length < 2; };
    const bas = kutu.querySelector('#salon-bas');
    s.goster(salon, { raflar: raflar.slice(-s.AZAMI_SATIR), yil, plaket: hedef ? `${yil} · ${hedef} kitap` : `${yil} rafı`, yakin, yeniId: yeni, ac: git, kameraDegisti: yaz,
      uzerinde: (b) => { if (bas) bas.textContent = !b ? d.bas : b.bos ? `${b.bos}. yer boş` : b.baslik + (b.yazar ? ' · ' + b.yazar : ''); } });
    yaz(yakin);
    salon.classList.add('hazir');
    kamera?.addEventListener('click', () => s.bak(!yakin));
    satir.addEventListener('click', (e) => { const y = e.target.dataset.yon; if (y) s.satirGit(Number(y)); });
    const atla = liste.length - raflar.slice(-s.AZAMI_SATIR).flat().length;
    kutu.querySelectorAll('[data-sira]').forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.sira); if (i < atla) git(liste[i]); else s.listedenAc(i - atla); }));
    if (yaklas) { yaklas = false; setTimeout(() => { if (salon.isConnected) s.bak(true, 2200); }, 350); }
  }).catch((hata) => {
    // 3D açılamayan cihaz: aynı raf düz görünümde
    console.warn('3D salon açılamadı:', hata);
    if (!salon.isConnected) return;
    salon.classList.add('duz'); kamera?.remove(); kutu.querySelector('.salon-liste').remove();
    const { raflar: dar } = yilRafi(kitaplar, hedef, yil, kutu.clientWidth - 24);
    let i = 0;
    kutu.querySelector('.salon-perde').outerHTML = `<div>${dar.map((raf) => `<div class="raf3d"><div class="raf3d-ic">${raf.map((b) => (b.bos ? bosCilt(b, i++) : rafKitabi(b, i++))).join('')}</div><div class="raf3d-tahta"></div></div>`).join('')}</div>`;
    rafBagla(salon);
  });

  const hedefYaz = (n) => {
    if (n) depo.kaydet('hedefler', { id: 'h' + yil, kitap: String(n) }); else depo.sil('hedefler', 'h' + yil);
    hedefAcik = false; hedefSoruldu = true; yaklas = !!n && !yakin; // yeni rafın dizilişi görünsün diye kamera yaklaşır
    yenile();
  };
  kutu.querySelector('#hedef-koy')?.addEventListener('click', () => { hedefAcik = true; yenile(); document.getElementById('hedef-sayi').select(); });
  const f = kutu.querySelector('#hedef-form');
  if (!f) return;
  f.querySelectorAll('[data-hedef]').forEach((x) => x.addEventListener('click', () => { f.hedef.value = x.dataset.hedef; }));
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = Number(f.hedef.value.trim());
    if (!Number.isInteger(n) || n < 1 || n > 999) { bildir('Hedef için 1 ile 999 arasında bir sayı yaz.'); return; }
    hedefYaz(n);
  });
  f.querySelector('#hedef-vazgec').addEventListener('click', () => { hedefAcik = false; hedefSoruldu = true; yenile(); });
  f.querySelector('#hedef-kaldir')?.addEventListener('click', () => hedefYaz(0));
}
