// Ekran yardımcıları
export const bugun = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// HTML kaçışı: kullanıcının yazdığı her şey bundan geçer.
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function tarihYaz(s) {
  if (!s) return '';
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'short' });
}

export function tl(x) {
  return Number(x).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' TL';
}

export function sayacHtml(kalan) {
  let sinif = '', ust = kalan, alt = 'gün';
  if (kalan < 0) { sinif = 'gecti'; ust = -kalan; alt = 'gün geçti'; }
  else if (kalan === 0) { sinif = 'acil'; ust = '!'; alt = 'bugün'; }
  else if (kalan <= 3) sinif = 'acil';
  else if (kalan <= 10) sinif = 'yakin';
  return `<div class="sayac ${sinif}"><b>${ust}</b><small>${alt}</small></div>`;
}

export const UYARI_NOTU = `<p class="uyari-notu">Bu sonuç kanundaki genel kurala göre yapılmış bir hesaptır, kişiye özel hukuki görüş değildir. Sözleşmende, toplu iş sözleşmesinde veya özel durumunda farklı kurallar olabilir. Önemli bir karar vermeden önce baroların adli yardım bürolarına ya da bir avukata danış.</p>`;

// Form verisini düz nesneye çevirir (checkbox → boolean)
export function formVerisi(form) {
  const v = {};
  for (const el of form.elements) {
    if (!el.name || el.disabled) continue;
    if (el.type === 'checkbox') v[el.name] = el.checked;
    else if (el.dataset.sayi !== undefined) v[el.name] = el.value.trim() === '' ? '' : sayiOku(el.value);
    else v[el.name] = el.value.trim();
  }
  // Tablo alanları: satır satır nesne dizisi
  for (const t of form.querySelectorAll('[data-tablo]')) {
    v[t.dataset.tablo] = [...t.querySelectorAll('[data-satir]')].map((s) => Object.fromEntries([...s.querySelectorAll('[data-sutun]')].map((g) =>
      [g.dataset.sutun, g.dataset.sayi !== undefined ? (g.value.trim() === '' ? '' : sayiOku(g.value)) : g.value.trim()])));
  }
  return v;
}

