// Kütüphane salonu: gerçek 3D sahne (three.js, js/vendor içinde; dışarıdan hiçbir şey yüklenmez).
// Salon bir kez kurulur, ekran değişince saklanır. Yalnız hareket varken çizilir, durunca pil harcamaz.
// Ölçü birimi desimetre: kitap boyu ~2,2, raf aralığı 3,1.
import * as T from './vendor/three.min.js';
import { olculer, renkOku, hareketAz } from './kitap3d.js';

const PX = 0.0135;               // kitap3d'deki piksel ölçüsü → dm
export const RAF_PX = 8.75 / PX; // bir rafa sığan genişlik (kitap3d pikseliyle)
export const AZAMI_SATIR = 7;
const GOZ = 9, DIKME = 0.4, SUTUN = 3.2, ARALIK = 3.1, TABAN = 4, DONEM = SUTUN + 2 * (GOZ + DIKME);
const ALT_RAF = 8, UST_RAF = 7, BALKON = TABAN + ALT_RAF * ARALIK, UST_TABAN = BALKON + 4.2, UST_Z = -5;
const YAZI = '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif';

function zar(tohum) { let a = tohum; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const tuval = (en, boy, ciz) => { const c = document.createElement('canvas'); c.width = en; c.height = boy; ciz(c.getContext('2d'), en, boy); return c; };
function doku(c, tekrar) {
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (tekrar) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...tekrar); }
  return t;
}

// ---- Dokular ----
function ahsap(tohum, koyu, acik) {
  return tuval(512, 512, (g, w, h) => {
    const z = zar(tohum);
    g.fillStyle = koyu; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i += 1) {
      const y = z() * h, a = z();
      g.strokeStyle = a < 0.5 ? acik : '#0d0603'; g.globalAlpha = 0.04 + z() * 0.12; g.lineWidth = 0.5 + z() * 2.2;
      const s = z() * 6.28, b = 2 + z() * 7;
      g.beginPath(); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x / w * 6.283 + s) * b); g.stroke();
    }
    g.globalAlpha = 1;
  });
}
// Bez cilt: ince dokuma ve kenarlarda yıpranma
function bez(g, w, h, renk, tohum) {
  const z = zar(tohum);
  g.fillStyle = renk; g.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 26; i += 1) { g.fillStyle = z() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(z() * w, z() * h, 1 + z() * 3, 1); }
}

// ---- Kitap biçimleri ----
// Yüzleri tek tek ekleyen küçük yapıcı. boya=1 olan yüzler örnek rengini alır, 0 olanlar kendi renginde kalır (sayfa, yaldız, etiket).
function yapici() {
  const p = [], n = [], u = [], c = [], b = [], gruplar = [];
  return {
    yuz(k, nor, { renk = [1, 1, 1], boya = 1, uv = [0, 0, 1, 0, 1, 1, 0, 1] } = {}) {
      for (const i of [0, 1, 2, 0, 2, 3]) { p.push(...k[i]); n.push(...(Array.isArray(nor[0]) ? nor[i] : nor)); u.push(uv[i * 2], uv[i * 2 + 1]); c.push(...renk); b.push(boya); }
    },
    kutu(x0, x1, y0, y1, z0, z1, o) {
      this.yuz([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], o);
      this.yuz([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], o);
      this.yuz([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], o);
      this.yuz([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], o);
      this.yuz([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], o);
      this.yuz([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], o);
    },
    // Yuvarlak sırt: en boyunca 8 dilim
    sirt(en, y0, y1, zOn, kabarik, o = {}) {
      const N = 8, nokta = (i) => { const a = (i / N - 0.5) * 2; return [a * en / 2, zOn - kabarik * a * a * (0.55 + 0.45 * a * a)]; };
      const nor = (i) => { const a = (i / N - 0.5) * 2, e = 2 * kabarik * a * (0.55 + 0.9 * a * a) * 2 / en, l = Math.hypot(e, 1); return [e / l, 0, 1 / l]; };
      for (let i = 0; i < N; i += 1) {
        const [xa, za] = nokta(i), [xb, zb] = nokta(i + 1);
        this.yuz([[xa, y0, za], [xb, y0, zb], [xb, y1, zb], [xa, y1, za]], [nor(i), nor(i + 1), nor(i + 1), nor(i)], { ...o, uv: [i / N, 0, (i + 1) / N, 0, (i + 1) / N, 1, i / N, 1] });
      }
    },
    grup(m) { const bas = gruplar.reduce((t, g) => t + g[1], 0); gruplar.push([bas, p.length / 3 - bas, m]); },
    bitir() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setAttribute('boya', new T.Float32BufferAttribute(b, 1));
      gruplar.forEach((x) => g.addGroup(...x));
      return g;
    },
  };
}
const SAYFA = [0.62, 0.52, 0.36], YALDIZ = [0.75, 0.5, 0.17], ETIKET = [0.78, 0.7, 0.54], MUREKKEP = [0.05, 0.035, 0.025];

