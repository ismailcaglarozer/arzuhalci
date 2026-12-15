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

export function alanHtml(a, deger) {
  const val = deger ?? a.varsayilan ?? '';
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