// Türkçe sayı: "15.000" → 15000, "32,03" → 32.03, "1.250,50" → 1250.5
export function sayiOku(s) {
  let t = String(s).trim().replace(/\s|TL|%/gi, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return Number.isFinite(n) ? n : '';
}

// Tablo alanının bir satırı. Sütun: { ad, etiket, tip, gen, secenekler, varsayilan, ipucu }
export function tabloSatiri(a, satir = {}) {
  return `<div class="tablo-satir" data-satir style="grid-template-columns:${a.sutunlar.map((c) => `minmax(0,${c.gen || 1}fr)`).join(' ')} 34px">${a.sutunlar.map((c) => {
    const d = satir[c.ad] ?? c.varsayilan ?? '', ortak = `data-sutun="${c.ad}" aria-label="${esc(c.etiket)}"`;
    if (c.tip === 'select') return `<select ${ortak}>${c.secenekler.map(([k, ad]) => `<option value="${k}" ${k === d ? 'selected' : ''}>${esc(ad)}</option>`).join('')}</select>`;
    return `<input type="text" ${ortak} value="${esc(yazilan(d))}" ${c.ipucu ? `placeholder="${esc(c.ipucu)}"` : ''} ${c.tip === 'number' ? 'inputmode="decimal" data-sayi pattern="[0-9.,]*"' : ''}>`;
  }).join('')}<button type="button" class="satir-sil" data-satir-sil aria-label="Satırı sil">✕</button></div>`;
}
const yazilan = (d) => (typeof d === 'number' ? String(d).replace('.', ',') : d); // sayiOku "1.234"ü bin sayar; kayıtlı sayı virgülle yazılır

// "Satır ekle" ve "satır sil" düğmeleri
export function tabloKur(form, alanlar) {
  form.addEventListener('click', (e) => {
    const ekle = e.target.closest('[data-satir-ekle]'), sil = e.target.closest('[data-satir-sil]');
    if (ekle) {
      const a = alanlar.find((x) => x.ad === ekle.dataset.satirEkle), t = form.querySelector(`[data-tablo="${a.ad}"]`);
      t.insertAdjacentHTML('beforeend', tabloSatiri(a));
      t.lastElementChild.querySelector('input, select').focus();
    } else if (sil) {
      const satir = sil.closest('[data-satir]'), t = satir.parentElement;
      if (t.querySelectorAll('[data-satir]').length > 1) satir.remove();
      else satir.querySelectorAll('input').forEach((g) => { g.value = ''; });
      form.dispatchEvent(new Event('input', { bubbles: true }));
    }
  });
}

export function alanHtml(a, deger) {
  if (a.tip === 'tablo') {
    const satirlar = deger?.length ? deger : a.varsayilan || Array.from({ length: a.satir || 3 }, () => ({}));
    return `<fieldset class="tablo"><legend>${esc(a.etiket)}</legend>
      <div class="tablo-satir tablo-bas" aria-hidden="true" style="grid-template-columns:${a.sutunlar.map((c) => `minmax(0,${c.gen || 1}fr)`).join(' ')} 34px">${a.sutunlar.map((c) => `<span>${esc(c.etiket)}</span>`).join('')}<span></span></div>
      <div data-tablo="${a.ad}">${satirlar.map((s) => tabloSatiri(a, s)).join('')}</div>
      <button type="button" class="dugme ikincil kucuk-dugme" data-satir-ekle="${a.ad}">＋ ${esc(a.ekle || 'Satır ekle')}</button></fieldset>`;
  }
  const val = yazilan(deger ?? (a.tip === 'date' && a.varsayilan === 'bugun' ? bugun() : a.varsayilan) ?? '');
  const zor = a.zorunlu ? 'required' : '';
  const ip = a.ipucu ? `placeholder="${esc(a.ipucu)}"` : '';
  if (a.tip === 'checkbox') {
    return `<label class="onay"><input type="checkbox" name="${a.ad}" ${val ? 'checked' : ''}> ${esc(a.etiket)}</label>`;
  }
  if (a.tip === 'textarea') {
    return `<label>${esc(a.etiket)}<textarea name="${a.ad}" ${ip} ${zor}>${esc(val)}</textarea></label>`;
  }
  if (a.tip === 'select') {
    return `<label>${esc(a.etiket)}<select name="${a.ad}">${a.secenekler.map(([d, ad]) =>
      `<option value="${d}" ${d === val ? 'selected' : ''}>${esc(ad)}</option>`).join('')}</select></label>`;
  }
  const sayi = a.tip === 'number';
  const ek = sayi ? 'inputmode="decimal" data-sayi pattern="[0-9.,]*"' : '';
  return `<label>${esc(a.etiket)}<input type="${sayi ? 'text' : a.tip}" name="${a.ad}" value="${esc(val)}" ${ip} ${zor} ${ek}></label>`;
}

// Dosyayı kullanıcıya verir. Ana ekrana eklenmiş uygulamada (özellikle iPhone) indirme çalışmayabilir: önce paylaş menüsü.
// Kullanıcı vazgeçerse false döner.
export async function dosyaVer(blob, ad, baslik) {
  const uygulamaModu = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const dosya = new File([blob], ad, { type: blob.type.split(';')[0] });
  if (uygulamaModu && navigator.canShare?.({ files: [dosya] })) {
    try { await navigator.share({ files: [dosya], title: baslik }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = ad;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return true;
}

export function bildir(mesaj) {
  let k = document.getElementById('bildirim');
  if (!k) {
    k = document.createElement('div');
    k.id = 'bildirim';
    k.setAttribute('role', 'status');
    k.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:var(--murekkep);color:var(--kagit);padding:.6rem 1rem;border-radius:10px;z-index:9;font-size:.9rem;transition:opacity .3s;max-width:90vw';
    document.body.append(k);
  }
  k.textContent = mesaj;
  k.style.opacity = 1;
  clearTimeout(k._t);
  k._t = setTimeout(() => (k.style.opacity = 0), 2200);
}