// Salonu dolduran ciltler: birim kutu, her örnek kendi boyuna çekilir.
function susKitabi(tur) {
  const k = yapici(), s = { boya: 0 };
  k.kutu(-0.5, -0.42, 0, 1, -0.5, 0.44); k.kutu(0.42, 0.5, 0, 1, -0.5, 0.44);
  k.kutu(-0.42, 0.42, 0.012, 0.975, -0.49, 0.42, { renk: SAYFA, ...s });
  k.sirt(1, 0, 1, 0.5, 0.06);
  const serit = (y, b, renk = YALDIZ) => k.sirt(1.004, y, y + b, 0.504, 0.06, { renk, ...s });
  if (tur === 0) { serit(0.07, 0.008); serit(0.09, 0.004); serit(0.9, 0.004); serit(0.92, 0.008); }
  if (tur === 1) { serit(0.1, 0.006); serit(0.88, 0.006);
    k.yuz([[-0.36, 0.62, 0.512], [0.36, 0.62, 0.512], [0.36, 0.8, 0.512], [-0.36, 0.8, 0.512]], [0, 0, 1], { renk: ETIKET, ...s });
    k.yuz([[-0.07, 0.65, 0.516], [0.07, 0.65, 0.516], [0.07, 0.77, 0.516], [-0.07, 0.77, 0.516]], [0, 0, 1], { renk: MUREKKEP, ...s }); }
  if (tur === 2) { for (const y of [0.08, 0.28, 0.5, 0.72, 0.91]) serit(y, 0.007);
    k.yuz([[-0.08, 0.54, 0.512], [0.08, 0.54, 0.512], [0.08, 0.69, 0.512], [-0.08, 0.69, 0.512]], [0, 0, 1], { renk: YALDIZ, ...s }); }
  return k.bitir();
}
// Örnek rengi yalnız cilde işlesin, sayfaya ve yaldıza değil.
function ciltMalzemesi() {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float boya;')
      .replace('#include <color_vertex>', 'vColor = vec4(color, 1.0);\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= mix(vec3(1.0), instanceColor.rgb, boya);\n#endif');
  };
  return m;
}
const CILTLER = ['#5a1712', '#6f2218', '#7d2b1d', '#23392a', '#2f4a33', '#4d5a35', '#1c2a3f', '#263a52', '#3a2418', '#5b3a20', '#7a5a30', '#8f7a50', '#b3a077', '#c2b28c', '#2a2220', '#3f2a3c', '#57504a'].map((x) => new T.Color(x));

// ---- Kullanıcının kitapları ----
function kitapBicimi(en, boy, derin) {
  const k = yapici(), x = en / 2, t = Math.min(0.035, en * 0.1), z = derin / 2;
  k.sirt(en, 0, boy, z, Math.min(0.07, en * 0.16)); k.grup(0);
  k.yuz([[x, 0, z - 0.06], [x, 0, -z], [x, boy, -z], [x, boy, z - 0.06]], [1, 0, 0]); k.grup(1);
  k.kutu(-x, -x + t, 0, boy, -z, z - 0.06); k.kutu(x - t, x - 0.001, 0, boy, -z, z - 0.06); k.grup(2);
  k.kutu(-x + t, x - t, 0.03, boy - 0.045, -z + 0.04, z - 0.07); k.grup(3);
  return k.bitir();
}
// Seçilen renk deri cilt gibi dursun: biraz koyulaşır, kahveye yaklaşır.
const ciltRengi = (b) => '#' + new T.Color(renkOku(b)).lerp(new T.Color('#2a1408'), 0.3).getHexString();
const sayfaMalz = new T.MeshStandardMaterial({ color: '#cbb78e', roughness: 0.95 });
function sigdir(g, metin, en, boy, azami) {
  let b = azami; g.font = `600 ${b}px ${YAZI}`;
  const satirla = () => { const s = ['']; for (const k of metin.split(/\s+/)) { const a = (s.at(-1) + ' ' + k).trim(); if (g.measureText(a).width <= en || !s.at(-1)) s[s.length - 1] = a; else s.push(k); } return s; };
  let s = satirla();
  while (b > 12 && (s.length * b * 1.15 > boy || s.some((x) => g.measureText(x).width > en))) { b -= 2; g.font = `600 ${b}px ${YAZI}`; s = satirla(); }
  return { satirlar: s, boyut: b };
}
function sirtDokusu(b, en, boy) {
  const h = 512, w = Math.max(48, Math.round(h * en / boy)), altin = '#e3bd6a';
  return doku(tuval(w, h, (g) => {
    if (b.bos) {
      bez(g, w, h, '#e9dfc6', b.bos);
      g.fillStyle = '#b08a45'; g.fillRect(w * 0.3, 40, w * 0.4, 3);
      g.font = `600 ${Math.min(30, w * 0.36)}px ${YAZI}`; g.textAlign = 'center'; g.fillText(String(b.bos).padStart(2, '0'), w / 2, h - 46);
      return;
    }
    bez(g, w, h, ciltRengi(b), b.baslik.length * 31 + 7);
    g.fillStyle = altin;
    for (const [y, k] of [[22, 4], [31, 2], [h - 35, 2], [h - 28, 4]]) g.fillRect(0, y, w, k);
    g.textBaseline = 'middle'; g.save(); g.translate(w / 2, h - 50); g.rotate(-Math.PI / 2);
    const soyad = String(b.yazar || '').split(/\s+/).at(-1);
    const { satirlar, boyut } = sigdir(g, String(b.baslik), soyad ? 290 : 400, w * 0.82, Math.min(46, w * 0.52));
    satirlar.forEach((s, i) => g.fillText(s, 0, (i - (satirlar.length - 1) / 2) * boyut * 1.1));
    if (soyad) { g.font = `italic ${Math.min(26, w * 0.34)}px ${YAZI}`; g.textAlign = 'right'; g.globalAlpha = 0.85; g.fillText(soyad, h - 92, 0, 110); }
    g.restore();
  }));
}
function kapakDokusu(b) {
  return doku(tuval(384, 576, (g, w, h) => {
    const altin = b.bos ? '#a9843f' : '#e8c679';
    bez(g, w, h, b.bos ? '#e9dfc6' : ciltRengi(b), 99);
    g.strokeStyle = altin; g.lineWidth = 3; g.strokeRect(26, 26, w - 52, h - 52); g.lineWidth = 1; g.strokeRect(34, 34, w - 68, h - 68);
    g.fillStyle = altin; g.textBaseline = 'alphabetic';
    if (b.bos) { g.textAlign = 'center'; g.font = `600 64px ${YAZI}`; g.fillText('No. ' + b.bos, w / 2, h / 2); g.font = `italic 26px ${YAZI}`; g.fillText('yeri hazır', w / 2, h / 2 + 44); return; }
    const { satirlar, boyut } = sigdir(g, String(b.baslik), w - 120, 240, 58);
    satirlar.forEach((s, i) => g.fillText(s, 60, 118 + i * boyut * 1.15));
    g.font = `italic 28px ${YAZI}`; g.fillText(String(b.yazar || ''), 60, h - 66, w - 120);
  }));
}

