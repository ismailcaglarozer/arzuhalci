// Çizgi ikonlar (24×24). Emoji her telefonda başka göründüğü için hepsi burada, aynı kalemle çizili.
const YOLLAR = {
  // menü
  cuzdan: '<path d="M4 7.5A2.5 2.5 0 0 1 6.500 5H17v3"/><path d="M4 7.500V17a2.500 2.500 0 0 0 2.500 2.500H20V8H6.500"/><circle cx="16.300" cy="13.700" r="1.200"/>',
  hesapla: '<rect x="4" y="3.500" width="16" height="17" rx="2.500"/><path d="M4 9h16M4 14.500h16"/><path d="M8 7.500v3M11 7.500v3M16 13v3M13 13v3M8 13v3"/>',
  arsiv: '<path d="M4 20V5h4v15zM8 20V8h4v12zM12.500 8.600l3.700-1 3.300 11.600-3.700 1z"/>',
  defter: '<path d="M5 20l1-4.500L16.500 5a2 2 0 0 1 2.800 2.800L8.800 18.300z"/><path d="M14.500 7l2.800 2.800"/>',
  ayar: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  ara: '<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5 5"/>',
  // konular
  ev: '<path d="M4 11.500L12 4.500l8 7"/><path d="M6 10v9.500h12V10"/><path d="M10 19.500v-5.500h4v5.500"/>',
  canta: '<rect x="3.500" y="8" width="17" height="11.500" rx="2"/><path d="M9 8V5.500h6V8M3.500 13h17M12 12v2.500"/>',
  gunes: '<circle cx="12" cy="10" r="3.500"/><path d="M12 3v1.500M5.500 10H4M20 10h-1.500M7.300 5.300l1 1M16.700 5.300l-1 1M3.500 17c2 0 2 1.500 4.200 1.500S10 17 12 17s2 1.500 4.300 1.500S18.500 17 20.500 17"/>',
  saat: '<circle cx="12" cy="13" r="7.500"/><path d="M12 8.500V13l3 2M9.500 3h5"/>',
  takvim: '<rect x="4" y="5.500" width="16" height="14.500" rx="2"/><path d="M4 10h16M8.500 3.500v4M15.500 3.500v4"/><path d="M12 13v4M10 15h4"/>',
  hesap: '<path d="M6 3.500h12v17l-2-1.500-2 1.500-2-1.500-2 1.500-2-1.500-2 1.500z"/><path d="M9 8h6M9 11.500h6M9 15h3"/>',
  hedef: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12l7.500-7.500M17 4.500v2.500h2.500"/>',
  sira: '<path d="M7 4v9h9.500M7 13v7M16.500 13v7M7 16.500h9.500M7 8h0"/><path d="M13 9h7v2.500"/>',
  ucak: '<path d="M3.500 13.500l3-.6 4-3.400L5.500 5l2-.8 7.300 3.200 3.500-2.200c1.500-.8 2.900-.2 2.200 1-.5.900-1.500 1.500-2.500 2l-10 5.100-3 .2z"/><path d="M4 19.500h16"/>',
  isik: '<rect x="8" y="3" width="8" height="15" rx="3"/><circle cx="12" cy="6.800" r="1.300"/><circle cx="12" cy="10.500" r="1.300"/><circle cx="12" cy="14.200" r="1.300"/><path d="M12 18v3M5 6.500h3M16 6.500h3M5 11h3M16 11h3"/>',
  torba: '<path d="M5.500 8h13l1 12h-15z"/><path d="M9 10.500V7a3 3 0 0 1 6 0v3.500"/>',
  kutu: '<path d="M4 8.500h16v11H4z"/><path d="M4 8.500L6 4.500h12l2 4M10 12h4"/>',
  araba: '<path d="M4 16.500v-4l2-5.500h12l2 5.500v4z"/><path d="M4.500 12.500h15M6 16.500v2.500M18 16.500v2.500M7.500 14.500h1M15.500 14.500h1"/>',
  borc: '<rect x="3.500" y="6" width="17" height="10" rx="1.500"/><circle cx="12" cy="11" r="2.300"/><path d="M6.500 9v4M17.500 9v4M6 19.500h12"/>',
  dongu: '<path d="M5 11a7 7 0 0 1 12-4.500l2 2M19 13a7 7 0 0 1-12 4.500l-2-2"/><path d="M19 4.500v4h-4M5 19.500v-4h4"/>',
  igne: '<path d="M9 4h6l-1 6 3 3v1.500H7V13l3-3zM12 14.500V20.500"/>',
  kitap: '<path d="M12 6.500C10 5 7 4.500 4 5v13.500c3-.5 6 0 8 1.500 2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500V20"/>',
  film: '<rect x="3.500" y="9" width="17" height="11" rx="1.500"/><path d="M3.500 9l.8-4L20 3.500l.5 4zM8.500 4.600l1.500 3.700M13.500 4.100l1.500 3.700"/>',
  ekran: '<rect x="3.500" y="5" width="17" height="11.500" rx="1.500"/><path d="M8.500 20h7M12 16.500V20"/>',
  belge: '<path d="M6 3.500h8l4 4v13H6z"/><path d="M14 3.500v4h4M9 12h6M9 15.500h6"/>',
  foto: '<path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z"/><circle cx="12" cy="13" r="3.300"/>',
  kilit: '<rect x="5.500" y="10.500" width="13" height="9.500" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',
  telefon: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  bilgi: '<circle cx="12" cy="12" r="8"/><path d="M12 11v5M12 8v.2"/>',
  resim: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 16l4.500-4.500 3.500 3.500 3-3 5 4.500"/><circle cx="15.500" cy="9" r="1.200"/>',
  yildiz: '<path d="M12 4l2.400 5.100 5.600.7-4.100 3.900 1 5.500L12 16.500l-4.900 2.700 1-5.500L4 9.800l5.600-.7z"/>',
};

export const ikon = (ad) => `<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${YOLLAR[ad] || YOLLAR.igne}</svg>`;