// ---- Salon ----
let S = null; // { r, sahne, kamera, kul, spot, ... } tek kopya

function kur() {
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('WebGL2 yok');
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
  const sahne = new T.Scene(); sahne.background = new T.Color('#070403');
  const kamera = new T.PerspectiveCamera(38, 1, 0.5, 160);

  const maun = ahsap(5, '#3f2616', '#7d4d2b');
  const ah = (tx, ty, o = {}) => { const t = doku(maun, [tx, ty]), b = doku(maun, [tx, ty]); b.colorSpace = T.NoColorSpace; return new T.MeshStandardMaterial({ map: t, bumpMap: b, bumpScale: 1.2, roughness: 0.55, ...o }); };
  const yatay = ah(2, 0.25), panel = ah(1, 1), arka = new T.MeshStandardMaterial({ color: '#0c0604', roughness: 1 });
  const dik = ah(1, 1); dik.map.rotation = dik.bumpMap.rotation = Math.PI / 2; dik.map.repeat.set(3, 0.4); dik.bumpMap.repeat.set(3, 0.4);
  const pirinc = new T.MeshStandardMaterial({ color: '#b8862f', metalness: 0.85, roughness: 0.32, emissive: '#2a1a05' });
  const birim = new T.BoxGeometry(1, 1, 1);
  // Aynı malzemeden kutular tek çağrıda çizilsin diye toplanır.
  const toplu = new Map();
  const kutu = (m, x, y, z, w, h, d, golge = false) => { const a = m.uuid + golge; if (!toplu.has(a)) toplu.set(a, { m, golge, l: [] }); toplu.get(a).l.push([x, y, z, w, h, d]); };

  const donemler = [-2, -1, 0, 1, 2], gozler = [];
  for (const d of donemler) {
    const x0 = d * DONEM;
    gozler.push(x0, x0 + GOZ + DIKME);
    for (const [y0, boy, z] of [[0, BALKON, 0], [BALKON, UST_TABAN + UST_RAF * ARALIK - BALKON + 1, UST_Z]]) {
      // Yivli sütun
      const sx = x0 - GOZ / 2 - DIKME / 2 - SUTUN / 2;
      kutu(dik, sx, y0 + boy / 2, z - 0.9, SUTUN, boy, 2.6);
      for (let i = 0; i < 5; i += 1) kutu(dik, sx - 1 + i * 0.5, y0 + boy / 2 + 1, z + 0.46, 0.26, boy - 7, 0.16);
      kutu(panel, sx, y0 + 1.6, z + 0.5, SUTUN + 0.3, 3.2, 0.5); kutu(panel, sx, y0 + boy - 1.1, z + 0.5, SUTUN + 0.3, 1.4, 0.5);
      // Göz dikmeleri
      for (const dx of [-GOZ / 2 - DIKME / 2, GOZ / 2 + DIKME / 2, GOZ * 1.5 + DIKME * 1.5]) kutu(dik, x0 + dx, y0 + boy / 2, z - 1.15, DIKME, boy, 2.4, d === 0 && z === 0);
    }
  }
  const G = DONEM * 5 + 6, gx = GOZ / 2 - 1.5;
  for (const [n, y0, z] of [[ALT_RAF, TABAN, 0], [UST_RAF, UST_TABAN, UST_Z]]) {
    kutu(arka, gx, y0 + n * ARALIK / 2, z - 2.3, G, n * ARALIK + 8, 0.1);
    for (const x of gozler) for (let i = 0; i <= n; i += 1) kutu(yatay, x, y0 + i * ARALIK - 0.13, z - 1.15, GOZ, 0.26, 2.3, x === 0 && z === 0);
  }
  // Alt dolaplar, kornişler, balkon
  for (const x of gozler) { kutu(panel, x, TABAN / 2, -0.4, GOZ, TABAN, 1.4); for (const s of [-1, 1]) kutu(dik, x + s * 2.2, TABAN / 2, 0.36, 3.7, 2.9, 0.14); }
  for (const [y, h, z] of [[TABAN + 0.02, 0.3, 0.5], [BALKON + 0.5, 1, 0.5], [BALKON + 1.3, 0.6, 1], [BALKON + 1.8, 0.4, 1.7]]) kutu(yatay, gx, y, z - 1.5, G, h, 4);
  kutu(yatay, gx, BALKON + 1.9, -2.5, G, 0.2, 6);
  for (let i = -70; i < 70; i += 1) kutu(dik, i * 0.8 + gx, BALKON + 3.5, 2.9, 0.16, 3, 0.16);
  kutu(yatay, gx, BALKON + 5.1, 2.9, G, 0.32, 0.5); kutu(yatay, gx, BALKON + 2.2, 2.9, G, 0.22, 0.4);
  const tepe = UST_TABAN + UST_RAF * ARALIK; for (const [y, h, z] of [[tepe + 0.5, 1, 0.5], [tepe + 1.5, 1, 1.2], [tepe + 2.6, 1.4, 2]]) kutu(yatay, gx, y, UST_Z + z - 1.5, G, h, 4);
  // Merdiven
  const mx = GOZ + DIKME + 2.2;
  const egik = new T.Group();
  for (const s of [-1, 1]) { const k = new T.Mesh(birim, dik); k.scale.set(0.28, 27, 0.4); k.position.set(s * 1.15, 13.5, 0); egik.add(k); }
  for (let i = 1; i < 18; i += 1) { const k = new T.Mesh(birim, yatay); k.scale.set(2.2, 0.16, 0.36); k.position.set(0, i * 1.5, 0); egik.add(k); }
  egik.position.set(mx, 0, 5.2); egik.rotation.x = -0.18; sahne.add(egik);
  // Zemin
  const zemin = new T.Mesh(new T.PlaneGeometry(G, 90), new T.MeshStandardMaterial({ color: '#140b07', roughness: 0.35 })); zemin.rotation.x = -Math.PI / 2; zemin.position.set(gx, 0, 40); sahne.add(zemin);

  for (const { m, golge, l } of toplu.values()) {
    const im = new T.InstancedMesh(birim, m, l.length), M = new T.Matrix4();
    l.forEach(([x, y, z, w, h, d], i) => im.setMatrixAt(i, M.makeScale(w, h, d).setPosition(x, y, z)));
    im.castShadow = golge; im.receiveShadow = true; im.frustumCulled = false; sahne.add(im);
  }

  // Salonu dolduran ciltler (kullanıcının gözü ayrı tutulur; orası her girişte yeniden dizilir)
  const susGeo = [0, 1, 2].map(susKitabi), ciltM = ciltMalzemesi();
  const z = zar(1907), dolgu = [];
  for (const x of gozler) {
    if (x !== 0) for (let i = 0; i < ALT_RAF; i += 1) rafDoldur(dolgu, x - GOZ / 2, x + GOZ / 2, TABAN + i * ARALIK, 0, z);
    for (let i = 0; i < UST_RAF; i += 1) rafDoldur(dolgu, x - GOZ / 2, x + GOZ / 2, UST_TABAN + i * ARALIK, UST_Z, z);
  }
  ornekle(dolgu, susGeo, ciltM, false).forEach((m) => sahne.add(m));

  masa(sahne, kutuEkle, { yatay: ah(3, 1.2, { roughness: 0.34 }), pirinc, susGeo, ciltM });
  function kutuEkle(m, x, y, zz, w, h, d) { const k = new T.Mesh(birim, m); k.scale.set(w, h, d); k.position.set(x, y, zz); k.receiveShadow = true; sahne.add(k); return k; }

  // Işıklar
  sahne.add(new T.HemisphereLight('#ffd9ae', '#2a1408', 0.5));
  const on = new T.DirectionalLight('#ffc48a', 0.55); on.position.set(-14, 34, 46); sahne.add(on);
  for (const px of [-GOZ / 2 - DIKME / 2 - SUTUN / 2, -GOZ / 2 - DIKME / 2 - SUTUN / 2 + DONEM]) { const a = new T.PointLight('#ffb060', 110, 34, 1.9); a.position.set(px, BALKON - 5, 5); sahne.add(a); }
  const spot = new T.SpotLight('#ffd09a', 430, 40, 0.42, 0.95, 1.9);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0006; spot.shadow.normalBias = 0.02; spot.shadow.radius = 5; spot.shadow.camera.near = 4; spot.shadow.camera.far = 24;
  sahne.add(spot, spot.target);

  const kul = new T.Group(); sahne.add(kul);
  return { r, sahne, kamera, kul, spot, pirinc, susGeo, ciltM, kitaplar: [], ort: 16, yakin: false, satir: 0, kay: 0, tiklama: null };
}

// Bir rafı ciltlerle doldurur: dik duranlar, yaslananlar, yatık yığınlar, boşluklar.
function rafDoldur(l, x0, x1, y, zz, z) {
  let x = x0 + 0.08 + z() * 0.2;
  const ekle = (px, py, w, h, d, don, yat) => l.push({ x: px, y: py, z: zz - 0.28 - d / 2 - z() * 0.12, w, h, d, don, yat, tur: Math.floor(z() * 3), renk: CILTLER[Math.floor(z() * CILTLER.length)], ton: 0.65 + z() * 0.6 });
  while (x < x1 - 0.5) {
    const sec = z();
    if (sec < 0.1 && x < x1 - 2.2) { // yatık yığın
      const n = 2 + Math.floor(z() * 4); let py = y;
      for (let i = 0; i < n; i += 1) { const w = 0.24 + z() * 0.2; ekle(x + 0.95 + z() * 0.1, py, w, 1.6 + z() * 0.3, 1.5, 0, true); py += w; }
      x += 2.15; continue;
    }
    if (sec < 0.17) { x += 0.3 + z() * 0.9; continue; }
    const n = 3 + Math.floor(z() * 9), takim = z() < 0.3, h0 = 1.75 + z() * 0.75, w0 = 0.22 + z() * 0.25, d0 = 1.4 + z() * 0.4;
    const bas = l.length;
    for (let i = 0; i < n; i += 1) {
      const w = takim ? w0 : 0.17 + z() * z() * 0.5 + 0.05, h = takim ? h0 : 1.6 + z() * 0.95;
      if (x + w > x1 - 0.06) return;
      ekle(x + w / 2, y, w, h, takim ? d0 : 1.3 + z() * 0.5, 0, false);
      if (takim && i) Object.assign(l.at(-1), { tur: l[bas].tur, renk: l[bas].renk, ton: l[bas].ton });
      x += w + 0.012;
    }
    if (z() < 0.4 && x < x1 - 1) { const h = 1.7 + z() * 0.5, w = 0.2 + z() * 0.15, a = 0.16 + z() * 0.12; ekle(x + w / 2 + Math.sin(a) * h, y, w, h, 1.45, a, false); x += w + Math.sin(a) * h + 0.1; }
  }
}
function ornekle(l, geo, malz, golge) {
  const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color();
  return geo.map((g, t) => {
    const a = l.filter((k) => k.tur === t), im = new T.InstancedMesh(g, malz, Math.max(1, a.length));
    im.count = a.length;
    a.forEach((k, i) => {
      if (k.yat) { q.setFromEuler(e.set(0, 0, Math.PI / 2)); M.compose(new T.Vector3(k.x + k.h / 2, k.y + k.w / 2, k.z), q, new T.Vector3(k.w, k.h, k.d)); }
      else { q.setFromEuler(e.set(0, 0, k.don)); M.compose(new T.Vector3(k.x, k.y, k.z), q, new T.Vector3(k.w, k.h, k.d)); }
      im.setMatrixAt(i, M); im.setColorAt(i, c.copy(k.renk).multiplyScalar(k.ton));
    });
    im.castShadow = golge; im.receiveShadow = true; im.frustumCulled = false;
    return im;
  });
}

// Ön plandaki çalışma masası: yeşil lamba, kitap yığını, açık defter, çay
function masa(sahne, kutu, { yatay, pirinc, susGeo, ciltM }) {
  const Y = 8.2, Z = 30, lx = -4.2;
  kutu(yatay, 1.5, Y - 0.3, Z, 60, 0.6, 15); kutu(yatay, 1.5, Y - 1.6, Z + 6.8, 58, 2, 0.5);
  kutu(new T.MeshStandardMaterial({ color: '#12291f', roughness: 0.9 }), 3.2, Y + 0.02, Z + 1.2, 9, 0.06, 7.5);
  const koy = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); k.rotation.set(rx, ry, rz); sahne.add(k); return k; };
  // Lamba
  koy(new T.CylinderGeometry(1.15, 1.3, 0.3, 40), pirinc, lx, Y + 0.15, Z); koy(new T.CylinderGeometry(0.75, 1.1, 0.25, 40), pirinc, lx, Y + 0.4, Z);
  koy(new T.CylinderGeometry(0.11, 0.15, 4.4, 16), pirinc, lx, Y + 2.6, Z); koy(new T.SphereGeometry(0.24, 20, 14), pirinc, lx, Y + 1.5, Z);
  koy(new T.CylinderGeometry(0.06, 0.06, 4.6, 10), pirinc, lx, Y + 4.95, Z, 0, 0, Math.PI / 2);
  const cam = new T.MeshStandardMaterial({ color: '#0f6b41', emissive: '#0b7a45', emissiveIntensity: 0.55, roughness: 0.18, side: T.DoubleSide });
  const abajur = new T.CylinderGeometry(1.05, 1.05, 4.4, 40, 1, true, 0, Math.PI); // yarım silindir
  koy(abajur, cam, lx, Y + 4.4, Z, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) koy(new T.CircleGeometry(1.05, 30, 0, Math.PI), cam, lx + s * 2.2, Y + 4.4, Z, 0, Math.PI / 2, 0);
  koy(new T.CylinderGeometry(0.2, 0.2, 3.6, 14), new T.MeshBasicMaterial({ color: '#ffe2a6' }), lx, Y + 4.5, Z, 0, 0, Math.PI / 2);
  const lamba = new T.PointLight('#ffbf70', 130, 26, 1.8); lamba.position.set(lx + 0.6, Y + 3.7, Z + 1.5); sahne.add(lamba);
  // Işık hâlesi
  const hale = new T.Sprite(new T.SpriteMaterial({ map: doku(tuval(128, 128, (g) => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,196,110,.5)'); a.addColorStop(0.4, 'rgba(255,170,80,.14)'); a.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); })), blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
  hale.position.set(lx, Y + 3.6, Z + 1.4); hale.scale.set(15, 11, 1); sahne.add(hale);
  // Kitap yığını
  const z = zar(42), l = []; let py = Y;
  for (const [w, h, r] of [[0.55, 2.9, 0], [0.42, 2.6, 3], [0.5, 2.7, 7], [0.36, 2.3, 12]]) { l.push({ x: 7.4 + z() * 0.3, y: py, z: Z + 0.5 + z() * 0.2, w, h, d: 2, yat: true, tur: Math.floor(z() * 3), renk: CILTLER[r], ton: 1 }); py += w; }
  ornekle(l, susGeo, ciltM, false).forEach((m) => sahne.add(m));
  // Açık defter: iki hafif kıvrık sayfa
  const yazi = doku(tuval(256, 340, (g, w, h) => { g.fillStyle = '#efe3c6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4a3a28'; g.lineWidth = 2; const r = zar(8); for (let y = 44; y < h - 30; y += 17) { g.globalAlpha = 0.55; g.beginPath(); g.moveTo(26, y); g.lineTo(w - 26 - r() * 70, y); g.stroke(); } }));
  for (const s of [-1, 1]) { const g = new T.PlaneGeometry(2.5, 3.4, 10, 1), p = g.attributes.position; for (let i = 0; i < p.count; i += 1) { const u = (p.getX(i) * s + 1.25) / 2.5; p.setZ(i, 0.12 + Math.sin(u * Math.PI) * 0.16); } g.computeVertexNormals(); koy(g, new T.MeshStandardMaterial({ map: yazi, roughness: 0.9 }), 3.4 + s * 1.25, Y + 0.06, Z + 1.2, -Math.PI / 2, 0, 0); }
  // İnce belli çay
  const bel = [[0.02, 0], [0.36, 0.02], [0.4, 0.2], [0.27, 0.62], [0.38, 1.1], [0.42, 1.25]].map((p) => new T.Vector2(...p));
  koy(new T.CylinderGeometry(0.75, 0.6, 0.1, 30), new T.MeshStandardMaterial({ color: '#d8cdb8', roughness: 0.3 }), -0.6, Y + 0.08, Z + 1.6);
  koy(new T.LatheGeometry(bel, 30), new T.MeshStandardMaterial({ color: '#b5360f', emissive: '#5a1403', roughness: 0.12, transparent: true, opacity: 0.88, side: T.DoubleSide }), -0.6, Y + 0.14, Z + 1.6);
}

// ---- Kullanıcının rafı ----
function bosalt(g) {
  g.traverse((n) => {
    if (n.isInstancedMesh) n.dispose(); // biçim ve malzeme salonla ortak
    else if (n.isMesh) { n.geometry.dispose(); [n.material].flat().forEach((m) => { if (m !== sayfaMalz && m !== S.pirinc) { m.map?.dispose(); m.dispose(); } }); }
  });
  g.clear();
}
function rafiDiz({ raflar, yil, plaket }) {
  bosalt(S.kul); S.kitaplar = [];
  const n = raflar.length, ustRaf = Math.min(ALT_RAF - 1, 4 + Math.floor((n - 1) / 2)), z = zar(Number(yil)), sus = [];
  S.satirlar = raflar.map((raf, r) => {
    const y = TABAN + (ustRaf - r) * ARALIK; let x = -GOZ / 2 + 0.12;
    const bas = x;
    for (const b of raf) {
      const o = olculer(b), en = o.kalinlik * PX, boy = o.yukseklik * PX, derin = 1.62;
      const g = new T.Group(), duz = new T.Color(b.bos ? '#d9cdb0' : ciltRengi(b));
      const mat = [new T.MeshStandardMaterial({ map: sirtDokusu(b, en, boy), roughness: 0.62 }), new T.MeshStandardMaterial({ color: duz, roughness: 0.6 }), new T.MeshStandardMaterial({ color: duz, roughness: 0.65 }), sayfaMalz];
      const m = new T.Mesh(kitapBicimi(en, boy, derin), mat); m.castShadow = m.receiveShadow = true; m.userData.b = b;
      g.add(m);
      if (b.durum === 'okuyorum') { const s = new T.Mesh(new T.BoxGeometry(0.08, 0.3, 0.012), new T.MeshStandardMaterial({ color: '#8a1610', roughness: 0.7 })); s.position.set(0, boy + 0.04, derin / 2 - 0.2); g.add(s); }
      const yer = new T.Vector3(x + en / 2, y, -0.2 - derin / 2); g.position.copy(yer); S.kul.add(g);
      S.kitaplar.push({ b, g, m, yer, en, boy, satir: r });
      x += en + 0.035;
    }
    rafDoldur(sus, x + 0.12, GOZ / 2, y, 0, z);
    return { y, bas, son: x };
  });
  for (let i = 0; i < ALT_RAF; i += 1) if (i > ustRaf || i <= ustRaf - n) rafDoldur(sus, -GOZ / 2, GOZ / 2, TABAN + i * ARALIK, 0, z);
  ornekle(sus, S.susGeo, S.ciltM, true).forEach((m) => S.kul.add(m));
  // Pirinç plaket
  const p = new T.Mesh(new T.BoxGeometry(1.9, 0.24, 0.05), new T.MeshStandardMaterial({ metalness: 0.5, roughness: 0.4, map: doku(tuval(512, 64, (g) => { g.fillStyle = '#b98d3c'; g.fillRect(0, 0, 512, 64); g.strokeStyle = '#6b4a14'; g.lineWidth = 3; g.strokeRect(6, 6, 500, 52); g.fillStyle = '#2a1a05'; g.font = `600 36px ${YAZI}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(plaket, 256, 34); })) }));
  p.position.set(-GOZ / 2 + 1.15, S.satirlar[0].y - 0.13, 0.03); S.kul.add(p);
  const orta = (S.satirlar[0].y + S.satirlar.at(-1).y) / 2 + 1.1, sag = Math.max(...S.satirlar.map((s) => s.son)), xo = Math.max(-2.2, (-GOZ / 2 + sag) / 2);
  S.spot.target.position.set(xo, orta, -0.6); S.spot.position.set(xo + 1.2, orta + 7.5, 11.5);
  S.spot.angle = Math.min(0.62, 0.24 + Math.max((sag + GOZ / 2) / 2, n * 1.4) / 15);
}

// ---- Kamera ve çizim ----
const bakis = new T.Vector3();
function kadraj(yakin) {
  const oran = S.kamera.aspect, yt = Math.tan(S.kamera.fov * Math.PI / 360);
  if (!yakin) { const u = Math.max(46 / (2 * yt), 34 / (2 * yt * oran)); return { yer: new T.Vector3(1.6, 19, u), hedef: new T.Vector3(1.6, 16.6, 0) }; }
  const en = Math.min(6.6, 4.4 + Math.max(0, oran - 0.75) * 5), u = en / (2 * yt * oran), s = S.satirlar[S.satir];
  const sinirSol = -GOZ / 2 + en / 2 - 0.45, sinirSag = Math.max(sinirSol, Math.min(GOZ / 2 - en / 2 + 0.45, s.son - en / 2 + 0.6));
  S.kay = Math.max(sinirSol, Math.min(sinirSag, S.kay)); S.enGorunen = en;
  return { yer: new T.Vector3(S.kay, s.y + 1.35, u), hedef: new T.Vector3(S.kay, s.y + 1.05, -0.4) };
}
let hareketler = [], sayac = 0, kirli = false;
const yumusat = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
function ciz(an) {
  sayac = 0;
  if (!S?.r.domElement.isConnected) { hareketler = []; return; }
  hareketler = hareketler.filter((h) => { h.bas ??= an; const t = Math.min(1, Math.max(0, (an - h.bas - h.bekle) / h.sure)); h.adim(h.egri(t)); if (t < 1) return true; h.bitti?.(); return false; });
  // Yavaş cihazda (kare 34 ms'den uzun) çözünürlük düşer, hareket akıcı kalır.
  if (S.sonKare && an - S.sonKare < 400) { S.ort = S.ort * 0.85 + (an - S.sonKare) * 0.15; if (S.ort > 34 && !S.hafif) { S.hafif = true; S.r.setPixelRatio(1); } }
  S.sonKare = hareketler.length ? an : 0;
  if (S.golge) { S.r.shadowMap.needsUpdate = true; S.golge = false; }
  S.kamera.lookAt(bakis); S.r.render(S.sahne, S.kamera); kirli = false;
  if (hareketler.length || kirli) iste();
}
function iste() { kirli = true; if (!sayac) sayac = requestAnimationFrame(ciz); }
function oynat(ad, sure, adim, { bekle = 0, bitti, egri = yumusat } = {}) {
  hareketler = hareketler.filter((h) => h.ad !== ad);
  if (hareketAz()) { adim(1); bitti?.(); } else hareketler.push({ ad, sure, adim, bekle, bitti, egri });
  iste();
}
function kamerayiGotur(sure) {
  const { yer, hedef } = kadraj(S.yakin), y0 = S.kamera.position.clone(), h0 = bakis.clone();
  // Uzaktan bakınca kendi rafı salonda parlasın diye ışık güçlenir.
  const i0 = S.spot.intensity, i1 = S.yakin ? 430 : 900;
  const koy = (t) => { S.kamera.position.lerpVectors(y0, yer, t); bakis.lerpVectors(h0, hedef, t); S.spot.intensity = i0 + (i1 - i0) * t; };
  if (sure) oynat('kamera', sure, koy); else { hareketler = hareketler.filter((h) => h.ad !== 'kamera'); koy(1); iste(); }
}

export function bak(yakin, sure = 1700) { S.yakin = yakin; S.r.domElement.style.cursor = 'pointer'; kamerayiGotur(sure); S.kameraDegisti?.(yakin); }
export function satirGit(yon) { S.satir = Math.max(0, Math.min(S.satirlar.length - 1, S.satir + yon)); kamerayiGotur(600); return S.satir; }

// Kitap raftan çekilir, kapağı döner, sonra sayfası açılır.
function cek(k, bitti) {
  if (!k.kapak) { k.kapak = true; k.m.material[1].color.set('#fff'); k.m.material[1].map = kapakDokusu(k.b); k.m.material[1].needsUpdate = true; }
  const x = S.kamera.position.x, hedef = new T.Vector3(x + (k.yer.x - x) * 0.35, k.yer.y + 0.1, 1.9);
  oynat('cek', 950, (t) => {
    const a = Math.min(1, t * 2), b = Math.max(0, t * 1.6 - 0.6);
    k.g.position.set(k.yer.x + (hedef.x - k.yer.x) * b, k.yer.y + (hedef.y - k.yer.y) * a, k.yer.z + (hedef.z - k.yer.z) * a); k.g.rotation.y = -b * 1.36; S.golge = true;
  }, { bitti: () => setTimeout(bitti, hareketAz() ? 0 : 220) });
}
// Yeni eklenen kitap kapağını gösterip yerine girer.
function yerineGir(k) {
  k.kapak = true; k.m.material[1].color.set('#fff'); k.m.material[1].map = kapakDokusu(k.b); k.m.material[1].needsUpdate = true;
  const bas = new T.Vector3(S.kay, k.yer.y + 0.15, 2.1);
  oynat('gir', 1500, (t) => {
    const b = Math.max(0, 1 - t * 1.7), a = Math.max(0, 1 - Math.max(0, t * 1.9 - 0.9));
    k.g.position.set(k.yer.x + (bas.x - k.yer.x) * b, k.yer.y + (bas.y - k.yer.y) * a, k.yer.z + (bas.z - k.yer.z) * a); k.g.rotation.y = -b * 1.3; S.golge = true;
  }, { bekle: 500 });
}

function boyutla(kutu) {
  const w = kutu.clientWidth, h = kutu.clientHeight; if (!w || !h) return;
  S.r.setPixelRatio(S.hafif ? 1 : Math.min(2, devicePixelRatio)); S.r.setSize(w, h); S.kamera.aspect = w / h; S.kamera.updateProjectionMatrix();
  kamerayiGotur(0);
}

// Parmakla yana kaydırma, dokunma, fareyle üzerine gelme
function dokunmaBagla(c) {
  const isin = new T.Raycaster(), n = new T.Vector2(); let t = null;
  const bul = (e) => { const r = c.getBoundingClientRect(); n.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); isin.setFromCamera(n, S.kamera); const m = isin.intersectObjects(S.kitaplar.map((k) => k.m), false)[0]?.object; return S.kitaplar.find((k) => k.m === m); };
  c.addEventListener('pointerdown', (e) => { t = { x: e.clientX, y: e.clientY, kay: S.kay, oynadi: false }; });
  c.addEventListener('pointermove', (e) => {
    if (t) {
      const dx = e.clientX - t.x; if (Math.abs(dx) > 7 && !t.oynadi) { t.oynadi = true; if (S.yakin) c.setPointerCapture(e.pointerId); }
      if (t.oynadi && S.yakin) { S.kay = t.kay - dx / c.clientWidth * S.enGorunen; kamerayiGotur(0); }
      return;
    }
    if (e.pointerType !== 'mouse' || !S.yakin) return;
    const k = bul(e); c.style.cursor = k ? 'pointer' : 'grab';
    if (k === S.ustunde) return;
    const eski = S.ustunde; S.ustunde = k;
    if (eski) oynat('in' + S.kitaplar.indexOf(eski), 220, (p) => { eski.g.position.z = eski.yer.z + 0.28 * (1 - p); S.golge = true; });
    if (k) oynat('in' + S.kitaplar.indexOf(k), 220, (p) => { k.g.position.z = k.yer.z + 0.28 * p; S.golge = true; });
    S.uzerinde?.(k?.b || null);
  });
  const bitir = () => { t = null; }; c.addEventListener('pointercancel', bitir); c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') bitir(); });
  c.addEventListener('pointerup', (e) => {
    const d = t; t = null; if (!d || d.oynadi || Math.abs(e.clientY - d.y) > 10 || S.mesgul) return;
    if (!S.yakin) { bak(true); return; }
    const k = bul(e); if (k) ac(k);
  });
}
function ac(k) { S.mesgul = true; S.uzerinde?.(k.b); cek(k, () => { S.mesgul = false; if (S.r.domElement.isConnected) S.ac(k.b); }); }

// Sahneyi kutuya yerleştirir. WebGL yoksa hata fırlatır; çağıran düz rafa döner.
export function goster(kutu, { raflar, yil, plaket, yakin, yeniId, ac: acilinca, kameraDegisti, uzerinde }) {
  if (!S) { S = kur(); dokunmaBagla(S.r.domElement); S.r.domElement.setAttribute('aria-hidden', 'true'); S.r.domElement.addEventListener('webglcontextrestored', () => { S.golge = true; iste(); }); }
  Object.assign(S, { ac: acilinca, kameraDegisti, uzerinde, yakin, mesgul: false, ustunde: null, golge: true }); hareketler = [];
  rafiDiz({ raflar, yil, plaket });
  const yeni = S.kitaplar.find((k) => yeniId && k.b.id === yeniId), sira = yeni || S.kitaplar.find((k) => k.b.bos) || S.kitaplar.at(-1);
  S.satir = sira?.satir || 0; S.kay = sira?.yer.x || 0;
  kutu.prepend(S.r.domElement); boyutla(kutu);
  if (yeni && yakin) yerineGir(yeni);
  const g = new ResizeObserver(() => (kutu.isConnected ? boyutla(kutu) : g.disconnect())); g.observe(kutu);
  return S.satirlar.length;
}
// Klavye ve ekran okuyucu listesinden açma; denemelerde kitabın ekrandaki yeri
export function listedenAc(i) { if (S.mesgul) return; const k = S.kitaplar[i]; S.satir = k.satir; S.kay = k.yer.x; bak(true, 500); ac(k); }
export function ekranYeri(i) { const k = S.kitaplar[i], v = new T.Vector3(k.yer.x, k.yer.y + k.boy / 2, 0).project(S.kamera), r = S.r.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }
export const durum = () => ({ yakin: S.yakin, kitap: S.kitaplar.filter((k) => !k.b.bos).length, bos: S.kitaplar.filter((k) => k.b.bos).length, satir: S.satir, kay: S.kay, cagri: S.r.info.render.calls, ucgen: S.r.info.render.triangles, bicim: S.r.info.memory.geometries, doku: S.r.info.memory.textures, hareket: hareketler.length });
