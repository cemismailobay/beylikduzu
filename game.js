// BEYLİKDÜZÜ AÇIK DÜNYA — faz 1: harita, yürüme, araba, FPS/TPS, 4 kişi online
import * as THREE from './lib/three.module.min.js';
import { EffectComposer, RenderPass, OutputPass, ShaderPass, UnrealBloomPass, GTAOPass, RGBELoader, GLTFLoader, SkeletonUtils } from './lib/addons.js';

const $ = id => document.getElementById(id);
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
function showErr(m) { const s = document.querySelector('#menu small'); if (s) s.innerHTML = '<b style="color:#ff8a80">Hata: ' + String(m).slice(0, 160) + '</b>'; const l = $('loading'); if (l && !l.classList.contains('hidden')) { l.classList.add('hidden'); $('menu')?.classList.remove('hidden'); } }
addEventListener('error', e => showErr(e.message || e)); addEventListener('unhandledrejection', e => showErr(e.reason?.message || e.reason));
const IS_TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
// grafik kalitesi: dusuk / orta / yuksek (menüden seçilir)
// ekran kartı: zayıf/entegre kartlarda PC'de de 'orta' ile başla (yüksek ayar bazı PC'lerde oyunu açtırmıyordu)
const GPU = (() => { try { const c = document.createElement('canvas'), g = c.getContext('webgl2') || c.getContext('webgl'); if (!g) return { none: true, name: '' }; const e = g.getExtension('WEBGL_debug_renderer_info'); const name = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); g.getExtension('WEBGL_lose_context')?.loseContext(); return { name: String(name), webgl2: !!c.getContext && g instanceof (window.WebGL2RenderingContext || Object) }; } catch (e) { return { name: '' }; } })();
const WEAK_GPU = /intel|uhd|hd graphics|iris|mali|adreno|powervr|swiftshader|llvmpipe|basic render|microsoft|vega [0-9] |radeon\(tm\) graphics|apple gpu|geforce (gtx? )?\d{3,4}m\b|geforce mx|geforce gt |radeon r[579] m/i.test(GPU.name); /* eski dizüstü kartları (ör. GT 840M) Yüksek'te 16-20 FPS: varsayılan Orta */
const QUAL = ['dusuk', 'orta', 'yuksek'].includes(store.get('bdz_q')) ? store.get('bdz_q') : (IS_TOUCH ? 'orta' : GPU.none ? 'dusuk' : WEAK_GPU || !GPU.webgl2 ? 'orta' : 'yuksek');
const LOW = QUAL === 'dusuk' || (QUAL === 'orta' && (IS_TOUCH || (navigator.hardwareConcurrency || 4) <= 4));
const PBR = QUAL !== 'dusuk', SHADOWS = QUAL === 'yuksek', SMK_LO = QUAL !== 'yuksek'; // SMK_LO: Orta/Düşük'te lastik dumanı az
// oyuncu ayarları (duraklatma menüsünden)
const SET = { amb: +(store.get('bdz_amb') ?? 70), sens: +(store.get('bdz_sens') || 1), vol: +(store.get('bdz_vol') ?? 80), fov: +(store.get('bdz_fov') || 70) }; if (!(SET.vol >= 0)) SET.vol = 80; if (!(SET.amb >= 0)) SET.amb = 70;
const GFX = (() => { let o = {}; try { o = JSON.parse(store.get('bdz_gfx') || '{}') || {}; } catch (e) {} return Object.assign({ res: 100, view: 1, sh: 1, bloom: 1, ao: 1, tone: 1, traf: 1, ped: 1, fps: 0, auto: 1 }, o); })();
if (!store.get('bdz_gfx2')) { if (GFX.res < 100) GFX.res = 100; try { store.set('bdz_gfx', JSON.stringify(GFX)); store.set('bdz_gfx2', '1'); } catch (e) {} } /* bir kerelik: otomatik düşürülüp kaydedilmiş çözünürlüğü geri al */
const PHOTO = { on: false, h: null, frz: 1, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, fov: 60, fil: '', lb: 0, wm: 1, hide: 0, mv: {} };
const VIEW = LOW ? 420 : 750;           // görüş mesafesi (m)
const CHUNK = 250;                       // parça boyutu (m)

// ---------- deterministik rastgele ----------
const hash = (x, z) => { let h = Math.imul((x * 73856093) ^ (z * 19349663), 2654435761); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
let seed = 777; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

// ---------- önemli mekanlar ----------
const LANDMARKS = [
  { id: 'galeri', n: 'Beylikdüzü Oto Galeri', lon: 28.6600, lat: 41.0045, col: '#e65100', m: 'galeri' },
  { id: 'sanayi', n: 'Usta Oto Sanayi', lon: 28.6640, lat: 40.9995, col: '#455a64', m: 'sanayi' },
  { id: 'silah', n: 'Silah Dükkanı', lon: 28.6575, lat: 41.0012, col: '#37474f', m: 'silah' },
  { id: 'kargo', n: 'Kargo Merkezi', lon: 28.6685, lat: 41.0040, col: '#f4b400', m: 'kargo' },
  { id: 'getir', n: 'Getir Moto Kurye', lon: 28.6620, lat: 41.0078, col: '#5d3ebc', m: 'getir' },
  { id: 'perla', n: 'Perlavista AVM', lon: 28.62748, lat: 41.01601, col: '#6a2c91', m: 'perla', spawn: 1 },
  { id: 'mcd', n: "McDonald's Beykent", lon: 28.62711, lat: 41.01697, col: '#d6261c', m: 'mcd' },
  { id: 'gloria', n: "Gloria Jean's Coffees", lon: 28.62597, lat: 41.01642, col: '#5b1f2a', m: 'gloria' }, /* Overture yerler: Gloria Jean's Coffees Beykent, Perlavista'nın hemen batısı */
  { id: 'hastane', n: 'Beylikdüzü Devlet Hastanesi', lon: 28.62451, lat: 41.01481, col: '#c62828', m: 'hastane' },
  { id: 'beykentuni', n: 'Beykent Üniversitesi', lon: 28.62487, lat: 41.01761, col: '#0d3c84', m: 'campus' },
  { id: 'sezen', n: 'Sezen Aksu Parkı', lon: 28.64288, lat: 41.00170, col: '#2e8b3a', m: 'sezen' },
  { id: 'akm', n: 'Atatürk Kültür Merkezi', lon: 28.64201, lat: 41.00202, col: '#b3261e', m: 'akm' },
  { id: 'marmara', n: 'MarmaraPark AVM', lon: 28.65933, lat: 41.00968, col: '#1b5fa8', m: 'marmara' },
  { id: 'bauhaus', n: 'Bauhaus', lon: 28.65703, lat: 41.01145, col: '#d4171e', m: 'bauhaus' },
  { id: 'kofteci', n: 'Köfteci Yusuf Haramidere', lon: 28.67066, lat: 41.00747, col: '#c8102e', m: 'kofteci' },
  { id: 'media', n: 'MediaMarkt', lon: 28.67053, lat: 41.00748, col: '#df0000', m: 'media' },
  { id: 'balik', n: 'Balık Hali', lon: 28.60406, lat: 40.96727, col: '#1565c0', m: 'balik' },
  { id: 'bizimkent', n: 'Bizimkent Sitesi', lon: 28.64187, lat: 41.00994, col: '#00897b', m: 'bizimkent' },
  { id: 'innovia', n: 'Innovia 2', lon: 28.65562, lat: 41.02010, col: '#37474f', m: 'innovia' },
  { id: 'yasam', n: 'Yaşam Vadisi', lon: 28.64270, lat: 40.99459, col: '#43a047', m: 'yasam' },
  { id: 'migros', n: 'Beylikdüzü Migros AVM', lon: 28.65722, lat: 41.00691, col: '#ef7d00', m: 'migros' },
  { id: 'tuyap', n: 'TÜYAP Fuar ve Kongre Merkezi', lon: 28.6238, lat: 41.0252, col: '#1f3a93', m: 'tuyap' },
  { id: 'sahil', n: 'Büyükçekmece Sahili', lon: 28.59763, lat: 41.01262, col: '#0288d1', m: 'sahil' },
  { id: 'gurpinar', n: 'Gürpınar Sahili / Beykent Manzara', lon: 28.59749, lat: 41.00075, col: '#00838f', m: 'sahil2' },
  { id: 'volvo', n: 'Volvo Kavşağı (tahmini)', lon: 28.6765, lat: 41.0045, col: '#455a64', m: 'totem' },
];

// ---------- yardımcılar ----------
let MAP, K, ORIGIN;
const ll2xz = (lon, lat) => [(lon - ORIGIN[0]) * K[0], -(lat - ORIGIN[1]) * K[1]];
const dec = a => { const o = []; let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) { x += a[i]; z += a[i + 1]; o.push([x / 4, z / 4]); } return o; };
const sarea = R => { let a = 0; for (let i = 0, j = R.length - 1; i < R.length; j = i++) a += R[j][0] * R[i][1] - R[i][0] * R[j][1]; return a / 2; };
function pip(x, z, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1]; if (((zi > z) != (zj > z)) && (x < (xj - xi) * (z - zi) / (zj - zi) + xi)) c = !c; } return c; }
const col = c => new THREE.Color(c);
function toast(t, ms = 2200) { const e = $('toast'); e.textContent = String(t).replace(/\p{Extended_Pictographic}\uFE0F?\s*/gu, '').trim().replace(/!+(\s+)(?=\S)/g, '.$1').replace(/!+$/, ''); /* bildirimler sade: emoji ve ünlem tek yerde temizlenir */ e.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.opacity = 0, ms); }
function setLoad(t, p) { $('ltext').textContent = t; $('lbar').style.width = (p * 100) + '%'; }
const sleep = ms => new Promise(r => setTimeout(r, ms));

// ---------- maske (sınır dışı + deniz) ----------
let MASK, MK;
function buildMask() { MK = MAP.mask; MASK = new Uint8Array(MK.w * MK.h); let p = 0; for (let i = 0; i < MK.rle.length; i += 2) { MASK.fill(MK.rle[i], p, p + MK.rle[i + 1]); p += MK.rle[i + 1]; }
  // denizde kıyıdan ~400 m açığa kadar yüzülebilir; ötesi duba hattı ve görünmez duvar (karadan BFS, 8 komşu)
  const W = MK.w, H = MK.h, D = new Int16Array(W * H).fill(-1), q = []; for (let i = 0; i < W * H; i++) if (MASK[i] === 0) { D[i] = 0; q.push(i); }
  const LIM = 50; for (let h = 0; h < q.length; h++) { const i = q[h], d = D[i]; if (d >= LIM) continue; const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (D[j] >= 0 || (MASK[j] !== 3 && MASK[j] !== 2)) continue; D[j] = d + 1; MASK[j] = 2; q.push(j); } }
  for (let i = 0; i < W * H; i++) if (MASK[i] === 2 && D[i] < 0) MASK[i] = 3;
  // kıyı çizgisi yumuşak: su maskesi bulanıklaştırılıp dokuya konur, zemin suyun olduğu yerde kesilir (8 m'lik merdiven görünmez)
  { let A = new Float32Array(W * H), B = new Float32Array(W * H); for (let i = 0; i < W * H; i++) A[i] = MASK[i] >= 2 ? 1 : 0;
    for (let pass = 0; pass < 2; pass++) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let t = 0, n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; t += A[Y * W + X]; n++; } B[y * W + x] = t / n; } [A, B] = [B, A]; }
    const D8 = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) D8[i] = Math.round(A[i] * 255); const tx = new THREE.DataTexture(D8, W, H, THREE.RedFormat, THREE.UnsignedByteType); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
    const G = new THREE.Vector4(MK.x0, MK.z0, 1 / (W * MK.c), 1 / (H * MK.c)); for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (u) { u.uSeaM = { value: tx }; u.uSeaG = { value: G }; } }
    const SC = THREE.ShaderChunk; if (!SC.common.includes('GROUND_SEA')) { SC.common += '\n#ifdef GROUND_SEA\nvarying vec2 vSeaXZ; uniform sampler2D uSeaM; uniform vec4 uSeaG;\n#endif';
      SC.project_vertex += '\n#ifdef GROUND_SEA\nvSeaXZ = (modelMatrix * vec4(transformed, 1.0)).xz;\n#endif';
      SC.clipping_planes_fragment += '\n#ifdef GROUND_SEA\nif (texture2D(uSeaM, (vSeaXZ - uSeaG.xy) * uSeaG.zw).r > 0.5) discard;\n#endif'; } }
  SEA_EDGE.length = 0; for (let i = 0; i < W * H; i++) if (D[i] === LIM) { const x = i % W, y = (i / W) | 0; if ((x * 7 + y * 3) % 5 === 0) SEA_EDGE.push([MK.x0 + (x + 0.5) * MK.c, MK.z0 + (y + 0.5) * MK.c]); } }
const SEA_EDGE = [];
function buildBuoys() { if (!SEA_EDGE.length) return; const pts = []; for (const p of SEA_EDGE) if (!pts.some(o => (o[0] - p[0]) ** 2 + (o[1] - p[1]) ** 2 < 30 * 30)) pts.push(p); // ~30 m arayla dubalar
  const g = mergeColored([[new THREE.SphereGeometry(0.6, 12, 8), '#ff6d00', M4(0, 0.25, 0)], [new THREE.CylinderGeometry(0.06, 0.06, 1.3, 6), '#eeeeee', M4(0, 1.1, 0)], [new THREE.SphereGeometry(0.16, 8, 6), '#ffeb3b', M4(0, 1.8, 0)]]);
  const im = new THREE.InstancedMesh(g, MAT({ vertexColors: true, rough: 0.5 }), pts.length), m = new THREE.Matrix4(); pts.forEach(([x, z], i) => { m.makeTranslation(x, -0.15, z); im.setMatrixAt(i, m); }); im.computeBoundingSphere(); scene.add(im); }
function blocked(x, z) { const i = Math.floor((x - MK.x0) / MK.c), j = Math.floor((z - MK.z0) / MK.c); if (i < 0 || j < 0 || i >= MK.w || j >= MK.h) return 1; return MASK[j * MK.w + i]; }

// ---------- çarpışma ızgarası ----------
const CG = 20; const colGrid = new Map(); let COLY = 0; // çarpışma sorgusundaki varlığın yüksekliği
function addSeg(ax, az, bx, bz) {
  const x0 = Math.floor(Math.min(ax, bx) / CG), x1 = Math.floor(Math.max(ax, bx) / CG), z0 = Math.floor(Math.min(az, bz) / CG), z1 = Math.floor(Math.max(az, bz) / CG);
  const s = [ax, az, bx, bz];
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 100000 + j; let a = colGrid.get(k); if (!a) colGrid.set(k, a = []); a.push(s); }
  return s;
}
function delSeg(s) { const x0 = Math.floor(Math.min(s[0], s[2]) / CG), x1 = Math.floor(Math.max(s[0], s[2]) / CG), z0 = Math.floor(Math.min(s[1], s[3]) / CG), z1 = Math.floor(Math.max(s[1], s[3]) / CG);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const a = colGrid.get(i * 100000 + j); if (a) { const k = a.indexOf(s); if (k >= 0) a.splice(k, 1); } } }
function nearSegs(x, z, r, out) {
  out.length = 0; const x0 = Math.floor((x - r) / CG), x1 = Math.floor((x + r) / CG), z0 = Math.floor((z - r) / CG), z1 = Math.floor((z + r) / CG);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const a = colGrid.get(i * 100000 + j); if (a) for (const s of a) { const h = s.hy; if (h !== undefined) { if (COLY < 200 && (COLY > h + 1.0 || COLY < h - 2.2)) continue; } else if (COLY < -2.5) continue; out.push(s); } } // her bariyer yalnız kendi seviyesindekini tutar: köprüden geçen alttaki E-5 bariyerine, tüneldeki üstteki bina/kaldırıma çarpmaz (eskiden yer seviyesindekiler her yükseklikte geçerliydi: görünmez duvar)
  return out;
}
const _segs = [];
// daireyi duvarlardan dışarı it; çarptıysa true
function collide(p, r) {
  let hit = false; nearSegs(p.x, p.z, r + 1, _segs);
  for (let it = 0; it < 2; it++) for (const s of _segs) {
    const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1;
    let t = ((p.x - s[0]) * dx + (p.z - s[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
    const cx = s[0] + dx * t, cz = s[1] + dz * t, ex = p.x - cx, ez = p.z - cz, d2 = ex * ex + ez * ez;
    if (d2 < r * r) { const d = Math.sqrt(d2) || 0.001; p.x = cx + ex / d * r; p.z = cz + ez / d * r; hit = true; }
  }
  return hit;
}
// 2B ışın — duvara uzaklık (kamera için)
function rayDist(x, z, dx, dz, maxD) {
  nearSegs(x + dx * maxD / 2, z + dz * maxD / 2, maxD / 2 + 2, _segs); let best = maxD;
  for (const s of _segs) {
    const ex = s[2] - s[0], ez = s[3] - s[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue;
    const t = ((s[0] - x) * ez - (s[1] - z) * ex) / den, u = ((s[0] - x) * dz - (s[1] - z) * dx) / den;
    if (t > 0 && t < best && u >= 0 && u <= 1) best = t;
  }
  return best;
}

// ---------- renderer / sahne ----------
const canvas = $('c');
// ---------- ARAZİ: gerçek yükseklik (AWS Terrain Tiles / SRTM, 16 m ızgara, yumuşatılmış). Oyun mantığı (fizik, çarpışma, ağ) düz dünyada kalır;
// çizimde her köşe ekran kartında altındaki arazi kadar yükselir (kameraya göre: kameranın altındaki yükseklik çıkarılır, kamera düz kalır) ----------
const TERR = { on: !/[?&]duz=1/.test(location.search), x0: -6196, z0: -4996, c: 16, w: 690, h: 666, H: null, tex: null, P: new Float32Array(4), G: new Float32Array(4) };
// arazi: 32 m'lik düz üçgen yüzeyler (her hücre (1,0)-(0,1) köşegeniyle ikiye bölünür). Zemin katmanları bu ızgaraya göre kesildiği için yol/kaldırım/çim üst üste tam oturur.
const DBG = /[?&]debug=1/.test(location.search); // geliştirici modu: zemin çakışma bulucu (F8/F9)
const TGS = 32; TERR.nx = Math.floor((TERR.w - 1) / 2); TERR.nz = Math.floor((TERR.h - 1) / 2);
function terrH(x, z) { const H = TERR.H; if (!H) return 0; const W = TERR.w; let fx = (x - TERR.x0) / TGS, fz = (z - TERR.z0) / TGS; const mx = TERR.nx - 0.001, mz = TERR.nz - 0.001; fx = fx < 0 ? 0 : fx > mx ? mx : fx; fz = fz < 0 ? 0 : fz > mz ? mz : fz;
  const i = Math.floor(fx), j = Math.floor(fz), ax = fx - i, az = fz - j, k = j * 2 * W + i * 2; const h00 = H[k], h10 = H[k + 2], h01 = H[k + 2 * W], h11 = H[k + 2 * W + 2];
  return ax + az < 1 ? h00 + ax * (h10 - h00) + az * (h01 - h00) : h11 + (1 - ax) * (h01 - h11) + (1 - az) * (h10 - h11); }
// arazi eğimi (x ve z yönünde metre/metre)
// arazi: bir alanı düzleştir (basket sahası gibi düz olması gereken yerler); dikdörtgen + yumuşak geçiş
function terrFlat(x, z, hx, hz, bl = 40) { const H = TERR.H; if (!H) return; const h0 = terrH(x, z), W = TERR.w;
  const i0 = Math.max(0, Math.floor((x - hx - bl - TERR.x0) / TERR.c)), i1 = Math.min(W - 1, Math.ceil((x + hx + bl - TERR.x0) / TERR.c)), j0 = Math.max(0, Math.floor((z - hz - bl - TERR.z0) / TERR.c)), j1 = Math.min(TERR.h - 1, Math.ceil((z + hz + bl - TERR.z0) / TERR.c));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const px = TERR.x0 + i * TERR.c, pz = TERR.z0 + j * TERR.c, dx = Math.max(0, Math.abs(px - x) - hx), dz = Math.max(0, Math.abs(pz - z) - hz), d = Math.hypot(dx, dz); if (d >= bl) continue;
    const t = d / bl, w = 1 - t * t * (3 - 2 * t); H[j * W + i] = H[j * W + i] * (1 - w) + h0 * w; }
  if (TERR.tex) TERR.tex.needsUpdate = true; }
// görüntü odak yüksekliği: oyuncu (ya da arabası) hep aynı yerde görünür, kamera ona göre kayar (yokuşta titreme olmaz)
function terrFocus() { return !TERR.H || INT ? 0 : window.__top ? terrH(camera.position.x, camera.position.z) : me.car ? terrH(me.car.x, me.car.z) : terrH(me.x, me.z); }
function terrGrad(x, z) { return [(terrH(x + 2, z) - terrH(x - 2, z)) / 4, (terrH(x, z + 2) - terrH(x, z - 2)) / 4]; }
{ const SC = THREE.ShaderChunk, ok = TERR.on;
  if (ok) {
    SC.logdepthbuf_pars_vertex += '\n#define TERR_DECL\nuniform sampler2D uTerr;\nuniform vec4 uTerrG;\nuniform vec4 uTerrP;\nfloat terrDv = 0.0;\nfloat terrH(vec2 xz) { vec2 f = clamp((xz - uTerrG.xy) * uTerrG.z, vec2(0.0), uTerrP.yz - 0.001); vec2 fi = floor(f), a = f - fi; ivec2 t = ivec2(fi) * 2;\nfloat h00 = texelFetch(uTerr, t, 0).r, h10 = texelFetch(uTerr, t + ivec2(2, 0), 0).r, h01 = texelFetch(uTerr, t + ivec2(0, 2), 0).r, h11 = texelFetch(uTerr, t + ivec2(2, 2), 0).r;\nreturn a.x + a.y < 1.0 ? h00 + a.x * (h10 - h00) + a.y * (h01 - h00) : h11 + (1.0 - a.x) * (h01 - h11) + (1.0 - a.y) * (h10 - h11); }\n#ifdef TERR_BASE\nattribute vec3 tb;\n#endif\n';
    SC.project_vertex = SC.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;', '#if defined( TERR_DECL ) && ! defined( NOTERR )\n{ vec4 tw = modelMatrix * mvPosition; vec2 tq = tw.xz;\n#ifdef TERR_BASE\nif ( tb.z > 0.5 ) tq = tb.xy * 0.25;\n#endif\nif ( uTerrP.x > 0.5 && tw.y < 300.0 ) {\n#ifdef TERR_SEA\nterrDv = - uTerrP.w;\n#else\nterrDv = terrH( tq ) - uTerrP.w;\n#endif\n} }\n#endif\nmvPosition = modelViewMatrix * mvPosition;\n#if defined( TERR_DECL ) && ! defined( NOTERR )\nmvPosition.xyz += ( viewMatrix * vec4( 0.0, terrDv, 0.0, 0.0 ) ).xyz;\n#endif');
    SC.worldpos_vertex = SC.worldpos_vertex.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition;\n#if defined( TERR_DECL ) && ! defined( NOTERR )\nworldPosition.y += terrDv;\n#endif');
    const SL = THREE.ShaderLib.sprite; SL.vertexShader = SL.vertexShader.replace('vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );', 'vec4 mvPosition = modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 );\n#ifdef TERR_DECL\n{ vec4 tw = modelMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ); if ( uTerrP.x > 0.5 && tw.y < 300.0 ) mvPosition.xyz += ( viewMatrix * vec4( 0.0, terrH( tw.xz ) - uTerrP.w, 0.0, 0.0 ) ).xyz; }\n#endif');
  } }
// arazi: görüş kesme (frustum culling) nesnelerin araziyle kaydırılmış yerine göre yapılsın; yoksa yokuşta bazı şeyler ekran kenarında kaybolur
{ const _fio = THREE.Frustum.prototype.intersectsObject; let _inW = false; // sadece dünya sahnesindeki nesneler (ekran efektlerinin tam ekran üçgeni değil)
  THREE.Frustum.prototype.intersectsObject = function (o) { let r = o; while (r.parent) r = r.parent; _inW = r.isScene && !!r.userData.world; const v = _fio.call(this, o); _inW = false; return v; };
  const _fis = THREE.Frustum.prototype.intersectsSphere; THREE.Frustum.prototype.intersectsSphere = function (sp) { if (!_inW || !TERR.H || !TERR.P[0] || sp.center.y > 300) return _fis.call(this, sp);
  const c = sp.center, oy = c.y, orr = sp.radius; c.y += terrH(c.x, c.z) - TERR.P[3]; sp.radius = orr * 1.35 + 20; const r = _fis.call(this, sp); c.y = oy; sp.radius = orr; return r; }; }
async function loadTerrain() { if (!TERR.on) return; try {
    const img = new Image(); img.crossOrigin = 'anonymous'; img.src = ASSET('elev.png'); await img.decode(); const W = img.width, H = img.height; if (W !== TERR.w || H !== TERR.h) throw new Error('elev boyutu ' + W + 'x' + H);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, W, H).data;
    const A = new Float32Array(W * H); for (let i = 0; i < W * H; i++) A[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 10;
    const tex = new THREE.DataTexture(A, W, H, THREE.RedFormat, THREE.FloatType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
    TERR.H = A; TERR.tex = tex; TERR.G.set([TERR.x0, TERR.z0, 1 / TGS, 0]); TERR.P.set([1, TERR.nx, TERR.nz, 0]);
    for (const k in THREE.ShaderLib) { const u = THREE.ShaderLib[k].uniforms; if (!u) continue; u.uTerr = { value: tex }; u.uTerrG = { value: TERR.G }; u.uTerrP = { value: TERR.P }; }
  } catch (e) { console.warn('arazi yüklenemedi', e); TERR.H = null; } }
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); /* Düşük'te de MSAA: yüksek dpi telefonda 1x çözünürlük + kenar yumuşatmasız uzaklar tırtıklı/pikselli görünüyordu (karo GPU'da ucuz) */
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); const nq = QUAL === 'yuksek' ? 'orta' : 'dusuk'; store.set('bdz_q', nq); showErr('Ekran kartı bu ayarı kaldıramadı, grafik "' + nq + '" yapıldı. Sayfa yenileniyor…'); setTimeout(() => location.reload(), 2500); });
// bilgisayarda yüksek ayar: 4x MSAA zaten keskin, Windows ölçeklemesi (%125-150) yüzünden 1.5-2 kat fazla piksel çizmeyelim
const BASE_PR = Math.min(devicePixelRatio, QUAL === 'yuksek' ? (IS_TOUCH ? 1.5 : 1) : QUAL === 'orta' ? 1.25 : 1); renderer.setPixelRatio(BASE_PR * GFX.res / 100);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.82;
if (SHADOWS) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
const scene = new THREE.Scene(); scene.userData.world = 1;
/* sahnede ~13 bin nesne var, çoğu gizli (uzak dükkan/arsa grupları, gizli karakter iskeletleri); three.js gizlileri de her karede hesaplıyordu.
   Yalnız ana sahne güncellemesinde gizli alt ağaç atlanır, görünür olunca ilk karede yeniden hesaplanır. Elle çağrılan updateMatrixWorld(true) etkilenmez. */
let _hidSkip = false; const _umw = THREE.Object3D.prototype.updateMatrixWorld;
THREE.Object3D.prototype.updateMatrixWorld = function (force) { if (_hidSkip && (!this.visible || this.userData.lodFreeze)) { this.matrixWorldNeedsUpdate = true; return; } _umw.call(this, force); };
scene.updateMatrixWorld = function (force) { _hidSkip = true; try { _umw.call(this, force); } finally { _hidSkip = false; } };
const SKY = 0xc9dff0; scene.fog = new THREE.Fog(SKY, VIEW * 0.3, VIEW * 1.02);
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.3, VIEW + 400);
const SUN_DIR = new THREE.Vector3(0.555, 0.742, 0.377).normalize(); // HDRI'deki güneşin yönü
/* OSM yaya geçidi (c) ve trafik ışığı (s) noktaları: zebra ve ışık yalnız gerçek yerlerinde */
const XING = { c: new Map(), s: new Map(), st: [], el: [], on: false }, xingNear = (k, x, z, r) => { const i0 = Math.floor((x - r) / 25), i1 = Math.floor((x + r) / 25), j0 = Math.floor((z - r) / 25), j1 = Math.floor((z + r) / 25); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const p of XING[k].get(i * 100000 + j) || []) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < r * r) return true; return false; };
const ASSET = n => (window.__ASSETS && window.__ASSETS[n]) || ('assets/' + n);
// gökyüzü kubbesi (gradyan + güneş parıltısı)
function skyMat() { return new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
  uniforms: { sunDir: { value: SUN_DIR } },
  vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p; }',
  fragmentShader: `varying vec3 vD; uniform vec3 sunDir;
    void main(){ float h = vD.y; vec3 zen = vec3(0.20,0.45,0.80), hor = vec3(0.79,0.87,0.94), gnd = vec3(0.72,0.76,0.78);
      vec3 c = h > 0. ? mix(hor, zen, pow(clamp(h,0.,1.),0.55)) : mix(hor, gnd, clamp(-h*4.,0.,1.));
      float s = max(dot(normalize(vD), sunDir), 0.); c += vec3(1.0,0.85,0.6) * (pow(s, 8.) * 0.25 + pow(s, 600.) * 4.0);
      // hafif bulut bantları
      float cl = sin(vD.x*9.+vD.z*4.)*sin(vD.z*7.-vD.x*3.)*0.5+0.5; c = mix(c, vec3(0.97), smoothstep(0.55,0.95,cl) * smoothstep(0.04,0.25,h) * (1.-smoothstep(0.45,0.8,h)) * 0.45);
      gl_FragColor = vec4(c, 1.0); }` }); }
const sky = new THREE.Mesh(new THREE.SphereGeometry(VIEW + 200, 32, 16), skyMat()); sky.frustumCulled = false; sky.renderOrder = -20; scene.add(sky);
// ortam yansıması (cam, araba boyası, su gökyüzünü yansıtsın)
if (PBR) { const pm = new THREE.PMREMGenerator(renderer); const es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMat())); scene.environment = pm.fromScene(es, 0.02).texture; pm.dispose(); }
const hemi = new THREE.HemisphereLight(0xd8ebff, 0x8a7a60, PBR ? 0.85 : 1.4); scene.add(hemi); let HEMI0 = hemi.intensity;
const sun = new THREE.DirectionalLight(0xfff0d8, PBR ? 2.4 : 1.8); sun.position.copy(SUN_DIR).multiplyScalar(200); scene.add(sun, sun.target);
if (SHADOWS) { sun.castShadow = true; const SM = 2048; sun.shadow.mapSize.set(SM, SM); const sc = sun.shadow.camera; sc.left = sc.bottom = IS_TOUCH ? -70 : -85; sc.right = sc.top = IS_TOUCH ? 70 : 85; renderer.shadowMap.autoUpdate = false; sc.near = 10; sc.far = 450; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; }
function updateSun(x, z) { const st = 0.06; x = Math.round(x / st) * st; z = Math.round(z / st) * st; sun.target.position.set(x, 0, z); sun.position.set(x + SUN_DIR.x * 220, SUN_DIR.y * 220, z + SUN_DIR.z * 220); sky.position.copy(camera.position); }
// gerçek gökyüzü (Poly Haven HDRI, CC0): arka plan + ortam ışığı
new THREE.TextureLoader().load(ASSET('sky.jpg'), t => { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; scene.background = t; sky.visible = false; scene.fog.color.set(0xb9bcc7); });
const hdrURL = async () => { if (window.__ASSETS?.['sky_1k.hdr']) return window.__ASSETS['sky_1k.hdr']; const b64 = (await (await fetch('assets/sky_1k_hdr.txt')).text()).trim(); const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([u])); };
if (PBR) hdrURL().then(url => new RGBELoader().load(url, t => { t.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(renderer); const old = scene.environment; scene.environment = pm.fromEquirectangular(t).texture; old?.dispose?.(); t.dispose(); pm.dispose(); HEMI0 = hemi.intensity = 0.45; TOD.ek = -1; })).catch(e => console.warn('hdr', e));
// son işlem: ortam gölgesi (GTAO), parlama, renk tonu, vinyet
const POST = QUAL === 'yuksek' || (!IS_TOUCH && QUAL === 'orta');
let composer = null, gtao = null, BLOOM = null, TONE = null; const aoCam = new THREE.PerspectiveCamera(70, 1, 0.1, 170);
function syncAoCam() { aoCam.position.copy(camera.position); aoCam.quaternion.copy(camera.quaternion); if (aoCam.fov !== camera.fov || aoCam.aspect !== camera.aspect || aoCam.near !== camera.near) { aoCam.fov = camera.fov; aoCam.aspect = camera.aspect; aoCam.near = camera.near; aoCam.far = 170; aoCam.updateProjectionMatrix(); } aoCam.updateMatrixWorld(); }
/* FPS silah + kollar ayrı sahnede, kendi yakın kırpmasıyla (0,02 m) dünyadan sonra derinlik temizlenip çizilir: kollar kesik görünmez, duvara girmez */
const vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(70, 1, 0.02, 30), vmHemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1), vmSun = new THREE.DirectionalLight(0xffffff, 1); vmScene.add(vmHemi, vmSun, vmSun.target); let VMPASS = null, VMON = false;
function syncVm() { vmHemi.color.copy(hemi.color); vmHemi.groundColor.copy(hemi.groundColor); vmHemi.intensity = hemi.intensity; vmSun.color.copy(sun.color); vmSun.intensity = sun.intensity;
  vmSun.position.copy(sun.position).sub(sun.target.position).normalize().applyQuaternion(camera.quaternion.clone().invert()).multiplyScalar(5); vmScene.environment = scene.environment;
  if (vmCam.fov !== camera.fov || vmCam.aspect !== camera.aspect) { vmCam.fov = camera.fov; vmCam.aspect = camera.aspect; vmCam.updateProjectionMatrix(); } }
if (POST) {
  const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: QUAL === 'yuksek' ? 4 : 2 } /* bilgisayar Orta: efekt yolunda kenar yumuşatma yoktu */);
  composer = new EffectComposer(renderer, rt); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight);
  composer.addPass(new RenderPass(scene, camera));
  // ortam gölgesi: yarım çözünürlük, sadece 170 m içi (uzaktaki binalar ikinci kez çizilmesin)
  if (QUAL === 'yuksek') { gtao = new GTAOPass(scene, aoCam, innerWidth / 2, innerHeight / 2); gtao.blendIntensity = 0.85; gtao.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.5, thickness: 2, scale: 1, samples: 8 }); gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 8 }); composer.addPass(gtao); }
  VMPASS = new RenderPass(vmScene, vmCam); VMPASS.clear = false; VMPASS.enabled = false; { const r0 = VMPASS.render.bind(VMPASS); VMPASS.render = (rr, wb, rb, dt, mk) => { rr.setRenderTarget(rb); rr.state.buffers.depth.setMask(true); rr.clearDepth(); r0(rr, wb, rb, dt, mk); }; } composer.addPass(VMPASS);
  BLOOM = new UnrealBloomPass(new THREE.Vector2(innerWidth / 4, innerHeight / 4), 0.22, 0.55, 0.92); composer.addPass(BLOOM);
  composer.addPass(new OutputPass());
  composer.addPass(TONE = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec3 c = texture2D(tDiffuse, vUv).rgb; float l = dot(c, vec3(0.299,0.587,0.114));
        c = mix(vec3(l), c, 0.92);                 // hafif soluk, PUBG tonu
        c = (c - 0.5) * 1.07 + 0.5;                // kontrast
        c *= vec3(1.03, 1.0, 0.95);                // sıcak ton
        c = mix(c, c * vec3(0.95,1.0,1.06), smoothstep(0.5,0.0,l)); // gölgeler hafif soğuk
        vec2 d = vUv - 0.5; c *= 1.0 - dot(d, d) * 0.55; // vinyet
        gl_FragColor = vec4(clamp(c,0.,1.), 1.0); }` }));
}
// malzeme yardımcıları: kaliteye göre PBR / Lambert, dünya koordinatlı detay dokusu, bina dibi kirliliği
const MAT = (o = {}) => { const r = o.rough ?? 0.85, m = o.metal ?? 0; delete o.rough; delete o.metal; return PBR ? new THREE.MeshStandardMaterial({ roughness: r, metalness: m, ...o }) : new THREE.MeshLambertMaterial(o); };
const DETAIL = (() => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); const im = g.createImageData(N, N); let s = 99;
  const R = () => (s = (s * 16807) % 2147483647) / 2147483647; const v = new Float32Array(N * N);
  for (const [cell, amp] of [[64, 0.45], [16, 0.3], [4, 0.15], [1, 0.1]]) { const G = N / cell, gr = []; for (let i = 0; i < G * G; i++) gr.push(R());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / cell, fy = y / cell, x0 = Math.floor(fx) % G, y0 = Math.floor(fy) % G, x1 = (x0 + 1) % G, y1 = (y0 + 1) % G, tx = fx % 1, ty = fy % 1, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const a = gr[y0 * G + x0] + (gr[y0 * G + x1] - gr[y0 * G + x0]) * sx, b = gr[y1 * G + x0] + (gr[y1 * G + x1] - gr[y1 * G + x0]) * sx; v[y * N + x] += (a + (b - a) * sy) * amp; } }
  for (let i = 0; i < N * N; i++) { const k = Math.max(0, Math.min(255, v[i] * 255)); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = k; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; })();
function worldDetail(mat, { ground = 0.0, grime = 0.0, tag = '' } = {}) {
  mat.onBeforeCompile = sh => { sh.uniforms.detTex = { value: DETAIL }; if (tag) { Object.assign(sh.uniforms, HOLEU); sh.fragmentShader = '#define HOLES\nuniform sampler2D uHoleT; uniform vec4 uHB[32]; uniform int uHN;\n' + sh.fragmentShader; }
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform sampler2D detTex;\n#ifndef HOLE_KEEP\n#define HOLE_KEEP false\n#endif').replace('#include <color_fragment>', `#include <color_fragment>
      #ifdef HOLES
      if (uHN > 0 && vWP.y > -0.45 && vWP.y < 0.125 && !(HOLE_KEEP)) { for (int i = 0; i < 32; i++) { if (i >= uHN) break; vec4 b = uHB[i]; vec2 q = (vWP.xz - b.xy) / b.z;
        if (q.x >= 0.0 && q.y >= 0.0 && q.x < 1.0 && q.y < 1.0) { vec2 t = (vec2(mod(b.w, 8.0), floor(b.w / 8.0)) + q) / 8.0; if (texture2D(uHoleT, t).r > 0.5) discard; } } }
      #endif
      { float up = smoothstep(0.6, 0.9, abs(vWN.y));
        float d1 = texture2D(detTex, vWP.xz * 0.11).r, d2 = texture2D(detTex, vWP.xz * 0.013).r, d3 = texture2D(detTex, (vWP.xy + vWP.zy) * 0.08).r;
        float gd = mix(d3, d1 * 0.6 + d2 * 0.4, up);
        diffuseColor.rgb *= mix(1.0, 0.72 + gd * 0.56, ${ground.toFixed(2)});
        diffuseColor.rgb *= mix(1.0, mix(0.62, 1.0, smoothstep(0.0, 3.0, vWP.y)) * (0.9 + d3 * 0.2), ${grime.toFixed(2)} * (1.0 - up)); }`); };
  mat.customProgramCacheKey = () => 'wd' + ground + '_' + grime + tag; return mat; }function fitView() { renderer.setSize(innerWidth, innerHeight); if (composer) { composer.setSize(innerWidth, innerHeight); gtao?.setSize(innerWidth * renderer.getPixelRatio() / 2, innerHeight * renderer.getPixelRatio() / 2); } camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 82 : SET.fov; camera.updateProjectionMatrix(); const mmS = innerWidth < innerHeight ? 110 : 150; const mmc = $('minimap'); if (mmc.width !== mmS) { mmc.width = mmc.height = mmS; } }
addEventListener('resize', fitView); addEventListener('orientationchange', () => setTimeout(fitView, 300));

// pencere dokuları (128px, cam kısmı parlak → pürüzlülük haritası otomatik)
function texPair(draw) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.scale(2, 2); draw(g);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const r = document.createElement('canvas'); r.width = r.height = 128; const rg = r.getContext('2d'); const src = g.getImageData(0, 0, 128, 128), out = rg.createImageData(128, 128);
  for (let i = 0; i < src.data.length; i += 4) { const R = src.data[i], G = src.data[i + 1], B = src.data[i + 2]; const glass = B > R + 18 && B > 60; const v = glass ? 28 : 235; out.data[i] = out.data[i + 1] = out.data[i + 2] = v; out.data[i + 3] = 255; }
  rg.putImageData(out, 0, 0); const rt = new THREE.CanvasTexture(r); rt.wrapS = rt.wrapT = THREE.RepeatWrapping; rt.anisotropy = 8;
  return [t, rt]; }
const glassGrad = (g, y0, y1, a = '#3d5a78', b = '#9fc0da') => { const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, a); gr.addColorStop(0.55, b); gr.addColorStop(1, a); return gr; };
const WINP = texPair(g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#d8d8d8'; g.fillRect(12, 12, 40, 34); // pervaz
  g.fillStyle = glassGrad(g, 14, 44); g.fillRect(14, 14, 17, 30); g.fillRect(33, 14, 17, 30);
  g.fillStyle = '#f0f0f0'; g.fillRect(31, 14, 2, 30); g.fillStyle = '#bdbdbd'; g.fillRect(10, 46, 44, 3); g.fillStyle = '#00000014'; g.fillRect(10, 49, 44, 2); });
const WIN = WINP[0];
const WINP2 = texPair(g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = glassGrad(g, 16, 46, '#365775', '#a8c6dc'); g.fillRect(0, 16, 64, 30); g.fillStyle = '#e8e8e8'; for (const x of [0, 21, 42]) g.fillRect(x, 16, 2, 30);
  g.fillStyle = '#cfcfcf'; g.fillRect(0, 46, 64, 4); g.fillStyle = '#00000018'; g.fillRect(0, 50, 64, 2); });
const WINP3 = texPair(g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#c9c4bb'; g.fillRect(6, 8, 52, 46); g.fillStyle = glassGrad(g, 12, 46, '#3f5870', '#8fa9c0'); g.fillRect(12, 12, 18, 34); g.fillRect(34, 12, 18, 22);
  g.fillStyle = '#f4f4f4'; g.fillRect(4, 38, 56, 3); g.fillRect(4, 52, 56, 4); for (let x = 6; x < 60; x += 6) g.fillRect(x, 40, 2, 13); });
const wallMat = P => worldDetail(MAT({ map: P[0], roughnessMap: PBR ? P[1] : null, vertexColors: true, rough: 1, metal: 0.05 }), { grime: 1, tag: 'w' });
const matWall = wallMat(WINP), matWall1 = wallMat(WINP2), matWall2 = wallMat(WINP3);
for (const m of [matWall, matWall1, matWall2]) m.defines = Object.assign(m.defines || {}, { TERR_BASE: '' });
// zemin dokuları (ambientCG, CC0): asfalt, parke taşı, meydan, çim, toprak, beton → 2B doku dizisi
let SURF = 0; const S_ASF = 1, S_PAV = 2, S_PLZ = 3, S_GRS = 4, S_GND = 5, S_CON = 6;
const GL_ = ['asphalt', 'paving', 'plaza', 'grass', 'ground', 'concrete'], GSC = [0.22, 0.72, 0.42, 0.3, 0.16, 0.22]; // kaldırım parkesi: gerçek boy (~24x12 cm), uzaktan karıncalanmasın
const GS = IS_TOUCH ? 512 : 1024;
/* orta/düşük: zemin dokusu tek okuma (tekrar kırıcı ikinci döndürülmüş okuma ve yakın mikro detay yok), az anizotropi. Zayıf kartta zemin pikselleri karenin en pahalı kısmıydı */
const GLITE = QUAL !== 'yuksek';
const GU = { gCol: { value: null }, gNor: { value: null }, gOn: { value: 0 }, uWet: { value: 0 } };
async function loadGround() { if (!PBR) return;
  const N = GL_.length, col = new Uint8Array(GS * GS * 4 * N), nor = new Uint8Array(GS * GS * 4 * N); const cv = document.createElement('canvas'); cv.width = cv.height = GS; const cx = cv.getContext('2d', { willReadFrequently: true });
  const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
  const px = async src => { cx.clearRect(0, 0, GS, GS); cx.drawImage(await img(src), 0, 0, GS, GS); return cx.getImageData(0, 0, GS, GS).data; };
  for (let l = 0; l < N; l++) { const n = GL_[l]; const [c, r, m] = await Promise.all([px(ASSET('ground/' + n + '_c.jpg')), px(ASSET('ground/' + n + '_r.jpg')), px(ASSET('ground/' + n + '_n.jpg'))]);
    const o = l * GS * GS * 4; for (let i = 0; i < GS * GS * 4; i += 4) { col[o + i] = c[i]; col[o + i + 1] = c[i + 1]; col[o + i + 2] = c[i + 2]; col[o + i + 3] = r[i]; nor[o + i] = m[i]; nor[o + i + 1] = m[i + 1]; nor[o + i + 2] = m[i + 2]; nor[o + i + 3] = 255; } }
  const mk = d => { const t = new THREE.DataArrayTexture(d, GS, GS, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = GLITE ? 2 : 8; t.needsUpdate = true; return t; };
  GU.gCol.value = mk(col); GU.gNor.value = mk(nor); GU.gOn.value = 1; }
/* düşük kalitede doku yok ama asfaltın (surf 1) tünel deliğinde silinmemesi yine lazım (eskiden rampada yol kayboluyor, gökyüzü görünüyordu) */
function groundTex(mat) { if (!PBR) { const prev0 = mat.onBeforeCompile; mat.onBeforeCompile = sh => { prev0(sh);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float surf; varying float vSurf;').replace('#include <project_vertex>', '#include <project_vertex>\nvSurf = surf;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n#define HOLE_KEEP (abs(vSurf - 1.0) < 0.5)\nvarying float vSurf;'); }; return mat; }
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = sh => { prev(sh); Object.assign(sh.uniforms, GU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float surf; varying float vSurf;').replace('#include <project_vertex>', '#include <project_vertex>\nvSurf = surf;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      #define HOLE_KEEP (abs(vSurf - 1.0) < 0.5)
      precision highp sampler2DArray; uniform sampler2DArray gCol; uniform sampler2DArray gNor; uniform float gOn; uniform float uWet; varying float vSurf; float gR = -1.0; vec3 gN = vec3(0.0, 0.0, 1.0); float gSid = -1.0;
      const float GSC[6] = float[6](${GSC.map(v => v.toFixed(3)).join(',')});`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      gSid = (gOn > 0.5) ? floor(vSurf + 0.5) - 1.0 : -1.0;
      if (gSid >= 0.0) { int li = int(gSid); vec2 uv = vWP.xz * GSC[li]; float m = texture2D(detTex, vWP.xz * 0.0045).r; float k = smoothstep(0.38, 0.62, m);
        #ifdef GLITE
        vec4 c = texture(gCol, vec3(uv, gSid)); vec3 n1 = texture(gNor, vec3(uv, gSid)).xyz * 2.0 - 1.0, n2 = n1; k = 0.0;
        #else
        vec2 uv2 = vec2(uv.y, -uv.x) * 0.83 + 0.41;
        vec4 c = mix(texture(gCol, vec3(uv, gSid)), texture(gCol, vec3(uv2, gSid)), k); vec3 n1 = texture(gNor, vec3(uv, gSid)).xyz * 2.0 - 1.0; vec3 n2 = texture(gNor, vec3(uv2, gSid)).xyz * 2.0 - 1.0; n2.xy = vec2(n2.y, -n2.x);
        #endif
        float mac = 0.88 + 0.24 * texture2D(detTex, vWP.xz * 0.021).r;
        /* yakında mikro detay (aynı dokunun 3.7 kat küçüğü), uzakta tekrar kırıcı lekeler, normal uzakta yumuşar (karıncalanma olmasın) */
        float gD = length(vWP.xz - cameraPosition.xz), nearF = 1.0 - smoothstep(8.0, 42.0, gD); 
        #ifdef GLITE
        float dl = 0.45;
        #else
        float dl = dot(texture(gCol, vec3(uv * 3.7 + 0.37, gSid)).rgb, vec3(0.333));
        #endif
        
        vec3 base = pow(c.rgb, vec3(2.2)) * (1.0 + (dl - 0.45) * 0.55 * nearF); float pn = texture2D(detTex, vWP.xz * 0.0085 + 0.31).r, pn2 = texture2D(detTex, vWP.xz * 0.047 + 0.7).r;
        if (li == 3) { base = mix(base, base * vec3(1.22, 1.06, 0.58), smoothstep(0.56, 0.82, pn) * 0.5); base = mix(base, base * vec3(0.78, 0.96, 0.72), smoothstep(0.36, 0.14, pn) * 0.35); base *= 0.92 + 0.16 * pn2; }
        else if (li == 0) { base *= 0.9 + 0.18 * smoothstep(0.3, 0.72, pn) + 0.06 * (pn2 - 0.5); }
        else if (li == 4) { base *= mix(1.0, 0.74, smoothstep(0.6, 0.86, pn)); base *= 0.94 + 0.12 * pn2; }
        else { base *= 0.95 + 0.1 * pn2; base = mix(base, base * vec3(0.92, 0.9, 0.84), smoothstep(0.62, 0.85, pn) * 0.4); }
        diffuseColor.rgb = base * vColor * mac * (1.0 - 0.32 * uWet * (li == 3 || li == 4 ? 0.5 : 1.0)); gR = c.a; gN = normalize(mix(n1, n2, k)); gN = normalize(mix(vec3(0.0, 0.0, 1.0), gN, 0.4 + 0.6 * (1.0 - smoothstep(30.0, 130.0, gD)))); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (gSid >= 0.0) roughnessFactor = mix(clamp(0.66 + gR * 0.38, 0.66, 1.0), 0.16, uWet * (gSid > 2.5 && gSid < 4.5 ? 0.3 : 1.0));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif (gSid >= 0.0 && vWN.y > 0.6) { vec3 wn = normalize(vec3(gN.x, gN.z, -gN.y)); normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz); }'); };
  if (GLITE) mat.defines = Object.assign(mat.defines || {}, { GLITE: '' }); mat.customProgramCacheKey = () => 'groundTex'; return mat; }
const cx2 = m => { const p = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { p.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef CX2\nvColor.xyz *= 2.0;\n#endif'); }; m.defines = Object.assign(m.defines || {}, { CX2: '' }); return m; };
const matFlat = groundTex(worldDetail(MAT({ vertexColors: true, rough: 0.92 }), { ground: 1, grime: 0.5, tag: 'f' })); matFlat.defines = Object.assign(matFlat.defines || {}, { TERR_BASE: '' }); cx2(matFlat);
// yol çizgisi / zebra / yama katmanı: aynı düzlemde ama polygonOffset ile hep üstte (uzakta titreme yok)
const matDecal = groundTex(worldDetail(MAT({ vertexColors: true, rough: 0.92 }), { ground: 1, grime: 0.5, tag: 'f' })); matDecal.defines = Object.assign(matDecal.defines || {}, { TERR_BASE: '' }); cx2(matDecal); Object.assign(matDecal, { polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -16 }); /* eğime bağlı kaydırma (factor) yatık bakışta 11 cm üstteki kaldırım/parkeyi deliyordu; sabit kaydırma yetiyor */
// deniz yüzeyi: döşenebilir dalga yükseklik alanı (tam sayı frekanslı sinüsler) → normal dokusu; gölgelendiricide iki ölçekte zıt yönlere kayar
function seaMat() { const N = 256, H = new Float32Array(N * N); let sd = 9; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let w = 0; w < 28; w++) { const kx = Math.round((r() * 2 - 1) * (2 + w * 0.6)) || 1, kz = Math.round((r() * 2 - 1) * (1 + w * 0.3)), a = 1 / Math.hypot(kx, kz) ** 1.2, ph = r() * 6.283;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) H[y * N + x] += a * Math.sin(6.2832 * (kx * x + kz * y) / N + ph); }
  const D = new Uint8Array(N * N * 4); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], dz = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x], l = Math.hypot(dx * 6, dz * 6, 1), i = (y * N + x) * 4;
    D[i] = 128 - dx * 6 / l * 127; D[i + 1] = 128 - dz * 6 / l * 127; D[i + 2] = 128 + 127 / l; D[i + 3] = 255; }
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(40000 / 22, 40000 / 22); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ color: 0x0f4a68, roughness: 0.14, metalness: 0, normalMap: t, normalScale: new THREE.Vector2(0.55, 0.55), envMapIntensity: 1.15, depthWrite: !!TERR.H }), T = { value: 0 };
  m.onBeforeCompile = sh => { sh.uniforms.uSeaT = T; sh.fragmentShader = 'uniform float uSeaT;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', '#ifdef USE_NORMALMAP_TANGENTSPACE\nvec3 mapN = texture2D( normalMap, vNormalMapUv + uSeaT * vec2( 0.011, 0.006 ) ).xyz + texture2D( normalMap, vNormalMapUv * 0.41 + uSeaT * vec2( -0.0045, 0.0085 ) ).xyz - 1.0;\nmapN.xy *= normalScale; normal = normalize( tbn * mapN );\n#endif'); };
  m.userData.tick = () => { T.value = performance.now() / 1000; }; return m; }
const matWater = PBR ? new THREE.MeshStandardMaterial({ color: 0x1f5f8a, roughness: 0.08, metalness: 0.35 }) : new THREE.MeshPhongMaterial({ color: 0x2f7fb5, shininess: 30, specular: 0x335566 });

// ---------- parça (chunk) geometri birikimi ----------
const chunks = new Map();
// büyüyen Float32 dizisi: JS sayı dizisinin yarı belleği (telefonda harita kurulurken bellek taşıp sayfa yeniden yükleniyordu)
class GA { constructor(T = Float32Array, k = 1) { this.T = T; this.k = k; this.a = new T(192); this.length = 0; }
  push() { const k = arguments.length; if (this.length + k > this.a.length) { const b = new this.T(Math.max(Math.ceil(this.a.length * 1.5), this.length + k)); b.set(this.a); this.a = b; }
    if (this.k === 1) for (let i = 0; i < k; i++) this.a[this.length++] = arguments[i]; else for (let i = 0; i < k; i++) this.a[this.length++] = Math.round(arguments[i] * this.k); return this.length; }
  arr() { return this.a.slice(0, this.length); }
  attr(n) { return new THREE.BufferAttribute(this.arr(), n, this.k !== 1); } }
const gaL = (o, keys) => { for (const k of keys) o[k] = new GA(); return o; };
/* zemin/çizgi katmanı: normal Int8, renk Uint8 (0..2 aralığı, gölgelendiricide x2), yüzey Uint8 → köşe başına 52 yerine 32 bayt */
const gaF = () => ({ p: new GA(), n: new GA(Int8Array, 127), c: new GA(Uint8ClampedArray, 127.5), s: new GA(Uint8Array) });
function chunk(x, z) {
  const k = Math.floor(x / CHUNK) + ',' + Math.floor(z / CHUNK); let c = chunks.get(k);
  if (!c) chunks.set(k, c = { cx: (Math.floor(x / CHUNK) + .5) * CHUNK, cz: (Math.floor(z / CHUNK) + .5) * CHUNK, w: gaL({}, 'pnuc'), w1: gaL({}, 'pnuc'), w2: gaL({}, 'pnuc'), f: gaF(), d: gaF(), wa: Object.assign(gaL({}, 'p'), { cut: 1 }), group: null }); // cut: su da arazi ızgarasına kesilir (yoksa çimin altına girip çıkıyordu)
  return c;
}
function triUp(A, ax, az, bx, bz, cx, cz, y, r, g, b) {
  if (TERR.H && (A.c || A.cut) && y < 0.3) { // araziye otursun diye zemin üçgenlerini 32 m'lik yüzey ızgarasına göre kes
    const fx = [(ax - TERR.x0) / TGS, (bx - TERR.x0) / TGS, (cx - TERR.x0) / TGS], fz = [(az - TERR.z0) / TGS, (bz - TERR.z0) / TGS, (cz - TERR.z0) / TGS];
    const i0 = Math.floor(Math.min(...fx)), i1 = Math.floor(Math.max(...fx) - 1e-9), j0 = Math.floor(Math.min(...fz)), j1 = Math.floor(Math.max(...fz) - 1e-9);
    const one = i0 >= i1 && j0 >= j1 && (() => { let lo = 0, hi = 0; for (let k = 0; k < 3; k++) { const d = fx[k] - i0 + fz[k] - j0 - 1; if (d < -1e-9) lo++; else if (d > 1e-9) hi++; } return !(lo && hi); })();
    if (!one) { for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { let P = [[fx[0], fz[0]], [fx[1], fz[1]], [fx[2], fz[2]]];
        P = clipH(P, q => q[0] - i); P = clipH(P, q => i + 1 - q[0]); P = clipH(P, q => q[1] - j); P = clipH(P, q => j + 1 - q[1]); if (P.length < 3) continue;
        for (const sg of [1, -1]) { const Q = clipH(P, q => sg * (1 - (q[0] - i) - (q[1] - j))); if (Q.length < 3) continue;
          for (let k = 1; k + 1 < Q.length; k++) triEmit(A, TERR.x0 + Q[0][0] * TGS, TERR.z0 + Q[0][1] * TGS, TERR.x0 + Q[k][0] * TGS, TERR.z0 + Q[k][1] * TGS, TERR.x0 + Q[k + 1][0] * TGS, TERR.z0 + Q[k + 1][1] * TGS, y, r, g, b); } }
      return; } }
  triEmit(A, ax, az, bx, bz, cx, cz, y, r, g, b); }
// arazi zemini: yüzey ızgarasıyla birebir aynı üçgenler
function terrGroundGeo(xa, xb, za, zb) { const i0 = Math.floor((xa - TERR.x0) / TGS), i1 = Math.ceil((xb - TERR.x0) / TGS), j0 = Math.floor((za - TERR.z0) / TGS), j1 = Math.ceil((zb - TERR.z0) / TGS);
  const nx = i1 - i0 + 1, nz = j1 - j0 + 1, P = new Float32Array(nx * nz * 3), N = new Float32Array(nx * nz * 3), U = new Float32Array(nx * nz * 2), I = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const v = j * nx + i; P[v * 3] = TERR.x0 + (i0 + i) * TGS; P[v * 3 + 2] = TERR.z0 + (j0 + j) * TGS; N[v * 3 + 1] = 1; U[v * 2] = i / (nx - 1); U[v * 2 + 1] = 1 - j / (nz - 1);
    if (i < nx - 1 && j < nz - 1) { const a = v, b = v + 1, c = v + nx, d = v + nx + 1; const x0 = P[v * 3], z0 = P[v * 3 + 2]; if (Math.max(terrH(x0 + 1, z0 + 1), terrH(x0 + TGS - 1, z0 + 1), terrH(x0 + 1, z0 + TGS - 1), terrH(x0 + TGS - 1, z0 + TGS - 1)) < 0.05 && [[1, 1], [TGS - 1, 1], [1, TGS - 1], [TGS - 1, TGS - 1], [TGS / 2, TGS / 2]].every(([a, b]) => blocked(x0 + a, z0 + b) >= 2)) continue; I.push(a, c, b, d, b, c); } } // denizde zemin yok
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere(); return g; }
function clipH(P, f) { const out = []; for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], da = f(a), db = f(b); if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out; }
function triEmit(A, ax, az, bx, bz, cx, cz, y, r, g, b) {
  const cr = (bz - az) * (cx - ax) - (bx - ax) * (cz - az); // >0 → yukarı
  if (cr > 0) { A.p.push(ax, y, az, bx, y, bz, cx, y, cz); } else { A.p.push(ax, y, az, cx, y, cz, bx, y, bz); }
  if (A.s) A.s.push(SURF, SURF, SURF);
  if (A.n) A.n.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
  if (A.c) A.c.push(r, g, b, r, g, b, r, g, b);
  if (DBG) dbgTag(A);
}
/* ?debug=1: her zemin üçgenine onu çizen kod satırları etiketlenir (bulucu çakışan iki parçanın kaynağını gösterir) */
const DTAG = { ids: new Map(), names: [] };
function dbgTag(A) { if (!A.t) A.t = new GA(Uint16Array); const st = new Error().stack.split('\n').slice(3, 7).map(l => { const m = l.match(/at (?:(\S+) \()?.*:(\d+):\d+\)?\s*$/); return m ? (m[1] || '?') + ':' + m[2] : ''; }).join(' < ');
  let id = DTAG.ids.get(st); if (id === undefined) { id = DTAG.names.length; DTAG.names.push(st); DTAG.ids.set(st, id); } dbgPad(A, A.p.length / 3 - 3); A.t.push(id, id, id); }
function dbgPad(A, n) { if (A.t) while (A.t.length < n) A.t.push(65534); } // etiketsiz eklenen köşeler: hizayı korur
function polyFlat(A, R, y, color, holes = []) {
  const V = r => { const p = r.map(v => new THREE.Vector2(v[0], v[1])); if (p.length > 2 && p[0].equals(p[p.length - 1])) p.pop(); return p; };
  const pts = V(R); if (pts.length < 3) return; const hs = holes.map(V).filter(h => h.length > 2);
  let tris; try { tris = THREE.ShapeUtils.triangulateShape(pts, hs); } catch (e) { return; }
  const all = pts.concat(...hs);
  for (const t of tris) { const a = all[t[0]], b = all[t[1]], c = all[t[2]]; triUp(A, a.x, a.y, b.x, b.y, c.x, c.y, y, color.r, color.g, color.b); }
}
// bina içi testi
const BG = 40, bGrid = new Map();
function addBuildingPoly(R) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of R) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); }
  const o = { R, x0, x1, z0, z1 }; for (let i = Math.floor(x0 / BG); i <= Math.floor(x1 / BG); i++) for (let j = Math.floor(z0 / BG); j <= Math.floor(z1 / BG); j++) { const k = i * 100000 + j; let a = bGrid.get(k); if (!a) bGrid.set(k, a = []); a.push(o); } }
function insideBuilding(x, z) { const a = bGrid.get(Math.floor(x / BG) * 100000 + Math.floor(z / BG)); if (!a) return false; for (const o of a) if (x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.R)) return true; return false; }
function building(R, h, wallCol, roofCol, y0 = 0, plain = false, variant = 0, roofStyle = 0) {
  if (sarea(R) > 0) R = R.slice().reverse();
  let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length;
  const C = chunk(cx, cz), W = variant === 1 ? C.w1 : variant === 2 ? C.w2 : C.w; let u = 0;
  const vr = h / 3.2; if (!plain) regDetail(R, h, y0, wallCol, variant, cx, cz); const tw0 = W.p.length, tf0 = C.f.p.length;
  for (let i = 0; i < R.length; i++) {
    const a = R[i], b = R[(i + 1) % R.length]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
    const nx = -dz / L, nz = dx / L; const u1 = u + Math.max(1, Math.round(L / 3.6));
    W.p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], h, b[1], a[0], y0, a[1], b[0], h, b[1], a[0], h, a[1]);
    for (let k = 0; k < 6; k++) { W.n.push(nx, 0, nz); W.c.push(wallCol.r, wallCol.g, wallCol.b); }
    if (plain) W.u.push(.05, .05, .05, .05, .05, .05, .05, .05, .05, .05, .05, .05); else W.u.push(u, 0, u1, 0, u1, vr, u, 0, u1, vr, u, vr);
    u = u1;
    if (TERR.H && y0 === 0) { W.p.push(a[0], -12, a[1], b[0], -12, b[1], b[0], 0, b[1], a[0], -12, a[1], b[0], 0, b[1], a[0], 0, a[1]); for (let k = 0; k < 6; k++) { W.n.push(nx, 0, nz); W.c.push(wallCol.r * 0.8, wallCol.g * 0.8, wallCol.b * 0.8); W.u.push(.05, .05); } } // yokuşta temel duvarı
    addSeg(a[0], a[1], b[0], b[1]);
  }
  if (roofStyle === 1 && R.length <= 8) { // kırma çatı
    const rh = Math.min(3.2, Math.sqrt(Math.abs(sarea(R))) / 4); polyFlat(C.f, R, h, roofCol);
    for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; triN(C.f, a[0], h, a[1], b[0], h, b[1], cx, h + rh, cz, roofCol); }
  } else { polyFlat(C.f, R, h, roofCol);
    if (h > 5) { const pc = new THREE.Color(wallCol).multiplyScalar(0.86); for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue; const nx = -dz / L, nz = dx / L;
      W.p.push(a[0], h, a[1], b[0], h, b[1], b[0], h + 0.7, b[1], a[0], h, a[1], b[0], h + 0.7, b[1], a[0], h + 0.7, a[1]); for (let k = 0; k < 6; k++) { W.n.push(nx, 0, nz); W.c.push(pc.r, pc.g, pc.b); W.u.push(.05, .05); } } }
    if (roofStyle === 2) { const n = 1 + Math.floor(hash(cx | 0, h | 0) * 3); for (let k = 0; k < n; k++) addGeo('cyl', cx + (k - 1) * 1.6, h + 0.65, cz + 0.8, 0.6, 1.3, 0.6, 0, k % 2 ? '#cfd8dc' : '#eceff1'); } }
  tbMark(W, tw0, cx, cz); tbMark(C.f, tf0, cx, cz);
  addBuildingPoly(R);
}
// arazi: bina köşeleri yerel zemine, üst kısımlar bina merkezinin yüksekliğine otursun (yokuşta binalar eğilmesin)
function tbMark(T, from, cx, cz) { if (!TERR.H || T.p.length === from) return; (T.tb || (T.tb = [])).push(from / 3, T.p.length / 3, cx, cz); }
function tbAttr(geo, T) { if (!T.tb) return; const n = T.p.length / 3, a = new Int16Array(n * 3); /* Int16, 0.25 m adım: Float32'nin yarısı; işaretsiz köşeler 0 (gölgelendirici kendi konumunu kullanır) */
  const q = v => Math.max(-32767, Math.min(32767, Math.round(v * 4)));
  for (let k = 0; k < T.tb.length; k += 4) { const bx = q(T.tb[k + 2]), bz = q(T.tb[k + 3]); for (let i = T.tb[k]; i < T.tb[k + 1]; i++) { a[i * 3] = bx; a[i * 3 + 1] = bz; a[i * 3 + 2] = 1; } }
  geo.setAttribute('tb', new THREE.BufferAttribute(a, 3)); }
// ---------- yakın bina detayı (3B): çıkıntılı pencere çerçeveleri, mermer denizlik, panjur kutusu, balkonlar, klimalar, çanak antenler ----------
// Duvar dokusundaki pencerelerle birebir hizalı; sadece oyuncuya yakın hücrelerde üretilir, uzaklaşınca silinir.
const DG = 64, dGrid = new Map(), dCells = new Map(); const DET_R = QUAL === 'dusuk' ? 0 : IS_TOUCH ? 95 : 150;
function regDetail(R, h, y0, wc, v, cx, cz) { if (!DET_R || h < 3) return; const k = Math.floor(cx / DG) * 100000 + Math.floor(cz / DG); let l = dGrid.get(k); if (!l) dGrid.set(k, l = []); l.push({ R: R.slice(), h, y0, wc: wc.clone(), v, cx, cz }); }
const detM = MAT({ vertexColors: true, rough: 0.62, metal: 0.05 }), detGlassM = PBR ? new THREE.MeshStandardMaterial({ color: 0x1d2a36, roughness: 0.04, metalness: 0.2, envMapIntensity: 1.2, transparent: true, opacity: 0.55, depthWrite: false }) : new THREE.MeshPhongMaterial({ color: 0x2a3b4a, transparent: true, opacity: 0.55, depthWrite: false });
for (const m of [detM, detGlassM]) m.defines = Object.assign(m.defines || {}, { TERR_BASE: '' });
const FRAME_COLS = ['#efefea', '#efefea', '#efefea', '#3b3d40', '#6b4a32', '#d9d6cf'];
function* buildDetailCell(list) { // üreteç: bina başına bir adım, stepDetailJob kare bütçesiyle sürer
  /* tipli diziler (GA): düz JS dizisi hücre başına yüzlerce MB geçici bellek yapıyor, telefonda sürerken sekme çöküyordu */ const A = { p: new GA(), n: new GA(Int8Array, 127), c: new GA() }, Gl = { p: new GA(), n: new GA(Int8Array, 127), c: new GA() }, tmp = new THREE.Color();
  // duvara hizalı kutu: s (kenar boyunca), y, o (duvardan dışarı) merkez; w, hh, d boyutlar; arka yüz çizilmez
  let ex, ez, ux, uz, nx, nz;
  const quad = (T, a, b, c, d, n, cc) => { T.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) { T.n.push(...n); T.c.push(cc.r, cc.g, cc.b); } };
  const P = (s, y, o) => [ex + ux * s + nx * o, y, ez + uz * s + nz * o];
  const box = (T, s, y, o, w, hh, d, cc, back = false) => { const s0 = s - w / 2, s1 = s + w / 2, y0 = y - hh / 2, y1 = y + hh / 2, o0 = o - d / 2, o1 = o + d / 2;
    quad(T, P(s0, y0, o1), P(s1, y0, o1), P(s1, y1, o1), P(s0, y1, o1), [nx, 0, nz], cc); // ön
    quad(T, P(s0, y1, o0), P(s0, y1, o1), P(s1, y1, o1), P(s1, y1, o0), [0, 1, 0], cc); // üst
    quad(T, P(s0, y0, o0), P(s1, y0, o0), P(s1, y0, o1), P(s0, y0, o1), [0, -1, 0], cc); // alt
    quad(T, P(s0, y0, o0), P(s0, y0, o1), P(s0, y1, o1), P(s0, y1, o0), [-ux, 0, -uz], cc); // yan
    quad(T, P(s1, y0, o1), P(s1, y0, o0), P(s1, y1, o0), P(s1, y1, o1), [ux, 0, uz], cc);
    if (back) quad(T, P(s1, y0, o0), P(s0, y0, o0), P(s0, y1, o0), P(s1, y1, o0), [-nx, 0, -nz], cc); };
  for (const b of list) { const ta0 = A.p.length, tg0 = Gl.p.length; try {
    const H = hash(b.cx | 0, b.cz | 0), H2 = hash(b.cz | 0, 17 + (b.cx | 0));
    const fc = col(b.v === 1 ? '#2f3236' : FRAME_COLS[Math.floor(H * FRAME_COLS.length)]), sill = col('#d8d3ca'), shut = col(H2 < 0.5 ? '#e6e6e2' : '#8a8f94');
    const balc = b.v === 2 ? 2 : b.v === 0 ? (H2 < 0.3 ? 0 : H2 < 0.55 ? 1 : H2 < 0.8 ? 3 : 4) : 0; // 0 yok, 1 beton korkuluk, 2 demir parmaklık, 3 cam korkuluk, 4 kapalı (camlı) balkon
    const slabC = b.wc.clone().multiplyScalar(0.92), rail = col(H < 0.5 ? '#2e2f31' : '#d0d0d0'), acC = col('#e9e9e6');
    const th = (b.h - b.y0) / (b.h / 3.2), nF = Math.floor((b.h - b.y0) / th + 0.01);
    for (let i = 0; i < b.R.length; i++) { const a = b.R[i], c = b.R[(i + 1) % b.R.length]; const dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz); if (L < 2.5) continue;
      ex = a[0]; ez = a[1]; ux = dx / L; uz = dz / L; nx = -uz; nz = ux; const nT = Math.max(1, Math.round(L / 3.6)), tw = L / nT;
      for (let f = 0; f < nF; f++) { const fy = b.y0 + f * th; if (b.hd && fy > b.hd) break; /* hd: yakın detay bu yüksekliğe kadar (gökdelende üst katlar ~40 bin üçgen ediyordu) */
        for (let t = 0; t < nT; t++) { const sc = (t + 0.5) * tw, hs = hash((ex * 7 + t * 13 + f * 31) | 0, (ez * 3 + i) | 0);
          if (b.v === 1) { // ofis bandı: yatay saçaklar + dikey kayıtlar
            const yb = fy + th * (64 - 46) / 64, yt = fy + th * (64 - 16) / 64; box(A, sc, yb - 0.05, 0.09, tw + 0.01, 0.12, 0.18, fc); box(A, sc, yt + 0.04, 0.12, tw + 0.01, 0.1, 0.24, fc);
            for (const q of [0, 21 / 64, 42 / 64]) box(A, t * tw + q * tw + 0.03, (yb + yt) / 2, 0.05, 0.06, yt - yb, 0.1, fc); continue; }
          // pencere boşluğu (doku ile aynı yer)
          const x0 = b.v === 2 ? 6 : 12, x1 = b.v === 2 ? 58 : 52, yTop = b.v === 2 ? 8 : 12, yBot = b.v === 2 ? 54 : 46;
          const ww = tw * (x1 - x0) / 64, wy0 = fy + th * (64 - yBot) / 64, wy1 = fy + th * (64 - yTop) / 64, wh = wy1 - wy0, wc = t * tw + tw * (x0 + x1) / 128;
          const isBal = balc && f > 0 && (b.v === 2 || (t % 2 === (i % 2)));
          // çerçeve (4 parça) dışarı 0.12 çıkık: pencere içeride kalmış gibi
          const fr = 0.09, dp = 0.16; box(A, wc, wy1 + fr / 2, dp / 2, ww + fr * 2, fr, dp, fc); box(A, wc - ww / 2 - fr / 2, (wy0 + wy1) / 2, dp / 2, fr, wh, dp, fc); box(A, wc + ww / 2 + fr / 2, (wy0 + wy1) / 2, dp / 2, fr, wh, dp, fc);
          box(A, wc, (wy0 + wy1) / 2, 0.06, 0.06, wh, 0.05, fc); // orta kayıt
          if (!isBal) box(A, wc, wy0 - 0.04, 0.13, ww + 0.3, 0.07, 0.26, sill); // mermer denizlik
          if (f > 0 && b.v === 0 && H2 > 0.35) box(A, wc, wy1 + fr + 0.13, 0.11, ww + fr * 2, 0.24, 0.22, shut); // panjur kutusu
          if (isBal) { const bd = 1.25, bw = Math.min(tw - 0.2, ww + 1.4), sy = fy + 0.06;
            box(A, wc, sy, bd / 2, bw, 0.18, bd, slabC, true);
            if (balc === 1) { box(A, wc, sy + 0.55, bd - 0.07, bw, 0.95, 0.14, slabC); box(A, wc - bw / 2 + 0.07, sy + 0.55, bd / 2, 0.14, 0.95, bd, slabC); box(A, wc + bw / 2 - 0.07, sy + 0.55, bd / 2, 0.14, 0.95, bd, slabC); }
            else if (balc === 2 || balc === 3) { const gl = balc === 3; box(A, wc, sy + 1.02, bd - 0.03, bw, 0.05, 0.07, rail); box(A, wc - bw / 2 + 0.03, sy + 1.02, bd / 2, 0.06, 0.05, bd, rail); box(A, wc + bw / 2 - 0.03, sy + 1.02, bd / 2, 0.06, 0.05, bd, rail);
              if (gl) { box(Gl, wc, sy + 0.55, bd - 0.03, bw, 0.9, 0.02, tmp.set('#9fb8c8'), true); }
              else for (let q = -bw / 2 + 0.12; q < bw / 2; q += 0.13) box(A, wc + q, sy + 0.55, bd - 0.03, 0.025, 0.92, 0.025, rail); }
            else { // kapalı balkon: alt dolu, üst cam, alüminyum doğrama
              box(A, wc, sy + 0.5, bd - 0.05, bw, 0.9, 0.1, slabC); box(A, wc - bw / 2 + 0.05, sy + 0.5, bd / 2, 0.1, 0.9, bd, slabC); box(A, wc + bw / 2 - 0.05, sy + 0.5, bd / 2, 0.1, 0.9, bd, slabC);
              const gy0 = sy + 0.95, gy1 = fy + th - 0.05; box(Gl, wc, (gy0 + gy1) / 2, bd - 0.05, bw, gy1 - gy0, 0.02, tmp.set('#9fb8c8'), true); box(Gl, wc - bw / 2 + 0.05, (gy0 + gy1) / 2, bd / 2, 0.02, gy1 - gy0, bd, tmp, true); box(Gl, wc + bw / 2 - 0.05, (gy0 + gy1) / 2, bd / 2, 0.02, gy1 - gy0, bd, tmp, true);
              for (let q = -bw / 2; q <= bw / 2 + 0.01; q += bw / 4) box(A, wc + q, (gy0 + gy1) / 2, bd - 0.04, 0.05, gy1 - gy0, 0.06, fc); box(A, wc, gy1, bd / 2, bw, 0.08, bd, slabC, true); }
            if (hs < 0.25) { box(A, wc + bw / 2 - 0.5, sy + 0.37, 0.4, 0.75, 0.55, 0.28, acC); box(A, wc + bw / 2 - 0.5, sy + 0.37, 0.56, 0.4, 0.4, 0.02, tmp.set('#555')); } }
          else if (f > 0 && hs < 0.16) { const ax = wc + (hs < 0.08 ? 1 : -1) * (ww / 2 + 0.55); box(A, ax, wy0 + 0.2, 0.17, 0.78, 0.55, 0.3, acC); box(A, ax, wy0 + 0.2, 0.33, 0.42, 0.42, 0.02, tmp.set('#4a4a4a')); box(A, ax, wy0 - 0.12, 0.17, 0.5, 0.06, 0.25, tmp.set('#bbb')); }
          if (f > 0 && hs > 0.93) { box(A, wc - ww / 2 - 0.45, wy1 - 0.25, 0.32, 0.06, 0.06, 0.5, tmp.set('#888')); box(A, wc - ww / 2 - 0.45, wy1 - 0.25, 0.62, 0.7, 0.7, 0.05, tmp.set('#e4e4e4')); } // çanak anten
        } yield; /* kat başına bir adım: büyük binalar tek adımda 40-70 ms sürüyordu */ }
      // zemin kat kaidesi + çatı harpuştası
      box(A, L / 2, b.y0 + 0.25, 0.04, L, 0.5, 0.08, tmp.copy(b.wc).multiplyScalar(0.7));
      if (b.v !== 1) box(A, L / 2, b.h + 0.72, 0.03, L + 0.06, 0.08, 0.16, sill); }
  } finally { tbMark(A, ta0, b.cx, b.cz); tbMark(Gl, tg0, b.cx, b.cz); } yield; }
  const g = new THREE.Group();
  for (const [T, M] of [[A, detM], [Gl, detGlassM]]) if (T.p.length) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', T.p.attr(3)); tbAttr(geo, T); geo.setAttribute('normal', T.n.attr(3)); geo.setAttribute('color', T.c.attr(3)); geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, M); m.castShadow = SHADOWS && M === detM; m.receiveShadow = SHADOWS; if (M === detGlassM) m.renderOrder = 1; g.add(m); }
  return g; }
let detBusy = 0, detJob = null;
/* bir hücre 100-300 ms sürüyordu (sürüşte takılma): her karede ~4 ms ilerlenir */
function stepDetailJob() { if (!detJob) return; const t0 = performance.now(); let r; while (!(r = detJob.it.next()).done) if (performance.now() - t0 > 4) return; scene.add(r.value); dCells.set(detJob.k, { g: r.value, x: detJob.x, z: detJob.z }); detJob = null; }
function updateDetail(px, pz) { if (!DET_R) return; const r = Math.ceil(DET_R / DG), ci = Math.floor(px / DG), cj = Math.floor(pz / DG);
  for (const [k, c] of dCells) { const dx = c.x - px, dz = c.z - pz; if (dx * dx + dz * dz > (DET_R + 60) ** 2) { scene.remove(c.g); c.g.traverse(o => o.geometry && o.geometry.dispose()); dCells.delete(k); } }
  const todo = []; for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { const k = i * 100000 + j; if (dCells.has(k) || !dGrid.has(k)) continue; const x = (i + .5) * DG, z = (j + .5) * DG, d2 = (x - px) ** 2 + (z - pz) ** 2; if (d2 < DET_R * DET_R) todo.push([d2, k, x, z]); }
  todo.sort((a, b) => a[0] - b[0]); if (!detJob && todo.length) { const [, k, x, z] = todo[0]; detJob = { k, x, z, it: buildDetailCell(dGrid.get(k)) }; } }
function triN(A, ax, ay, az, bx, by, bz, cx, cy, cz, c) { // normalli üçgen, yukarı bakar
  let ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const L = Math.hypot(nx, ny, nz) || 1;
  if (ny < 0) { A.p.push(ax, ay, az, cx, cy, cz, bx, by, bz); nx = -nx; ny = -ny; nz = -nz; } else A.p.push(ax, ay, az, bx, by, bz, cx, cy, cz); if (A.s) A.s.push(0, 0, 0);
  for (let k = 0; k < 3; k++) { A.n.push(nx / L, ny / L, nz / L); A.c.push(c.r, c.g, c.b); } }
// hazır geometriyi parçaya göm (tek çizim çağrısı)
const GEO = { box: new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), cyl: new THREE.CylinderGeometry(1, 1, 1, 10).toNonIndexed(), cone: new THREE.ConeGeometry(1, 1, 10).toNonIndexed(), dome: new THREE.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed(), cyl6: new THREE.CylinderGeometry(1, 1, 1, 6).toNonIndexed() };
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v3 = new THREE.Vector3(), _s3 = new THREE.Vector3(), _nm = new THREE.Matrix3(), _UP = new THREE.Vector3(0, 1, 0), _tv = new THREE.Vector3(), _colC = {};
function addGeo(type, x, y, z, sx, sy, sz, ry, color, cx, cz) {
  const g = GEO[type], P = g.attributes.position.array, N = g.attributes.normal.array; const c = _colC[color] || (_colC[color] = col(color));
  _q.setFromAxisAngle(_UP, ry); _m4.compose(_v3.set(x, y, z), _q, _s3.set(sx, sy, sz)); _nm.getNormalMatrix(_m4);
  const A = chunk(cx ?? x, cz ?? z).f;
  for (let i = 0; i < P.length; i += 3) { _tv.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(_m4); A.p.push(_tv.x, _tv.y, _tv.z); if (A.s) A.s.push(0); _tv.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(_nm).normalize(); A.n.push(_tv.x, _tv.y, _tv.z); A.c.push(c.r, c.g, c.b); }
}
function rectSegs(x, z, w, d, ry, poly = false) { const c = Math.cos(ry), s = Math.sin(ry); const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]);
  for (let i = 0; i < 4; i++) addSeg(pts[i][0], pts[i][1], pts[(i + 1) % 4][0], pts[(i + 1) % 4][1]); if (poly) addBuildingPoly(pts); return pts; }
const BLD_DEPTH = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); BLD_DEPTH.defines = { TERR_BASE: '' };
function dropArr() { this.array = null; }
// aynı köşeleri birleştirip indeksli çiz: zemin/dekal üçgenleri komşularıyla köşe paylaşır, bellek ~yarıya iner (telefonda harita GPU'ya doldukça sayfa çöküyordu)
function indexGeo(geo) { const A = Object.values(geo.attributes), n = A[0].count; if (geo.index || n < 64) return;
  const B = A.map(a => new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength)), S = A.map(a => a.itemSize * a.array.BYTES_PER_ELEMENT);
  let cap = 1; while (cap < n * 2) cap <<= 1; const tab = new Int32Array(cap).fill(-1), remap = new Uint32Array(n), first = new Uint32Array(n); let m = 0;
  for (let v = 0; v < n; v++) { let h = 2166136261; for (let a = 0; a < B.length; a++) { const b = B[a], s = S[a], o = v * s; for (let i = 0; i < s; i++) h = Math.imul(h ^ b[o + i], 16777619); }
    for (let slot = (h >>> 0) & (cap - 1); ; slot = (slot + 1) & (cap - 1)) { const u = tab[slot]; if (u < 0) { tab[slot] = m; first[m] = v; remap[v] = m++; break; }
      let eq = true; for (let a = 0; a < B.length && eq; a++) { const b = B[a], s = S[a], o = first[u] * s, p = v * s; for (let i = 0; i < s; i++) if (b[o + i] !== b[p + i]) { eq = false; break; } }
      if (eq) { remap[v] = u; break; } } }
  if (m > n * 0.75) return; // az kazanç: indeks dizisi kazancı yer
  for (const k in geo.attributes) { const a = geo.attributes[k], s = a.itemSize, src = a.array, dst = new src.constructor(m * s); for (let u = 0; u < m; u++) for (let i = 0, o = first[u] * s; i < s; i++) dst[u * s + i] = src[o + i]; geo.setAttribute(k, new THREE.BufferAttribute(dst, s, a.normalized)); }
  geo.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(remap) : remap, 1)); } /* GPU'ya yüklenince CPU kopyası silinir (telefon belleği) */
function finishChunks() {
  for (const c of chunks.values()) {
    const g = new THREE.Group(); g.visible = false; g.userData.chunk = 1; /* köşe birleştirmeden önce çizilmesin (stepChunks açar) */
    for (const [W, M] of [[c.w, matWall], [c.w1, matWall1], [c.w2, matWall2]]) if (W.p.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(W.p.arr(), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(W.n.arr(), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(W.u.arr(), 2)); geo.setAttribute('color', new THREE.BufferAttribute(W.c.arr(), 3)); tbAttr(geo, W);
      geo.computeBoundingSphere(); const ms = new THREE.Mesh(geo, M); ms.castShadow = ms.receiveShadow = SHADOWS; if (TERR.H) ms.customDepthMaterial = BLD_DEPTH; g.add(ms);
    }
    if (c.f.p.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(c.f.p.arr(), 3)); geo.setAttribute('normal', c.f.n.attr(3));
      geo.setAttribute('color', c.f.c.attr(3)); geo.setAttribute('surf', c.f.s.attr(1)); if (DBG && c.f.t) { dbgPad(c.f, c.f.p.length / 3); geo.setAttribute('dtag', c.f.t.attr(1)); } tbAttr(geo, c.f); geo.computeBoundingSphere(); const ms = new THREE.Mesh(geo, matFlat); ms.castShadow = ms.receiveShadow = SHADOWS; if (TERR.H) ms.customDepthMaterial = BLD_DEPTH; g.add(ms);
    }
    if (c.d.p.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(c.d.p.arr(), 3)); geo.setAttribute('normal', c.d.n.attr(3));
      geo.setAttribute('color', c.d.c.attr(3)); geo.setAttribute('surf', c.d.s.attr(1)); geo.computeBoundingSphere(); const ms = new THREE.Mesh(geo, matDecal); ms.position.y = 0.003; ms.userData.lift = 1; /* 3 mm yukarı: yakında float hatası polygonOffset'i yenip çizgileri yırtıyordu */ ms.receiveShadow = SHADOWS; ms.renderOrder = 1; g.add(ms);
    }
    if (c.wa.p.length) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(c.wa.p.arr(), 3));
      const n = new Float32Array(c.wa.p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; geo.setAttribute('normal', new THREE.BufferAttribute(n, 3));
      geo.computeBoundingSphere(); g.add(new THREE.Mesh(geo, matWater));
    }
    c.w = c.w1 = c.w2 = c.f = c.d = c.wa = null; c.group = g; scene.add(g);
  }
}
/* ilk kez görünen parça o karede GPU'ya yüklenir: ışınlanınca ~15 parça aynı karede yükleniyor, telefonda bellek taşıp sayfa yenileniyordu. Yeniler en yakından başlayıp karede birkaç tane açılır. */
const chunkQ = [];
function updateChunks(px, pz) {
  const lim = (VIEW + CHUNK * 0.75) ** 2; chunkQ.length = 0;
  for (const c of chunks.values()) { const dx = c.cx - px, dz = c.cz - pz, d2 = dx * dx + dz * dz, on = d2 < lim; if (on && !c.seen) chunkQ.push([d2, c]); else c.group.visible = on; }
  chunkQ.sort((a, b) => a[0] - b[0]);
}
function stepChunks() { for (let k = 0; k < (IS_TOUCH ? 1 : 3) && chunkQ.length; k++) { const c = chunkQ.shift()[1]; idxChunk(c); c.group.visible = c.seen = true; } }
/* köşe birleştirme (indexGeo) girişte tüm haritada ~15 milyon köşe için yapılıyordu: yükleme ekranında 20+ sn. Artık parça ilk görünmeden hemen önce ya da oyunda boş zamanda (yakından uzağa) yapılır. */
function idxMesh(m) { if (m.userData.idx) return; m.userData.idx = 1; indexGeo(m.geometry); if (DBG) return; /* bulucu köşe dizilerini okur */ for (const k in m.geometry.attributes) m.geometry.attributes[k].onUpload(dropArr); if (m.geometry.index) m.geometry.index.onUpload(dropArr); }
function idxChunk(c) { if (c.idx) return; c.idx = true; for (const m of c.group.children) idxMesh(m); }
let idxJob = null; // arka plan: karede ~2 ms, yakındaki parçadan başlayarak (birleştirilmemiş parçalar bellekte iki kat yer tutar)
function stepIdx() { if (!started || chunkQ.length || detJob) return; const t0 = performance.now();
  while (performance.now() - t0 < 2) { if (!idxJob) { let bd = 1e18; for (const c of chunks.values()) if (!c.idx) { const d = (c.cx - me.x) ** 2 + (c.cz - me.z) ** 2; if (d < bd) { bd = d; idxJob = { c, i: 0 }; } } if (!idxJob) return; }
    const { c } = idxJob, M = c.group.children; if (c.idx || idxJob.i >= M.length) { c.idx = true; idxJob = null; continue; } idxMesh(M[idxJob.i++]); } }

// ---------- dünya inşası ----------
const AREA_COL = {
  grass: '#6f9f4f', park: '#5e9a45', pitch: '#4f9d4b', playground: '#cdb07a', wood: '#3f7d3c', cemetery: '#8fa87f', school: '#d9cfbf', university: '#d4c8b0',
  hospital: '#e3d0cf', stadium: '#5c9a55', farmland: '#b8c47f', sand: '#e9d9a6', residential: '#a19b90', commercial: '#a89e98', retail: '#aa9f99',
  industrial: '#bdb8c4', railway: '#b0a8a0', bus_station: '#bbbbbb', military: '#9fae8a', kindergarten: '#e0d4b8', meadow: '#9cc27a', scrub: '#7fa865', wetland: '#7fae9c', beach: '#ead9a2'
};
const AREA_SURF = { // [doku, renk tonu]
  grass: [4, [1, 1, 1]], park: [4, [0.95, 1.02, 0.95]], meadow: [4, [1.05, 1.03, 0.9]], scrub: [5, [0.85, 0.95, 0.8]], cemetery: [4, [0.95, 0.98, 0.9]], wood: [5, [0.8, 0.92, 0.75]], pitch: [4, [0.85, 1.1, 0.85]], stadium: [4, [0.9, 1.05, 0.9]],
  playground: [5, [1.1, 1.0, 0.85]], farmland: [5, [1.05, 1.0, 0.85]], sand: [5, [1.35, 1.2, 0.9]], beach: [5, [1.4, 1.25, 0.95]],
  residential: [2, [0.95, 0.95, 0.95]], commercial: [3, [1, 1, 1]], retail: [3, [1, 1, 1]], school: [3, [1, 0.97, 0.93]], university: [3, [1, 0.97, 0.93]], kindergarten: [3, [1, 0.97, 0.93]], hospital: [3, [1, 1, 1]],
  industrial: [6, [0.85, 0.85, 0.85]], railway: [5, [0.8, 0.78, 0.75]], bus_station: [6, [0.9, 0.9, 0.9]], military: [5, [0.9, 0.92, 0.85]] };
const AREA_Y = { residential: 0.02, commercial: 0.02, retail: 0.02, industrial: 0.02, school: 0.03, university: 0.03, hospital: 0.03, railway: 0.03, bus_station: 0.03, military: 0.03, farmland: 0.04, cemetery: 0.04, grass: 0.05, meadow: 0.05, scrub: 0.05, wood: 0.06, park: 0.06, sand: 0.06, beach: 0.06, playground: 0.07, pitch: 0.08, stadium: 0.07, kindergarten: 0.03 };
const ROAD = {
  motorway: [24, '#3a3c40', 1], trunk: [26, '#3a3c40', 1], primary: [14, '#404247', 1], secondary: [11, '#45474c', 1], tertiary: [9, '#4a4c51', 1],
  minor: [7, '#4e5055', 1], minor_construction: [7, '#6a5f50', 0], service: [4.5, '#55575c', 0], busway: [7, '#55484a', 0], foot: [2.5, '#cfc3a8', 0], path: [2, '#b9a882', 0], track: [3, '#9c8a6a', 0], pier: [4, '#8b6a45', 0]
};
const WALL_COLS = ['#efe6d6', '#e3d2b4', '#f3efe8', '#dcc6a6', '#c9c3b9', '#ecc9a6', '#e6e2da', '#cdb89a', '#f0dcb4', '#bfcad3', '#e3b9a3', '#d6d0c2', '#b8a58c', '#e8d9a8', '#c7b7a8', '#a9b4a2'];
const ROOF_COLS = ['#8c8c8c', '#9a9690', '#7d7a76', '#a29b92', '#6f6c69'];
const TILE_ROOF = ['#a5513b', '#9a4a36', '#b35e43'];
// tek yönlü (bölünmüş yol) şeritleri: OSM'de her yön ayrı çizilmiş, tam genişlikle üst üste biniyordu
const RN_RANK_W = { motorway: 7.5, trunk: 7.5, primary: 6.5, secondary: 6, tertiary: 5.5, minor: 4.5, service: 3.6 }; // rampa genişlikleri
const OWW = { motorway: 12, trunk: 12, primary: 8, secondary: 7, tertiary: 6.5, minor: 4.5, service: 3.6, busway: 4 };
const roadSpec = (cls, f = 0) => { const r = ROAD[cls] || [5, '#555', 0]; if (f & 8) return [RN_RANK_W[cls] || 6.5, r[1], 0]; /* bağlantı yolu (rampa): dar, kaldırımsız */ return (f & 6) && OWW[cls] ? [OWW[cls], r[1], r[2]] : r; };
const ROAD_Y = { foot: 0.09, path: 0.1, track: 0.116, pier: 0.108, /* her biri ötekinin yüzeyinden ve diskinden (y-0.005) ≥3 mm ayrı: aynı yükseklikte titriyorlardı */ service: 0.12, minor_construction: 0.12, minor: 0.12, tertiary: 0.14, secondary: 0.14, primary: 0.16, trunk: 0.16, motorway: 0.16, busway: 0.185 };
const LM = {}; // landmark xz

const RG = 30, roadGrid = new Map();
function addRoadSeg(a, b, hw, raw = hw) { const s = [a[0], a[1], b[0], b[1], hw, raw]; const x0 = Math.floor((Math.min(a[0], b[0]) - hw) / RG), x1 = Math.floor((Math.max(a[0], b[0]) + hw) / RG), z0 = Math.floor((Math.min(a[1], b[1]) - hw) / RG), z1 = Math.floor((Math.max(a[1], b[1]) + hw) / RG);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 100000 + j; let l = roadGrid.get(k); if (!l) roadGrid.set(k, l = []); l.push(s); } }
// en yakın yol: {d (kenara uzaklık), px,pz (yol üzerindeki nokta), hw, ang}
function nearRoad(x, z, maxD = 150, minHw = 0) { let best = null; const r = Math.ceil(maxD / RG);
  const ci = Math.floor(x / RG), cj = Math.floor(z / RG);
  for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) { const l = roadGrid.get(i * 100000 + j); if (!l) continue;
    for (const s of l) { if (s[4] < minHw) continue; const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1; let t = ((x - s[0]) * dx + (z - s[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = s[0] + dx * t, pz = s[1] + dz * t, d = Math.hypot(x - px, z - pz) - s[4]; if (!best || d < best.d) best = { d, px, pz, hw: s[4], ang: Math.atan2(dx, dz) }; } }
  return best; }
// zemin yüksekliği (yollar/kaldırımlar biraz yüksek; ayaklar ve tekerlekler gömülmesin)
const HG = 12, hGrid = new Map();
// kayıt: [ax,az,bx,bz,hw,sw,ya,yb,swy,cls] (yol eğimli olabilir: köprü/rampa) ya da { P, y } çokgen (kavşak, göbek adası)
function addHSeg(a, b, hw, sw, y) { const s = [a[0], a[1], b[0], b[1], hw, sw, y, y, y - 0.03]; const x0 = Math.floor((Math.min(a[0], b[0]) - sw) / HG), x1 = Math.floor((Math.max(a[0], b[0]) + sw) / HG), z0 = Math.floor((Math.min(a[1], b[1]) - sw) / HG), z1 = Math.floor((Math.max(a[1], b[1]) + sw) / HG);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) { const k = i * 100000 + j; let l = hGrid.get(k); if (!l) hGrid.set(k, l = []); l.push(s); } }
// katmanlı zemin: ref (mevcut yükseklik) + 1.2 m'ye kadar olan en yüksek yüzey → köprü altındaki yol ile köprü üstü karışmaz
function groundH(x, z, ref = 0.6, cls) { const l = hGrid.get(Math.floor(x / HG) * 100000 + Math.floor(z / HG)); if (!l) return 0; let h = HOLE.n && (inHole(x, z) || (BLT.on && bltIn(x, z))) ? -99 : 0; /* alt geçit kutusu baştan sona delik: yollar arası şeritte zemin yüzeyde sanılıp oyuncu meydana fırlatılıyordu */ const lim = ref + 1.2;
  for (const s of l) { if (s.P) { if (s.y > h && s.y <= lim && !cls && x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 && pip(x, z, s.P)) h = s.y; continue; } if (cls && s[9] !== cls) continue;
    const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1; let t = ((x - s[0]) * dx + (z - s[1]) * dz) / L2; if (s[6] !== s[7] && (t < -0.05 || t > 1.05)) continue; t = t < 0 ? 0 : t > 1 ? 1 : t; // eğimli parça yalnız kendi boyunca
    const d = Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); if (d < s[4]) { const v = s[6] + (s[7] - s[6]) * t; if (v > h && v <= lim) h = v; } else if (d < s[5] && s[8] > h && s[8] <= lim) h = s[8]; }
  return h < -90 ? 0 : h; } /* delik maskesinin kenar pikselinde hiç zemin yoksa: boşluğa düşme, normal zemin say */
const JN = new Map(); const isJn = v => (JN.get(Math.round(v[0] * 2) + ',' + Math.round(v[1] * 2)) || 0) >= 2;
// ================= YOL AĞI v2: birleşik yol grafiği, tek parça kavşaklar, yükseltilmiş kaldırım, refüj, köprü/rampa, işaretler =================
// Haritada yollar 14. seviye karo sınırlarında bölünmüş: önce uç uca birleştirilir, sonra ≥3 kolu olan noktalar gerçek kavşak sayılır.
// Kavşak: kollar geri kesilir, aradaki alan yuvarlatılmış köşeli tek parça zemin olur; çizgiler/kaldırımlar kavşağa girmez (üst üste binme ve titreme biter).
const RN = { ways: [], nodes: new Map(), J: [], edges: [], rings: [], ready: false };
const RN_VEH = ['service', 'minor', 'busway', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway'];
const RN_RANK = { service: 0, minor: 1, busway: 2, tertiary: 2, secondary: 3, primary: 4, trunk: 5, motorway: 5 };
const CURB = 0.11, SWW = 1.9, BR_H = 6.2, TN_H = -6.7; /* alt geçit derinliği */ const RN_LITE = IS_TOUCH || LOW; // telefonda sade yol detayı (bellek) // kaldırım yüksekliği / genişliği, köprü yüksekliği
/* Beylikdüzü Belediye E-5 alt geçidi: yan yollar, ana yol ve metrobüs tek aç-kapa kutuda, üstü meydan (OSM + uydu + sokak görünümü). t: tünel ekseni boyunca (doğu +), n: eksene dik (kuzey -) */
const BLT = { O: [1375, -1860], ux: 0.892 / Math.hypot(0.892, 0.452), uz: 0.452 / Math.hypot(0.892, 0.452), T0: -74.5, T1: 77.5, N0: -19.8, N1: 41.9, RL: 94, ROWS: [-8.85, 5.9, 13.2, 30] };
const bltTN = (x, z) => { const dx = x - BLT.O[0], dz = z - BLT.O[1]; return [dx * BLT.ux + dz * BLT.uz, -dx * BLT.uz + dz * BLT.ux]; };
const bltIn = (x, z, m = 0) => { const [t, n] = bltTN(x, z); return t > BLT.T0 - m && t < BLT.T1 + m && n > BLT.N0 - m && n < BLT.N1 + m; };
const bltP = (t, n) => [BLT.O[0] + BLT.ux * t - BLT.uz * n, BLT.O[1] + BLT.uz * t + BLT.ux * n];
const rnK = v => Math.round(v[0] * 2) + ',' + Math.round(v[1] * 2);
const plen = R => { let L = 0; for (let i = 1; i < R.length; i++) L += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); return L; };
const sm01 = t => { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); };
function resample(R, E, step) { const P = [R[0]], Q = [E ? E[0] : 0]; for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step));
    for (let k = 1; k <= n; k++) { P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); Q.push(E ? E[i - 1] + (E[i] - E[i - 1]) * k / n : 0); } } return [P, Q]; }
// dekal (çizgi, zebra, yama, rögar) katmanı: ayrı malzeme, polygonOffset ile yolun hep üstünde → uzakta titremez

function rnBuild() {
  const W = [];
  for (const cls of RN_VEH) for (const [f, e, ni, sp] of (MAP.r[cls] || [])) { const nm = ni >= 0 && MAP.rn ? MAP.rn[ni] : null; let R = dec(e); R = R.filter((v, i) => !i || Math.hypot(v[0] - R[i - 1][0], v[1] - R[i - 1][1]) > 0.05); if (R.length < 2) continue;
    const [w, , side] = roadSpec(cls, f); W.push({ cls, f, R, w, hw: w / 2, side: !!side, ow: f & 2 ? 1 : f & 4 ? -1 : 0, br: f & 1, tn: f & 16 ? 1 : 0, nm, sp: sp || 0, y: cls === 'busway' ? 0.17 : 0.15 }); }
  /* metrobüsün tünel içi parçası haritada yok (OSM'de var): iki yönü, kutunun iki ağzındaki uçlardan bağla */
  { const end = (x, z) => { let b = null, d = 4; for (const w of W) if (w.cls === 'busway') for (const v of [w.R[0], w.R[w.R.length - 1]]) { const k = Math.hypot(v[0] - x, v[1] - z); if (k < d) { d = k; b = [v, w]; } } return b; };
    for (const [ax, az, bx, bz] of [[1305, -1886, 1440, -1817], [1436, -1809, 1301, -1878]]) { const A = end(ax, az), B = end(bx, bz); if (A && B && !W.some(w => w.cls === 'busway' && w.tn && bltIn(w.R[0][0], w.R[0][1], 5))) W.push({ ...A[1], R: [A[0].slice(), B[0].slice()], f: (A[1].f & ~4) | 2 | 16, ow: 1, tn: 1 }); } }
  for (const w of W) if (w.ow === -1) { w.R.reverse(); w.ow = 1; } // ters yönlü tek yön: hep çizim yönünde akış
  // 1) karo sınırlarında bölünmüş parçaları uç uca birleştir
  for (let pass = 0; pass < 30; pass++) { const ends = new Map(), inner = new Map(); let merged = 0;
    W.forEach((w, wi) => { if (w.dead) return; const n = w.R.length; for (let i = 0; i < n; i++) { const k = rnK(w.R[i]); if (i === 0 || i === n - 1) { let l = ends.get(k); if (!l) ends.set(k, l = []); l.push([wi, i ? 1 : 0]); } else inner.set(k, (inner.get(k) || 0) + 1); } });
    const used = new Set();
    for (const [k, l] of ends) { if (l.length !== 2 || inner.get(k) || l[0][0] === l[1][0] || used.has(l[0][0]) || used.has(l[1][0])) continue; let [[ai, ae], [bi, be]] = l; const A = W[ai], B = W[bi];
      if (A.cls !== B.cls || A.f !== B.f || A.nm !== B.nm) continue; let X, Y;
      if (ae === 1 && be === 0) { X = A; Y = B; } else if (ae === 0 && be === 1) { X = B; Y = A; } else if (A.ow) continue; else if (ae === 1) { B.R.reverse(); X = A; Y = B; } else { A.R.reverse(); X = A; Y = B; }
      X.R = X.R.concat(Y.R.slice(1)); Y.dead = true; used.add(ai); used.add(bi); merged++; }
    if (!merged) break; }
  RN.ways = W.filter(w => !w.dead);
  // 2) köprü + rampa yükseklik profili (rampa: köprüye bağlanan devam yolunda ~80 m boyunca yumuşak iniş)
  const ends = new Map(); RN.ways.forEach((w, wi) => { w.ring = w.R.length > 3 && rnK(w.R[0]) === rnK(w.R[w.R.length - 1]); for (const [i, ee] of [[0, 0], [w.R.length - 1, 1]]) { const k = rnK(w.R[i]); let l = ends.get(k); if (!l) ends.set(k, l = []); l.push([wi, ee]); } });
  const innerCnt = new Map(); for (const w of RN.ways) for (let i = 1; i < w.R.length - 1; i++) { const k = rnK(w.R[i]); innerCnt.set(k, (innerCnt.get(k) || 0) + 1); }
  for (const w of RN.ways) if (w.br || w.tn) { [w.R, w.e] = resample(w.R, null, 4); w.e.fill(w.tn ? TN_H : BR_H * (w.cls === 'tertiary' || w.cls === 'minor' ? 0.8 : 1)); }
  /* RL: rampa boyu, sh: rampanın köprü/tünelin kendi içinde kalan kısmı (devam yolu kısaysa) */
  const ramp = (w, fromEnd, H, d0, RL = Math.min(95, Math.abs(H) * 14), sh = 0) => { if (!w.e) [w.R, w.e] = resample(w.R, null, 4); const n = w.R.length; let d = d0;
    for (let s = 0; s < n; s++) { const i = fromEnd ? n - 1 - s : s; if (s) d += Math.hypot(w.R[i][0] - w.R[fromEnd ? i + 1 : i - 1][0], w.R[i][1] - w.R[fromEnd ? i + 1 : i - 1][1]); if (d + sh >= RL) return; const v = H * sm01(1 - (d + sh) / RL); w.e[i] = H > 0 ? Math.max(w.e[i], v) : Math.min(w.e[i], v); }
    const k = rnK(w.R[fromEnd ? 0 : n - 1]), l = (ends.get(k) || []).filter(([wi]) => RN.ways[wi] !== w); if (l.length === 1 && !innerCnt.get(k)) { const [wi, ee] = l[0]; const o = RN.ways[wi]; if (!o.br && !o.tn) ramp(o, ee === 1, H, d, RL, sh); } };
  /* rampanın kullanabileceği yol boyu: kavşağa/çıkmaza kadar devam zinciri (ramp ile aynı yürüyüş) */
  const chainLen = (w, fromEnd, seen = new Set()) => { seen.add(w); let L = plen(w.R); const k = rnK(w.R[fromEnd ? 0 : w.R.length - 1]), l = (ends.get(k) || []).filter(([wi]) => RN.ways[wi] !== w);
    if (l.length === 1 && !innerCnt.get(k)) { const [wi, ee] = l[0], o = RN.ways[wi]; if (!o.br && !o.tn && !seen.has(o)) L += chainLen(o, ee === 1, seen); } return L; };
  for (const w of RN.ways) if (w.br || w.tn) { const H = w.e[0]; for (const [i, ee] of [[0, 0], [w.R.length - 1, 1]]) { const k = rnK(w.R[i]), l = (ends.get(k) || []).filter(([wi]) => RN.ways[wi] !== w);
      if (l.length === 1 && !innerCnt.get(k)) { const [wi, oe] = l[0], o = RN.ways[wi]; if (!o.br && !o.tn) {
          /* devam yolu rampaya yetmeyecek kadar kısa (hemen kavşağa varıyor): eskiden rampa yarıda kalıyor, kavşakta 6 m uçurum + gökyüzü boşluğu + yola taşan duvar oluşuyordu.
             Rampa kavşakta tam sıfıra inecek şekilde geri kayar; eksik kısmı köprü/tünelin kendi ucunda başlar (en fazla boyunun %45'i) */
          const RL0 = Math.min(95, Math.abs(H) * 14), Lc = chainLen(o, oe === 1); let RL = RL0, sh = 0;
          if (Lc < RL0) { sh = Math.min(RL0 - Lc, plen(w.R) * 0.45); RL = Lc + sh;
            const n = w.R.length; let t = 0; for (let s = 0; s < n; s++) { const j = ee ? n - 1 - s : s; if (s) t += Math.hypot(w.R[j][0] - w.R[ee ? j + 1 : j - 1][0], w.R[j][1] - w.R[ee ? j + 1 : j - 1][1]); if (t >= sh) break; const v = H * sm01(1 - (sh - t) / RL); w.e[j] = H > 0 ? Math.min(w.e[j], v) : Math.max(w.e[j], v); } }
          ramp(o, oe === 1, H, 0, RL, sh); continue; } continue; }
      // köprü ucu kavşak ya da çıkmaz: rampa köprünün kendi içinde
      const n = w.R.length; let d = 0; for (let s = 0; s < n; s++) { const j = ee ? n - 1 - s : s; if (s) d += Math.hypot(w.R[j][0] - w.R[ee ? j + 1 : j - 1][0], w.R[j][1] - w.R[ee ? j + 1 : j - 1][1]); { const v = H * sm01(d / Math.min(60, plen(w.R) * 0.45)); w.e[j] = H > 0 ? Math.min(w.e[j], v) : Math.max(w.e[j], v); } } } }
  /* belediye alt geçidi: kutuya giren paralel D-100 yolları tek profilde (kutuda tam derin, ağızdan 94 m rampa). Rampadaki birleşme/ayrılma düğümlerinde iki kol aynı t'de → aynı derinlik (eskiden rampa 18 m sonra düğümde kesiliyor, yol tünelin içinde yüzeye çıkıyordu) */
  for (const w of RN.ways) { if (!/trunk|primary|busway/.test(w.cls)) continue; const a = w.R[0], b = w.R[w.R.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1 || Math.abs(((b[0] - a[0]) * BLT.ux + (b[1] - a[1]) * BLT.uz) / L) < 0.9) continue;
    const zone = p => { const [t, n] = bltTN(p[0], p[1]); return n > BLT.N0 - 3 && n < BLT.N1 + 3 && t > BLT.T0 - BLT.RL && t < BLT.T1 + BLT.RL; };
    if (!w.e) { const [R2, e2] = resample(w.R, null, 4); if (!R2.some(zone)) continue; w.R = R2; w.e = e2; } else if (!w.R.some(zone)) continue;
    w.R.forEach((p, i) => { if (!zone(p)) return; const [t] = bltTN(p[0], p[1]), d = Math.max(0, BLT.T0 - t, t - BLT.T1); w.e[i] = TN_H * sm01(1 - d / BLT.RL); }); }
  // 3) düğümler: ≥3 kol = kavşak
  const N = RN.nodes; RN.ways.forEach((w, wi) => { const n = w.R.length; for (let i = 0; i < n; i++) { if (w.ring && i === n - 1) continue; const k = rnK(w.R[i]); let o = N.get(k); if (!o) N.set(k, o = { k, x: w.R[i][0], z: w.R[i][1], refs: [], arms: 0 }); o.refs.push([wi, i]); o.arms += (i === 0 || i === n - 1) && !w.ring ? 1 : 2; } });
  for (const o of N.values()) if (o.arms >= 3) { o.J = true; o.e = 0; let hi = -1e9; for (const [wi, i] of o.refs) { const w = RN.ways[wi]; hi = Math.max(hi, w.e ? w.e[i] : 0); if (w.e) o.e = Math.max(o.e, w.e[i]); } if (o.e < 1 && hi > -0.12) RN.J.push(o); else o.J = false; } // köprü üstündeki ve rampa dibindeki (derin birleşme) kavşaklar düz geçer
  // 4) kenarlar: yollar kavşak noktalarından bölünür
  RN.ways.forEach((w, wi) => { const n = w.R.length; let cut = []; for (let i = 0; i < n; i++) { const o = N.get(rnK(w.R[i])); if (o && o.J && (i > 0 && i < n - 1 || w.ring)) cut.push(i); }
    let R = w.R, E = w.e; if (w.ring) { if (!cut.length) { RN.edges.push({ w, R, E, a: null, b: null, ring: true }); RN.rings.push(w); return; } const s = cut[0]; R = R.slice(s, n - 1).concat(R.slice(0, s + 1)); if (E) E = E.slice(s, n - 1).concat(E.slice(0, s + 1)); cut = cut.map(i => (i - s + n - 1) % (n - 1)).concat([n - 1]); RN.rings.push(w); }
    const idx = [0, ...cut.filter(i => i > 0 && i < R.length - 1), R.length - 1];
    for (let t = 0; t + 1 < idx.length; t++) { const r = R.slice(idx[t], idx[t + 1] + 1); if (r.length < 2) continue; const ka = N.get(rnK(r[0])), kb = N.get(rnK(r[r.length - 1]));
      RN.edges.push({ w, R: r, E: E ? E.slice(idx[t], idx[t + 1] + 1) : null, a: ka && ka.J ? ka : null, b: kb && kb.J ? kb : null }); } });
  for (const E of RN.edges) { E.L = plen(E.R); E.ca = 0; E.cb = 0; }
  // 5) kavşak kolları, geri kesme mesafeleri
  for (const E of RN.edges) for (const [nd, end] of [[E.a, 0], [E.b, 1]]) { if (!nd) continue; const R = end ? E.R.slice().reverse() : E.R; let d = 0, px = R[0][0], pz = R[0][1];
    for (let i = 1; i < R.length && d < 7; i++) { d += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); px = R[i][0]; pz = R[i][1]; }
    const dx = px - nd.x, dz = pz - nd.z, l = Math.hypot(dx, dz) || 1; (nd.A || (nd.A = [])).push({ E, end, dx: dx / l, dz: dz / l, ang: Math.atan2(dz, dx), hw: E.w.hw, w: E.w }); }
  for (const nd of RN.J) { const A = nd.A || []; A.sort((a, b) => a.ang - b.ang); const n = A.length; nd.y = Math.max(...A.map(a => a.w.y));
    for (let i = 0; i < n; i++) { const a = A[i]; let c = 0.5; for (const [j, sg] of [[(i + 1) % n, 1], [(i - 1 + n) % n, -1]]) { if (j === i) continue; const b = A[j]; let th = sg > 0 ? b.ang - a.ang : a.ang - b.ang; th = (th + Math.PI * 4) % (Math.PI * 2); if (th > 2.85) continue;
        const t = Math.max(0.28, th), rr = (a.w.side || b.w.side) ? (Math.max(RN_RANK[a.w.cls], RN_RANK[b.w.cls]) >= 3 ? 5.5 : 3.8) : 1.8; c = Math.max(c, (b.hw + a.hw * Math.cos(t)) / Math.sin(t) + rr / Math.tan(t / 2)); }
      const E = a.E, other = a.end ? E.a : E.b; c = Math.min(c, 38, other ? E.L * 0.48 : Math.max(0, E.L - 2)); a.c = c; if (a.end) E.cb = c; else E.ca = c; }
    // aynı kenarın iki ucu da kesiliyorsa (kısa ara yol) toplamı uzunluğu aşmasın
  }
  for (const E of RN.edges) if (E.ca + E.cb > E.L - 0.2) { const k = Math.max(0, E.L - 0.2) / (E.ca + E.cb || 1); E.ca *= k; E.cb *= k; }
  for (const nd of RN.J) for (const a of nd.A || []) a.c = a.end ? a.E.cb : a.E.ca;
  // 6) çift yönlü bölünmüş yolların karşı şeridi (refüj genişliği), köşe bazında
  const SG = new Map(), SGC = 40; RN.ways.forEach((w, wi) => { for (let i = 0; i + 1 < w.R.length; i++) { const a = w.R[i], b = w.R[i + 1], k = Math.floor((a[0] + b[0]) / 2 / SGC) * 100000 + Math.floor((a[1] + b[1]) / 2 / SGC); let l = SG.get(k); if (!l) SG.set(k, l = []); l.push([a, b, w]); } });
  // her köşede: sol/sağdaki paralel yola boşluk. Karşı yönlü tek yön solda → refüj (E.G). Herhangi bir paralel yol üst üste biniyorsa kenar ek yerine çekilir (E.HL / E.HR)
  for (const E of RN.edges) { const w = E.w, R = E.R, n = R.length; const G = new Float32Array(n).fill(-99), GL = new Float32Array(n).fill(9), GR = new Float32Array(n).fill(9); let any = false;
    for (let i = 0; i < n; i++) { const a = R[Math.max(0, i - 1)], b = R[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, lx = uz, lz = -ux; // sol = refüj tarafı (sağdan akış)
      let best = 1e9; const ci = Math.floor(R[i][0] / SGC), cj = Math.floor(R[i][1] / SGC);
      for (let p = ci - 1; p <= ci + 1; p++) for (let q = cj - 1; q <= cj + 1; q++) for (const [s0, s1, o] of SG.get(p * 100000 + q) || []) { if (o === w) continue; const sx = s1[0] - s0[0], sz = s1[1] - s0[1], sl = Math.hypot(sx, sz) || 1, dot = (sx * ux + sz * uz) / sl; if (Math.abs(dot) < 0.85) continue;
        let t = ((R[i][0] - s0[0]) * sx + (R[i][1] - s0[1]) * sz) / (sl * sl); if (t < -0.05 || t > 1.05) continue; t = Math.max(0, Math.min(1, t)); const px = s0[0] + sx * t - R[i][0], pz = s0[1] + sz * t - R[i][1], side = px * lx + pz * lz;
        const g = Math.hypot(px, pz) - w.hw - o.hw; if (g < 0.6 - w.hw - o.hw || g > 16) continue;
        if (g < 0) { any = true; if (side > 0) GL[i] = Math.min(GL[i], g); else GR[i] = Math.min(GR[i], g); }
        if (w.ow && o.ow && dot < -0.85 && side > 0 && g < best) best = g; }
      if (best < 1e8) G[i] = best; }
    if (w.ow) E.G = G; E.pr = w.ow && G.some(g => g > -90);
    if (any) { if (GL.some(g => g < 0)) E.HL = Float32Array.from(GL, g => g < 0 ? Math.max(1.0, w.hw + g / 2) : w.hw); if (GR.some(g => g < 0)) E.HR = Float32Array.from(GR, g => g < 0 ? Math.max(1.0, w.hw + g / 2) : w.hw); } }
  // göbek: halka kolları kısa kesilir (halka çizgisi kavşakta kaybolmasın), giriş kolları en çok 14 m
  rnRings(); for (const E of RN.edges) { if (E.rg) { if (E.a && E.a.ring) E.ca = Math.min(E.ca, 6); if (E.b && E.b.ring) E.cb = Math.min(E.cb, 6); } else { if (E.a && E.a.ring) E.ca = Math.min(E.ca, 14); if (E.b && E.b.ring) E.cb = Math.min(E.cb, 14); } }
  for (const nd of RN.J) for (const a of nd.A || []) a.c = a.end ? a.E.cb : a.E.ca;
  RN.ready = true; }
// ---------- çizim yardımcıları ----------
// kenar çerçevesi: köşelerde gönye (miter) normalleri, birikimli uzunluk
function rnFrame(E) { if (E.F) return E.F; const R = E.R, n = R.length, S = [0], NX = [], NZ = [], K = []; for (let i = 1; i < n; i++) S.push(S[i - 1] + Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]));
  for (let i = 0; i < n; i++) { const p = R[Math.max(0, i - 1)], q = R[i], r = R[Math.min(n - 1, i + 1)]; let ax = q[0] - p[0], az = q[1] - p[1], bx = r[0] - q[0], bz = r[1] - q[1]; const la = Math.hypot(ax, az), lb = Math.hypot(bx, bz);
    if (la < 1e-6) { ax = bx; az = bz; } if (lb < 1e-6) { bx = ax; bz = az; } const l1 = Math.hypot(ax, az) || 1, l2 = Math.hypot(bx, bz) || 1; const n1x = az / l1, n1z = -ax / l1, n2x = bz / l2, n2z = -bx / l2; // sol normal
    let mx = n1x + n2x, mz = n1z + n2z; const ml = Math.hypot(mx, mz) || 1; mx /= ml; mz /= ml; const k = 1 / Math.max(0.45, mx * n1x + mz * n1z); NX.push(mx); NZ.push(mz); K.push(Math.min(2.2, k)); }
  return E.F = { S, NX, NZ, K, L: S[n - 1] }; }
// s mesafesindeki nokta + yön (çizgi/zebra/ok yerleşimi)
function rnAt(E, s) { const F = rnFrame(E), R = E.R, S = F.S; let i = 0; while (i < S.length - 2 && S[i + 1] < s) i++; const L = S[i + 1] - S[i] || 1, t = Math.max(0, Math.min(1, (s - S[i]) / L)), a = R[i], b = R[i + 1];
  const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, ux, uz, lx: uz, lz: -ux, e: E.E ? E.E[i] + (E.E[i + 1] - E.E[i]) * t : 0 }; }
// [s0,s1] aralığında, o1..o2 yanal ofset bandı (sol +). o1/o2 sayı ya da köşe indisine göre fonksiyon. y sabit (araziye kesilir) ya da köprüde köşe başına
function rnBand(A, E, s0, s1, o1, o2, y, c, surf, down) { const F = rnFrame(E), R = E.R, S = F.S, n = R.length; if (s1 - s0 < 0.05) return; const pts = []; const O1 = typeof o1 === 'function' ? o1 : () => o1, O2 = typeof o2 === 'function' ? o2 : () => o2;
  const push = (i, x, z, nx, nz, k, e) => { const a = O1(i), b = O2(i); pts.push([x + nx * a * k, z + nz * a * k, x + nx * b * k, z + nz * b * k, e]); };
  { const p = rnAt(E, s0); const i = Math.max(0, S.findIndex(v => v > s0) - 1); push(i, p.x, p.z, p.lx, p.lz, 1, p.e); }
  for (let i = 0; i < n; i++) if (S[i] > s0 + 0.02 && S[i] < s1 - 0.02) push(i, R[i][0], R[i][1], F.NX[i], F.NZ[i], F.K[i], E.E ? E.E[i] : 0);
  { const p = rnAt(E, s1); const i = Math.min(n - 1, Math.max(0, S.findIndex(v => v >= s1))); push(i, p.x, p.z, p.lx, p.lz, 1, p.e); }
  SURF = surf || 0; const el = down || (!!E.E && pts.some(p => Math.abs(p[4]) > 0.01));
  for (let k = 0; k + 1 < pts.length; k++) { const P = pts[k], Q = pts[k + 1];
    if (el && (down || Math.abs(P[4]) > 0.01 || Math.abs(Q[4]) > 0.01)) { /* yalnız gerçekten yükselen parça kesilmeden; düz kısım araziye kesilir (yoksa asfalt çizginin üstüne çıkıyordu) */ triEmit3(A, P[0], y + P[4], P[1], Q[0], y + Q[4], Q[1], Q[2], y + Q[4], Q[3], c, down); triEmit3(A, P[0], y + P[4], P[1], Q[2], y + Q[4], Q[3], P[2], y + P[4], P[3], c, down); }
    else { triUp(A, P[0], P[1], Q[0], Q[1], Q[2], Q[3], y, c.r, c.g, c.b); triUp(A, P[0], P[1], Q[2], Q[3], P[2], P[3], y, c.r, c.g, c.b); } }
  SURF = 0; return pts; }
// eğimli üçgen (köprü/rampa): yukarı bakacak sırayla
function triEmit3(A, ax, ay, az, bx, by, bz, cx, cy, cz, c, down) { const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if ((ny < 0) !== !!down) { [bx, by, bz, cx, cy, cz] = [cx, cy, cz, bx, by, bz]; nx = -nx; ny = -ny; nz = -nz; } const l = Math.hypot(nx, ny, nz) || 1; A.p.push(ax, ay, az, bx, by, bz, cx, cy, cz); if (A.s) A.s.push(SURF, SURF, SURF); if (A.n) for (let k = 0; k < 3; k++) A.n.push(nx / l, ny / l, nz / l); if (A.c) for (let k = 0; k < 3; k++) A.c.push(c.r, c.g, c.b); if (DBG) dbgTag(A); }
// dikey yüz (bordür, kaldırım kenarı, korkuluk): n yönüne bakar; uzun yüzler araziye uysun diye ≤6 m parçalara bölünür
function wallQ(A, x1, z1, x2, z2, ya0, ya1, yb0, yb1, nx, nz, c) { const L = Math.hypot(x2 - x1, z2 - z1), m = Math.max(1, Math.ceil(L / 10));
  for (let k = 0; k < m; k++) { const t0 = k / m, t1 = (k + 1) / m, X0 = x1 + (x2 - x1) * t0, Z0 = z1 + (z2 - z1) * t0, X1 = x1 + (x2 - x1) * t1, Z1 = z1 + (z2 - z1) * t1, b0 = ya0 + (yb0 - ya0) * t0, u0 = ya1 + (yb1 - ya1) * t0, b1 = ya0 + (yb0 - ya0) * t1, u1 = ya1 + (yb1 - ya1) * t1;
    const v = [[X0, b0, Z0], [X1, b1, Z1], [X1, u1, Z1], [X0, u0, Z0]]; const ex = v[1][0] - v[0][0], ez = v[1][2] - v[0][2]; // (e × yukarı) · n > 0 ise sıra doğru
    const ok = (ez * 1 - 0) * nx + (0 - ex * 1) * nz < 0; const o = ok ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const j of o) { A.p.push(...v[j]); if (A.s) A.s.push(0); A.n.push(nx, 0, nz); A.c.push(c.r, c.g, c.b); } } }
// band kenarı boyunca dikey yüz: pts = rnBand çıktısı, side 0 = iç kenar (o1), 1 = dış (o2)
function rnEdgeWall(A, pts, side, y0, y1, c, flip) { for (let k = 0; k + 1 < pts.length; k++) { const P = pts[k], Q = pts[k + 1], x1 = P[side * 2], z1 = P[side * 2 + 1], x2 = Q[side * 2], z2 = Q[side * 2 + 1], ox = P[2 - side * 2], oz = P[3 - side * 2];
    const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz); if (l < 0.01) continue; let nx = dz / l, nz = -dx / l; if ((ox - x1) * nx + (oz - z1) * nz > 0) { nx = -nx; nz = -nz; } if (flip) { nx = -nx; nz = -nz; }
    wallQ(A, x1, z1, x2, z2, y0 + P[4], y1 + P[4], y0 + Q[4], y1 + Q[4], nx, nz, c); } }
// dekal dörtgen: merkez (x,z), yön (ux,uz), boy uzunluk/2, en/2
function decQ(A, x, z, ux, uz, hl, hwd, y, c) { const lx = uz, lz = -ux; triUp(A, x - ux * hl + lx * hwd, z - uz * hl + lz * hwd, x + ux * hl + lx * hwd, z + uz * hl + lz * hwd, x + ux * hl - lx * hwd, z + uz * hl - lz * hwd, y, c.r, c.g, c.b);
  triUp(A, x - ux * hl + lx * hwd, z - uz * hl + lz * hwd, x + ux * hl - lx * hwd, z + uz * hl - lz * hwd, x - ux * hl - lx * hwd, z - uz * hl - lz * hwd, y, c.r, c.g, c.b); }
function decPoly(A, pts, y, c) { for (let k = 1; k + 1 < pts.length; k++) triUp(A, pts[0][0], pts[0][1], pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], y, c.r, c.g, c.b); }
function rnDec(x, z) { return chunk(x, z).d; }

// ---------- YOL AĞI v2: çizim ----------
const RY = 0.15, RYB = 0.17; // araç yolu yüzeyi (metrobüs yolu biraz üstte); kaldırım RY + CURB
const RN_COL = { motorway: [.72, .72, .74], trunk: [.72, .72, .74], primary: [.76, .76, .78], secondary: [.8, .8, .82], tertiary: [.84, .84, .85], busway: [.82, .7, .7] };
const rnCol = cls => PBR ? new THREE.Color(...(RN_COL[cls] || [.88, .88, .88])) : col(ROAD[cls][1]);
const WET = GU.uWet; // ıslak zemin (yağmur için hazır): 0 kuru, 1 sırılsıklam
// uzun bantlar ≤60 m parçalara bölünür, her parça kendi chunk'ına (uzak chunk gizlenince yakındaki yol kaybolmasın)
function rnBandL(L, E, s0, s1, o1, o2, y, c, surf, down) { const out = []; if (s1 - s0 < 0.05) return out; const n = Math.max(1, Math.ceil((s1 - s0) / 60));
  for (let k = 0; k < n; k++) { const a = s0 + (s1 - s0) * k / n, b = s0 + (s1 - s0) * (k + 1) / n, p = rnAt(E, (a + b) / 2); const pts = rnBand(chunk(p.x, p.z)[L], E, a, b, o1, o2, y, c, surf, down); if (pts) { if (out.length) pts.shift(); out.push(...pts); } } return out; }
// eğik şerit (bariyer yüzü): o1'de y1, o2'de y2 yüksekliğinde
function rnStrip(E, s0, s1, o1, y1, o2, y2, c) { const F = rnFrame(E), R = E.R, S = F.S, n = R.length; if (s1 - s0 < 0.05) return; const pts = [];
  const add = (x, z, nx, nz, k, e) => pts.push([x + nx * o1 * k, z + nz * o1 * k, x + nx * o2 * k, z + nz * o2 * k, e]);
  { const p = rnAt(E, s0); add(p.x, p.z, p.lx, p.lz, 1, p.e); } for (let i = 0; i < n; i++) if (S[i] > s0 + 0.02 && S[i] < s1 - 0.02) add(R[i][0], R[i][1], F.NX[i], F.NZ[i], F.K[i], E.E ? E.E[i] : 0); { const p = rnAt(E, s1); add(p.x, p.z, p.lx, p.lz, 1, p.e); }
  for (let k = 0; k + 1 < pts.length; k++) { const P = pts[k], Q = pts[k + 1], A = chunk((P[0] + Q[2]) / 2, (P[1] + Q[3]) / 2).f; SURF = 0;
    triEmit3(A, P[0], y1 + P[4], P[1], Q[0], y1 + Q[4], Q[1], Q[2], y2 + Q[4], Q[3], c); triEmit3(A, P[0], y1 + P[4], P[1], Q[2], y2 + Q[4], Q[3], P[2], y2 + P[4], P[3], c); } }
// band kenarına dikey yüz, chunk'a göre
function rnWall(pts, side, y0, y1, c, flip) { for (let k = 0; k + 1 < pts.length; k++) { const P = pts[k], Q = pts[k + 1]; rnEdgeWall(chunk(P[side * 2], P[side * 2 + 1]).f, [P, Q], side, y0, y1, c, flip); } }
// küçük dekal: yükseltilmiş yerde (köprü) eğimsiz düz
function decQe(x, z, ux, uz, hl, hwd, y, c, e) { const A = rnDec(x, z); if (!(Math.abs(e) > 0.01)) return decQ(A, x, z, ux, uz, hl, hwd, y, c); const lx = uz, lz = -ux, Y = y + e, p = [[x - ux * hl + lx * hwd, z - uz * hl + lz * hwd], [x + ux * hl + lx * hwd, z + uz * hl + lz * hwd], [x + ux * hl - lx * hwd, z + uz * hl - lz * hwd], [x - ux * hl - lx * hwd, z - uz * hl - lz * hwd]];
  triEmit3(A, p[0][0], Y, p[0][1], p[1][0], Y, p[1][1], p[2][0], Y, p[2][1], c); triEmit3(A, p[0][0], Y, p[0][1], p[2][0], Y, p[2][1], p[3][0], Y, p[3][1], c); }
function decPolyE(pts, y, c, e) { const A = rnDec(pts[0][0], pts[0][1]); if (!(Math.abs(e) > 0.01)) return decPoly(A, pts, y, c); for (let k = 1; k + 1 < pts.length; k++) triEmit3(A, pts[0][0], y + e, pts[0][1], pts[k][0], y + e, pts[k][1], pts[k + 1][0], y + e, pts[k + 1][1], c); }
// ---------- yükseklik ızgarası kayıtları ----------
function hPut(s, x0, x1, z0, z1) { for (let i = Math.floor(x0 / HG); i <= Math.floor(x1 / HG); i++) for (let j = Math.floor(z0 / HG); j <= Math.floor(z1 / HG); j++) { const k = i * 100000 + j; let l = hGrid.get(k); if (!l) hGrid.set(k, l = []); l.push(s); } }
/* ===== ALT GEÇİT (tünel): yol rampayla iner, iki yanda istinat duvarı, tam derin kısımda üstü kapalı (üstteki yol köprü gibi geçer).
   Zemin o şeritte gölgelendiricide delinir (HOLE maskesi), groundH orada yerin altını da görür. ===== */
const HOLE = { segs: [], boxes: [], n: 0, img: null, T: 256, A: 8 };
const HOLEU = { uHoleT: { value: null }, uHB: { value: Array.from({ length: 32 }, () => new THREE.Vector4()) }, uHN: { value: 0 } };
function rnTrench(E, s0, s1, conc, concD) { const w = E.w, hw = w.hw, y = w.y, W1 = hw + 0.9, W2 = hw + 1.3, TOP = 0.45;
  const deep = s => rnE(E, s) < -0.12;
  for (const [a, b] of rnRuns(Math.max(0, s0 - 30), Math.min(E.L, s1 + 30), deep, 1)) {
    /* [5]: başta yuvarlak (iç ek yeri ya da kavşakta derin uç), [6]: sonda yuvarlak. Rampa ucunda yuvarlak uç duvarın ötesine taşıp gökyüzü görünen boşluk açıyordu */
    for (let s = a; s < b; s += 5) { const e = Math.min(b, s + 5), p = rnAt(E, s), q = rnAt(E, e); HOLE.segs.push([p.x, p.z, q.x, q.z, hw + 0.35, s > a || (s < 0.5 && deep(s)), e >= b && e > E.L - 0.5 && deep(e)]); }
    { const fl = rnBandL('f', E, a, b, -W1, -hw, y - 0.01, concD, S_ASF), fr = rnBandL('f', E, a, b, hw, W1, y - 0.01, concD, S_ASF); /* asfalt yüzeyi: delik gölgelendiricisi sığ rampada bunu silmesin (eskiden gökyüzü görünüyordu) */ /* yol kenarı ile duvar arası zemin de basılabilir (eskiden kayıtsızdı, delikten düşülüyordu) */ hBand(fl, fl, y - 0.01); hBand(fr, fr, y - 0.01); rnBandL('f', E, a, b, -W2, W2, y - 0.06, concD, S_ASF); /* tam genişlik alt taban: bantlar arası çatlaktan/delikten gökyüzü (mavi şerit) görünmesin */ }
    /* yolun ucunda hâlâ derinse: kavşak/kırılma köşesi sonra rnTrenchJoin ile kapatılır */
    for (const [s, d] of [[a, 1], [b, -1]]) if ((s < 0.5 || s > E.L - 0.5) && rnE(E, s) < -0.12) { const p = rnAt(E, s), k = (s < 0.5 ? 0 : 1); if (!(E.tj ||= [])[k]) E.tj[k] = { x: p.x, z: p.z, ux: p.ux * d, uz: p.uz * d, W1, W2, bot: y + p.e - 0.05, y }; }
    /* belediye alt geçidi kutusunun içinde yol başına duvar yok (kutunun kendi duvarı/kolonları var); rampada başka derin yolun içine giren duvar parçası çizilmez (birleşme/ayrılma) */
    for (const [a2, b2] of rnRuns(a, b, s => { const p = rnAt(E, s); return !bltIn(p.x, p.z); }, 0.5)) for (const sg of [1, -1]) { let P = null;
      for (let s = a2, last = false; !last; s += 4) { if (s >= b2) { s = b2; last = true; } const p = rnAt(E, s), e = p.e, tp = w.tn && e < TN_H + 0.1 ? 0.13 : TOP; /* tünel kapağının üstünde korkuluk yok: kapakla aynı hizada biter (eskiden 0.45 m duvar yolu/otoparkı kesiyordu) */ const ix = p.x + p.lx * sg * W1, iz = p.z + p.lz * sg * W1, ox = p.x + p.lx * sg * W2, oz = p.z + p.lz * sg * W2, bot = y + e - 0.05;
        if (P && !rnDeepIn((P[0] + ix) / 2, (P[1] + iz) / 2, E) && !rnDeepIn(P[0], P[1], E) && !rnDeepIn(ix, iz, E)) { const A = chunk(ix, iz).f; wallQ(A, P[0], P[1], ix, iz, P[4], P[6], bot, tp, -p.lx * sg, -p.lz * sg, conc); wallQ(A, P[0], P[1], ix, iz, P[4], P[6], bot, tp, p.lx * sg, p.lz * sg, concD); /* arkası da: yan yana iki derin yolda karşıdan bakınca boşluk görünmesin */ wallQ(A, P[2], P[3], ox, oz, -0.3, P[6], -0.3, tp, p.lx * sg, p.lz * sg, concD);
          SURF = 0; triEmit3(A, P[0], P[6], P[1], ix, tp, iz, ox, tp, oz, concD); triEmit3(A, P[0], P[6], P[1], ox, tp, oz, P[2], P[6], P[3], concD);
          /* çarpışma: duvar (derinde yalnız alttakiler), üstte korkuluk yalnız başka yolun geçmediği yerde (yukarıdakiler düşmesin) */
          (RN.tw ||= []).push([P[0], P[1], ix, iz]); const sgm = addSeg(P[0], P[1], ix, iz); sgm.hy = (P[5] + e) / 2 + y; if (tp > 0.2 && P[6] > 0.2 && rnFree((P[2] + ox) / 2, (P[3] + oz) / 2, E) && rnFree((P[0] + ix) / 2, (P[1] + iz) / 2, E)) { const t = addSeg(P[2], P[3], ox, oz); t.hy = 0.3; } }
        P = [ix, iz, ox, oz, bot, e, tp]; } } }
  /* tam derin (tünel) kısım: kapak (üstü yürünebilir zemin, altı tavan) + ağız yüzleri */
  if (E.w.tn) { const full = s => rnE(E, s) < TN_H + 0.1, EE = E.E;
    for (const [a, b] of rnRuns(s0, s1, s => { if (!full(s)) return false; const p = rnAt(E, s); return !bltIn(p.x, p.z); }, 1)) { if (b - a < 4) continue; E.E = null; rnBandL('f', E, a, b, -W2, W2, 0.135, col('#b9b4aa'), PBR ? S_PAV : 0); /* duvar başlıkları (0.13) ve kavşak zemini (0.14) arasında: aynı yükseklikte titriyordu */ rnBandL('f', E, a, b, -W2, W2, -0.75, concD, 0, true); E.E = EE;
      for (let s = a; s < b; s += 4) { const p = rnAt(E, s), q = rnAt(E, Math.min(b, s + 4)); hSeg(p.x, p.z, q.x, q.z, W2, 0.13, 0.13); }
      for (const [s, d] of [[a, -1], [b, 1]]) { const p = rnAt(E, s), x1 = p.x - p.lx * W2, z1 = p.z - p.lz * W2, x2 = p.x + p.lx * W2, z2 = p.z + p.lz * W2; wallQ(chunk(p.x, p.z).f, x1, z1, x2, z2, -0.75, 0.13, -0.75, 0.13, p.ux * d, p.uz * d, conc); } } } }
// nokta başka bir derin yolun asfaltı üstünde mi (8 m ızgara, 2 m örnek)
function rnDeepIn(x, z, E) { if (!RN.dg) { RN.dg = new Map(); for (const F of RN.edges) if (F.E && F.E.some(v => v < -0.12)) for (let s = 0; s <= F.L; s += 2) { const p = rnAt(F, s); if (p.e >= -0.12) continue; const k = Math.floor(p.x / 8) * 100000 + Math.floor(p.z / 8); let l = RN.dg.get(k); if (!l) RN.dg.set(k, l = []); l.push([p.x, p.z, p.ux, p.uz, F.w.hw, F]); } }
  const i0 = Math.floor(x / 8), j0 = Math.floor(z / 8); for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const q of RN.dg.get(i * 100000 + j) || []) { if (q[5].w === E.w) continue; const dx = x - q[0], dz = z - q[1]; if (Math.abs(dx * q[2] + dz * q[3]) < 1.1 && Math.abs(dx * q[3] - dz * q[2]) < q[4] + 0.2) return true; } return false; }
// derin yol uçları aynı düğümde buluşuyorsa: aradaki dış köşede (≥ ~170°) istinat duvarını yay şeklinde devam ettir, delik/boşluk kalmasın
function rnTrenchJoin(conc, concD) { const G = new Map();
  for (const E of RN.edges) if (E.tj) for (const t of E.tj) if (t) { const k = Math.round(t.x * 2) + ',' + Math.round(t.z * 2); let l = G.get(k); if (!l) { l = []; G.set(k, l); } l.push(t); }
  let n = 0; const ang = (x, z) => Math.atan2(z, x), TOP = 0.45, TAU = Math.PI * 2;
  for (const L of G.values()) { const N = L[0]; if (L.length > 2 || bltIn(N.x, N.z, 2)) continue; /* 3 kollu derin birleşme: duvarı rnDeepIn keser, yay yolu kesmesin */ L.forEach(t => t.a = ang(t.ux, t.uz)); L.sort((p, q) => p.a - q.a);
    for (let i = 0; i < L.length; i++) { const A = L[i], B = L[(i + 1) % L.length]; if (L.length < 2) break; let d = B.a - A.a; if (d <= 0) d += TAU;
      if (d < Math.PI * 0.94) continue; /* iç köşe: duvarlar zaten kesişiyor */
      /* A'nın sektöre bakan yanı (+90°), B'nin sektöre bakan yanı (-90°): yay A.a+90° → B.a-90° */
      const R1 = Math.min(A.W1, B.W1), R2 = Math.max(A.W2, B.W2), a0 = A.a + Math.PI / 2, a1 = A.a + d - Math.PI / 2, sp = a1 - a0; if (sp < 0.02) continue;
      const m = Math.max(1, Math.ceil(sp / 0.2)), bot = Math.min(A.bot, B.bot), Ch = chunk(N.x, N.z).f; let P = null; n++;
      /* yarıçap: uçlardaki duvar mesafesinden yaya yumuşak geçiş */
      for (let k = 0; k <= m; k++) { const t = k / m, aa = a0 + sp * t, r1 = A.W1 + (B.W1 - A.W1) * t, r2 = A.W2 + (B.W2 - A.W2) * t, c = Math.cos(aa), sn = Math.sin(aa), ix = N.x + c * r1, iz = N.z + sn * r1, ox = N.x + c * r2, oz = N.z + sn * r2;
        if (P) { wallQ(Ch, P[0], P[1], ix, iz, bot, TOP, bot, TOP, -c, -sn, conc); wallQ(Ch, P[0], P[1], ix, iz, bot, TOP, bot, TOP, c, sn, concD); wallQ(Ch, P[2], P[3], ox, oz, -0.3, TOP, -0.3, TOP, c, sn, concD); SURF = 0; triEmit3(Ch, P[0], TOP, P[1], ix, TOP, iz, ox, TOP, oz, concD); triEmit3(Ch, P[0], TOP, P[1], ox, TOP, oz, P[2], TOP, P[3], concD);
          triEmit3(Ch, N.x, bot + 0.03, N.z, P[0], bot + 0.03, P[1], ix, bot + 0.03, iz, concD);
          (RN.tw ||= []).push([P[0], P[1], ix, iz]); const g = addSeg(P[0], P[1], ix, iz); g.hy = bot + 1; const g2 = addSeg(P[2], P[3], ox, oz); g2.hy = 0.3; }
        P = [ix, iz, ox, oz]; } } }
  if (n) console.log('yol ağı: tünel köşe birleşimi', n); }
/* belediye alt geçidi kutusu (sokak görünümü: düz tavan + enine kirişler, şerit aralarında kolon sırası + boyuna kiriş + bariyer, panel kaplı yan duvarlar, duvar üstü lambalar; üstü tek parça meydan) */
function bltBuild(conc, concD) { const B = BLT; if (!RN.edges.some(E => E.E && E.E.some(v => v < -6) && bltIn(E.R[0][0], E.R[0][1], 30))) return;
  const L = B.T1 - B.T0, BX = { R: [bltP(B.T0, 0), bltP(B.T1, 0)], E: null, w: { hw: 0 }, L }, ry = Math.atan2(B.ux, B.uz), FL = TN_H + 0.055, CE = -0.75, BM = CE - 0.7, nc = (B.N0 + B.N1) / 2, hwB = (B.N1 - B.N0) / 2;
  const CC = '#d6d1c7', CD = '#bdb8ae', LT = '#fff4cf', wallC = col('#e4ded1');
  /* kapak üstü meydan (0.135, yürünür), altı tavan; taban dolgusu yollar arasını kapatır (yol tabanı -6.61'in 3.5 cm altı) */
  rnBandL('f', BX, 0, L, -B.N1, -B.N0, 0.135, col('#c4bfb4'), PBR ? S_PAV : 0); rnBandL('f', BX, 0, L, -B.N1, -B.N0, CE, col('#d0cbc1'), 0, true); rnBandL('f', BX, 0, L, -B.N1, -B.N0, FL, concD, 0);
  { const p = bltP(B.T0, nc), q = bltP(B.T1, nc); hSeg(p[0], p[1], q[0], q[1], hwB, 0.135, 0.135); hSeg(p[0], p[1], q[0], q[1], hwB, FL, FL); }
  /* enine kirişler: 2.5 m arayla, arazi kaymasına uysun diye 4 parça */
  for (let t = B.T0 + 1.25; t < B.T1; t += 2.5) for (let k = 0; k < 4; k++) { const [x, z] = bltP(t, B.N0 + hwB * 2 * (k + 0.5) / 4); addGeo('box', x, CE - 0.21, z, hwB / 2, 0.42, 0.3, ry, CD); }
  /* kolon sıraları: 8 m arayla kolon, üstte boyuna kiriş + altında lamba, dipte beton sırt + iki yanda çelik bariyer; çarpışma tek çizgi */
  for (const rn of B.ROWS) { for (let t = B.T0 + 4; t < B.T1 - 2; t += 8) { const [x, z] = bltP(t, rn); addGeo('box', x, (FL + BM) / 2, z, 0.8, BM - FL, 1.4, ry, CC); const [lx, lz] = bltP(t + 4, rn); addGeo('box', lx, BM - 0.03, lz, 0.32, 0.06, 1.4, ry, LT); }
    for (let t = B.T0; t < B.T1 - 0.1; t += 16) { const t2 = Math.min(B.T1, t + 16), [x, z] = bltP((t + t2) / 2, rn); addGeo('box', x, CE - 0.35, z, 1.0, 0.7, t2 - t, ry, CD); addGeo('box', x, FL + 0.2, z, 0.6, 0.4, t2 - t, ry, CC);
      for (const o of [-0.34, 0.34]) { const [rx, rz] = bltP((t + t2) / 2, rn + o); addGeo('box', rx, FL + 0.72, rz, 0.06, 0.3, t2 - t, ry, '#a3aab0'); }
      const p = bltP(t, rn), q = bltP(t2, rn), g = addSeg(p[0], p[1], q[0], q[1]); g.hy = TN_H + 1.45; /* tel çit: zıplayarak da geçilmez (h-2.2 … h+1 arası) */ } }
  /* yan duvarlar: açık renk panel (4 m'de bir derz), üstte lamba sırası */
  for (const [n, sg] of [[B.N0 + 0.45, 1], [B.N1 - 0.45, -1]]) for (let t = B.T0; t < B.T1 - 0.1; t += 8) { const t2 = Math.min(B.T1, t + 8), [x1, z1] = bltP(t, n), [x2, z2] = bltP(t2, n);
    wallQ(chunk((x1 + x2) / 2, (z1 + z2) / 2).f, x1, z1, x2, z2, FL, CE, FL, CE, -B.uz * sg, B.ux * sg, wallC); const g = addSeg(x1, z1, x2, z2); g.hy = TN_H + 0.15;
    for (let tt = t + 2; tt < t2 - 0.5; tt += 4) { const [x, z] = bltP(tt, n + sg * 0.03); addGeo('box', x, (FL + CE) / 2, z, 0.06, CE - FL, 0.08, ry, '#bfb8aa'); }
    const [x, z] = bltP(Math.min(t + 4, (t + t2) / 2), n + sg * 0.15); addGeo('box', x, CE - 0.9, z, 0.3, 0.24, 1.4, ry, LT); }
  /* ağızlar: yol açıklıkları dışında taban→kiriş altı dolu yüz; üstte kiriş + meydan korkuluğu (1 m) tek kutu */
  for (const [T, d] of [[B.T0, -1], [B.T1, 1]]) { const ops = [];
    for (const F of RN.edges) { if (!F.E || !F.E.some(v => v < -0.12)) continue; for (let s = 0; s < F.L; s += 1) { const p = rnAt(F, s), q = rnAt(F, Math.min(F.L, s + 1)), /* son kısa parça da (eskiden ağza değen <1 m'lik uç atlanıyor, şerit duvarla kapanıyordu) */ [tp, np] = bltTN(p.x, p.z), [tq] = bltTN(q.x, q.z); if ((tp - T) * (tq - T) <= 0 && np > B.N0 - 5 && np < B.N1 + 5) { ops.push([np - F.w.hw - 0.9, np + F.w.hw + 0.9]); break; } } }
    ops.sort((a, b) => a[0] - b[0]); const solid = []; let c = B.N0; for (const [o0, o1] of ops) { if (o0 > c) solid.push([c, o0]); c = Math.max(c, o1); } if (c < B.N1) solid.push([c, B.N1]);
    for (const [n0, n1] of solid) { const [x1, z1] = bltP(T, n0), [x2, z2] = bltP(T, n1), A = chunk((x1 + x2) / 2, (z1 + z2) / 2).f; wallQ(A, x1, z1, x2, z2, FL, BM, FL, BM, -B.ux * d, -B.uz * d, wallC); wallQ(A, x1, z1, x2, z2, FL, BM, FL, BM, B.ux * d, B.uz * d, concD); }
    for (let n = B.N0; n < B.N1 - 0.1; n += 8) { const n2 = Math.min(B.N1, n + 8), [x, z] = bltP(T - d * 0.3, (n + n2) / 2); addGeo('box', x, (BM + 1.15) / 2, z, n2 - n, 1.15 - BM, 0.6, ry, '#cfc9bd'); const p = bltP(T - d * 0.3, n), q = bltP(T - d * 0.3, n2), g = addSeg(p[0], p[1], q[0], q[1]); g.hy = 0.3; } }
  BLT.on = true; console.log('belediye alt geçidi kutusu'); }
/* belediye meydanı (tünel kapağı üstü, yerler uydudan): basket sahası, oyun alanı, beyaz yelken gölgelik, WC, saksılı ağaç sıraları + bank + lamba. Model yereli: x = -n, z = t */
function bltPlaza() { const B = BLT; if (!RN.edges.some(E => E.E && E.E.some(v => v < -6) && bltIn(E.R[0][0], E.R[0][1], 30))) return; const ry = Math.atan2(B.ux, B.uz), m = new Model(B.O[0], B.O[1], ry), Y = 0.135;
  /* katmanlar ≥1.5 cm: kapak .135, renkli zemin .15, saha .165 */
  m.plane(19, 32, 2.6, -12.5, 0.15, '#a4493c'); m.plane(15, 28, 2.6, -12.5, 0.165, invCourtTex('basket', 15, 28));
  for (const s of [-1, 1]) { const z = -12.5 + s * 13.6; m.box(0.16, 3.4, 0.16, 2.6, Y + 1.7, z, '#5f6b73'); m.box(0.12, 0.12, 1.3, 2.6, Y + 3.35, z - s * 0.6, '#5f6b73', false); m.box(1.8, 1.05, 0.06, 2.6, Y + 3.5, z - s * 1.25, '#f5f5f5', false); m.box(0.46, 0.04, 0.46, 2.6, Y + 3.05, z - s * 1.55, '#ff5a00', false); }
  m.plane(16, 18, 3, 32, 0.15, '#b4533f');
  for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) m.box(0.15, 3.2, 0.15, 3 + a, Y + 1.6, 28 + b, '#2f6fb5', false);
  m.box(2.6, 0.15, 2.6, 3, Y + 1.5, 28, '#d9a43a', false); m.box(2.9, 0.5, 2.9, 3, Y + 3.3, 28, '#2f6fb5'); m.box(0.9, 0.12, 3.2, 3, Y + 1.0, 30.9, '#e0c23a', false); m.box(1.0, 0.45, 0.2, 3, Y + 1.25, 29.4, '#e0c23a', false);
  for (const s of [-1, 1]) m.box(0.12, 2.6, 0.12, 3 + s * 2.2, Y + 1.3, 37, '#3b4a57', false); m.box(4.6, 0.12, 0.12, 3, Y + 2.6, 37, '#3b4a57', false);
  for (const s of [-1, 1]) { m.box(0.03, 1.9, 0.03, 3 + s * 0.9, Y + 1.6, 37, '#888888', false); m.box(0.5, 0.06, 0.25, 3 + s * 0.9, Y + 0.6, 37, '#222222', false); }
  { const P = [], lp = (x, y, z) => [x, Y + y, z], sail = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c) /* iki yüz: mergeModel tek yüzlü malzemeye birleştirir */, M = [[-36, 5.2, 6], [-26, 3.4, 6], [-26, 5.2, 16], [-36, 3.4, 16], [-27, 3.6, 26], [-35, 5.0, 26]];
    sail(lp(...M[0]), lp(...M[1]), lp(...M[2]), lp(...M[3])); sail(lp(-35, 3.6, 16), lp(-27, 5.0, 16), lp(...M[4]), lp(...M[5]));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); m.g.add(new THREE.Mesh(g, lam('#f2f0ea')));
    for (const [x, y, z] of M) m.cyl(0.09, y, x, Y + y / 2, z, '#c9ccd0', 6, true); }
  m.box(4, 2.8, 6, -39, Y + 1.4, 9.6, '#d8d4cc'); m.box(4.6, 0.25, 6.6, -39, Y + 2.9, 9.6, '#5d6670', false); for (const o of [-1.4, 1.4]) m.box(0.05, 2.0, 0.9, -36.97, Y + 1.0, 9.6 + o, '#3b4048', false);
  const busy = (t, n) => (Math.abs(t + 12.5) < 18 && Math.abs(n + 2.6) < 11.5) || (Math.abs(t - 32) < 11 && Math.abs(n + 3) < 10) || (Math.abs(t - 16) < 13 && Math.abs(n - 31) < 8) || (Math.abs(t - 9.6) < 6 && n > 33);
  let k = 0; for (const n of [-15, 9, 24, 36]) for (let t = B.T0 + 8; t < B.T1 - 6; t += 11) { if (busy(t, n)) continue; m.box(1.8, 0.55, 1.8, -n, Y + 0.275, t, '#9a948a'); m.box(1.5, 0.06, 1.5, -n, Y + 0.56, t, '#4b3b2c', false); m.tree(-n, t, 0.8 + hash(t | 0, n | 0) * 0.3); if (k++ % 2 === 0) m.bench(-n - 1.9, t, Math.PI / 2); }
  for (const n of [-18, 40]) for (let t = B.T0 + 12; t < B.T1 - 6; t += 24) { if (busy(t, n)) continue; const [x, z] = m.w(-n, t); lamps.push([x, z, ry + (n < 0 ? Math.PI / 2 : -Math.PI / 2)]); }
  /* kolon sıraları arası tel çit (sokak görünümü): bariyer üstünden 1.7 m, tek ağ */
  { const FL = TN_H + 0.055, y0 = FL + 0.9, FH = 1.7, P = [], U = []; for (const n of B.ROWS) { const x = -n, z0 = B.T0 + 0.6, z1 = B.T1 - 0.6, Lr = z1 - z0, u = Lr / 0.6, v = FH / 0.6;
      P.push(x, y0, z0, x, y0, z1, x, y0 + FH, z1, x, y0, z0, x, y0 + FH, z1, x, y0 + FH, z0); U.push(0, 0, u, 0, u, v, 0, 0, u, v, 0, v); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals();
    m.g.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: fenceTex(), transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, color: 0xb0bec5 }))); }
  mergeModel(m); }
/* ===== E-5 METROBÜS DURAKLARI (OSM peron noktaları, sokak görünümü: refüjde peron, yeşil çelik çatı, korkuluk, uçta üst geçide merdiven). Peron iki metrobüs şeridinin arasına oyundaki gerçek boşluğa göre oturur ===== */
const STN_SPOTS = [['Beykent', -340, -2710], ['Cumhuriyet Mahallesi', 554, -2258], ['Beylikdüzü Belediye', 1196, -1935], ['Beylikdüzü', 1842, -1618], ['Güzelyurt', 2535, -1284], ['Haramidere', 3226, -1214]], STNS = [];
function stnPlan() { for (const [nm, cx, cz] of STN_SPOTS) { const C = [];
    for (const E of RN.edges) { if (E.w.cls !== 'busway') continue; let b = 1e9, bs = 0; for (let s = 0; s <= E.L; s += 1) { const p = rnAt(E, s), d = Math.hypot(p.x - cx, p.z - cz); if (d < b) { b = d; bs = s; } } if (b < 14) C.push({ E, s: bs, d: b }); }
    C.sort((a, b) => a.d - b.d); const A = C[0]; if (!A) continue; const pa = rnAt(A.E, A.s), B = C.find(c => { const q = rnAt(c.E, c.s); return q.ux * pa.ux + q.uz * pa.uz < -0.5; }); if (!B) continue;
    const near = (x, z) => { let b = 1e9, bp = null; for (let s = Math.max(0, B.s - 80); s <= Math.min(B.E.L, B.s + 80); s += 0.5) { const q = rnAt(B.E, s), d = Math.hypot(q.x - x, q.z - z); if (d < b) { b = d; bp = q; } } return [b, bp]; };
    const pts = []; for (const dir of [-1, 1]) for (let k = dir < 0 ? 1 : 0; k <= 27; k++) { const s = A.s + dir * k * 2; if (s < 0 || s > A.E.L) break; const p = rnAt(A.E, s), [d, q] = near(p.x, p.z), gap = d - A.E.w.hw - B.E.w.hw; if (gap < 2.8 || Math.abs(p.e) > 0.05) break;
      const o = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, hw: Math.min(3.2, (gap - 0.3) / 2), nx: (q.x - p.x) / d, nz: (q.z - p.z) / d }; if (dir < 0) pts.unshift(o); else pts.push(o); }
    if (pts.length >= 12) STNS.push({ nm, pts }); }
  console.log('metrobüs durağı', STNS.map(s => s.nm + ':' + s.pts.length * 2 + 'm').join(' ')); }
const stnHit = (x, z) => STNS.some(st => st.pts.some(o => Math.hypot(x - o.x, z - o.z) < o.hw + 1.5));
/* yukarı bakan dörtgen (sarılma yönü kendiliğinden düzeltilir) */
function quadUp(A, p0, p1, p2, p3, y0, y1, y2, y3, c) { const ux = p1[0] - p0[0], uz = p1[1] - p0[1], vx = p2[0] - p0[0], vz = p2[1] - p0[1]; if (uz * vx - ux * vz > 0) { triEmit3(A, p0[0], y0, p0[1], p1[0], y1, p1[1], p2[0], y2, p2[1], c); triEmit3(A, p0[0], y0, p0[1], p2[0], y2, p2[1], p3[0], y3, p3[1], c); } else { triEmit3(A, p0[0], y0, p0[1], p2[0], y2, p2[1], p1[0], y1, p1[1], c); triEmit3(A, p0[0], y0, p0[1], p3[0], y3, p3[1], p2[0], y2, p2[1], c); } }
function stnBuild() { const GR = '#3f7a52', GRD = '#2e5a3c', RL = '#c3cbd0', Y = 0.5, top = col('#bdb9b0'), side = col('#a9a6a0');
  for (const st of STNS) { const P = st.pts;
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / L, uz = (b.z - a.z) / L, ry = Math.atan2(ux, uz), mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2, hw = Math.min(a.hw, b.hw), A = chunk(mx, mz).f;
      const E = (o, sg) => [o.x + o.nx * o.hw * sg, o.z + o.nz * o.hw * sg]; SURF = PBR ? S_PAV : 0; quadUp(A, E(a, 1), E(b, 1), E(b, -1), E(a, -1), Y, Y, Y, Y, top); SURF = 0;
      for (const sg of [1, -1]) { const p = E(a, sg), q = E(b, sg); wallQ(A, p[0], p[1], q[0], q[1], 0.1, Y, 0.1, Y, a.nx * sg, a.nz * sg, side);
        const [fx, fz] = [p[0] - a.nx * sg * 0.15, p[1] - a.nz * sg * 0.15]; addGeo('box', fx, Y + 0.55, fz, 0.05, 1.1, 0.05, ry, RL); if (i % 5 !== 2) addGeo('box', (fx + q[0] - a.nx * sg * 0.15) / 2, Y + 1.1, (fz + q[1] - a.nz * sg * 0.15) / 2, 0.05, 0.05, L, ry, RL); }
      hSeg(a.x, a.z, b.x, b.z, hw, Y, Y);
      addGeo('box', mx, 4.25, mz, hw * 2 + 1.6, 0.14, L + 0.04, ry, GR); for (const sg of [1, -1]) addGeo('box', mx + a.nx * sg * (hw + 0.8), 4.12, mz + a.nz * sg * (hw + 0.8), 0.12, 0.4, L + 0.04, ry, GRD);
      if (i % 3 === 0) { addGeo('box', a.x, (Y + 4.2) / 2, a.z, 0.26, 4.2 - Y, 0.26, ry, GRD); addGeo('box', a.x, 4.0, a.z, hw * 2 + 1.2, 0.18, 0.2, ry, GRD); }
      if (i % 8 === 4) addGeo('box', mx, Y + 0.45, mz, 0.5, 0.1, 1.8, ry, '#6d7a83'); }
    for (const o of [P[1], P[P.length - 2]]) addGeo('box', o.x, Y + 1.2, o.z, Math.min(2.4, o.hw * 2 - 0.6), 2.4, 1.6, Math.atan2(-o.nz, o.nx), '#e9e7e1');
    const m = P[Math.floor(P.length / 2)]; for (const sg of [1, -1]) invSign(m.x + m.nx * sg * 0.05, m.z + m.nz * sg * 0.05, 3.55, Math.atan2(m.nx * sg, m.nz * sg), 'METROBÜS · ' + st.nm.toLocaleUpperCase('tr'), 5.2, 0.7, '#0b4f9c'); } }
/* ===== YAYA ÜST GEÇİTLERİ: OSM köprü işaretli yaya yolları (eskiden araç yolunun üstüne düz şerit olarak çiziliyordu). 6.8 m güverte, yeşil çatı, cam korkuluk, ara ayaklar; serbest uçta yola girmeyen yöne merdiven + asansör kulesi; metrobüs peronunun üstünden geçerken perona merdiven ===== */
function fbBuild(L) { const H = 6.8, FW = 1.6, sample = R => { const o = []; for (let i = 1; i < R.length; i++) { const a = R[i - 1], b = R[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0; t < l; t += 2) o.push([a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l]); } o.push(R[R.length - 1]); return o; }, plen = R => { let s = 0; for (let i = 1; i < R.length; i++) s += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); return s; };
  const BRS = []; for (const E of RN.edges) if (E.w.br) for (let t = 0; t <= E.L; t += 3) { const p = rnAt(E, t); BRS.push([p.x, p.z, p.ux, p.uz]); }
  const sideOfBr = S => { let n = 0; for (let i = 1; i < S.length; i++) { const dx = S[i][0] - S[i - 1][0], dz = S[i][1] - S[i - 1][1], l = Math.hypot(dx, dz) || 1; if (BRS.some(q => (q[0] - S[i][0]) ** 2 + (q[1] - S[i][1]) ** 2 < 144 && Math.abs((dx * q[2] + dz * q[3]) / l) > 0.8)) n++; } return n / Math.max(1, S.length - 1); };
  const keep = [], flat = []; for (const R of L) { const S = sample(R), onBr = S.filter(p => groundH(p[0], p[1], 20) > 1.2).length / S.length; if (onBr > 0.4 || sideOfBr(S) > 0.5) continue; /* araç köprüsünün üstündeki ya da yanındaki kaldırım (yonca kavşağında ayrı çatılı köprü oluyordu) */ (S.some(p => onCarriage(p[0], p[1], 0.3)) && plen(R) >= 25 ? keep : flat).push(R); }
  for (const R of flat.slice()) { const end = [R[0], R[R.length - 1]]; if (plen(R) < 25 && keep.some(K => K.some(v => end.some(e => Math.hypot(v[0] - e[0], v[1] - e[1]) < 3)))) { keep.push(R); flat.splice(flat.indexOf(R), 1); } }
  for (const R of flat) road('foot', R, 0);
  const osUsed = [], usedEl = new Set(), tower = (tx, tz, ry) => { addGeo('box', tx, (H + 3) / 2, tz, 2.8, H + 3, 2.8, ry, ST); addGeo('box', tx, (H + 3) / 2, tz, 2.9, H * 0.8, 2.2, ry, GL); for (const [ax, az, bx, bz] of [[-1.4, -1.4, 1.4, -1.4], [1.4, -1.4, 1.4, 1.4], [1.4, 1.4, -1.4, 1.4], [-1.4, 1.4, -1.4, -1.4]]) addSeg(tx + ax, tz + az, tx + bx, tz + bz); };
  const DK = '#8e9399', GL = '#9fb6c0', GRN = '#4b8a5c', ST = '#5d656d', freeAt = (x, z) => !onCarriage(x, z, 0.6) && !insideBuilding(x, z) && !stnHit(x, z), flights = [];
  const flight = (x0, z0, ux, uz, y0, y1, w) => { const Lf = (y0 - y1) / 0.6, x1 = x0 + ux * Lf, z1 = z0 + uz * Lf, lx = -uz * w / 2, lz = ux * w / 2, A = chunk((x0 + x1) / 2, (z0 + z1) / 2).f, c = col('#a7a49d');
    quadUp(A, [x0 + lx, z0 + lz], [x1 + lx, z1 + lz], [x1 - lx, z1 - lz], [x0 - lx, z0 - lz], y0, y1, y1, y0, c);
    for (const sg of [1, -1]) { wallQ(A, x0 + lx * sg, z0 + lz * sg, x1 + lx * sg, z1 + lz * sg, y0 - 0.5, y0 + 1.0, y1 - 0.05, y1 + 1.0, -uz * sg, ux * sg, col(GL)); const g = addSeg(x0 + lx * sg, z0 + lz * sg, x1 + lx * sg, z1 + lz * sg); g.hy = (y0 + y1) / 2; }
    hSeg(x0, z0, x1, z1, w / 2, y0, y1); flights.push([x0, z0, x1, z1]); };
  for (const R of keep) { const S = sample(R);
    for (let i = 1; i < S.length; i++) { const a = S[i - 1], b = S[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) continue; const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, ry = Math.atan2(ux, uz), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      addGeo('box', mx, H - 0.35, mz, FW * 2 + 0.4, 0.7, l + 0.02, ry, DK); for (const sg of [1, -1]) { addGeo('box', mx - uz * sg * FW, H + 0.6, mz + ux * sg * FW, 0.06, 1.2, l + 0.02, ry, GL); const g = addSeg(a[0] - uz * sg * FW, a[1] + ux * sg * FW, b[0] - uz * sg * FW, b[1] + ux * sg * FW); g.hy = H; }
      addGeo('box', mx, H + 2.9, mz, FW * 2 + 0.9, 0.14, l + 0.02, ry, GRN); if (i % 2 === 0) for (const sg of [1, -1]) addGeo('box', a[0] - uz * sg * (FW + 0.1), H + 1.45, a[1] + ux * sg * (FW + 0.1), 0.12, 2.9, 0.12, ry, ST);
      hSeg(a[0], a[1], b[0], b[1], FW, H, H); if (i % 11 === 5 && freeAt(a[0], a[1])) addGeo('box', a[0], (H - 0.7) / 2, a[1], 0.9, H - 0.7, 0.9, ry, '#9a9a96'); }
    /* serbest uç: merdiven + asansör kulesi */
    for (const [e, o] of [[R[0], R[1]], [R[R.length - 1], R[R.length - 2]]]) { if (keep.some(K => K !== R && K.some(v => Math.hypot(v[0] - e[0], v[1] - e[1]) < 4.5))) continue; /* OSM'de kol ucu köprü ucuna 3-4 m mesafede başlayabiliyor */ let dx = e[0] - o[0], dz = e[1] - o[1]; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
      /* OSM merdiveni varsa: gerçek yerinde ve yönünde (Marmarapark güney ucu gibi iki kol olabilir); asansör gerçek noktasında */
      const OS = XING.st.filter(S => Math.hypot(S[0][0] - e[0], S[0][1] - e[1]) < 6);
      if (OS.length) { for (const S of OS) { const B = S[S.length - 1]; let ux = B[0] - S[0][0], uz = B[1] - S[0][1]; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul; const y1 = stnHit(S[0][0] + ux * H / 0.6, S[0][1] + uz * H / 0.6) ? 0.5 : 0.12, d0 = Math.hypot(S[0][0] - e[0], S[0][1] - e[1]);
          if (d0 > 0.8) { addGeo('box', (S[0][0] + e[0]) / 2, H - 0.35, (S[0][1] + e[1]) / 2, 2.8, 0.7, d0 + 1.5, Math.atan2(S[0][0] - e[0], S[0][1] - e[1]), DK); hSeg(e[0], e[1], S[0][0], S[0][1], 1.4, H, H); }
          flight(S[0][0], S[0][1], ux, uz, H, y1, 2.2); osUsed.push([S[0][0], S[0][1]]); }
        for (const q of XING.el) if (Math.hypot(q[0] - e[0], q[1] - e[1]) < 12 && !usedEl.has(q)) { usedEl.add(q); tower(q[0], q[1], Math.atan2(dx, dz)); } continue; }
      if (stnHit(e[0], e[1])) continue; /* peronun üstünde biten kol: perona durak merdiveni iner */
      const cand = [[-dz, dx], [dz, -dx], [dx, dz]], Lf = H / 0.6, score = ([cx, cz]) => [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1.05].reduce((n, t) => { const x = e[0] + dx * 1.6 + cx * Lf * t, z = e[1] + dz * 1.6 + cz * Lf * t; return n + (insideBuilding(x, z) ? -3 : freeAt(x, z) ? 1 : 0); }, 0), stub = plen(R) < 25, sc = c => score(c) + (stub && c === cand[2] ? 4 : 0), [fx, fz] = cand.reduce((b, c) => sc(c) > sc(b) ? c : b); /* OSM'de kısa kol merdivenin yönünü gösterir: kısa kolda düz devam önce */ /* yol/bina en az kesen yön (eskiden hepsi doluysa düz yöne iniyordu) */
      const lx = e[0] + dx * 1.6, lz = e[1] + dz * 1.6; addGeo('box', lx, H - 0.35, lz, 3.4, 0.7, 3.4, Math.atan2(dx, dz), DK); hSeg(e[0], e[1], lx, lz, 1.7, H, H); flight(lx + fx * 1.7, lz + fz * 1.7, fx, fz, H, 0.12, 2.4);
      const tx = lx - fx * 3.2, tz = lz - fz * 3.2; if (freeAt(tx, tz)) tower(tx, tz, Math.atan2(dx, dz)); }
    /* metrobüs peronunun üstünden geçiyorsa perona merdiven */
    for (const st of STNS) { let best = null; for (const o of st.pts) for (const p of S) { const d = Math.hypot(p[0] - o.x, p[1] - o.z); if (d < 3 && (!best || d < best[0])) best = [d, o, st]; } if (!best) continue; const o = best[1], P = st.pts, k = P.indexOf(o), q = P[Math.min(P.length - 1, k + 1)] === o ? P[k - 1] : P[k + 1]; let ux = q.x - o.x, uz = q.z - o.z; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l; if (k > P.length / 2) { ux = -ux; uz = -uz; } if (osUsed.some(q => Math.hypot(q[0] - o.x, q[1] - o.z) < 25)) continue; /* OSM merdiveni zaten perona iniyor */ flight(o.x + ux * 1.7, o.z + uz * 1.7, ux, uz, H, 0.5, Math.min(2.2, o.hw * 2 - 0.5)); } }
  console.log('yaya üst geçidi', keep.length, 'parça, düz', flat.length); }
const EXTRA_B = [[[[-975.3, -3353.2], [-980.7, -3318.7], [-961.8, -3313.8], [-964.0, -3297.3], [-935.2, -3292.8], [-937.9, -3274.9], [-907.3, -3268.6], [-911.3, -3251.2], [-874.4, -3246.2], [-875.3, -3236.4], [-835.7, -3232.2], [-805.6, -3393.3], [-831.5, -3399.7], [-801.8, -3556.6], [-810.3, -3557.7], [-808.1, -3568.4], [-816.2, -3578.7], [-856.8, -3587.2], [-853.6, -3612.7], [-871.2, -3611.8], [-873.9, -3589.0], [-923.9, -3600.7], [-934.7, -3592.6], [-945.6, -3593.9], [-948.3, -3582.3], [-966.2, -3585.1], [-997.6, -3424.6], [-992.9, -3423.9], [-995.6, -3410.5], [-988.8, -3410.0], [-990.2, -3399.7], [-984.3, -3400.6], [-986.6, -3393.0], [-964.0, -3387.7], [-966.3, -3380.5], [-926.6, -3372.9], [-927.1, -3379.6], [-909.1, -3376.0], [-907.7, -3384.1], [-898.2, -3383.6], [-895.5, -3391.7], [-886.1, -3390.8], [-887.0, -3383.2], [-880.7, -3382.3], [-883.8, -3368.9], [-861.3, -3363.5], [-864.9, -3340.7], [-872.1, -3340.2], [-878.9, -3332.6]], 14, 'tuyap'],
  [[[-751.5, -3115.0], [-727.7, -3093.1], [-724.4, -3096.7], [-712.1, -3085.5], [-713.5, -3083.9], [-709.9, -3080.7], [-706.8, -3084.2], [-696.8, -3075.2], [-698.7, -3073.2], [-697.3, -3071.9], [-693.9, -3075.8], [-685.4, -3068.5], [-679.4, -3075.2], [-674.6, -3071.0], [-666.2, -3080.5], [-659.5, -3074.7], [-644.4, -3091.9], [-699.9, -3140.0], [-728.6, -3139.5]], 17, 'otel'],
  [[[-656.9, -2763.7], [-667.0, -2745.5], [-757.3, -2781.3], [-739.2, -2820.6], [-714.6, -2806.4], [-703.5, -2825.4], [-641.7, -2790.5]], 24, ''],
  [[[-966.2, -3585.1], [-982.0, -3588.1], [-1013.3, -3427.6], [-997.6, -3424.6]], 12, ''], [[[-774.3, -2850.9], [-798.9, -2776.7], [-819.9, -2783.6], [-795.3, -2857.8]], 15, '']];
/* TÜYAP Kongre ve Fuar Merkezi (OSM ayak izi; sokak görünümü: koyu antrasit alçak salonlar, önde turuncu sivri tepeli beyaz çadırlar, yol boyunca bayrak direkleri) */
function tuyapBuild(R) { building(R, 14, col('#3b4045'), col('#54585c'), 0, true); const e = edgeToward(R, -960, -3240), tx = -e.nz, tz = e.nx, ry = Math.atan2(tx, tz), m = new Model(e.mx, e.mz, ry), free = (x, z) => !onCarriage(x, z, 0.8) && !insideBuilding(x, z);
  const W = (a, o) => [e.mx + tx * a + e.nx * o, e.mz + tz * a + e.nz * o]; /* a: cephe boyunca, o: cepheden dışarı */
  invSign(...W(0, 0.3), 11.2, e.ry, 'TÜYAP', 16, 3.2, '#c8102e'); invSign(...W(0, 0.3), 8.6, e.ry, 'KONGRE VE FUAR MERKEZİ', 16, 1.4, '#3b4045');
  const FC = ['#c8102e', '#1f4fa0', '#f2f2f2', '#e8b10c', '#1e7a3c', '#c8102e', '#0b3d91', '#f2f2f2'];
  /* çatı (uydu): batı salonlarında kuzey-güney camlı ışıklık sırtı, doğu salonları açık gri, arada beyaz koridor, kuzeyde gri bağlantı bandı */
  { const ux = 0.19, uz = -0.98, ry2 = Math.atan2(ux, uz); addGeo('box', -948, 15.1, -3495, 7, 2.2, 190, ry2, '#8fa9b4'); addGeo('box', -948, 16.25, -3495, 3.2, 0.2, 190, ry2, '#c9d6dc'); /* yalnız kuzey blokta (güneyde avlu boşluğu var) */
    addGeo('box', -840, 14.06, -3545, 56, 0.12, 100, ry2, '#a3a7aa'); addGeo('box', -836, 14.08, -3455, 52, 0.12, 80, ry2, '#5b5a57'); addGeo('box', -870, 14.4, -3497, 6, 0.8, 200, ry2, '#e9e9e6'); addGeo('box', -900, 14.3, -3598, 170, 0.6, 18, ry2, '#9a9c9e'); }
  for (let k = 0, a = -40; a <= 40; a += 6, k++) { const [x, z] = W(a, 11); if (!free(x, z)) continue; const lx = (x - e.mx) * Math.cos(ry) - (z - e.mz) * Math.sin(ry), lz = (x - e.mx) * Math.sin(ry) + (z - e.mz) * Math.cos(ry); m.cyl(0.07, 11, lx, 5.5, lz, '#c9ccd0', 6, true); m.box(1.8, 1.2, 0.03, lx + 0.9, 10.2, lz, FC[k % FC.length], false); }
  mergeModel(m); LM.tuyap = W(0, 25); }
function tuyapFront(b) { if (b.a > 320) { const [cx, cz] = invC(b.R), e = obbR(b.R), m = new Model(cx, cz, e.ry || 0); building(b.R, 4, col('#eeeeea'), col('#e3e1da'), 0, true); const cone = new THREE.ConeGeometry(5.2, 3.4, 4); cone.rotateY(Math.PI / 4); const n = Math.max(1, Math.round(Math.sqrt(b.a) / 7)); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = new THREE.Mesh(cone, lam('#e0703a')); c.position.set((i - (n - 1) / 2) * 7.2, 5.7, (j - (n - 1) / 2) * 7.2); m.g.add(c); } mergeModel(m); }
  else { building(b.R, 5, col('#e9e6df'), col('#c8102e'), 0, true); const e = edgeToward(b.R, -980, -3300); invSign(e.mx + e.nx * 0.2, e.mz + e.nz * 0.2, 4.2, e.ry, "McDonald's", 7, 1.2, '#c8102e', '#ffc72c'); } }
/* E-5 yön tabelası köprüleri (sokak görünümü: yolun üstünde mavi tabela): ana yolun her yönünde ~700 m'de bir, düz kesimde */
function e5Gantries() { let n = 0; for (const E of RN.edges) { const w = E.w; if (w.cls !== 'trunk' || !w.ow || w.hw < 5.5) continue; const east = (E.R[E.R.length - 1][0] - E.R[0][0]) > 0;
    for (let s = 350 - (E.s0g || 0); s < E.L - 40; s += 700) { if (s < 40) continue; const p = rnAt(E, s); if (p.x < -1250 || p.x > 3300 || p.z > -1100 || p.z < -3450 || Math.abs(p.e) > 0.05 || bltIn(p.x, p.z, 40) || stnHit(p.x, p.z) || [-0.3, 0.3].some(k => Math.abs(rnAt(E, Math.min(E.L, Math.max(0, s + k * 60))).e) > 0.05)) continue;
      const ry = Math.atan2(p.ux, p.uz), H = 6.6, post = (o, x = p.x + p.lx * o, z = p.z + p.lz * o) => { addGeo('box', x, (H + 1.6) / 2, z, 0.45, H + 1.6, 0.45, ry, '#8f969c'); addSeg(x - 0.25, z, x + 0.25, z); };
      post(-w.hw - 1.4); post(w.hw + 0.6); const mx = p.x - p.lx * 0.4, mz = p.z - p.lz * 0.4; addGeo('box', mx, H + 1.5, mz, w.hw * 2 + 2.0, 0.25, 0.25, ry, '#8f969c'); addGeo('box', mx, H + 0.4, mz, w.hw * 2 + 2.0, 0.2, 0.2, ry, '#8f969c');
      const t1 = east ? 'İSTANBUL · AVCILAR' : 'BÜYÜKÇEKMECE · EDİRNE', t2 = east ? 'E-5  D-100' : 'D-100  E-5', fx = -p.ux * 0.2, fz = -p.uz * 0.2, sry = Math.atan2(-p.ux, -p.uz);
      invSign(mx + p.lx * w.hw * 0.4 + fx, mz + p.lz * w.hw * 0.4 + fz, H + 1.0, sry, t1, w.hw * 1.1, 1.3, '#1f4fa0'); invSign(mx - p.lx * w.hw * 0.55 + fx, mz - p.lz * w.hw * 0.55 + fz, H + 1.0, sry, t2, w.hw * 0.7, 1.3, '#1f4fa0'); n++; } }
  console.log('E-5 tabela köprüsü', n); }
/* Marmarapark / Migros AVM bölgesi (OSM ayak izleri, sokak görünümü): marka cepheli büyük yapılar. Bant: duvarın dışında çevre şeridi; tabela E-5'e (ya da ana yola) bakan cephede */
function brandBand(R, y0, y1, c) { if (sarea(R) > 0) R = R.slice().reverse(); const cc = col(c); for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.5) continue; const nx = -dz / L, nz = dx / L, o = 0.06; wallQ(chunk((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).f, a[0] + nx * o, a[1] + nz * o, b[0] + nx * o, b[1] + nz * o, y0, y1, y0, y1, nx, nz, cc); } }
function brandBox(b, h, wall, roof, band, sign, bg, fg, tx, tz, by = h - 2.4) { building(b.R, h, col(wall), col(roof), 0, true); if (band) brandBand(b.R, by, by + 1.8, band); if (sign) { const e = edgeToward(b.R, tx, tz); invSign(e.mx + e.nx * 0.15, e.mz + e.nz * 0.15, by + 0.9, e.ry, sign, Math.min(e.L * 0.6, sign.length * 2.2), 2.2, bg, fg); } return edgeToward(b.R, tx, tz); }
const AVM_STYLE = [
  [2003, -1740, 15780, b => { brandBox(b, 11, '#eef1f4', '#8f959a', '#004e9f', 'CarrefourSA', '#ffffff', '#004e9f', 2003, -1560); }],
  [1809, -1483, 9269, b => { brandBox(b, 11, '#f4f2ee', '#9a9a9a', '#f39200', 'KOÇTAŞ', '#f39200', '#ffffff', 1809, -1620); }]];
/* Migros AVM otopark girişleri (OSM parking_entrance; sokak görünümü: beton kaidede koyu açıklık, sarı-siyah dikmeler, bariyer kolu) */
function migrosParking(R) { if (sarea(R) > 0) R = R.slice().reverse();
  for (const [px, pz] of [[1872, -1415], [2022, -1238]]) { let best = null; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 6) continue; const t = Math.max(3 / L, Math.min(1 - 3 / L, ((px - a[0]) * dx + (pz - a[1]) * dz) / (L * L))), x = a[0] + dx * t, z = a[1] + dz * t, d = Math.hypot(px - x, pz - z); if (!best || d < best.d) best = { d, x, z, ux: dx / L, uz: dz / L, nx: -dz / L, nz: dx / L }; }
    if (!best || best.d > 25) continue; const { x, z, ux, uz, nx, nz } = best, ry = Math.atan2(nx, nz), A = (o, a) => [x + nx * o + ux * a, z + nz * o + uz * a];
    { const [cx, cz] = A(0.12, 0); addGeo('box', cx, 1.8, cz, 7.5, 3.6, 0.3, Math.atan2(ux, uz) + Math.PI / 2, '#16191c'); const [lx, lz] = A(0.2, 0); addGeo('box', lx, 3.85, lz, 8.2, 0.5, 0.4, Math.atan2(ux, uz) + Math.PI / 2, '#9a8c7d'); }
    { const [sx, sz] = A(0.45, 0); invSign(sx, sz, 4.6, ry, 'P  OTOPARK', 4.5, 0.9, '#1f4fa0'); }
    for (const a of [-5, -4, 4, 5]) { const [bx, bz] = A(1.2, a); addGeo('box', bx, 0.45, bz, 0.25, 0.9, 0.25, ry, '#e8b60c'); addGeo('box', bx, 0.62, bz, 0.27, 0.12, 0.27, ry, '#1d1d1d'); }
    { const [gx, gz] = A(3, -3.4); addGeo('box', gx, 0.55, gz, 0.4, 1.1, 0.4, ry, '#d8d8d8'); const [mx, mz] = A(3, -0.6); addGeo('box', mx, 1.0, mz, 5.4, 0.1, 0.1, Math.atan2(ux, uz) + Math.PI / 2, '#d81e1e'); } } }
/* Marmara Park E-5 cephesi önü (sokak görünümü): taş döşeli bulvar, yol tarafında korkuluk + çit, saksılı ağaç, lamba; batı ucunda kırmızı tenteli cam kafeler, sarı cam paneller; merdiven dibinde nervürlü çelik silindirler */
function marmaraPromenade(R) { const F = [[1917, -1632], [2019, -1586], [2202, -1503]], Y = 0.1, pav = col('#c9c3b8');
  for (let k = 0; k + 1 < F.length; k++) { const a = F[k], b = F[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; let nx = -uz, nz = ux; if (nz < 0) { nx = -nx; nz = -nz; } /* E-5 tarafı (güney) */
    const W = t => { const x = a[0] + ux * t, z = a[1] + uz * t; let d = 2; for (; d < 28; d += 0.5) { const qx = x + nx * d, qz = z + nz * d; if (onCarriage(qx, qz, 0.4) || stnHit(qx, qz)) break; } return Math.max(3, d - 1.2); };
    let pw = null; for (let t = 0; t <= L + 0.01; t += 4) { const tt = Math.min(t, L), x = a[0] + ux * tt, z = a[1] + uz * tt, w = W(tt), C = chunk(x, z).f;
      if (pw) { const [px, pz, w0] = pw; SURF = PBR ? S_PAV : 0; triUp(C, px + nx * 0.2, pz + nz * 0.2, x + nx * 0.2, z + nz * 0.2, x + nx * w, z + nz * w, Y, pav.r, pav.g, pav.b); triUp(C, px + nx * 0.2, pz + nz * 0.2, x + nx * w, z + nz * w, px + nx * w0, pz + nz * w0, Y, pav.r, pav.g, pav.b); SURF = 0;
        hSeg(px + nx * w0 / 2, pz + nz * w0 / 2, x + nx * w / 2, z + nz * w / 2, Math.max(w0, w) / 2, Y, Y);
        const ry = Math.atan2(ux, uz), mx = (px + x) / 2, mz = (pz + z) / 2, mw = (w0 + w) / 2; addGeo('box', mx + nx * (mw - 0.5), 0.55, mz + nz * (mw - 0.5), 0.8, 0.9, 4.02, ry, '#4f7d3c'); addGeo('box', mx + nx * (mw - 0.05), 1.05, mz + nz * (mw - 0.05), 0.05, 0.05, 4.02, ry, '#9aa3aa');
        if (Math.round(tt) % 12 === 0 && mw > 5) { const tx = x + nx * mw * 0.55, tz = z + nz * mw * 0.55; addGeo('box', tx, 0.35, tz, 1.4, 0.5, 1.4, ry, '#8f8a80'); trees.push([tx, tz, 0.8]); }
        if (Math.round(tt) % 24 === 0) { const [lx, lz] = [x + nx * (mw - 1.2), z + nz * (mw - 1.2)]; lamps.push([lx, lz, Math.atan2(-nx, -nz)]); } }
      pw = [x, z, w];
      if (k === 0) { if (tt >= 8 && tt <= 40 && tt % 16 === 8) { const cx = x + ux * 6 + nx * 3.2, cz = z + uz * 6 + nz * 3.2, ry = Math.atan2(ux, uz); addGeo('box', cx, 1.9, cz, 6, 3.8, 12, ry, '#33404a'); addGeo('box', cx + nx * 3.4, 3.6, cz + nz * 3.4, 1.2, 0.25, 12.4, ry, '#c8102e'); for (const o of [-4, 0, 4]) { addGeo('box', cx + nx * 5.2 + ux * o, 0.85, cz + nz * 5.2 + uz * o, 0.8, 0.05, 0.8, ry, '#e8e4dc'); addGeo('box', cx + nx * 5.2 + ux * o, 0.42, cz + nz * 5.2 + uz * o, 0.08, 0.8, 0.08, ry, '#555'); } }
        if (tt > 44) addGeo('box', x + nx * 0.15 + ux * 2, 3, z + nz * 0.15 + uz * 2, 0.1, 6, 4.1, Math.atan2(ux, uz), '#e6cc2a'); } } }
  for (const [x, z] of [[1909, -1620], [1912, -1616]]) { addGeo('box', x, 1.1, z, 1.1, 2.2, 1.1, 0, '#b9bdc1'); for (const h of [0.5, 0.9, 1.3, 1.7]) addGeo('box', x, h, z, 1.25, 0.08, 1.25, 0, '#8e9398'); } }
/* ===== Marmara Park ana giriş meydanı (kullanıcının sokak görünümü fotoğrafları + OSM): yoldan ~1.5 m yüksek taş meydan, yol ve E-5 tarafında geniş basamaklar + çelik korkuluk, tek katlı kafeler, çelik koni saksılar, bayraklar, Burger King köşkü; AVM cephesinde kavisli metal giriş saçağı, mor MARMARAPARK ekranı, bayrak afişi, MediaMarkt ===== */
const MP_PLAZA = [[1855, -1652], [1916, -1629], [1952, -1707], [1883, -1733]], MP_PH = 1.5; /* dörtgen: GB (E-5 yanı, kavşaktan uzak), GD (üst geçit yanı), KD (AVM/Carrefour köşesi), KB (Carrefour); kullanıcı fotoğrafları E-5 yan yolundan kuzeye bakıyor: büyük basamaklar E-5 (güney) kenarında */
const MP_ZONE = [[1826, -1641], [1916, -1626], [1952, -1707], [1880, -1740], [1866, -1738]]; /* meydan + yol ile meydan arası üçgen: otomatik bina yok (OSM: yalnız taksi durağı ve büfe) */
const MP_CAFES = [[1898, -1641, 'KAHVE SARAYI', '#7a1f1f'], [1884, -1699, "HAPPY MOON'S", '#1f3a5f'], [1869, -1672, "GLORIA JEAN'S", '#3b2a22']]; /* haritadaki ayak izi merkezleri */
function mpCafe(b, name, sc) { building(b.R, MP_PH + 4.4, col('#2f3a42'), col('#6b6f73'), 0, true); /* zeminden: meydan kenarından taşan köşe havada kalmasın (meydan içindeki alt kısım döşemenin altında) */ brandBand(b.R, MP_PH + 3.3, MP_PH + 4.0, sc); const e = edgeToward(b.R, 1846, -1690); invSign(e.mx + e.nx * 0.2, e.mz + e.nz * 0.2, MP_PH + 3.65, e.ry, name, Math.min(e.L * 0.7, 9), 0.75, sc); }
function marmaraPlaza() { const P = MP_PLAZA, H = MP_PH, n = P.length, cw = sarea(P) > 0 ? 1 : -1, pav = col('#cfc9be'), stc = col('#bdb7ab'), wc = col('#a9a49b');
  const NS = 9, rise = H / NS, tread = 0.38, D = NS * tread, a0 = P[0], b0 = P[1], L0 = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), u0 = [(b0[0] - a0[0]) / L0, (b0[1] - a0[1]) / L0], in0 = [-u0[1] * cw, u0[0] * cw], SL = 34; /* basamak boyu: Kahve Sarayı'nın önüne kadar */
  /* üst yüzey: basamak bandı (E-5 kenarı, ilk SL m) meydanın içinde; geri kalanı tam */
  const T = [[a0[0] + in0[0] * D, a0[1] + in0[1] * D], [a0[0] + u0[0] * SL + in0[0] * D, a0[1] + u0[1] * SL + in0[1] * D], [a0[0] + u0[0] * SL, a0[1] + u0[1] * SL], P[1], P[2], P[3]];
  { const tr = THREE.ShapeUtils.triangulateShape(T.map(p => new THREE.Vector2(p[0], p[1])), []); SURF = PBR ? S_PAV : 0; for (const [a, b, c] of tr) quadUp(chunk((T[a][0] + T[b][0] + T[c][0]) / 3, (T[a][1] + T[b][1] + T[c][1]) / 3).f, T[a], T[b], T[c], T[c], H, H, H, H, pav); SURF = 0; hPoly(T, H); }
  /* duvarlar: E-5 kenarının basamaksız kısmı, Carrefour ve batı kenarı (yola dönük, korkuluklu) */
  const wall = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = uz * cw, nz = -ux * cw; for (let t0 = 0; t0 < L - 0.01; t0 += 8) { const t1 = Math.min(L, t0 + 8), p0 = [a[0] + ux * t0, a[1] + uz * t0], p1 = [a[0] + ux * t1, a[1] + uz * t1], C = chunk(p0[0], p0[1]).f; wallQ(C, p0[0], p0[1], p1[0], p1[1], 0, H, 0, H, nx, nz, wc); addSeg(p0[0], p0[1], p1[0], p1[1]); addGeo('box', (p0[0] + p1[0]) / 2 - nx * 0.15, H + 0.5, (p0[1] + p1[1]) / 2 - nz * 0.15, 0.05, 0.05, t1 - t0, Math.atan2(ux, uz), '#c3c8cc'); } };
  wall([a0[0] + u0[0] * SL, a0[1] + u0[1] * SL], P[1]); wall(P[2], P[3]); wall(P[3], P[0]);
  /* basamak yanları: batı uçta ve doğu uçta yan duvar */
  for (const [p, q] of [[a0, [a0[0] + in0[0] * D, a0[1] + in0[1] * D]], [[a0[0] + u0[0] * SL, a0[1] + u0[1] * SL], [a0[0] + u0[0] * SL + in0[0] * D, a0[1] + u0[1] * SL + in0[1] * D]]]) wallQ(chunk(p[0], p[1]).f, p[0], p[1], q[0], q[1], 0, 0.15, 0, H, u0[0], u0[1], wc);
  /* E-5 kenarı büyük basamaklar (içe doğru yükselir, yola taşmaz) */
  for (let t0 = 0; t0 < SL - 0.01; t0 += 8) { const t1 = Math.min(SL, t0 + 8), p0 = [a0[0] + u0[0] * t0, a0[1] + u0[1] * t0], p1 = [a0[0] + u0[0] * t1, a0[1] + u0[1] * t1], C = chunk((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2).f, I = o => [in0[0] * o, in0[1] * o];
    for (let k = 0; k < NS; k++) { const o0 = k * tread, o1 = (k + 1) * tread, h = 0.12 + (k + 1) * rise * (H - 0.12) / H, [ax, az] = I(o0), [bx, bz] = I(o1); quadUp(C, [p0[0] + ax, p0[1] + az], [p1[0] + ax, p1[1] + az], [p1[0] + bx, p1[1] + bz], [p0[0] + bx, p0[1] + bz], h, h, h, h, stc); wallQ(C, p0[0] + ax, p0[1] + az, p1[0] + ax, p1[1] + az, h - rise, h, h - rise, h, -in0[0], -in0[1], wc); }
    const m0 = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; hSeg(m0[0] - in0[0] * 0.3, m0[1] - in0[1] * 0.3, m0[0] + in0[0] * (D + 0.2), m0[1] + in0[1] * (D + 0.2), (t1 - t0) / 2 + 0.2, 0.12, H);
    for (const tt of [t0 + 2, t0 + 6]) { if (tt > SL - 1) continue; const q = [a0[0] + u0[0] * tt, a0[1] + u0[1] * tt]; wallQ(C, q[0], q[1], q[0] + in0[0] * D, q[1] + in0[1] * D, 0.12 + 0.9, 0.12 + 0.96, H + 0.9, H + 0.96, u0[0], u0[1], col('#c3c8cc')); for (const [o, y] of [[0.2, 0.12], [D - 0.2, H]]) addGeo('box', q[0] + in0[0] * o, y + 0.48, q[1] + in0[1] * o, 0.06, 0.96, 0.06, 0, '#c3c8cc'); } }
  /* meydan eşyası */ const m = new Model(1900, -1680, 0), cone = new THREE.CylinderGeometry(1.15, 0.55, 2.1, 14, 1, true), coneTop = new THREE.CylinderGeometry(1.1, 1.1, 0.08, 14);
  const W = (t, o) => { o += D; return [a0[0] + u0[0] * t * L0 + in0[0] * o, a0[1] + u0[1] * t * L0 + in0[1] * o]; }; /* E-5 kenarı boyunca, basamak bandının içinde */
  for (const t of [0.12, 0.3, 0.48]) { const [x, z] = W(t, 5); const c = new THREE.Mesh(cone, lam('#c9ccd0')); c.position.set(x - 1900, H + 1.05, z + 1680); m.g.add(c); const c2 = new THREE.Mesh(coneTop, lam('#4a3b2c')); c2.position.set(x - 1900, H + 2.05, z + 1680); m.g.add(c2); trees.push([x, z, 0.75]); }
  for (const [k, t] of [[0, 0.02], [1, 0.06], [2, 0.1]]) { const [x, z] = W(t, 1.5 + k * 0.5); m.cyl(0.07, 10, x - 1900, H + 5, z + 1680, '#c9ccd0', 6, true); m.box(1.6, 1.0, 0.03, x - 1900 + 0.8, H + 9.2, z + 1680, k === 1 ? '#c8102e' : '#f2f2f2', false); }
  { const [x, z] = [1893, -1722]; m.box(6, 3.2, 4, x - 1900, H + 1.6, z + 1680, '#d32f2f'); m.box(7, 0.25, 5.4, x - 1900, H + 3.1, z + 1680, '#b71c1c', false); invSign(x, z + 2.75, H + 2.6, 0, 'BURGER KING', 4.5, 0.7, '#d32f2f', '#ffcc00'); }
  { const [x, z] = [1863, -1651]; m.box(3, 2.8, 2.4, x - 1900, 1.4, z + 1680, '#e8e2d6'); m.box(3.6, 0.2, 3, x - 1900, 2.9, z + 1680, '#c62828', false); } /* Harmoni Büfe (OSM, yer seviyesinde) */
  for (const t of [0.2, 0.45]) { const [x, z] = W(t, 9); lamps.push([x, z, Math.atan2(0, 1)]); }
  mergeModel(m);
  /* AVM batı cephesi: giriş saçağı (kavisli nervürlü metal), mor ekran, bayrak afişi, MediaMarkt, Tech Arena */
  { const a = P[1], b = P[2], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, nx = -uz * cw, nz = ux * cw, ry = Math.atan2(nx, nz), /* meydana bakan yön (kenarın dış normali AVM'nin içine bakıyor) */ F = (t, o, y) => [a[0] + ux * t + nx * o, a[1] + uz * t + nz * o];
    const tube = new THREE.CylinderGeometry(4.2, 4.2, 9, 20, 1, false, Math.PI / 2, Math.PI); /* üst yarım (döndükten sonra kemer) */ tube.rotateX(Math.PI / 2); tube.rotateY(ry); const [cx, cz] = F(L * 0.66, 4.5); /* fotoğraf (soldan=kuzeyden sağa): MediaMarkt, bayrak afişi, saçak, MARMARAPARK logosu, Tech Arena */ const tm = new THREE.Mesh(tube, lam('#b4b9be')); tm.position.set(cx, H + 1.0, cz); scene.add(tm); lmGroups.push(tm);
    for (const k of [-3.6, -1.2, 1.2, 3.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(4.25, 0.08, 4, 20, Math.PI), lam('#8e9398')); r.rotation.y = ry; r.position.set(cx + nx * k, H + 1.0, cz + nz * k); scene.add(r); lmGroups.push(r); }
    { const [gx, gz] = F(L * 0.66, 0.4); addGeo('box', gx, H + 2.6, gz, 7.5, 5.2, 0.3, ry, '#1d252c'); }
    { const [px, pz] = F(L * 0.4, 0.35); addGeo('box', px, H + 12, pz, 26, 10, 0.4, ry, '#4a2763'); invSign(px + nx * 0.25, pz + nz * 0.25, H + 12.5, ry, 'MARMARAPARK', 20, 3.6, '#5d2a7a'); }
    { const [fx, fz] = F(L * 0.74, 0.4); addGeo('box', fx, H + 12, fz, 5, 9, 0.2, ry, '#d71920'); }
    { const [mx, mz] = F(L * 0.92, 0.4); invSign(mx, mz, H + 9.5, ry, 'MediaMarkt', 9, 1.6, '#df0000'); }
    { const [tx, tz] = F(L * 0.42, 0.4); invSign(tx, tz, H + 3.2, ry, 'TECH ARENA', 7, 1.1, '#111111', '#ffffff'); } } }
function holeBuild() { const S = HOLE.segs; if (!S.length) return; const T = HOLE.T, B = HOLE.boxes;
  for (const g of S) { const x0 = Math.min(g[0], g[2]) - g[4] - 2, x1 = Math.max(g[0], g[2]) + g[4] + 2, z0 = Math.min(g[1], g[3]) - g[4] - 2, z1 = Math.max(g[1], g[3]) + g[4] + 2;
    let bx = B.find(b => Math.max(b.x1, x1) - Math.min(b.x0, x0) < T - 4 && Math.max(b.z1, z1) - Math.min(b.z0, z0) < T - 4);
    if (!bx) { if (B.length >= 32) continue; B.push(bx = { x0, x1, z0, z1, s: [] }); } bx.x0 = Math.min(bx.x0, x0); bx.x1 = Math.max(bx.x1, x1); bx.z0 = Math.min(bx.z0, z0); bx.z1 = Math.max(bx.z1, z1); bx.s.push(g); }
  const N = HOLE.A * T, cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, N, N); c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineCap = 'butt';
  B.forEach((b, i) => { const ox = (i % HOLE.A) * T, oz = Math.floor(i / HOLE.A) * T; b.ox = b.x0 - 2; b.oz = b.z0 - 2; c.save(); c.beginPath(); c.rect(ox, oz, T, T); c.clip();
    for (const g of b.s) { c.lineWidth = g[4] * 2; c.beginPath(); c.moveTo(ox + g[0] - b.ox, oz + g[1] - b.oz); c.lineTo(ox + g[2] - b.ox, oz + g[3] - b.oz); c.stroke();
      for (const [f, X, Z] of [[g[5], g[0], g[1]], [g[6], g[2], g[3]]]) if (f) { c.beginPath(); c.arc(ox + X - b.ox, oz + Z - b.oz, g[4], 0, Math.PI * 2); c.fill(); } } c.restore(); HOLEU.uHB.value[i].set(b.ox, b.oz, T, i); });
  const d = c.getImageData(0, 0, N, N).data, m = new Uint8Array(N * N); for (let i = 0; i < N * N; i++) m[i] = d[i * 4] > 127 ? 255 : 0; HOLE.img = m;
  const tex = new THREE.DataTexture(m, N, N, THREE.RedFormat, THREE.UnsignedByteType); tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  HOLEU.uHoleT.value = tex; HOLEU.uHN.value = B.length; HOLE.n = B.length; HOLE.segs = []; }
function inHole(x, z) { const B = HOLE.boxes, T = HOLE.T; for (let i = 0; i < HOLE.n; i++) { const b = B[i], u = x - b.ox, v = z - b.oz; if (u < 0 || v < 0 || u >= T || v >= T) continue;
    if (HOLE.img[(Math.floor(i / HOLE.A) * T + (v | 0)) * HOLE.A * T + (i % HOLE.A) * T + (u | 0)]) return true; } return false; }
function hSeg(ax, az, bx, bz, hw, ya, yb, cls) { const s = [ax, az, bx, bz, hw, hw, ya, yb, ya, cls]; hPut(s, Math.min(ax, bx) - hw, Math.max(ax, bx) + hw, Math.min(az, bz) - hw, Math.max(az, bz) + hw); }
function hPoly(P, y) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of P) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); } const s = { P, y, x0, x1, z0, z1 }; hPut(s, x0, x1, z0, z1); }
// band noktalarından (iç kenar pa, dış kenar pb) orta çizgi boyunca yükseklik kaydı
function hBand(pa, pb, y) { for (let k = 0; k + 1 < pa.length; k++) { const P = pa[k], Q = pa[k + 1], P2 = pb[k], Q2 = pb[k + 1]; const ax = (P[0] + P2[2]) / 2, az = (P[1] + P2[3]) / 2, bx = (Q[0] + Q2[2]) / 2, bz = (Q[1] + Q2[3]) / 2, hw = Math.hypot(P2[2] - P[0], P2[3] - P[1]) / 2 + 0.05; hSeg(ax, az, bx, bz, hw, y + P[4], y + Q[4]); } }
// ---------- kesişme ızgarası: kaldırım/bariyer başka yolun üstüne taşmasın ----------
const CQ = 20, cqGrid = new Map();
function cqPut(o, x0, x1, z0, z1) { for (let i = Math.floor(x0 / CQ); i <= Math.floor(x1 / CQ); i++) for (let j = Math.floor(z0 / CQ); j <= Math.floor(z1 / CQ); j++) { const k = i * 100000 + j; let l = cqGrid.get(k); if (!l) cqGrid.set(k, l = []); l.push(o); } }
function rnFree(x, z, E) { if (blocked(x, z) >= 2) return false; const l = cqGrid.get(Math.floor(x / CQ) * 100000 + Math.floor(z / CQ)); if (!l) return true;
  for (const o of l) { if (o.P) { if (x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.P)) return false; continue; } if (o[5] === E) continue;
    const dx = o[2] - o[0], dz = o[3] - o[1], L2 = dx * dx + dz * dz || 1; let t = ((x - o[0]) * dx + (z - o[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(x - o[0] - dx * t, z - o[1] - dz * t) < o[4]) return false; } return true; }
// bariyer/korkuluk çarpışma çizgisi: s boyunca ofset o(s), yükseklik köprüde güverte
function rnColl(E, a, b, o, y) { let P = null; for (let s = a, last = false; !last; s += 6) { if (s >= b) { s = b; last = true; } const p = rnAt(E, s), off = o(s), x = p.x + p.lx * off, z = p.z + p.lz * off;
    if (P) { const sg = addSeg(P[0], P[1], x, z); sg.hy = y + (P[2] + p.e) / 2; } P = [x, z, p.e]; } }
// köprü ayağı yeri: alttaki (yükseltilmemiş) bir yolun üstüne denk gelmesin
function rnFreeLow(x, z, m) { const l = cqGrid.get(Math.floor(x / CQ) * 100000 + Math.floor(z / CQ)); if (!l) return true; for (const o of l) { if (o.P || (o[5].E && Math.max(...o[5].E) > 1)) continue;
    const dx = o[2] - o[0], dz = o[3] - o[1], L2 = dx * dx + dz * dz || 1; let t = ((x - o[0]) * dx + (z - o[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(x - o[0] - dx * t, z - o[1] - dz * t) < o[4] + m) return false; } return true; }
// [s0,s1] içinde test(s) doğru olan kesintisiz aralıklar (2 m örnekleme)
function rnRuns(s0, s1, test, st = 2) { const out = []; let a = null; const n = Math.max(1, Math.round((s1 - s0) / st));
  for (let k = 0; k < n; k++) { const sa = s0 + (s1 - s0) * k / n, sb = s0 + (s1 - s0) * (k + 1) / n, ok = test((sa + sb) / 2); if (ok && a === null) a = sa; if (!ok && a !== null) { out.push([a, sa]); a = null; } } if (a !== null) out.push([a, s1]); return out.filter(r => r[1] - r[0] > 0.6); }
const rnE = (E, s) => E.E ? rnAt(E, s).e : 0;
// kol ucu (kesme noktası): konum + kavşaktan dışarı yön
function rnArmEnd(a) { const E = a.E, s = a.end ? E.L - E.cb : E.ca, p = rnAt(E, s), sg = a.end ? -1 : 1; return { x: p.x, z: p.z, dx: p.ux * sg, dz: p.uz * sg }; }
// a kolunun (+) köşesinden b kolunun (−) köşesine yuvarlatılmış köşe: n+1 nokta
function rnFillet(pa, oa, pb, ob, n = 8) { const ax = pa.x - pa.dz * oa, az = pa.z + pa.dx * oa, bx = pb.x + pb.dz * ob, bz = pb.z - pb.dx * ob; const rx = bx - ax, rz = bz - az;
  const det = -pa.dx * pb.dz + pb.dx * pa.dz; let X = null; if (Math.abs(det) > 0.05) { const t = (rx * pb.dz - pb.dx * rz) / det, s = (-pa.dx * rz + pa.dz * rx) / det; if (t > 0 && s > 0 && t < 60 && s < 60) X = [ax - pa.dx * t, az - pa.dz * t]; }
  const out = []; for (let k = 0; k <= n; k++) { const u = k / n; if (X) out.push([(1 - u) * (1 - u) * ax + 2 * u * (1 - u) * X[0] + u * u * bx, (1 - u) * (1 - u) * az + 2 * u * (1 - u) * X[1] + u * u * bz]); else out.push([ax + rx * u, az + rz * u]); } return out; }
// iki eğri arasında bant (köşe kaldırımı): üst yüz + iç/dış duvar
function curveBand(I, O, y, c, surf) { SURF = surf; for (let k = 0; k + 1 < I.length; k++) { const A = chunk(I[k][0], I[k][1]).f; triUp(A, I[k][0], I[k][1], I[k + 1][0], I[k + 1][1], O[k + 1][0], O[k + 1][1], y, c.r, c.g, c.b); triUp(A, I[k][0], I[k][1], O[k + 1][0], O[k + 1][1], O[k][0], O[k][1], y, c.r, c.g, c.b); } SURF = 0; }
function curveWall(I, O, y0, y1, c) { for (let k = 0; k + 1 < I.length; k++) { const dx = I[k + 1][0] - I[k][0], dz = I[k + 1][1] - I[k][1], l = Math.hypot(dx, dz); if (l < 0.01) continue; let nx = dz / l, nz = -dx / l; if ((O[k][0] - I[k][0]) * nx + (O[k][1] - I[k][1]) * nz > 0) { nx = -nx; nz = -nz; }
    wallQ(chunk(I[k][0], I[k][1]).f, I[k][0], I[k][1], I[k + 1][0], I[k + 1][1], y0, y1, y0, y1, nx, nz, c); } }
function hull(P) { const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (p.length < 3) return p; const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = [];
  for (const v of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], v) <= 0) lo.pop(); lo.push(v); } for (const v of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], v) <= 0) up.pop(); up.push(v); } return lo.slice(0, -1).concat(up.slice(0, -1)); }
// göbekler: tek yönlü küçük kapalı döngüler (Volvo/Beykent tipi)
function rnRings() { const out = new Map(); for (const E of RN.edges) if (E.w.ow && E.a && E.b && E.a !== E.b) { let l = out.get(E.a); if (!l) out.set(E.a, l = []); l.push(E); }
  const cyc = []; const seen = new Set();
  for (const E of RN.edges) if (E.ring && !E.a) cyc.push([E]);
  for (const E0 of RN.edges) { if (!E0.w.ow || !E0.a || !E0.b || seen.has(E0)) continue; let found = null;
    const dfs = (E, path, L) => { if (found || path.length > 9 || L > 330) return; if (E.b === E0.a) { found = path.slice(); return; } for (const N of out.get(E.b) || []) { if (N.w.cls !== E0.w.cls || path.includes(N)) continue; path.push(N); dfs(N, path, L + N.L); path.pop(); } };
    dfs(E0, [E0], E0.L); if (found) { for (const e of found) seen.add(e); cyc.push(found); } }
  RN.rg = [];
  for (const C of cyc) { const P = []; for (const E of C) for (let i = 0; i < E.R.length - 1; i++) P.push(E.R[i]); if (P.length < 4) continue; const A = Math.abs(sarea(P)), Lp = C.reduce((s, E) => s + E.L, 0); if (Lp > 330 || 4 * Math.PI * A / (Lp * Lp) < 0.55) continue;
    let cx = 0, cz = 0; for (const v of P) { cx += v[0]; cz += v[1]; } cx /= P.length; cz /= P.length; const r = Math.sqrt(A / Math.PI), hw = C[0].w.hw; const rg = { C, P, cx, cz, r, hw, y: C[0].w.y }; RN.rg.push(rg);
    for (const E of C) { E.rg = rg; const p = rnAt(E, E.L / 2); E.isl = pip(p.x + p.lx * (hw + 1), p.z + p.lz * (hw + 1), P) ? 'L' : 'R'; if (E.a) E.a.ring = true; if (E.b) E.b.ring = true; } } }
async function rnDraw() { let nY = 0;
  const t0 = performance.now(); const kc = PBR ? col('#e8e6e2') : col('#d8d5ce'), sc = PBR ? col('#ffffff') : col('#aaa59b'), curbF = col('#bdbab4'), sideF = col('#9d9a94'), grs = PBR ? new THREE.Color(0.9, 1.0, 0.86) : col('#5e9a45'),
    conc = col('#c9c6bf'), concD = col('#a9a6a0'), paint = col('#ecece6'), yel = col('#e8c547'), steel = col('#b8bec4'), patchC = PBR ? new THREE.Color(0.6, 0.6, 0.63) : col('#3a3b3e'), mhC = col('#2e2f31'), mhR = col('#47484a');
  // kaldırım tarafları: çift yönlü → iki yan; tek yön → sağ (sol: refüj yoksa); otoyol/E-5 → kaldırım yok (banket + bariyer)
  for (const E of RN.edges) { const w = E.w, rk = RN_RANK[w.cls]; const med = !!(E.G && E.G.some(g => g >= 0)); E.med = med;
    E.swR = w.side && rk < 5; E.swL = w.side && rk < 5 && !(w.ow && (med || E.pr)); if (E.rg) { if (E.isl === 'L') E.swL = false; else E.swR = false; } }
  // kavşak renkleri: yakın kavşak kümeleri (bölünmüş yol kesişimleri) tek renk
  const par = new Map(); const fnd = n => { while (par.get(n) !== n) n = par.get(n); return n; }; for (const nd of RN.J) par.set(nd, nd);
  for (const E of RN.edges) if (E.a && E.b && E.a !== E.b && E.L < 30 && !E.a.ring && !E.b.ring && par.has(E.a) && par.has(E.b)) par.set(fnd(E.a), fnd(E.b));
  const CL = new Map(); for (const nd of RN.J) { const r = fnd(nd); let l = CL.get(r); if (!l) CL.set(r, l = []); l.push(nd); }
  for (const l of CL.values()) { let best = null; for (const nd of l) for (const a of nd.A || []) if (!best || RN_RANK[a.w.cls] > RN_RANK[best]) best = a.w.cls; const c = rnCol(best || 'minor'); for (const nd of l) nd.col = c; l.col = c; }
  // kavşak zeminleri: tek parça, yuvarlatılmış köşeler
  for (const nd of RN.J) { const A = nd.A || []; if (A.length < 2) continue; const ends = A.map(rnArmEnd), P = [];
    for (let i = 0; i < A.length; i++) { const a = A[i], pa = ends[i], j = (i + 1) % A.length, b = A[j], pb = ends[j]; P.push([pa.x + pa.dz * a.hw, pa.z - pa.dx * a.hw]); let th = b.ang - a.ang; if (j === 0) th += Math.PI * 2;
      const f = th < 2.85 ? rnFillet(pa, a.hw, pb, b.hw, 8) : rnFillet(pa, a.hw, pb, b.hw, 1); f.pop(); P.push(...f); }
    nd.P = P; nd.ends = ends; const y = nd.y, C = chunk(nd.x, nd.z).f; SURF = S_ASF; for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; triUp(C, nd.x, nd.z, p[0], p[1], q[0], q[1], y - 0.01, nd.col.r, nd.col.g, nd.col.b); } SURF = 0; /* yol bantlarının 1 cm altında: üst üste binince yol kazanır, titremez */
    hPoly(P, y); const bb = { P, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 }; for (const v of P) { bb.x0 = Math.min(bb.x0, v[0]); bb.x1 = Math.max(bb.x1, v[0]); bb.z0 = Math.min(bb.z0, v[1]); bb.z1 = Math.max(bb.z1, v[1]); } cqPut(bb, bb.x0, bb.x1, bb.z0, bb.z1); }
  // küme içi boşluk: düğüm merkezlerinin dışbükey zarfı
  for (const l of CL.values()) { if (l.length < 3) continue; const H = hull(l.map(n => [n.x, n.z])); if (H.length < 3 || Math.abs(sarea(H)) > 3000) continue; const y = Math.max(...l.map(n => n.y)); let cx = 0, cz = 0; for (const v of H) { cx += v[0]; cz += v[1]; } cx /= H.length; cz /= H.length;
    const C = chunk(cx, cz).f; SURF = S_ASF; for (let k = 0; k < H.length; k++) { const p = H[k], q = H[(k + 1) % H.length]; triUp(C, cx, cz, p[0], p[1], q[0], q[1], y - 0.02, l.col.r, l.col.g, l.col.b); } SURF = 0; hPoly(H, y); } /* boşluk dolgusu en altta (yol ve kavşağın altında) */
  // yol eksenleri kesişme ızgarasına
  for (const E of RN.edges) { const R = E.R; for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1], o = [a[0], a[1], b[0], b[1], E.w.hw - 0.15, E]; cqPut(o, Math.min(a[0], b[0]) - E.w.hw, Math.max(a[0], b[0]) + E.w.hw, Math.min(a[1], b[1]) - E.w.hw, Math.max(a[1], b[1]) + E.w.hw); } }
  // köşe kaldırımları
  for (const nd of RN.J) { const A = nd.A || [], ends = nd.ends; if (!ends) continue; for (let i = 0; i < A.length; i++) { const a = A[i], j = (i + 1) % A.length, b = A[j]; let th = b.ang - a.ang; if (j === 0) th += Math.PI * 2; if (th < 0.45 || th > 2.7) continue;
      const sa = a.end ? a.E.swL : a.E.swR, sb = b.end ? b.E.swR : b.E.swL; if (!sa || !sb) continue; const y = nd.y + CURB, I = rnFillet(ends[i], a.hw, ends[j], b.hw), M = rnFillet(ends[i], a.hw + 0.22, ends[j], b.hw + 0.22), O = rnFillet(ends[i], a.hw + SWW, ends[j], b.hw + SWW);
      curveBand(I, M, y, kc, PBR ? S_CON : 0); curveBand(M, O, y, sc, PBR ? S_PAV : 0); curveWall(I, O, nd.y - 0.02, y, curbF); curveWall(O, I, -0.05, y, sideF);
      for (let k = 0; k + 1 < I.length; k++) { const ax = (I[k][0] + O[k][0]) / 2, az = (I[k][1] + O[k][1]) / 2, bx = (I[k + 1][0] + O[k + 1][0]) / 2, bz = (I[k + 1][1] + O[k + 1][1]) / 2; hSeg(ax, az, bx, bz, SWW / 2 + 0.05, y, y); } } }
  // kenarlar
  stnPlan(); let nSw = 0, nMed = 0, nBr = 0;
  for (const E of RN.edges) { if (++nY % 600 === 0) { setLoad('Yollar… ' + Math.round(nY / RN.edges.length * 100) + '%', 0.35 + 0.12 * nY / RN.edges.length); await sleep(0); } const w = E.w, hw = w.hw, y = w.y, rk = RN_RANK[w.cls], s0 = E.ca, s1 = E.L - E.cb; const R = E.R;
    for (let i = 0; i + 1 < R.length; i++) hSeg(R[i][0], R[i][1], R[i + 1][0], R[i + 1][1], hw, y + (E.E ? E.E[i] : 0), y + (E.E ? E.E[i + 1] : 0), w.cls);
    if (s1 - s0 < 0.05) continue;
    const HL = E.HL ? (i => E.HL[i]) : hw, HR = E.HR ? (i => -E.HR[i]) : -hw; rnBandL('f', E, s0, s1, HR, HL, y, rnCol(w.cls), S_ASF);
    const low = s => { const e = rnE(E, s); return e < 0.3 && e > -0.3; }, free = (sg, o) => s => { const p = rnAt(E, s); return rnFree(p.x + p.lx * o * sg, p.z + p.lz * o * sg, E); };
    // kaldırımlar (bordür + kaldırım taşı)
    for (const [sg, on] of [[1, E.swL], [-1, E.swR]]) { if (!on) continue; const f1 = free(sg, hw + 0.4), f2 = free(sg, hw + SWW - 0.2);
      for (const [a, b] of rnRuns(s0, s1, s => low(s) && f1(s) && f2(s))) { nSw++; const yy = y + CURB, cw = rk >= 2 ? 0.22 : 0; const p2 = rnBandL('f', E, a, b, sg * (hw + cw), sg * (hw + SWW), yy, sc, PBR ? S_PAV : 0), p1 = cw ? rnBandL('f', E, a, b, sg * hw, sg * (hw + cw), yy, kc, PBR ? S_CON : 0) : p2;
        rnWall(p1, 0, y - 0.02, yy, curbF); if (!(RN_LITE && rk < 2)) rnWall(p2, 1, -0.05, yy, sideF); hBand(p1, p2, yy);
        for (const [s, d] of [[a, -1], [b, 1]]) { if ((s <= s0 + 0.01 && E.a) || (s >= s1 - 0.01 && E.b)) continue; const p = rnAt(E, s), x1 = p.x + p.lx * sg * hw, z1 = p.z + p.lz * sg * hw, x2 = p.x + p.lx * sg * (hw + SWW), z2 = p.z + p.lz * sg * (hw + SWW); wallQ(chunk(x1, z1).f, x1, z1, x2, z2, -0.05, yy, -0.05, yy, p.ux * d, p.uz * d, sideF); } } }
    // refüj (sol): bölünmüş yolun iki yönü arası; geniş → çim + ağaç, dar → beton; E-5 → New Jersey bariyeri
    if (w.ow && E.pr && !E.med && rk >= 5 && E.HL) for (const [a, b] of rnRuns(s0, s1, s => low(s) && free(1, E.HL[0])(s))) { const mo = i => E.HL[i] + 0.0;
      rnStripF(E, a, b, i => mo(i) - 0.34, y + 0.02, i => mo(i) - 0.2, y + 0.3, conc); rnStripF(E, a, b, i => mo(i) - 0.2, y + 0.3, i => mo(i) - 0.09, y + 0.86, conc); rnStripF(E, a, b, i => mo(i) - 0.09, y + 0.86, mo, y + 0.86, concD); rnColl(E, a, b, () => E.HL[0] - 0.15, y); }
    if (w.ow && E.med && w.cls !== 'busway') { const G = E.G, gi = s => { const S = rnFrame(E).S; let i = 0; while (i < S.length - 1 && S[i + 1] < s) i++; return G[i]; };
      const Rm = E.R, dmx = Rm[Rm.length - 1][0] - Rm[0][0], dmz = Rm[Rm.length - 1][1] - Rm[0][1], mOff = dmx > 0 || (dmx === 0 && dmz > 0) ? 0.006 : 0; /* refüjün iki yarısı (iki yön) daralan yerde üst üste biner: aynı yükseklikte titreşmesin diye yöne göre 6 mm fark */
      for (const [a, b] of rnRuns(s0, s1, s => low(s) && gi(s) >= 0 && free(1, hw + gi(s) / 2)(s))) { nMed++; const half = i => hw + Math.max(0.15, G[i] / 2), yy = y + CURB + mOff, wide = gi((a + b) / 2) / 2 > 1.2;
        if (rk >= 5) { const pm = rnBandL('f', E, a, b, hw, half, y + 0.025 + mOff, conc, PBR ? S_CON : 0); const mo = i => half(i);
          // bariyerin bu yöne bakan yarısı (diğer yarısını karşı şerit çizer)
          rnStripF(E, a, b, i => mo(i) - 0.34, y + 0.02, i => mo(i) - 0.2, y + 0.3, conc); rnStripF(E, a, b, i => mo(i) - 0.2, y + 0.3, i => mo(i) - 0.09, y + 0.86, conc); rnStripF(E, a, b, i => mo(i) - 0.09, y + 0.86, mo, y + 0.86, concD); hBand(pm, pm, y + 0.025 + mOff); rnColl(E, a, b, s => hw + Math.max(0.15, gi(s) / 2) - 0.15, y); continue; }
        const p1 = rnBandL('f', E, a, b, hw, hw + 0.25, yy, kc, PBR ? S_CON : 0), p2 = rnBandL('f', E, a, b, hw + 0.25, i => Math.max(hw + 0.26, half(i)), yy, wide ? grs : conc, PBR ? (wide ? S_GRS : S_CON) : 0); rnWall(p1, 0, y - 0.02, yy, curbF); hBand(p1, p2, yy); } }
    // E-5 / TEM dış kenar: banket + bariyer (E-5: beton New Jersey, sokak görünümü; diğerleri çelik)
    if (rk >= 5 && w.ow) { const f1 = free(-1, hw + 0.6);
      for (const [a, b] of rnRuns(s0, s1, s => low(s) && f1(s))) { const pb = rnBandL('f', E, a, b, -hw, -hw - 1.0, y, rnCol('secondary'), S_ASF); hBand(pb, pb, y); rnColl(E, a, b, () => -hw - 0.87, y);
        if (w.cls === 'trunk') { const P = [[0.6, 0.02], [0.74, 0.3], [0.85, 0.86], [0.95, 0.86], [1.06, 0.3], [1.2, 0.02]]; for (let k = 0; k + 1 < P.length; k++) { const [o1, h1] = P[k], [o2, h2] = P[k + 1], c = k === 2 ? concD : conc; rnStripF(E, a, b, () => -hw - o1, y + h1, () => -hw - o2, y + h2, c); rnStripF(E, a, b, () => -hw - o2, y + h2, () => -hw - o1, y + h1, c); } continue; }
        const rl = rnBandL('f', E, a, b, -hw - 0.85, -hw - 0.9, y + 0.8, steel, 0); rnWall(rl, 0, y + 0.42, y + 0.8, steel); rnWall(rl, 1, y + 0.42, y + 0.8, steel);
        for (let s = a + 1; s < b; s += 4) { const p = rnAt(E, s); addGeo('box', p.x - p.lx * (hw + 0.95), y + 0.35, p.z - p.lz * (hw + 0.95), 0.1, 0.7, 0.1, Math.atan2(p.ux, p.uz), '#8d949a'); } } }
    // metrobüs yolu: iki yanda beton bariyer
    if (w.cls === 'busway') for (const sg of E.pr ? [-1] : [1, -1]) for (const [a, b] of rnRuns(s0, s1, s => { if (!low(s)) return false; const p = rnAt(E, s); return !stnHit(p.x + p.lx * sg * (hw + 0.2), p.z + p.lz * sg * (hw + 0.2)); })) { /* durak peronu kenarında bariyer yok */ rnStripF(E, a, b, () => sg * (hw + 0.02), y + 0.02, () => sg * (hw + 0.16), y + 0.32, conc); rnStripF(E, a, b, () => sg * (hw + 0.16), y + 0.32, () => sg * (hw + 0.26), y + 0.86, conc); rnStripF(E, a, b, () => sg * (hw + 0.26), y + 0.86, () => sg * (hw + 0.4), y + 0.86, concD); rnColl(E, a, b, () => sg * (hw + 0.2), y); }
    // köprü / rampa: korkuluk, yan yüz, alt yüz, ayaklar ya da dolgu duvarı
    if (E.E) { const hi = s => rnE(E, s) >= 0.3;
      for (const [a, b] of rnRuns(s0, s1, hi, 1.5)) { nBr++; for (const sg of [1, -1]) {
          /* korkuluğun dışında aynı seviyede başka güverte varsa (rampaların birleştiği yer) korkuluk yok: yoksa birleşmede görünmez/görünür duvar olur */
          const open = s => { const p = rnAt(E, s), o = sg * (hw + 0.8), yd = y + p.e; return groundH(p.x + p.lx * o, p.z + p.lz * o, yd) > yd - 0.6; };
          for (const [c, d] of rnRuns(a, b, s => !open(s), 1.5)) { const pp = rnBandL('f', E, c, d, sg * hw, sg * (hw + 0.32), y + 0.95, conc, PBR ? S_CON : 0); rnWall(pp, 0, y, y + 0.95, conc); rnWall(pp, 1, y - 1.05, y + 0.95, concD);
          hBand(pp, pp, y + 0.95); rnColl(E, c, d, () => sg * (hw + 0.16), y); } }
        for (const [c, d] of rnRuns(a, b, s => rnE(E, s) >= 2.6, 1.5)) { rnBandL('f', E, c, d, -hw - 0.32, hw + 0.32, y - 1.05, concD, 0, true); for (let s = c + 8; s < d - 6; s += 30) { const p = rnAt(E, s), H = p.e + y - 1.0; for (const o of hw > 7 ? [-hw * 0.5, hw * 0.5] : [0]) if (rnFreeLow(p.x + p.lx * o, p.z + p.lz * o, 1.2)) addGeo('box', p.x + p.lx * o, H / 2 - 0.3, p.z + p.lz * o, 1.1, H + 0.6, 1.1, Math.atan2(p.ux, p.uz), '#b3b0aa'); } }
        for (const [c, d] of rnRuns(a, b, s => rnE(E, s) < 2.6, 1.5)) for (const sg of [1, -1]) { const pp = rnBandL('f', E, c, d, sg * (hw + 0.32), sg * (hw + 0.33), y, concD, 0); rnWall(pp, 1, -8, y - 1.0, concD); } } }
    if (E.E && E.E.some(v => v < -0.12)) rnTrench(E, s0, s1, conc, concD);
    rnMark(E, paint, yel, patchC, mhC, mhR); }
  if (!/nojoin/.test(location.search)) rnTrenchJoin(conc, concD);
  bltBuild(conc, concD); e5Gantries();
  // göbek adaları
  for (const rg of RN.rg) { const ins = rg.r - rg.hw; if (ins < 0.8) continue; const y = rg.y, cx = rg.cx, cz = rg.cz;
    if (ins < 2.2) { const P = []; for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; P.push([cx + Math.cos(a) * ins * 0.9, cz + Math.sin(a) * ins * 0.9]); } decPolyE(P, y, paint, 0); continue; }
    const B = rg.P.map(v => { const dx = v[0] - cx, dz = v[1] - cz, d = Math.hypot(dx, dz) || 1, k = Math.max(0.2, (d - rg.hw - 0.1) / d); return [cx + dx * k, cz + dz * k]; }); B.push(B[0]);
    const B2 = B.map(v => { const dx = v[0] - cx, dz = v[1] - cz, d = Math.hypot(dx, dz) || 1, k = Math.max(0.1, (d - 0.9) / d); return [cx + dx * k, cz + dz * k]; }); const yy = y + CURB + 0.05, C = chunk(cx, cz).f;
    const In = B.map(v => [cx + (v[0] - cx) * 0.5, cz + (v[1] - cz) * 0.5]); curveWall(B, In, y - 0.02, yy, curbF); curveBand(B, B2, yy, kc, PBR ? S_CON : 0); SURF = PBR ? S_GRS : 0;
    for (let k = 0; k + 1 < B2.length; k++) triUp(C, cx, cz, B2[k][0], B2[k][1], B2[k + 1][0], B2[k + 1][1], yy - 0.02, grs.r, grs.g, grs.b); SURF = 0; hPoly(B.slice(0, -1), yy); /* çim halkanın altında: aynı yükseklikte titriyordu */
    if (ins > 5) { addGeo('cyl', cx, yy + 0.2, cz, Math.min(3, ins * 0.3), 0.4, Math.min(3, ins * 0.3), 0, '#9c8f7e'); addGeo('cyl', cx, yy + 0.45, cz, Math.min(2.7, ins * 0.27), 0.1, Math.min(2.7, ins * 0.27), 0, '#4f8a3a');
      const nt = ins > 12 ? 6 : ins > 8 ? 4 : 0; for (let k = 0; k < nt; k++) { const a = k / nt * Math.PI * 2 + 0.4; trees.push([cx + Math.cos(a) * ins * 0.62, cz + Math.sin(a) * ins * 0.62, 0.8 + hash(k, cx | 0) * 0.3]); }
      if (ins > 14) { addGeo('box', cx, yy + 2.2, cz, 0.7, 4.4, 0.7, 0.3, '#d9d4c8'); addGeo('box', cx, yy + 0.3, cz, 1.6, 0.6, 1.6, 0.3, '#bdb6a8'); } } }
  // eski kavşak tablosu (yaya geçidi/park yeri kontrolleri için): gerçek kavşaklar
  JN.clear(); for (const nd of RN.J) JN.set(nd.k, (nd.A || []).length);
  console.log('yol ağı v2', { yol: RN.ways.length, kenar: RN.edges.length, kavsak: RN.J.length, gobek: RN.rg.length, kaldirim: nSw, refuj: nMed, kopru: nBr, ms: Math.round(performance.now() - t0) }); }
// fonksiyonlu ofsetli eğik şerit (refüj/bariyer): o1(i), o2(i)
function rnStripF(E, s0, s1, o1, y1, o2, y2, c) { const F = rnFrame(E), R = E.R, S = F.S, n = R.length; if (s1 - s0 < 0.05) return; const pts = []; const idx = s => { let i = 0; while (i < n - 1 && S[i + 1] < s) i++; return i; };
  const add = (i, x, z, nx, nz, k, e) => pts.push([x + nx * o1(i) * k, z + nz * o1(i) * k, x + nx * o2(i) * k, z + nz * o2(i) * k, e]);
  { const p = rnAt(E, s0); add(idx(s0), p.x, p.z, p.lx, p.lz, 1, p.e); } for (let i = 0; i < n; i++) if (S[i] > s0 + 0.02 && S[i] < s1 - 0.02) add(i, R[i][0], R[i][1], F.NX[i], F.NZ[i], F.K[i], E.E ? E.E[i] : 0); { const p = rnAt(E, s1); add(idx(s1), p.x, p.z, p.lx, p.lz, 1, p.e); }
  const sub = []; for (let k = 0; k + 1 < pts.length; k++) { const P = pts[k], Q = pts[k + 1], L = Math.hypot(Q[0] - P[0], Q[1] - P[1]), m = Math.max(1, Math.ceil(L / 6)); for (let j = 0; j < m; j++) { const t0 = j / m, t1 = (j + 1) / m, I = (A, B, t) => A.map((v, q) => v + (B[q] - v) * t); sub.push([I(P, Q, t0), I(P, Q, t1)]); } }
  for (const [P, Q] of sub) { const A = chunk((P[0] + Q[2]) / 2, (P[1] + Q[3]) / 2).f; SURF = 0;
    triEmit3(A, P[0], y1 + P[4], P[1], Q[0], y1 + Q[4], Q[1], Q[2], y2 + Q[4], Q[3], c); triEmit3(A, P[0], y1 + P[4], P[1], Q[2], y2 + Q[4], Q[3], P[2], y2 + P[4], P[3], c); } }
// yol çizgileri, zebra, dur çizgisi, ok, yama, rögar (dekal katmanı)
function rnMark(E, paint, yel, patchC, mhC, mhR) { const w = E.w, hw = w.hw, y = w.y + 0.004 /* katmanlar 2 mm arayla: yama/rögar dışı 0, rögar içi +2, çizgiler +4 mm (aynı yükseklikte birbirini yiyordu) */, rk = RN_RANK[w.cls], s0 = E.ca, s1 = E.L - E.cb, len = s1 - s0; if (len < 3 || hw < 1.9) return;
  const ring = !!E.rg; const nl = w.ow ? Math.max(1, Math.round(w.w / 3.4)) : Math.max(1, Math.round(hw / 3.3));
  // uç bölgeleri: [0]=a ucu (s0), [1]=b ucu (s1)
  const Z = [0, 1].map(end => { const nd = end ? E.b : E.a; if (!nd) return { clr: 0 }; const inc = w.ow ? end === 1 : true; const yieldR = nd.ring && !ring; const zeb = !nd.ring && !ring && w.side && rk >= 1 && rk <= 4 && len > 16 && (rk >= 2 || (nd.A || []).some(a => RN_RANK[a.w.cls] >= 2)) && (!XING.on || (() => { const p = rnAt(E, end ? E.L - E.cb - 2 : E.ca + 2); return xingNear('c', p.x, p.z, 14); })()); /* yalnız OSM'de geçit olan kolda (eskiden her kavşak kolunda zebra vardı) */
    const stop = inc && !ring && hw >= 2.5; const dStop = zeb ? 4.3 : 0.7; return { nd, inc, zeb, stop, yieldR, dStop, clr: stop ? dStop + 0.5 : zeb ? 3.8 : 0.5 }; });
  const sA = s0 + Z[0].clr, sB = s1 - Z[1].clr; if (sB - sA < 1) return;
  const hlM = E.HL ? Math.min(...E.HL) : hw, hrM = E.HR ? Math.min(...E.HR) : hw; const inHalf = end => w.ow ? [-hrM + 0.3, hlM - 0.3] : end ? [-hrM + 0.3, -0.12] : [0.12, hlM - 0.3];
  for (const end of [0, 1]) { const z = Z[end]; if (!z.nd) continue; const sg = end ? -1 : 1, base = end ? s1 : s0;
    if (z.zeb) { /* zebra asfaltın o noktadaki gerçek yarı genişliğinde (HL/HR kavşak yakınında daralır; hw ile çizilince toprağa taşıyordu) */ const S = rnFrame(E).S, sz = base + sg * 2.0; let i = 0; while (i < S.length - 2 && S[i + 1] < sz) i++; const t = Math.max(0, Math.min(1, (sz - S[i]) / (S[i + 1] - S[i] || 1))), at = H => { if (!H) return hw; const v = H[i] + (H[i + 1] - H[i]) * t; return v < hw - 0.05 ? v - 0.45 : hw; }, /* daralan kenar çapraz: 3 m boyundaki çizginin ucu taşmasın diye pay */ zl = at(E.HL), zr = at(E.HR);
      for (let o = -zr + 0.45; o < zl - 0.3; o += 1.0) { const p = rnAt(E, sz); decQe(p.x + p.lx * (o + 0.25), p.z + p.lz * (o + 0.25), p.ux, p.uz, 1.5, 0.25, y, paint, p.e); } }
    if (z.stop) { const [o1, o2] = inHalf(end), p = rnAt(E, base + sg * z.dStop), oc = (o1 + o2) / 2;
      if (z.yieldR) for (let o = o1 + 0.3; o < o2; o += 0.9) { const x = p.x + p.lx * o, zz = p.z + p.lz * o; decPolyE([[x - p.lx * 0.3, zz - p.lz * 0.3], [x + p.lx * 0.3, zz + p.lz * 0.3], [x - p.ux * sg * 0.6, zz - p.uz * sg * 0.6]], y, paint, p.e); }
      else decQe(p.x + p.lx * oc, p.z + p.lz * oc, p.lx, p.lz, (o2 - o1) / 2, 0.22, y, paint, p.e);
      // şerit okları
      if (rk >= 2 && len > 38 && !z.yieldR) { const dir = end ? 1 : -1, lanes = Math.max(1, Math.round((o2 - o1) / 3.3)), lw = (o2 - o1) / lanes;
        for (let q = 0; q < lanes; q++) { const o = o1 + lw * (q + 0.5), pa = rnAt(E, base + sg * (z.dStop + 9)); const ux = pa.ux * dir, uz = pa.uz * dir, lx = uz, lz = -ux, cx = pa.x + pa.lx * o, cz = pa.z + pa.lz * o;
          decQe(cx - ux * 1.2, cz - uz * 1.2, ux, uz, 1.3, 0.09, y, paint, pa.e); const tip = (bx, bz, dx, dz, L = 1.2, hw2 = 0.45) => { const ox = dz, oz = -dx; decPolyE([[bx + ox * hw2, bz + oz * hw2], [bx + dx * L, bz + dz * L], [bx - ox * hw2, bz - oz * hw2]], y, paint, pa.e); };
          const qL = dir > 0 ? lanes - 1 : 0, turn = lanes < 2 ? 0 : q === qL ? -1 : q === lanes - 1 - qL ? 1 : 0; // gidiş yönüne göre en sol: sola + düz, en sağ: sağa + düz (o ekseni yönle ters dönüyor; eskiden bir yönde oklar birbirine bakıyordu)
          tip(cx + ux * 0.1, cz + uz * 0.1, ux, uz); if (turn) { const tx = turn > 0 ? -lx : lx, tz = turn > 0 ? -lz : lz; const bx = cx - ux * 0.9, bz = cz - uz * 0.9; decQe(bx + tx * 0.2, bz + tz * 0.2, tx, tz, 0.2, 0.08, y, paint, pa.e); tip(bx + tx * 0.4, bz + tz * 0.4, tx, tz, 0.6, 0.3); } /* dönüş oku ~1 m: şeridin yarısına sığar */ } } } }
  const sol = (o, a, b) => { if (b - a > 0.3) rnBandL('d', E, a, b, o - 0.065, o + 0.065, y, paint, 0); };
  const dash = (o, a, b, on = 3, per = 9, c = paint) => { for (let s = a + 0.5; s + on < b; s += per) { const p = rnAt(E, s + on / 2); decQe(p.x + p.lx * o, p.z + p.lz * o, p.ux, p.uz, on / 2, 0.065, y, c, p.e); } };
  // kavşağa yaklaşırken kesik çizgiler düz olur
  const solA = Z[0].nd ? Math.min(sB, sA + 18) : sA, solB = Z[1].nd ? Math.max(sA, sB - 18) : sB;
  const lane = o => { if (w.ow) { if (Z[0].inc) sol(o, sA, solA); dash(o, solA, solB); if (Z[1].inc) sol(o, solB, sB); else dash(o, solB, sB); } else { sol(o, sA, solA); dash(o, solA, solB); sol(o, solB, sB); } };
  if (w.cls === 'busway') { sol(hw - 0.3, sA, sB); sol(-hw + 0.3, sA, sB); }
  else if (w.ow) { const hl = hlM, hr = hrM, ww = hr + hl, n2 = Math.max(1, Math.round(ww / 3.4)); for (let k = 1; k < n2; k++) lane(-hr + ww * k / n2); if (rk >= 3 || ring) { if (hl > 1.4 && !(E.pr && !E.med) && !E.HL) sol(hl - 0.3, sA, sB); if (!E.HR) sol(-hr + 0.3, sA, sB); } }
  else if (rk >= 2 && hw >= 3) { if (rk >= 3) { sol(0.12, sA, sB); sol(-0.12, sA, sB); } else { sol(0, sA, solA); dash(0, solA, solB); sol(0, solB, sB); }
    for (let k = 1; k < nl; k++) { if (hw * k / nl < hlM - 1) lane(hw * k / nl); if (hw * k / nl < hrM - 1) lane(-hw * k / nl); } if (rk >= 3) { if (!E.HL) sol(hw - 0.3, sA, sB); if (!E.HR) sol(-hw + 0.3, sA, sB); } }
  // yama + rögar
  if (PBR && !(RN_LITE && rk < 2)) for (let s = sA + 6 + hash(E.R[0][0] | 0, E.R[0][1] | 0) * 25; s < sB - 4; s += (rk >= 2 ? 1 : 2.2) * (34 + hash(s | 0, E.R[0][0] | 0) * 45)) { const p = rnAt(E, s), off = (hash(s | 0, E.R[0][1] | 0) - 0.5) * hw * 1.1, x = p.x + p.lx * off, z = p.z + p.lz * off;
    if (hash(x | 0, z | 0) < 0.5) { const P = [], Q = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; P.push([x + Math.cos(a) * 0.36, z + Math.sin(a) * 0.36]); Q.push([x + Math.cos(a) * 0.27, z + Math.sin(a) * 0.27]); } decPolyE(P, w.y, mhC, p.e); decPolyE(Q, w.y + 0.002, mhR, p.e); }
    else { SURF = S_ASF; decQe(x, z, p.ux, p.uz, 0.8 + hash(x | 0, 5) * 2, 0.5 + hash(z | 0, 3) * 1.2, w.y, patchC, p.e); SURF = 0; } } }

// ---------- YOL TABELALARI: mavi yön, hız sınırı, mahalle girişi, sokak adı (gerçek OSM adları) ----------
let NAMES = null, NAMES_P = null; const loadNames = () => (window.__ASSETS?.['names.json'] ? Promise.resolve(JSON.parse(window.__ASSETS['names.json'])) : fetch('assets/names.json?v=2').then(r => r.json())).catch(() => null);
const RSIGN = { pool: [], cand: [], grid: new Map(), t: 0, tex: {} };
const SPEED = { service: 30, minor: 30, busway: 50, tertiary: 50, secondary: 50, primary: 70, trunk: 90, motorway: 90 };
// yöne göre gidilecek yer (x+ doğu, z− kuzey)
const DEST = [['İSTANBUL', 'Avcılar'], ['SAHİL YOLU', 'Marmara Mh.'], ['BÜYÜKÇEKMECE', 'Silivri · Edirne'], ['ESENYURT', 'TEM · Hadımköy']];
const destOf = (ux, uz) => Math.abs(ux) > Math.abs(uz) ? (ux > 0 ? 0 : 2) : (uz > 0 ? 1 : 3);
function canvasTex(key, w, h, draw) { if (RSIGN.tex[key]) return RSIGN.tex[key]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return RSIGN.tex[key] = t; }
function fitText(g, s, maxW, px, weight = 'bold') { let p = px; do { g.font = `${weight} ${p}px Arial, sans-serif`; p -= 2; } while (g.measureText(s).width > maxW && p > 10); }
function arrowPath(g, x, y, s, dir) { g.save(); g.translate(x, y); g.rotate(dir); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * 0.62, -s * 0.2); g.lineTo(s * 0.2, -s * 0.2); g.lineTo(s * 0.2, s); g.lineTo(-s * 0.2, s); g.lineTo(-s * 0.2, -s * 0.2); g.lineTo(-s * 0.62, -s * 0.2); g.closePath(); g.fill(); g.restore(); }
function dirTex(a, r, e5) { return canvasTex('d' + a + r + (e5 ? 'e' : ''), 512, 256, (g, w, h) => { g.fillStyle = '#1d4f9e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(24, h / 2); g.lineTo(w - 24, h / 2); g.lineWidth = 3; g.stroke();
  arrowPath(g, 62, 70, 36, 0); let x = 112; if (e5) { g.fillStyle = '#fff'; g.fillRect(x, 40, 92, 56); g.fillStyle = '#1d4f9e'; g.font = 'bold 40px Arial'; g.fillText('E-5', x + 10, 83); x += 108; g.fillStyle = '#fff'; }
  fitText(g, DEST[a][0], w - x - 24, 48); g.fillText(DEST[a][0], x, 76); fitText(g, DEST[a][1], w - x - 24, 26, 'normal'); g.fillText(DEST[a][1], x, 110);
  arrowPath(g, 62, 192, 36, Math.PI / 2); fitText(g, DEST[r][0], w - 136, 46); g.fillText(DEST[r][0], 112, 200); fitText(g, DEST[r][1], w - 136, 26, 'normal'); g.fillText(DEST[r][1], 112, 232); }); }
function speedTex(v) { return canvasTex('s' + v, 128, 128, (g, w) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#d0201b'; g.lineWidth = 15; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.fillStyle = '#111'; g.font = 'bold 50px Arial'; g.textAlign = 'center'; g.fillText(String(v), 64, 82); }); }
function mahTex(name) { return canvasTex('m' + name, 512, 192, (g, w, h) => { g.fillStyle = '#1d4f9e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = '#fff'; g.textAlign = 'center';
  fitText(g, name.toLocaleUpperCase('tr'), w - 50, 64); g.fillText(name.toLocaleUpperCase('tr'), w / 2, 98); g.font = 'bold 34px Arial'; g.fillText('MAHALLESİ', w / 2, 150); g.font = 'normal 18px Arial'; g.fillText('BEYLİKDÜZÜ BELEDİYESİ', w / 2, 178); }); }
function drawStreetName(g, w, h, s) { g.clearRect(0, 0, w, h); g.fillStyle = '#1d4f9e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#fff'; g.textAlign = 'center'; fitText(g, s, w - 26, 34); g.fillText(s, w / 2, h / 2 + 12); }
// sokak adı kısaltması: Caddesi → Cd., Sokak/Sokağı → Sk., Bulvarı → Blv.
const shortName = s => s.replace(/\s+Caddesi$/i, ' Cd.').replace(/\s+Sokağı$|\s+Sokak$/i, ' Sk.').replace(/\s+Bulvarı$/i, ' Blv.');
// kenar → en yakın, aynı doğrultudaki adlı yol çizgisi
function nameEdges() { if (!NAMES) { for (const E of RN.edges) E.nm = E.w.nm; return; } const G = new Map(), C = 40; for (const l of NAMES.n) { const nm = l[0]; for (let i = 1; i + 3 < l.length; i += 2) { const a = [l[i], l[i + 1]], b = [l[i + 2], l[i + 3]], k = Math.floor((a[0] + b[0]) / 2 / C) * 100000 + Math.floor((a[1] + b[1]) / 2 / C); let q = G.get(k); if (!q) G.set(k, q = []); q.push([a, b, nm]); } }
  for (const E of RN.edges) { const p = rnAt(E, E.L / 2); let best = 14, nm = null; const ci = Math.floor(p.x / C), cj = Math.floor(p.z / C);
    for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const [a, b, n] of G.get(i * 100000 + j) || []) { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; if (Math.abs((dx * p.ux + dz * p.uz) / L) < 0.75) continue; let t = ((p.x - a[0]) * dx + (p.z - a[1]) * dz) / (L * L); t = Math.max(0, Math.min(1, t)); const d = Math.hypot(p.x - a[0] - dx * t, p.z - a[1] - dz * t); if (d < best) { best = d; nm = n; } }
    E.nm = E.w.nm || nm; } }
/* tabela/direk örnekleri haritanın tamamına yayılı (~20 bin): 0,5 sn'de bir yalnız yakındakiler çizim listesine alınır (uzakta 1 pikselden küçükler, çizim çağrısı sayısı değişmez) */
const SIGNI = [], SIGNV_R = (LOW ? 260 : 420) ** 2; function signReg(im) { SIGNI.push({ im, all: im.instanceMatrix.array.slice(), N: im.count }); }
function updateSignVis(px, pz) { for (const S of SIGNI) { const A = S.all, B = S.im.instanceMatrix.array; let n = 0; for (let i = 0; i < S.N; i++) { const o = i * 16; if ((A[o + 12] - px) ** 2 + (A[o + 14] - pz) ** 2 > SIGNV_R) continue; if (n !== i) B.set(A.subarray(o, o + 16), n * 16); n++; }
    S.im.count = n; S.im.visible = n > 0; imUp(S.im.instanceMatrix, n); } }
function buildRoadSigns() { const t0 = performance.now(); nameEdges();
  const poleG = new THREE.CylinderGeometry(0.05, 0.05, 1, 6); poleG.translate(0, 0.5, 0); const poleM = MAT({ color: 0x8e959c, rough: 0.5, metal: 0.5 }), backM = MAT({ color: 0x9aa0a6, rough: 0.6, metal: 0.3 });
  const SP = {}, DR = {}, POLES = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  const side = (E, s, sg) => { const p = rnAt(E, s), w = E.w, sw = sg > 0 ? E.swL : E.swR, o = w.hw + (sw ? SWW - 0.45 : 1.1); const x = p.x + p.lx * o * sg, z = p.z + p.lz * o * sg; return { x, z, p, ok: !insideBuilding(x, z) && blocked(x, z) < 2 && rnFree(x, z, E) }; };
  /* geniş yön tabelası: levha 3.4-4.2 m, iki direk → levhanın yol tarafı da yol dışında kalmalı (yolun ortasında direk kalıyordu) */
  const sideW = (E, s, sg, half) => { const p = rnAt(E, s), w = E.w, sw = sg > 0 ? E.swL : E.swR, o = w.hw + (sw ? SWW : 0.6) + half + 0.4; const x = p.x + p.lx * o * sg, z = p.z + p.lz * o * sg;
    let ok = !insideBuilding(x, z) && blocked(x, z) < 2; for (const k of [-half - 0.3, -1.25, 0, 1.25, half + 0.3]) { const qx = x + p.lx * k, qz = z + p.lz * k; if (!ok) break; ok = rnFree(qx, qz, null) && !insideBuilding(qx, qz); } return { x, z, p, ok }; };
  let nSp = 0, nDr = 0;
  for (const E of RN.edges) { const w = E.w, rk = RN_RANK[w.cls], s0 = E.ca, s1 = E.L - E.cb, len = s1 - s0; if (E.rg || w.cls === 'busway' || E.E) continue;
    // hız sınırı: kavşaktan çıkınca, sağda (çift yönlüde iki yön için de)
    if (len > 70 && rk >= 1 && E.a) for (const [s, dir] of w.ow ? [[s0 + 14, 1]] : [[s0 + 14, 1], [s1 - 14, -1]]) { const st = side(E, s, -dir); if (!st.ok) continue; const v = [20, 30, 40, 50, 60, 70, 80, 90, 110].includes(w.sp) ? w.sp : SPEED[w.cls]; (SP[v] || (SP[v] = [])).push([st.x, st.z, Math.atan2(-st.p.ux * dir, -st.p.uz * dir)]); POLES.push([st.x, st.z, 2.6]); nSp++; }
    // mavi yön tabelası: büyük yolda kavşağa ~45 m kala
    if (rk >= 4 && E.b && len > 90 && (w.ow || rk >= 4)) { const st = sideW(E, s1 - 45, -1, rk >= 5 ? 2.1 : 1.7); if (st.ok) { const a = destOf(st.p.ux, st.p.uz), r = destOf(-st.p.uz, st.p.ux), key = a + '-' + r + (rk >= 5 ? 'e' : ''); (DR[key] || (DR[key] = [])).push([st.x, st.z, Math.atan2(-st.p.ux, -st.p.uz), a, r, rk >= 5]); for (const o of [-1.25, 1.25]) POLES.push([st.x - st.p.ux * 0 + st.p.lx * o, st.z + st.p.lz * o, rk >= 5 ? 4.9 : 4.2]); nDr++; } }
    if (!w.ow && rk >= 4 && E.a && len > 90) { const st = sideW(E, s0 + 45, 1, 1.7); if (st.ok) { const ux = -st.p.ux, uz = -st.p.uz, a = destOf(ux, uz), r = destOf(-uz, ux), key = a + '-' + r; (DR[key] || (DR[key] = [])).push([st.x, st.z, Math.atan2(st.p.ux, st.p.uz), a, r, false]); for (const o of [-1.25, 1.25]) POLES.push([st.x + st.p.lx * o, st.z + st.p.lz * o, 4.2]); nDr++; } } }
  const plate = (geo, tex, list, yOf) => { if (!list.length) return; const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 }); const im = new THREE.InstancedMesh(geo, mat, list.length), bk = new THREE.InstancedMesh(geo, backM, list.length);
    list.forEach((L, i) => { const gy = groundH(L[0], L[1]); q.setFromAxisAngle(Y, L[2]); m4.compose(P.set(L[0], gy + yOf(L), L[1]), q, one); im.setMatrixAt(i, m4); q.setFromAxisAngle(Y, L[2] + Math.PI); m4.compose(P.set(L[0] - Math.sin(L[2]) * 0.02, gy + yOf(L), L[1] - Math.cos(L[2]) * 0.02), q, one); bk.setMatrixAt(i, m4); });
    im.castShadow = SHADOWS; im.computeBoundingSphere(); bk.computeBoundingSphere(); scene.add(im, bk); signReg(im); signReg(bk); };
  const spG = new THREE.CircleGeometry(0.38, 20); for (const v in SP) plate(spG, speedTex(+v), SP[v], () => 2.35);
  const drG = new THREE.PlaneGeometry(3.4, 1.7), drG5 = new THREE.PlaneGeometry(4.2, 2.1); for (const k in DR) { const [a, r] = k.split('-').map(v => parseInt(v)), e5 = k.endsWith('e'); plate(e5 ? drG5 : drG, dirTex(a, r, e5), DR[k], () => e5 ? 3.9 : 3.3); }
  // mahalle girişi: yer noktasına en yakın ana/ara yol
  let nMh = 0; if (NAMES) for (const [nm, px, pz] of NAMES.pl) { let best = null, bd = 350; for (const E of RN.edges) { const rk = RN_RANK[E.w.cls]; if (rk < 2 || rk > 4 || E.rg || E.E || E.L - E.ca - E.cb < 30) continue; const p = rnAt(E, E.L / 2), d = Math.hypot(p.x - px, p.z - pz); if (d < bd) { bd = d; best = E; } }
    if (!best) continue; const st = side(best, best.ca + (best.L - best.ca - best.cb) * 0.5, -1); if (!st.ok) continue; const L = [st.x, st.z, Math.atan2(-st.p.ux, -st.p.uz)]; plate(new THREE.PlaneGeometry(2.4, 0.9), mahTex(nm), [L], () => 2.6); for (const o of [-1.0, 1.0]) POLES.push([st.x + st.p.lx * o, st.z + st.p.lz * o, 3.05]); nMh++; }
  if (POLES.length) { const pm = new THREE.InstancedMesh(poleG, poleM, POLES.length); POLES.forEach(([x, z, h], i) => { m4.compose(P.set(x, groundH(x, z) - 0.05, z), q.identity(), new THREE.Vector3(1, h, 1)); pm.setMatrixAt(i, m4); addSeg(x - 0.06, z, x + 0.06, z); }); pm.castShadow = SHADOWS; pm.computeBoundingSphere(); scene.add(pm); signReg(pm); }
  // sokak adı levhası adayları: kavşak köşelerinde, adlı kolun kaldırımında
  for (const nd of RN.J) { if (!nd.ends) continue; const seen = new Set(); nd.A.forEach((a, i) => { const E = a.E; if (!E.nm || seen.has(E.nm) || seen.size >= 2) return; const pa = nd.ends[i], sw = a.end ? E.swL : E.swR; if (!sw) return; seen.add(E.nm);
      const o = a.hw + SWW - 0.4, x = pa.x - pa.dz * o + pa.dx * 1.2, z = pa.z + pa.dx * o + pa.dz * 1.2; if (!rnFree(x, z, E) || insideBuilding(x, z)) return; const c = { x, z, ry: Math.atan2(pa.dz, -pa.dx) + Math.PI / 2 * 0, ux: pa.dx, uz: pa.dz, nm: shortName(E.nm) }; RSIGN.cand.push(c); const k = Math.floor(x / 60) * 100000 + Math.floor(z / 60); let l = RSIGN.grid.get(k); if (!l) RSIGN.grid.set(k, l = []); l.push(c); }); }
  cqGrid.clear(); console.log('tabela', { hiz: nSp, yon: nDr, mahalle: nMh, sokak: RSIGN.cand.length, adli: RN.edges.filter(E => E.nm).length, ms: Math.round(performance.now() - t0) }); }
// yakındaki ~20 sokak adı levhası havuzdan (her birinin kendi küçük dokusu var, ad değişince yeniden çizilir)
function stepRoadSigns(dt) { RSIGN.t -= dt; if (RSIGN.t > 0 || !RSIGN.cand.length) return; RSIGN.t = 0.6; const N = LOW ? 12 : 22, px = me.x, pz = me.z;
  if (!RSIGN.pool.length) { const pg = new THREE.CylinderGeometry(0.045, 0.045, 2.9, 6); pg.translate(0, 1.45, 0); const pm = MAT({ color: 0x8e959c, rough: 0.5, metal: 0.5 }), plG = new THREE.BoxGeometry(1.3, 0.32, 0.03);
    for (let i = 0; i < N; i++) { const cv = document.createElement('canvas'); cv.width = 320; cv.height = 80; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const fm = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.55 });
      const g = new THREE.Group(), pole = new THREE.Mesh(pg, pm), pl = new THREE.Mesh(plG, [pm, pm, pm, pm, fm, fm]); pl.position.set(0, 2.72, 0); pole.castShadow = pl.castShadow = SHADOWS; g.add(pole, pl); g.visible = false; scene.add(g); RSIGN.pool.push({ g, cv, tx, c: null }); } }
  const ci = Math.floor(px / 60), cj = Math.floor(pz / 60), near = []; for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) for (const c of RSIGN.grid.get(i * 100000 + j) || []) { const d = (c.x - px) ** 2 + (c.z - pz) ** 2; if (d < 130 * 130) near.push([d, c]); }
  near.sort((a, b) => a[0] - b[0]); const want = new Set(near.slice(0, N).map(n => n[1])); const free = RSIGN.pool.filter(s => !s.c || !want.has(s.c)); for (const s of RSIGN.pool) if (s.c && want.has(s.c)) want.delete(s.c);
  for (const c of want) { const s = free.pop(); if (!s) break; s.c = c; drawStreetName(s.cv.getContext('2d'), 320, 80, c.nm); s.tx.needsUpdate = true; s.g.position.set(c.x, groundH(c.x, c.z), c.z); s.g.rotation.y = Math.atan2(-c.uz, c.ux); s.g.visible = true; }
  for (const s of free) if (!s.c || !near.some(n => n[1] === s.c)) { s.g.visible = false; s.c = null; } }
function road(cls, R, f = 0) {
  const [w, color, side] = roadSpec(cls, f); const hw = w / 2; const ow = !!(f & 6);
  if (cls !== 'path' && cls !== 'foot' && cls !== 'track') for (let i = 0; i + 1 < R.length; i++) addRoadSeg(R[i], R[i + 1], hw + (side ? 1.8 : 0), hw); const surfR = !PBR ? 0 : cls === 'track' ? S_GND : (cls === 'foot' || cls === 'path') ? S_PAV : cls === 'pier' ? 0 : S_ASF;
  const c = surfR ? new THREE.Color(...({ motorway: [.72, .72, .74], trunk: [.72, .72, .74], primary: [.76, .76, .78], secondary: [.8, .8, .82], tertiary: [.84, .84, .85], busway: [.82, .7, .7], track: [.9, .85, .75] }[cls] || [.88, .88, .88])) : col(color);
  const sc = PBR ? col('#ffffff') : col('#aaa59b'), kc = PBR ? col('#e8e6e2') : col('#d8d5ce');
  const y = ROAD_Y[cls] ?? 0.12; for (let i = 0; i + 1 < R.length; i++) addHSeg(R[i], R[i + 1], hw, side ? hw + 1.8 : hw, y);
  for (let i = 0; i + 1 < R.length; i++) {
    const a = R[i], b = R[i + 1]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.01) continue;
    const C = chunk((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).f;
    const quad = (hw, y, cc) => { const nx = -dz / L * hw, nz = dx / L * hw;
      triUp(C, a[0] + nx, a[1] + nz, b[0] + nx, b[1] + nz, b[0] - nx, b[1] - nz, y, cc.r, cc.g, cc.b);
      triUp(C, a[0] + nx, a[1] + nz, b[0] - nx, b[1] - nz, a[0] - nx, a[1] - nz, y, cc.r, cc.g, cc.b); };
    if (side) { SURF = PBR ? S_PAV : 0; quad(hw + 1.8, y - 0.03, sc); SURF = PBR ? S_CON : 0; quad(hw + 0.22, y - 0.015, kc); }
    SURF = surfR; quad(hw, y, c);
    // kavşak yuvarlatma
    const disc = (p, r, yy, cc) => { const n = 6; for (let k = 0; k < n; k++) { const a1 = k / n * Math.PI * 2, a2 = (k + 1) / n * Math.PI * 2; triUp(C, p[0], p[1], p[0] + Math.cos(a1) * r, p[1] + Math.sin(a1) * r, p[0] + Math.cos(a2) * r, p[1] + Math.sin(a2) * r, yy, cc.r, cc.g, cc.b); } };
    disc(b, hw, y - 0.005, c); if (side) { SURF = PBR ? S_PAV : 0; disc(b, hw + 1.8, y - 0.035, sc); SURF = surfR; }
    if (i === 0) { disc(a, hw, y - 0.005, c); if (side) { SURF = PBR ? S_PAV : 0; disc(a, hw + 1.8, y - 0.035, sc); SURF = surfR; } }
    SURF = 0;
    // yol detayları: yama, rögar kapağı, yaya geçidi
    if (surfR === S_ASF) { const ux = dx / L, uz = dz / L, px = -uz, pz = ux;
      for (let s = 8 + hash(a[0] | 0, a[1] | 0) * 30; s < L - 4; s += 38 + hash(s | 0, a[0] | 0) * 40) { const off = (hash(s | 0, a[1] | 0) - 0.5) * hw * 1.2, cx0 = a[0] + ux * s + px * off, cz0 = a[1] + uz * s + pz * off;
        if (hash(cx0 | 0, cz0 | 0) < 0.55) { addGeo('cyl', cx0, y + 0.004, cz0, 0.34, 0.02, 0.34, 0, '#2b2b2c'); addGeo('cyl', cx0, y + 0.012, cz0, 0.26, 0.01, 0.26, 0, '#3a3a3a'); }
        else { const pw = 1 + hash(cx0 | 0, 3) * 2.5, pl = 1.5 + hash(cz0 | 0, 5) * 4; const pc = new THREE.Color(0.55, 0.55, 0.57); SURF = S_ASF; const x0 = cx0 - ux * pl / 2, z0 = cz0 - uz * pl / 2, x1 = cx0 + ux * pl / 2, z1 = cz0 + uz * pl / 2;
          triUp(C, x0 + px * pw, z0 + pz * pw, x1 + px * pw, z1 + pz * pw, x1 - px * pw, z1 - pz * pw, y + 0.004, pc.r, pc.g, pc.b); triUp(C, x0 + px * pw, z0 + pz * pw, x1 - px * pw, z1 - pz * pw, x0 - px * pw, z0 - pz * pw, y + 0.004, pc.r, pc.g, pc.b); SURF = 0; } }
      if (hw >= 3 && hw <= 7.5 && L > 16) for (const [p, dir] of [[a, 1], [b, -1]]) { if (!isJn(p)) continue; const s0 = dir > 0 ? 5.5 : L - 5.5; const zc = col('#e9e9e4');
        for (let t = -hw + 0.3; t < hw - 0.3; t += 1.0) { const cx0 = a[0] + ux * s0 + px * (t + 0.25), cz0 = a[1] + uz * s0 + pz * (t + 0.25); const hl = 1.6, hwid = 0.25;
          triUp(C, cx0 - ux * hl + px * hwid, cz0 - uz * hl + pz * hwid, cx0 + ux * hl + px * hwid, cz0 + uz * hl + pz * hwid, cx0 + ux * hl - px * hwid, cz0 + uz * hl - pz * hwid, y + 0.008, zc.r, zc.g, zc.b);
          triUp(C, cx0 - ux * hl + px * hwid, cz0 - uz * hl + pz * hwid, cx0 + ux * hl - px * hwid, cz0 + uz * hl - pz * hwid, cx0 - ux * hl - px * hwid, cz0 - uz * hl - pz * hwid, y + 0.008, zc.r, zc.g, zc.b); } } }
    // şerit çizgisi
    if (cls === 'trunk' || cls === 'motorway' || cls === 'primary' || cls === 'secondary') {
      const ux = dx / L, uz = dz / L, wl = 0.12;
      for (let s = 1; s + 3 < L; s += 8) { const x1 = a[0] + ux * s, z1 = a[1] + uz * s, x2 = x1 + ux * 3, z2 = z1 + uz * 3, nx = -uz * wl, nz = ux * wl;
        const nl = ow ? Math.max(1, Math.round(w / 3.4)) : 0; const off = ow ? Array.from({ length: nl - 1 }, (_, k) => -hw + w * (k + 1) / nl) : cls === 'trunk' || cls === 'motorway' ? [-hw * 0.5, 0, hw * 0.5] : [0];
        for (const o of off) { const ox = -uz * o, oz = ux * o; const wc = !ow && o === 0 && off.length > 1 ? col('#e8c547') : col('#e6e6e6');
          triUp(C, x1 + nx + ox, z1 + nz + oz, x2 + nx + ox, z2 + nz + oz, x2 - nx + ox, z2 - nz + oz, y + 0.008, wc.r, wc.g, wc.b);
          triUp(C, x1 + nx + ox, z1 + nz + oz, x2 - nx + ox, z2 - nz + oz, x1 - nx + ox, z1 - nz + oz, y + 0.008, wc.r, wc.g, wc.b); } }
    }
  }
}

const trees = [];
async function buildWorld() {
  buildMask();
  for (const l of LANDMARKS) { LM[l.id] = ll2xz(l.lon, l.lat); }
  // zemin
  const bx0 = MK.x0, bz0 = MK.z0, bw = MK.w * MK.c, bh = MK.h * MK.c;
  const gMat = PBR ? groundTex(worldDetail(MAT({ vertexColors: true, rough: 0.92 }), { ground: 1, grime: 0.5, tag: 'fs' })) : worldDetail(MAT({ color: 0x9a958a }), { ground: 1, tag: 'g' }); gMat.defines = Object.assign(gMat.defines || {}, PBR ? { TERR_BASE: '' } : {}, TERR.H ? { GROUND_SEA: '' } : {});
  if (TERR.H) { // arazi zemini 1 km'lik parçalar halinde: ekran dışındakiler çizilmez
    const T = 2048; for (let x = bx0; x < bx0 + bw + 1500; x += T) for (let z = bz0 - 750; z < bz0 + bh + 750; z += T) { const gm = new THREE.Mesh(terrGroundGeo(x, Math.min(x + T, bx0 + bw + 1500), z, Math.min(z + T, bz0 + bh + 750)), gMat); gm.receiveShadow = true; gm.renderOrder = -9; gm.userData.c = [x + T / 2, z + T / 2]; groundTiles.push(gm);
      if (PBR) { const gg = gm.geometry, nv = gg.attributes.position.count; gg.setAttribute('color', new THREE.Float32BufferAttribute(new Array(nv * 3).fill(0.92), 3)); gg.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(nv).fill(S_GND), 1)); } scene.add(gm); } }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(bw + 1500, bh + 1500), gMat); ground.receiveShadow = true;
  if (PBR) { const gg = ground.geometry, nv = gg.attributes.position.count; gg.setAttribute('color', new THREE.Float32BufferAttribute(new Array(nv * 3).fill(0.92), 3)); gg.setAttribute('surf', new THREE.Float32BufferAttribute(new Array(nv).fill(S_GND), 1)); }
  ground.rotation.x = -Math.PI / 2; ground.position.set(bx0 + (bw + 1500) / 2, 0, bz0 + bh / 2 - 750); if (!TERR.H) scene.add(ground);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000, 160, 160), /* bölünmüş: dev üçgenlerde derinlik hassasiyeti bozuluyordu */ PBR ? seaMat() : new THREE.MeshLambertMaterial({ color: 0x2f7fb5, depthWrite: !!TERR.H })); sea.material.defines = { TERR_SEA: '' }; sea.rotation.x = -Math.PI / 2; sea.position.set(-12000, -0.3, 6000); sea.renderOrder = -10; if (sea.material.userData.tick) sea.onBeforeRender = sea.material.userData.tick; scene.add(sea); // deniz seviyesi 0 m: arazi gibi kameraya göre kayar
  ground.renderOrder = -9;
  setLoad('Alanlar…', 0.2); await sleep(0);
  // alanlar
  for (const [c, e] of MAP.a) { const color = AREA_COL[c]; if (!color) continue; const R = dec(e); let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length; if (blocked(cx, cz)) continue;
    const as = PBR ? AREA_SURF[c] : null; if (as) SURF = as[0]; polyFlat(chunk(cx, cz).f, R, AREA_Y[c] || 0.03, as ? new THREE.Color(...as[1]) : col(color)); SURF = 0;
    // ağaç serp
    const dens = c === 'wood' ? 140 : c === 'park' ? 260 : c === 'grass' || c === 'meadow' || c === 'cemetery' || c === 'scrub' ? 520 : 0;
    if (dens && trees.length < (LOW ? 4000 : 9000)) { const A = Math.abs(sarea(R)); let n = Math.min(400, Math.floor(A / dens)); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of R) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); }
      for (let t = 0; t < n * 3 && n > 0; t++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (pip(x, z, R) && !blocked(x, z)) { trees.push([x, z, 0.8 + rnd() * 0.7]); n--; } } }
  }
  // su
  for (const [c, e, he] of MAP.w) { const R = dec(e); const H = (he || []).map(dec); let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length;
    if (c === 'swimming_pool') { polyFlat(chunk(cx, cz).f, R, 0.1, col('#5ccbea')); continue; }
    if (c === 'ocean') continue; // deniz maskeden çiziliyor
    polyFlat(chunk(cx, cz).wa, R, 0.1, col('#000'), H);
  }
  // deniz: maske satırlarından şeritler (arazi açıkken gerek yok: zemin kıyıda kesilir, altında deniz düzlemi var)
  if (!TERR.H) for (let j = 0; j < MK.h; j++) { let i = 0; while (i < MK.w) { if (!(MASK[j * MK.w + i] & 2)) { i++; continue; } let e = i; while (e < MK.w && (MASK[j * MK.w + e] & 2)) e++;
      const x0 = MK.x0 + i * MK.c, x1 = MK.x0 + e * MK.c, z0 = MK.z0 + j * MK.c, z1 = z0 + MK.c;
      for (let x = x0; x < x1; x += CHUNK) { const xe = Math.min(x1, x + CHUNK); const A = chunk((x + xe) / 2, (z0 + z1) / 2).wa; triUp(A, x - .3, z0 - .3, xe + .3, z0 - .3, xe + .3, z1 + .3, 0.15); triUp(A, x - .3, z0 - .3, xe + .3, z1 + .3, x - .3, z1 + .3, 0.15); }
      i = e; } }
  setLoad('Yollar…', 0.35); await sleep(0);
  const order = ['track', 'path', 'foot', 'pier', 'service', 'minor_construction', 'minor', 'busway', 'tertiary', 'secondary', 'primary', 'trunk', 'motorway'];
  // araç yolları: yol ağı v2 (birleşik grafik, tek parça kavşak, kaldırım, refüj, köprü, işaretler); yaya/patika yolları eski basit çizimle
  const RVEH = new Set(RN_VEH);
  for (const cls of RN_VEH) for (const [f, e] of (MAP.r[cls] || [])) { const R = dec(e), [w, , side] = roadSpec(cls, f), hw = w / 2; for (let i = 0; i + 1 < R.length; i++) addRoadSeg(R[i], R[i + 1], hw + (side ? 1.8 : 0), hw); }
  try { const j = await (await fetch(ASSET('crossings.json'))).json(); for (const [k, a] of [['c', j.c], ['s', j.s]]) for (let i = 0; i < a.length; i += 2) { const x = a[i] / 2, z = a[i + 1] / 2, g = Math.floor(x / 25) * 100000 + Math.floor(z / 25); let l = XING[k].get(g); if (!l) XING[k].set(g, l = []); l.push([x, z]); } for (const a of j.st || []) { const P = []; for (let i = 0; i < a.length; i += 2) P.push([a[i] / 2, a[i + 1] / 2]); XING.st.push(P); } for (let i = 0; i < (j.el || []).length; i += 2) XING.el.push([j.el[i] / 2, j.el[i + 1] / 2]); XING.on = true; } catch (e) { console.warn('geçit verisi yok', e); }
  rnBuild(); await sleep(0); await rnDraw(); holeBuild(); await sleep(0);
  const FB = []; for (const cls of order) if (!RVEH.has(cls)) for (const [br, e] of (MAP.r[cls] || [])) { if (cls === 'foot' && br & 1) FB.push(dec(e)); else road(cls, dec(e), br); }
  stnBuild(); /* üst geçitler (FB) binalardan sonra kurulur: merdiven binaya inmesin */
  setLoad('Binalar…', 0.5); await sleep(0);
  const real = MAP.b.map(b => { const R = dec(b[3]); let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } return { h: b[0], m: b[1], a: b[2], R, cx: cx / R.length, cz: cz / R.length }; });
  for (let k = real.length - 1; k >= 0; k--) if (plotPolyHit(real[k].R)) real.splice(k, 1);
  console.log('çift bina', dedupeBuildings(real));
  planLandmarks(real);
  prePOIs(real);
  const cleared = (x, z, rad = 0) => { for (const c of CLEARS) { const dx = x - c[0], dz = z - c[1], r = c[2] + rad; if (dx * dx + dz * dz < r * r) return true; } return false; };
  let i = 0; NOGEN.push(MP_ZONE); /* Marmara Park giriş meydanı ve batısındaki üçgene otomatik bina konmaz */
  for (const b of real) {
    if (b.styled || cleared(b.cx, b.cz) || b.R.some(v => bltIn(v[0], v[1], -0.5))) continue;
    if (b.h <= 6 && Math.abs(b.cx + 970) < 40 && Math.abs(b.cz + 3268) < 30) { tuyapFront(b); continue; }
    { const c = MP_CAFES.find(q => Math.hypot(b.cx - q[0], b.cz - q[1]) < 12); if (c && b.h <= 6) { mpCafe(b, c[2], c[3]); continue; } if (pip(b.cx, b.cz, MP_ZONE)) continue; } /* meydandaki tek katlı kafeler: kat bilgisi yok diye 4-5 katlı apartman oluyordu */
    { const st = AVM_STYLE.find(q => Math.hypot(b.cx - q[0], b.cz - q[1]) < 35 && b.a > q[2] * 0.7 && b.a < q[2] * 1.3); if (st) { st[3](b); continue; } } /* TÜYAP önü: kat bilgisi yok diye 12-32 m kule oluyordu; gerçekte fuar çadırları ve McDonald's (sokak görünümü) */ /* tünel kutusuna giren yapı (üst geçit çatısı, kulübe) yok: meydanı bltPlaza kurar */
    const hh = hash(Math.round(b.cx), Math.round(b.cz)); let h = b.h;
    if (h <= 6) { if (b.a < 120) h = 6 + hh * 5; else if (b.a < 700) h = (b.cx < -2300 ? 7 + hh * 7 : 12 + hh * 20); else h = 10 + hh * 9; }
    const wc = col(WALL_COLS[Math.floor(hh * WALL_COLS.length)]), rc = col((b.cx < -2300 && b.a < 400 && hh > 0.4) ? TILE_ROOF[Math.floor(hh * 3)] : ROOF_COLS[Math.floor(hh * 5)]);
    const vr = hh < 0.5 ? 0 : hh < 0.78 ? 2 : 1, rs = (b.a < 260 && b.R.length <= 8 && (b.cx < -2300 || hh > 0.6)) ? 1 : (h > 9 && hh * 7 % 1 < 0.4 ? 2 : 0);
    const rc2 = rs === 1 ? col(TILE_ROOF[Math.floor(hh * 3)]) : rc;
    if (b.m > 0 && b.m < h) building(b.R, h, wc, rc2, b.m, false, vr); else building(b.R, h, wc, rc2, 0, false, vr, rs);
    if (h >= 9 && b.a > 150 && b.a < 1400 && !(b.m > 0)) HCAND.push({ R: b.R, cx: b.cx, cz: b.cz, h, a: b.a });
    if (++i % 2000 === 0) { setLoad('Binalar…', 0.5 + 0.3 * i / real.length); await sleep(0); }
  }
  /* harita kaynağında eksik büyük yapılar (OSM 2026-12): TÜYAP ve çevresi */
  for (const [R, h, k] of EXTRA_B) { const [cx, cz] = invC(R); NOGEN.push(R); if (insideBuilding(cx, cz)) continue; if (k === 'tuyap') tuyapBuild(R); else { const hh = hash(Math.round(cx), Math.round(cz)); building(R, h, col(WALL_COLS[Math.floor(hh * WALL_COLS.length)]), col(ROOF_COLS[Math.floor(hh * 5)]), 0, false, 1); } }
  // otomatik doldurulmuş binalar
  for (const g of MAP.g) {
    const cx = g[0] / 4, cz = g[1] / 4, w = g[2] / 4, d = g[3] / 4, a = g[4] / 1000, h = g[5]; const ca = Math.cos(a), sa = Math.sin(a);
    if (cleared(cx, cz, Math.max(w, d) / 2) || GEN_CLEARS.some(c => (cx - c[0]) ** 2 + (cz - c[1]) ** 2 < c[2] * c[2]) || NOGEN.some(P => pip(cx, cz, P)) || bltIn(cx, cz, Math.max(w, d) / 2)) continue;
    const R = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [cx + u * ca - v * sa, cz + u * sa + v * ca]);
    if (plotPolyHit(R)) continue;
    const hh = hash(g[0], g[1]);
    const tile = (cx < -2300 && h < 13 && hh > 0.35) || (h < 11 && hh > 0.7); const vr = hh < 0.45 ? 0 : hh < 0.75 ? 2 : 1;
    building(R, h, col(WALL_COLS[Math.floor(hh * WALL_COLS.length)]), col(tile ? TILE_ROOF[Math.floor(hh * 3)] : ROOF_COLS[Math.floor(hh * 5)]), 0, false, vr, tile ? 1 : (h > 10 && hh * 13 % 1 < 0.35 ? 2 : 0));
  }
  setLoad('Mekanlar…', 0.85); await sleep(0);
  fbBuild(FB); buildLandmarks(); bltPlaza(); invSignsFlush(); /* bütün tabelalar tek atlas, tek çizim (eskiden her yapı ayrı birleştiriyordu) */ if (SHADOWS) for (const lg of lmGroups) lg.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  setLoad('Dükkanlar ve tabelalar…', 0.9); await sleep(0);
  const npoi = buildPOIs(); try { buildHouses(); } catch (e) { console.warn('ev', e); } indexSigns(); addShopPlaces(); console.log('vitrin', npoi, 'tabela', SIGNS.length);
  if (!/[?&]bos=0/.test(location.search)) fillEmpty();
  finishChunks();
  streetFurniture(); try { buildTLights(); } catch (e) { console.warn('ışık', e); }
  NAMES = await (NAMES_P || loadNames()); try { buildRoadSigns(); } catch (e) { console.warn('yol tabelası', e); }
  buildTrees(); buildBuoys();
  buildMinimap();
}

// ---------- YOL KENARI BOŞLUKLARI: park, oyun alanı, halı saha, küçük dükkan sıraları ----------
const FILLS = []; // minimap için: [tür, [[x,z]...]]
function fillEmpty() { const C = 12, key = (i, j) => i * 100000 + j, t0 = performance.now();
  // binaların arasındaki boş avlular: yoldan uzak, en az 5 yönde 45 m içinde bina olan hücreler → yuvarlak köşeli küçük parklar
  const OCC_A = new Set(['park', 'wood', 'pitch', 'playground', 'school', 'university', 'hospital', 'cemetery', 'stadium', 'kindergarten', 'military', 'railway', 'bus_station', 'sand', 'beach', 'wetland', 'farmland', 'industrial']);
  const bset = new Set(), occ = new Set(); const rast = (R, S) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of R) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); }
    for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) { const x = (i + 0.5) * C, z = (j + 0.5) * C; if (pip(x, z, R) || (x1 - x0 < C * 1.5 && z1 - z0 < C * 1.5)) S.add(key(i, j)); } };
  { const seenB = new Set(); for (const a of bGrid.values()) for (const o of a) if (!seenB.has(o)) { seenB.add(o); rast(o.R, bset); } }
  for (const [c, e] of MAP.a) if (OCC_A.has(c)) rast(dec(e), occ); for (const [, e] of MAP.w) rast(dec(e), occ); for (const P of NOGEN) rast(P, occ);
  const free = (x, z) => !blocked(x, z) && !insideBuilding(x, z) && !occ.has(key(Math.floor(x / C), Math.floor(z / C))) && !onCarriage(x, z, 6) && !plotAt(x, z, 8);
  const cand = new Map(), I0 = Math.floor(MK.x0 / C), J0 = Math.floor(MK.z0 / C), I1 = Math.floor((MK.x0 + MK.w * MK.c) / C), J1 = Math.floor((MK.z0 + MK.h * MK.c) / C);
  const DIRS = [...Array(8)].map((_, k) => [Math.cos(k * Math.PI / 4), Math.sin(k * Math.PI / 4)]);
  for (let i = I0; i <= I1; i++) for (let j = J0; j <= J1; j++) { const k = key(i, j); if (bset.has(k) || occ.has(k)) continue; const x = (i + 0.5) * C, z = (j + 0.5) * C; if (blocked(x, z)) continue;
    let near = 0; for (const [dx, dz] of DIRS) { for (let d = 12; d <= 48; d += 12) if (bset.has(key(Math.floor((x + dx * d) / C), Math.floor((z + dz * d) / C)))) { near++; break; } } if (near < 5) continue;
    if (!free(x, z) || onCarriage(x, z, 14)) continue; let bad = false; for (const c of CLEARS) if ((x - c[0]) ** 2 + (z - c[1]) ** 2 < (c[2] + 10) ** 2) { bad = true; break; } if (bad) continue;
    if (LM.sezen && Math.abs(x - LM.sezen[0]) < 70 && Math.abs(z - LM.sezen[1]) < 70) continue; cand.set(k, [i, j]); }
  const seen = new Set(), comps = []; for (const k of cand.keys()) { if (seen.has(k)) continue; const q = [k]; seen.add(k); for (let h = 0; h < q.length; h++) { const [ii, jj] = cand.get(q[h]);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const kk = key(ii + di, jj + dj); if (cand.has(kk) && !seen.has(kk)) { seen.add(kk); q.push(kk); } } } if (q.length >= 4) comps.push(q); }
  const ij = k => cand.get(k);
  let sd = 4242; const R_ = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const benches = [], play = [], swings = [], fences = [], goals = [], founts = []; let nP = 0, nH = 0; const placed = [];
  const rrect = (cx, cz, a, hw, hd, r) => { const P = [], c = Math.cos(a), s = Math.sin(a); r = Math.min(r, hw - 0.1, hd - 0.1); // yuvarlak köşeli dikdörtgen
    for (const [qx, qz, a0] of [[hw - r, hd - r, 0], [-(hw - r), hd - r, Math.PI / 2], [-(hw - r), -(hd - r), Math.PI], [hw - r, -(hd - r), Math.PI * 1.5]]) for (let k = 0; k <= 6; k++) { const t = a0 + k / 6 * Math.PI / 2, u = qx + Math.cos(t) * r, v = qz + Math.sin(t) * r; P.push([cx + u * c + v * s, cz - u * s + v * c]); } return P; };
  comps.sort((a, b) => b.length - a.length);
  for (const comp of comps) { if (nP >= (LOW ? 90 : 160)) break; const pts = comp.map(k => { const [i, j] = ij(k); return [(i + 0.5) * C, (j + 0.5) * C]; }); let mx = 0, mz = 0; for (const p of pts) { mx += p[0]; mz += p[1]; } mx /= pts.length; mz /= pts.length;
    if (placed.some(p => (p[0] - mx) ** 2 + (p[1] - mz) ** 2 < 170 * 170)) continue;
    let sxx = 0, szz = 0, sxz = 0; for (const p of pts) { const dx = p[0] - mx, dz = p[1] - mz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; } const ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), c = Math.cos(ang), s = Math.sin(ang);
    // yerel eksenlerde kapsayan dikdörtgen, sonra boş olmayan kenarları içeri çek
    let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const p of pts) { const dx = p[0] - mx, dz = p[1] - mz, u = dx * c + dz * s, v = -dx * s + dz * c; u0 = Math.min(u0, u - 6); u1 = Math.max(u1, u + 6); v0 = Math.min(v0, v - 6); v1 = Math.max(v1, v + 6); }
    const W = (u, v) => [mx + u * c - v * s, mz + u * s + v * c], ok = (u, v) => { const [x, z] = W(u, v); return cand.has(key(Math.floor(x / C), Math.floor(z / C))) || free(x, z) && !onCarriage(x, z, 8); };
    for (let it = 0; it < 80; it++) { let worst = -1, wv = 1; const edge = [[u0, v0, u0, v1], [u1, v0, u1, v1], [u0, v0, u1, v0], [u0, v1, u1, v1]].map(([a, b, cc, d]) => { let n = 0, g = 0; for (let t = 0; t <= 1.001; t += 0.1) { n++; if (ok(a + (cc - a) * t, b + (d - b) * t)) g++; } return g / n; });
      edge.forEach((f, k) => { if (f < wv) { wv = f; worst = k; } }); if (wv >= 1) break; if (worst === 0) u0 += 2; else if (worst === 1) u1 -= 2; else if (worst === 2) v0 += 2; else v1 -= 2; if (u1 - u0 < 14 || v1 - v0 < 14) break; }
    if (u1 - u0 < 16 || v1 - v0 < 16) continue; let inside = true; for (let u = u0; u <= u1 && inside; u += 3) for (let v = v0; v <= v1; v += 3) if (!ok(u, v)) { inside = false; break; } if (!inside) continue;
    const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, [cx, cz] = W(cu, cv), hw = (u1 - u0) / 2 - 1, hd = (v1 - v0) / 2 - 1, A = chunk(cx, cz).f; let aR = -ang; // rrect: u ekseni = (cos a, -sin a) → a = -ang
    placed.push([cx, cz]); nP++;
    const P = (u, v) => [cx + u * c - v * s, cz + u * s + v * c];
    if ((hw >= 13 && hd >= 22 || hd >= 13 && hw >= 22) && R_() < 0.4) { // halı saha
      const along = hd >= hw ? 0 : Math.PI / 2, a2 = ang + along, c2 = Math.cos(a2), s2 = Math.sin(a2), Q = (u, v) => [cx + u * c2 - v * s2, cz + u * s2 + v * c2];
      SURF = S_GRS; polyFlat(A, rrect(cx, cz, -a2, 12.5, 21, 1.5), 0.085, new THREE.Color(0.8, 1.12, 0.8)); SURF = 0; nH++;
      const Wc = new THREE.Color(1.6, 1.6, 1.6), ln = (u0_, v0_, u1_, v1_, w = 0.12) => { const dx = u1_ - u0_, dv = v1_ - v0_, L = Math.hypot(dx, dv), nu = -dv / L * w, nv = dx / L * w, p = [Q(u0_ + nu, v0_ + nv), Q(u1_ + nu, v1_ + nv), Q(u1_ - nu, v1_ - nv), Q(u0_ - nu, v0_ - nv)]; triUp(A, ...p[0], ...p[1], ...p[2], 0.1, Wc.r, Wc.g, Wc.b); triUp(A, ...p[0], ...p[2], ...p[3], 0.1, Wc.r, Wc.g, Wc.b); };
      ln(-10, -19, 10, -19); ln(10, -19, 10, 19); ln(10, 19, -10, 19); ln(-10, 19, -10, -19); ln(-10, 0, 10, 0); for (let k = 0; k < 20; k++) { const t1 = k / 20 * 6.283, t2 = (k + 1) / 20 * 6.283; ln(Math.cos(t1) * 3.5, Math.sin(t1) * 3.5, Math.cos(t2) * 3.5, Math.sin(t2) * 3.5); }
      for (const sv of [-1, 1]) { ln(-5, sv * 19, -5, sv * 15); ln(-5, sv * 15, 5, sv * 15); ln(5, sv * 15, 5, sv * 19); goals.push([cx, cz, -a2, sv * 18.6]); }
      fences.push([cx, cz, -a2]); const cr = [Q(-11, -20), Q(11, -20), Q(11, 20), Q(-11, 20)]; for (let k = 0; k < 4; k++) { const a = cr[k], b = cr[(k + 1) % 4]; if (k === 3) { const m1 = Q(-11, -2), m2 = Q(-11, 2); addSeg(a[0], a[1], m2[0], m2[1]); addSeg(m1[0], m1[1], b[0], b[1]); } else addSeg(a[0], a[1], b[0], b[1]); }
      FILLS.push(['saha', rrect(cx, cz, -a2, 11, 20, 1)]); continue; }
    // park: çim alan, çevresinde yürüyüş halkası, ağaçlar, banklar, ortada oyun parkı ya da havuzlu çeşme
    const rr = Math.min(hw, hd) * 0.35; SURF = S_GRS; polyFlat(A, rrect(cx, cz, aR, hw, hd, rr), 0.06, new THREE.Color(0.95, 1.04, 0.95)); SURF = 0;
    SURF = S_PAV; polyFlat(A, rrect(cx, cz, aR, hw - 2.2, hd - 2.2, rr - 1.5), 0.075, new THREE.Color(0.95, 0.9, 0.82), [rrect(cx, cz, aR, hw - 4.4, hd - 4.4, Math.max(1, rr - 3))]); SURF = 0;
    // ağaçlar: dış kenar boyunca (yolun dışında) ve iç çimde birkaç tane
    const per = 2 * (hw + hd); for (let t = 0; t < per; t += 7 + R_() * 3) { let u, v; if (t < 2 * hw) { u = -hw + t; v = (t % 2 < 1 ? -1 : -1) * (hd - 1.1); } else if (t < 2 * hw + 2 * hd) { u = hw - 1.1; v = -hd + (t - 2 * hw); } else continue; if (Math.abs(u) > hw - 1.5 && Math.abs(v) > hd - 1.5) continue; const [x, z] = P(u, v); trees.push([x, z, 0.8 + R_() * 0.5]); const [x2, z2] = P(-u, -v); trees.push([x2, z2, 0.8 + R_() * 0.5]); }
    for (let k = 0; k < 4; k++) { const u = (k < 2 ? -1 : 1) * (hw - 4.4) * 0.55, v = (k % 2 ? -1 : 1) * (hd - 4.4) * 0.6; if (R_() < 0.6) { const [x, z] = P(u, v); trees.push([x, z, 0.9 + R_() * 0.5]); } }
    for (const [u, v, r] of [[0, hd - 4.9, 0], [0, -(hd - 4.9), Math.PI], [hw - 4.9, 0, Math.PI / 2], [-(hw - 4.9), 0, -Math.PI / 2]]) { const [x, z] = P(u, v); benches.push([x, z, aR + r + Math.PI]); }
    { const [x, z] = P(hw - 3.3, hd - 3.3); lamps.push([x, z, aR]); const [x2, z2] = P(-(hw - 3.3), -(hd - 3.3)); lamps.push([x2, z2, aR + Math.PI]); }
    if (Math.min(hw, hd) >= 10 && R_() < 0.6) { SURF = S_GND; polyFlat(A, rrect(cx, cz, aR, 4.2, 4.2, 1.5), 0.068, new THREE.Color(1.35, 1.2, 0.9)); SURF = 0; play.push([...P(-1.6, 0), aR]); swings.push([...P(2.2, 0), aR]); FILLS.push(['oyun', rrect(cx, cz, aR, 4, 4, 1)]); }
    else if (Math.min(hw, hd) >= 8) founts.push([cx, cz, aR]);
    FILLS.push(['park', rrect(cx, cz, aR, hw, hd, rr)]); }
  const nB = 0, nO = cand.size;
  // örnekli: banklar, oyun grupları, salıncaklar, saha çitleri ve kaleler
  const inst = (list, geo, rough = 0.7, coll, mat) => { if (!list.length) return; const M = mat || MAT({ vertexColors: true, rough }), cells = new Map(); for (const l of list) { const k = Math.floor(l[0] / 800) + "," + Math.floor(l[1] / 800); let a = cells.get(k); if (!a) cells.set(k, a = []); a.push(l); coll?.(l); }
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(); // 800 m hücreler: ekran dışı olanlar çizilmez
    for (const L of cells.values()) { const im = new THREE.InstancedMesh(geo, M, L.length); L.forEach((l, i) => { q.setFromAxisAngle(Y, l[2]); m.compose(p.set(l[0], 0, l[1]), q, one); im.setMatrixAt(i, m); }); im.castShadow = SHADOWS && !mat; im.receiveShadow = true; im.computeBoundingSphere(); scene.add(im); } };
  const wood = '#8d6e4e', iron = '#37474f';
  inst(benches, mergeColored([[new THREE.BoxGeometry(1.8, 0.08, 0.45), wood, M4(0, 0.45, 0)], [new THREE.BoxGeometry(1.8, 0.4, 0.06), wood, M4(0, 0.72, -0.22, 0, -0.15)], [new THREE.BoxGeometry(0.08, 0.45, 0.45), iron, M4(-0.8, 0.22, 0)], [new THREE.BoxGeometry(0.08, 0.45, 0.45), iron, M4(0.8, 0.22, 0)]]), 0.8,
    ([x, z, r]) => { const c = Math.cos(r), s = Math.sin(r); addSeg(x - c * 0.9, z + s * 0.9, x + c * 0.9, z - s * 0.9); });
  inst(play, mergeColored([[new THREE.BoxGeometry(1.6, 0.12, 1.6), '#ffb300', M4(0, 1.5, 0)], ...[[-0.75, -0.75], [0.75, -0.75], [0.75, 0.75], [-0.75, 0.75]].map(([a, b]) => [new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), '#1e88e5', M4(a, 1.3, b)]), [new THREE.ConeGeometry(1.25, 0.8, 4), '#e53935', M4(0, 2.95, 0, Math.PI / 4)],
    [new THREE.BoxGeometry(0.7, 0.05, 2.6), '#43a047', M4(0, 0.78, 2.0, 0, 0.62)], [new THREE.BoxGeometry(0.6, 0.06, 1.2), '#8d6e4e', M4(0, 0.8, -1.3, 0, -0.9)]]), 0.6, ([x, z]) => { const s = addSeg(x - 0.8, z, x + 0.8, z); });
  inst(swings, mergeColored([[new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), '#e53935', M4(0, 2.2, 0, 0, 0, Math.PI / 2)], ...[-1.5, 1.5].flatMap(a => [[new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), '#e53935', M4(a, 1.1, 0.45, 0, -0.35)], [new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), '#e53935', M4(a, 1.1, -0.45, 0, 0.35)]]),
    ...[-0.6, 0.6].flatMap(a => [[new THREE.BoxGeometry(0.5, 0.05, 0.2), '#212121', M4(a, 0.5, 0)], [new THREE.CylinderGeometry(0.01, 0.01, 1.7, 4), '#9e9e9e', M4(a - 0.22, 1.35, 0)], [new THREE.CylinderGeometry(0.01, 0.01, 1.7, 4), '#9e9e9e', M4(a + 0.22, 1.35, 0)]])]), 0.6);
  inst(founts, mergeColored([[new THREE.CylinderGeometry(2.3, 2.3, 0.4, 24, 1, true), '#bdbdbd', M4(0, 0.2, 0)], [new THREE.TorusGeometry(2.2, 0.14, 6, 28), '#cfcfcf', M4(0, 0.4, 0, 0, Math.PI / 2)], [new THREE.CylinderGeometry(2.15, 2.15, 0.3, 24), '#4fa3d1', M4(0, 0.15, 0)], [new THREE.CylinderGeometry(0.25, 0.35, 1.2, 10), '#bdbdbd', M4(0, 0.6, 0)], [new THREE.CylinderGeometry(0.8, 0.5, 0.18, 16), '#bdbdbd', M4(0, 1.2, 0)], [new THREE.CylinderGeometry(0.6, 0.6, 0.04, 16), '#4fa3d1', M4(0, 1.3, 0)]]), 0.4, ([x, z]) => { for (let k = 0; k < 8; k++) { const a1 = k / 8 * 6.283, a2 = (k + 1) / 8 * 6.283; addSeg(x + Math.cos(a1) * 2.3, z + Math.sin(a1) * 2.3, x + Math.cos(a2) * 2.3, z + Math.sin(a2) * 2.3); } });
  { const P = []; for (let u = -11; u <= 11.01; u += 2.75) for (const v of [-20, 20]) P.push([u, v]); for (let v = -17.5; v <= 17.51; v += 2.5) for (const u of [-11, 11]) P.push([u, v]);
    const L = P.map(([u, v]) => [new THREE.CylinderGeometry(0.05, 0.05, 4, 5), '#455a64', M4(u, 2, v)]); for (const v of [-20, 20]) L.push([new THREE.BoxGeometry(22, 0.5, 0.06), '#1b5e20', M4(0, 0.25, v)], [new THREE.BoxGeometry(22, 0.06, 0.06), '#455a64', M4(0, 4, v)]); for (const u of [-11, 11]) L.push([new THREE.BoxGeometry(0.06, 0.5, 40), '#1b5e20', M4(u, 0.25, 0)], [new THREE.BoxGeometry(0.06, 0.06, 40), '#455a64', M4(u, 4, 0)]);
    inst(fences, mergeColored(L), 0.8);
    if (fences.length) { const ng = mergeColored([[new THREE.PlaneGeometry(22, 3.5), '#ffffff', M4(0, 2.25, -20)], [new THREE.PlaneGeometry(22, 3.5), '#ffffff', M4(0, 2.25, 20)], [new THREE.PlaneGeometry(40, 3.5), '#ffffff', M4(-11, 2.25, 0, Math.PI / 2)], [new THREE.PlaneGeometry(40, 3.5), '#ffffff', M4(11, 2.25, 0, Math.PI / 2)]]); const nm = MAT({ color: 0x2e7d32, rough: 0.9 }); nm.transparent = true; nm.opacity = 0.28; nm.depthWrite = false; nm.side = THREE.DoubleSide; inst(fences, ng, 0.9, null, nm); }
    inst(goals.map(([x, z, a, v]) => [x + Math.sin(a) * v, z + Math.cos(a) * v, a + (v > 0 ? Math.PI : 0)]), mergeColored([[new THREE.BoxGeometry(3.2, 0.08, 0.08), '#fafafa', M4(0, 2, 0)], [new THREE.BoxGeometry(0.08, 2, 0.08), '#fafafa', M4(-1.6, 1, 0)], [new THREE.BoxGeometry(0.08, 2, 0.08), '#fafafa', M4(1.6, 1, 0)]]), 0.5); }
  console.log('boşluk doldurma', { agac: trees.length, aday: cand.size, alan: comps.length, park: nP, saha: nH, ms: Math.round(performance.now() - t0) }); }
function blobGeo(seedv, parts, det = 1) { // organik ağaç tacı: birkaç bozulmuş küre
  let s = seedv; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; const list = [];
  for (const [x, y, z, r] of parts) { const ico = new THREE.IcosahedronGeometry(r, det); const p = ico.attributes.position;
    const off = R() * 100; for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i); const k = 0.84 + 0.28 * (0.5 + 0.5 * Math.sin(X * 5.1 + off) * Math.cos(Y * 4.3 - Z * 3.7 + off)); p.setXYZ(i, X * k, Y * k, Z * k); }
    ico.computeVertexNormals(); ico.translate(x, y, z); list.push(ico); }
  const P = [], N = []; for (const q of list) { const n = q.index ? q.toNonIndexed() : q; P.push(...n.attributes.position.array); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.computeVertexNormals();
  // yumuşak görünüm için normalleri dışa doğru ağırlıklandır
  const pa = out.attributes.position, na = out.attributes.normal; for (let i = 0; i < pa.count; i++) { const v = new THREE.Vector3(pa.getX(i), pa.getY(i) - 3.4, pa.getZ(i)).normalize(); const n = new THREE.Vector3(na.getX(i), na.getY(i), na.getZ(i)).lerp(v, 0.6).normalize(); na.setXYZ(i, n.x, n.y, n.z); }
  return out; }
function buildTrees() {
  const SZ = LM.sezen; for (let i = trees.length - 1; i >= 0; i--) if (plotAt(trees[i][0], trees[i][1], 1.5) || (SZ && Math.abs(trees[i][0] - SZ[0]) < CT.FX + 2 && Math.abs(trees[i][1] - SZ[1]) < CT.FZ + 2)) trees.splice(i, 1);
  const n = trees.length; if (!n) return;
  for (const t of trees) { const s = addSeg(t[0] - 0.02, t[1], t[0] + 0.02, t[1]); s.tree = 1; } // gövde: içinden geçilmez
  const trunkG = new THREE.CylinderGeometry(0.1, 0.19, 3.0, 7); trunkG.translate(0, 1.5, 0);
  const crowns = [blobGeo(11, [[0, 3.6, 0, 1.5], [0.9, 3.2, 0.3, 1.1], [-0.8, 3.3, -0.4, 1.15], [0.1, 4.4, -0.2, 1.05]]), blobGeo(23, [[0, 3.4, 0, 1.7], [-0.7, 4.2, 0.5, 1.1], [0.8, 3.9, -0.6, 1.0]]),
    (() => { const c = new THREE.ConeGeometry(0.9, 5.2, 9, 3); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.9 + 0.2 * (0.5 + 0.5 * Math.sin(p.getY(i) * 7 + Math.atan2(p.getX(i), p.getZ(i)) * 3)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } c.computeVertexNormals(); c.translate(0, 4.4, 0); return c; })()];
  const crownsLo = [blobGeo(11, [[0, 3.6, 0, 1.5], [0.9, 3.2, 0.3, 1.1], [-0.8, 3.3, -0.4, 1.15], [0.1, 4.4, -0.2, 1.05]], 0), blobGeo(23, [[0, 3.4, 0, 1.7], [-0.7, 4.2, 0.5, 1.1], [0.8, 3.9, -0.6, 1.0]], 0),
    (() => { const c = new THREE.ConeGeometry(0.9, 5.2, 6, 1); const p = c.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.9 + 0.2 * (0.5 + 0.5 * Math.sin(p.getY(i) * 7 + Math.atan2(p.getX(i), p.getZ(i)) * 3)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } c.computeVertexNormals(); c.translate(0, 4.4, 0); return c; })()];
  const trunkM = MAT({ color: 0x5b4130, rough: 0.95 }), crownM = MAT({ color: 0xffffff, rough: 0.9 });
  const TC = 400, cells = new Map(); trees.forEach((t, i) => { const k = Math.floor(t[0] / TC) + ',' + Math.floor(t[1] / TC); let a = cells.get(k); if (!a) cells.set(k, a = [[], [], []]); a[t[3] ?? (hash(i, 5) < 0.12 ? 2 : i % 2)].push(t); });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color(), Y = new THREE.Vector3(0, 1, 0);
  for (const [k, groups] of cells) { const [ci, cj] = k.split(',').map(Number); const grp = new THREE.Group(); grp.userData.c = [(ci + 0.5) * TC, (cj + 0.5) * TC];
    const tot = groups[0].length + groups[1].length + groups[2].length; const tm = new THREE.InstancedMesh(trunkG, trunkM, tot); tm.castShadow = SHADOWS; let ti = 0;
    groups.forEach((G, gi) => { if (!G.length) return; const cm = new THREE.InstancedMesh(crowns[gi], crownM, G.length); cm.castShadow = SHADOWS; cm.userData.lod = [crowns[gi], crownsLo[gi]];
      G.forEach(([x, z, sc], i) => { p.set(x, 0, z); s.set(sc, sc * (0.9 + hash(x | 0, z | 0) * 0.25), sc); q.setFromAxisAngle(Y, sc * 9 + x); m.compose(p, q, s); tm.setMatrixAt(ti++, m); cm.setMatrixAt(i, m);
        const hv = hash(z | 0, x | 0); if (gi === 2) c.setHSL(0.36, 0.45, 0.17 + hv * 0.05); else c.setHSL(0.22 + hv * 0.1, 0.5 + hv * 0.15, 0.17 + hv * 0.08); cm.setColorAt(i, c); });
      cm.computeBoundingSphere(); grp.add(cm); });
    tm.computeBoundingSphere(); grp.add(tm); scene.add(grp); treeCells.push(grp); }
}
const treeCells = [];
const groundTiles = [];
function updateGroundVis(px, pz) { const lim = (VIEW + 900) ** 2; for (const g of groundTiles) { const dx = g.userData.c[0] - px, dz = g.userData.c[1] - pz; g.visible = dx * dx + dz * dz < lim; } }
function updateLampVis(px, pz) { const D = LAMPI.disp; if (!D) return; D[2].visible = LAMPI.pool.visible;
  const ver = LAMPI.pole.instanceMatrix.version + LAMPI.bulb.instanceMatrix.version + LAMPI.pool.instanceMatrix.version;
  if (ver === LAMPI.ver && (px - LAMPI.lx) ** 2 + (pz - LAMPI.lz) ** 2 < 30 * 30) return; LAMPI.ver = ver; LAMPI.lx = px; LAMPI.lz = pz;
  const R2 = (LOW ? 230 : 340) ** 2, S = [LAMPI.pole, LAMPI.bulb, LAMPI.pool]; let n = 0;
  for (let i = 0; i < lamps.length; i++) { const L = lamps[i]; if ((L[0] - px) ** 2 + (L[1] - pz) ** 2 > R2) continue; for (let k = 0; k < 3; k++) D[k].instanceMatrix.array.set(S[k].instanceMatrix.array.subarray(i * 16, i * 16 + 16), n * 16); n++; }
  for (const d of D) { d.count = n; d.instanceMatrix.needsUpdate = true; } }
function updateTreeVis(px, pz) { const lim = (VIEW * (LOW ? 0.6 : 0.75) + 280) ** 2, near = 480 * 480; for (const g of treeCells) { const dx = g.userData.c[0] - px, dz = g.userData.c[1] - pz, d2 = dx * dx + dz * dz; g.visible = d2 < lim;
  // optimizasyon: uzak hücrelerde az üçgenli taç ve gölge yok
  if (g.visible) { const far = d2 > near; if (g.userData.far !== far) { g.userData.far = far; for (const m of g.children) { if (m.userData.lod) m.geometry = m.userData.lod[far ? 1 : 0]; m.castShadow = SHADOWS && !far; } } } } }
function onCarriage(x, z, m = 0.3) { const l = roadGrid.get(Math.floor(x / RG) * 100000 + Math.floor(z / RG)); if (!l) return false;
  for (const s of l) { const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1; let t = ((x - s[0]) * dx + (z - s[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t) < s[5] + m) return true; } return false; }
// cadde ağaçları ve sokak lambaları
const lamps = [], LAMPI = { segs: [] };
function streetFurniture() {
  const maxT = LOW ? 6500 : 14000;
  for (const [cls, step, lampStep] of [['trunk', 16, 34], ['primary', 13, 30], ['secondary', 14, 32], ['tertiary', 17, 0]]) {
    for (const [f, e] of (MAP.r[cls] || [])) { const R = dec(e); const hw = roadSpec(cls, f)[0] / 2; let acc = 0, lacc = 0, side = 1;
      for (let i = 0; i + 1 < R.length; i++) { const a = R[i], b = R[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1) continue; const ux = dx / L, uz = dz / L;
        for (let d = (step - acc) % step; d < L; d += step) { if (trees.length >= maxT || cls === 'trunk') break; /* E-5 kenarında ağaç yok (sokak görünümü) */
          for (const sd of [-1, 1]) { const off = hw + 1.0; const x = a[0] + ux * d - uz * off * sd, z = a[1] + uz * d + ux * off * sd; if (blocked(x, z) || insideBuilding(x, z) || bltIn(x, z, 1)) continue; if (onCarriage(x, z, 0.6)) continue; if (groundH(x, z, 99) > 1 || !rnFree(x, z, null)) continue; trees.push([x, z, 0.75 + hash(x | 0, z | 0) * 0.35]); } }
        acc = (acc + L) % step;
        if (lampStep) for (let d = (lampStep - lacc) % lampStep; d < L; d += lampStep) { side = -side; const off = hw + 0.4; const x = a[0] + ux * d - uz * off * side, z = a[1] + uz * d + ux * off * side; if (blocked(x, z) || insideBuilding(x, z) || bltIn(x, z, 1) || onCarriage(x, z, 0.2) || groundH(x, z, 99) > 1 || !rnFree(x, z, null)) continue; lamps.push([x, z, Math.atan2(ux, uz) + (side > 0 ? -Math.PI / 2 : Math.PI / 2)]); }
        lacc = (lacc + L) % (lampStep || 1); } } }
  if (!lamps.length) return;
  const geo = mergeColored([[new THREE.CylinderGeometry(0.07, 0.11, 8, 8), '#4a4f55', M4(0, 4, 0)], [new THREE.BoxGeometry(0.08, 0.08, 1.6), '#4a4f55', M4(0, 7.9, 0.75)],
    [new THREE.BoxGeometry(0.32, 0.12, 0.55), '#3a3d42', M4(0, 7.85, 1.5)], [new THREE.BoxGeometry(0.26, 0.03, 0.45), '#fff6d8', M4(0, 7.78, 1.5)], [new THREE.CylinderGeometry(0.16, 0.2, 0.5, 8), '#3a3d42', M4(0, 0.25, 0)]]);
  const im = new THREE.InstancedMesh(geo, MAT({ vertexColors: true, rough: 0.5, metal: 0.4 }), lamps.length); im.castShadow = SHADOWS;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  lamps.forEach(([x, z, r], i) => { q.setFromAxisAngle(Y, r); m.compose(p.set(x, 0, z), q, one); im.setMatrixAt(i, m); const sg = addSeg(x - 0.15, z, x + 0.15, z); sg.lamp = i; LAMPI.segs[i] = sg; });
  LAMPI.pole = im;
  // gece: lamba ampulü parlar + yerde ışık halkası (gerçek ışık yerine ucuz sahte ışık)
  const bg = new THREE.BoxGeometry(0.28, 0.04, 0.47); bg.translate(0, 7.77, 1.5); const pg = new THREE.PlaneGeometry(13, 13); pg.rotateX(-Math.PI / 2); pg.translate(0, 0, 2.6);
  const bulb = new THREE.InstancedMesh(bg, new THREE.MeshBasicMaterial({ color: 0x8a8a84, fog: false }), lamps.length), pool = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ map: radTex('rgba(255,184,92,0.62)', 'rgba(255,150,60,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }), lamps.length);
  lamps.forEach(([x, z, r], i) => { q.setFromAxisAngle(Y, r); m.compose(p.set(x, 0, z), q, one); bulb.setMatrixAt(i, m); m.compose(p.set(x, groundH(x, z) + 0.07, z), q, one); pool.setMatrixAt(i, m); });
  pool.visible = false; pool.renderOrder = 1; bulb.frustumCulled = pool.frustumCulled = false; LAMPI.bulb = bulb; LAMPI.pool = pool;
  // optimizasyon: tüm haritadaki ~4000 direk yerine sadece yakındakiler çizilir (kaynak dizilerden kopya)
  LAMPI.disp = [im, bulb, pool].map(src => { const d = new THREE.InstancedMesh(src.geometry, src.material, src.count); d.castShadow = src.castShadow; d.renderOrder = src.renderOrder; d.frustumCulled = false; d.count = 0; scene.add(d); return d; });
}

// ---------- tabela / etiket dokuları ----------
function textTex(text, bg, fg = '#fff', w = 512, h = 128, font = 64) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffffff55'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = fg; let fs = font; g.font = `900 ${fs}px system-ui,sans-serif`; while (g.measureText(text).width > w - 30 && fs > 16) { fs -= 2; g.font = `900 ${fs}px system-ui,sans-serif`; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function labelSprite(text, color = '#ffb636') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const g = c.getContext('2d');
  g.font = '800 44px system-ui,sans-serif'; const w = Math.min(500, g.measureText(text).width + 40);
  g.fillStyle = 'rgba(0,0,0,.6)'; g.beginPath(); g.roundRect((512 - w) / 2, 14, w, 64, 18); g.fill();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 48);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: true, sizeAttenuation: false, fog: false }));
  s.scale.set(0.32, 0.06, 1); s.renderOrder = 10; return s;
}
const labels = [];
function totem(x, z, text, bg, fg, hgt = 9) {
  /* tahmini konum yolun ortasına düşebiliyor: yoldan (kenardan 4 m) ve binadan uzak en yakın boş yere kaydır */
  { const ok = (px, pz) => { const r = nearRoad(px, pz, 40); return (!r || r.d > 4) && !insideBuilding(px, pz) && blocked(px, pz) < 2; };
    if (!ok(x, z)) { let f = null; for (let rr = 6; rr <= 90 && !f; rr += 6) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; if (ok(px, pz)) { f = [px, pz]; break; } } if (f) { x = f[0]; z = f[1]; } } }
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.5, hgt, 0.5), new THREE.MeshLambertMaterial({ color: 0x9aa0a6 })); pole.position.y = hgt / 2; g.add(pole);
  const tex = textTex(text, bg, fg); const m = new THREE.MeshBasicMaterial({ map: tex });
  const box = new THREE.Mesh(new THREE.BoxGeometry(7, 1.75, 7), [m, m, new THREE.MeshLambertMaterial({ color: bg }), new THREE.MeshLambertMaterial({ color: bg }), m, m]);
  box.position.y = hgt + 0.9; g.add(box); scene.add(g);
  addSeg(x - .3, z - .3, x + .3, z + .3); addSeg(x - .3, z + .3, x + .3, z - .3);
  return g;
}
function wallSign(b, text, bg, fg) { // bina tepesine tabela
  const R = b.R; let best = 0, bi = 0; for (let i = 0; i < R.length; i++) { const a = R[i], c = R[(i + 1) % R.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L > best) { best = L; bi = i; } }
  const a = R[bi], c = R[(bi + 1) % R.length]; const L = Math.min(best * 0.8, 30), mx = (a[0] + c[0]) / 2, mz = (a[1] + c[1]) / 2;
  const tex = textTex(text, bg, fg); const geo = new THREE.BoxGeometry(L, L / 4, 0.6); const m = new THREE.MeshBasicMaterial({ map: tex });
  const mesh = new THREE.Mesh(geo, [new THREE.MeshLambertMaterial({ color: bg }), new THREE.MeshLambertMaterial({ color: bg }), new THREE.MeshLambertMaterial({ color: bg }), new THREE.MeshLambertMaterial({ color: bg }), m, m]);
  mesh.position.set(mx, (b.hh || 12) + L / 8 + 0.5, mz); mesh.rotation.y = -Math.atan2(c[1] - a[1], c[0] - a[0]); scene.add(mesh);
}
// ---------- Sezen Aksu basket sahası (gerçek ölçülere yakın, büyük, çitli, tribünlü; içinde oynanabilir top) ----------
const COURT = { x: 0, z: 0, gy: 0, ok: false, hoops: [], nets: [], board: null };
const CT = { L: 16, W: 9, FX: 21, FZ: 13.5, RIMX: 14.425, BOARDX: 14.8, RIMY: 3.18, RIMR: 0.225, POLEX: 17.3, GATE: 2.6 };
function courtTex() { const S = 32, W = 34 * S, H = 20 * S, c = document.createElement('canvas'); c.width = W; c.height = H; const k = c.getContext('2d');
  const X = x => (x + 17) * S, Z = z => (z + 10) * S;
  k.fillStyle = '#2f6b5a'; k.fillRect(0, 0, W, H); k.fillStyle = '#b4532f'; k.fillRect(X(-16), Z(-9), 32 * S, 18 * S);
  for (let i = 0; i < 400; i++) { k.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; k.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 8, 2 + Math.random() * 8); }
  k.fillStyle = '#1d5d8f'; for (const s of [-1, 1]) { const x0 = s > 0 ? X(16 - 5.8) : X(-16); k.fillRect(x0, Z(-2.45), 5.8 * S, 4.9 * S); }
  k.beginPath(); k.arc(X(0), Z(0), 1.8 * S, 0, 7); k.fillStyle = '#1d5d8f'; k.fill();
  k.strokeStyle = '#fafafa'; k.lineWidth = 0.05 * S * 1.6; k.strokeRect(X(-16), Z(-9), 32 * S, 18 * S);
  k.beginPath(); k.moveTo(X(0), Z(-9)); k.lineTo(X(0), Z(9)); k.stroke(); k.beginPath(); k.arc(X(0), Z(0), 1.8 * S, 0, 7); k.stroke();
  for (const s of [-1, 1]) { const rx = X(s * CT.RIMX), bx = X(s * 16), ftx = X(s * (16 - 5.8));
    k.strokeRect(s > 0 ? ftx : bx, Z(-2.45), 5.8 * S, 4.9 * S); k.beginPath(); k.arc(ftx, Z(0), 1.8 * S, 0, 7); k.stroke();
    const dx = Math.sqrt(6.75 ** 2 - 6.6 ** 2), cx = X(s * (CT.RIMX - dx));
    k.beginPath(); k.moveTo(bx, Z(-6.6)); k.lineTo(cx, Z(-6.6)); k.moveTo(bx, Z(6.6)); k.lineTo(cx, Z(6.6)); k.stroke();
    const a = Math.atan2(6.6, -s * dx); k.beginPath(); if (s > 0) k.arc(rx, Z(0), 6.75 * S, a, -a, false); else k.arc(rx, Z(0), 6.75 * S, -a, a, false); k.stroke();
    k.beginPath(); if (s > 0) k.arc(rx, Z(0), 1.25 * S, Math.PI / 2, -Math.PI / 2, false); else k.arc(rx, Z(0), 1.25 * S, -Math.PI / 2, Math.PI / 2, false); k.stroke(); }
  k.save(); k.translate(X(0), Z(0)); k.fillStyle = 'rgba(255,255,255,0.85)'; k.font = 'bold ' + (0.9 * S) + 'px sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText('SEZEN AKSU', 0, -0.3 * S); k.font = 'bold ' + (0.45 * S) + 'px sans-serif'; k.fillText('BEYLİKDÜZÜ', 0, 0.55 * S); k.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
function fenceTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d'); k.strokeStyle = '#d0d6da'; k.lineWidth = 3;
  k.beginPath(); k.moveTo(0, 0); k.lineTo(64, 64); k.moveTo(64, 0); k.lineTo(0, 64); k.moveTo(-32, 32); k.lineTo(32, -32); k.moveTo(32, 96); k.lineTo(96, 32); k.moveTo(-32, 32); k.lineTo(32, 96); k.moveTo(32, -32); k.lineTo(96, 32); k.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function boardTex() { const c = document.createElement('canvas'); c.width = 256; c.height = 150; const k = c.getContext('2d'); k.fillStyle = 'rgba(235,245,255,0.55)'; k.fillRect(0, 0, 256, 150);
  k.strokeStyle = '#fff'; k.lineWidth = 8; k.strokeRect(4, 4, 248, 142); k.strokeStyle = '#e53935'; k.lineWidth = 6; k.strokeRect(86, 66, 84, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function scoreTex(lines) { const c = COURT.sbC || (COURT.sbC = document.createElement('canvas')); c.width = 512; c.height = 160; const k = c.getContext('2d');
  k.fillStyle = '#101418'; k.fillRect(0, 0, 512, 160); k.strokeStyle = '#ff6d00'; k.lineWidth = 6; k.strokeRect(3, 3, 506, 154);
  k.fillStyle = '#ff9100'; k.font = 'bold 30px sans-serif'; k.textAlign = 'center'; k.fillText('🏀 SEZEN AKSU BASKET', 256, 38);
  k.font = 'bold 26px monospace'; k.textAlign = 'left'; (lines.length ? lines : ['Top ortada, ilk sayıyı at!']).slice(0, 4).forEach((l, i) => { k.fillStyle = i ? '#cfd8dc' : '#ffea00'; k.fillText(l, 22, 74 + i * 26); });
  if (COURT.sbT) COURT.sbT.needsUpdate = true; return c; }
function basketCourt(x, z) {
  terrFlat(x, z, CT.FX + TGS + 2, CT.FZ + TGS + 2, 40); // saha ve çevresi tam düz
  const gy = groundH(x, z), g = new THREE.Group(); g.position.set(x, gy, z); Object.assign(COURT, { x, z, gy, ok: true }); addHSeg([x - CT.FX + CT.FZ, z], [x + CT.FX - CT.FZ, z], CT.FZ + 0.4, CT.FZ + 0.5, gy + 0.13);
  const std = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const add = (geo, mat, px, py, pz, sh = true) => { const o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); o.castShadow = sh && SHADOWS; o.receiveShadow = SHADOWS; g.add(o); return o; };
  // zemin: beton kenar + boyalı saha
  const base = add(new THREE.BoxGeometry(CT.FX * 2 + 1, 0.12, CT.FZ * 2 + 1), std('#8f9a96', 0.9), 0, 0.06, 0, false);
  const floor = add(new THREE.PlaneGeometry(34, 20), new THREE.MeshStandardMaterial({ map: courtTex(), roughness: 0.75 }), 0, 0.13, 0, false); floor.rotation.x = -Math.PI / 2;
  // potalar
  const white = std('#f5f5f5', 0.4), grey = std('#5f6b73', 0.45, 0.6), orange = std('#ff5a00', 0.35, 0.5), pad = std('#1d5d8f', 0.8);
  const glass = new THREE.MeshStandardMaterial({ map: boardTex(), transparent: true, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  const netM = new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.85 });
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.16, 0.2, 3.5, 12), grey, s * CT.POLEX, 1.75, 0); add(new THREE.BoxGeometry(0.5, 1.6, 0.5), pad, s * CT.POLEX, 0.85, 0);
    const arm = add(new THREE.BoxGeometry(Math.abs(CT.POLEX - CT.BOARDX) + 0.2, 0.14, 0.14), grey, s * (CT.POLEX + CT.BOARDX) / 2, 3.45, 0); arm.rotation.z = 0;
    add(new THREE.BoxGeometry(0.06, 1.05, 1.8), glass, s * (CT.BOARDX + 0.03), CT.RIMY + 0.375, 0, false);
    add(new THREE.BoxGeometry(0.08, 0.06, 1.86), grey, s * (CT.BOARDX + 0.03), CT.RIMY - 0.15, 0); add(new THREE.BoxGeometry(0.08, 0.06, 1.86), grey, s * (CT.BOARDX + 0.03), CT.RIMY + 0.9, 0);
    const rim = add(new THREE.TorusGeometry(CT.RIMR, 0.018, 8, 28), orange, s * CT.RIMX, CT.RIMY, 0); rim.rotation.x = Math.PI / 2;
    add(new THREE.BoxGeometry(0.16, 0.03, 0.12), orange, s * (CT.BOARDX - 0.08), CT.RIMY, 0);
    const net = add(new THREE.CylinderGeometry(CT.RIMR, 0.14, 0.42, 14, 3, true), netM, s * CT.RIMX, CT.RIMY - 0.21, 0, false); COURT.nets.push(net);
    COURT.hoops.push({ s, x: x + s * CT.RIMX, z, y: gy + CT.RIMY });
    addSeg(x + s * CT.POLEX - .3, z - .3, x + s * CT.POLEX + .3, z + .3); addSeg(x + s * CT.POLEX - .3, z + .3, x + s * CT.POLEX + .3, z - .3);
  }
  // tel örgü çit (güneyde kapı)
  const ft = fenceTex(), fenceM = new THREE.MeshLambertMaterial({ map: ft, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, color: 0xb0bec5 });
  const FH = 3.6, panel = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); const m = fenceM.clone(); m.map = ft.clone(); m.map.needsUpdate = true; m.map.repeat.set(L / 0.6, FH / 0.6);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(L, FH), m); p.position.set((x0 + x1) / 2, FH / 2 + 0.06, (z0 + z1) / 2); p.rotation.y = Math.atan2(z0 - z1, x1 - x0); g.add(p);
    const rail = add(new THREE.BoxGeometry(L, 0.07, 0.07), grey, (x0 + x1) / 2, FH + 0.06, (z0 + z1) / 2, false); rail.rotation.y = p.rotation.y;
    for (let t = 0; t <= L + 0.01; t += 3) add(new THREE.CylinderGeometry(0.05, 0.05, FH, 6), grey, x0 + (x1 - x0) * t / L, FH / 2, z0 + (z1 - z0) * t / L, false);
    addSeg(x + x0, z + z0, x + x1, z + z1); };
  const FX = CT.FX, FZ = CT.FZ, GA = CT.GATE;
  panel(-FX, -FZ, FX, -FZ); panel(-FX, -FZ, -FX, FZ); panel(FX, -FZ, FX, FZ); panel(-FX, FZ, -GA, FZ); panel(GA, FZ, FX, FZ);
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.09, 0.09, FH + 0.4, 8), std('#2e7d32', 0.6), sx * GA, (FH + 0.4) / 2, FZ, false);
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.8), new THREE.MeshBasicMaterial({ map: textTex('🏀 BASKET SAHASI', '#2e7d32', '#fff', 512, 80, 46) })); s.position.set(0, FH + 0.7, FZ + 0.05); g.add(s); }
  // tribün (kuzey kenarı, saha dışında)
  const benchM = std('#c62828', 0.6), stepM = std('#9e9e9e', 0.9);
  for (let k = 0; k < 4; k++) { const zz = -10.0 - k * 0.8, yy = 0.42 * (k + 1); add(new THREE.BoxGeometry(18, yy, 0.8), stepM, 0, yy / 2 + 0.06, zz); add(new THREE.BoxGeometry(18, 0.06, 0.42), benchM, 0, yy + 0.09, zz + 0.12); }
  addSeg(x - 9, z - 9.6, x + 9, z - 9.6); addSeg(x - 9, z - 9.6, x - 9, z - 13.3); addSeg(x + 9, z - 9.6, x + 9, z - 13.3);
  // skor tabelası (tribün arkası) + projektörler
  for (const sx of [-3.2, 3.2]) add(new THREE.CylinderGeometry(0.1, 0.1, 6.5, 8), grey, sx, 3.25, -FZ + 0.25, false);
  COURT.sbT = new THREE.CanvasTexture(scoreTex([])); COURT.sbT.colorSpace = THREE.SRGBColorSpace;
  { const sb = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2), new THREE.MeshBasicMaterial({ map: COURT.sbT })); sb.position.set(0, 5.6, -FZ + 0.35); g.add(sb); add(new THREE.BoxGeometry(6.7, 2.25, 0.2), std('#212121'), 0, 5.6, -FZ + 0.22, false); }
  const lampM = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { add(new THREE.CylinderGeometry(0.12, 0.18, 9, 8), grey, sx * (FX - 0.3), 4.5, sz * (FZ - 0.3), false); const h = add(new THREE.BoxGeometry(1.6, 0.6, 0.25), grey, sx * (FX - 0.6), 9, sz * (FZ - 0.6), false); h.rotation.y = Math.atan2(sx, sz); const l = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.45), lampM); l.position.set(sx * (FX - 0.75), 9, sz * (FZ - 0.75)); l.lookAt(g.position.clone().setY(0)); l.position.y = 9; g.add(l); }
  g.traverse(o => { if (o.isMesh) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); for (const n of COURT.nets) n.matrixAutoUpdate = true;
  scene.add(g); COURT.g = g;
}
function fishHall(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(50, 0.6, 22), new THREE.MeshLambertMaterial({ color: 0x8fa3b8 })); roof.position.y = 7; g.add(roof);
  const pm = new THREE.MeshLambertMaterial({ color: 0xdddddd });
  for (let i = -24; i <= 24; i += 8) for (const s of [-10.5, 10.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7, 0.5), pm); p.position.set(i, 3.5, s); g.add(p); addSeg(x + i - .3, z + s - .3, x + i + .3, z + s + .3); }
  const tbl = new THREE.MeshLambertMaterial({ color: 0xeeeeee }), ice = new THREE.MeshLambertMaterial({ color: 0xbfe7ff }), fish = new THREE.MeshLambertMaterial({ color: 0x9fb3c2 });
  for (let i = -18; i <= 18; i += 6) for (const s of [-5, 5]) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(4, 0.9, 1.8), tbl); t.position.set(i, 0.45, s); g.add(t);
    const ic = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.15, 1.6), ice); ic.position.set(i, 0.97, s); g.add(ic);
    for (let f = 0; f < 4; f++) { const fi = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.22), fish); fi.position.set(i - 1.3 + f * 0.85, 1.08, s + (f % 2 ? .3 : -.3)); g.add(fi); }
    addSeg(x + i - 2, z + s - .9, x + i + 2, z + s - .9); addSeg(x + i - 2, z + s + .9, x + i + 2, z + s + .9);
  }
  const sign = new THREE.Mesh(new THREE.BoxGeometry(16, 2.4, 0.4), [0, 0, 0, 0, 1, 1].map(k => k ? new THREE.MeshBasicMaterial({ map: textTex('BALIK HALİ', '#1565c0') }) : new THREE.MeshLambertMaterial({ color: 0x1565c0 })));
  sign.position.set(0, 8.7, 11); g.add(sign);
  scene.add(g);
}
// ================= MEKAN MODELLERİ =================
const CLEARS = [];
const GEN_CLEARS = [];
const NOGEN = []; /* bu poligonların içine otomatik bina ve boşluk dolgusu konmaz (site içleri) */
// satılık arsalar [x, z, yön]: sanayi + sahil (tools/biz/plots.js ile OSM'deki boş, yola bakan yerlerden seçildi)
const PLOT_RAW = [[2115.4, -1212.5, -1.168], [2167.8, -1069, -1.224], [2174.9, -914.3, 1.883], [2266.4, -685, -1.608], [2260.8, -533.1, -1.608], [2253.9, -380.2, -1.623], [2032.6, -195.4, 3.069], [2388.7, -225, -0.011], [2567.3, -179, 3.123], [1890.4, -298.9, 0.006], [2007.8, -394.2, 1.562], [2402, -753.2, 0.207], [2551.7, -740.7, -2.935], [2716.4, -682.2, 1.528], [2186.7, 31.6, -1.588], [2303.1, 283.9, 3.137], [1771.9, -19.6, 2.811], [2388.8, -451.2, -1.611], [2657.4, -364.7, 3.123], [2383.2, -32, 3.14],
  // Büyükçekmece sahili: denize ~20 m, ön yüz sahil yoluna (4. değer: deniz manzarası, sanayiden bağımsız değerli konum)
  [-4348, -2506, 0.164, 0.9], [-3708, -2350, -0.362, 0.9], [-3608, -2298, -0.587, 0.9], [-3488, -2242, -0.476, 0.9], [-3360, -2166, -0.688, 0.85], [-3296, -2114, -0.597, 0.9], [-3192, -2006, -0.931, 0.9],
  // eski uydurma Köfteci Yusuf yeri (MediaMarkt'ın doğusu, Haramidere): özel arsa, konum 1.6 → en yüksek müşteri (listenin sonunda: eski arsa numaraları kaymasın)
  [3054.1, -1381.6, -1.452, 1.6]];
for (const [x, z] of PLOT_RAW) GEN_CLEARS.push([x, z, 25]);   // sadece otomatik binalar için          // [x, z, r] — bu dairelerdeki sıradan binalar çizilmez
const PLANS = [];           // inşa edilecek mekanlar
const EXTRA_CARS = [];      // [x, z, yaw] mekan otoparklarına araba
const MATS = {};
const lam = c => MATS[c] || (MATS[c] = MAT({ color: c }));
const glassM = PBR ? new THREE.MeshStandardMaterial({ color: 0x6f9fc0, roughness: 0.05, metalness: 0.8 }) : new THREE.MeshPhongMaterial({ color: 0x7fb2d4, shininess: 90, specular: 0xcfe6ff, emissive: 0x0a1822 });
const glassDark = PBR ? new THREE.MeshStandardMaterial({ color: 0x2c4a60, roughness: 0.05, metalness: 0.85 }) : new THREE.MeshPhongMaterial({ color: 0x35546b, shininess: 90, specular: 0xaaccee });
function curtainTex(pane = '#7aa9c9', frame = '#e9eef2', cols = 2, rows = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = frame; g.fillRect(0, 0, 64, 64);
  const gr = g.createLinearGradient(0, 0, 64, 64); gr.addColorStop(0, pane); gr.addColorStop(1, '#4d7895');
  g.fillStyle = gr; const pw = 64 / cols, ph = 64 / rows; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) g.fillRect(i * pw + 2, j * ph + 2, pw - 4, ph - 4);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const CURTAIN = PBR ? new THREE.MeshStandardMaterial({ map: curtainTex(), roughness: 0.12, metalness: 0.6 }) : new THREE.MeshPhongMaterial({ map: curtainTex(), shininess: 70, specular: 0x99bbdd });
const CURTAIN_BLUE = PBR ? new THREE.MeshStandardMaterial({ map: curtainTex('#3f6f9e', '#d7dde3', 1, 1), roughness: 0.12, metalness: 0.6 }) : new THREE.MeshPhongMaterial({ map: curtainTex('#3f6f9e', '#d7dde3', 1, 1), shininess: 70, specular: 0x99bbdd });
const winMat = c => MATS['w' + c] || (MATS['w' + c] = worldDetail(MAT({ map: WIN, roughnessMap: PBR ? WINP[1] : null, color: c, rough: 1 }), { grime: 1, tag: 'wm' }));
function panelTex(base, line) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 64, 64); g.strokeStyle = line; g.lineWidth = 2; g.strokeRect(1, 1, 62, 62); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
const panelMat = (base, line = '#00000022') => MATS['p' + base] || (MATS['p' + base] = MAT({ map: panelTex(base, line), rough: 0.6, metal: 0.1 }));

// --- ayak izinden duvar / çatı ---
function wallsGeo(R, y0, y1, uS = 3.6, vS = 3.2) {
  if (sarea(R) > 0) R = R.slice().reverse();
  const p = [], n = [], u = []; let uu = 0;
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
    const nx = -dz / L, nz = dx / L, u1 = uu + L / uS, v0 = y0 / vS, v1 = y1 / vS;
    p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
    for (let k = 0; k < 6; k++) n.push(nx, 0, nz); u.push(uu, v0, u1, v0, u1, v1, uu, v0, u1, v1, uu, v1); uu = u1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
}
function capGeo(R, y) { const A = { p: [], n: [] }; polyFlat(A, R, y, col('#fff')); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3)); return g; }
const lmGroups = [];
function styled(R, layers, roof = '#8d8d8d', parent = null) { // layers: [y0, y1, mat, uS, vS]
  const g = parent || new THREE.Group();
  for (const [y0, y1, mat, uS, vS] of layers) g.add(new THREE.Mesh(wallsGeo(R, y0, y1, uS, vS), mat));
  const top = layers[layers.length - 1][1]; g.add(new THREE.Mesh(capGeo(R, top), lam(roof)));
  // korkuluk
  g.add(new THREE.Mesh(wallsGeo(R, top, top + 1.1), lam('#e0e0e0')));
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; addSeg(a[0], a[1], b[0], b[1]); }
  addBuildingPoly(R);
  if (!parent) { scene.add(g); lmGroups.push(g); }
  return top;
}
function longestEdge(R, towardX, towardZ) { // yola bakan en uzun kenar
  let best = null, bs = -1e9; let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length;
  if (towardX === undefined) { const rd = nearRoad(cx, cz, 250, 4); if (rd) { towardX = rd.px; towardZ = rd.pz; } }
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const face = towardX === undefined ? 0 : -Math.hypot(mx - towardX, mz - towardZ) * 1.2; const sc = L + face; if (sc > bs) { bs = sc; best = { a, b, L, mx, mz }; } }
  // dışa bakan normal
  let nx = -(best.b[1] - best.a[1]) / best.L, nz = (best.b[0] - best.a[0]) / best.L; if ((best.mx - cx) * nx + (best.mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
  best.nx = nx; best.nz = nz; best.ry = Math.atan2(nx, nz); return best;
}
function signOn(edge, text, bg, fg, y, w, h, font) { // kenara yapışık tabela
  const m = new THREE.MeshBasicMaterial({ map: textTex(text, bg, fg, 1024, Math.round(1024 * h / w), font || Math.round(1024 * h / w * 0.62)) });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.4), [lam(bg), lam(bg), lam(bg), lam(bg), m, lam(bg)]);
  mesh.position.set(edge.mx + edge.nx * 0.4, y, edge.mz + edge.nz * 0.4); mesh.rotation.y = edge.ry; scene.add(mesh); return mesh;
}

// --- yerel koordinatlı model grubu ---
class Model {
  constructor(x, z, ry) { this.g = new THREE.Group(); this.g.position.set(x, 0, z); this.g.rotation.y = ry; this.x = x; this.z = z; this.c = Math.cos(ry); this.s = Math.sin(ry); scene.add(this.g); lmGroups.push(this.g); }
  w(lx, lz) { return [this.x + lx * this.c + lz * this.s, this.z - lx * this.s + lz * this.c]; }
  box(w, h, d, x, y, z, mat, coll = true, ry = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof mat === 'string' ? lam(mat) : mat); m.position.set(x, y, z); m.rotation.y = ry; this.g.add(m);
    let auto = false; if (coll === false && y - h / 2 < 0.3 && h > 0.6 && Math.max(w, d) < 12 && Math.min(w, d) > 0.04) coll = auto = true; // yerde duran eşyaların içinden geçilmesin
    if (coll && y - h / 2 < 1.6) { const c = Math.cos(ry), s = Math.sin(ry); const pts = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => this.w(x + u * c + v * s, z - u * s + v * c));
      for (let i = 0; i < 4; i++) addSeg(pts[i][0], pts[i][1], pts[(i + 1) % 4][0], pts[(i + 1) % 4][1]);
      if (w * d > 30 && !auto) addBuildingPoly(pts); }
    return m;
  }
  cyl(r, h, x, y, z, mat, seg = 8, coll = y - h / 2 < 0.4 && h > 0.6 && r >= 0.04 && r < 6) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), typeof mat === 'string' ? lam(mat) : mat); m.position.set(x, y, z); this.g.add(m); if (coll) { const [a, b] = this.w(x, z); addSeg(a - r, b - r, a + r, b + r); addSeg(a - r, b + r, a + r, b - r); } return m; }
  sign(text, bg, fg, w, h, x, y, z, ry = 0, font, depth = 0.35) {
    const m = new THREE.MeshBasicMaterial({ map: textTex(text, bg, fg, 1024, Math.max(64, Math.round(1024 * h / w)), font || Math.round(1024 * h / w * 0.6)) });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), [lam(bg), lam(bg), lam(bg), lam(bg), m, m]); mesh.position.set(x, y, z); mesh.rotation.y = ry; this.g.add(mesh); return mesh;
  }
  plane(w, d, x, z, y, mat) { mat = typeof mat === 'string' ? lam(mat) : mat;
    /* dünya koordinatında, haritanın zemin katmanlarıyla aynı 32 m arazi ızgarasına göre kesilir: yokuşu onlarla birebir aynı takip eder (eskiden 4 m'lik kendi ızgarası çimin/yolun altına girip çıkıyordu) */
    const A = gaF(), P0 = this.w(x - w / 2, z - d / 2), P1 = this.w(x + w / 2, z - d / 2), P2 = this.w(x + w / 2, z + d / 2), P3 = this.w(x - w / 2, z + d / 2);
    triUp(A, ...P0, ...P1, ...P2, y, 1, 1, 1); triUp(A, ...P0, ...P2, ...P3, y, 1, 1, 1);
    const p = A.p.arr(), n = p.length / 3, uv = new Float32Array(n * 2), nr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const dx = p[i * 3] - this.x, dz = p[i * 3 + 2] - this.z, lx = dx * this.c - dz * this.s, lz = dx * this.s + dz * this.c; uv[i * 2] = (lx - x) / w + 0.5; uv[i * 2 + 1] = 0.5 - (lz - z) / d; nr[i * 3 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); scene.add(m); lmGroups.push(m); return m; }
  parking(w, d, x, z, rows = 2) { // çizgili otopark + araba yerleri
    const S = 1024, H = Math.max(64, Math.round(S * d / w)), c = document.createElement('canvas'); c.width = S; c.height = H; const k = c.getContext('2d'); k.fillStyle = '#5b5d62'; k.fillRect(0, 0, S, H); // gerçek en-boy: çizgi her yönde ~13 cm
    for (let i = 0; i < 2600; i++) { const v = 70 + hash(i, 3) * 50 | 0; k.fillStyle = `rgba(${v},${v},${v + 3},0.5)`; k.fillRect(hash(i, 1) * S, hash(i, 2) * H, 2, 2); } // asfalt dokusu
    for (let i = 0; i < 6; i++) { k.fillStyle = 'rgba(20,20,22,0.18)'; k.beginPath(); k.ellipse(hash(i, 7) * S, hash(i, 8) * H, 20 + hash(i, 9) * 25, 9, 0, 0, 7); k.fill(); } // yağ lekesi
    k.strokeStyle = '#e4e4dc'; k.lineWidth = 3.5; const sw = 2.6, n = Math.floor(w / sw);
    for (let r = 0; r < rows; r++) { const rd = rows === 1 ? d : Math.min(5.2, d / 2), y0 = r ? H - H * rd / d : 0, y1 = r ? H : H * rd / d; /* sıralar ortada buluşur, üst üste binmez */ for (let i = 0; i <= n; i++) { const xx = i * sw / w * S; k.beginPath(); k.moveTo(xx, y0); k.lineTo(xx, y1); k.stroke(); }
      k.beginPath(); k.moveTo(0, r ? y0 : y1); k.lineTo(n * sw / w * S, r ? y0 : y1); k.stroke(); } // sıra başı çizgisi
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    /* arazi katmanlarının (≤0.05) üstünde, servis yolunun (0.12) altında: güçlü polygonOffset otoparkı yolun önüne geçirip yamalı titretiyordu */
    this.plane(w, d, x, z, 0.07, new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) if (hash(i * 7 + r, Math.round(x + z)) < 0.35) { const lx = x - w / 2 + (i + .5) * sw, ci = rows === 1 ? d / 2 : Math.min(2.6, d / 4), lz = z + (r ? d / 2 - ci : -d / 2 + ci); const [wx, wz] = this.w(lx, lz); EXTRA_CARS.push([wx, wz, this.g.rotation.y + (r ? 0 : Math.PI)]); }
  }
  umbrella(x, z, color = '#fff') { this.cyl(0.05, 2.4, x, 1.2, z, '#888', 5); const m = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 8), lam(color)); m.position.set(x, 2.5, z); this.g.add(m); this.box(0.8, 0.06, 0.8, x, 0.75, z, '#ddd', false); this.cyl(0.05, 0.75, x, 0.37, z, '#666', 5); }
  bench(x, z, ry = 0) { { const [a, b] = this.w(x, z), c = Math.cos(this.g.rotation.y + ry), sn = Math.sin(this.g.rotation.y + ry); addSeg(a - c * 0.9, b + sn * 0.9, a + c * 0.9, b - sn * 0.9); } this.box(1.8, 0.1, 0.5, x, 0.45, z, '#8d6e4e', false, ry); this.box(1.8, 0.5, 0.08, x - Math.sin(ry) * 0.22, 0.75, z - Math.cos(ry) * 0.22, '#8d6e4e', false, ry); }
  lamp(x, z) { this.cyl(0.08, 5, x, 2.5, z, '#555', 6, true); this.box(0.5, 0.2, 0.5, x, 5, z, '#fff7d6', false); }
  tree(lx, lz, s = 1) { const [x, z] = this.w(lx, lz); trees.push([x, z, s]); }
  flag(x, z, h = 10) { this.cyl(0.07, h, x, h / 2, z, '#ccc', 6, true); const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.6), new THREE.MeshBasicMaterial({ map: FLAG, side: THREE.DoubleSide })); m.position.set(x + 1.25, h - 0.9, z); this.g.add(m); }
  person(x, z, ry, shirt) { const c = makeChar(shirt || CAR_COLS[Math.floor(hash(x | 0, z | 0) * 10)], SKIN[Math.floor(hash(z | 0, x | 0) * 5)], charLook(x * 31 + z)); c.position.set(x, 0, z); c.rotation.y = ry; c.scale.setScalar(0.95); this.g.add(c); return c; }
}
const FLAG = (() => { const c = document.createElement('canvas'); c.width = 120; c.height = 80; const g = c.getContext('2d'); g.fillStyle = '#e30a17'; g.fillRect(0, 0, 120, 80);
  g.fillStyle = '#fff'; g.beginPath(); g.arc(45, 40, 20, 0, 7); g.fill(); g.fillStyle = '#e30a17'; g.beginPath(); g.arc(50, 40, 16, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 10, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(73 + Math.cos(a) * r, 40 + Math.sin(a) * r); } g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

// --- yer bulma ---
function rectFree(x, z, w, d, ry, real, margin = 2) {
  const c = Math.cos(ry), s = Math.sin(ry);
  for (let u = -w / 2 - margin; u <= w / 2 + margin + 0.01; u += Math.max(2, (w + 2 * margin) / 6)) for (let v = -d / 2 - margin; v <= d / 2 + margin + 0.01; v += Math.max(2, (d + 2 * margin) / 6)) {
    const px = x + u * c + v * s, pz = z - u * s + v * c; if (blocked(px, pz)) return false;
    for (const cl of CLEARS) if ((px - cl[0]) ** 2 + (pz - cl[1]) ** 2 < cl[2] * cl[2]) return false;
    const r = nearRoad(px, pz, 12); if (r && r.d < 0.5) return false;
    for (const b of real) if (Math.abs(b.cx - px) < 120 && Math.abs(b.cz - pz) < 80 && pip(px, pz, b.R)) return false;
  }
  return true;
}
// mekan için yol kenarında boş yer: ön yüzü (+z) yola bakar
function findSpot(x, z, w, d, real, maxR = 140, minHw = 2.5, avoidPlots = false) {
  const near = real.filter(b => Math.abs(b.cx - x) < maxR + 120 && Math.abs(b.cz - z) < maxR + 120);
  for (let r = 0; r <= maxR; r += 5) for (let a = 0; a < 6.283; a += r ? 5 / r : 7) {
    const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; const rd = nearRoad(px, pz, 60, minHw); if (!rd) continue;
    // yola dik hizala, yoldan biraz içeri
    const dx = rd.px - px, dz = rd.pz - pz, L = Math.hypot(dx, dz) || 1; const want = rd.hw + d / 2 + 4;
    const cx = rd.px - dx / L * want, cz = rd.pz - dz / L * want; const ry = Math.atan2(dx, dz);
    if (avoidPlots && (PLOT_RAW.some(([ax, az]) => Math.hypot(cx - ax, cz - az) < Math.hypot(w, d) / 2 + 26))) continue;
    if (rectFree(cx, cz, w, d, ry, near)) return { x: cx, z: cz, ry };
  }
  return null;
}
function footprintAt(real, x, z, minA = 300, maxD = 140) { let best = null, bd = 1e18;
  for (const b of real) { if (b.styled || b.a < minA) continue; if (pip(x, z, b.R)) return b; const d = (b.cx - x) ** 2 + (b.cz - z) ** 2; if (d < bd && d < maxD * maxD) { bd = d; best = b; } } return best; }

/* haritada ~40 bina iki kaynaktan iki kez gelmiş: duvarları aynı yere düşüp titriyor. Küçük kopyanın yarısından çoğu büyüğün içindeyse atılır;
   ikisinin de gerçek yüksekliği varsa ve küçük olan daha uzunsa (kaide üstünde kule) atılmaz, kaidenin tepesinden başlatılır */
function dedupeBuildings(real) { const C = 60, grid = new Map();
  real.forEach((b, k) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of b.R) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } b.k = k; b.bb = [x0, x1, z0, z1];
    for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C); i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C); j++) { const q = i * 100000 + j; (grid.get(q) || grid.set(q, []).get(q)).push(b); } });
  const drop = new Set();
  for (const S of real) { if (S.m > 0) continue; const [x0, x1, z0, z1] = S.bb, st = Math.max(0.7, Math.sqrt(S.a) / 10), seen = new Set(); let done = false;
    for (let i = Math.floor(x0 / C); i <= Math.floor(x1 / C) && !done; i++) for (let j = Math.floor(z0 / C); j <= Math.floor(z1 / C) && !done; j++) for (const L of grid.get(i * 100000 + j)) {
      if (L === S || seen.has(L) || drop.has(L) || L.m > 0 || L.a < S.a || (L.a === S.a && L.k > S.k)) continue; seen.add(L); const B = L.bb; if (B[1] <= x0 || x1 <= B[0] || B[3] <= z0 || z1 <= B[2]) continue;
      let n = 0, t = 0; for (let x = x0 + st / 2; x < x1; x += st) for (let z = z0 + st / 2; z < z1; z += st) if (pip(x, z, S.R)) { t++; if (pip(x, z, L.R)) n++; }
      if (!t || n < t * 0.5) continue; if (S.h > L.h && L.h > 6 && n >= t * 0.9) S.m = L.h; else drop.add(S); done = true; break; } }
  for (let k = real.length - 1; k >= 0; k--) { delete real[k].bb; delete real[k].k; if (drop.has(real[k])) real.splice(k, 1); } return drop.size; }
/* ---------- INNOVIA 2 / 3 / 4 (Esenyurt, Yeşil İnşaat) ----------
   Site sınırları, bloklar ve harita sınırının dışında kalan kuleler OSM'den (2026-12). Innovia 2: 2011'de oturuma açıldı, 23-27 kat, krem cephe;
   çevre duvarı + OSM'deki iki giriş yolunda ana kapı (terakota kemer, INNOVIA yazısı). Innovia 3: bitmiş kuleler. Innovia 4: 2018'de durdu, yarım beton kuleler. */
const INV = {
  I2: [[1920, -3137], [1868, -3095], [1760, -3021], [1694, -2955], [1684, -2935], [1680, -2920], [1682, -2899], [1693, -2855], [1710, -2799], [1725, -2762], [1774, -2680], [1784, -2671], [1832, -2690], [1906, -2730], [1935, -2746], [1935, -2751], [1964, -2773], [2001, -2805], [2090, -2906], [2075, -2933], [2061, -2959], [2119, -2995], [2105, -3048], [2058, -3017], [2017, -3077], [1955, -3175]],
  I3: [[1963, -3229], [1896, -3158], [1884, -3146], [1850, -3120], [1786, -3399], [1732, -3635], [1798, -3672], [1820, -3676], [1828, -3679], [1848, -3633], [1947, -3434], [1982, -3339], [1978, -3260]],
  I4: [[1732, -3635], [1671, -3600], [1573, -3575], [1588, -3518], [1611, -3402], [1620, -3360], [1628, -3302], [1624, -3232], [1622, -3208], [1620, -3176], [1620, -3143], [1624, -3117], [1628, -3090], [1633, -3072], [1647, -3029], [1652, -3002], [1656, -2987], [1665, -2975], [1675, -2978], [1713, -3022], [1751, -3055], [1802, -3089], [1806, -3091], [1850, -3120], [1786, -3399]],
  T3: [[[1765, -3614], [1790, -3620], [1803, -3562], [1777, -3556]], [[1783, -3541], [1806, -3545], [1815, -3487], [1793, -3483]], [[1799, -3467], [1821, -3471], [1830, -3412], [1808, -3408]]],
  T4: [[[1675, -3588], [1728, -3601], [1737, -3568], [1721, -3564], [1716, -3583], [1679, -3574]], [[1654, -3583], [1601, -3570], [1609, -3537], [1625, -3541], [1620, -3560], [1658, -3569]], [[1640, -3521], [1649, -3486], [1628, -3480], [1619, -3515]], [[1736, -3546], [1745, -3511], [1724, -3505], [1715, -3540]], [[1749, -3493], [1758, -3457], [1737, -3452], [1728, -3487]]],
  G2: [[1920.9, -2738.0], [1922.5, -3139.3]] /* ana kapılar: oyundaki yolların site sınırını kestiği iki nokta (OSM'deki iki giriş yoluyla aynı) */
};
/* Model'in düz renkli parçalarını tek ağda birleştirir (kapı, vinç, şezlong: onlarca çizim çağrısı yerine bir); cam, tabela, dokulu parçalar kalır */
const INV_VC = MAT({ vertexColors: true, rough: 0.8 });
function mergeModel(m) { const L = [], keep = []; for (const c of m.g.children) { const mt = c.material; if (c.isMesh && !Array.isArray(mt) && !mt.map && !mt.transparent && mt !== glassDark && mt !== glassM && mt.color) { c.updateMatrix(); L.push([c.geometry, '#' + mt.color.getHexString(), c.matrix.clone()]); } else keep.push(c); }
  if (L.length < 2) return; m.g.clear(); for (const c of keep) m.g.add(c); const ms = new THREE.Mesh(mergeColored(L), INV_VC); ms.castShadow = ms.receiveShadow = SHADOWS; m.g.add(ms); }
/* Innovia yazıları tek doku atlasında, tek çizimde (her tabela 6 yüzlü kutu = 6 çizimdi; 24 tabela ~140 çizim ediyordu). Arka levhalar tek renkli ağda */
const INV_TX = {}; /* CC0 (ambientCG): havuz fayansı Tiles134A, kapı kaplaması GlazedTerracotta001; 512 px */
const invTex = (f, rx, ry) => { const t = (INV_TX[f] || (INV_TX[f] = new THREE.TextureLoader().load(ASSET('tex/' + f)))).clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; };
const INV_SIGNS = [];
const invSign = (x, z, y, ry, text, w, h, bg, fg = '#fff') => INV_SIGNS.push({ x, z, y, ry, text, w, h, bg, fg });
function invSignsFlush() { if (!INV_SIGNS.length) return; const T = [...new Set(INV_SIGNS.map(s => s.text + '|' + s.bg + '|' + s.fg))], CW = 512, CH = 96, cols = 2, rows = Math.ceil(T.length / cols), c = document.createElement('canvas'); c.width = CW * cols; c.height = CH * rows; const k = c.getContext('2d');
  T.forEach((t, i) => { const [txt, bg, fg] = t.split('|'), x = (i % cols) * CW, y = Math.floor(i / cols) * CH; k.fillStyle = bg; k.fillRect(x, y, CW, CH); k.fillStyle = fg; k.textAlign = 'center'; k.textBaseline = 'middle'; let f = 64; k.font = `bold ${f}px sans-serif`; while (k.measureText(txt).width > CW * 0.9 && f > 20) k.font = `bold ${f -= 4}px sans-serif`; k.fillText(txt, x + CW / 2, y + CH / 2 + 2); });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const P = [], U = [], N = [], back = [];
  for (const s of INV_SIGNS) { const i = T.indexOf(s.text + '|' + s.bg + '|' + s.fg), u0 = (i % cols) / cols, u1 = u0 + 1 / cols, v1 = 1 - Math.floor(i / cols) / rows, v0 = v1 - 1 / rows, g = new THREE.PlaneGeometry(s.w, s.h).toNonIndexed(); const fx = Math.sin(s.ry), fz = Math.cos(s.ry);
    const uv = g.attributes.uv.array; for (let q = 0; q < uv.length; q += 2) { uv[q] = u0 + uv[q] * (u1 - u0); uv[q + 1] = v0 + uv[q + 1] * (v1 - v0); } g.applyMatrix4(M4(s.x + fx * 0.13, s.y, s.z + fz * 0.13, s.ry));
    P.push(...g.attributes.position.array); U.push(...g.attributes.uv.array); N.push(...g.attributes.normal.array); back.push([new THREE.BoxGeometry(s.w + 0.16, s.h + 0.16, 0.2), s.bg, M4(s.x, s.y, s.z, s.ry)]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.computeBoundingSphere();
  for (const ms of [new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex })), new THREE.Mesh(mergeColored(back), INV_VC)]) { scene.add(ms); lmGroups.push(ms); } INV_SIGNS.length = 0; }
const invC = R => { let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } return [cx / R.length, cz / R.length]; };
const invArea = R => Math.abs(sarea(R));
/* bitmiş kule: harita bina sistemi (parçaya gömülü, yokuşta tek noktadan oturur) + Innovia çizgisi: köşe bantları, kaide, tepe çerçevesi, uzun yüzde dikey bant */
function invTower(R, h, wall, trim, crown, band) {
  if (sarea(R) > 0) R = R.slice().reverse(); const [cx, cz] = invC(R);
  building(R, h, col(wall), col('#9ea2a6'), 0, false, 1); { const l = dGrid.get(Math.floor(cx / DG) * 100000 + Math.floor(cz / DG)); if (l && l.length) l[l.length - 1].hd = 16; }
  const C = chunk(cx, cz), f0 = C.f.p.length;
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 1.5) continue;
    const ry = Math.atan2(dx, dz), nx = -dz / L, nz = dx / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    addGeo('box', mx + nx * 0.15, 2.2, mz + nz * 0.15, 0.3, 4.4, L, ry, '#80858b', cx, cz); /* kaide (giriş katı) */
    addGeo('box', mx + nx * 0.2, h + 0.4, mz + nz * 0.2, 0.4, 3.2, L + 0.4, ry, crown, cx, cz); /* tepe çerçevesi */
    addGeo('box', a[0], (h + 2) / 2, a[1], 1.3, h + 2, 1.3, ry, trim, cx, cz); /* köşe bandı */
    if (L > 20) addGeo('box', mx + nx * 0.18, (h + 3.2) / 2, mz + nz * 0.18, 0.36, h - 4.4, 2.6, ry, band, cx, cz); /* dikey bant (balkon aksı) */
  }
  tbMark(C.f, f0, cx, cz); return R;
}
/* yarım kalmış beton kule dokusu: bir göz (6 m) × bir kat (3 m); infill = alt katlarda örülmüş tuğla duvar + pencere boşluğu */
function skelTex(infill) { const c = document.createElement('canvas'); c.width = 96; c.height = 48; const k = c.getContext('2d');
  if (infill) { k.fillStyle = '#a3604a'; k.fillRect(0, 0, 96, 48); k.strokeStyle = 'rgba(70,35,25,0.35)'; k.lineWidth = 1; for (let y = 3; y < 40; y += 4) { k.beginPath(); k.moveTo(0, y + 0.5); k.lineTo(96, y + 0.5); k.stroke(); } k.fillStyle = '#18191b'; k.fillRect(30, 10, 38, 26); }
  else { const g = k.createLinearGradient(0, 0, 0, 48); g.addColorStop(0, '#3c3e40'); g.addColorStop(1, '#56585a'); k.fillStyle = g; k.fillRect(0, 0, 96, 48); k.fillStyle = '#8a8984'; k.fillRect(47, 0, 7, 37); k.fillStyle = '#6c6d6e'; k.fillRect(20, 2, 3, 35); k.fillRect(74, 2, 3, 35); /* iç kolonlar, iskele dikmesi */ }
  k.fillStyle = '#b4b2ac'; k.fillRect(0, 36, 96, 12); k.fillStyle = '#a9a7a1'; k.fillRect(0, 0, 10, 48); /* döşeme + dış kolon: çıplak beton */
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const im = new Image(); im.onload = () => { k.globalCompositeOperation = 'multiply'; k.globalAlpha = 0.75; for (const [x, y, w, h] of [[0, 36, 96, 12], [0, 0, 10, 48]].concat(infill ? [] : [[47, 0, 7, 37]])) k.drawImage(im, x * 4, y * 4, w * 4, h * 4, x, y, w, h); t.needsUpdate = true; }; im.src = ASSET('ground/concrete_c.jpg'); /* döşeme ve kolonlara gerçek beton dokusu (oyundaki mevcut doku) */ return t; }
/* yarım kuleler tek çizimde (malzeme başına bir ağ); tb: yokuşta kule merkezinden oturur, eğilmez */
function invSkeletons(list) {
  const mk = () => ({ p: [], n: [], u: [], t: [] }), S = mk(), F = mk();
  const quad = (A, a, b, y0, y1, nx, nz, u0, u1, cx, cz) => { A.p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);
    A.u.push(u0, y0 / 3, u1, y0 / 3, u1, y1 / 3, u0, y0 / 3, u1, y1 / 3, u0, y1 / 3); for (let k = 0; k < 6; k++) { A.n.push(nx, 0, nz); A.t.push(cx * 4, cz * 4, 1); } };
  for (const [R0, floors, fill] of list) { const R = sarea(R0) > 0 ? R0.slice().reverse() : R0, [cx, cz] = invC(R), h = floors * 3, yf = fill * 3; let u = 0;
    for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
      const nx = -dz / L, nz = dx / L, u1 = u + Math.max(1, Math.round(L / 6)); if (yf > 0) quad(F, a, b, 0, yf, nx, nz, u, u1, cx, cz); quad(S, a, b, yf, h, nx, nz, u, u1, cx, cz); u = u1;
      addSeg(a[0], a[1], b[0], b[1]); }
    const V = R.map(v => new THREE.Vector2(v[0], v[1])); for (const t of THREE.ShapeUtils.triangulateShape(V, [])) for (const j of [t[0], t[2], t[1]]) { S.p.push(V[j].x, h, V[j].y); S.n.push(0, 1, 0); S.u.push(0.5, 0.05); S.t.push(cx * 4, cz * 4, 1); } /* çatı döşemesi */
    addBuildingPoly(R); }
  for (const [A, infill] of [[S, 0], [F, 1]]) { if (!A.p.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.u, 2));
    if (TERR.H) g.setAttribute('tb', new THREE.BufferAttribute(new Int16Array(A.t.map(Math.round)), 3)); g.computeBoundingSphere();
    const m = MAT({ map: skelTex(infill), rough: 0.95 }); m.defines = Object.assign(m.defines || {}, { TERR_BASE: '' }); const ms = new THREE.Mesh(g, m); ms.castShadow = ms.receiveShadow = SHADOWS; if (TERR.H) ms.customDepthMaterial = BLD_DEPTH; scene.add(ms); lmGroups.push(ms); } }
function invCrane(x, z, ry, H) { const m = new Model(x, z, ry), y = '#e8b10c';
  m.box(2, H, 2, 0, H / 2, 0, y); m.box(1.4, 1.4, 46, 0, H + 0.7, 14, y, false); m.box(1.6, 1.6, 14, 0, H + 0.8, -7, y, false); m.box(2.6, 2.4, 3, 0, H - 1.4, -12, '#8d8d8d', false);
  m.box(2.2, 2.2, 2.2, 0, H + 2.4, 0, '#d9d9d9', false); m.box(0.4, 7, 0.4, 0, H + 4.9, 0, y, false); m.box(4, 0.6, 4, 0, 0.3, 0, '#8d8d8d'); mergeModel(m); }
function barsTex() { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const k = c.getContext('2d'); k.fillStyle = '#2f3337';
  for (let x = 2; x < 64; x += 8) k.fillRect(x, 0, 3, 64); k.fillRect(0, 0, 64, 4); k.fillRect(0, 56, 64, 5);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; }
/* çevre duvarı: alçak duvar + demir parmaklık + aralıklı kolon; yol/kaldırım, bina ve kapı önünde boşluk bırakır. Tüm parçalar tek ağ (renkli) + tek parmaklık ağı */
function invWall(P, gates, kind) { const solid = [], bars = []; let k = 0;
  for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L / 3)), ry = Math.atan2(dx, dz);
    let nx = -dz / L, nz = dx / L; if (!pip(a[0] + dx / 2 + nx * 2, a[1] + dz / 2 + nz * 2, P)) { nx = -nx; nz = -nz; } /* site içine bakan normal */
    for (let s = 0; s < n; s++) { let x0 = a[0] + dx * s / n, z0 = a[1] + dz * s / n, x1 = a[0] + dx * (s + 1) / n, z1 = a[1] + dz * (s + 1) / n, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; const l = L / n;
      if (gates.some(g => Math.hypot(mx - g[0], mz - g[1]) < g[2])) continue;
      /* sınır kaldırımın üstünden geçiyorsa duvar kaldırımın hemen içine çekilir (eskiden orada 200 m açık kalıyordu) */
      let rd = nearRoad(mx, mz, 40), sh = 0; while (rd && rd.d < 0.8 && sh < 14) { sh += Math.max(0.5, 0.9 - rd.d); rd = nearRoad(mx + nx * sh, mz + nz * sh, 40); }
      if (rd && rd.d < 0.8) continue; if (sh) { x0 += nx * sh; z0 += nz * sh; x1 += nx * sh; z1 += nz * sh; mx += nx * sh; mz += nz * sh; }
      if (insideBuilding(mx, mz) || blocked(mx, mz)) continue;
      addSeg(x0, z0, x1, z1); k++;
      if (kind === 'hoard') { solid.push([new THREE.BoxGeometry(0.08, 2.5, l), '#c5ced4', M4(mx, 1.25, mz, ry)], [new THREE.BoxGeometry(0.14, 2.6, 0.14), '#7b858c', M4(x0, 1.3, z0, ry)]); continue; }
      solid.push([new THREE.BoxGeometry(0.3, 0.95, l), '#e3d7c2', M4(mx, 0.475, mz, ry)], [new THREE.BoxGeometry(0.42, 0.08, l), '#c9bda6', M4(mx, 0.99, mz, ry)], [new THREE.BoxGeometry(0.06, 0.06, l), '#2f3337', M4(mx, 2.3, mz, ry)]);
      if (k % 2) solid.push([new THREE.BoxGeometry(0.5, 2.45, 0.5), '#d3c6ae', M4(x0, 1.225, z0, ry)], [new THREE.BoxGeometry(0.62, 0.1, 0.62), '#bfb299', M4(x0, 2.5, z0, ry)]);
      const pg = new THREE.PlaneGeometry(l, 1.32); pg.applyMatrix4(M4(mx, 1.69, mz, ry + Math.PI / 2)); const uv = pg.attributes.uv.array; for (let q = 0; q < uv.length; q += 2) uv[q] *= l; bars.push(pg); } }
  if (solid.length) { const ms = new THREE.Mesh(mergeColored(solid), MAT({ vertexColors: true, rough: 0.85 })); ms.receiveShadow = SHADOWS; scene.add(ms); lmGroups.push(ms); }
  if (bars.length) { const P2 = [], N2 = [], U2 = []; for (const g of bars) { const q = g.index ? g.toNonIndexed() : g; P2.push(...q.attributes.position.array); N2.push(...q.attributes.normal.array); U2.push(...q.attributes.uv.array); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); g.computeBoundingSphere();
    const ms = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: barsTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide })); scene.add(ms); lmGroups.push(ms); }
  return k; }
/* ana kapı (fotoğraftaki gibi): iki yanda terakota kule, yolun üstünden geçen kemer, koyu bantta INNOVIA, içeride güvenlik kulübesi, kalkık bariyerler */
function invGate(x, z) { const rd = nearRoad(x, z, 25); if (!rd) return null; const ry = rd.ang, hw = rd.hw, m = new Model(x, z, ry);
  const inn = pip(x + Math.sin(ry) * 9, z + Math.cos(ry) * 9, INV.I2) ? 1 : -1, ox = hw + 0.4, pw = 4.4, W = (ox + pw) * 2, tc = '#a4553b';
  const tcM = MAT({ map: invTex('terracotta_c.jpg', 2, 3), color: 0xd89a80, rough: 0.6 }); for (const s of [-1, 1]) { const px = s * (ox + pw / 2); m.box(pw, 7.2, 6, px, 3.6, 0, tcM); m.box(pw + 0.2, 1.1, 6.2, px, 0.55, 0, '#45484c'); m.box(pw + 0.3, 0.3, 6.3, px, 7.35, 0, '#7f3f2c', false); }
  m.box(W, 2.1, 6.4, 0, 7.15, 0, MAT({ map: invTex('terracotta_c.jpg', W / 3, 1), color: 0xd89a80, rough: 0.6 }), false); m.box(W + 0.3, 0.25, 6.7, 0, 8.3, 0, '#7f3f2c', false);
  for (const sz of [-1, 1]) { const [sx, sz2] = m.w(0, sz * 3.22); invSign(sx, sz2, 7.15, ry + (sz > 0 ? 0 : Math.PI), 'INNOVIA', Math.min(W * 0.62, 16), 1.25, '#2b2d30'); }
  for (const s of [-1, 1]) m.box(0.5, 0.12, 0.5, s * (ox - 1.2), 6.04, 0, '#fff6d8', false); /* kemer altı aydınlatma */
  const bx = ox + pw / 2; m.box(2.6, 2.7, 2.6, bx, 1.35, inn * 5.2, '#e9edf0'); m.box(2.7, 0.9, 2.7, bx, 1.9, inn * 5.2, glassDark, false); m.box(3.2, 0.2, 3.2, bx, 2.8, inn * 5.2, '#5d6166', false); /* güvenlik kulübesi */
  for (const s of [-1, 1]) { m.box(0.35, 1.1, 0.35, s * (ox - 0.3), 0.55, inn * 2.2, '#f2c94c', false); /* kalkık bariyer: direkten yola doğru, ~72° yukarı */
    const Lr = Math.max(2, hw - 0.6), ag = new THREE.BoxGeometry(Lr, 0.09, 0.09); ag.translate(Lr / 2, 0, 0); const arm = new THREE.Mesh(ag, lam('#e53935')); arm.position.set(s * (ox - 0.3), 1.12, inn * 2.2); arm.rotation.z = s > 0 ? Math.PI - 1.25 : 1.25; m.g.add(arm); }
  mergeModel(m); return { x, z, r: hw + pw + 1.5, ry, inn };
}
/* uydu görüntüsünden ölçülenler (2026-12; görüntü kopyalanmadı, yalnız yer/boyut): açık havuzlar ve E blokları arasındaki spor alanı (iki havuzun ortasında) */
INV.POOLS = [[[1952.6, -3002.3], [1978.9, -3016.4], [1988.5, -2998.8], [1961.8, -2984.3]], [[2003.5, -2928.0], [2031.8, -2937.8], [2040.6, -2912.4], [2012.3, -2902.6]],
  [[1815.0, -2970.0], [1822.7, -2972.4], [1837.2, -2946.0], [1828.8, -2943.6]], [[1855.2, -2931.5], [1870.8, -2936.3], [1873.7, -2926.7], [1858.8, -2920.7]]];
INV.SPORT = [[1962.5, -2974.9], [1997.6, -2993.4], [2026.9, -2946.6], [1991.8, -2924.1]];
INV.NAMES = [['A1', 1793, -2720], ['A2', 1751, -2780], ['D', 1733, -2830], ['B2', 1883, -2996], ['B3', 1834, -2993], ['B4', 1890, -2802], ['B5', 1843, -2794], ['B6', 1752, -2936], ['B7', 1784, -2986], ['B8', 1943, -2808],
  ['C1', 1952, -2907], ['C2', 1925, -2954], ['E1', 1918, -3074], ['E2', 1948, -3046], ['E3', 2039, -2953], ['E4', 2040, -2888]]; /* OSM blok adları */
/* dikdörtgen (4 köşe) → merkez, uzun eksen açısı, yarı boy/en; Model uzun ekseni yerel +z alır */
function invRect(R) { const [cx, cz] = invC(R); let e1 = [R[1][0] - R[0][0], R[1][1] - R[0][1]], e2 = [R[2][0] - R[1][0], R[2][1] - R[1][1]]; if (Math.hypot(...e2) > Math.hypot(...e1)) [e1, e2] = [e2, e1];
  return { cx, cz, ry: Math.atan2(e1[0], e1[1]), L: Math.hypot(...e1) / 2, W: Math.hypot(...e2) / 2 }; }
const invFlat = (R, y, surf, c) => { const [cx, cz] = invC(R); SURF = PBR ? surf : 0; polyFlat(chunk(cx, cz).f, R, y, c); SURF = 0; };
const DECK_C = () => PBR ? new THREE.Color(1.18, 1.14, 1.06) : col('#e9e3d6');
/* havuz: döşeme (0.08) + su (0.1) + beyaz bordür + merdiven + şezlong/şemsiye; parçalar tek ağ */
function invPool(R, dw) { const q = invRect(R), m = new Model(q.cx, q.cz, q.ry), L = q.L, W = q.W;
  const deck = [m.w(-W - dw, -L - dw), m.w(W + dw, -L - dw), m.w(W + dw, L + dw), m.w(-W - dw, L + dw)]; invFlat(deck, 0.08, S_PLZ, DECK_C());
  m.plane(2 * W, 2 * L, 0, 0, 0.1, MAT({ map: invTex('pool_c.jpg', W, L), color: 0xbfeeff, rough: 0.12, metal: 0.05 })); /* su: fayans dokusu (1 tekrar = 2 m) + mavi ton */
  for (const s of [-1, 1]) { m.box(0.45, 0.14, 2 * L + 0.9, s * (W + 0.22), 0.13, 0, '#f2f2ef', false); m.box(2 * W, 0.14, 0.45, 0, 0.13, s * (L + 0.22), '#f2f2ef', false); }
  for (const s of [-1, 1]) { const z = s * (L - 1.5); for (const o of [-0.3, 0.3]) m.box(0.05, 1.0, 0.05, -W - 0.15, 0.6, z + o, '#cfd8dc', false); m.box(0.05, 0.05, 0.65, -W - 0.15, 1.08, z, '#cfd8dc', false); }
  if (dw >= 4) for (const s of [-1, 1]) for (let z = -L + 1.4, j = 0; z < L - 1; z += 2.4, j++) { const lx = s * (W + 2.3); m.box(1.9, 0.3, 0.7, lx, 0.35, z, '#f5f5f3', false); m.box(0.5, 0.45, 0.7, lx + s * 0.72, 0.58, z, '#f5f5f3', false); if (j % 3 === 1) m.umbrella(s * (W + dw - 0.9), z, j % 2 ? '#1e88e5' : '#ffffff'); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { m.lamp(sx * (W + dw - 0.4), sz * (L + dw - 0.4)); m.cyl(0.28, 0.9, sx * (W + dw - 1.4), 0.45, sz * (L + dw - 0.5), '#3e5d3a', 10); } /* köşe lambası + çöp kutusu */
  for (const sz of [-1, 1]) m.bench(0, sz * (L + dw - 0.9), sz > 0 ? Math.PI : 0); /* uçlarda bank: havuza bakar */
  mergeModel(m); return deck; }
/* saha dokusu: m başına 20 px; çizgiler gerçek ölçüde */
function invCourtTex(kind, w, d) { const S = Math.min(20, 1024 / Math.max(w, d)), c = document.createElement('canvas'); c.width = Math.round(w * S); c.height = Math.round(d * S); const k = c.getContext('2d'), X = v => v * S;
  const line = (x0, z0, x1, z1) => { k.beginPath(); k.moveTo(X(x0), X(z0)); k.lineTo(X(x1), X(z1)); k.stroke(); }; k.strokeStyle = '#f4f4f0'; k.lineWidth = Math.max(2, 0.08 * S);
  if (kind === 'futsal') { k.fillStyle = '#3f8f4a'; k.fillRect(0, 0, c.width, c.height); for (let i = 0; i < w; i += 4) { k.fillStyle = 'rgba(255,255,255,0.05)'; k.fillRect(X(i), 0, X(2), c.height); }
    k.strokeRect(X(1), X(1), X(w - 2), X(d - 2)); line(w / 2, 1, w / 2, d - 1); k.beginPath(); k.arc(X(w / 2), X(d / 2), X(3), 0, 7); k.stroke(); for (const s of [0, 1]) { const x = s ? w - 1 : 1, dx = s ? -1 : 1; k.strokeRect(X(Math.min(x, x + dx * 5)), X(d / 2 - 4), X(5), X(8)); } }
  else if (kind === 'tennis') { k.fillStyle = '#4c8a54'; k.fillRect(0, 0, c.width, c.height); const cw = 10.97, cl = 23.77, x0 = (w - cw) / 2, z0 = (d - cl) / 2; k.fillStyle = '#2f6fa3'; k.fillRect(X(x0), X(z0), X(cw), X(cl));
    k.strokeRect(X(x0), X(z0), X(cw), X(cl)); line(x0 + 1.37, z0, x0 + 1.37, z0 + cl); line(x0 + cw - 1.37, z0, x0 + cw - 1.37, z0 + cl); line(x0 + 1.37, d / 2 - 6.4, x0 + cw - 1.37, d / 2 - 6.4); line(x0 + 1.37, d / 2 + 6.4, x0 + cw - 1.37, d / 2 + 6.4); line(w / 2, d / 2 - 6.4, w / 2, d / 2 + 6.4); line(x0, d / 2, x0 + cw, d / 2); }
  else { k.fillStyle = '#2d5f8c'; k.fillRect(0, 0, c.width, c.height); const cw = 15, cl = 28, x0 = (w - cw) / 2, z0 = (d - cl) / 2; k.fillStyle = '#c4572f'; k.fillRect(X(x0), X(z0), X(cw), X(cl)); k.strokeRect(X(x0), X(z0), X(cw), X(cl)); line(x0, d / 2, x0 + cw, d / 2);
    k.beginPath(); k.arc(X(w / 2), X(d / 2), X(1.8), 0, 7); k.stroke(); for (const s of [0, 1]) { const zb = s ? z0 + cl : z0, dz = s ? -1 : 1; k.fillStyle = '#2d5f8c'; k.fillRect(X(w / 2 - 2.45), X(Math.min(zb, zb + dz * 5.8)), X(4.9), X(5.8)); k.strokeRect(X(w / 2 - 2.45), X(Math.min(zb, zb + dz * 5.8)), X(4.9), X(5.8));
      k.beginPath(); k.arc(X(w / 2), X(zb + dz * 1.575), X(6.75), s ? Math.PI + 0.22 : 0.22, s ? 2 * Math.PI - 0.22 : Math.PI - 0.22); k.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshLambertMaterial({ map: t, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); }
/* spor alanı (uydudaki yeşil alan, iki havuzun arasında): futsal + tenis + basket, 4 m tel çit (havuz tarafında kapı), aydınlatma direkleri */
function invSport(R) { const TL = R[0], TR = R[1], BR = R[2], W = Math.hypot(TR[0] - TL[0], TR[1] - TL[1]), Lg = Math.hypot(BR[0] - TR[0], BR[1] - TR[1]), [cx, cz] = invC(R), ry = Math.atan2(BR[0] - TR[0], BR[1] - TR[1]), m = new Model(cx, cz, ry);
  invFlat(R, 0.095, 0, col('#3d7a46')); /* katmanlar ≥1.5 cm arayla: çim .05, yol .065, döşeme .08, saha .095, su .10, saha çizgisi .11 (1 cm'de uzaktan titreşiyordu) */
  const zf = -Lg / 2 + 11, zl0 = -Lg / 2 + 22, Ll = Lg / 2 - 1 - zl0, zl = zl0 + Ll / 2, wt = 16, wb = W - 3 - wt, xt = -W / 2 + 1 + wt / 2, xb = W / 2 - 1 - wb / 2;
  m.plane(W - 2, 19, 0, zf, 0.11, invCourtTex('futsal', W - 2, 19)); m.plane(wt, Ll, xt, zl, 0.11, invCourtTex('tennis', wt, Ll)); m.plane(wb, Ll, xb, zl, 0.11, invCourtTex('basket', wb, Ll));
  for (const s of [-1, 1]) { const gx = s * (W / 2 - 1.6); for (const o of [-1.5, 1.5]) m.box(0.1, 2, 0.1, gx, 1, zf + o, '#f5f5f5'); m.box(0.1, 0.1, 3.1, gx, 2, zf, '#f5f5f5', false); m.box(1, 0.06, 0.06, gx + s * 0.5, 2, zf - 1.5, '#e0e0e0', false); m.box(1, 0.06, 0.06, gx + s * 0.5, 2, zf + 1.5, '#e0e0e0', false); } /* kaleler */
  for (const s of [-1, 1]) { const z = zl + s * (Ll / 2 - 0.6); m.box(0.16, 3.4, 0.16, xb, 1.7, z, '#5f6b73'); m.box(0.12, 0.12, 1.3, xb, 3.35, z - s * 0.6, '#5f6b73', false); m.box(1.8, 1.05, 0.06, xb, 3.5, z - s * 1.25, '#f5f5f5', false);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.02, 6, 16), lam('#ff5a00')); rim.rotation.x = Math.PI / 2; rim.position.set(xb, 3.05, z - s * 1.55); m.g.add(rim); } /* potalar */
  for (const s of [-1, 1]) m.box(0.1, 1.07, 0.1, xt + s * 6.4, 0.53, zl, '#3c4043'); m.box(12.8, 0.07, 0.03, xt, 1.04, zl, '#ffffff', false);
  { const net = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 0.95), new THREE.MeshLambertMaterial({ color: 0x1c1c1c, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false })); net.position.set(xt, 0.52, zl); m.g.add(net); }
  /* tel çit: dış çevre + futsal ile kortlar arası; havuz tarafında 3 m kapı */
  const FH = 4, fz = [[-W / 2, -Lg / 2, -1.5, -Lg / 2], [1.5, -Lg / 2, W / 2, -Lg / 2], [W / 2, -Lg / 2, W / 2, Lg / 2], [W / 2, Lg / 2, -W / 2, Lg / 2], [-W / 2, Lg / 2, -W / 2, -Lg / 2], [-W / 2, zl0 - 0.5, W / 2 - 4, zl0 - 0.5]], P2 = [], U2 = [], N2 = [];
  for (const [x0, z0, x1, z1] of fz) { const L = Math.hypot(x1 - x0, z1 - z0), g = new THREE.PlaneGeometry(L, FH).toNonIndexed(); g.applyMatrix4(M4((x0 + x1) / 2, FH / 2, (z0 + z1) / 2, Math.atan2(z0 - z1, x1 - x0))); const uv = g.attributes.uv.array; for (let i = 0; i < uv.length; i += 2) { uv[i] *= L / 0.6; uv[i + 1] *= FH / 0.6; }
    P2.push(...g.attributes.position.array); U2.push(...g.attributes.uv.array); N2.push(...g.attributes.normal.array); const [ax, az] = m.w(x0, z0), [bx, bz] = m.w(x1, z1); addSeg(ax, az, bx, bz);
    for (let t = 0; t <= L + 0.01; t += 3) m.box(0.08, FH, 0.08, x0 + (x1 - x0) * t / L, FH / 2, z0 + (z1 - z0) * t / L, '#556169', false); m.box(L, 0.06, 0.06, (x0 + x1) / 2, FH, (z0 + z1) / 2, '#556169', false, Math.atan2(x1 - x0, z1 - z0) - Math.PI / 2); }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2)); const ft = fenceTex(); m.g.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: ft, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, color: 0xb0bec5 }))); }
  for (const [x, z] of [[-W / 2, -Lg / 2], [W / 2, -Lg / 2], [W / 2, Lg / 2], [-W / 2, Lg / 2], [-W / 2, zl0], [W / 2, zl0]]) { m.box(0.22, 9, 0.22, x, 4.5, z, '#9aa3a9'); m.box(1.2, 0.35, 0.5, x - Math.sign(x) * 0.5, 9, z, '#eef3f6', false); }
  mergeModel(m); }
/* blok girişi: kapı site içi yola en yakın yüzde (uydudan görünmüyor; oyuncu işaretleriyle düzeltilecek). Cam kapı, saçak, tabela, basamak ve yürüme yolu yerel zemine oturur */
function invDoor(R, name, paths) { if (sarea(R) > 0) R = R.slice().reverse(); const [cx, cz] = invC(R); let best = null;
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 7) continue; const nx = -dz / L, nz = dx / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    const rd = nearRoad(mx + nx * 3, mz + nz * 3, 80); const d = rd ? Math.hypot(rd.px - mx, rd.pz - mz) + (pip(rd.px, rd.pz, INV.I2) ? 0 : 1000) : 1e9; /* site içi yol öncelikli */ if (!best || d < best.d) best = { d, mx, mz, nx, nz, ry: Math.atan2(dx, dz), rd, L }; }
  if (!best) return; const { mx, mz, nx, nz, ry } = best;
  addGeo('box', mx + nx * 0.12, 0.6, mz + nz * 0.12, 0.14, 4.0, 3.2, ry, '#22303a', cx, cz); addGeo('box', mx + nx * 0.16, 2.75, mz + nz * 0.16, 0.2, 0.26, 3.8, ry, '#6b7177', cx, cz);
  addGeo('box', mx + nx * 1.15, 3.35, mz + nz * 1.15, 2.3, 0.24, 4.8, ry, '#5f656b', cx, cz); /* kapı takımı yerel zemine oturur (binaya bağlanınca yokuşta saçak tabelanın üstünde asılı kalıyordu) */
  addGeo('box', mx + nx * 1.3, 0.08, mz + nz * 1.3, 2.6, 0.16, 4.4, ry, '#cfc8bb', cx, cz); /* basamak: yerel zemine */
  if (name) invSign(mx + nx * 0.25, mz + nz * 0.25, 4.1, Math.atan2(nx, nz), name, 1.7, 0.85, '#37474f');
  const rd = best.rd, sx = mx + nx * 2.6, sz = mz + nz * 2.6; if (rd && pip(rd.px, rd.pz, INV.I2)) { const ex = rd.px, ez = rd.pz, L = Math.hypot(ex - sx, ez - sz); if (L > 1 && L < 45) { const ux = (ex - sx) / L, uz = (ez - sz) / L, px = -uz * 1.25, pz = ux * 1.25;
    invFlat([[sx + px, sz + pz], [ex + px, ez + pz], [ex - px, ez - pz], [sx - px, sz - pz]], 0.065, S_PLZ, DECK_C()); paths.push([sx, sz, ex, ez]); } } }
/* market/çarşı: alçak, cam vitrinli */
function invShop(R, h, sign) { if (sarea(R) > 0) R = R.slice().reverse(); const [cx, cz] = invC(R); building(R, h, col('#e8e2d6'), col('#8d8d8d'), 0, false, 2); const C = chunk(cx, cz), f0 = C.f.p.length;
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 6) continue; const nx = -dz / L, nz = dx / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    addGeo('box', mx + nx * 0.1, 1.7, mz + nz * 0.1, 0.12, 3.0, L - 1.2, Math.atan2(dx, dz), '#2a3a46', cx, cz); addGeo('box', mx + nx * 0.6, 3.5, mz + nz * 0.6, 1.2, 0.18, L - 0.6, Math.atan2(dx, dz), '#a9aeb3', cx, cz); }
  tbMark(C.f, f0, cx, cz); if (sign) { const e = longestEdge(R); invSign(e.mx + e.nx * 0.3, e.mz + e.nz * 0.3, h - 1.2, e.ry, sign, Math.min(e.L * 0.7, 14), 1.4, '#37474f'); } }
function innoviaBuild(p) { const T = p.towers;
  /* Innovia 2 kuleleri + blok kapıları (OSM adlarıyla tabela) */
  let top = 0; const paths = [];
  for (const b of T.t2) { const hh = hash(Math.round(b.cx), Math.round(b.cz)), h = b.h > 30 ? b.h : 3 * (23 + Math.floor(hh * 5)) + 4; const R = invTower(b.R, h, '#f0eadf', '#c7cbcf', '#d4d7da', '#ddd2bf'); b.hh = h; top = Math.max(top, h);
    if (b.h > 30) { const e = longestEdge(R); invSign(e.mx + e.nx * 0.3, e.mz + e.nz * 0.3, h - 2.6, e.ry, 'INNOVIA', Math.min(e.L * 0.6, 16), 2.6, '#37474f'); }
    const nm = INV.NAMES.find(n => pip(n[1], n[2], b.R) || Math.hypot(n[1] - b.cx, n[2] - b.cz) < 8); invDoor(R, nm ? nm[0] : null, paths); }
  /* alçak yapılar: market (Onur Hipermarket), çarşı; havuz yerine düşen ayak izi (uydu: orası havuz) atlanır */
  for (const b of T.low) { if (INV.POOLS.some(P => pip(b.cx, b.cz, P))) continue; const shop = MAP.p.find(e => /çarşı|hipermarket/i.test(e[0]) && Math.hypot(e[3] - b.cx, e[4] - b.cz) < 45);
    invShop(b.R, 7, shop && /çarşı/i.test(shop[0]) ? 'INNOVIA 2 ÇARŞI' : null); }
  /* Innovia 3: bitmiş kuleler (haritada olanlar + harita sınırının dışında kalanlar uzaktan görünsün) */
  for (const R of T.t3.map(b => b.R).concat(INV.T3)) { const [cx, cz] = invC(R), hh = hash(Math.round(cx), Math.round(cz)); invTower(R, 3 * (26 + Math.floor(hh * 3)) + 4, '#f3f0ea', '#c3cdd6', '#3f6f9e', '#dfe4e8'); }
  /* Innovia 4: 2018'de durmuş, yarım kuleler — kimi tepeye kadar beton iskelet, kiminin alt katları örülmüş */
  const sk = T.t4.map(b => b.R).concat(INV.T4).map(R => { const [cx, cz] = invC(R), hh = hash(Math.round(cx), Math.round(cz)); return [R, 16 + Math.floor(hh * 13), hh > 0.35 ? Math.floor(hash(Math.round(cz), Math.round(cx)) * 9) : 0]; });
  invSkeletons(sk);
  if (sk.length > 6) for (const j of [1, 6]) { const [cx, cz] = invC(sk[j][0]); invCrane(cx + 14, cz + 6, 0.6 + j, sk[j][1] * 3 + 12); }
  /* Innovia 2 çim + uydudan ölçülen havuzlar ve spor alanı + haritadaki (OSM) havuzun döşemesi */
  invFlat(INV.I2, 0.05, S_GRS, PBR ? new THREE.Color(1, 1.02, 0.95) : col('#6f9f4f'));
  const occ = INV.POOLS.map((P, i) => invPool(P, i < 2 ? 5 : 3)); invSport(INV.SPORT); occ.push(INV.SPORT);
  const pool = MAP.w.map(w => [w[0], dec(w[1])]).find(([t, R]) => t === 'swimming_pool' && pip(...invC(R), INV.I2));
  if (pool) { const q = invRect(pool[1].slice(0, 4)), m = new Model(q.cx, q.cz, q.ry), d = [m.w(-q.W - 6, -q.L - 5), m.w(q.W + 6, -q.L - 5), m.w(q.W + 6, q.L + 5), m.w(-q.W - 6, q.L + 5)]; scene.remove(m.g); invFlat(d, 0.08, S_PLZ, DECK_C()); occ.push(d); }
  /* ağaçlar: binaya, yola, havuza, sahaya ve yürüme yoluna değmeyecek */
  const twR = T.t2.concat(T.low); let nt = 0; const A = invArea(INV.I2); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of INV.I2) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); }
  const segD = (x, z, s) => { const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / L2)); return Math.hypot(x - s[0] - dx * t, z - s[1] - dz * t); };
  for (let t = 0; t < 2400 && nt < Math.min(220, A / 400); t++) { const x = x0 + hash(t, 11) * (x1 - x0), z = z0 + hash(t, 12) * (z1 - z0); if (!pip(x, z, INV.I2) || insideBuilding(x, z) || blocked(x, z)) continue;
    if (occ.some(P => pip(x, z, P)) || paths.some(s => segD(x, z, s) < 2.2)) continue; if (twR.some(b => Math.abs(b.cx - x) < 40 && Math.abs(b.cz - z) < 40 && (pip(x + 3, z, b.R) || pip(x - 3, z, b.R) || pip(x, z + 3, b.R) || pip(x, z - 3, b.R)))) continue;
    const rd = nearRoad(x, z, 20); if (rd && rd.d < 1.5) continue; trees.push([x, z, 0.75 + hash(t, 13) * 0.55]); nt++; }
  /* kapılar + çevre duvarı (Innovia 2), inşaat paneli (Innovia 4) */
  const G = INV.G2.map(([x, z]) => invGate(x, z)).filter(Boolean);
  p.nWall = invWall(INV.I2, G.map(g => [g.x, g.z, g.r]), 'wall');
  p.nHoard = invWall(INV.I4, [], 'hoard');
  invFlat(INV.I4, 0.05, S_GND, PBR ? new THREE.Color(1.05, 0.92, 0.78) : col('#9c8a6a')); /* inşaat alanı: toprak */
  if (G[0]) { const g = G[0]; p.view = [g.x, g.z, -Math.sin(g.ry) * g.inn, -Math.cos(g.ry) * g.inn, g.ry + (g.inn > 0 ? Math.PI : 0), 22]; }
  invSignsFlush(); p.hh = top || 30; p.gates = G;
}

/* ---------- Perlavista kavşağı: Opet + Gloria Jean's, McDonald's (Keleş Plaza), Perlavista köşe girişi ----------
   Yerleşim uydudan, cephe/renkler Google Sokak Görünümü'nden (2026-12; görüntü kopyalanmadı, yalnız referans). Ayak izleri haritanın kendisi. */
/* çokgen → uzun kenara hizalı kutu: merkez, açı (yerel +z uzun kenar), yarı boy L / yarı en W */
function obbR(R) { const e = longestEdge(R), ux = (e.b[0] - e.a[0]) / e.L, uz = (e.b[1] - e.a[1]) / e.L; let z0 = 1e9, z1 = -1e9, x0 = 1e9, x1 = -1e9;
  for (const [x, z] of R) { const lz = x * ux + z * uz, lx = x * uz - z * ux; z0 = Math.min(z0, lz); z1 = Math.max(z1, lz); x0 = Math.min(x0, lx); x1 = Math.max(x1, lx); }
  const lzc = (z0 + z1) / 2, lxc = (x0 + x1) / 2; return { cx: lxc * uz + lzc * ux, cz: -lxc * ux + lzc * uz, ry: Math.atan2(ux, uz), L: (z1 - z0) / 2, W: (x1 - x0) / 2 }; }
/* belli bir yöne en çok bakan kenar (dışa normal) */
function edgeToward(R, tx, tz) { if (sarea(R) > 0) R = R.slice().reverse(); let best = null;
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 4) continue; const nx = -dz / L, nz = dx / L, mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, d = Math.hypot(tx - mx, tz - mz), s = ((tx - mx) * nx + (tz - mz) * nz) / d * Math.min(1, L / 12) - d / 400;
    if (!best || s > best.s) best = { s, a, b, L, mx, mz, nx, nz, ry: Math.atan2(nx, nz) }; } return best; }
/* Opet istasyonu + Gloria Jean's: kanopi (mavi, sarı şerit, beyaz alt), pompa adaları, yol kenarında fiyat totemi, Opet sarı-mavi bordürleri; güneyde koyu antrasit tek katlı Gloria (cam cephe, yol tarafında korkuluklu teras); arada kapalı geçit */
function opetGloria(p) { const OB = '#1565c0', OY = '#ffb300';
  const c = obbR(p.can.R), m = new Model(c.cx, c.cz, c.ry), W = c.W, L = c.L;
  m.box(2 * W, 0.9, 2 * L, 0, 5.75, 0, OB, false); m.box(2 * W + 0.05, 0.2, 2 * L + 0.05, 0, 5.42, 0, OY, false); m.box(2 * W - 0.3, 0.08, 2 * L - 0.3, 0, 5.27, 0, '#f3f5f7', false);
  for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) m.box(0.55, 5.3, 0.55, sx * (W - 3), 2.65, sz * (L - 3), '#eceff1');
  for (const sz of [-1, 0, 1]) { const z = sz * (L - 3) * 0.66; m.box(6, 0.25, 1.4, 0, 0.13, z, '#bdbdbd'); for (const sx of [-1.6, 1.6]) { m.box(0.9, 1.6, 0.7, sx, 1.05, z, OB); m.box(0.95, 0.16, 0.75, sx, 1.93, z, OY, false); m.box(0.5, 0.35, 0.72, sx, 1.45, z, '#263238', false); } }
  { const [fx, fz] = m.w(0, 0), name = 'Opet'; PLACES.push({ x: fx, z: fz, r: Math.max(9, W), car: true, get t() { return me.car ? '⛽ ' + name + ' · yakıt al' : ECO.can ? '' : '⛽ Bidonla 10 L benzin al · ' + fmtTL(10 * FUEL_TL); }, use: () => { if (me.car) openFuel(name); else if (spend(10 * FUEL_TL)) { ECO.can = 1; toast('⛽ Bidon dolu · bir arabaya binince depoya boşaltılır', 2800); } } }); FUELS.push({ x: fx, z: fz, name }); }
  /* yola bakan kanopi kenarı: totem ve bordür oraya */
  /* istasyon doğuya, Yavuz Sultan Selim'e (Perlavista tarafına) bakar: totem, bordür ve Gloria cephesi o yönde (sokak görünümü) */
  const [tgx, tgz] = LM.perla || [c.cx + 60, c.cz], ddx = tgx - c.cx, ddz = tgz - c.cz, llx = ddx * Math.cos(c.ry) - ddz * Math.sin(c.ry), llz = ddx * Math.sin(c.ry) + ddz * Math.cos(c.ry), sideX = Math.abs(llx) > Math.abs(llz), sg = Math.sign(sideX ? llx : llz) || 1;
  const sidePt = (off, along) => sideX ? [sg * off, along] : [along, sg * off];
  for (const s of [-1, 1]) { const [x, z] = m.w(0, s * (L + 0.06)); invSign(x, z, 5.75, c.ry + (s > 0 ? 0 : Math.PI), 'opet', Math.min(2 * W * 0.4, 9), 0.75, OB, '#ff9800'); } /* kanopi yazısı: mavi üstüne turuncu */
  { const [tx, tz] = sidePt((sideX ? W : L) + 2.6, -(sideX ? L : W) * 0.35), try_ = c.ry + (sideX ? 0 : Math.PI / 2); /* totem yüzü yolun akışına dik: iki yönden okunur */
    const tm = new Model(...m.w(tx, tz), try_); tm.box(1.5, 9, 0.7, 0, 4.5, 0, OB); tm.box(1.55, 0.35, 0.75, 0, 0.18, 0, OY, false); for (let i = 0; i < 3; i++) tm.box(1.2, 0.75, 0.74, 0, 5.2 - i * 1.0, 0, '#1b2229', false); mergeModel(tm);
    const [x, z] = tm.w(0, 0.37); invSign(x, z, 7.9, try_, 'OPET', 1.3, 0.8, OY, OB); const [x2, z2] = tm.w(0, -0.37); invSign(x2, z2, 7.9, try_ + Math.PI, 'OPET', 1.3, 0.8, OY, OB); }
  /* sarı-mavi bordür + yeşil şerit (yol tarafı, giriş-çıkış ağızları açık) */
  { const along = sideX ? L : W; for (let q = -along * 0.55, k = 0; q < along * 0.55; q += 1.2, k++) { const [bx, bz] = sidePt((sideX ? W : L) + 4.2, q); m.box(sideX ? 0.3 : 1.18, 0.2, sideX ? 1.18 : 0.3, bx, 0.1, bz, k % 2 ? OB : OY, false); } }
  /* zemin: istasyon betonu (kanopi + Gloria + geçit) */
  const all = p.can.R.concat(p.gl.R, p.strip ? p.strip.R : []), A = obbR(all), mA = new Model(A.cx, A.cz, A.ry); scene.remove(mA.g);
  invFlat([mA.w(-A.W - 5, -A.L - 4), mA.w(A.W + 5, -A.L - 4), mA.w(A.W + 5, A.L + 4), mA.w(-A.W - 5, A.L + 4)], 0.065, S_CON, PBR ? new THREE.Color(1, 1, 1) : col('#9e9e9e'));
  mergeModel(m);
  /* kapalı geçit (kanopi ile Gloria arası) */
  if (p.strip) { const s = obbR(p.strip.R), ms = new Model(s.cx, s.cz, s.ry), r = Math.min(s.W, 4.5); /* kemerli beyaz saçak (sokak görünümü) */
    const ar = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 2 * s.L, 18, 1, true, -Math.PI / 2, Math.PI), new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.4, transparent: true, opacity: 0.85, side: THREE.DoubleSide })); ar.rotation.x = -Math.PI / 2; ar.position.set(0, 3.3, 0); ms.g.add(ar);
    for (const z of [-s.L + 0.3, 0, s.L - 0.3]) { for (const x of [-r, r]) ms.box(0.2, 3.3, 0.2, x, 1.65, z, '#dfe3e6'); const rib = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 6, 18, Math.PI), lam('#dfe3e6')); rib.position.set(0, 3.3, z); ms.g.add(rib); } mergeModel(ms); }
  if (p.arl) invSkeletons([[p.arl.R, 7, 0]]); /* arkadaki yarım beton bina */
  /* Gloria Jean's: koyu antrasit kutu, yola bakan cam cephe + turuncu yazılı koyu bant, yan cephede ikinci cam, teras */
  const R = p.gl.R, H = 8.6; building(R, H, col('#3b3e43'), col('#2a2c2f'), 0, true); /* iki katlı koyu antrasit (sokak görünümü) */
  /* yola bakan cephe tamamen Gloria; Opet market köşeden dönen, kanopiye bakan cephede (sokak görünümü) */
  const e = edgeToward(R, tgx, tgz) || longestEdge(R), g = new Model(e.mx, e.mz, e.ry), EL = e.L, gw = EL - 0.4, gc = 0;
  g.box(EL - 0.6, 2.4, 0.14, 0, 6.3, 0.08, glassDark, false); g.box(EL, 0.18, 0.24, 0, 5.0, 0.12, '#1e2023', false); /* üst kat cam bandı */
  g.box(gw - 0.6, 3.0, 0.14, gc, 1.6, 0.08, glassDark, false); for (let i = 0; i <= 5; i++) g.box(0.12, 3.1, 0.2, gc - gw / 2 + 0.3 + i * (gw - 0.6) / 5, 1.6, 0.12, '#1e2023', false);
  invSign(...g.w(gc, 0.34), 4.7, e.ry, "Gloria Jean's Coffees", Math.min(gw * 0.8, 11), 0.75, '#2a2c30', '#ff8f1f'); /* pergola çatısının üstünden yoldan görünür yükseklikte */
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(gw - 1, 2.8), new THREE.MeshBasicMaterial({ color: 0xffc98a, transparent: true, opacity: 0.3, depthWrite: false })); const [a2, b2] = g.w(gc, -0.3); w.position.set(a2, 1.7, b2); w.rotation.y = e.ry; scene.add(w); lmGroups.push(w); } /* içeride sıcak ışık */
  /* pergolalı teras: siyah çelik dikmeler + çatı, kenarda ahşap saksılarda bitkiler */
  for (let i = 0; i <= 4; i++) g.box(0.16, 3.05, 0.16, gc - gw / 2 + 0.2 + i * (gw - 0.4) / 4, 1.52, 5.2, '#1c1d1f'); g.box(gw, 0.16, 5.4, gc, 3.1, 2.7, '#2a2b2d', false); g.box(gw, 0.28, 0.2, gc, 3.0, 5.3, '#1c1d1f', false);
  for (let x = gc - gw / 2 + 0.9; x < gc + gw / 2 - 0.5; x += 1.9) { g.box(1.7, 0.7, 0.6, x, 0.35, 5.75, '#7a5232', false); g.box(1.5, 0.35, 0.45, x, 0.88, 5.75, '#4f7d3a', false); }
  for (let i = 0; i < 4; i++) { const x = gc - gw / 2 + 1.8 + i * (gw - 3.6) / 3; g.cyl(0.42, 0.05, x, 0.78, 2.6, '#f2f2f2', 12, false); g.cyl(0.05, 0.75, x, 0.4, 2.6, '#333', 6, false); for (const d of [-0.7, 0.7]) g.box(0.42, 0.45, 0.42, x + d, 0.23, 2.6, '#2b2b2b', false); }
  mergeModel(g);
  const sh = edgeToward(R, c.cx, c.cz); if (sh) { const mk = new Model(sh.mx, sh.mz, sh.ry), mw = Math.min(sh.L - 1.5, 9); /* Opet market: benzinliğe bakan cephe */
    mk.box(sh.L - 0.6, 2.4, 0.14, 0, 6.3, 0.08, glassDark, false); mk.box(mw, 3.0, 0.14, 0, 1.6, 0.08, glassM, false); for (let i = 0; i <= 4; i++) mk.box(0.12, 3.1, 0.2, -mw / 2 + i * mw / 4, 1.6, 0.12, '#1e2023', false);
    mk.box(mw + 0.6, 0.25, 1.8, 0, 3.25, 0.9, '#c47a2c', false); invSign(...mk.w(0, 0.34), 3.95, sh.ry, 'OPET MARKET', Math.min(mw * 0.6, 5.5), 0.55, OB, '#ffffff'); mergeModel(mk); }
  invSignsFlush(); LM.gloria = [e.mx + e.nx * 6, e.mz + e.nz * 6]; p.hh = 6; p.view = [e.mx, e.mz, e.nx, e.nz, e.ry, 18]; }
/* McDonald's: Keleş Plaza'nın (kırmızı-kahve çerçeve, mavi cam cephe) batı ucundaki zemin kat dükkânı; koyu saçak, üstünde sarı M, cam vitrin, önünde kurye motorları */
function mcdPlaza(p) { const R = p.b.R, H = 22, e = edgeToward(R, p.tx, p.tz);
  styled(R, [[0, 4.6, glassDark, 4, 4.6], [4.6, 5.4, lam('#8a4636')], [5.4, H, CURTAIN_BLUE, 2.2, 3.4]], '#7d7f82');
  const C = obbR(R), mb = new Model(C.cx, C.cz, C.ry), cr = Math.cos(C.ry), sr = Math.sin(C.ry); /* köşe pilastrları: kahve çerçeve (dünya → yerel) */
  for (const [x, z] of R) { const dx = x - C.cx, dz = z - C.cz; mb.box(1.4, H + 0.6, 1.4, dx * cr - dz * sr, H / 2 + 0.3, dx * sr + dz * cr, '#8a4636', false); }
  mb.box(2 * C.W + 0.6, 1.2, 2 * C.L + 0.6, 0, H + 0.4, 0, '#8a4636', false); mergeModel(mb);
  const m = new Model(e.mx, e.mz, e.ry), w = Math.min(e.L - 2, 14);
  m.box(w, 0.9, 1.8, 0, 4.0, 0.9, '#2e2f31', false); m.box(w + 0.05, 0.12, 1.85, 0, 3.5, 0.93, '#ffbc0d', false); m.box(w, 3.2, 0.14, 0, 1.75, 0.08, glassM, false);
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 5) m.box(0.12, 3.3, 0.2, x, 1.75, 0.12, '#222', false);
  m.box(0.5, 4.5, 1.6, -w / 2 - 0.6, 2.6, 0.8, '#d6261c', false); /* dikey tabela gövdesi */
  invSign(...m.w(0, 1.83), 4.05, e.ry, 'M', 1.6, 0.85, '#2e2f31', '#ffc72c'); invSign(...m.w(w * 0.28, 1.83), 4.05, e.ry, "McDonald's", 4.6, 0.6, '#2e2f31', '#ffffff');
  for (const s of [-1, 1]) { const [x, z] = m.w(-w / 2 - 0.6 + s * 0.12, 0.8); invSign(x, z, 3.0, e.ry + s * Math.PI / 2, 'M', 1.0, 0.9, '#d6261c', '#ffc72c'); } /* dikey tabelanın iki yüzü */
  for (let i = 0; i < 6; i++) { const x = -w / 2 + 1 + i * 1.3, z = 3.6; m.box(0.35, 0.5, 1.4, x, 0.45, z, '#2b2b2b', false); m.box(0.55, 0.45, 0.55, x, 0.95, z - 0.45, '#ffc107', false); } /* kurye motorları */
  invFlat([m.w(-e.L / 2 - 1, 0.3), m.w(e.L / 2 + 1, 0.3), m.w(e.L / 2 + 1, 7.5), m.w(-e.L / 2 - 1, 7.5)], 0.08, S_PLZ, PBR ? new THREE.Color(1.1, 1.06, 1) : col('#cfc8bb')); /* önü döşeme kaldırım/meydan */
  mergeModel(m); invSignsFlush(); LM.mcd = [e.mx + e.nx * 8, e.mz + e.nz * 8]; p.hh = H; p.view = [e.mx, e.mz, e.nx, e.nz, e.ry, 22]; }
/* Perlavista köşe girişi (kavşağa bakan cephe): kiremit-kırmızısı yüksek giriş bloğu, tepede PERLAVISTA, LED ekran, cam hol, iki yanda cam silindir, önde meydan ve budanmış ağaçlar */
function perlaEntrance(R, jx, jz) { const e = edgeToward(R, jx, jz); if (!e) return null; const m = new Model(e.mx, e.mz, e.ry), BR = '#8b4a3c', HB = 19;
  m.box(14, HB, 2.4, 0, HB / 2, 1.2, BR); m.box(10, 9.5, 0.3, 0, 4.9, 2.3, glassM, false); m.box(10.6, 0.5, 3.6, 0, 9.9, 2.6, BR, false); m.box(9.2, 0.25, 2.6, 0, 4.3, 3.6, '#3b3e42', false); m.box(5, 3.2, 0.2, 0, 1.6, 2.5, glassDark, false);
  { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const k = c.getContext('2d'), gr = k.createLinearGradient(0, 0, 256, 128); gr.addColorStop(0, '#d81b60'); gr.addColorStop(0.5, '#6a1b9a'); gr.addColorStop(1, '#1e88e5'); k.fillStyle = gr; k.fillRect(0, 0, 256, 128); k.fillStyle = '#fff'; k.font = 'bold 30px sans-serif'; k.textAlign = 'center'; k.fillText('YENİ SEZON', 128, 58); k.font = '20px sans-serif'; k.fillText('PERLAVISTA AVM', 128, 92);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.6), new THREE.MeshBasicMaterial({ map: t })); const [x, z] = m.w(0, 2.45); s.position.set(x, 13.2, z); s.rotation.y = e.ry; scene.add(s); lmGroups.push(s); } /* LED ekran */
  invSign(...m.w(0, 2.45), 17.6, e.ry, 'PERLAVISTA', 12, 1.8, '#f1efec', '#c62828'); invSign(...m.w(0, 3.75), 4.75, e.ry, 'PERLAVISTA', 4.6, 0.55, '#2a2b2e', '#ffffff');
  for (const s of [-1, 1]) { const dr = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 11, 18, 1, true, s > 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI), glassM); dr.position.set(s * 9.6, 5.5, 0.2); m.g.add(dr); m.box(9.4, 0.5, 9.4, s * 9.6, 11.2, 0.2, BR, false); }
  const plz = [m.w(-14, 2.4), m.w(14, 2.4), m.w(14, 14), m.w(-14, 14)]; invFlat(plz, 0.08, S_PLZ, PBR ? new THREE.Color(1.15, 1.1, 1.02) : col('#d8cfc2')); /* giriş meydanı */
  for (const x of [-11, -5.5, 5.5, 11]) { m.box(1.4, 0.5, 1.4, x, 0.25, 9, '#cfc6b8', false); const cn = new THREE.Mesh(new THREE.ConeGeometry(0.9, 3.4, 10), lam('#2e6b2e')); cn.position.set(x, 2.2, 9); m.g.add(cn); } /* külah ağaçlar */
  for (let i = -2; i <= 2; i++) m.person(i * 3 + hash(i, 3) * 2, 7 + hash(i, 9) * 4, hash(i, 1) * 6);
  mergeModel(m); invSignsFlush(); return e; }
function planLandmarks(real) {
  for (const l of LANDMARKS) LM[l.id] = ll2xz(l.lon, l.lat);
  const P = (l, extra) => PLANS.push(Object.assign({ l, x: LM[l.id][0], z: LM[l.id][1] }, extra));
  const genAround = b => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of b.R) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); } GEN_CLEARS.push([b.cx, b.cz, Math.hypot(x1 - x0, z1 - z0) / 2 + 30]); };
  for (const l of LANDMARKS) {
    const [x, z] = LM[l.id];
    switch (l.m) {
      case 'perla': case 'marmara': case 'bauhaus': case 'migros': case 'akm': case 'media': case 'hastane': {
        const minA = l.m === 'marmara' ? 20000 : l.m === 'media' || l.m === 'hastane' ? 1500 : 2000; const b = footprintAt(real, x, z, minA, l.m === 'marmara' ? 200 : 130);
        if (b) { b.styled = true; genAround(b); P(l, { b }); } else P(l, { totem: 1 }); break; }
      case 'campus': { const bs = real.filter(b => !b.styled && b.a > 600 && Math.hypot(b.cx - x, b.cz - z) < 120); bs.forEach(b => b.styled = true); P(l, { bs }); break; }
      case 'innovia': { const T = { t2: [], t3: [], t4: [], low: [] }; /* Innovia 2/3/4 site poligonlarına göre: büyük ayak izi = kule, Innovia 2'de orta boy = sosyal tesis/çarşı (alçak), küçükler kulübe (rastgele 30 m kutu olmasın) */
        for (const b of real) { if (b.styled) continue; const k = pip(b.cx, b.cz, INV.I2) ? 2 : pip(b.cx, b.cz, INV.I3) ? 3 : pip(b.cx, b.cz, INV.I4) ? 4 : 0; if (!k) continue;
          if (b.a >= 500 && b.R.length <= 8) { b.styled = true; T['t' + k].push(b); } else if (k === 2 && b.a >= 400) { b.styled = true; T.low.push(b); } else if (b.h <= 6) b.h = 6.1; }
        NOGEN.push(INV.I2, INV.I3, INV.I4); P(l, { towers: T, bs: T.t2 }); break; }
      case 'bizimkent': { const bs = real.filter(b => !b.styled && b.a > 300 && Math.hypot(b.cx - x, b.cz - z) < 140); bs.forEach(b => b.styled = true); P(l, { bs }); break; }
      case 'gloria': { /* Opet + Gloria Jean's (uydu + sokak görünümü): kanopi ve Gloria binası haritadaki gerçek ayak izleri; Opet noktasından bulunur */
        const op = MAP.p.find(e => /^opet/i.test(e[0]) && Math.hypot(e[3] - x, e[4] - z) < 60), ox = op ? op[3] : x, oz = op ? op[4] : z;
        const at = (px, pz, a0, a1) => real.find(b => !b.styled && b.a >= a0 && b.a <= a1 && pip(px, pz, b.R));
        const can = at(ox + 2, oz - 1, 250, 900), gl = at(ox + 2, oz + 22, 200, 700), strip = at(ox + 3, oz + 10.5, 40, 250), arl = at(ox - 55, oz, 2500, 8000); /* arl: arkadaki yarım kalmış beton bina (Arluxia) */
        for (const b of [can, gl, strip, arl]) if (b) b.styled = true;
        if (!can || !gl) { P(l, { totem: 1 }); break; } CLEARS.push([ox, oz, 6], [gl.cx, gl.cz, 4]); /* Opet ve market noktaları genel istasyon/dükkân koduna ikinci kez düşmesin */ GEN_CLEARS.push([ox, oz, 45]); P(l, { can, gl, strip, arl, b: gl }); break; }
      case 'kofteci': { /* gerçekte MediaMarkt'la aynı bina: girişi otoparka (kuzey/+z) bakan cephenin doğu ucunda dükkân */
        const b = real.find(b => b.a > 1500 && pip(x, z, b.R)); if (!b) { P(l, { totem: 1 }); break; } const e = longestEdge(b.R, b.cx, b.cz + 300), [A, Bv] = e.a[0] > e.b[0] ? [e.a, e.b] : [e.b, e.a];
        const cx = A[0] + (Bv[0] - A[0]) / e.L * 10.5 + e.nx * 0.05, cz = A[1] + (Bv[1] - A[1]) / e.L * 10.5 + e.nz * 0.05; LM.kofteci = [cx, cz]; P(l, { kb: { e, cx, cz } }); break; }
      case 'mcd': { /* McDonald's: Keleş Plaza'nın batı ucunda zemin kat (sokak görünümü); ayrı bina değil */
        const b = real.find(b => !b.styled && b.a > 600 && pip(x, z, b.R)); if (!b) { P(l, { totem: 1 }); break; } b.styled = true; P(l, { b, tx: x - 30, tz: z }); break; }
      case 'tuyap': case 'balik': case 'yasam': case 'sahil': case 'sahil2': case 'galeri': case 'sanayi': case 'silah': case 'kargo': case 'getir': {
        const size = { silah: [20, 16], kargo: [50, 40], getir: [26, 20], galeri: [46, 36], sanayi: [44, 34], mcd: [38, 34], gloria: [17, 15], kofteci: [40, 36], tuyap: [150, 90], balik: [60, 44], yasam: [24, 12], sahil: [60, 10], sahil2: [40, 10] }[l.m];
        let sx = x, sz = z, sr = l.m === 'tuyap' ? 260 : 220;
        let sp = findSpot(sx, sz, size[0], size[1], real, sr, l.m === 'tuyap' ? 6 : 2.5, ['galeri', 'sanayi', 'silah', 'kargo', 'getir'].includes(l.m));
        if (sp) { CLEARS.push([sp.x, sp.z, Math.hypot(size[0], size[1]) / 2 + 2]); GEN_CLEARS.push([sp.x, sp.z, Math.hypot(size[0], size[1]) / 2 + 22]); LM[l.id] = [sp.x, sp.z]; P(l, { sp, size }); } else P(l, { totem: 1 }); break; }
      case 'sezen': { CLEARS.push([x, z, 27]); GEN_CLEARS.push([x, z, 70]); P(l, {}); break; }
      default: P(l, { totem: 1 });
    }
  }
}

// --- tek tek mekanlar ---
const B = {
  perla(p) { const R = p.b.R; const lim = panelMat('#ece7df'); const e = longestEdge(R);
    const top = styled(R, [[0, 5.5, CURTAIN, 4, 5.5], [5.5, 6.5, lam('#6a2c91')], [6.5, 17, lim, 3, 3]], '#9e9e9e');
    signOn(e, 'PERLAVISTA', '#6a2c91', '#fff', 11.5, Math.min(e.L * 0.6, 34), 5); viewFrom(p, e, 34); try { perlaTenants(R); } catch (er) { console.warn('perla', er); } perlaFins(R, top);
    // podyum üstünde iki konut kulesi
    let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length; const ux = (e.b[0] - e.a[0]) / e.L, uz = (e.b[1] - e.a[1]) / e.L;
    const m = new Model(cx, cz, Math.atan2(e.nx, e.nz));
    for (const o of [-1, 1]) { const off = Math.min(e.L * 0.22, 22) * o; const tx = off; m.box(17, 52, 17, tx, top + 26, -4, CURTAIN_BLUE, false); m.box(17.4, 3, 17.4, tx, top + 53.5, -4, '#2f3a46', false); m.box(1.2, 52.2, 17.4, tx, top + 26, -4, '#2f3a46', false); /* kuleler: mavi cam cephe (sokak görünümü) */ }
    m.box(26, 0.6, 7, 0, 6.2, e.L ? 0 : 0, '#5a2380', false);
    /* kavşağa bakan köşe yaya girişi (sokak görünümü): Turgut Özal / Yavuz Sultan Selim dörtyolu */
    perlaEntrance(R, -700, -2387);
    p.hh = top;
  },
  mcd(p) { mcdPlaza(p); },
  gloria(p) { opetGloria(p); },

  campus(p) { if (!p.bs.length) return;
    let big = p.bs[0]; for (const b of p.bs) { if (b.a > big.a) big = b; let h = b.h > 6 ? b.h : 18 + hash(b.cx | 0, b.cz | 0) * 10;
      styled(b.R, [[0, 4.5, CURTAIN_BLUE, 3.5, 4.5], [4.5, h, b.a > 2500 ? CURTAIN : winMat('#f1f3f5'), 3, 3.4]], '#a0a4a8'); b.hh = h; }
    const e = longestEdge(big.R); viewFrom(p, e, 40); signOn(e, 'BEYKENT ÜNİVERSİTESİ', '#0d3c84', '#fff', Math.min(big.hh - 2, 16), Math.min(e.L * 0.7, 36), 3.4);
    const m = new Model(e.mx + e.nx * 14, e.mz + e.nz * 14, e.ry); m.plane(30, 14, 0, -2, 0.16, panelMat('#cfc6b6', '#a99f8e'));
    m.flag(-6, 2, 11); m.flag(0, 2, 12); m.flag(6, 2, 11); for (let i = -3; i <= 3; i++) m.person(i * 3.2 + hash(i, 4) * 2, -3 + hash(i, 5) * 5, hash(i, 6) * 6);
    for (const o of [-12, 12]) m.bench(o, -5, 0);
    p.hh = big.hh;
  },
  akm(p) { const R = p.b.R; const e = longestEdge(R, LM.sezen[0], LM.sezen[1]);
    const top = styled(R, [[0, 6, CURTAIN, 4, 6], [6, 16, panelMat('#efe9de', '#d8cfbf'), 4, 3.3]], '#b0aba3');
    signOn(e, 'ATATÜRK KÜLTÜR VE SANAT MERKEZİ', '#b3261e', '#fff', 12.5, Math.min(e.L * 0.75, 40), 3); viewFrom(p, e, 34);
    const m = new Model(e.mx + e.nx * 5.2, e.mz + e.nz * 5.2, e.ry); // giriş binaya yaslı, yola taşmaz
    for (let i = 0; i < 4; i++) m.box(24 - i * 1.5, 0.3, 1.0, 0, 0.15 + i * 0.3, 2.6 - i * 1.0, '#d9d4cb', false); // basamaklar
    for (let i = -10; i <= 10; i += 4) m.cyl(0.4, 9, i, 4.5, -4.5, '#f5f2ec', 10, true);
    m.box(24, 0.8, 4, 0, 9.3, -4.5, '#f5f2ec', false);
    m.flag(-19, -1, 11); m.flag(19, -1, 11);
    // Atatürk büstü: girişin yanında, kaldırımın içinde
    m.box(1.6, 2.2, 1.6, -15.5, 1.1, 1.2, '#9e9e9e'); m.box(0.9, 1.1, 0.7, -15.5, 2.75, 1.2, '#7b6a4f', false); m.box(0.55, 0.6, 0.55, -15.5, 3.6, 1.2, '#7b6a4f', false);
    p.hh = top;
  },
  sezen(p) { basketCourt(p.x, p.z); const m = new Model(p.x, p.z, 0);
    m.sign('SEZEN AKSU PARKI', '#2e8b3a', '#fff', 10, 1.6, 0, 1.6, 20.5, 0, 0, 0.4); m.box(0.3, 1.2, 0.3, -4.5, 0.6, 20.5, '#555'); m.box(0.3, 1.2, 0.3, 4.5, 0.6, 20.5, '#555');
    for (let i = -15; i <= 15; i += 5) if (Math.abs(i) > 3) { m.bench(i, 17.5, Math.PI); } for (const s of [-1, 1]) m.lamp(s * 6, 17);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.tree(s * (24 + hash(i, s) * 3), -12 + i * 8, 1 + hash(i, 3) * 0.4);
    m.plane(4, 16, 0, 26, 0.19, '#cfc3a8');
    for (let i = 0; i < 4; i++) m.person(-13 + i * 2.2 + (i > 1 ? 18 : 0), 18.3, Math.PI, CAR_COLS[i]);   // seyirciler
    p.hh = 4;
  },
  marmara(p) { const R = p.b.R; const e = edgeToward(R, 2100, -1480); /* E-5 cephesi (sokak görünümü: gümüş metal panel, mor LED ekran, cam giriş) */ marmaraPromenade(R); marmaraPlaza();
    const top = styled(R, [[0, 7, CURTAIN, 4, 7], [7, 8.2, lam('#6b2b86')], [8.2, 24, panelMat('#cfd3d7', '#a7acb1'), 5, 4]], '#b8bcc0');
    signOn(e, 'MARMARA PARK', '#6b2b86', '#fff', 17.5, Math.min(e.L * 0.35, 44), 6); viewFrom(p, e, 34);
    { const tx = -e.nz, tz = e.nx, k = e.L * 0.32; addGeo('box', e.mx + tx * k + e.nx * 0.5, 15, e.mz + tz * k + e.nz * 0.5, 16, 10, 0.6, e.ry, '#3b1f52'); addGeo('box', e.mx + tx * k + e.nx * 0.85, 15, e.mz + tz * k + e.nz * 0.85, 15, 9, 0.1, e.ry, '#b03a8f'); }
    // cam kubbe / çatı ışıklıkları
    let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(16, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), glassM); dome.scale.y = 0.5; dome.position.set(cx, top, cz); scene.add(dome); lmGroups.push(dome);
    const m = new Model(cx, cz, e.ry); for (const o of [-45, 45]) m.box(10, 2, 60, o, top + 1, 0, glassM, false);
    const ent = new Model(e.mx + e.nx * 6, e.mz + e.nz * 6, e.ry); ent.box(20, 1, 9, 0, 8, -1.5, '#4a5560', false); for (const o of [-9, 9]) ent.cyl(0.3, 8, o, 4, 2.5, '#ddd', 8, true);
    for (let i = -3; i <= 3; i++) ent.person(i * 2.6, 5 + hash(i, 2) * 6, hash(i, 7) * 6);
    p.hh = top;
  },
  bauhaus(p) { const R = p.b.R; const e = longestEdge(R);
    const top = styled(R, [[0, 4, panelMat('#9aa0a6', '#7d8389'), 6, 4], [4, 13, panelMat('#d4171e', '#b01016'), 6, 4.5]], '#9e9e9e');
    signOn(e, 'BAUHAUS', '#d4171e', '#fff', 9, Math.min(e.L * 0.45, 40), 5.5); viewFrom(p, e, 34);
    const m = new Model(e.mx + e.nx * 4, e.mz + e.nz * 4, e.ry); m.box(14, 0.5, 6, -e.L * 0.25, 4.5, -1, '#d4171e', false); m.box(8, 3.5, 0.2, -e.L * 0.25, 1.75, -2.9, glassDark, false);
    // bahçe merkezi çiti
    m.box(30, 2.5, 0.2, e.L * 0.25, 1.25, 4, '#2e7d32', false); m.sign('BAHÇE DÜNYASI', '#2e7d32', '#fff', 10, 1.5, e.L * 0.25, 3.6, 4.1);
    p.hh = top;
  },
  migros(p) { const R = p.b.R; const e = edgeToward(R, 1890, -1560); /* sokak görünümü: beton kaide (altı otopark), krem duvar, somon-pembe yatay bantlar */ migrosParking(R);
    const top = styled(R, [[0, 5, lam('#bfae9c')], [5, 5.9, lam('#d98b7a')], [5.9, 10.2, lam('#efe6d6')], [10.2, 11.1, lam('#d98b7a')], [11.1, 15.4, lam('#efe6d6')], [15.4, 16.3, lam('#d98b7a')], [16.3, 17, lam('#efe6d6')]], '#a9a9a9');
    signOn(e, 'MİGROS', '#ef7d00', '#fff', 14, Math.min(e.L * 0.35, 30), 6); viewFrom(p, e, 34);
    const ent = new Model(e.mx + e.nx * 5, e.mz + e.nz * 5, e.ry); ent.box(16, 0.8, 7, 0, 6, -1, '#ef7d00', false); for (const o of [-7, 7]) ent.cyl(0.25, 6, o, 3, 2, '#ddd', 8, true);
    p.hh = top;
  },
  hastane(p) { const R = p.b.R; const e = longestEdge(R); const H = Math.max(18, Math.min(30, p.b.h || 22));
    const top = styled(R, [[0, 4.5, CURTAIN, 4, 4.5], [4.5, H, panelMat('#f4f6f8', '#1e5aa8'), 4, 3.3]], '#b0bec5');
    signOn(e, 'T.C. SAĞLIK BAKANLIĞI · BEYLİKDÜZÜ DEVLET HASTANESİ', '#ffffff', '#c62828', top - 2.2, Math.min(e.L * 0.85, 46), 2.2, 0);
    const ent = new Model(e.mx + e.nx * 4.5, e.mz + e.nz * 4.5, e.ry); ent.box(14, 0.5, 6, 0, 4.2, -0.5, '#eceff1', false); for (const x of [-6.5, 6.5]) ent.box(0.4, 4.2, 0.4, x, 2.1, 2.2, '#cfd8dc');
    ent.sign('ACİL', '#c62828', '#ffffff', 5, 1.2, 0, 5.2, 2.55); ent.sign('🚑 ACİL SERVİS', '#ffffff', '#c62828', 4.5, 0.8, 0, 3.5, 2.6);
    viewFrom(p, e, 40); p.hh = top; },
  media(p) { const R = p.b.R; const e = longestEdge(R);
    const top = styled(R, [[0, 4.5, CURTAIN, 4, 4.5], [4.5, 12, panelMat('#df0000', '#b80000'), 5, 4]], '#9e9e9e');
    signOn(e, 'MediaMarkt', '#df0000', '#fff', 8.5, Math.min(e.L * 0.6, 32), 4.5, 0);
    let f = e; const bey = Math.hypot(p.b.cx - 2985, p.b.cz + 1380) < 60;
    if (bey) { /* Beylikdüzü şubesi: giriş otoparka (+z) bakan cephede, doğu ucundaki Köfteci Yusuf'tan batıya */
      const n = longestEdge(R, p.b.cx, p.b.cz + 300), [A, Bv] = n.a[0] > n.b[0] ? [n.a, n.b] : [n.b, n.a], k = Math.min(42, n.L * 0.7) / n.L; // Köfteci'den (doğu ucu, 0-20 m) uzak dursun
      f = Object.assign({}, n, { mx: A[0] + (Bv[0] - A[0]) * k, mz: A[1] + (Bv[1] - A[1]) * k }); signOn(f, 'MediaMarkt', '#df0000', '#fff', 8.5, Math.min(n.L * 0.35, 20), 3.6, 0); }
    viewFrom(p, f, 34);
    const ent = new Model(f.mx + f.nx * 4, f.mz + f.nz * 4, f.ry); ent.box(10, 0.6, 5, 0, 4.4, -0.5, '#222', false); ent.sign('Hadi bakalım!', '#222', '#fff', 6, 0.9, 0, 3.6, 2.05);
    ent.box(9, 3.6, 0.15, 0, 1.8, -3.85, glassM, false); for (const x of [-4.6, 4.6]) ent.box(0.35, 4.1, 0.35, x, 2.05, 1.8, '#333', false); // cam giriş + direkler
    /* gerçek otopark: binanın E-5 tarafında, haritadaki paralel servis yolları (otopark koridorları) arasındaki iki park sırası */
    if (bey) { const pk = new Model(2990.5, -1328.3, 0.1); /* sıralar servis yollarının (koridor) arasındaki boşluğa sığdırıldı: yolla üst üste binen otopark zemini titreşip yamalı görünüyordu */ pk.parking(48, 4.25, 0, 0.625, 1); pk.parking(42, 5.25, 1, 15.125, 1); CLEARS.push([2991, -1321, 30]);
      for (const [x, z] of [[-23.7, 0.6], [23.7, 0.6], [-19.7, 15.1], [21.7, 15.1]]) pk.lamp(x, z); } // park sıralarının uçlarında aydınlatma direkleri
    p.hh = top;
  },
  kofteci(p) { const { e, cx, cz } = p.kb, m = new Model(cx, cz, e.ry); // MediaMarkt binasının cephesine yapışık dükkân
    m.box(18, 8, 0.5, 0, 4, 0.25, panelMat('#f4efe6', '#ddd3c2'));      // krem cephe
    m.box(18.2, 1.4, 0.8, 0, 8.6, 0.4, '#c8102e', false);              // kırmızı bant
    m.box(13, 3.2, 0.2, -1.5, 1.8, 0.6, glassM, false); m.box(3, 2.8, 0.3, 6.5, 1.4, 0.6, glassDark, false);
    for (let i = -8; i <= 8; i += 2) m.box(1, 0.5, 2.6, i, 3.9, 1.8, i % 4 ? '#ffffff' : '#c8102e', false, 0); // tente
    m.sign('KÖFTECİ YUSUF', '#c8102e', '#fff', 14, 2.2, 0, 6, 0.75, 0, 190);
    m.person(-4, 3, 0.2); m.person(3, 4.5, -2.5); m.person(7, 3.2, 3.1, '#c8102e');
    p.view = [cx, cz, e.nx, e.nz, e.ry, 26]; p.hh = 12;
  },
  galeri(p) { const m = new Model(p.sp.x, p.sp.z, p.sp.ry);
    m.plane(46, 36, 0, 0, 0.16, '#3d4046');
    m.box(32, 0.3, 15, 0, 7.2, -9, '#263238', false); m.box(32, 7, 0.4, 0, 3.5, -16.3, panelMat('#eceff1', '#cfd8dc'));
    m.box(0.4, 7, 15, -15.8, 3.5, -9, panelMat('#eceff1', '#cfd8dc')); m.box(0.4, 7, 15, 15.8, 3.5, -9, panelMat('#eceff1', '#cfd8dc'));
    m.box(31, 6.6, 0.2, 0, 3.4, -1.7, glassM, false); for (let x = -15; x <= 15; x += 5) m.box(0.25, 7, 0.3, x, 3.5, -1.6, '#263238', false);
    m.box(32, 0.15, 15, 0, 0.08, -9, '#e0e0e0', false); m.sign('BEYLİKDÜZÜ OTO GALERİ', '#e65100', '#fff', 22, 2.2, 0, 8.6, -1.4, 0, 160);
    const sc = (ty, x, z, ry) => { const c = staticCar(ty, CAR_SPECS[ty].cols?.[0] || '#888'); const [wx, wz] = m.w(x, z); c.position.set(wx, 0.16, wz); c.rotation.y = p.sp.ry + ry; scene.add(c); lmGroups.push(c); const [a, b] = m.w(x - 1, z - 2.4), [c2, d] = m.w(x + 1, z + 2.4); addSeg(a, b, c2, d); };
    sc('cla', -8, -9, 0.6); sc('xc90', 8, -9, -0.6); sc('punto', -12, 8, 0); sc('proace', -4, 8, 0); sc('sedan', 4, 8, 0); sc('suv', 12, 8, 0);
    for (let x = -20; x <= 20; x += 5) { m.cyl(0.06, 5, x, 2.5, 16.5, '#bdbdbd'); m.box(0.9, 0.6, 0.02, x + 0.45, 4.6, 16.5, ['#e65100', '#fff', '#1565c0'][Math.abs(x / 5) % 3], false); }
    m.cyl(0.3, 10, 19, 5, 15, '#9e9e9e', 8, true); m.sign('GALERİ', '#e65100', '#fff', 6, 1.6, 19, 10.5, 15, 0, 0, 0.5);
    const [dx, dz] = m.w(0, 0.6); PLACES.push({ x: dx, z: dz, r: 4.5, t: 'Oto Galeri · araba al / sat / ikinci el', use: () => openShow('galeri') }); GALERI_SPOT = { x: m.w(0, 13)[0], z: m.w(0, 13)[1], yaw: p.sp.ry + Math.PI / 2 };
  },
  sanayi(p) { const m = new Model(p.sp.x, p.sp.z, p.sp.ry);
    m.plane(44, 34, 0, 0, 0.16, '#4a4c50');
    const wall = panelMat('#b0bec5', '#90a4ae'); m.box(42, 0.4, 16, 0, 8, -9, '#37474f', false); m.box(42, 8, 0.4, 0, 4, -17, wall); m.box(0.4, 8, 16, -20.8, 4, -9, wall); m.box(0.4, 8, 16, 20.8, 4, -9, wall);
    for (const x of [-20, -7, 6, 19]) m.box(2.6, 8, 0.5, x + (x < 0 ? 0 : 0), 4, -1.2, wall); m.box(42, 2, 0.5, 0, 7, -1.2, wall, false);
    for (const x of [-13.5, -0.5, 12.5]) { m.box(10.4, 0.8, 0.6, x, 5.6, -1.0, '#90a4ae', false); m.box(10.6, 0.08, 14, x, 0.2, -9, '#2b2d30', false);
      m.box(0.3, 2, 0.3, x - 3, 1, -8, '#ffb300', false); m.box(0.3, 2, 0.3, x + 3, 1, -8, '#ffb300', false); m.box(6.4, 0.2, 4.8, x, 1.9, -8, '#ffb300', false); }
    { const c = staticCar('pickup', '#8d6e63'); const [wx, wz] = m.w(-13.5, -8); c.position.set(wx, 2.0, wz); c.rotation.y = p.sp.ry; scene.add(c); lmGroups.push(c); }
    { const c = staticCar('hatch', '#2471a3'); const [wx, wz] = m.w(12.5, -9); c.position.set(wx, 0.2, wz); c.rotation.y = p.sp.ry + 0.1; scene.add(c); lmGroups.push(c); }
    for (let i = 0; i < 6; i++) m.cyl(0.36, 0.25, -19 + (i % 2) * 0.8, 0.13 + Math.floor(i / 2) * 0.26, 2.5, '#151515', 14);
    for (let i = 0; i < 3; i++) m.cyl(0.32, 0.9, 18 - i * 0.75, 0.45, 2.2, ['#1565c0', '#c62828', '#2e7d32'][i], 12, true);
    m.sign('USTA OTO SANAYİ · BOYA · JANT · MOTOR', '#263238', '#ffca28', 30, 1.8, 0, 9.2, -0.9, 0, 120);
    const [dx, dz] = m.w(-0.5, 5); PLACES.push({ x: dx, z: dz, r: 7, car: true, get t() { return me.car && !me.car.own && !CAR_SPECS[me.car.ty]?.moto ? '🔩 Çalıntıyı hurdaya sat (' + fmtTL(chopValue(me.car)) + ')' : carDamaged(me.car) ? '🔧 Arabayı tamir et (' + fmtTL(fixCost(me.car)) + ')' : 'Usta Oto Sanayi · boya / jant / motor'; }, use: () => { if (me.car && !me.car.own && !CAR_SPECS[me.car.ty]?.moto) chopCar(); else if (carDamaged(me.car)) fixCar(); else openShow('sanayi'); } }); SANAYI_SPOT = { x: dx, z: dz };
  },
  silah(p) { const m = new Model(p.sp.x, p.sp.z, p.sp.ry);
    m.plane(20, 16, 0, 0, 0.16, '#55585d'); const wall = panelMat('#6d4c41', '#5d4037'); m.plane(15.4, 7.6, 0, -3, 0.2, '#bcaaa4'); const lampM = new THREE.MeshBasicMaterial({ color: 0xfff3d6 }); for (const x of [-4, 0, 4]) { const l = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.5), lampM); l.position.set(x, 4.9, -3); m.g.add(l); } m.box(15.2, 4.6, 0.1, 0, 2.5, -6.55, '#d7ccc8', false);
    m.box(16, 5, 0.4, 0, 2.5, -6.8, wall); m.box(0.4, 5, 8, -7.8, 2.5, -3, wall); m.box(0.4, 5, 8, 7.8, 2.5, -3, wall); m.box(16.4, 0.3, 8.4, 0, 5.1, -3, '#263238', false);
    m.box(5.5, 3.6, 0.15, -4.6, 1.9, 1.0, glassM, false); m.box(5.5, 3.6, 0.15, 4.6, 1.9, 1.0, glassM, false); m.box(16, 1.3, 0.4, 0, 4.35, 1.0, wall, false); for (const x of [-7.6, -1.75, 1.75, 7.6]) m.box(0.35, 3.8, 0.45, x, 1.9, 1.0, '#212121', false);
    m.box(6, 1, 0.8, 0, 0.5, -4.5, '#3e2723'); m.box(6.2, 0.08, 1, 0, 1.04, -4.5, '#9e9e9e', false); for (let i = 0; i < 5; i++) m.box(1.2, 0.18, 0.08, -3 + i * 1.5, 2.6, -6.55, '#1b1b1b', false);
    m.sign('ATIŞ & AV · SİLAH DÜKKANI', '#212121', '#ff7043', 14, 1.4, 0, 4.4, 1.25, 0, 110); m.cyl(0.08, 4, 9, 2, 6, '#9e9e9e'); m.sign('🔫', '#212121', '#fff', 1.6, 1.6, 9, 4.6, 6, 0, 0, 0.2);
    const [dx, dz] = m.w(0, -1.5); PLACES.push({ x: dx, z: dz, r: 4, t: 'Silah Dükkanı · silah ve mermi al', use: () => openGunShop() });
  },
  kargo(p) { const m = new Model(p.sp.x, p.sp.z, p.sp.ry);
    m.plane(50, 40, 0, 0, 0.16, '#5f6266'); const wall = panelMat('#eceff1', '#cfd8dc');
    m.box(40, 9, 0.4, 0, 4.5, -19.5, wall); m.box(0.4, 9, 16, -19.8, 4.5, -11.5, wall); m.box(0.4, 9, 16, 19.8, 4.5, -11.5, wall); m.box(40.4, 0.4, 16.4, 0, 9.1, -11.5, '#455a64', false);
    for (const x of [-15, -5, 5, 15]) { m.box(7, 4.5, 0.2, x, 2.25, -3.6, '#90a4ae', false); m.box(0.4, 9, 0.5, x - 5, 4.5, -3.5, wall); } m.box(0.4, 9, 0.5, 19.8, 4.5, -3.5, wall); m.box(40, 4.4, 0.5, 0, 6.8, -3.5, wall, false);
    for (let i = 0; i < 3; i++) { m.box(14, 0.5, 1.2, -6, 0.9 + i * 0, -9 - i * 3, '#37474f', false); for (let k = 0; k < 6; k++) m.box(0.7, 0.5, 0.6, -12 + k * 2.3, 1.4, -9 - i * 3, '#c8a27a', false); }
    for (let k = 0; k < 12; k++) m.box(1, 0.8, 1, 10 + (k % 4) * 1.1, 0.56 + Math.floor(k / 4) * 0.82, -14, '#b08960', false);
    m.sign('BEYLİKDÜZÜ KARGO MERKEZİ', '#f4b400', '#3e2723', 26, 2.2, 0, 7.3, -3.15, 0, 150);
    const van = (x, z, ry) => { const c = staticCar('proace', '#f4b400'); const [wx, wz] = m.w(x, z); c.position.set(wx, 0.16, wz); c.rotation.y = p.sp.ry + ry; scene.add(c); lmGroups.push(c); const [a, b] = m.w(x - 1, z - 2.3), [c2, d] = m.w(x + 1, z + 2.3); addSeg(a, b, c2, d); };
    van(-15, 3, 0); van(-10, 3, 0); van(15, 3, 0);
    const [dx, dz] = m.w(0, 4); PLACES.push({ x: dx, z: dz, r: 8, car: true, t: 'Kargo Merkezi · kurye ol, paket dağıt', use: () => openJobs('kargo') }); const [sx, sz] = m.w(4, 12); JOB_SPOT.kargo = { x: sx, z: sz, yaw: p.sp.ry + Math.PI / 2 };
  },
  getir(p) { const m = new Model(p.sp.x, p.sp.z, p.sp.ry);
    m.plane(26, 20, 0, 0, 0.16, '#5c5f63'); const wall = panelMat('#5d3ebc', '#4a2fa0');
    m.box(18, 5, 0.4, 0, 2.5, -9.5, wall); m.box(0.4, 5, 8, -8.8, 2.5, -5.5, wall); m.box(0.4, 5, 8, 8.8, 2.5, -5.5, wall); m.box(18.4, 0.3, 8.4, 0, 5.1, -5.5, '#311b92', false);
    m.box(12, 3.6, 0.15, -2, 1.9, -1.5, glassM, false); m.box(18, 1.3, 0.4, 0, 4.35, -1.5, wall, false); m.box(2.6, 3.6, 0.4, 7.5, 1.9, -1.5, wall);
    for (let i = 0; i < 4; i++) m.box(3.6, 2.2, 0.6, -6 + i * 3.8, 1.1, -8.8, '#eceff1', false);
    m.sign('getir', '#5d3ebc', '#ffd300', 9, 1.6, 0, 4.35, -1.2, 0, 150); m.box(18.5, 0.25, 2.4, 0, 3.6, -0.3, '#ffd300', false);
    const mt = (x, z, ry) => { const c = staticCar('kurye', '#5d3ebc'); const [wx, wz] = m.w(x, z); c.position.set(wx, 0.16, wz); c.rotation.y = p.sp.ry + ry; c.rotation.order = 'YXZ'; c.rotation.z = 0.18; scene.add(c); lmGroups.push(c); };
    for (let i = 0; i < 4; i++) mt(-9 + i * 1.6, 3.5, 0.15);
    const [dx, dz] = m.w(2, 3); PLACES.push({ x: dx, z: dz, r: 6, car: true, t: 'Getir · moto kurye ol', use: () => openJobs('getir') }); const [sx, sz] = m.w(5, 6); JOB_SPOT.getir = { x: sx, z: sz, yaw: p.sp.ry + Math.PI / 2 };
  },
  balik(p) { const m = new Model(p.sp.x, p.sp.z, p.sp.ry);
    m.plane(60, 44, 0, 0, 0.16, '#6b6e73');
    // kapalı hal binası: mavi trapez çatı
    m.box(44, 6, 20, 0, 3, -9, panelMat('#e6e9ec', '#c3c8cd'));
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 46, 3, 1, false), lam('#1565c0')); roof.rotation.z = Math.PI / 2; roof.rotation.x = Math.PI / 2 + Math.PI / 6; roof.scale.set(1, 1, 0.35); roof.position.set(0, 7.6, -9); m.g.add(roof);
    for (let i = -16; i <= 16; i += 8) m.box(5, 4.2, 0.3, i, 2.1, 1.05, '#37474f', false);         // kepenkli kapılar
    m.sign('GÜRPINAR SU ÜRÜNLERİ HALİ', '#1565c0', '#fff', 26, 2.4, 0, 7.4, 1.2, 0, 0);
    // açık tezgahlar
    const tbl = '#eeeeee', ice = '#bfe7ff', fish = '#9fb3c2';
    for (let i = -18; i <= 18; i += 6) { m.box(4, 0.9, 1.8, i, 0.45, 6, tbl); m.box(3.8, 0.15, 1.6, i, 0.97, 6, ice, false); for (let f = 0; f < 4; f++) m.box(0.7, 0.1, 0.22, i - 1.3 + f * 0.85, 1.08, 6 + (f % 2 ? .3 : -.3), fish, false);
      m.box(4.2, 0.1, 2.4, i, 2.6, 6, i % 12 ? '#1976d2' : '#ffffff', false); m.cyl(0.05, 2.6, i - 2, 1.3, 7, '#888', 4); m.cyl(0.05, 2.6, i + 2, 1.3, 7, '#888', 4); m.person(i + 0.5, 4.6, 0, '#fff'); }
    // kasalar ve kamyonet
    for (let i = 0; i < 8; i++) m.box(0.6, 0.35, 0.4, -22 + (i % 4) * 0.7, 0.2 + Math.floor(i / 4) * 0.36, 12, '#1e88e5', false);
    m.box(2, 2.2, 5, 22, 1.3, 13, '#fafafa'); m.box(2, 1.3, 1.6, 22, 0.9, 16.2, '#fafafa');
    m.parking(30, 10, 0, 17, 1);
    p.hh = 9;
  },
  bizimkent(p) { for (const b of p.bs) { const h = b.h > 6 ? b.h : 14 + hash(b.cx | 0, b.cz | 0) * 6; styled(b.R, [[0, h, winMat('#f3e6cf'), 3.4, 3]], '#a5513b'); b.hh = h; }
    const [x, z] = LM.bizimkent; const rd = nearRoad(x, z, 120, 3); const ry = rd ? Math.atan2(rd.px - x, rd.pz - z) : 0; const gx = rd ? rd.px - Math.sin(ry) * (rd.hw + 3) : x, gz = rd ? rd.pz - Math.cos(ry) * (rd.hw + 3) : z;
    p.view = [gx, gz, Math.sin(ry), Math.cos(ry), ry, 12]; const m = new Model(gx, gz, ry); m.box(1, 5, 1, -5, 2.5, 0, '#8d6e63'); m.box(1, 5, 1, 5, 2.5, 0, '#8d6e63'); m.sign('BİZİMKENT', '#00897b', '#fff', 11, 1.5, 0, 5.2, 0, 0); m.box(1.2, 1.8, 1.2, -7, 0.9, -1.5, '#cfd8dc');
    p.hh = 14;
  },
  innovia(p) { innoviaBuild(p); },
  yasam(p) { const m = new Model(p.sp.x, p.sp.z, p.sp.ry);
    m.box(0.8, 6, 0.8, -7, 3, 3, '#6d4c41'); m.box(0.8, 6, 0.8, 7, 3, 3, '#6d4c41'); m.sign('YAŞAM VADİSİ', '#43a047', '#fff', 15, 1.8, 0, 6.3, 3, 0);
    m.plane(5, 30, 0, -10, 0.19, '#cfc3a8'); for (let i = -20; i <= 0; i += 6) { m.bench(-3.5, i, Math.PI / 2); m.lamp(3.5, i); m.tree(-7, i, 1.1); m.tree(7, i + 3, 1.2); }
    for (let i = 0; i < 4; i++) m.box(0.5, 1, 1.4, 4.5 + i * 0.7, 0.5, 6, '#00c853', false);   // scooter park yeri (yakında)
    p.hh = 7;
  },
  tuyap(p) { const m = new Model(p.sp.x, p.sp.z, p.sp.ry); const [W, D] = p.size;
    m.plane(W, D, 0, 0, 0.16, '#8f9399');
    for (let i = 0; i < 4; i++) { const x = -W / 2 + 20 + i * 36; m.box(30, 12, 60, x, 6, -10, panelMat('#e3e6ea', '#c2c7cc'));
      const r = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 15.5, 60, 12, 1, false, -Math.PI / 2, Math.PI), lam('#90a4ae')); r.rotation.x = Math.PI / 2; r.scale.set(1, 0.3, 1); r.position.set(x, 12, -10); m.g.add(r);
      m.sign('SALON ' + (i + 1), '#1f3a93', '#fff', 8, 1.5, x, 9.5, 20.2); m.box(8, 4, 0.3, x, 2, 20.1, glassDark, false); }
    m.box(40, 9, 14, 0, 4.5, 32, CURTAIN); m.sign('TÜYAP FUAR VE KONGRE MERKEZİ', '#1f3a93', '#fff', 34, 2.6, 0, 10.6, 39.3, 0);
    for (let i = -5; i <= 5; i++) m.flag(i * 6, 42, 10);
    p.hh = 14;
  },
  sahil(p) { const [W] = p.size; const m = new Model(p.sp.x, p.sp.z, p.sp.ry);
    m.plane(W, 6, 0, 0, 0.19, panelMat('#d8cdb8', '#bfb39b'));                 // kordon yürüyüş yolu
    for (let i = -W / 2 + 4; i <= W / 2 - 4; i += 8) { m.lamp(i, 2.5); m.bench(i + 4, 2.3, 0); m.tree(i + 2, -4.5, 1.1); }
    m.box(4, 3, 3, -W / 2 + 6, 1.5, -2, '#0288d1'); m.sign('SAHİL BÜFE', '#ffffff', '#0288d1', 4, 0.8, -W / 2 + 6, 3.4, -0.4);
    for (let i = 0; i < 6; i++) m.person(-W / 2 + 12 + i * (W - 20) / 6, 0.5 + hash(i, 11) * 2, hash(i, 12) * 6);
    p.hh = 5;
  },
};
B.sahil2 = B.sahil;

const viewFrom = (p, e, d = 30) => { p.view = [e.mx, e.mz, e.nx, e.nz, e.ry, d]; };
function buildLandmarks() {
  for (const p of PLANS) {
    const l = p.l; let [x, z] = LM[l.id];
    if (p.sp) p.view = [p.sp.x, p.sp.z, Math.sin(p.sp.ry), Math.cos(p.sp.ry), p.sp.ry, p.size[1] / 2 + 14];
    if (l.m === 'sezen') p.view = [x, z, 0, 1, 0, 34];
    try { if (!p.totem && B[l.m]) B[l.m](p); else totem(x, z, l.n.toUpperCase().replace(' (TAHMİNİ)', ''), l.col, l.txt || '#fff'); }
    catch (e) { console.warn('mekan', l.id, e); totem(x, z, l.n.toUpperCase(), l.col); }
    const s = labelSprite(l.n.replace(' (tahmini)', '')); s.position.set(x, (p.hh || 10) + 7, z); scene.add(s); labels.push(s);
    const fb = p.b || (p.bs && p.bs[0]); if (fb) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of fb.R) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); } l.tc = [fb.cx, fb.cz, Math.hypot(x1 - x0, z1 - z0) / 2]; }
    else if (p.sp) l.tc = [p.sp.x, p.sp.z, Math.hypot(...p.size) / 2]; else if (l.m === 'sezen') l.tc = [x, z, 18];
  }
}
function updateLandmarkVis(px, pz) { const lim = (VIEW + 100) ** 2; for (const g of lmGroups) { const dx = g.position.x - px, dz = g.position.z - pz; g.visible = (g.position.x === 0 && g.position.z === 0) || dx * dx + dz * dz < lim; } }

// ================= İSİMLİ YERLER (OSM'deki her dükkan, okul, cami, durak…) =================
const SIGNS = [];   // dinamik yazılı tabelalar: yakına gelince doku üretilir
const FLAGQ = [];   // tek mesh'te birleşen bayraklar
const BRANDS = [
  [/\bbim\b/i, '#e2001a', '#fff', '#00489a'], [/a101/i, '#00a0e3', '#fff', '#00a0e3'], [/şok|sok market/i, '#ffd400', '#e30613', '#ffd400'], [/migros|mm migros|macro/i, '#ef7d00', '#fff', '#ef7d00'],
  [/carrefour/i, '#1e5bc6', '#fff', '#e30613'], [/file\b/i, '#00a19a', '#fff', '#00a19a'], [/hakmar/i, '#e30613', '#fff', '#e30613'],
  [/ziraat/i, '#e30a17', '#fff', '#e30a17'], [/iş bankası|is bankasi|işbank/i, '#0a3f8f', '#fff', '#0a3f8f'], [/garanti/i, '#00845a', '#fff', '#00845a'], [/akbank/i, '#e2001a', '#fff', '#e2001a'],
  [/yapı kredi|yapi kredi/i, '#004a99', '#fff', '#004a99'], [/halk ?ba?n?k/i, '#0067b1', '#fff', '#0067b1'], [/vakıf|vakif/i, '#fdb913', '#222', '#fdb913'], [/qnb|finansbank/i, '#6e2c91', '#fff', '#6e2c91'],
  [/deniz ?bank/i, '#0067ac', '#fff', '#0067ac'], [/\bing\b/i, '#ff6200', '#fff', '#ff6200'], [/teb\b/i, '#00a650', '#fff', '#00a650'], [/kuveyt/i, '#00824a', '#fff', '#00824a'], [/ptt/i, '#ffd200', '#003b7f', '#ffd200'],
  [/starbucks/i, '#00704a', '#fff', '#00704a'], [/burger king/i, '#d62300', '#ffc72c', '#ff8732'], [/kfc/i, '#e4002b', '#fff', '#e4002b'], [/domino/i, '#006491', '#fff', '#e31837'], [/popeyes/i, '#f15a22', '#fff', '#f15a22'],
  [/simit sarayı|simit sarayi/i, '#c8102e', '#fff', '#c8102e'], [/mado/i, '#6b1d1d', '#fff', '#6b1d1d'], [/kahve dünyası|kahve dunyasi/i, '#5a2d0c', '#fff', '#5a2d0c'], [/caribou/i, '#4b2e1e', '#fff', '#4b2e1e'],
  [/köfteci|kofteci/i, '#c8102e', '#fff', '#c8102e'], [/turkcell/i, '#ffc900', '#1d3a8a', '#ffc900'], [/vodafone/i, '#e60000', '#fff', '#e60000'], [/türk telekom|turk telekom/i, '#0a2d6e', '#fff', '#0a2d6e'],
  [/lc ?waikiki/i, '#1b3c8f', '#fff', '#1b3c8f'], [/defacto/i, '#1d1d1b', '#fff', '#1d1d1b'], [/koton/i, '#111', '#fff', '#111'], [/flo\b/i, '#e30613', '#fff', '#e30613'], [/gratis/i, '#e5007d', '#fff', '#e5007d'], [/watsons/i, '#00a0af', '#fff', '#00a0af'],
  [/shell/i, '#fbce07', '#dd1d21', '#fbce07'], [/opet/i, '#0058a3', '#fff', '#0058a3'], [/\bbp\b/i, '#009b3a', '#fff', '#009b3a'], [/petrol ofisi|\bpo\b/i, '#e30613', '#fff', '#e30613'], [/total/i, '#ed0000', '#fff', '#005ca9'], [/aytemiz/i, '#0057a8', '#fff', '#0057a8'], [/lukoil/i, '#e2001a', '#fff', '#e2001a'],
];
const CAT = { // [tabela arka, yazı, tente]
  pharmacy: ['#ffffff', '#d50000', '#d50000'], restaurant: ['#7b3f00', '#fff', '#a0522d'], fast_food: ['#e65100', '#fff', '#ff9800'], cafe: ['#4e342e', '#fff', '#8d6e63'], bakery: ['#a1662f', '#fff', '#d4a373'], ice_cream: ['#f48fb1', '#fff', '#f48fb1'],
  grocery: ['#2e7d32', '#fff', '#43a047'], shop: ['#37474f', '#fff', '#546e7a'], clothing_store: ['#212121', '#fff', '#424242'], bank: ['#0d47a1', '#fff', '#1565c0'], atm: ['#0d47a1', '#fff', '#1565c0'],
  hairdresser: ['#6a1b9a', '#fff', '#8e24aa'], hospital: ['#ffffff', '#c62828', '#c62828'], dentist: ['#ffffff', '#0277bd', '#4fc3f7'], veterinary: ['#ffffff', '#2e7d32', '#66bb6a'], school: ['#1565c0', '#fff', '#1565c0'],
  office: ['#455a64', '#fff', '#607d8b'], lodging: ['#283593', '#fff', '#3949ab'], post: ['#ffd200', '#003b7f', '#ffd200'], butcher: ['#b71c1c', '#fff', '#e53935'], bar: ['#1a237e', '#ffd54f', '#283593'], beer: ['#1a237e', '#ffd54f', '#283593'],
  alcohol_shop: ['#311b92', '#fff', '#4527a0'], library: ['#5d4037', '#fff', '#795548'], town_hall: ['#b71c1c', '#fff', '#c62828'], police: ['#0d47a1', '#fff', '#1565c0'], fire_station: ['#c62828', '#fff', '#c62828'], cinema: ['#000', '#ffd54f', '#212121'],
};
const SKIP_CLS = new Set(['bus', 'park', 'place_of_worship', 'fuel', 'parking', 'atm', 'art_gallery', 'monument', 'attraction', 'castle', 'toilets', 'information', 'cemetery', 'pitch', 'playground', 'garden', 'swimming_pool', 'stadium', 'harbor', 'sports_centre', 'theatre', 'museum', 'mountain_peak']);
function styleFor(name, cls) { for (const [re, bg, fg, aw] of BRANDS) if (re.test(name)) return [bg, fg, aw]; return CAT[cls] || CAT.shop; }
// poligonda noktaya en yakın kenar (dışa bakan normal ile)
function nearestEdge(R, x, z) { if (sarea(R) > 0) R = R.slice().reverse(); let best = null;
  for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 2.5) continue;
    let t = ((x - a[0]) * dx + (z - a[1]) * dz) / (L * L); t = Math.max(0, Math.min(1, t)); const px = a[0] + dx * t, pz = a[1] + dz * t, d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { d, a, b, L, t, ux: dx / L, uz: dz / L, nx: -dz / L, nz: dx / L, key: a[0].toFixed(1) + ',' + a[1].toFixed(1) }; }
  return best; }
function bldNear(x, z, maxD) { let best = null; for (let i = Math.floor((x - maxD) / BG); i <= Math.floor((x + maxD) / BG); i++) for (let j = Math.floor((z - maxD) / BG); j <= Math.floor((z + maxD) / BG); j++) { const a = bGrid.get(i * 100000 + j); if (!a) continue;
    for (const o of a) { if (x < o.x0 - maxD || x > o.x1 + maxD || z < o.z0 - maxD || z > o.z1 + maxD) continue; const e = nearestEdge(o.R, x, z); if (!e) continue; const inside = pip(x, z, o.R); const d = inside ? -1 : e.d; if (d <= maxD && (!best || d < best.d)) best = { d, e, o }; } }
  return best; }
const edgeUse = new Map();
function storefront(e, name, st, opts = {}) { // kenar üzerinde vitrin + tente + tabela
  const sw = Math.min(e.L - 1, opts.w || 7); if (sw < 3) return false;
  let used = edgeUse.get(e.key); if (!used) edgeUse.set(e.key, used = []);
  let c = Math.max(sw / 2 + 0.5, Math.min(e.L - sw / 2 - 0.5, e.t * e.L)); // kenar boyunca merkez
  for (let k = 0; k < 8 && used.some(u => Math.abs(u - c) < sw); k++) c += (k % 2 ? -1 : 1) * (k + 1) * sw * 0.55;
  if (c < sw / 2 || c > e.L - sw / 2 || used.some(u => Math.abs(u - c) < sw * 0.9)) return false; used.push(c);
  const bx = e.a[0] + e.ux * c, bz = e.a[1] + e.uz * c, ry = Math.atan2(e.nx, e.nz); const at = (o, y) => [bx + e.nx * o, y, bz + e.nz * o];
  const [bg, fg, aw] = st; let p;
  p = at(0.09, 1.55); addGeo('box', p[0], p[1], p[2], sw - 0.4, 2.9, 0.16, ry, '#5f88a8');          // vitrin camı
  p = at(0.1, 1.25); addGeo('box', p[0] + e.ux * (sw / 2 - 1), p[1], p[2] + e.uz * (sw / 2 - 1), 1.2, 2.5, 0.2, ry, '#2f3e4c'); // kapı
  if (opts.kind) SHOPS.push({ x: p[0] + e.ux * (sw / 2 - 1) + e.nx * 1.2, z: p[2] + e.uz * (sw / 2 - 1) + e.nz * 1.2, nx: e.nx, nz: e.nz, name, kind: opts.kind });
  if (!opts.noAwning) { p = at(0.75, 3.35); addGeo('box', p[0], p[1], p[2], sw, 0.22, 1.5, ry, aw); }
  p = at(0.12, 4.15); addGeo('box', p[0], p[1], p[2], sw, 1.0, 0.14, ry, bg);
  SIGNS.push({ x: bx + e.nx * 0.2, y: 4.15, z: bz + e.nz * 0.2, ry, w: sw - 0.2, h: 0.92, text: name, bg, fg });
  if (opts.pharmacy) { p = at(0.55, 4.6); addGeo('box', p[0] + e.ux * (sw / 2 + 0.3), p[1], p[2] + e.uz * (sw / 2 + 0.3), 0.12, 0.9, 0.9, ry + Math.PI / 2, '#d50000'); SIGNS.push({ x: bx + e.nx * 0.55 + e.ux * (sw / 2 + 0.38), y: 4.6, z: bz + e.nz * 0.55 + e.uz * (sw / 2 + 0.38), ry: ry + Math.PI / 2, w: 0.8, h: 0.8, text: 'E', bg: '#d50000', fg: '#fff' }); }
  if (opts.flag) { const fx = bx + e.nx * 3 + e.ux * (sw / 2 + 1.5), fz = bz + e.nz * 3 + e.uz * (sw / 2 + 1.5); addGeo('cyl6', fx, 5, fz, 0.07, 10, 0.07, 0, '#cfd8dc'); FLAGQ.push([fx + 1.25 * Math.cos(ry), 9.1, fz - 1.25 * Math.sin(ry), ry]); addSeg(fx - .2, fz - .2, fx + .2, fz + .2); }
  return true;
}
// arsalara (sanayi bölgesi) değen bina/dükkân konmasın: çokgen, arsa dikdörtgeni + pay ile kesişiyor mu?
let PLOT_RECTS = null;
function plotPolyHit(R, m = 3) { if (!PLOT_RECTS) PLOT_RECTS = PLOT_RAW.map(([x, z, yaw]) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { x, z, c, s }; });
  const hw = 18 + m, hd = 15 + m; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const v of R) { x0 = Math.min(x0, v[0]); x1 = Math.max(x1, v[0]); z0 = Math.min(z0, v[1]); z1 = Math.max(z1, v[1]); }
  for (const p of PLOT_RECTS) { if (x1 < p.x - 30 || x0 > p.x + 30 || z1 < p.z - 30 || z0 > p.z + 30) continue;
    const inR = (x, z) => { const dx = x - p.x, dz = z - p.z; return Math.abs(dx * p.c - dz * p.s) < hw && Math.abs(dx * p.s + dz * p.c) < hd; };
    for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 1.5)); for (let k = 0; k <= n; k++) if (inR(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n)) return true; }
    for (const [u, v] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [0, 0]]) if (pip(p.x + u * p.c + v * p.s, p.z - u * p.s + v * p.c, R)) return true; }
  return false; }
function okSpot(x, z, w, d, ry) { const c = Math.cos(ry), s = Math.sin(ry); if (plotPolyHit([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]), 2)) return false;
  for (const [u, v] of [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, -d / 2], [0, d / 2]]) { const px = x + u * c + v * s, pz = z - u * s + v * c;
    if (blocked(px, pz) || insideBuilding(px, pz)) return false; const r = nearRoad(px, pz, 15); if (r && r.d < 0.8) return false; for (const cl of CLEARS) if ((px - cl[0]) ** 2 + (pz - cl[1]) ** 2 < cl[2] * cl[2]) return false; }
  nearSegs(x, z, Math.max(w, d), _segs); const q = { x, z }; if (collide(q, Math.min(w, d) / 2)) return false; return true; }
function spotNear(x, z, w, d, maxR = 40) { // yola bakan küçük boş yer
  for (let r = 0; r <= maxR; r += 3) for (let a = 0; a < 6.283; a += r ? 3 / r : 7) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; const rd = nearRoad(px, pz, 40, 2); if (!rd) continue;
    const ry = Math.atan2(rd.px - px, rd.pz - pz); const want = rd.hw + d / 2 + 2.5; const L = Math.hypot(rd.px - px, rd.pz - pz) || 1; const cx = rd.px - (rd.px - px) / L * want, cz = rd.pz - (rd.pz - pz) / L * want;
    if (okSpot(cx, cz, w, d, ry)) return { x: cx, z: cz, ry }; }
  return null; }
const local = (sp, lx, lz) => [sp.x + lx * Math.cos(sp.ry) + lz * Math.sin(sp.ry), sp.z - lx * Math.sin(sp.ry) + lz * Math.cos(sp.ry)];
function smallShop(sp, name, st, kind) { const [w, d, h] = [9, 7, 4.4]; const c = col(WALL_COLS[Math.floor(hash(sp.x | 0, sp.z | 0) * WALL_COLS.length)]);
  const R = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([u, v]) => local(sp, u, v)); building(R, h, c, col('#8d8d8d'), 0, true);
  const e = nearestEdge(R, ...local(sp, 0, d)); storefront(e, name, st, { w: 8, kind }); }
function mosque(sp, name, R) { // R verilirse gerçek ayak izi
  let cx, cz, rad;
  if (R) { cx = 0; cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length; rad = Math.min(9, Math.sqrt(Math.abs(sarea(R))) / 2.6); building(R, 8, col('#efe9df'), col('#c9c3b8'), 0, true); }
  else { cx = sp.x; cz = sp.z; rad = 6.5; const Rr = [[-8, -8], [8, -8], [8, 8], [-8, 8]].map(([u, v]) => local(sp, u, v)); building(Rr, 8, col('#efe9df'), col('#c9c3b8'), 0, true); R = Rr;
    const [px, pz] = local(sp, 0, 12); addGeo('box', px, 0.18, pz, 16, 0.12, 8, sp.ry, '#d7cfc0'); }
  addGeo('cyl', cx, 8.6, cz, rad + 0.2, 1.2, rad + 0.2, 0, '#e6e0d4'); addGeo('dome', cx, 9.2, cz, rad, rad * 0.9, rad, 0, '#8c9aa5'); addGeo('cone', cx, 9.2 + rad * 0.9 + 0.6, cz, 0.15, 1.4, 0.15, 0, '#d4af37');
  // minare: en uzak köşede
  let fx = R[0][0], fz = R[0][1], fd = 0; for (const v of R) { const d = (v[0] - cx) ** 2 + (v[1] - cz) ** 2; if (d > fd) { fd = d; fx = v[0]; fz = v[1]; } }
  const k = Math.sqrt(fd); fx = cx + (fx - cx) * (k - 1.4) / k; fz = cz + (fz - cz) * (k - 1.4) / k;
  addGeo('cyl', fx, 13, fz, 0.95, 26, 0.95, 0, '#f2eee6'); addGeo('cyl', fx, 19, fz, 1.45, 0.45, 1.45, 0, '#e0dad0'); addGeo('cyl', fx, 24, fz, 1.35, 0.4, 1.35, 0, '#e0dad0'); addGeo('cone', fx, 28.2, fz, 1.0, 4.4, 1.0, 0, '#8c9aa5'); addGeo('cone', fx, 30.8, fz, 0.1, 1, 0.1, 0, '#d4af37');
  addSeg(fx - 1, fz - 1, fx + 1, fz + 1); addSeg(fx - 1, fz + 1, fx + 1, fz - 1);
  const rdm = nearRoad(cx, cz, 120, 2); const e = nearestEdge(R, rdm ? rdm.px : cx + 100, rdm ? rdm.pz : cz + 100); if (e && name) SIGNS.push({ x: e.a[0] + e.ux * e.L / 2 + e.nx * 0.2, y: 6.3, z: e.a[1] + e.uz * e.L / 2 + e.nz * 0.2, ry: Math.atan2(e.nx, e.nz), w: Math.min(e.L * 0.8, 10), h: 1, text: name, bg: '#1b5e20', fg: '#fff' });
}
function fuelStation(sp, name) { const st = styleFor(name, 'fuel'); const [bg, fg] = st; const P = (lx, lz) => local(sp, lx, lz);
  let p = P(0, 0); addGeo('box', p[0], 0.17, p[1], 26, 0.1, 20, sp.ry, '#5d6066');
  p = P(0, 2); addGeo('box', p[0], 5.4, p[1], 16, 0.9, 10, sp.ry, bg); addGeo('box', p[0], 4.85, p[1], 16.2, 0.25, 10.2, sp.ry, '#ffffff');
  for (const [u, v] of [[-6, -2], [6, -2], [-6, 6], [6, 6]]) { p = P(u, v); addGeo('box', p[0], 2.5, p[1], 0.5, 5, 0.5, sp.ry, '#e0e0e0'); addSeg(p[0] - .3, p[1] - .3, p[0] + .3, p[1] + .3); }
  for (const u of [-3.5, 3.5]) { p = P(u, 2); addGeo('box', p[0], 0.25, p[1], 1.4, 0.3, 5, sp.ry, '#bdbdbd'); for (const v of [-1, 1]) { const q = P(u, 2 + v * 1.6); addGeo('box', q[0], 1.1, q[1], 0.7, 1.5, 0.9, sp.ry, bg); addGeo('box', q[0], 1.92, q[1], 0.76, 0.14, 0.96, sp.ry, '#eeeeee'); addGeo('box', q[0], 1.45, q[1], 0.74, 0.34, 0.62, sp.ry, '#263238'); for (const w of [-1, 1]) { const h = local(sp, u + w * 0.37, 2 + v * 1.6); addGeo('box', h[0], 0.95, h[1], 0.06, 0.5, 0.12, sp.ry, '#212121'); addGeo('box', h[0], 1.12, h[1], 0.08, 0.12, 0.2, sp.ry, '#fdd835'); } } rectSegs(p[0], p[1], 1.2, 5, sp.ry); }
  p = P(0, -6.5); const shopR = [[-6, -3.5], [6, -3.5], [6, 3.5], [-6, 3.5]].map(([u, v]) => local(sp, u, v - 6.5)); building(shopR, 4.2, col('#f5f5f5'), col('#9e9e9e'), 0, true);
  const e = nearestEdge(shopR, ...P(0, 10)); if (e) storefront(e, 'MARKET', [bg, fg, bg], { w: 7, noAwning: true, kind: 'market' });
  { const [fx, fz] = P(0, 2); PLACES.push({ x: fx, z: fz, r: 9, car: true, get t() { return me.car ? '⛽ ' + name + ' · yakıt al' : ECO.can ? '' : '⛽ Bidonla 10 L benzin al · ' + fmtTL(10 * FUEL_TL); }, use: () => { if (me.car) openFuel(name); else if (spend(10 * FUEL_TL)) { ECO.can = 1; toast('⛽ Bidon dolu · bir arabaya binince depoya boşaltılır', 2800); } } }); FUELS.push({ x: fx, z: fz, name }); }
  p = P(11, 8); addGeo('box', p[0], 3.5, p[1], 0.4, 7, 0.4, sp.ry, '#9e9e9e'); addGeo('box', p[0], 6.6, p[1], 2.6, 2.2, 0.5, sp.ry, bg); SIGNS.push({ x: p[0] + Math.sin(sp.ry) * 0.27, y: 6.6, z: p[1] + Math.cos(sp.ry) * 0.27, ry: sp.ry, w: 2.4, h: 1, text: name.split(' ')[0], bg, fg }); addSeg(p[0] - .3, p[1] - .3, p[0] + .3, p[1] + .3);
  p = P(0, 7.08); SIGNS.push({ x: p[0], y: 5.4, z: p[1], ry: sp.ry, w: 10, h: 0.8, text: name, bg, fg });
}
function busStop(x, z, name) { const rd = nearRoad(x, z, 30, 2.5); if (!rd) return; const ux = Math.sin(rd.ang), uz = Math.cos(rd.ang); // yol yönü
  let nx = x - rd.px, nz = z - rd.pz; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; const bx = rd.px + nx * (rd.hw + 1.4), bz = rd.pz + nz * (rd.hw + 1.4);
  if (insideBuilding(bx, bz) || blocked(bx, bz)) return; const ry = Math.atan2(-nx, -nz); // yüzü yola
  addGeo('box', bx, 2.6, bz, 3.8, 0.12, 1.7, ry, '#1f4e8c'); addGeo('box', bx - nx * 0.7, 1.4, bz - nz * 0.7, 3.6, 2.2, 0.06, ry, '#9ec3dc');
  for (const s of [-1.8, 1.8]) addGeo('box', bx + ux * s - nx * 0.7, 1.3, bz + uz * s - nz * 0.7, 0.1, 2.6, 0.1, ry, '#555');
  addGeo('box', bx - nx * 0.35, 0.5, bz - nz * 0.35, 2.6, 0.1, 0.5, ry, '#8d6e4e');
  addSeg(bx - nx * 0.7 - ux * 1.8, bz - nz * 0.7 - uz * 1.8, bx - nx * 0.7 + ux * 1.8, bz - nz * 0.7 + uz * 1.8);
  SIGNS.push({ x: bx - nx * 0.88, y: 2.95, z: bz - nz * 0.88, ry, w: 3.6, h: 0.55, text: 'İETT · ' + name, bg: '#1f4e8c', fg: '#fff' });
}
function parkSign(x, z, name) { if (blocked(x, z) || insideBuilding(x, z)) return; const rd = nearRoad(x, z, 80, 2); const ry = rd ? Math.atan2(rd.px - x, rd.pz - z) : 0;
  addGeo('box', x, 0.8, z, 0.15, 1.6, 0.15, ry, '#5d4037', x, z); addGeo('box', x, 1.6, z, 3.2, 1, 0.12, ry, '#2e7d32'); addSeg(x - .3, z - .3, x + .3, z + .3);
  SIGNS.push({ x: x + Math.sin(ry) * 0.08, y: 1.6, z: z + Math.cos(ry) * 0.08, ry, w: 3, h: 0.9, text: name, bg: '#2e7d32', fg: '#fff' }); }

// bina inşasından ÖNCE: camiler ve benzinliklere yer ayır
const PRE = [];
function prePOIs(real) {
  const near = (x, z, r) => real.filter(b => !b.styled && Math.abs(b.cx - x) < r && Math.abs(b.cz - z) < r);
  for (const [name, cls, sub, x, z] of MAP.p) {
    if (blocked(x, z) || CLEARS.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2])) continue;
    if (cls === 'place_of_worship') { const b = near(x, z, 60).find(b => b.a > 80 && pip(x, z, b.R)) || near(x, z, 30).filter(b => b.a > 120).sort((p, q) => ((p.cx - x) ** 2 + (p.cz - z) ** 2) - ((q.cx - x) ** 2 + (q.cz - z) ** 2))[0];
      if (b) { b.styled = true; PRE.push(['mosqueR', name, b.R]); } else { const sp = findSpot(x, z, 18, 26, near(x, z, 160), 50, 2); if (sp) { CLEARS.push([sp.x, sp.z, 15]); PRE.push(['mosque', name, sp]); } } }
    else if (cls === 'fuel' && sub === 'fuel') { const sp = findSpot(x, z, 26, 20, near(x, z, 160), 45, 3); if (sp) { CLEARS.push([sp.x, sp.z, 17]); PRE.push(['fuel', name, sp]); } }
  }
}
// binalar kurulduktan SONRA: vitrinler, duraklar, park tabelaları
/* Perlavista çevresi: Overture Maps (2026-11) yerleri. AVM içindekiler cephede marka tabelası olur, dışarıdakiler gerçek yerinde vitrin olur */
const PERLA_PL = [
  ['KFC', 'fast_food', 'fast_food', -660, -2320, '#c8102e', '#ffffff'], ['Burger King', 'fast_food', 'fast_food', -684, -2337, '#d62300', '#f5ebdc'], ['Popeyes', 'fast_food', 'fast_food', -651, -2334, '#ff7a00', '#ffffff'],
  ['Tekzen', 'shop', 'doityourself', -689, -2322, '#e30613', '#ffffff'], ['Deichmann', 'shop', 'shoes', -688, -2351, '#ffffff', '#1d3c78'], ['Watsons', 'shop', 'cosmetics', -683, -2336, '#00a3ad', '#ffffff'],
  ['Rossmann', 'shop', 'cosmetics', -691, -2349, '#c3002f', '#ffffff'], ['Skechers', 'shop', 'shoes', -639, -2335, '#0b3d91', '#ffffff'], ['Toyzz Shop', 'shop', 'toys', -599, -2343, '#ffd200', '#1b1b1b'],
  ['ebebek', 'shop', 'baby_goods', -613, -2330, '#00a0df', '#ffffff'], ['Halkbank', 'bank', 'bank', -695, -2315, '#004b93', '#ffffff'], ['VakıfBank ATM', 'atm', 'atm', -690, -2315, '#ffd100', '#1b1b1b'],
  ['QNB Finansbank', 'bank', 'bank', -706, -2300, '#6d2077', '#ffffff'], ["Big Mamma's", 'restaurant', 'restaurant', -717, -2284, '#2e7d32', '#ffffff'], ['Fidan Türk Mutfağı', 'restaurant', 'restaurant', -698, -2298, '#8d2b0b', '#ffe9c4'],
  ['Ciğerim Edirne', 'restaurant', 'restaurant', -687, -2325, '#b71c1c', '#ffffff'], ['LauRes Café', 'cafe', 'cafe', -639, -2332, '#3e2723', '#f3e0c0'], ['Origin Fitness', 'sports_centre', 'fitness_centre', -700, -2300, '#111111', '#ff6a00'],
  ['Bowling Perlavista', 'sports_centre', 'bowling_alley', -653, -2304, '#1a237e', '#ffeb3b'], ['Perlavista Eczanesi', 'pharmacy', 'pharmacy', -637, -2374, '#d32f2f', '#ffffff'], ['DROPS Cafe', 'cafe', 'cafe', -642, -2379, '#00796b', '#ffffff'],
  ['Little Caesars', 'fast_food', 'fast_food', -648, -2414], ['Spesiyal Balık', 'restaurant', 'restaurant', -620, -2411], ['Değirmen Et Lokantası', 'restaurant', 'restaurant', -603, -2410], ['Oss Man Barber', 'hairdresser', 'hairdresser', -628, -2408],
  ['West Sigorta', 'office', 'insurance', -648, -2416], ['Yurtiçi Kargo', 'post', 'post_office', -586, -2411], ['Kent Optik', 'shop', 'optician', -637, -2533], ['Turkcell İletişim Merkezi', 'shop', 'mobile_phone', -607, -2531],
  ['TEB', 'bank', 'bank', -639, -2499], ['Özel Beykent Hastanesi', 'hospital', 'clinic', -771, -2515], ['Prensip Turizm', 'shop', 'travel_agency', -643, -2523], ['Kavurmacı', 'restaurant', 'restaurant', -614, -2545],
  ['Pirelli Star Service', 'car', 'car_repair', -561, -2517], ['Lider Otomotiv', 'car', 'car_repair', -533, -2519], ['Aysun Çiçekçilik', 'shop', 'florist', -951, -2425], ['Neşe Erberk Anaokulu', 'school', 'kindergarten', -945, -2534]];
let PERLA_R = null; const perlaR = () => PERLA_R || (PERLA_R = PLANS.find(p => p.l.id === 'perla' && p.b)?.b.R || []);
/* noktadan çokgen kenarına en yakın yer: [kenar i, t, uzaklık] */
function nearEdgeOf(R, x, z) { let best = null; for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L2)); const d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (!best || d < best[2]) best = [i, t, d]; } return best; }
/* AVM üst cephesi: dikey alüminyum lameller + çatı parapeti (tek parça şehir geometrisine eklenir, ek çizim çağrısı yok) */
function perlaFins(R, top) { let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length;
  for (let i = 0; i < R.length; i++) { const A = R[i], B = R[(i + 1) % R.length], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 6) continue; const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L; let nx = -uz, nz = ux; if (((A[0] + B[0]) / 2 - cx) * nx + ((A[1] + B[1]) / 2 - cz) * nz < 0) { nx = -nx; nz = -nz; }
    const ry = Math.atan2(-uz, ux), rn = Math.atan2(-nz, nx), n = Math.floor(L / 4.5); for (let k = 1; k < n; k++) { const t = k * L / n, x = A[0] + ux * t + nx * 0.28, z = A[1] + uz * t + nz * 0.28; addGeo('box', x, (6.6 + top) / 2, z, 0.5, top - 6.6, 0.18, rn, k % 3 ? '#c9ccd1' : '#6a2c91', cx, cz); }
    const mx = (A[0] + B[0]) / 2 + nx * 0.15, mz = (A[1] + B[1]) / 2 + nz * 0.15; addGeo('box', mx, top + 0.45, mz, L + 0.3, 0.9, 0.3, ry, '#d9d6d0', cx, cz); addGeo('box', mx + nx * 0.2, top - 0.2, mz + nz * 0.2, L + 0.4, 0.18, 0.5, ry, '#6a2c91', cx, cz); } }
function perlaTenants(R) { if (!R.length) return; let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length; const used = {};
  for (const T of PERLA_PL) { if (!T[5]) continue; const [name, , , x, z, bg, fg] = T; const ne = nearEdgeOf(R, x, z); if (!ne || (!pip(x, z, R) && ne[2] > 8)) continue; T.inMall = 1;
    let i = ne[0]; const a = R[i], b = R[(i + 1) % R.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 7) { /* kısa kenar: en uzun komşuya geç */ const ip = (i + R.length - 1) % R.length, inx = (i + 1) % R.length; const Lp = Math.hypot(R[i][0] - R[ip][0], R[i][1] - R[ip][1]), Ln = Math.hypot(R[(inx + 1) % R.length][0] - R[inx][0], R[(inx + 1) % R.length][1] - R[inx][1]); if (Math.max(Lp, Ln) < 7) continue; i = Lp > Ln ? ip : inx; }
    const A = R[i], B = R[(i + 1) % R.length], EL = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / EL, uz = (B[1] - A[1]) / EL; let nx = -uz, nz = ux; const mx = (A[0] + B[0]) / 2, mz = (A[1] + B[1]) / 2; if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; }
    const w = Math.min(9, Math.max(3.2, name.length * 0.5 + 1.2)); let s = Math.max(w / 2 + 0.6, Math.min(EL - w / 2 - 0.6, (x - A[0]) * ux + (z - A[1]) * uz)); const U = used[i] || (used[i] = []);
    for (let k = 0; k < 8 && U.some(([s2, w2]) => Math.abs(s2 - s) < (w + w2) / 2 + 0.5); k++) s += (k % 2 ? -1 : 1) * (k + 1) * (w / 2 + 0.6); if (s < w / 2 || s > EL - w / 2 || U.some(([s2, w2]) => Math.abs(s2 - s) < (w + w2) / 2 + 0.3)) continue; U.push([s, w]);
    const e = { mx: A[0] + ux * s, mz: A[1] + uz * s, nx, nz, ry: Math.atan2(nx, nz) }; signOn(e, name, bg, fg, 4.55, w, 1.15); }
}
function buildPOIs() {
  for (const [k, name, a] of PRE) { try { if (k === 'mosqueR') mosque(null, name, a); else if (k === 'mosque') mosque(a, name); else fuelStation(a, name); } catch (e) { console.warn(e); } }
  let n = 0;
  const LMSKIP = [[/mcdonald/i, 'mcd'], [/beylikd(ü|u)z(ü|u) devlet hastanes/i, 'hastane'], [/gloria/i, 'gloria'], [/köfteci yusuf/i, 'kofteci'], [/media ?markt/i, 'media'], [/bauhaus/i, 'bauhaus'], [/marmara ?park/i, 'marmara'], [/migros avm/i, 'migros'], [/perlavista/i, 'perla'], [/beykent üniversitesi/i, 'beykentuni'], [/su ürünleri/i, 'balik'], [/kültür ve sanat/i, 'akm'], [/innovia/i, 'innovia']];
  const lc = s => s.toLocaleLowerCase('tr').replace(/[^a-zçğıöşü0-9]/g, '').slice(0, 6);
  const extra = PERLA_PL.filter(T => !T.inMall && !(perlaR().length && pip(T[3], T[4], perlaR())) && !MAP.p.some(q => lc(q[0]) === lc(T[0]) && Math.hypot(q[3] - T[3], q[4] - T[4]) < 80)).map(T => T.slice(0, 5));
  for (const [name, cls, sub, x, z] of MAP.p.concat(extra)) {
    if (blocked(x, z)) continue;
    if (cls !== 'bus' && CLEARS.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2])) continue;
    if (sub !== 'bus_stop' && LMSKIP.some(([re, id]) => re.test(name) && LM[id] && Math.hypot(LM[id][0] - x, LM[id][1] - z) < 250)) continue;
    try {
      if (cls === 'bus' && sub === 'bus_stop') { busStop(x, z, name); continue; }
      if (cls === 'park') { parkSign(x, z, name); continue; }
      if (SKIP_CLS.has(cls)) continue;
      const st = styleFor(name, cls); const opts = { kind: SHOP_KIND(cls, sub), pharmacy: cls === 'pharmacy', flag: cls === 'school' || cls === 'town_hall' || cls === 'police', w: cls === 'school' || cls === 'hospital' || cls === 'college' || sub === 'mall' || sub === 'department_store' ? 12 : 7 };
      const bn = bldNear(x, z, 28);
      if (bn && storefront(bn.e, name, st, opts)) { n++; continue; }
      const sp = spotNear(x, z, 9, 7, 30); if (sp) { smallShop(sp, name, st, opts.kind); n++; }
    } catch (e) { console.warn('poi', name, e); }
  }
  // bayraklar tek mesh
  if (FLAGQ.length) { const p = [], u = []; for (const [x, y, z, ry] of FLAGQ) { const c = Math.cos(ry) * 1.2, s = -Math.sin(ry) * 1.2; const q = [[x - c, y - 0.8, z - s, 0, 0], [x + c, y - 0.8, z + s, 1, 0], [x + c, y + 0.8, z + s, 1, 1], [x - c, y + 0.8, z - s, 0, 1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { p.push(q[i][0], q[i][1], q[i][2]); u.push(q[i][3], q[i][4]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: FLAG, side: THREE.DoubleSide }))); }
  return n;
}
// dinamik tabelalar: yakındakiler için doku oluştur, uzaktakileri bırak
const SIGN_R = LOW ? 110 : 190, SIGN_MAX = LOW ? 70 : 160; const signGeo = new THREE.PlaneGeometry(1, 1);
function signTex(text, bg, fg, w, h) { const W = 256, H = Math.max(32, Math.min(256, Math.round(256 * h / w))); const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; let fs = Math.round(H * 0.62); g.font = `800 ${fs}px system-ui,sans-serif`; while (g.measureText(text).width > W - 12 && fs > 9) { fs--; g.font = `800 ${fs}px system-ui,sans-serif`; }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 1); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const SGRID = new Map(); let signsLive = [];
function indexSigns() { for (const s of SIGNS) { const k = Math.floor(s.x / 100) * 1000 + Math.floor(s.z / 100); let a = SGRID.get(k); if (!a) SGRID.set(k, a = []); a.push(s); } }
function updateSigns(px, pz) {
  const keep = []; const r2 = SIGN_R * SIGN_R;
  for (const s of signsLive) { if ((s.x - px) ** 2 + (s.z - pz) ** 2 < r2 * 1.6) keep.push(s); else { scene.remove(s.mesh); s.mesh.material.map.dispose(); s.mesh.material.dispose(); s.mesh = null; } }
  signsLive = keep; const cand = [];
  for (let i = Math.floor((px - SIGN_R) / 100); i <= Math.floor((px + SIGN_R) / 100); i++) for (let j = Math.floor((pz - SIGN_R) / 100); j <= Math.floor((pz + SIGN_R) / 100); j++) { const a = SGRID.get(i * 1000 + j); if (a) for (const s of a) if (!s.mesh) { const d = (s.x - px) ** 2 + (s.z - pz) ** 2; if (d < r2) cand.push([d, s]); } }
  cand.sort((a, b) => a[0] - b[0]);
  for (const [, s] of cand) { if (signsLive.length >= SIGN_MAX) break;
    const m = new THREE.Mesh(signGeo, new THREE.MeshBasicMaterial({ map: signTex(s.text, s.bg, s.fg, s.w, s.h) })); m.scale.set(s.w, s.h, 1); m.position.set(s.x, s.y, s.z); m.rotation.y = s.ry; scene.add(m); s.mesh = m; signsLive.push(s); }
}

// ---------- karakter (yuvarlak hatlı, eklemli) ----------
const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];
const HAIR = ['#1b130d', '#2b1d14', '#4a2f1c', '#6b4423', '#a0703c', '#d4b06a', '#111'];
const PANTS = ['#283548', '#1f2a3a', '#3b3b3b', '#4b5d73', '#5c4a3a', '#2e3b2e', '#20232a'];
const CMAT = {}; const cmat = (c, r = 0.75) => CMAT[c + r] || (CMAT[c + r] = MAT({ color: c, rough: r }));
const CG_ = (() => { const G = {};
  const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  G.torso = lathe([[0.001, 0], [0.135, 0.0], [0.15, 0.05], [0.14, 0.16], [0.15, 0.27], [0.175, 0.39], [0.185, 0.46], [0.15, 0.52], [0.06, 0.555], [0.001, 0.56]]);
  G.torso.scale(1, 1, 0.62);
  G.torsoF = lathe([[0.001, 0], [0.14, 0.0], [0.16, 0.06], [0.13, 0.17], [0.135, 0.27], [0.16, 0.37], [0.165, 0.44], [0.14, 0.5], [0.06, 0.53], [0.001, 0.535]]); G.torsoF.scale(1, 1, 0.62);
  G.hips = new THREE.SphereGeometry(0.15, 14, 8); G.hips.scale(1, 0.62, 0.68);
  G.neck = new THREE.CylinderGeometry(0.048, 0.055, 0.12, 10);
  G.head = new THREE.SphereGeometry(0.118, 20, 14); G.head.scale(0.92, 1.08, 1.0);
  G.hairShort = new THREE.SphereGeometry(0.128, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52); G.hairShort.scale(0.95, 1.05, 1.06);
  G.hairLong = new THREE.CylinderGeometry(0.128, 0.115, 0.27, 16, 1, false, Math.PI * 0.27, Math.PI * 1.46);
  G.eye = new THREE.SphereGeometry(0.017, 8, 6); G.pupil = new THREE.SphereGeometry(0.0095, 6, 4);
  G.brow = new THREE.BoxGeometry(0.038, 0.008, 0.01);
  G.nose = new THREE.SphereGeometry(0.02, 8, 6); G.nose.scale(0.8, 1.1, 1);
  G.ear = new THREE.SphereGeometry(0.025, 8, 6); G.ear.scale(0.5, 1, 0.8);
  G.mouth = new THREE.BoxGeometry(0.04, 0.007, 0.01);
  const cap = (r, l) => { const c = new THREE.CapsuleGeometry(r, l, 4, 10); c.translate(0, -l / 2 - r * 0.4, 0); return c; };
  G.uArm = cap(0.057, 0.2); G.fArm = cap(0.047, 0.19); G.hand = new THREE.SphereGeometry(0.048, 10, 8); G.hand.scale(0.8, 1.1, 0.55);
  G.thigh = cap(0.088, 0.29); G.shin = cap(0.068, 0.31);
  G.bun = new THREE.SphereGeometry(0.06, 12, 10); G.capTop = new THREE.SphereGeometry(0.133, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.45); G.capBrim = new THREE.CylinderGeometry(0.1, 0.1, 0.012, 16, 1, false, -Math.PI / 2, Math.PI); G.capBrim.scale(1, 1, 0.9);
  G.beanie = new THREE.SphereGeometry(0.135, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5); G.beanie.scale(1, 1.12, 1.05); G.lens = new THREE.BoxGeometry(0.05, 0.03, 0.01); G.gbridge = new THREE.BoxGeometry(0.11, 0.008, 0.008);
  G.hood = new THREE.TorusGeometry(0.1, 0.045, 8, 14, Math.PI); G.hood.rotateX(-0.3); G.hood.scale(1.1, 0.9, 1); G.pocket = new THREE.BoxGeometry(0.2, 0.09, 0.02);
  G.jInner = new THREE.BoxGeometry(0.08, 0.42, 0.012); G.lapel = new THREE.BoxGeometry(0.035, 0.16, 0.012); G.collar = new THREE.BoxGeometry(0.06, 0.035, 0.03); G.button = new THREE.SphereGeometry(0.008, 6, 4);
  G.shoe = new THREE.CapsuleGeometry(0.055, 0.14, 4, 8); G.shoe.rotateX(Math.PI / 2); G.shoe.scale(1, 0.75, 1);
  G.shoulder = new THREE.SphereGeometry(0.062, 10, 8);
  return G; })();
// vücut tipleri (eski karakter): [gövde en, gövde derinlik, kol, bacak, kalça, göbek, omuz]
const BODY_SH = [[1.12, 1.08, 1.2, 1.1, 1.02, 0, 1.08], [1, 1, 1, 1, 1, 0, 1], [0.84, 0.8, 0.78, 0.8, 0.88, 0, 0.92], [1.07, 1.12, 1.05, 1.06, 1.1, 1, 1], [1.3, 1.36, 1.32, 1.34, 1.32, 0.8, 1.12]];
const CGC = new Map(), cgc = (k, f) => { let g = CGC.get(k); if (!g) CGC.set(k, g = f()); return g; };
const TPM = [[0.135, 0.0], [0.15, 0.05], [0.14, 0.16], [0.15, 0.27], [0.175, 0.39], [0.185, 0.46], [0.15, 0.52], [0.06, 0.555]], TPF = [[0.14, 0.0], [0.16, 0.06], [0.13, 0.17], [0.135, 0.27], [0.16, 0.37], [0.165, 0.44], [0.14, 0.5], [0.06, 0.53]];
function torsoR(fem, y) { const P = fem ? TPF : TPM; for (let i = 0; i + 1 < P.length; i++) if (y <= P[i + 1][1]) { const t = (y - P[i][1]) / (P[i + 1][1] - P[i][1]); return P[i][0] + (P[i + 1][0] - P[i][0]) * Math.max(0, t); } return P[P.length - 1][0]; }
const ringG = (r, h, sz = 0.62) => cgc('ring' + r.toFixed(3) + '_' + h + '_' + sz, () => { const g = new THREE.CylinderGeometry(r, r, h, 16, 1, true); g.scale(1, 1, sz); return g; });
const boxG = (w, h, d) => cgc('box' + w + '_' + h + '_' + d, () => new THREE.BoxGeometry(w, h, d));
const torG = (r, t, sz = 1) => cgc('tor' + r + '_' + t + '_' + sz, () => { const g = new THREE.TorusGeometry(r, t, 6, 16); g.rotateX(Math.PI / 2); g.scale(1, 1, sz); return g; });
function curlGeo(long) { return cgc('curls' + long, () => { let sd = long ? 11 : 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647; const P = [], N = [];
  for (let i = 0; i < (long ? 150 : 80); i++) { const th = Math.acos(1 - R() * (long ? 1.7 : 1.0)), ph = R() * Math.PI * 2; let x = Math.sin(th) * Math.cos(ph) * 0.122, y = Math.cos(th) * 0.13, z = Math.sin(th) * Math.sin(ph) * 0.124;
    if (z > 0.04 && y < 0.075) continue; if (long && y < -0.02 && z > -0.02) continue; if (long && y < 0) { const k = 1 + (-y) * 0.6; x *= k; z *= k; }
    const c = new THREE.IcosahedronGeometry(0.026 + R() * 0.012, 0).toNonIndexed(); c.translate(x, y, z); P.push(...c.attributes.position.array); N.push(...c.attributes.normal.array); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; }); }
// opts: { shirt, skin, pants, hair, hairStyle(0 kısa,1 uzun,2 kel), female, height }
const shade = (c, k) => '#' + new THREE.Color(c).offsetHSL(0, 0, k).getHexString(); const shirtHatC = o => o.hatC || '#1d1f24';
function makeChar(shirt, skin = SKIN[0], opts = {}) {
  const o = Object.assign({ pants: '#283548', hair: '#2b1d14', hairStyle: 0, female: false, height: 1, top: 'tee', hat: 0, glasses: 0, shoe: '#1d1d1f', inner: '#f2f2f2' }, opts);
  const g = new THREE.Group(); const root = new THREE.Group(); g.add(root); root.scale.setScalar(o.height);
  const add = (geo, c, parent, x = 0, y = 0, z = 0, r = 0.75) => { const m = new THREE.Mesh(geo, cmat(c, r)); m.position.set(x, y, z); m.castShadow = SHADOWS; parent.add(m); return m; };
  const pivot = (parent, x, y, z = 0) => { const p = new THREE.Group(); p.position.set(x, y, z); parent.add(p); return p; };
  const body = pivot(root, 0, 0.93);              // kalça merkezi
  add(CG_.hips, o.pants, body, 0, 0.02, 0);
  const chest = pivot(body, 0, 0.0);
  add(o.female ? CG_.torsoF : CG_.torso, shirt, chest, 0, 0.0, 0);
  add(CG_.neck, skin, chest, 0, 0.58, 0);
  const head = pivot(chest, 0, 0.72);
  add(CG_.head, skin, head, 0, 0, 0, 0.6);
  add(CG_.ear, skin, head, -0.108, -0.005, 0); add(CG_.ear, skin, head, 0.108, -0.005, 0);
  add(CG_.nose, skin, head, 0, -0.012, 0.115, 0.6);
  for (const sx of [-1, 1]) { add(CG_.eye, '#f4f4f4', head, sx * 0.04, 0.018, 0.098, 0.3); add(CG_.pupil, '#1a120c', head, sx * 0.04, 0.018, 0.113, 0.2); const b = add(CG_.brow, o.hair, head, sx * 0.041, 0.05, 0.108); b.rotation.z = sx * -0.12; }
  add(CG_.mouth, '#8a4b42', head, 0, -0.058, 0.108);
  if (o.hairStyle !== 2 && !(o.hat === 2)) { const h = add(CG_.hairShort, o.hair, head, 0, 0.0, -0.008, 0.9); h.rotation.x = -0.35; if (o.hairStyle >= 4) h.scale.set(1.04, 1.04, 1.04); }
  if (o.hairStyle === 1) add(CG_.hairLong, o.hair, head, 0, -0.1, -0.012, 0.9);
  if (o.hairStyle >= 4 && !o.hat) add(curlGeo(o.hairStyle === 5), o.hair, head, 0, 0.004, -0.01, 0.95);
  if (o.hairStyle === 5 && o.hat) add(CG_.hairLong, o.hair, head, 0, -0.1, -0.012, 0.9);
  if (o.hairStyle === 3) add(CG_.bun, o.hair, head, 0, 0.06, -0.12, 0.9);
  if (o.hat === 1) { add(CG_.capTop, shirtHatC(o), head, 0, 0.02, -0.005, 0.8); const br = add(CG_.capBrim, shirtHatC(o), head, 0, 0.045, 0.1, 0.8); br.rotation.x = -0.1; }
  if (o.hat === 2) add(CG_.beanie, shirtHatC(o), head, 0, 0.025, -0.006, 0.95);
  if (o.glasses) { for (const sx of [-1, 1]) add(CG_.lens, '#0b0d10', head, sx * 0.042, 0.018, 0.118, 0.15); add(CG_.gbridge, '#0b0d10', head, 0, 0.022, 0.12, 0.3); }
  // üst giyim: tişört, kapüşonlu, ceket (içinde tişört), gömlek (yaka + düğme)
  if (o.top === 'hoodie') { add(CG_.hood, shirt, chest, 0, 0.53, -0.07, 0.95); add(CG_.pocket, shade(shirt, -0.12), chest, 0, 0.13, 0.085, 0.95); }
  if (o.top === 'jacket') { add(CG_.jInner, o.inner, chest, 0, 0.3, 0.09, 0.8); for (const sx of [-1, 1]) { const l = add(CG_.lapel, shade(shirt, -0.15), chest, sx * 0.055, 0.42, 0.095, 0.7); l.rotation.z = sx * 0.35; } }
  if (o.top === 'shirt') { for (const sx of [-1, 1]) { const l = add(CG_.collar, shirt, chest, sx * 0.04, 0.55, 0.06, 0.7); l.rotation.z = sx * 0.6; } for (let i = 0; i < 4; i++) add(CG_.button, '#e8e8e8', chest, 0, 0.45 - i * 0.1, 0.098 - (i === 0 ? 0.004 : 0), 0.4); }
  // vücut tipi + kıyafet detayları
  const B = BODY_SH[o.body | 0] || BODY_SH[1], st = clothStyle(Object.assign({}, o, { shirt })), fem = o.female, fz = y => torsoR(fem, y) * 0.62, lumS = new THREE.Color(shirt).getHSL({}).l;
  const contrast = lumS > 0.55 ? shade(shirt, -0.35) : '#f2f2f2';
  if (B[5]) add(cgc('belly2', () => { const g = new THREE.SphereGeometry(0.15, 16, 12); g.scale(0.98, 1.05, 0.8); return g; }), shirt, chest, 0, 0.17, 0.004 + 0.026 * B[5]);
  if (o.top === 'tee') { add(torG(0.058, 0.011, 0.85), shade(shirt, -0.1), chest, 0, 0.535, 0); if (st.y === 1) for (let y = 0.1; y < 0.48; y += 0.075) add(ringG(torsoR(fem, y) + 0.003, 0.032), contrast, chest, 0, y, 0);
    else if (st.y === 2) { const e = add(cgc('emb', () => new THREE.CylinderGeometry(0.04, 0.04, 0.006, 16)), contrast, chest, 0, 0.37, fz(0.37) + 0.004); e.rotation.x = Math.PI / 2; } }
  if (o.top === 'shirt') { add(boxG(0.06, 0.065, 0.006), shade(shirt, -0.08), chest, 0.075, 0.38, fz(0.38) + 0.003); if (st.y === 1) for (let y = 0.06; y < 0.5; y += 0.06) add(ringG(torsoR(fem, y) + 0.002, 0.012), shade(shirt, -0.22), chest, 0, y, 0); }
  if (o.top === 'hoodie') { for (const sx of [-1, 1]) add(cgc('str', () => new THREE.CylinderGeometry(0.005, 0.005, 0.1, 5)), '#eeeeee', chest, sx * 0.032, 0.45, fz(0.45) + 0.01); add(ringG(torsoR(fem, 0.03) + 0.004, 0.05), shade(shirt, -0.1), chest, 0, 0.03, 0); }
  if (o.top === 'jacket') { for (const sx of [-1, 1]) { add(boxG(0.007, 0.44, 0.008), '#9e9e9e', chest, sx * 0.043, 0.28, fz(0.28) + 0.006); add(boxG(0.075, 0.01, 0.012), shade(shirt, -0.18), chest, sx * 0.09, 0.16, fz(0.16) + 0.004); } }
  if (st.z !== 1) { add(ringG(0.147, 0.036, 0.69), '#2b1b10', body, 0, 0.065, 0); add(boxG(0.034, 0.028, 0.01), '#c9c9c9', body, 0, 0.065, 0.147 * 0.69 + 0.004); } else add(ringG(0.147, 0.04, 0.69), shade(o.pants, -0.08), body, 0, 0.065, 0);
  const soleC = (() => { const l = new THREE.Color(o.shoe).getHSL({}).l; return l < 0.35 ? '#ececec' : l > 0.7 ? '#cfcfcf' : '#2a1d14'; })();
  const limbs = {};
  for (const [k, sx] of [['L', -1], ['R', 1]]) {
    const sh = pivot(chest, sx * (o.female ? 0.17 : 0.19) * B[6], 0.47); add(CG_.shoulder, shirt, sh, 0, 0, 0);
    add(CG_.uArm, shirt, sh); const el = pivot(sh, 0, -0.27); add(CG_.fArm, o.top === 'tee' ? skin : shirt, el); add(CG_.hand, skin, el, 0, -0.27, 0.005);
    sh.rotation.z = sx * 0.07;
    if (o.top === 'tee') add(torG(0.058, 0.008), shade(shirt, -0.1), sh, 0, -0.245, 0); else add(torG(0.048, 0.008), shade(shirt, -0.12), el, 0, -0.225, 0);
    if (o.top === 'tee' && st.y === 1) add(ringG(0.06, 0.03, 1), contrast, sh, 0, -0.12, 0);
    const shorts = o.legs === 1;
    const hp = pivot(body, sx * 0.085 * B[4], -0.02); add(CG_.thigh, o.pants, hp); const kn = pivot(hp, 0, -0.42); add(CG_.shin, shorts ? skin : o.pants, kn); add(CG_.shoe, o.shoe, kn, 0, -0.44, 0.045, 0.5);
    add(boxG(0.106, 0.022, 0.25), soleC, kn, 0, -0.468, 0.045); add(boxG(0.035, 0.006, 0.07), new THREE.Color(o.shoe).getHSL({}).l < 0.5 ? '#e0e0e0' : '#555555', kn, 0, -0.4, 0.1);
    if (shorts) add(torG(0.09, 0.01), shade(o.pants, -0.1), hp, 0, -0.38, 0);
    if (st.z === 1) for (const dz of [-0.013, 0.013]) { add(boxG(0.006, 0.36, 0.009), '#f5f5f5', hp, sx * 0.088, -0.2, dz); if (!shorts) add(boxG(0.006, 0.32, 0.009), '#f5f5f5', kn, sx * 0.068, -0.2, dz); }
    else if (st.z === 0) { add(boxG(0.005, 0.36, 0.007), shade(o.pants, -0.15), hp, sx * 0.088, -0.2, 0); if (!shorts) { add(boxG(0.005, 0.32, 0.007), shade(o.pants, -0.15), kn, sx * 0.068, -0.2, 0); add(ringG(0.072, 0.045, 1), shade(o.pants, 0.1), kn, 0, -0.37, 0); } }
    else { add(boxG(0.005, 0.36, 0.005), shade(o.pants, 0.07), hp, 0, -0.2, 0.087); if (!shorts) add(boxG(0.005, 0.3, 0.005), shade(o.pants, 0.07), kn, 0, -0.2, 0.067); }
    limbs['a' + k] = sh; limbs['e' + k] = el; limbs['l' + k] = hp; limbs['k' + k] = kn;
  }
  g.userData.limbs = limbs; g.userData.body = body; g.userData.chest = chest; g.userData.head = head; g.userData.t = Math.random() * 10;
  g.userData.o = Object.assign({}, o, { shirt, skin, sleeve: o.sleeve ?? (o.top === 'tee' ? 1 : 2), legs: o.legs ?? 2 });
  // performans: her eklemdeki parçaları tek ağa birleştir (karakter başına ~35 yerine 11 çizim)
  for (const [k, pv] of [['b', body], ['c', chest], ['h', head], ...Object.entries(limbs)]) mergePivot(pv, k);
  addFace(g.userData, head, skin, o.hair);
  { const sc = (pv, x, z) => { const m = pv.children.find(c => c.isMesh); if (m) m.scale.set(x, 1, z); }; sc(chest, B[0], B[1]); sc(body, B[4], B[4]);
    for (const k of ['L', 'R']) { sc(limbs['a' + k], B[2], B[2]); sc(limbs['e' + k], Math.sqrt(B[2]), Math.sqrt(B[2])); sc(limbs['l' + k], B[3], B[3]); sc(limbs['k' + k], Math.sqrt(B[3]), Math.sqrt(B[3])); } }
  animChar(g, 0, 0); if (RIG.on) { if (RIG.ready) upgradeChar(g); else RIG.pend.push(g); } return g;
}
const CHM = MAT({ vertexColors: true, rough: 0.72 }), CHG = new Map();
function mergePivot(pv, key) { const ms = pv.children.filter(c => c.isMesh); if (!ms.length) return;
  for (const m of ms) m.updateMatrix(); const k = key + '|' + ms.map(m => m.geometry.uuid + m.material.color.getHexString() + m.matrix.elements.map(v => v.toFixed(3)).join(',')).join(';');
  let geo = CHG.get(k); if (!geo) { geo = mergeColored(ms.map(m => [m.geometry, '#' + m.material.color.getHexString(), m.matrix])); CHG.set(k, geo); }
  for (const m of ms) pv.remove(m); const mm = new THREE.Mesh(geo, CHM); mm.castShadow = SHADOWS; pv.add(mm); }
// rastgele ama tekrarlanabilir görünüş (NPC / diğer oyuncular)
function charLook(seedv) { const h = k => hash(seedv | 0, k * 7919); const female = h(1) < 0.45;
  return { pants: PANTS[Math.floor(h(2) * PANTS.length)], hair: HAIR[Math.floor(h(3) * HAIR.length)], hairStyle: female ? (h(4) < 0.25 ? 3 : h(4) < 0.4 ? 5 : 1) : (h(4) < 0.1 ? 2 : h(4) < 0.28 ? 4 : 0), female, body: [0, 1, 1, 1, 2, 3, 3, 4][Math.floor(h(11) * 8)], height: female ? 0.94 + h(5) * 0.06 : 0.98 + h(5) * 0.08, beard: !female && h(6) < 0.3, legs: h(7) < 0.15 ? 1 : 2, top: h(12) < 0.5 ? 'tee' : h(12) < 0.65 ? 'hoodie' : h(12) < 0.85 ? 'shirt' : 'jacket', inner: ['#f2f2f2', '#212121', '#90a4ae'][Math.floor(h(13) * 3)], seed: seedv, sleeve: h(12) < 0.5 && h(8) >= 0.35 ? 1 : 2, shoe: ['#1d1d1f', '#f2f2f2', '#6d4c41', '#37474f'][Math.floor(h(9) * 4)] }; }
// ---------- yüz: göz kırpma + konuşurken ağız (ayrı, çoğu zaman gizli küçük ağlar → ek çizim maliyeti yok) ----------
const FACEG = new Map(); let FACE_MO = null;
function addFace(U, head, skin, hair) { const k = skin + hair; let lid = FACEG.get(k);
  if (!lid) { const sg = new THREE.SphereGeometry(0.022, 10, 6); sg.scale(0.95, 0.85, 0.85); const ls = boxG(0.044, 0.0035, 0.004);
    lid = mergeColored([[sg, skin, M4(-0.04, 0.018, 0.106)], [sg, skin, M4(0.04, 0.018, 0.106)], [ls, shade(hair, -0.2), M4(-0.04, 0.012, 0.1255)], [ls, shade(hair, -0.2), M4(0.04, 0.012, 0.1255)]]); FACEG.set(k, lid); }
  if (!FACE_MO) FACE_MO = mergeColored([[boxG(0.032, 0.018, 0.01), '#2a0d0b', M4(0, 0, 0)], [boxG(0.026, 0.004, 0.004), '#eeeeee', M4(0, 0.0065, 0.004)]]);
  const L = new THREE.Mesh(lid, CHM), Mo = new THREE.Mesh(FACE_MO, CHM); Mo.position.set(0, -0.058, 0.109); L.visible = Mo.visible = false; head.add(L, Mo);
  U.face = { lid: L, mo: Mo, bk: 1 + Math.random() * 4 }; U.talk = 0; }
function stepFace(U, dt, t) { const F = U.face; if (!F) return; F.bk -= dt;
  if (F.bk < 0) F.bk = Math.random() < 0.15 ? 0.32 : 2 + Math.random() * 4.5; /* bazen çift kırpma */
  const shut = U.eyesShut || F.bk < 0.13; if (F.lid.visible !== shut) F.lid.visible = shut;
  if (U.talk > 0) { U.talk -= dt; F.mo.visible = U.talk > 0; F.mo.scale.y = 0.3 + 0.7 * Math.abs(Math.sin(t * 13) * Math.sin(t * 4.7 + 1)); U.head.rotation.x += Math.sin(t * 5.5) * 0.035; U.head.rotation.z = Math.sin(t * 3.1) * 0.03; }
  else if (F.mo.visible) F.mo.visible = false; }
function talk(ch, sec) { if (ch?.userData) ch.userData.talk = Math.max(ch.userData.talk || 0, sec); }
const charOf = id => id === net.myId ? mesh : net.others[id]?.mesh;
function stepKeeper(dt) { const k = INT?.keeper; if (k) animChar(k, 0, 0, dt); }
// PUBG tarzı ama biraz daha hızlı, yumuşak geçişli yürüme/koşma/durma/havada animasyonu
function animChar(g, phase, amt, dt = 0.016, air = false) {
  const U = g.userData, L = U.limbs; U.t += dt; const k = Math.min(1, dt * 9);
  U.a = (U.a ?? amt) + (amt - (U.a ?? amt)) * k; U.air = (U.air ?? 0) + ((air ? 1 : 0) - (U.air ?? 0)) * Math.min(1, dt * (air ? 14 : 20));
  /* durum: yerde / havada (yükseliş-düşüş) / iniş çökmesi */ if (U.wasAir && !air) U.land = Math.min(0.3, 0.14 + Math.max(0, -(U.vyL || 0)) * 0.012); U.wasAir = !!air; if (air) U.vyL = U.vy ?? 0; U.land = Math.max(0, (U.land || 0) - dt);
  const A = U.a, r = Math.max(0, Math.min(1, (A - 0.62) / 0.28)), w = Math.min(1, A / 0.5), s = Math.sin(phase), c = Math.cos(phase), t = U.t;
  const legAmp = (0.42 + 0.42 * r) * w, armAmp = (0.38 + 0.5 * r) * w;
  // bacaklar: kalça salınımı, öne giden bacakta diz bükülmesi, basışta düz
  const kneeW = 0.12 + 0.75 * r;
  let lL = -s * legAmp, lR = s * legAmp, kL = (Math.max(0, -Math.cos(phase - 0.5)) * (0.55 + 0.9 * r) + 0.05) * w, kR = (Math.max(0, Math.cos(phase - 0.5)) * (0.55 + 0.9 * r) + 0.05) * w;
  // idle: hafif ağırlık aktarma
  const idle = 1 - w; if (idle > 0) { const sh = Math.sin(t * 0.7) * 0.5 + 0.5; lL += -0.03 * idle; kL += (0.06 + sh * 0.05) * idle; kR += (0.02 + (1 - sh) * 0.04) * idle; }
  const ai = U.air, fa = Math.max(0, Math.min(1, (1.5 - (U.vy ?? 0)) / 6)); /* 0 = yükseliş, 1 = düşüş */
  lL = lL * (1 - ai) + (-0.8 + 0.45 * fa) * ai; kL = kL * (1 - ai) + (1.15 - 0.75 * fa) * ai; lR = lR * (1 - ai) + (-0.2 + 0.3 * fa) * ai; kR = kR * (1 - ai) + (0.6 - 0.3 * fa) * ai;
  const ld = U.land > 0 ? Math.sin(Math.min(1, U.land / 0.3) * Math.PI * 0.5) * (1 - ai) : 0; lL -= 0.45 * ld; lR -= 0.45 * ld; kL += 0.85 * ld; kR += 0.85 * ld;
  L.lL.rotation.set(lL, 0, -0.03); L.lR.rotation.set(lR, 0, 0.03); L.kL.rotation.x = kL; L.kR.rotation.x = kR;
  // kollar: bacaklara ters salınım, koşarken dirsek 90°
  const aa = (0.5 + 0.35 * fa) * ai, az = (0.35 + 0.45 * fa) * ai + 0.12 * ld; L.aL.rotation.set(s * armAmp * (1 - ai) - aa - 0.25 * ld, 0, -0.08 - 0.05 * r - az); L.aR.rotation.set(-s * armAmp * (1 - ai) - aa - 0.25 * ld, 0, 0.08 + 0.05 * r + az);
  const eb = -0.18 - 0.35 * w - 0.85 * r; L.eL.rotation.x = eb - Math.max(0, s) * 0.25 * w; L.eR.rotation.x = eb - Math.max(0, -s) * 0.25 * w;
  // gövde: inip kalkma, kalça dönmesi, göğüs karşı dönmesi, koşarken öne eğilme, nefes
  const breath = Math.sin(t * 1.9) * 0.008 * (1 - w * 0.7);
  U.body.position.set(Math.sin(t * 0.7) * 0.012 * idle, 0.93 - 0.035 * r * w + (Math.abs(c) * 0.04 - 0.02) * w * (0.7 + 0.5 * r) - 0.05 * ai - 0.12 * ld + breath, 0);
  U.body.rotation.set(0, s * 0.1 * w, s * 0.035 * w);
  U.chest.rotation.set(0.04 * w + 0.2 * r + breath * 3 + (0.12 - 0.1 * fa) * ai + 0.22 * ld, -s * 0.2 * w, -s * 0.02 * w);
  U.head.rotation.set(-(0.04 * w + 0.2 * r) * 0.75 + Math.sin(t * 0.37) * 0.03 * idle, s * 0.08 * w + Math.sin(t * 0.23) * 0.12 * idle, 0);
  if (U.swim && !U.rig) { const sw = Math.min(1, A / 0.3), tt = t * (2.2 + 2 * sw); // yüzme: serbest stil (ilerlerken) / su üstünde durma
    U.body.position.y = 0.93 + 0.14 * sw; U.body.rotation.set(1.3 * sw + 0.15 * (1 - sw), 0, Math.sin(tt) * 0.15 * sw);
    U.chest.rotation.set(0.05, 0, 0); U.head.rotation.set(-1.05 * sw, Math.sin(tt) * 0.35 * sw, 0);
    L.aL.rotation.set(-(tt % 6.283) * sw + Math.sin(t * 2) * 0.4 * (1 - sw), 0, -0.25 - 0.5 * (1 - sw)); L.aR.rotation.set(-((tt + 3.14) % 6.283) * sw - Math.sin(t * 2) * 0.4 * (1 - sw), 0, 0.25 + 0.5 * (1 - sw));
    L.eL.rotation.x = -0.3; L.eR.rotation.x = -0.3; const fl = Math.sin(t * 9) * 0.3 * sw + Math.sin(t * 2) * 0.3 * (1 - sw);
    L.lL.rotation.set(fl - 0.1 * (1 - sw), 0, -0.05); L.lR.rotation.set(-fl - 0.1 * (1 - sw), 0, 0.05); L.kL.rotation.x = 0.15 + 0.25 * (1 - sw); L.kR.rotation.x = 0.15 + 0.25 * (1 - sw); }
  stepFace(U, dt, t); if (U.rig) rigAnim(g, amt, air, dt);
}
// ---------- GERÇEKÇİ KARAKTERLER (Quaternius Universal Base Characters + Universal Animation Library, CC0) ----------
// Eski parçalı karakter görünmez bir "iskelet vekili" olarak kalır (oturma, düşme, nişan gibi tüm pozlar onu oynatır);
// üstüne derili (skinned) gerçekçi insan modeli takılır. Yürüme/koşma/zıplama gerçek animasyon kliplerinden gelir,
// özel pozlarda vekilin eklem açıları gerçek kemiklere aktarılır. Kıyafetler gölgelendiricide kemik bölgelerine göre boyanır.
const RIG = { on: !/[?&]eski=1/.test(location.search), /* gerçekçi karakterler varsayılan (?eski=1 ile basit olanlar) */ ready: false, pend: [], list: [], f: 0, hatY: 0, hatZ: 0 };
const RIG_MAP = [['body', 'pelvis'], ['chest', 'spine_01'], ['head', 'Head'], ['lL', 'thigh_l'], ['kL', 'calf_l'], ['lR', 'thigh_r'], ['kR', 'calf_r'], ['aL', 'upperarm_l'], ['eL', 'lowerarm_l'], ['aR', 'upperarm_r'], ['eR', 'lowerarm_r']];
const RIG_UPPER = new Set(['chest', 'head', 'aL', 'eL', 'aR', 'eR']);
const RIG_CLIPS = { idle: 'Idle_Loop', walk: 'Walk_Loop', jog: 'Jog_Fwd_Loop', run: 'Sprint_Loop', jump: 'Jump_Loop', swim: 'Swim_Fwd_Loop', swimI: 'Swim_Idle_Loop' };
const _rq = new THREE.Quaternion(), _rq2 = new THREE.Quaternion(), _rv = new THREE.Vector3(), _rv2 = new THREE.Vector3();
async function loadRig() { if (!RIG.on) return; try {
    const L = new GLTFLoader(), u = n => ASSET('chars/' + n + '.glb');
    // Claude önizlemesi .glb sunmaz: orada aynı dosyanın base64 .txt kopyası okunur
    const b64 = async n => { const t = (await (await fetch(u(n) + '.b64.txt')).text()).trim(), bin = atob(t), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return URL.createObjectURL(new Blob([a])); };
    const ld = n => new Promise((ok, no) => L.load(u(n), ok, undefined, () => b64(n).then(x => L.load(x, ok, undefined, no), no)));
    const [m, f, a1, a2, ...hs] = await Promise.all(['male', 'female', 'anim_ual1', 'anim_ual2', 'hair_simpleparted', 'hair_long', 'hair_buzzed', 'hair_buns', 'hair_buzzedfemale', 'hair_beard'].map(ld));
    const clips = {}; for (const c of [...a1.animations, ...a2.animations]) clips[c.name] = c; RIG.clips = clips;
    RIG.hair = { parted: hs[0], long: hs[1], buzz: hs[2], buns: hs[3], buzzF: hs[4], beard: hs[5] };
    RIG.base = { m: prepRigBase(m.scene), f: prepRigBase(f.scene) }; RIG.s = 1.78 / RIG.base.m.h; RIG.ready = true;
    for (const g of RIG.pend) upgradeChar(g); RIG.pend.length = 0;
  } catch (e) { console.warn('rig', e); RIG.on = false; } }
// kemik ağırlıklarından kıyafet bölgeleri: gövde, üst kol, ön kol, kalça | uyluk, baldır, ayak
const RIG_ZONE = n => /^(spine|clavicle)/.test(n) ? 0 : /^upperarm/.test(n) ? 1 : /^lowerarm/.test(n) ? 2 : n === 'pelvis' ? 3 : /^thigh/.test(n) ? 4 : /^calf/.test(n) ? 5 : /^(foot|ball)/.test(n) ? 6 : -1;
function prepRigBase(sc) { const B = { sc, meshes: [] }; sc.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(sc); B.h = box.max.y - box.min.y; B.y0 = box.min.y;
  sc.traverse(o => { if (!o.isSkinnedMesh) return; B.meshes.push(o.name); const g = o.geometry; if (g.userData.cz) return; const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count, A = new Float32Array(n * 4), Bz = new Float32Array(n * 4);
    const zone = o.skeleton.bones.map(b => RIG_ZONE(b.name));
    const gi = (A_, i, k) => k === 0 ? A_.getX(i) : k === 1 ? A_.getY(i) : k === 2 ? A_.getZ(i) : A_.getW(i);
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const z = zone[gi(si, i, k)], w = gi(sw, i, k); if (z < 0 || !w) continue; if (z < 4) A[i * 4 + z] += w; else Bz[i * 4 + z - 4] += w; }
    g.setAttribute('czA', new THREE.BufferAttribute(A, 4)); g.setAttribute('czB', new THREE.BufferAttribute(Bz, 4)); g.userData.cz = 1; });
  return B; }
const RIG_SKIN0 = new THREE.Color('#e0ac69');
// vücut tipleri: [şişmanlık, göbek, incelik, -] → kaslı (model), normal, sıska, göbekli, şişman
const BODY_V = [[0, 0, 0, 1], [0, 0, 0.55, 0], [0, 0, 1, 0], [0.25, 1, 0.2, 0], [1, 0.75, 0, 0]], BODIES = [['Kaslı', 0], ['Normal', 1], ['Sıska', 2], ['Göbekli', 3], ['Şişman', 4]];
// kıyafet stili: üst (0 tişört, 1 kapüşonlu, 2 ceket, 3 gömlek), desen, alt (0 kot, 1 eşofman, 2 kumaş), tohum
function clothStyle(o) { const hs = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
  const top = { tee: 0, hoodie: 1, jacket: 2, shirt: 3 }[o.top] ?? 0, r = hs(o.shirt + o.pants + (o.seed || '')), pc = new THREE.Color(o.pants);
  const pst = o.pst ?? (r < 0.22 ? 1 : pc.b > pc.r + 0.04 ? 0 : 2);
  return new THREE.Vector4(top, o.pat ?? (top === 0 ? (r * 7 % 1 < 0.3 ? 1 : r * 7 % 1 < 0.55 ? 2 : 0) : top === 3 ? (r * 5 % 1 < 0.4 ? 1 : 0) : 0), pst, r); }
/* kadınlarda kas yok: kaslı → normal, ayrıca daha ince (temel model kaslı) */
const bodyV = o => { const b = BODY_V[o.body | 0] || BODY_V[1]; if (!o.female) return b; const f = (o.body | 0) === 0 ? BODY_V[1] : b; return [f[0], f[1], Math.min(1.35, f[2] + 0.45), 0]; };
function rigBodyMat(src, o, skin, vm) { const m = src.clone(); const U = { uShirt: { value: new THREE.Color(o.shirt) }, uPants: { value: new THREE.Color(o.pants) }, uShoe: { value: new THREE.Color(o.shoe) }, uInner: { value: new THREE.Color(o.inner || '#f2f2f2') }, uSkin: { value: (() => { const c = new THREE.Color(skin); c.r /= RIG_SKIN0.r; c.g /= RIG_SKIN0.g; c.b /= RIG_SKIN0.b; return c; })() }, uSl: { value: o.sleeve }, uLg: { value: o.legs }, uBody: { value: new THREE.Vector4(...bodyV(o)) }, uYH: { value: new THREE.Vector2(o.y0 || 0, o.bh || 1) }, uSt: { value: clothStyle(o) }, uFem: { value: o.female ? 1 : 0 } };
  m.userData.ru = U; m.customProgramCacheKey = () => vm ? 'rigcloth3vm' : 'rigcloth3'; if (vm) m.defines = Object.assign({}, m.defines, { NOTERR: '' });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); if (vm) sh.fragmentShader = '#define VMARM\n' + sh.fragmentShader;
    sh.vertexShader = '#define RIGS ' + RIG.s.toFixed(4) + '\n' + sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 czA; attribute vec4 czB; varying vec4 vA; varying vec4 vB; varying vec3 vRp; varying vec3 vRn; uniform float uSl, uLg, uFem; uniform vec4 uBody, uSt; uniform vec2 uYH;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vA = czA; vB = czB; vRp = position; vRn = normal;
      { vec3 N = normal, P = position; float yy = (P.y - uYH.x) / uYH.y, ax = abs(P.x);
        float tor = czA.x + czA.w, uar = czA.y, far_ = czA.z, thg = czB.x, clf = czB.y;
        float fr = smoothstep(0.0, 0.6, N.z), sd = smoothstep(0.3, 0.9, abs(N.x)), skn = clamp(1.0 - tor - uar - far_ - thg - clf - czB.z, 0.0, 1.0);
        float pec = czA.x * fr * exp(-pow((yy - 0.775) / 0.04, 2.0)) * smoothstep(0.015, 0.05, ax) * (1.0 - smoothstep(0.12, 0.18, ax));
        float dlt = (uar + czA.x * 0.6) * smoothstep(0.13, 0.19, ax) * (1.0 - smoothstep(0.27, 0.36, ax)) * smoothstep(0.74, 0.8, yy);
        float wst = czA.x * exp(-pow((yy - 0.64) / 0.045, 2.0)) * (1.0 - fr * 0.5);
        float hnd = czA.x * sd * exp(-pow((yy - 0.615) / 0.03, 2.0));
        float hip = (czA.w + thg * 0.7) * sd * exp(-pow((yy - 0.52) / 0.06, 2.0));
        float nck = skn * exp(-pow((yy - 0.862) / 0.022, 2.0)) * step(ax, 0.09);
        float bel = (czA.x + czA.w * 0.6) * exp(-pow((yy - 0.56) / 0.075, 2.0)) * smoothstep(-0.15, 0.7, N.z);
        float d = uBody.x * (tor * 0.032 + uar * 0.038 + far_ * 0.014 + thg * 0.034 + clf * 0.014 + hip * 0.016 + hnd * 0.03 + nck * 0.028 + pec * 0.012)
          - uBody.z * (tor * 0.02 + uar * 0.024 + far_ * 0.012 + thg * 0.024 + clf * 0.01 + pec * 0.024 + dlt * 0.02 + wst * 0.014 + nck * 0.008)
          + uBody.w * (pec * 0.02 + dlt * 0.022 + uar * 0.01 - wst * 0.008)
          + uBody.y * (hnd * 0.03 + pec * 0.006 + nck * 0.012) - uFem * pec * 0.022 * smoothstep(0.3, 0.7, czA.x);
        transformed += N * d / RIGS + (N * 0.45 + vec3(0.0, -0.1, 0.55)) * bel * 0.17 * uBody.y / RIGS; }
      { float sm = czA.x + czA.y * step(0.5, uSl) + czA.z * step(1.5, uSl), pm = czA.w + czB.x + czB.y * step(1.5, uLg); float lz = uSt.x > 0.5 ? 0.012 : 0.004; float su = czA.y * step(0.5, uSl) / max(sm, 0.001), sf = czA.z * step(1.5, uSl) / max(sm, 0.001); /* kol inceldikçe kumaş da incelir: sabit 3 cm bileği pazudan kalın gösteriyordu */ float sth = (0.022 + lz) * (1.0 - su - sf) + (0.015 + lz * 0.75) * su + (0.006 + lz * 0.4) * sf; transformed += normal * (smoothstep(0.3, 0.7, sm) * sth + smoothstep(0.3, 0.7, pm) * (1.0 - smoothstep(0.3, 0.7, sm)) * (0.02 + czB.x * 0.006) + smoothstep(0.3, 0.7, czB.z) * 0.01) / RIGS; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uShirt, uPants, uShoe, uSkin, uInner; uniform float uSl, uLg; uniform vec4 uSt; uniform vec2 uYH; varying vec4 vA; varying vec4 vB; varying vec3 vRp; varying vec3 vRn;
      float lnA(float d, float w) { float f = fwidth(d) + 1e-5; return 1.0 - smoothstep(w, w + f, abs(d)); }
      float bx(vec2 p, vec2 a, vec2 b) { return step(a.x, p.x) * step(p.x, b.x) * step(a.y, p.y) * step(p.y, b.y); }
      float bxE(vec2 p, vec2 a, vec2 b, float w) { float i = bx(p, a, b); return i * (1.0 - bx(p, a + w, b - w)); }
      vec3 bumpN(vec3 sp, vec3 n, float h) { vec3 sx = dFdx(sp), sy = dFdy(sp), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef VMARM
        { float yy = (vRp.y - uYH.x) / uYH.y, axr = abs(vRp.x) / uYH.y; if (vA.z < 0.3 && !(axr > 0.3 && vA.y < 0.5)) discard; }
        #endif
        float lum = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); float fold = mix(1.0, clamp(0.78 + lum * 0.45, 0.75, 1.1), 0.35);
        float shR = vA.x + vA.y * step(0.5, uSl) + vA.z * step(1.5, uSl), paR = vA.w + vB.x + vB.y * step(1.5, uLg);
        float shM = smoothstep(0.42, 0.58, shR), paM = smoothstep(0.42, 0.58, paR), soM = smoothstep(0.42, 0.58, vB.z);
        vec3 P = vRp, N = normalize(vRn); float yy = (P.y - uYH.x) / uYH.y, ax = abs(P.x), fr = step(0.3, N.z), bk = step(N.z, -0.3);
        float det = clamp(1.6 - length(fwidth(P)) * 220.0, 0.0, 1.0); // uzakta ince detay söner
        float cH = 0.0, rgh = 0.6, mtl = 0.0; vec3 sc = uShirt, pc = uPants, shc = uShoe;
        float tz = vA.x, arm = vA.y + vA.z, side = smoothstep(0.55, 0.85, abs(N.x));
        // --- ÜST ---
        float st = uSt.x;
        if (st < 0.5) { if (uSt.y > 1.5) { float d = length(vec2(P.x, (yy - 0.77) * 1.8)); float em = fr * tz * (1.0 - step(0.055, d)); sc = mix(sc, mix(vec3(0.95), sc * 0.35, step(0.6, lum + dot(sc, vec3(0.33)))), em * (0.85 - 0.6 * step(0.04, d) * step(d, 0.045))); cH += em * 0.0004; }
          else if (uSt.y > 0.5) sc = mix(sc, mix(vec3(0.93), sc * 0.3, step(0.6, dot(sc, vec3(0.33)))), step(0.6, fract(P.y * 9.0)) * (tz + vA.y)); }
        else if (st < 1.5) { float pk = fr * tz * bx(vec2(ax + (yy - 0.62) * 0.5, yy), vec2(0.0, 0.615), vec2(0.13, 0.69)); sc *= 1.0 - pk * 0.12; cH += pk * 0.0012;
          float pe = fr * tz * (bxE(vec2(ax + (yy - 0.62) * 0.5, yy), vec2(-0.2, 0.615), vec2(0.13, 0.69), 0.004)); sc *= 1.0 - pe * 0.3 * det; cH -= pe * 0.0006;
          float ds = fr * tz * lnA(ax - 0.035, 0.0035) * step(0.775, yy) * step(yy, 0.85); sc = mix(sc, uInner, ds); cH += ds * 0.0015; }
        else if (st < 2.5) { float op = fr * tz * step(ax, 0.045) * step(0.6, yy); sc = mix(sc, uInner, op);
          float zp = fr * tz * lnA(ax - 0.05, 0.005) * step(0.6, yy); float th = step(0.5, fract(P.y * 260.0)); sc = mix(sc, vec3(0.55, 0.55, 0.58) * (0.75 + 0.35 * th * det), zp); mtl += zp * 0.8; rgh = mix(rgh, 0.35, zp); cH += zp * 0.0012 * (0.5 + th);
          float cp = fr * tz * lnA(yy - 0.765, 0.0018) * step(0.075, ax) * step(ax, 0.16); sc = mix(sc, vec3(0.5), cp * det); cH -= cp * 0.0005;
          float yk = bk * tz * lnA(yy - 0.795, 0.0015); sc *= 1.0 - yk * 0.3 * det; cH -= yk * 0.0006; }
        else { float pl = fr * tz * step(ax, 0.02) * step(0.6, yy); sc *= 1.0 + pl * 0.06; float pls = fr * tz * lnA(ax - 0.02, 0.0012) * step(0.6, yy); sc *= 1.0 - pls * 0.3 * det; cH -= pls * 0.0004 - pl * 0.0004;
          float yb = 0.625 + floor((yy - 0.625) / 0.045 + 0.5) * 0.045; float bt = fr * tz * (1.0 - smoothstep(0.0045, 0.006, length(vec2(P.x, (yy - yb) * uYH.y)))) * step(0.6, yy) * step(yy, 0.85); sc = mix(sc, vec3(0.92, 0.9, 0.85), bt); cH += bt * 0.0012;
          float pk = fr * tz * bxE(vec2(P.x, yy), vec2(0.05, 0.75), vec2(0.12, 0.8), 0.003); sc *= 1.0 - pk * 0.28 * det; cH -= pk * 0.0005;
          if (uSt.y > 0.5) { float cx = step(0.72, fract(P.x * 11.0)), cy = step(0.72, fract(P.y * 11.0)); sc *= 1.0 - (cx + cy) * 0.1 - cx * cy * 0.08; } }
        // tüm üstlerde: yan dikiş, kol alt dikişi, etek/kol ucu/yaka bandı
        float sd1 = (tz * side * lnA(N.z, 0.04) + arm * step(N.y, -0.4) * lnA(N.z, 0.05)) * det; sc *= 1.0 - sd1 * 0.25; cH -= sd1 * 0.0006;
        float hem = shM * (1.0 - smoothstep(0.6, 0.97, shR)); float rib = st > 0.5 && st < 1.5 ? 0.5 + 0.5 * sin((P.x + P.z) * 700.0) : 0.0;
        sc *= 1.0 - hem * (0.1 + 0.08 * rib * det); cH += hem * (0.0008 + rib * 0.0004 * det) - lnA(shR - 0.8, 0.012) * 0.0004 * det;
        // kırışıklar: bel, dirsek (uzun kol)
        cH += tz * exp(-pow((yy - 0.64) / 0.03, 2.0)) * sin(P.y * 170.0 + sin(P.x * 40.0) * 2.0) * 0.0025;
        cH += vA.y * step(1.5, uSl) * exp(-pow((ax - 0.45) / 0.035, 2.0)) * sin(ax * 190.0 + P.y * 50.0) * 0.002;
        // --- ALT ---
        float ps = uSt.z, pel = vA.w, leg = vB.x + vB.y, sOut = smoothstep(0.5, 0.8, sign(P.x) * N.x);
        if (ps > 0.5 && ps < 1.5) { float wb = pel * step(0.565, yy); pc *= 1.0 - wb * 0.08 * (0.5 + 0.5 * sin(P.x * 900.0)); cH += wb * 0.0006;
          float str = (pel + leg) * sOut * (lnA(N.z - 0.13, 0.045) + lnA(N.z + 0.13, 0.045)); pc = mix(pc, mix(vec3(0.95), pc * 0.3, step(0.7, dot(pc, vec3(0.33)))), str); rgh = 0.5; }
        else { float blt = pel * step(0.574, yy) * step(yy, 0.597); vec3 lc = vec3(0.16, 0.1, 0.06); float bkl = blt * fr * step(ax, 0.022); pc = mix(pc, lc, blt); pc = mix(pc, vec3(0.75, 0.74, 0.7), bkl); mtl += bkl; cH += blt * 0.0012 + bkl * 0.001;
          float lp = pel * step(0.565, yy) * step(yy, 0.6) * lnA(fract(atan(P.x, P.z) * 2.2) - 0.5, 0.06); pc = mix(pc, uPants * 0.9, lp * (1.0 - bkl)); cH += lp * 0.0008;
          float stc = 0.0;
          if (ps < 0.5) { // kot: fermuar kapağı, cepler, turuncu dikiş, aşınma, dokuma
            stc += pel * fr * lnA(P.x - 0.022, 0.0012) * step(0.515, yy) * step(yy, 0.574) + pel * fr * step(P.x, 0.022) * lnA(yy - 0.515 - P.x * 0.6, 0.0012);
            float pkl = pel * fr * lnA((yy - 0.574) + (ax - 0.075) * 0.55, 0.0015) * step(0.075, ax) * step(ax, 0.15); pc *= 1.0 - pkl * 0.35 * det; cH -= pkl * 0.0008;
            stc += pel * bk * bxE(vec2(ax, yy), vec2(0.035, 0.5), vec2(0.12, 0.556), 0.0025);
            stc += (leg + pel) * side * lnA(N.z - 0.08, 0.012);
            pc *= 1.0 + vB.x * fr * 0.22 * exp(-pow((yy - 0.4) / 0.08, 2.0)) + 0.05 * sin((P.y + P.x + P.z) * 900.0) * det * paM;
            pc = mix(pc, vec3(0.8, 0.55, 0.25), stc * det * 0.8); cH -= stc * 0.0003; rgh = 0.85; }
          else { // kumaş: ütü çizgisi, arka cep
            float cr = leg * fr * lnA(N.x, 0.035); pc *= 1.0 + cr * 0.06; cH += cr * 0.0012;
            float wl = pel * bk * lnA(yy - 0.55, 0.0015) * step(0.04, ax) * step(ax, 0.11); pc *= 1.0 - wl * 0.35 * det; cH -= wl * 0.0006;
            float sds = (leg + pel) * side * lnA(N.z, 0.02); pc *= 1.0 - sds * 0.22 * det; cH -= sds * 0.0005; } }
        float phm = paM * (1.0 - smoothstep(0.6, 0.97, paR)); pc *= 1.0 - phm * 0.1; cH += phm * 0.0008;
        float kn = vB.y + vB.x; cH += kn * step(1.5, uLg) * (exp(-pow((yy - 0.3) / 0.025, 2.0)) + exp(-pow((yy - 0.085) / 0.02, 2.0)) * 1.3) * sin(P.y * 210.0 + sin(P.x * 70.0) * 2.0) * 0.0022;
        // --- AYAKKABI ---
        float lumS = dot(uShoe, vec3(0.33)); float sole = step(yy, 0.014); shc = mix(shc, lumS < 0.35 ? vec3(0.92) : lumS > 0.7 ? vec3(0.82) : vec3(0.15, 0.1, 0.07), sole); cH += sole * 0.0015;
        float lace = vB.z * step(0.3, N.y) * step(0.15, N.z) * step(0.03, yy) * step(yy, 0.062) * lnA(fract(P.z * 60.0) - 0.5, 0.12); shc = mix(shc, lumS < 0.5 ? vec3(0.85) : shc * 0.6, lace * det); cH += lace * 0.0008;
        float tcap = vB.z * lnA(P.z - 0.085, 0.0015) * step(yy, 0.05); shc *= 1.0 - tcap * 0.3 * det;
        cH *= max(shM, max(paM, soM)) * (0.3 + 0.7 * det);
        cH += (shM + paM) * det * 0.00012 * sin(P.x * 1300.0) * sin(P.y * 1300.0 + P.z * 900.0);
        vec3 c = diffuseColor.rgb * uSkin; c = mix(c, sc * fold, shM); c = mix(c, pc * fold * 0.95, paM); c = mix(c, shc * (0.7 + lum * 0.6), soM);
        diffuseColor.rgb = c;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.52, mix(0.92, rgh, step(rgh, 0.89)), max(max(shM, paM), soM * 0.6));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = max(metalnessFactor, mtl * 0.85);')
      .replace('#include <normal_fragment_maps>', 'vec3 gN0 = normalize(vNormal);\n#include <normal_fragment_maps>\nnormal = bumpN(-vViewPosition, normalize(mix(normal, gN0 * faceDirection, max(max(shM, paM), soM) * 0.8)), cH);'); };
  return m; }
// kıvırcık saç: hacim (dışa şişirme) + yüzeyde küçük bukleler (normal bozma + aralarda gölge)
function curlyMat(color) { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85 }); m.customProgramCacheKey = () => 'curly';
  m.onBeforeCompile = sh => { sh.vertexShader = '#define RIGS ' + RIG.s.toFixed(4) + '\nvarying vec3 vCp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCp = transformed * RIGS; transformed += objectNormal * (0.026 + 0.008 * sin(vCp.x * 210.0) * sin(vCp.y * 190.0 + 1.3) * sin(vCp.z * 230.0)) / RIGS;');
    sh.fragmentShader = 'varying vec3 vCp;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nvec3 cq = vCp * 140.0; vec3 cb = vec3(sin(cq.x) * cos(cq.y * 1.3), sin(cq.y + 1.7) * cos(cq.z * 1.1), sin(cq.z * 0.9 + 0.4) * cos(cq.x * 1.2)); normal = normalize(normal + cb * 0.55);')
      .replace('#include <map_fragment>', '#include <map_fragment>\n{ vec3 cq2 = vCp * 140.0; float cv = sin(cq2.x) * sin(cq2.y * 1.3 + 0.6) * sin(cq2.z * 1.1); diffuseColor.rgb *= 0.72 + 0.32 * smoothstep(-0.6, 0.7, cv); }'); };
  return m; }
function rigHair(ch, key, color, bones, curly) { const src = RIG.hair[key]; if (!src) return; src.scene.traverse(o => { if (!o.isSkinnedMesh) return;
    const sm = new THREE.SkinnedMesh(o.geometry, curly ? curlyMat(color) : new THREE.MeshStandardMaterial({ color, roughness: 0.75 })); sm.castShadow = SHADOWS; sm.frustumCulled = false;
    sm.bind(new THREE.Skeleton(o.skeleton.bones.map(b => bones[b.name]), o.skeleton.boneInverses), o.bindMatrix); ch.add(sm); }); }
function upgradeChar(g) { const U = g.userData, o = U.o; if (!o || U.rig) return; const base = RIG.base[o.female ? 'f' : 'm']; o.y0 = base.y0; o.bh = base.h;
  const sc = SkeletonUtils.clone(base.sc), s = 1.78 / base.h; sc.scale.setScalar(s); sc.position.y = -base.y0 * s + 0.06; /* ayak bileği yerden ~2 cm'deydi, ayakkabı zemine gömülüyordu */
  const bones = {}; sc.traverse(b => { if (b.isBone) bones[b.name] = b; });
  sc.traverse(m => { if (!m.isSkinnedMesh) return; m.castShadow = SHADOWS; m.receiveShadow = false; m.frustumCulled = false;
    if (/Superhero|Retopology/.test(m.name) || m.material.name?.startsWith('MI_Superhero')) m.material = rigBodyMat(m.material, o, o.skin);
    else if (/Hair/.test(m.material.name || '')) { m.material = m.material.clone(); m.material.color.set(o.hair).multiplyScalar(1.6); } });
  const hk = o.hairStyle === 2 ? null : o.hairStyle === 1 || o.hairStyle === 5 ? 'long' : o.hairStyle === 3 ? 'buns' : o.hairStyle === 4 ? 'parted' : o.female ? 'buzzF' : 'parted';
  if (hk && !(o.hat === 2)) rigHair(sc, hk, o.hair, bones, o.hairStyle === 4 || o.hairStyle === 5); if (!o.female && o.beard) rigHair(sc, 'beard', o.hair, bones);
  const root = g.children[0]; root.add(sc);
  // eski parçalar artık sadece iskelet vekili
  g.traverse(m => { if (m.isMesh && m.material === CHM) m.visible = false; });
  const bind = {}; for (const k in bones) bind[k] = bones[k].quaternion.clone(); /* bağ (dik) pozu: duruşta bacak/gövde buna çekilir */
  const mix = new THREE.AnimationMixer(sc), act = {}; for (const [k, n] of Object.entries(RIG_CLIPS)) { if (!RIG.clips[n]) continue; const a = mix.clipAction(RIG.clips[n]); a.play(); a.setEffectiveWeight(k === 'idle' ? 1 : 0); act[k] = a; }
  act.idle.time = Math.random() * 3; act.walk.time = Math.random(); mix.update(0);
  const R = U.rig = { sc, bones, bind, mix, act, w: { idle: 1, walk: 0, jog: 0, run: 0, jump: 0, swim: 0, swimI: 0 }, ref: null, af: -1 };
  // şapka / gözlük: kafa kemiğine bağlı, karakter yönünde duran tutucu
  if (o.hat || o.glasses) { const h = new THREE.Group(); bones.Head.add(h); R.hatH = h; }
  R.fing = Object.values(bones).filter(b => /^(index|middle|ring|pinky|thumb)_0[123]_/.test(b.name)); R.ph = Math.random() * 20;
  R.inL = true; RIG.list.push(g); rigRef(g); R.fist = {}; for (const b of R.fing) R.fist[b.name] = b.quaternion.clone(); rigRelax(g); }
/* rahat duruş hedefi (bir kez): bağ pozundan kollar yanlara iner, dirsek hafif kırık; avuç uyluğa bakar */
function rigRelax(g) { const R = g.userData.rig, B = R.bones, ox = g.position.clone(), oq = g.quaternion.clone(); g.position.set(0, 0, 0); g.quaternion.identity();
  const sv = {}; for (const k in B) { sv[k] = B[k].quaternion.clone(); B[k].quaternion.copy(R.bind[k]); } g.updateMatrixWorld(true);
  const wp = n => B[n].getWorldPosition(new THREE.Vector3()), rel = {};
  const rot = (n, from, to) => { const b = B[n], qw = new THREE.Quaternion().setFromUnitVectors(from, to), pw = b.parent.getWorldQuaternion(new THREE.Quaternion()), bw = b.getWorldQuaternion(new THREE.Quaternion()); b.quaternion.copy(pw.invert().multiply(qw.multiply(bw))); g.updateMatrixWorld(true); };
  for (const s of ['l', 'r']) { if (!B['upperarm_' + s] || !B['hand_' + s]) continue; const p0 = wp('upperarm_' + s), sx = Math.sign(p0.x) || (s === 'l' ? 1 : -1);
    rot('upperarm_' + s, wp('lowerarm_' + s).sub(p0).normalize(), new THREE.Vector3(sx * 0.16, -1, 0.03).normalize());
    const fd = wp('hand_' + s).sub(wp('lowerarm_' + s)).normalize(); rot('lowerarm_' + s, fd, fd.clone().add(new THREE.Vector3(-sx * 0.04, 0, 0.2)).normalize());
    for (const n of ['clavicle_', 'upperarm_', 'lowerarm_', 'hand_']) if (B[n + s]) rel[n + s] = B[n + s].quaternion.clone(); }
  for (const k in B) B[k].quaternion.copy(sv[k]); g.position.copy(ox); g.quaternion.copy(oq); g.updateMatrixWorld(true); R.rel = rel; }
function rigAccessories(o) { const h = new THREE.Group(), add = (geo, c, x, y, z, r = 0.8) => { const m = new THREE.Mesh(geo, cmat(c, r)); m.position.set(x, y, z); m.castShadow = SHADOWS; h.add(m); return m; };
  if (o.hat === 1) { add(CG_.capTop, shirtHatC(o), 0, 0.02, -0.005); const br = add(CG_.capBrim, shirtHatC(o), 0, 0.045, 0.1); br.rotation.x = -0.1; }
  if (o.hat === 2) add(CG_.beanie, shirtHatC(o), 0, 0.025, -0.006, 0.95);
  if (o.glasses) { for (const sx of [-1, 1]) add(CG_.lens, '#0b0d10', sx * 0.042, 0.018, 0.118, 0.15); add(CG_.gbridge, '#0b0d10', 0, 0.022, 0.12, 0.3); }
  return h; }
// referans: vekil dik dururken (animChar 0) ile idle klibinin ilk karesi arasındaki ofsetler
function rigRef(g) { const U = g.userData, R = U.rig; const saved = R.act.idle.time; R.act.idle.time = 0; R.mix.update(0);
  const ox = g.position.clone(), oq = g.quaternion.clone(), ov = g.visible; g.position.set(0, 0, 0); g.quaternion.identity();
  const L = U.limbs; for (const k in L) L[k].rotation.set(0, 0, 0); L.aL.rotation.z = -0.08; L.aR.rotation.z = 0.08; U.body.position.set(0, 0.93, 0); U.body.rotation.set(0, 0, 0); U.chest.rotation.set(0, 0, 0); U.head.rotation.set(0, 0, 0);
  g.updateMatrixWorld(true); R.ref = {}; R.loc = {};
  for (const b of Object.values(R.bones)) R.loc[b.name] = [b.position.clone(), b.quaternion.clone()];
  for (const [pk, bn] of RIG_MAP) { const p = pk in L ? L[pk] : U[pk], b = R.bones[bn]; const pq = p.getWorldQuaternion(new THREE.Quaternion()), bq = b.getWorldQuaternion(new THREE.Quaternion()); R.ref[pk] = pq.invert().multiply(bq); }
  R.pelOff = R.bones.pelvis.getWorldPosition(new THREE.Vector3()).sub(U.body.getWorldPosition(new THREE.Vector3()));
  if (R.hatH) { const hq = R.bones.Head.getWorldQuaternion(new THREE.Quaternion()).invert(); R.hatH.quaternion.copy(hq); const hp = U.head.getWorldPosition(new THREE.Vector3()); R.hatH.position.copy(R.bones.Head.worldToLocal(hp));
    R.hatH.scale.setScalar(1 / R.sc.scale.x); R.hatH.position.add(_rv.set(0, RIG.hatY, RIG.hatZ).applyQuaternion(R.hatH.quaternion).divideScalar(R.sc.scale.x)); R.hatH.add(rigAccessories(U.o)); }
  g.position.copy(ox); g.quaternion.copy(oq); g.visible = ov; R.act.idle.time = saved; R.mix.update(0); animChar(g, 0, 0); }
// her karede: o karede canlanan karakterleri gerçek kemiklere uygula
/* yürüyüş: gerçek hıza göre yürü / koş / depar karışımı, klip hızı ayak kaymayacak şekilde hıza bağlı (RIG_V: klibin kendi m/sn hızı) */
const RIG_V = { walk: 1.25, jog: 3.4, run: 5.6 };
function rigAnim(g, amt, air, dt = 0.016) { const R = g.userData.rig; if (!R) return; R.af = RIG.f; const A = R.act, p = g.position;
  if (R.lp) { const d = Math.hypot(p.x - R.lp[0], p.z - R.lp[1]) / Math.max(dt, 1e-3); R.sp += ((d > 25 ? R.sp : d) - R.sp) * Math.min(1, dt * 7); } else R.sp = 0; R.lp = [p.x, p.z];
  let t;
  if (g.userData.swim) t = { swim: amt > 0.25 ? 1 : 0, swimI: amt > 0.25 ? 0 : 1 };
  else if (air) t = { jump: 1 };
  else if (amt <= 0.06 && R.sp < 0.35) t = { idle: 1 };
  else { const v = R.sp > 0.35 ? R.sp : amt > 0.8 ? 8 : amt > 0.45 ? 4 : 1.3;
    const wW = Math.max(0, Math.min(1, (3.1 - v) / 0.9)), wR = A.run ? Math.max(0, Math.min(1, (v - 5.2) / 1.6)) : 0, wJ = Math.max(0, 1 - wW - wR);
    t = { walk: wW, jog: A.jog ? wJ : 0, run: wR + (A.jog ? 0 : wJ) };
    if (A.walk) A.walk.timeScale = Math.max(0.6, Math.min(1.9, v / RIG_V.walk)); if (A.jog) A.jog.timeScale = Math.max(0.7, Math.min(1.6, v / RIG_V.jog)); if (A.run) A.run.timeScale = Math.max(0.8, Math.min(1.7, v / RIG_V.run)); }
  for (const k in A) if (!(k in t)) t[k] = 0; R.tw = t; if (!R.inL) { R.inL = true; RIG.list.push(g); } }
function rigPx(g, upper) { const R = g.userData.rig; if (!R) return; R.px = RIG.f; R.pxU = upper ? 1 : 0; if (!R.inL) { R.inL = true; RIG.list.push(g); } }
/* karakter mesafe kademesi: uzakta (birkaç piksel) karakter hiç çizilmez ve canlandırılmaz, orta mesafede göz/kaş çizilmez. Gizleme kamera katmanıyla: oyunun visible mantığına dokunmaz */
const RIG_FAR = (LOW ? 55 : 110) ** 2, RIG_EYE = 25 * 25, LOD_HIDE = 5;
function rigLod(g, U) { g.updateWorldMatrix(true, false); /* iskelet donukken de konum güncel kalsın (yalnız kök, kemikler değil) */ const e = g.matrixWorld.elements, d2 = (e[12] - camera.position.x) ** 2 + (e[14] - camera.position.z) ** 2, lv = d2 > RIG_FAR ? 2 : d2 > RIG_EYE ? 1 : 0; if (U.lod === lv) return lv; U.lod = lv; U.lodFreeze = lv === 2; /* uzak karakterin kemik matrisleri hesaplanmaz */
  g.traverse(m => { if (m.isMesh) m.layers.set(lv === 2 || (lv === 1 && /^Eye/.test(m.name)) ? LOD_HIDE : 0); }); return lv; }
function stepRigs(dt) { const fr = RIG.f; for (let i = RIG.list.length - 1; i >= 0; i--) { const g = RIG.list[i], U = g.userData, R = U.rig;
    if (!g.parent) { RIG.list.splice(i, 1); R.inL = false; continue; } if (rigLod(g, U) === 2 || !g.visible) continue;
    // görünmeyen/uzaktaki karakterleri seyrek güncelle
    let vis = true; for (let p = g.parent; p; p = p.parent) if (!p.visible) { vis = false; break; } if (!vis) continue;
    const d2 = g.parent === scene ? (g.position.x - camera.position.x) ** 2 + (g.position.z - camera.position.z) ** 2 : 0; if (d2 > 90 * 90 && (fr + (i & 3)) % 4) continue; const ddt = d2 > 90 * 90 ? dt * 4 : dt;
    const pxOn = R.px >= fr - 1, B = U.body, full = pxOn && !R.pxU || Math.abs(B.rotation.x) + Math.abs(B.rotation.z) > 0.2 || B.position.y < 0.8;
    if (!full && R.af < fr - 1) continue;
    if (!full) { const k = Math.min(1, ddt * 8); for (const n in R.act) { const tw = (R.tw || {})[n] || 0; R.w[n] += (tw - R.w[n]) * k; R.act[n].setEffectiveWeight(R.w[n]); } R.mix.update(ddt); if (!pxOn && !U.swim) rigArms(g, R); }
    if (full || pxOn) rigApply(g, full ? null : RIG_UPPER); } }
/* kollar gövdeye daha yakın (klipteki "kaslı adam" açık kol duruşu yerine dik ve doğal), yürürken biraz daha az */
const _raq = new THREE.Quaternion(), _raq2 = new THREE.Quaternion(), _rax = new THREE.Vector3();
const RIG_STAND = [['pelvis', 0.7], ['spine_01', 0.6], ['spine_02', 0.6], ['spine_03', 0.6], ['neck_01', 0.5], ['thigh_l', 0.9], ['thigh_r', 0.9], ['calf_l', 0.95], ['calf_r', 0.95], ['foot_l', 0.9], ['foot_r', 0.9], ['ball_l', 0.9], ['ball_r', 0.9]];
function rigArms(g, R) { const w = R.w || {}, wi = w.idle || 0, wm = Math.min(1, wi + (w.walk || 0) + (w.jog || 0) * 0.5);
  /* klipteki dizleri kırık "dövüş" duruşu yerine dik duruş: bacaklar ve gövde bağ pozuna (düz) çekilir */
  if (wi > 0.01 && R.bind) for (const [n, f] of RIG_STAND) { const b = R.bones[n], q = R.bind[n]; if (b && q) b.quaternion.slerp(q, wi * f); }
  /* kollar yanlarda serbest (rigRelax), eller yumruk değil hafif kıvrık; klipten küçük bir nefes/salınım payı kalır */
  if (wi > 0.01 && R.rel) { const t = RIG.t + R.ph, br = Math.sin(t * 1.55) * 0.05; for (const n in R.rel) R.bones[n].quaternion.slerp(R.rel[n], wi * (n.startsWith('clav') ? 0.85 : 0.9 + br)); }
  if (wm > 0.01 && R.fing) for (const b of R.fing) b.quaternion.slerp(R.bind[b.name], wm * 0.62);
  const k = (w.walk || 0) * 0.13 + (w.jog || 0) * 0.08; if (k < 0.01) return; g.updateMatrixWorld(true);
  _rax.set(0, 0, 1).applyQuaternion(g.getWorldQuaternion(_raq));
  for (const [n, sg] of [['upperarm_l', -1], ['upperarm_r', 1]]) { const b = R.bones[n]; if (!b) continue; b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_raq2);
    _raq.setFromAxisAngle(_rax, sg * k); b.quaternion.premultiply(_raq2.clone().invert().multiply(_raq).multiply(_raq2)); b.updateMatrixWorld(true); } }
function rigApply(g, only) { const U = g.userData, R = U.rig, L = U.limbs; g.updateMatrixWorld(true); const ik = only && U.w && U.guns?.[U.w]?.visible && R.fist;
  if (!only) for (const b of Object.values(R.bones)) { const l = R.loc[b.name]; b.position.copy(l[0]); b.quaternion.copy(l[1]); }
  for (const [pk, bn] of RIG_MAP) { if (only && !only.has(pk)) continue; if (ik && (pk[0] === 'a' || pk[0] === 'e') && (pk[1] === 'R' || !ONE_H(U.w))) continue; const p = pk in L ? L[pk] : U[pk], b = R.bones[bn];
    p.getWorldQuaternion(_rq).multiply(R.ref[pk]); b.parent.updateWorldMatrix(true, false); b.parent.getWorldQuaternion(_rq2); b.quaternion.copy(_rq2.invert().multiply(_rq));
    if (pk === 'body') { U.body.getWorldPosition(_rv).add(_rv2.copy(R.pelOff).applyQuaternion(U.body.getWorldQuaternion(_rq2))); b.position.copy(b.parent.worldToLocal(_rv)); }
    b.updateMatrixWorld(true); }
  if (ik) rigAimIK(R, g.getWorldQuaternion(new THREE.Quaternion()), U.guns[U.w], U.w); }
/* iki kemik IK (gerçek iskelet): omuz -> dirsek (pole yönünde) -> bilek hedefi; sonra el silaha göre döner, parmaklar kavrar */
const _ia = new THREE.Vector3(), _ib = new THREE.Vector3(), _ic = new THREE.Vector3(), _id = new THREE.Vector3(), _ie = new THREE.Vector3(), _iq = new THREE.Quaternion(), _iq2 = new THREE.Quaternion(), _iq3 = new THREE.Quaternion();
function rotW(b, qw) { b.parent.getWorldQuaternion(_iq2); b.getWorldQuaternion(_iq3); b.quaternion.copy(_iq2.invert().multiply(qw.multiply(_iq3))); b.updateMatrixWorld(true); }
function aimBone(b, child, to) { const P = b.getWorldPosition(_ia), f = child.getWorldPosition(_ib).sub(P).normalize(), t = _ic.copy(to).sub(P).normalize(); rotW(b, _iq.setFromUnitVectors(f, t)); }
function rigIK2(B, s, T, pole) { const up = B['upperarm_' + s], lo = B['lowerarm_' + s], h = B['hand_' + s]; if (!up || !lo || !h) return;
  const S = up.getWorldPosition(new THREE.Vector3()), la = S.distanceTo(lo.getWorldPosition(_ia)), lb = lo.getWorldPosition(_ia).distanceTo(h.getWorldPosition(_ib));
  const dir = _id.copy(T).sub(S); let d = dir.length(); dir.multiplyScalar(1 / (d || 1)); d = Math.max(0.05, Math.min(d, (la + lb) * 0.999));
  const ca = (la * la + d * d - lb * lb) / (2 * la * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca)), pv = _ie.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
  const E = S.clone().addScaledVector(dir, la * ca).addScaledVector(pv, la * sa), W = S.clone().addScaledVector(dir, d);
  aimBone(up, lo, E); aimBone(lo, h, W); }
function rigHand(B, s, D, A) { const h = B['hand_' + s], mi = B['middle_01_' + s], ix = B['index_01_' + s], pk = B['pinky_01_' + s]; if (!h || !mi || !ix || !pk) return;
  const hp = h.getWorldPosition(new THREE.Vector3()); rotW(h, _iq.setFromUnitVectors(mi.getWorldPosition(_ia).sub(hp).normalize(), D));
  const ac = ix.getWorldPosition(_ia).sub(pk.getWorldPosition(_ib)); ac.addScaledVector(D, -ac.dot(D)).normalize(); const at = _ic.copy(A).addScaledVector(D, -A.dot(D)).normalize();
  if (ac.lengthSq() > 0.5 && at.lengthSq() > 0.5) rotW(h, _iq.setFromUnitVectors(ac, at)); }
const _gF = new THREE.Vector3(), _gU = new THREE.Vector3(), _gL = new THREE.Vector3(), _gq = new THREE.Quaternion(), _gp = new THREE.Vector3(), _gp2 = new THREE.Vector3();
/* kabza / el kundağı noktaları silah modelinin kendi ekseninde (namlu +z, sol +x) */
const GUN_HOLD = { 1: { R: [0, -0.075, 0.1], L: [0, -0.03, 0.47] }, 2: { R: [0, -0.05, -0.07], L: [0, -0.04, 0.36] }, 3: { R: [0, -0.06, -0.03], L: [0.03, -0.075, -0.035] } };
function rigAimIK(R, gq, gm, w, lT, pr = [-0.75, -1, -0.25], pl = [0.7, -1, -0.05]) { const B = R.bones, H = GUN_HOLD[w]; gm.updateMatrixWorld(true); gm.getWorldQuaternion(_gq);
  _gF.set(0, 0, 1).applyQuaternion(_gq); _gU.set(0, 1, 0).applyQuaternion(_gq); _gL.set(1, 0, 0).applyQuaternion(_gq);
  const poleR = new THREE.Vector3(...pr).applyQuaternion(gq), poleL = new THREE.Vector3(...pl).applyQuaternion(gq);
  const DR = new THREE.Vector3().addScaledVector(_gF, 0.75).addScaledVector(_gU, -0.6).addScaledVector(_gL, 0.15).normalize(), AR = new THREE.Vector3().addScaledVector(_gU, 0.85).addScaledVector(_gF, 0.3);
  const DL = lT && w !== 3 ? new THREE.Vector3().addScaledVector(_gL, -0.6).addScaledVector(_gU, 0.62).addScaledVector(_gF, 0.25).normalize() /* FPS: el önkundağın altından sarar */ : w === 3 ? new THREE.Vector3().addScaledVector(_gF, 0.5).addScaledVector(_gU, -0.55).addScaledVector(_gL, -0.55).normalize() : new THREE.Vector3().addScaledVector(_gF, 0.65).addScaledVector(_gU, 0.45).addScaledVector(_gL, -0.45).normalize();
  const AL = w === 3 ? new THREE.Vector3().addScaledVector(_gU, 0.7).addScaledVector(_gF, 0.4) : _gF.clone();
  for (const [s, k, D, A, pole] of [['r', 'R', DR, AR, poleR], ['l', 'L', DL, AL, poleL]]) { if (!B['middle_01_' + s] || (s === 'l' && ONE_H(w) && !lT)) continue;
    const pl = B['hand_' + s].getWorldPosition(_gp).distanceTo(B['middle_01_' + s].getWorldPosition(_gp2)) * 0.85;
    const T = (k === 'L' && lT ? _gp.copy(lT) : gm.localToWorld(_gp.set(...H[k]))).addScaledVector(D, -pl); rigIK2(B, s, T.clone(), pole); rigHand(B, s, D, A); }
  for (const b of R.fing) { const f = R.fist[b.name]; if (f && (b.name.endsWith('_r') || !ONE_H(w) || lT)) b.quaternion.copy(b.name.endsWith('_r') ? f : _iq.copy(R.bind[b.name]).slerp(f, 0.8)); } }
loadRig();
function nameTag(text) { const s = labelSprite(text, '#fff'); s.scale.set(0.18, 0.034, 1); s.position.y = 2.4; return s; }

// ---------- arabalar ----------
const CAR_COLS = ['#d32f2f', '#1976d2', '#fafafa', '#212121', '#9e9e9e', '#fbc02d', '#388e3c', '#5d4037', '#f57c00', '#7b1fa2'];
const cars = [];
// birleştirilmiş, renkli geometri: [[geo, renk, matris?], ...]
function mergeColored(list) { const P = [], N = [], C = [];
  for (const [g0, color, m] of list) { const g1 = g0.index ? g0.toNonIndexed() : g0.clone(); if (m) g1.applyMatrix4(m); const p = g1.attributes.position.array, n = g1.attributes.normal.array; const c = col(color);
    for (let i = 0; i < p.length; i += 3) { P.push(p[i], p[i + 1], p[i + 2]); N.push(n[i], n[i + 1], n[i + 2]); C.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; }
const M4 = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
const sideExtrude = (shape, width, bevel) => { const g = new THREE.ExtrudeGeometry(shape, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.9, bevelSegments: 3, curveSegments: 10 }); g.rotateY(-Math.PI / 2); g.translate((width - bevel * 2) / 2, 0, 0); g.computeVertexNormals(); return g; };
// ---------- araba modelleri (Türkiye'de en çok görülenler + galeri arabaları) ----------
// profil: f/r ön-arka uç, y0 alt, hood kaput, belt bel çizgisi, tail bagaj, zA..zD cam (ön cam altı, tavan önü, tavan arkası, arka cam altı), h tavan, wR teker, W genişlik
// w: trafikte çıkma ağırlığı (0 = sadece galeride), st: model detayı (far/ızgara/stop), rim: jant stili
const CAR_SPECS = {
  sedan:   { f: 2.27, r: -2.26, y0: 0.34, hood: 0.86, belt: 0.99, tail: 1.02, zA: 0.98, zB: 0.12, zC: -0.95, zD: -1.62, h: 1.48, wR: 0.33, W: 1.79, vmax: 38, acc: 10, cam: 9, w: 30, st: 'egea', rim: 'std', ad: 'Fiat Egea', cols: ['#f4f4f4', '#f4f4f4', '#9ea3a8', '#2b2d30', '#7d1d1d', '#1e3f73', '#c9cbcd'] },
  corolla: { f: 2.33, r: -2.3, y0: 0.32, hood: 0.83, belt: 0.96, tail: 1.0, zA: 1.05, zB: 0.08, zC: -1.02, zD: -1.74, h: 1.43, wR: 0.34, W: 1.78, vmax: 40, acc: 10.5, cam: 9, w: 22, st: 'toyota', rim: 'std', ad: 'Toyota Corolla', cols: ['#f4f4f4', '#f4f4f4', '#b8bcc0', '#1d1f22', '#6e7378', '#8a1c1c', '#1d2f55'] },
  hatch:   { f: 2.03, r: -2.02, y0: 0.32, hood: 0.83, belt: 0.95, tail: 1.0, zA: 0.9, zB: 0.08, zC: -1.42, zD: -1.86, h: 1.44, wR: 0.33, W: 1.79, vmax: 37, acc: 10, cam: 8.5, w: 16, st: 'clio', rim: 'std', ad: 'Renault Clio', cols: ['#f4f4f4', '#c0392b', '#2471a3', '#2b2d30', '#9ea3a8', '#e67e22'] },
  suv:     { f: 2.35, r: -2.34, y0: 0.42, hood: 0.96, belt: 1.06, tail: 1.06, zA: 0.95, zB: 0.02, zC: -1.15, zD: -2.1, h: 1.5, wR: 0.37, W: 1.85, vmax: 41, acc: 11.5, cam: 9.5, w: 12, st: 'p408', rim: 'blk', ad: 'Peugeot 408', cols: ['#4a4f55', '#f4f4f4', '#1d1f22', '#2f6b48', '#8a1c1c', '#5b6b78'] },
  taxi:    { f: 2.27, r: -2.26, y0: 0.34, hood: 0.86, belt: 0.99, tail: 1.02, zA: 0.98, zB: 0.12, zC: -0.95, zD: -1.62, h: 1.48, wR: 0.33, W: 1.79, vmax: 38, acc: 10, cam: 9, w: 9, st: 'egea', rim: 'cap', sign: 1, color: '#f2c200', ad: 'Taksi (Egea)' },
  minibus: { f: 2.95, r: -2.9, y0: 0.42, hood: 1.05, belt: 1.32, tail: 1.32, zA: 2.4, zB: 1.85, zC: -2.82, zD: -2.88, h: 2.4, band: 0.32, wR: 0.36, W: 2.0, vmax: 28, acc: 7, cam: 11, w: 5, wf: 2.0, wr: -1.95, st: 'van', rim: 'cap', ad: 'Dolmuş', cols: ['#f5f5f5', '#1f8fd0', '#f2c200'] },
  pickup:  { f: 2.6, r: -2.55, y0: 0.52, hood: 1.08, belt: 1.15, tail: 1.15, zA: 1.12, zB: 0.6, zC: -0.45, zD: -0.55, h: 1.84, wR: 0.4, W: 1.86, vmax: 35, acc: 9, cam: 10, w: 4, bed: 1, st: 'truck', rim: 'std', ad: 'Toyota Hilux', cols: ['#f4f4f4', '#2b2d30', '#9ea3a8', '#7d1d1d', '#3b4a3a'] },
  punto:   { f: 2.0, r: -2.03, y0: 0.32, hood: 0.84, belt: 0.98, tail: 1.02, zA: 0.92, zB: 0.12, zC: -1.45, zD: -1.85, h: 1.49, wR: 0.31, W: 1.69, vmax: 33, acc: 8.5, cam: 8.5, w: 0, st: 'punto', rim: 'std', ad: 'Fiat Punto Evo', cols: ['#c0392b', '#f4f4f4', '#2b2d30', '#9ea3a8', '#1e3f73'] },
  xc90:    { f: 2.47, r: -2.48, y0: 0.52, hood: 1.12, belt: 1.24, tail: 1.24, zA: 1.12, zB: 0.3, zC: -2.05, zD: -2.3, h: 1.78, wR: 0.42, W: 1.96, vmax: 44, acc: 12, cam: 10, w: 0, st: 'xc90', rim: 'dia', seat: '#bfae92', ad: 'Volvo XC90', cols: ['#121315', '#f4f4f4', '#7d8288', '#1d2f55', '#5b4a3a'] },
  cla:     { f: 2.36, r: -2.33, y0: 0.3, hood: 0.8, belt: 0.93, tail: 0.98, zA: 0.98, zB: -0.02, zC: -0.68, zD: -1.68, h: 1.41, wR: 0.36, W: 1.83, vmax: 50, acc: 14, cam: 9, w: 0, st: 'cla', rim: 'amg', seat: '#1a1a1c', ad: 'Mercedes CLA 200 2024', cols: ['#6b6e72'] },
  moto:    { f: 1.05, r: -1.05, y0: 0.3, hood: 0.9, belt: 1.0, tail: 1.0, zA: 0.5, zB: 0, zC: -0.5, zD: -0.9, h: 1.3, wR: 0.31, W: 0.82, wf: 0.72, wr: -0.72, vmax: 44, acc: 13, cam: 6.5, w: 0, moto: 1, st: 'moto', rim: 'blk', ad: 'Motosiklet (Honda CBF)', cols: ['#c62828', '#1d1f22', '#f4f4f4', '#1e3f73'] },
  kurye:   { f: 1.05, r: -1.05, y0: 0.3, hood: 0.9, belt: 1.0, tail: 1.0, zA: 0.5, zB: 0, zC: -0.5, zD: -0.9, h: 1.3, wR: 0.31, W: 0.82, wf: 0.72, wr: -0.72, vmax: 40, acc: 12, cam: 6.5, w: 0, moto: 1, st: 'moto', rim: 'blk', box: '#ffd300', color: '#5d3ebc', ad: 'Getir Motoru' },
  proace:  { f: 2.2, r: -2.2, y0: 0.38, hood: 1.02, belt: 1.12, tail: 1.12, zA: 1.28, zB: 0.62, zC: -2.08, zD: -2.15, h: 1.84, wR: 0.34, W: 1.85, vmax: 34, acc: 8, cam: 9.5, w: 0, st: 'van', rim: 'std', ad: 'Toyota Proace City 2025', cols: ['#2f3b25'] } };
// iç mekân renkleri: koltuk, koltuk ortası, torpido alt/üst, süs (krom/gümüş), vurgu, tavan, halı; scr: orta ekran tipi, auto: otomatik vites, turb: yuvarlak havalandırma
const INT_STYLE = {
  egea:   { seat: '#34363c', ins: '#454952', dash: '#25272b', up: '#2f3136', trim: '#9aa1a8', acc: '#6a7078', head: '#c4c0b8', carpet: '#222326', scr: 's' },
  toyota: { seat: '#2f3135', ins: '#40444b', dash: '#24262a', up: '#33353a', trim: '#a5acb3', acc: '#3d4a5c', head: '#c8c4bc', carpet: '#212225', scr: 'float', auto: 1 },
  clio:   { seat: '#323338', ins: '#575a63', dash: '#26272b', up: '#323438', trim: '#b8bec4', acc: '#c0392b', head: '#bdb9b2', carpet: '#222326', scr: 'float' },
  p408:   { seat: '#2b2c30', ins: '#474b53', dash: '#202124', up: '#34363b', trim: '#b0b8c1', acc: '#7d8792', head: '#2f3033', carpet: '#1d1e20', scr: 'wide', auto: 1 },
  punto:  { seat: '#393b40', ins: '#63666e', dash: '#28292d', up: '#35373b', trim: '#a5abb1', acc: '#8b1a1a', head: '#c2beb6', carpet: '#232427', scr: 'none' },
  xc90:   { seat: '#c9b99d', ins: '#ddd0b8', dash: '#33302d', up: '#45403b', trim: '#d0d5da', acc: '#7a5230', head: '#ddd8cd', carpet: '#34302c', scr: 'tall', auto: 1, wood: '#86592f' },
  cla:    { seat: '#222224', ins: '#3a1215', dash: '#1c1c1f', up: '#28282c', trim: '#cfd4d9', acc: '#c0141f', head: '#1d1d20', carpet: '#18181a', scr: 'wide', auto: 1, turb: 1 },
  van:    { seat: '#383a3e', ins: '#4c4f55', dash: '#2b2c30', up: '#36383c', trim: '#959ba1', acc: '#555a60', head: '#a8a59f', carpet: '#2b2c2f', scr: 's' },
  truck:  { seat: '#433d37', ins: '#575049', dash: '#2e2b28', up: '#3b3833', trim: '#959a9f', acc: '#625b53', head: '#aca8a1', carpet: '#2c2a26', scr: 's' } };
const CAR_TYPES = Object.keys(CAR_SPECS); for (const k of CAR_TYPES) { const S = CAR_SPECS[k]; S.wf = S.wf ?? S.f - 0.8; S.wr = S.wr ?? S.r + 0.76; S.L = S.f - S.r; }
// ---------- GERÇEKÇİ ARABA MODELLERİ ----------
// Sketchfab CC-BY modelleri (yapanlar: menüde "Emeği geçenler"), telefona göre sadeleştirilmiş hali assets/cars/<ad>.bin
// dosya: [u32 başlık boyu][JSON: ölçüler S, plaka yeri pl, parçalar][her parça: konum i16x3, normal i8x4, (detayda renk u8x4), indeks]
CAR_SPECS.sedan.mdl = CAR_SPECS.taxi.mdl = 'egea'; CAR_SPECS.corolla.mdl = 'corolla'; CAR_SPECS.cla.mdl = 'cla'; CAR_SPECS.proace.mdl = 'proace'; CAR_SPECS.punto.mdl = 'punto'; CAR_SPECS.hatch.mdl = 'clio'; CAR_SPECS.minibus.mdl = 'dolmus'; CAR_SPECS.xc90.mdl = 'xc90'; CAR_SPECS.pickup.mdl = 'hilux'; CAR_SPECS.suv.mdl = 'p408';
const CAR_MDL = {}, CAR_MDL_V = 13, CAR_MDL_IN = false; /* model iç mekânları kapalı: oyunun kendi kokpiti (direksiyonu elle tutulan) kullanılır */
/* model iç mekânında sürücü gözü: koltuk başlığının hemen önünde, başlık ortası yüksekliğinde (kafa koltuğun içinde kalmasın) */
function mdlEye(g, S) { const P = g.attributes.position.array; let zm = -9, ys = 0, n = 0; const y0 = S.belt + 0.2, y1 = (S.hIn ?? S.h) - 0.03;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < 0.22 || x > 0.55 || y < y0 || y > y1 || z > S.zB - 0.3 || z < S.zB - 1.7) continue; /* torpido (önde) ve arka koltuklar hariç */ if (z > zm) zm = z; ys += y; n++; }
  if (n < 30) return null; return [0.36, Math.min(y1 - 0.12, Math.max(S.belt + 0.24, ys / n)), Math.min(S.zB - 0.2, zm + 0.14)]; }
/* araç içi dijital hız göstergesi: sürücünün önünde, direksiyonun üstünde küçük ekran (yalnız kendi sürdüğümüz araçta, FPS kamerada) */
let DASH = null; function dashSpeed(veh, ex, ey, ez, on) { if (!DASH) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 112; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.4375), new THREE.MeshBasicMaterial({ map: tx, toneMapped: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.material.defines = { NOTERR: '' }; m.frustumCulled = false; scene.add(m); DASH = { m, cv, tx, last: -1 }; }
  const D = CARG[veh.ty]?.dashP; DASH.m.visible = !!(on && D); if (!DASH.m.visible) return; const v = veh.kmh | 0;
  if (v !== DASH.last) { DASH.last = v; const g = DASH.cv.getContext('2d'); g.fillStyle = '#05080c'; g.fillRect(0, 0, 256, 112); g.strokeStyle = '#2a3a4a'; g.lineWidth = 4; g.strokeRect(2, 2, 252, 108);
    g.fillStyle = '#13202c'; g.fillRect(14, 86, 228, 12); g.fillStyle = v > 120 ? '#ff5a4a' : '#4fc3f7'; g.fillRect(14, 86, Math.min(228, v / 200 * 228), 12);
    g.fillStyle = '#eaf6ff'; g.font = 'bold 64px Arial'; g.textAlign = 'right'; g.fillText(v, 170, 72); g.fillStyle = '#8fb3cc'; g.font = 'bold 22px Arial'; g.textAlign = 'left'; g.fillText('km/sa', 178, 72); DASH.tx.needsUpdate = true; }
  const cy = Math.cos(veh.yaw), sy = Math.sin(veh.yaw), lx = D[0], lz = D[2]; DASH.m.scale.setScalar(D[3]); DASH.m.position.set(veh.x + cy * lx + sy * lz, (veh.gy || 0) + D[1], veh.z - sy * lx + cy * lz); DASH.m.rotation.set(D[4], veh.yaw + Math.PI, 0, 'YXZ'); }
/* model iç mekânında gösterge yeri: sürücünün önündeki en yüksek torpido noktası (gösterge siperliği), ekran onun üstüne dikilir */
function mdlDash(g, S, E) { const P = g.attributes.position.array; let yt = -9;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (Math.abs(x - 0.36) > 0.14 || z < E[2] + 0.3 || z > E[2] + 1.0 || y < S.belt - 0.15 || y > E[1] - 0.06) continue; if (y > yt) yt = y; }
  if (yt < -8) return null; let zn = 9; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (Math.abs(x - 0.36) > 0.14 || z < E[2] + 0.3 || z > E[2] + 1.0 || y < yt - 0.03 || y > yt + 0.001) continue; if (z < zn) zn = z; }
  return [0.36, yt - 0.04, zn - 0.012, 0.15, -0.3]; }
/* yüksek kalite iç mekân: bindiğimiz ya da 8 m yakınımızdaki en fazla 2 araba için ayrı dosyadan (assets/cars/hi) yüklenir; ötekiler hafif iç mekânla çizilir. Uzaktan da kutu yok: hafif iç de modelin kendisi */
const HI_IN = {}, HIG = {}, HIM = [], HI_Z = new THREE.Matrix4().makeScale(0, 0, 0); let HIN = 0;
function hiGeo(mdl) { const h = HIG[mdl]; if (h) return h.g; HIG[mdl] = { g: null }; fetch('assets/cars/hi/' + mdl + '.bin?v=' + CAR_MDL_V).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))).then(b => { const g = decodeCarBin(b).inside; g.computeBoundingSphere(); HIG[mdl].g = g; }).catch(e => console.warn('iç mekân', mdl, e)); return null; }
function hiPick() { for (const m of HIM) m.visible = false; HIN = 0; const L = []; const px = me.car ? me.car.x : me.x, pz = me.car ? me.car.z : me.z;
  const chk = c => { if (!c || !c.vis || c.wreck) return; c._hi = false; const md = CAR_SPECS[c.ty]?.mdl; if (!md || !HI_IN[md] || CARG[c.ty]?.mdlIn !== true) return; const d = c === me.car ? -1 : (c.x - px) ** 2 + (c.z - pz) ** 2; if (d < 64) L.push([d, c, md]); };
  for (const c of cars) chk(c); for (const c of traffic) chk(c); L.sort((a, b) => a[0] - b[0]); for (const [, c, md] of L.slice(0, 2)) if (hiGeo(md)) c._hi = md; }
function hiShow(c, g) { if (HIN >= 2) return false; let m = HIM[HIN]; if (!m) { const mt = carInsideM.clone(); mt.defines = Object.assign({}, mt.defines, { NOTERR: '' }); m = HIM[HIN] = new THREE.Mesh(new THREE.BufferGeometry(), mt); m.matrixAutoUpdate = false; m.frustumCulled = false; m.receiveShadow = true; scene.add(m); }
  HIN++; m.geometry = HIG[c._hi].g; m.matrix.copy(g.matrix); m.matrixWorldNeedsUpdate = true; m.visible = true; return true; }
/* model direksiyonu: sürücü önünde, torpido dudağının gerisindeki halka; kutusundan merkez ve yarıçap (eller oraya oturur) */
function mdlWheel(g, E, D) { const P = g.attributes.position.array, b = [9, 9, 9, -9, -9, -9]; let n = 0; const z1 = D[2] - 0.01;
  for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (x < 0.12 || x > 0.6 || z < E[2] + 0.18 || z > z1 || y < E[1] - 0.6 || y > E[1] - 0.04) continue; n++; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], x); b[4] = Math.max(b[4], y); b[5] = Math.max(b[5], z); }
  if (n < 40) return null; const R = 0.175, cx = Math.abs((b[0] + b[3]) / 2 - 0.36) < 0.05 ? (b[0] + b[3]) / 2 : 0.36; /* yarıçap sabit: kutu yan kolları (sinyal/silecek) da içeriyor */
  let yt = -9, yb = 9, zt = 0, zb = 0; for (let i = 0; i < P.length; i += 3) { const x = P[i], y = P[i + 1], z = P[i + 2]; if (Math.abs(x - cx) > 0.03 || z < E[2] + 0.18 || z > z1 || y < E[1] - 0.6 || y > E[1] - 0.04) continue; if (y > yt) { yt = y; zt = z; } if (y < yb) { yb = y; zb = z; } }
  const tl = 0.45, cy = yt > -8 ? yt - 0.012 - R * Math.cos(tl) : (b[1] + b[4]) / 2, cz = yt > -8 ? zt + R * Math.sin(tl) : (b[2] + b[5]) / 2; /* halkanın tepesinden bir yarıçap aşağı (eğim boyunca) */
  const cyC = Math.max(E[1] - 0.42, Math.min(E[1] - 0.2, cy)), czC = Math.max(E[2] + 0.3, Math.min(E[2] + 0.55, cz)); /* ergonomik sınır: göze göre */
  return { M: M4(cx, cyC, czC, 0, tl), R, sh: [0.36, E[1] - 0.27, E[2] - 0.06] }; }
function decodeCarBin(buf) { const dv = new DataView(buf), hl = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))); let o = 4 + hl; const al = n => n + (4 - n % 4) % 4, out = {};
  for (const p of H.parts) { const P = new Int16Array(buf, o, p.nv * 3); o += al(p.nv * 6); const N = new Int8Array(buf, o, p.nv * 4); o += p.nv * 4; let C = null; if (p.col) { C = new Uint8Array(buf, o, p.nv * 4); o += p.nv * 4; }
    const I = p.i32 ? new Uint32Array(buf, o, p.ni) : new Uint16Array(buf, o, p.ni); o += al(p.ni * (p.i32 ? 4 : 2));
    const pos = new Float32Array(p.ni * 3), nrm = new Float32Array(p.ni * 3), col = new Float32Array(p.ni * 3).fill(1); // oyunun parça/hasar kodu indekssiz üçgen bekler
    for (let t = 0; t < p.ni; t++) { const v = I[t]; for (let a = 0; a < 3; a++) { pos[t * 3 + a] = H.lo[a] + (P[v * 3 + a] + 32768) / 65535 * H.span[a]; nrm[t * 3 + a] = N[v * 4 + a] / 127; if (C) { const c = C[v * 4 + a] / 255; col[t * 3 + a] = c * c; } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeBoundingSphere(); out[p.k] = g; }
  return { H, paint: out.paint, detail: out.detail, inside: out.inside, glass: [out.g0, out.g1, out.g2, out.g3] }; }
// aynı özellikli (konum, normal, renk) indekssiz geometrileri uç uca ekle
function catGeo(list) { const g = new THREE.BufferGeometry(); for (const a of ['position', 'normal', 'color']) { const n = list.reduce((s, x) => s + x.attributes[a].array.length, 0), arr = new Float32Array(n); let o = 0; for (const x of list) { arr.set(x.attributes[a].array, o); o += x.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(arr, 3)); } g.computeBoundingSphere(); return g; }
// modeller menü açıkken arkadan iner; oyun başlarken beklenir (inmezse eski çizim arabalar kullanılır)
const CAR_MDL_P = Promise.all([...new Set(CAR_TYPES.map(k => CAR_SPECS[k].mdl).filter(Boolean))].map(n => fetch('assets/cars/' + n + '.bin?v=' + CAR_MDL_V).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))).then(b => { CAR_MDL[n] = decodeCarBin(b); }).catch(e => console.warn('araba modeli', n, e))));
// girişte ~10 sn sürüyordu: menü açıkken arka planda, her araç tipinden sonra nefes alarak kurulur; oyun başlarken kalanı beklenir
let CAR_PREP = null; const carModelsReady = () => CAR_PREP ||= carModelsBuild();
CAR_MDL_P.then(() => setTimeout(carModelsReady, 1500));
const mapFetch = () => fetch('map.json?v=20261214a').then(r => r.json()), MAP_P = mapFetch(); MAP_P.catch(() => {}); // harita da menüdeyken iner
async function carModelsBuild(ms = 15000) { await Promise.race([CAR_MDL_P, new Promise(r => setTimeout(r, ms))]);
  for (const k of CAR_TYPES) { const S = CAR_SPECS[k], M = S.mdl && CAR_MDL[S.mdl]; if (!M || S.mdlOn) continue; await new Promise(r => setTimeout(r, 30));
    for (const q of ['f', 'r', 'y0', 'h', 'W', 'wR', 'wf', 'wr', 'zA', 'zB', 'zC', 'zD', 'belt', 'hood', 'tail', 'hIn']) if (M.H.S[q] != null) S[q] = M.H.S[q];
    S.L = S.f - S.r; S.plF = M.H.pl.f; S.plR = M.H.pl.r; S.mdlOn = true; delete S._lp; try { CARG[k] = buildCarType(S); } catch (e) { console.warn('model kurulamadı', k, e); S.mdlOn = false; } } }
function pickCarType(r) { let t = 0; for (const k of CAR_TYPES) t += CAR_SPECS[k].w; let x = r * t; for (const k of CAR_TYPES) { x -= CAR_SPECS[k].w; if (x <= 0) return k; } return 'sedan'; }
function carColor(ty, r) { const S = CAR_SPECS[ty]; return S.color || (S.cols ? S.cols[Math.floor(r * S.cols.length)] : CAR_COLS[Math.floor(r * CAR_COLS.length)]); }
// 4 noktalı ince yüzey (cam/tavan için)
function quadGeo(pts, th = 0) { const P = []; const tri = (a, b, c) => P.push(...a, ...b, ...c); const [a, b, c, d] = pts; tri(a, b, c); tri(a, c, d); if (pts.length > 4) for (let i = 3; i + 1 < pts.length; i++) tri(a, pts[i], pts[i + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }
// iki nokta arası kutu (direk, çıta)
function barGeo(A, B, w, d) { const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], L = Math.hypot(dx, dy, dz); const g = new THREE.BoxGeometry(w, L, d);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)); g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3((A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2), q, new THREE.Vector3(1, 1, 1))); return g; }
// ---------- PARÇALI ARABA: gövde tek parça değil; kapılar, kaput, tamponlar, farlar, stoplar, aynalar ayrı parça (pid) ----------
// pid: 0 gövde, 1 sağ ön kapı (şoför, +x), 2 sol ön kapı, 3 sağ arka kapı, 4 sol arka kapı, 5 kaput, 6 ön tampon, 7 arka tampon, 8/9 far sağ/sol, 10/11 stop sağ/sol, 12/13 ayna sağ/sol (ön kapıyla döner)
// üçgenleri eksen düzlemleriyle böler (parça sınırı düz kesilsin); box varsa sadece o kutuya değen üçgenler bölünür
function clipGeo(geo, planes) { const names = Object.keys(geo.attributes), sz = names.map(n => geo.attributes[n].itemSize); let A = names.map(n => Array.from(geo.attributes[n].array));
  for (const [ax, v, box] of planes) { const O = names.map(() => []), P = A[0], nt = P.length / 9;
    for (let t = 0; t < nt; t++) { const b9 = t * 9, d0 = P[b9 + ax] - v, d1 = P[b9 + 3 + ax] - v, d2 = P[b9 + 6 + ax] - v; let hit = true;
      if (box) for (let a = 0; a < 3; a++) { const q0 = P[b9 + a], q1 = P[b9 + 3 + a], q2 = P[b9 + 6 + a]; if (Math.max(q0, q1, q2) < box[a] || Math.min(q0, q1, q2) > box[a + 3]) { hit = false; break; } }
      if (!hit || (d0 >= -1e-5 && d1 >= -1e-5 && d2 >= -1e-5) || (d0 <= 1e-5 && d1 <= 1e-5 && d2 <= 1e-5)) { names.forEach((n, i) => { const s3 = sz[i] * 3, o = t * s3, src = A[i], dst = O[i]; for (let k = 0; k < s3; k++) dst.push(src[o + k]); }); continue; }
      const d = [d0, d1, d2], V = [0, 1, 2].map(k => names.map((n, i) => A[i].slice((t * 3 + k) * sz[i], (t * 3 + k + 1) * sz[i])));
      const lerp = (a, b, f) => a.map((arr, i) => arr.map((x, j) => x + (b[i][j] - x) * f));
      for (const sg of [1, -1]) { const poly = []; for (let k = 0; k < 3; k++) { const k2 = (k + 1) % 3, da = d[k] * sg, db = d[k2] * sg; if (da >= 0) poly.push(V[k]); if ((da >= 0) !== (db >= 0)) poly.push(lerp(V[k], V[k2], d[k] / (d[k] - d[k2]))); }
        for (let k = 1; k + 1 < poly.length; k++) for (const q of [poly[0], poly[k], poly[k + 1]]) q.forEach((arr, i) => { for (const x of arr) O[i].push(x); }); } }
    A = O; }
  const g = new THREE.BufferGeometry(); names.forEach((n, i) => g.setAttribute(n, new THREE.Float32BufferAttribute(A[i], sz[i]))); g.computeBoundingSphere(); return g; }
// her üçgene parça kimliği (ağırlık merkezine göre) + menteşe (x, z, açılma yönü)
function tagParts(geo, fn, H) { const P = geo.attributes.position.array, C = geo.attributes.color ? geo.attributes.color.array : null, n = P.length / 3, pid = new Float32Array(n), phg = new Float32Array(n * 3);
  for (let t = 0; t < n; t += 3) { const i = t * 3, id = fn((P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 1] + P[i + 4] + P[i + 7]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3, C ? C[i] : 1, C ? C[i + 1] : 1, C ? C[i + 2] : 1) | 0, h = H[id];
    for (let k = 0; k < 3; k++) { pid[t + k] = id; if (h) { phg[(t + k) * 3] = h[0]; phg[(t + k) * 3 + 1] = h[1]; phg[(t + k) * 3 + 2] = h[2]; } } }
  geo.setAttribute('pid', new THREE.BufferAttribute(pid, 1)); geo.setAttribute('phg', new THREE.BufferAttribute(phg, 3)); }
/* gerçek modelde oyunun iç mekânı (torpido, arka raf, kapı içleri) alçak/kupe gövdeden dışarı taşıyordu (CLA'da siyah plakalar):
   kasa+cam köşelerinden kesit sınırı çıkar, iç mekân noktalarını bu sınırın içine çek */
function fitInside(G) { const Q = 0.08, QY = 0.05, mx = new Map(), my = new Map(), zf = new Map(), zr = new Map(), kz = z => Math.round(z / Q), ky = y => Math.round(y / QY), kx = x => Math.round(Math.abs(x) / Q);
  for (const g of [G.paint, ...G.glassParts]) { const P = g.attributes.position.array; for (let i = 0; i < P.length; i += 3) { const x = Math.abs(P[i]), y = P[i + 1], z = P[i + 2], a = kz(z) * 1000 + ky(y), b = kz(z) * 1000 + kx(x);
    if (!(mx.get(a) >= x)) mx.set(a, x); if (!(my.get(b) >= y)) my.set(b, y); const c = ky(y) * 1000 + kx(x); if (!(zf.get(c) >= z)) zf.set(c, z); if (!(zr.get(c) <= z)) zr.set(c, z); } }
  const near = (M, i, j) => { let m = -1; for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) { const v = M.get((i + u) * 1000 + j + w); if (v > m) m = v; } return m; };
  const P = G.inside.attributes.position, A = P.array; for (let i = 0; i < A.length; i += 3) { const z = A[i + 2]; let y = A[i + 1];
    const ly = near(my, kz(z), kx(A[i])) - 0.04; if (ly > 0 && y > ly && y - ly < 0.25) A[i + 1] = y = ly; /* büyük çekiş = kasa verisinde boşluk (cam tavan vb.): dokunma, yoksa üçgen ekranı kaplayan düzleme döner */
    const lx = near(mx, kz(z), ky(y)) - 0.05; if (lx > 0.2 && Math.abs(A[i]) > lx && Math.abs(A[i]) - lx < 0.25) A[i] = Math.sign(A[i]) * lx;
    /* önden/arkadan da: aynı yükseklik ve yanal konumdaki en arka/en ön kasa noktasının içinde kalsın (Sprinter arka kapısı) */
    const ci = ky(A[i + 1]), cx = kx(A[i]); let f = -1e9, r = 1e9; for (let u = -1; u <= 1; u++) for (let w = -1; w <= 1; w++) { const k = (ci + u) * 1000 + cx + w, a = zf.get(k), b = zr.get(k); if (a > f) f = a; if (b < r) r = b; }
    if (r < 1e8 && A[i + 2] < r + 0.06 && r + 0.06 - A[i + 2] < 0.3) A[i + 2] = r + 0.06; if (f > -1e8 && A[i + 2] > f - 0.06 && A[i + 2] - f + 0.06 < 0.3) A[i + 2] = f - 0.06; }
  P.needsUpdate = true; G.inside.computeBoundingSphere(); }
function partify(G, S) { const hw = S.W / 2, xs = hw - 0.21, yS = S.y0 + 0.12, yB = S.belt + 0.03, bp = S.zB + (S.zC - S.zB) * 0.42, four = !!G.four;
  const zF = Math.min(S.zA - 0.06, S.wf - S.wR - 0.1), zR = Math.max(S.zD + 0.1, S.wr + S.wR + 0.1), fz0 = four ? bp : Math.max(S.wr + S.wR + 0.1, zF - 1.25, S.zD + 0.05);
  const fy = S.y0 + Math.min(0.3, (S.hood - S.y0) * 0.55), zH0 = S.zA + 0.12, zH1 = S.f - 0.14, xH = hw - 0.1, zFB = S.f - 0.3, yFB = fy + 0.04, zRB = S.r + 0.28, yRB = S.tail - 0.22, zI = Math.min(zF, (G.t0 ?? zF) - 0.02);
  const B = 99, dBox = [-B, yS - 0.05, Math.min(fz0, zR) - 0.3, B, yB + 0.05, zF + 0.3], hB = [-B, S.hood - 0.25, -B, B, B, B], hX = [-B, S.hood - 0.25, zH0, B, B, zH1];
  const doorP = [[2, zF, dBox], [2, fz0, dBox], [1, yS, [-B, -B, Math.min(fz0, zR), B, B, zF]], [1, yB, [-B, -B, Math.min(fz0, zR), B, B, zF]]]; if (four) doorP.push([2, zR, dBox]);
  const outP = [...doorP, [2, zH0, hB], [2, zH1, hB], [0, xH, hX], [0, -xH, hX], [2, zFB, [-B, -B, zFB - 0.6, B, yFB + 0.1, B]], [1, yFB, [-B, -B, zFB, B, B, B]], [2, zRB, [-B, -B, -B, B, yRB + 0.1, zRB + 0.6]], [1, yRB, [-B, -B, -B, B, B, zRB]]];
  const HC = col('#1a1c1f'), isHC = (r, g, b) => Math.abs(r - HC.r) + Math.abs(g - HC.g) + Math.abs(b - HC.b) < 0.003;
  const fn = (inside, det) => (x, y, z, r, g, b) => { const ax = Math.abs(x), sx = x > 0;
    if (det) { if (z > S.f - 0.5 && ax > 0.3 && y > fy - 0.06 && y < S.hood + 0.06 && (Math.min(r, g, b) > 0.5 || isHC(r, g, b))) return sx ? 8 : 9;
      if (z < S.r + 0.5 && ax > 0.3 && r > 0.1 && r > 8 * g && r > 8 * b) return sx ? 10 : 11;
      if (ax > hw * 0.88 && y > S.belt - 0.02 && y < S.belt + 0.2 && Math.abs(z - (S.zA - 0.25)) < 0.16) return sx ? 12 : 13; }
    if (ax > xs && y > yS && y < yB) { if (z > fz0 && z < (inside ? zI : zF)) return sx ? 1 : 2; if (four && z > zR && z < bp) return sx ? 3 : 4; }
    if (inside) return 0;
    if (y > S.hood - 0.07 && z > zH0 && z < zH1 && ax < xH) return 5;
    if (z > zFB && y < yFB) return 6; if (z < zRB && y < yRB) return 7; return 0; };
  const H = []; H[1] = H[12] = [hw - 0.02, zF, -1]; H[2] = H[13] = [-(hw - 0.02), zF, 1]; H[3] = [hw - 0.02, bp, -1]; H[4] = [-(hw - 0.02), bp, 1];
  G.paint = clipGeo(G.paint, outP); tagParts(G.paint, fn(false, false), H); G.detail = clipGeo(G.detail, outP); tagParts(G.detail, fn(false, true), H);
  G.inside = clipGeo(G.inside, [...doorP, [2, zI, dBox]]); tagParts(G.inside, fn(true, false), H);
  for (const q of [2, 3]) { const gg = clipGeo(G.glassParts[q], four ? [[2, fz0], [2, zR]] : [[2, fz0]]); tagParts(gg, (x, y, z) => z > fz0 ? (x > 0 ? 1 : 2) : four && z > zR ? (x > 0 ? 3 : 4) : 0, H); G.glassParts[q] = gg; }
  const pb = []; for (const gg of [G.paint, G.detail]) { const P = gg.attributes.position.array, I = gg.attributes.pid.array; for (let v = 0; v < I.length; v++) { const id = I[v]; if (!id) continue; const b = pb[id] || (pb[id] = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let a = 0; a < 3; a++) { const q = P[v * 3 + a]; if (q < b[a]) b[a] = q; if (q > b[a + 3]) b[a + 3] = q; } } }
  G.pb = pb; G.four = four; G.hinge = H; }
function buildCarType(S) { const G = {};
  const b = new THREE.Shape(), ar = S.wR + 0.07, ay = S.y0 + 0.02, bev = 0.075;
  b.moveTo(S.r + 0.18, S.y0); b.lineTo(S.wr - ar, S.y0); b.absarc(S.wr, ay, ar, Math.PI, 0, true); b.lineTo(S.wf - ar, S.y0); b.absarc(S.wf, ay, ar, Math.PI, 0, true); b.lineTo(S.f - 0.2, S.y0);
  b.bezierCurveTo(S.f + 0.02, S.y0, S.f + 0.02, S.y0 + 0.25, S.f, S.y0 + Math.min(0.3, (S.hood - S.y0) * 0.55)); b.bezierCurveTo(S.f - 0.04, S.hood - 0.02, S.f - 0.2, S.hood, S.f - 0.42, S.hood + 0.005);
  b.quadraticCurveTo((S.f + S.zA) / 2, S.hood + 0.03, S.zA, S.belt - 0.02); b.lineTo(S.zD, S.belt); b.quadraticCurveTo(S.zD - 0.2, S.tail + 0.01, S.r + 0.34, S.tail); b.bezierCurveTo(S.r + 0.12, S.tail - 0.01, S.r + 0.06, S.tail - 0.1, S.r + 0.05, S.tail - 0.24);
  b.quadraticCurveTo(S.r + 0.01, (S.tail + S.y0) / 2, S.r - 0.02, S.y0 + 0.24); b.lineTo(S.r, S.y0 + 0.2); b.quadraticCurveTo(S.r, S.y0, S.r + 0.18, S.y0);
  const body = new THREE.ExtrudeGeometry(b, { depth: S.W - bev * 2, bevelEnabled: true, bevelThickness: bev, bevelSize: bev * 0.85, bevelOffset: -bev * 0.85, bevelSegments: 4, curveSegments: 14 }); body.rotateY(-Math.PI / 2); body.translate((S.W - bev * 2) / 2, 0, 0);
  // kübik görünmesin: üstte içe yatık yanlar (tumblehome), ön/arka köşeler planda yuvarlak, etek içe
  { const P = body.attributes.position, hw = S.W / 2; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let k = 1;
      const tb = (y - (S.belt - 0.32)) / 0.32; if (tb > 0) k *= 1 - 0.07 * Math.min(1, tb); if (y < S.y0 + 0.1) k *= 0.985;
      const tf = (z - (S.f - 0.75)) / 0.75; if (tf > 0) k *= 1 - 0.075 * tf * tf; const tr = ((S.r + 0.6) - z) / 0.6; if (tr > 0) k *= 1 - 0.06 * tr * tr;
      P.setX(i, x * k); if (Math.abs(x) < hw - 0.2 && y > S.y0 + 0.3) { const cr = 1 - (x / hw) ** 2; P.setY(i, y + 0.025 * cr * (z > S.zA ? 1 : 0.6)); } } body.computeVertexNormals(); }
  // kabin üstünü aç: bel çizgisindeki düz üst yüzey içeriden gri bir zemin gibi görünüyordu; kesilir, yerine iç mekân (taban, koltuk, torpido) gelir
  { const src = body.index ? body.toNonIndexed() : body, p = src.attributes.position.array, n = src.attributes.normal.array, uv = src.attributes.uv ? src.attributes.uv.array : null, kp = [], kn = [], ku = [];
    for (let i = 0; i < p.length; i += 9) { const ax = p[i], ay = p[i + 1], az = p[i + 2], ux = p[i + 3] - ax, uy = p[i + 4] - ay, uz = p[i + 5] - az, vx = p[i + 6] - ax, vy = p[i + 7] - ay, vz = p[i + 8] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1, cx = (ax + p[i + 3] + p[i + 6]) / 3, cy = (ay + p[i + 4] + p[i + 7]) / 3, cz = (az + p[i + 5] + p[i + 8]) / 3;
      if (ny / nl > 0.8 && cy > S.belt - 0.15 && cz < S.zA - 0.02 && cz > S.zD + 0.02 && Math.abs(cx) < S.W / 2 - 0.1) continue;
      for (let k = 0; k < 9; k++) { kp.push(p[i + k]); kn.push(n[i + k]); } if (uv) for (let k = 0; k < 6; k++) ku.push(uv[i / 3 * 2 + k]); }
    body.setIndex(null); body.setAttribute('position', new THREE.Float32BufferAttribute(kp, 3)); body.setAttribute('normal', new THREE.Float32BufferAttribute(kn, 3)); if (uv) body.setAttribute('uv', new THREE.Float32BufferAttribute(ku, 2)); body.clearGroups(); }
  // kabin: üstte daralan cam evi
  // model arabada gövde üstte içe yatık (tumblehome) ve tavan kenarı alçak: iç döşeme/tavan dışarı taşmasın diye cam evi biraz içeride ve alçakta
  const MI = !!S.mdlOn, gh = MI ? Math.min(S.h - 0.09, S.hIn ?? 9) : S.h - (S.band || 0), gb = S.belt - 0.04, wb = S.W / 2 * (MI ? 0.85 : 0.93) - 0.02, wt = S.W / 2 * (S.band ? 0.93 : MI ? 0.68 : 0.8) - 0.03;
  const P1 = [wb, gb, S.zA], P2 = [wt, gh, S.zB], P3 = [wt, gh, S.zC], P4 = [wb, gb, S.zD], X = (p, sx) => [p[0] * sx, p[1], p[2]];
  // camlar ayrı parça: 0 ön cam, 1 arka cam, 2 sol, 3 sağ (her biri ayrı kırılır)
  const ins = 0.03; G.glassParts = [quadGeo([X(P1, -1), X(P1, 1), X(P2, 1), X(P2, -1)]), quadGeo([X(P3, -1), X(P3, 1), X(P4, 1), X(P4, -1)]),
    quadGeo([[P1[0] - ins, gb, S.zA - 0.04], [P2[0] - ins, gh - 0.03, S.zB - 0.02], [P3[0] - ins, gh - 0.03, S.zC + 0.02], [P4[0] - ins, gb, S.zD + 0.04]]), quadGeo([[-P1[0] + ins, gb, S.zA - 0.04], [-P2[0] + ins, gh - 0.03, S.zB - 0.02], [-P3[0] + ins, gh - 0.03, S.zC + 0.02], [-P4[0] + ins, gb, S.zD + 0.04]])];
  // cam iki üçgenden oluşur ve tam düzlem değil: üçgenlerin normalleri farklı olunca biri parlak biri koyu görünüp çapraz kesik bir parça gibi duruyordu; tek ortak normal ver
  for (const gg of G.glassParts) { const N = gg.attributes.normal, n = new THREE.Vector3(); for (let i = 0; i < N.count; i++) n.x += N.getX(i), n.y += N.getY(i), n.z += N.getZ(i); n.normalize(); for (let i = 0; i < N.count; i++) N.setXYZ(i, n.x, n.y, n.z); N.needsUpdate = true; }
  G.gh = gh; G.gb = gb;
  const roofG = new THREE.BoxGeometry(wt * 2 + 0.06, 0.06, S.zB - S.zC + 0.06, 8, 1, 4); { const P = roofG.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = x / (wt + 0.03), v = z / ((S.zB - S.zC) / 2 + 0.03); if (y > 0) P.setY(i, y + 0.045 * (1 - u * u) * (1 - 0.5 * v * v)); P.setX(i, x * (1 - 0.06 * v * v)); } roofG.translate(0, gh + 0.02, (S.zB + S.zC) / 2); roofG.computeVertexNormals(); }
  const pil = (A, B, w = 0.07) => barGeo(A, B, w, 0.09), bpz = S.zB + (S.zC - S.zB) * 0.42, bpw = (wb + wt) / 2;
  const paintParts = [[body, '#fff'], [roofG, '#fff'], [pil(P1, P2), '#fff'], [pil(X(P1, -1), X(P2, -1)), '#fff'], [pil(P3, P4, 0.1), '#fff'], [pil(X(P3, -1), X(P4, -1), 0.1), '#fff']];
  if (S.band) paintParts.push([new THREE.BoxGeometry(S.W - 0.06, S.band, S.zB - S.zC), '#fff', M4(0, S.h - S.band / 2 + 0.02, (S.zB + S.zC) / 2)]);
  if (S.bed) { const bl = S.zD - S.r - 0.1, bwall = new THREE.BoxGeometry(0.08, 0.3, bl); paintParts.push([bwall, '#fff', M4(S.W / 2 - 0.08, S.belt + 0.14, (S.zD + S.r) / 2)], [bwall, '#fff', M4(-S.W / 2 + 0.08, S.belt + 0.14, (S.zD + S.r) / 2)], [new THREE.BoxGeometry(S.W - 0.14, 0.3, 0.08), '#fff', M4(0, S.belt + 0.14, S.r + 0.08)]); }
  G.paint = mergeColored(paintParts);
  const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), BLK = '#141516', CHR = '#c9ced3', TL = '#b3121c', HL = '#f4f6f8';
  const fy = S.y0 + Math.min(0.3, (S.hood - S.y0) * 0.55), lx = S.W / 2 - 0.32, ly = (fy + S.hood) / 2 + 0.01, ty = S.tail - 0.17;
  const D = [[bx(S.W - 0.25, 0.14, S.L - 0.9), BLK, M4(0, S.y0 - 0.01, (S.f + S.r) / 2)],
    // tampon altı, plaka
    [bx(S.W - 0.3, 0.12, 0.12), '#1c1d1f', M4(0, S.y0 + 0.05, S.f - 0.08)], [bx(S.W - 0.3, 0.12, 0.12), '#1c1d1f', M4(0, S.y0 + 0.07, S.r + 0.06)],
    [bx(0.52, 0.11, 0.02), '#f2f2f2', M4(0, S.y0 + 0.17, S.f + 0.02)], [bx(0.04, 0.11, 0.021), '#1d4ed8', M4(-0.24, S.y0 + 0.17, S.f + 0.021)], [bx(0.52, 0.11, 0.02), '#f2f2f2', M4(0, (S.y0 + S.tail) / 2 - 0.02, S.r - 0.01)],
    // aynalar, kapı kolları, cam çıtası, kapı çizgileri
    [bx(0.08, 0.11, 0.2), BLK, M4(-S.W / 2 * 0.95, S.belt + 0.08, S.zA - 0.25)], [bx(0.08, 0.11, 0.2), BLK, M4(S.W / 2 * 0.95, S.belt + 0.08, S.zA - 0.25)],
    [bx(0.025, 0.025, 0.16), '#888', M4(-S.W / 2 * 0.93 - 0.005, S.belt - 0.12, bpz + 0.55)], [bx(0.025, 0.025, 0.16), '#888', M4(S.W / 2 * 0.93 + 0.005, S.belt - 0.12, bpz + 0.55)],
    [barGeo([wb + 0.012, gb - 0.005, S.zA], [wb + 0.012, gb - 0.005, S.zD], 0.025, 0.03), BLK], [barGeo([-wb - 0.012, gb - 0.005, S.zA], [-wb - 0.012, gb - 0.005, S.zD], 0.025, 0.03), BLK],
    [barGeo([bpw + 0.01, gb, bpz], [wt + 0.01, gh, bpz - 0.05], 0.06, 0.08), BLK], [barGeo([-bpw - 0.01, gb, bpz], [-wt - 0.01, gh, bpz - 0.05], 0.06, 0.08), BLK],
    // teker davlumbazı içi
    ...[S.wf, S.wr].flatMap(z => [-1, 1].map(sx => [new THREE.CylinderGeometry(S.wR + 0.06, S.wR + 0.06, 0.2, 16, 1, true, Math.PI * 0.5, Math.PI), '#0b0b0c', M4(sx * (S.W / 2 - 0.18), S.y0 + 0.02, z, 0, 0, Math.PI / 2)]))];
  for (const sx of [-1, 1]) D.push([bx(0.04, 0.09, S.wf - S.wr - 2 * S.wR - 0.2), '#17181a', M4(sx * (S.W / 2 * 0.975), S.y0 + 0.06, (S.wf + S.wr) / 2)], [bx(0.012, 0.014, S.L * 0.7), '#00000055'.slice(0, 7), M4(sx * (S.W / 2 * 0.985), S.belt - 0.2, 0.05)]);
  D.push([bx(S.W * 0.86, 0.1, 0.1), '#141516', M4(0, S.y0 + 0.07, S.f - 0.07)], [bx(S.W * 0.82, 0.08, 0.1), '#141516', M4(0, S.y0 + 0.08, S.r + 0.03)]);
  for (const sx of [-1, 1]) D.push([bx(0.012, gb - S.y0 - 0.12, 0.012), '#0e0e0f', M4(sx * (S.W / 2 * 0.97), (gb + S.y0) / 2 + 0.03, bpz + 0.02)], [bx(0.012, gb - S.y0 - 0.12, 0.012), '#0e0e0f', M4(sx * (S.W / 2 * 0.97), (gb + S.y0) / 2 + 0.03, S.zA + 0.05)]);
  const headL = (w, h, rx = 0.32, col = HL) => { for (const sx of [-1, 1]) { D.push([bx(w, h, 0.14), col, M4(sx * lx, ly, S.f - 0.06 - (w - 0.3) * 0.2, sx * rx)], [bx(w + 0.04, h + 0.04, 0.13), '#1a1c1f', M4(sx * lx, ly, S.f - 0.075 - (w - 0.3) * 0.2, sx * rx)]); } };
  const tailL = (w, h, col = TL) => { const tz = S.r + 0.06; for (const sx of [-1, 1]) D.push([bx(w, h, 0.1), col, M4(sx * (S.W / 2 * 0.9 - w / 2), ty, tz, -sx * 0.12)], [bx(0.1, h, 0.26), col, M4(sx * (S.W / 2 * 0.92), ty, tz + 0.14)]); };
  const grille = (w, h, col = '#0f1011', y = fy + 0.02) => D.push([bx(w, h, 0.06), col, M4(0, y, S.f - 0.02)]);
  switch (S.st) {
    case 'egea': headL(0.46, 0.13); grille(0.9, 0.16); D.push([bx(0.86, 0.03, 0.062), CHR, M4(0, fy + 0.07, S.f - 0.01)], [new THREE.CylinderGeometry(0.06, 0.06, 0.02, 14).rotateX(Math.PI / 2), '#8b1a1a', M4(0, fy + 0.07, S.f + 0.03)], [bx(1.1, 0.1, 0.12), '#111', M4(0, S.y0 + 0.1, S.f - 0.02)]); tailL(0.42, 0.14); break;
    case 'toyota': headL(0.5, 0.1, 0.38); grille(1.0, 0.24, '#121314', S.y0 + 0.13); D.push([bx(0.5, 0.05, 0.06), BLK, M4(0, fy + 0.12, S.f - 0.03)], [new THREE.TorusGeometry(0.05, 0.012, 6, 16), CHR, M4(0, fy + 0.12, S.f + 0.01)]); tailL(0.48, 0.1); break;
    case 'clio': headL(0.42, 0.14, 0.38); grille(0.7, 0.14); D.push([bx(0.12, 0.12, 0.03), CHR, M4(0, fy + 0.05, S.f + 0.0, 0, 0, Math.PI / 4)]); for (const sx of [-1, 1]) D.push([bx(0.03, 0.18, 0.05), '#fff3c4', M4(sx * (lx + 0.12), ly - 0.18, S.f - 0.12, sx * 0.4)]); tailL(0.3, 0.2); break;
    case 'p408': headL(0.44, 0.07, 0.4); for (const sx of [-1, 1]) D.push([barGeo([sx * (lx - 0.05), ly - 0.05, S.f - 0.12], [sx * (lx + 0.02), S.y0 + 0.22, S.f - 0.08], 0.03, 0.05), '#eef6ff']); grille(1.0, 0.3, '#151618', S.y0 + 0.2); D.push([bx(S.W - 0.4, 0.05, 0.06), '#a80f19', M4(0, ty + 0.02, S.r + 0.05)]); tailL(0.3, 0.12, '#7a0c12');
      for (const z of [S.wf, S.wr]) for (const sx of [-1, 1]) D.push([new THREE.TorusGeometry(S.wR + 0.07, 0.035, 4, 18, Math.PI), BLK, M4(sx * (S.W / 2 * 0.985), S.y0 + 0.02, z, sx * Math.PI / 2)]); break;
    case 'punto': headL(0.5, 0.17, 0.45); grille(0.55, 0.08, '#141516', fy + 0.08); D.push([bx(0.9, 0.18, 0.06), '#141516', M4(0, S.y0 + 0.12, S.f - 0.02)], [new THREE.CylinderGeometry(0.055, 0.055, 0.02, 14).rotateX(Math.PI / 2), '#8b1a1a', M4(0, fy + 0.1, S.f + 0.01)]);
      for (const sx of [-1, 1]) D.push([bx(0.1, 0.42, 0.08), TL, M4(sx * (S.W / 2 - 0.1), S.tail - 0.05, S.r + 0.12)]); break;
    case 'xc90': headL(0.5, 0.1, 0.32); for (const sx of [-1, 1]) D.push([bx(0.36, 0.02, 0.11), '#eef6ff', M4(sx * lx, ly, S.f - 0.17, sx * 0.32)], [bx(0.02, 0.1, 0.11), '#eef6ff', M4(sx * lx, ly, S.f - 0.17, sx * 0.32)]);
      grille(0.78, 0.36, '#0d0e0f', fy - 0.02); for (let i = -5; i <= 5; i++) D.push([bx(0.012, 0.34, 0.065), CHR, M4(i * 0.07, fy - 0.02, S.f - 0.01)]); D.push([barGeo([-0.3, fy - 0.17, S.f], [0.3, fy + 0.13, S.f], 0.03, 0.07), CHR], [new THREE.TorusGeometry(0.075, 0.014, 6, 18), CHR, M4(0, fy - 0.02, S.f + 0.02)]);
      for (const sx of [-1, 1]) D.push([bx(0.1, 0.52, 0.08), TL, M4(sx * (S.W / 2 - 0.1), S.tail - 0.02, S.r + 0.1)]); D.push([bx(S.W - 0.4, 0.06, 1.2), '#222', M4(0, S.h + 0.11, (S.zB + S.zC) / 2)]); break;
    case 'cla': headL(0.5, 0.075, 0.42); for (const sx of [-1, 1]) D.push([barGeo([sx * (lx - 0.22), ly + 0.03, S.f - 0.08], [sx * (lx + 0.2), ly + 0.01, S.f - 0.28], 0.025, 0.04), '#eaf4ff']);
      grille(0.72, 0.26, '#101112', fy); for (let i = 0; i < 26; i++) D.push([bx(0.022, 0.022, 0.02), CHR, M4(-0.32 + (i % 13) * 0.053, fy + (i < 13 ? 0.05 : -0.05), S.f + 0.015, 0, 0, Math.PI / 4)]);
      D.push([new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20).rotateX(Math.PI / 2), CHR, M4(0, fy, S.f + 0.02)], [bx(S.W - 0.5, 0.04, 0.06), '#9a0d15', M4(0, ty + 0.02, S.r + 0.05)]); tailL(0.36, 0.08, '#7a0c12');
      D.push([bx(S.W - 0.35, 0.025, 0.12), BLK, M4(0, S.tail + 0.015, S.r + 0.25)]); break;
    case 'van': headL(0.44, 0.16, 0.3); grille(0.9, 0.22, '#141516', fy); for (const sx of [-1, 1]) D.push([bx(0.09, 0.4, 0.07), TL, M4(sx * (S.W / 2 - 0.09), S.belt + 0.05, S.r + 0.08)]);
      D.push([bx(0.02, (gb - S.y0) * 0.75, 0.02), '#0e0e0f', M4(S.W / 2 * 0.98, (gb + S.y0) / 2, bpz - 0.7)], [bx(0.02, (gb - S.y0) * 0.75, 0.02), '#0e0e0f', M4(-S.W / 2 * 0.98, (gb + S.y0) / 2, bpz - 0.7)]);
      if (S.band) D.push([bx(0.03, 0.1, S.L * 0.7), '#1d1d1d', M4(S.W / 2 + 0.005, S.belt - 0.3, 0)], [bx(0.03, 0.1, S.L * 0.7), '#1d1d1d', M4(-S.W / 2 - 0.005, S.belt - 0.3, 0)]);
      else for (const sx of [-1, 1]) D.push([bx(0.05, 0.05, S.zB - S.zC - 0.2), '#222', M4(sx * (wt - 0.08), S.h + 0.06, (S.zB + S.zC) / 2)]); break;
    case 'truck': headL(0.46, 0.18, 0.2); grille(1.1, 0.34, '#1a1b1d', fy); for (let i = 0; i < 3; i++) D.push([bx(1.08, 0.03, 0.065), CHR, M4(0, fy - 0.1 + i * 0.1, S.f - 0.01)]); tailL(0.14, 0.4); D.push([bx(S.W - 0.3, 0.02, S.zD - S.r - 0.2), '#1d1d1d', M4(0, S.belt + 0.01, (S.zD + S.r) / 2)]); break; }
  const dS0 = D.length; if (S.sign) D.push([bx(0.62, 0.2, 0.24), '#f7d417', M4(0, S.h + 0.16, (S.zB + S.zC) / 2)], [bx(0.5, 0.08, 0.25), '#111', M4(0, S.h + 0.16, (S.zB + S.zC) / 2)], [bx(0.03, 0.06, S.L * 0.5), '#111', M4(S.W / 2 * 0.985, S.belt - 0.25, 0)], [bx(0.03, 0.06, S.L * 0.5), '#111', M4(-S.W / 2 * 0.985, S.belt - 0.25, 0)]);
  // ---------- İÇ MEKÂN ----------
  // gövdenin kabin üstü yukarıda kesildi: taban alçakta, kapı döşemeleri, torpido, gösterge, orta konsol, koltuklar, tavan döşemesi
  { const IS = Object.assign({}, INT_STYLE[S.st] || INT_STYLE.egea); if (S.seat) IS.seat = S.seat;
    const SC = IS.seat, SI = IS.ins, DK = IS.dash, UP = IS.up, TR = IS.trim, AC = IS.acc, HD = IS.head, CP = IS.carpet;
    const iw = wb - 0.06, fl = S.y0 + 0.06, tilt = 0.2, sT = Math.sin(tilt), cT = Math.cos(tilt);
    const cush0 = Math.max(fl + 0.24, S.belt - 0.42), hy = Math.min(gh - 0.22, cush0 + 0.6), cush = hy - 0.6, dz = S.zB - 0.55;
    const glassTop = z => z > S.zB ? gb + (gh - gb) * Math.max(0, Math.min(1, (S.zA - z) / (S.zA - S.zB))) : z >= S.zC ? gh : gb + (gh - gb) * Math.max(0, Math.min(1, (z - S.zD) / (S.zC - S.zD)));
    // koltuk yerleri: [x, kafa yüksekliği, z]; 0 şoför, 1 ön yolcu, sonra arka sıralar (arka cam eğimine göre sığdırılır)
    const seats = [[0.36, hy, dz], [-0.36, hy, dz]]; let prev = dz; const maxS = S.band ? 10 : 6, rows = [dz];
    if (!S.bed) for (let i = 0; i < 4 && seats.length < maxS; i++) { let z = prev - 0.9; while (z < prev - 0.45 && glassTop(z) - 0.1 < S.belt + 0.15) z += 0.05;
      if (z > prev - 0.45 || z < S.zD + 0.2) break; const h = Math.min(cush + 0.62, glassTop(z) - 0.12); seats.push([0.36, h, z], [-0.36, h, z]); rows.push(z); prev = z; }
    G.seats = seats;
    const IN = [], P = (geo, c, m) => IN.push(m ? [geo, c, m] : [geo, c]);
    // koltuk: ayak, oturak (+ orta dikiş, yan destekler), yatık sırtlık (+ dikiş, yan destekler), kafalık + krom çubuklar
    const seat = (x, z, cu, front, w = 0.5) => { const bz = z + 0.08, gt = glassTop(z - 0.08) - 0.05, bh = Math.max(0.3, Math.min(0.62, (gt - cu) / cT)), byc = cu + bh / 2 * cT, bzc = bz - bh / 2 * sT - 0.05;
      const nY = sT, nZ = cT, half = w / 2;
      P(bx(front ? 0.34 : w, cu - 0.1 - fl, 0.42), front ? '#18191b' : DK, M4(x, (fl + cu - 0.1) / 2, bz + 0.25));
      P(bx(w, 0.13, 0.52), SC, M4(x, cu - 0.065, bz + 0.26, 0, -0.06)); P(bx(w * 0.55, 0.012, 0.42), SI, M4(x, cu + 0.006, bz + 0.27, 0, -0.06));
      if (w > 0.3) for (const s of [-1, 1]) P(bx(0.08, 0.07, 0.48), SC, M4(x + s * (half - 0.04), cu + 0.015, bz + 0.26, 0, -0.06));
      P(bx(w, bh, 0.13), SC, M4(x, byc, bzc, 0, -tilt)); P(bx(w * 0.58, bh * 0.78, 0.012), SI, M4(x, byc + nY * 0.068 - 0.02, bzc + nZ * 0.068, 0, -tilt));
      if (w > 0.3) for (const s of [-1, 1]) P(bx(0.085, bh * 0.82, 0.17), SC, M4(x + s * (half - 0.04), byc - 0.03 + nY * 0.02, bzc + nZ * 0.02, 0, -tilt));
      const topY = cu + bh * cT, topZ = bz - bh * sT - 0.05, hrY = Math.min(topY + 0.16, glassTop(topZ - 0.04) - 0.1);
      if (w > 0.3 && hrY - 0.09 > topY + 0.02) { P(bx(0.27, 0.17, 0.1), SC, M4(x, hrY, topZ + 0.01, 0, -0.1)); for (const s of [-0.07, 0.07]) P(bx(0.016, hrY - 0.085 - topY + 0.03, 0.016), TR, M4(x + s, (hrY - 0.085 + topY) / 2, topZ + 0.01)); }
      return topZ; };
    let lastBack = dz;
    rows.forEach((z, ri) => { const cu = ri ? Math.min(cush + 0.02, seats[ri * 2][1] - 0.58) : cush; for (const sx of [0.36, -0.36]) lastBack = Math.min(lastBack, seat(sx, z, cu, !ri));
      if (ri && !S.band) seat(0, z, cu - 0.01, false, 0.24); });
    // taban halısı, ön (torpido altı) ve arka duvar
    P(bx(iw * 2, 0.04, S.zA - S.zD), CP, M4(0, fl - 0.02, (S.zA + S.zD) / 2)); P(bx(iw * 2, S.belt - fl, 0.04), DK, M4(0, (fl + S.belt) / 2, S.zA + 0.02)); P(bx(iw * 2, S.belt - fl, 0.04), DK, M4(0, (fl + S.belt) / 2, S.zD - 0.01));
    if (lastBack - S.zD > 0.25) P(bx(iw * 2, 0.025, lastBack - S.zD - 0.04), HD === '#151517' ? '#1b1b1d' : '#2a2b2e', M4(0, Math.min(S.belt + 0.02, glassTop(S.zD + 0.1) - 0.02), (lastBack + S.zD) / 2 - 0.02));
    // teker davlumbazları (kabine giriyorsa)
    for (const wz_ of [S.wf, S.wr]) if (wz_ > S.zD + 0.1 && wz_ < S.zA - 0.1) { const at = S.y0 + S.wR + 0.13; for (const s of [-1, 1]) P(bx(0.2, at - fl, 2 * (S.wR + 0.1)), DK, M4(s * (iw - 0.1), (fl + at) / 2, wz_)); }
    // kapı döşemeleri: pano, kol dayama, kapı açma kolu, dikiş/şerit, hoparlör; üstte yumuşak denizlik
    const doors = [[S.zD + 0.06, S.zA - 0.06]]; const bpz2 = S.zB + (S.zC - S.zB) * 0.42;
    if (!S.band && !S.bed && seats.length > 2) doors.splice(0, 1, [bpz2 + 0.02, S.zA - 0.06], [Math.max(S.zD + 0.06, bpz2 - 1.0), bpz2 - 0.02]); else if (S.bed) doors.splice(0, 1, [S.zD + 0.04, S.zA - 0.06]);
    for (const s of [-1, 1]) { P(bx(0.035, S.belt - fl + 0.02, S.zA - S.zD - 0.02), UP, M4(s * (iw + 0.0175), (fl + S.belt) / 2, (S.zA + S.zD) / 2)); P(bx(0.11, 0.035, S.zA - S.zD), DK, M4(s * (iw + 0.04), S.belt + 0.005, (S.zA + S.zD) / 2));
      for (const [z0, z1] of doors) { const L = z1 - z0, zc = (z0 + z1) / 2; if (L < 0.4) continue;
        P(bx(0.012, 0.15, L * 0.72), SI, M4(s * (iw - 0.006), S.belt - 0.13, zc)); P(bx(0.008, 0.014, L * 0.86), TR, M4(s * (iw - 0.004), S.belt - 0.035, zc));
        P(bx(0.075, 0.05, L * 0.42), SC, M4(s * (iw - 0.037), cush + 0.2, zc - L * 0.1)); P(bx(0.02, 0.035, 0.1), TR, M4(s * (iw - 0.014), S.belt - 0.075, z1 - 0.16));
        P(new THREE.CylinderGeometry(0.065, 0.065, 0.012, 14).rotateZ(Math.PI / 2), '#0e0e0f', M4(s * (iw - 0.006), fl + 0.17, z1 - 0.22));
        P(new THREE.TorusGeometry(0.066, 0.006, 4, 16).rotateY(Math.PI / 2), TR, M4(s * (iw - 0.008), fl + 0.17, z1 - 0.22)); } }
    // direksiyon: deri simit, 3 kol (krom şerit), hava yastıklı göbek + logo, mil + kaplaması, sinyal kolları
    const tl = S.band ? 1.0 : 0.45, wz = Math.min(S.zA - 0.36, dz + 0.5), wy = hy - 0.34, Mw = M4(0.36, wy, wz, 0, tl), nY = -Math.sin(tl), nZ = Math.cos(tl), Rw = S.band ? 0.21 : 0.185;
    // simit ayrı parça: direksiyon açısıyla döner (drawCars), şoförün elleri üstünde
    const SW = [[new THREE.TorusGeometry(Rw, 0.024, 10, 36), '#18181a'], [new THREE.CylinderGeometry(0.075, 0.08, 0.06, 18).rotateX(Math.PI / 2), '#202124'],
      [new THREE.CylinderGeometry(0.026, 0.026, 0.012, 14).rotateX(Math.PI / 2).translate(0, 0, -0.034), AC === '#7a5230' ? TR : AC]];
    for (const a of [0, Math.PI, -Math.PI / 2]) { SW.push([barGeo([Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0], [Math.cos(a) * (Rw - 0.01), Math.sin(a) * (Rw - 0.01), 0], 0.04, 0.018), '#1d1d20'],
      [barGeo([Math.cos(a) * 0.08, Math.sin(a) * 0.08, -0.011], [Math.cos(a) * (Rw - 0.03), Math.sin(a) * (Rw - 0.03), -0.011], 0.008, 0.004), TR]); }
    SW.push([new THREE.BoxGeometry(0.03, 0.012, 0.03), TR, M4(0, Rw + 0.005, -0.01)]); // üst orta işaret: dönüşü belli etsin
    G.swheel = mergeColored(SW); G.sw = { M: Mw, R: Rw, sh: [0.36, hy - 0.27, dz + 0.0] };
    P(barGeo([0.36, wy, wz], [0.36, wy + nY * 0.36, wz + nZ * 0.36], 0.045, 0.045), '#111'); P(barGeo([0.36, wy + nY * 0.07, wz + nZ * 0.07], [0.36, wy + nY * 0.28, wz + nZ * 0.28], 0.11, 0.1), '#1a1b1d');
    for (const s of [-1, 1]) P(barGeo([0.36 + s * 0.05, wy + nY * 0.1, wz + nZ * 0.1], [0.36 + s * 0.16, wy + nY * 0.1 + 0.01, wz + nZ * 0.1 - 0.02], 0.014, 0.014), '#151515');
    // torpido: üst panel + yuvarlak dudak, alt panel (diz boşluğu), süs şeridi, torpido gözü
    const t0 = wz + 0.14, t1 = S.zA + 0.04, lowB = fl + 0.4;
    P(bx(iw * 2, 0.1, Math.max(0.2, t1 - t0)), UP, M4(0, S.belt, (t0 + t1) / 2)); P(new THREE.CylinderGeometry(0.05, 0.05, iw * 2, 12).rotateZ(Math.PI / 2), UP, M4(0, S.belt, t0));
    P(bx(iw * 2, S.belt - 0.05 - lowB, 0.25), DK, M4(0, (S.belt - 0.05 + lowB) / 2, t0 + 0.14)); P(bx(iw * 2 - 0.08, 0.035, 0.01), IS.wood || TR, M4(0, S.belt - 0.09, t0 + 0.008));
    { const gh2 = Math.max(0.06, Math.min(0.17, S.belt - 0.07 - lowB)), gy2 = (S.belt - 0.05 + lowB) / 2; P(bx(0.4, gh2, 0.012), UP, M4(-0.36, gy2, t0 + 0.009)); P(bx(0.1, 0.014, 0.012), TR, M4(-0.36, gy2 + gh2 / 2 - 0.025, t0 + 0.003)); }
    // gösterge: siperlik + kadranlar (dijital ekranlılarda geniş panel)
    if (IS.scr !== 'wide') { G.dashP = [0.36, S.belt + 0.065, t0 - 0.034, 0.1, 0]; P(bx(0.46, 0.12, 0.18), UP, M4(0.36, S.belt + 0.09, t0 + 0.07)); P(bx(0.5, 0.025, 0.09), UP, M4(0.36, S.belt + 0.15, t0 - 0.02, 0, 0.1));
      P(bx(0.4, 0.1, 0.01), '#0b0f14', M4(0.36, S.belt + 0.065, t0 - 0.022));
      for (const s of [-1, 1]) { const gx = 0.36 + s * 0.1, gy = S.belt + 0.065; P(new THREE.CylinderGeometry(0.042, 0.042, 0.004, 20).rotateX(Math.PI / 2), '#141a22', M4(gx, gy, t0 - 0.028)); P(new THREE.TorusGeometry(0.044, 0.006, 6, 22), TR, M4(gx, gy, t0 - 0.03));
        P(bx(0.005, 0.034, 0.003), '#ff5722', M4(gx + 0.008 * s, gy + 0.008, t0 - 0.032, 0, 0, s * 0.7)); for (let k = 0; k < 7; k++) { const a = -2.2 + k * 0.73; P(bx(0.003, 0.008, 0.002), '#d8dde3', M4(gx + Math.sin(a) * 0.034, gy + Math.cos(a) * 0.034, t0 - 0.031, 0, 0, -a)); } }
      P(bx(0.07, 0.055, 0.003), '#1d3b5a', M4(0.36, S.belt + 0.065, t0 - 0.03)); }
    else { G.dashP = [0.43, S.belt + 0.11, t0 + 0.021, 0.2, 0]; P(bx(0.76, 0.15, 0.025), '#0d0d0e', M4(0.24, S.belt + 0.11, t0 + 0.04, 0, -0.08)); P(bx(0.34, 0.12, 0.004), '#122238', M4(0.43, S.belt + 0.11, t0 + 0.026, 0, -0.08)); P(bx(0.34, 0.12, 0.004), '#1a426a', M4(0.05, S.belt + 0.11, t0 + 0.026, 0, -0.08));
      for (let k = 0; k < 4; k++) P(bx(0.05, 0.035, 0.003), ['#2f80c8', '#3fa66b', '#e0a030', '#c24a4a'][k], M4(-0.04 + k * 0.06, S.belt + 0.08, t0 + 0.02, 0, -0.08)); P(bx(0.2, 0.012, 0.003), '#e6eef6', M4(0.43, S.belt + 0.13, t0 + 0.022, 0, -0.08)); }
    // orta ekran (stile göre)
    const scr = (w, h, y, z, rx = 0) => { P(bx(w + 0.02, h + 0.02, 0.025), '#0d0d0e', M4(0, y, z, 0, rx)); P(bx(w, h, 0.004), '#183a5e', M4(0, y, z - 0.014, 0, rx)); P(bx(w * 0.4, h * 0.22, 0.003), '#3c86c9', M4(-w * 0.22, y + h * 0.25, z - 0.017, 0, rx)); P(bx(w * 0.3, h * 0.3, 0.003), '#4caf7a', M4(w * 0.22, y - h * 0.15, z - 0.017, 0, rx)); };
    if (IS.scr === 's') scr(0.2, 0.12, S.belt - 0.04, t0 + 0.004); else if (IS.scr === 'float') scr(0.25, 0.15, S.belt + 0.14, t0 + 0.06, -0.15); else if (IS.scr === 'tall') scr(0.16, 0.23, S.belt - 0.09, t0 + 0.004);
    else if (IS.scr === 'none') { P(bx(0.18, 0.05, 0.012), '#0d0d0e', M4(0, S.belt - 0.06, t0 + 0.004)); P(bx(0.08, 0.016, 0.004), '#ff9800', M4(0, S.belt - 0.055, t0 - 0.004)); }
    // havalandırmalar (CLA: yuvarlak türbin), klima paneli
    const low = IS.scr === 'tall' ? 0.27 : 0.2, vy = IS.scr === 's' || IS.scr === 'tall' ? S.belt - low : S.belt - 0.05, vents = IS.turb ? [[-(iw - 0.12), S.belt - 0.04], [-0.17, S.belt - 0.04], [0.17, S.belt - 0.04], [iw - 0.12, S.belt - 0.04]] : [[-0.07, vy], [0.07, vy], [-(iw - 0.1), S.belt - 0.04], [iw - 0.1, S.belt - 0.04]];
    for (const [vx, vyy] of vents) { if (IS.turb) { P(new THREE.CylinderGeometry(0.045, 0.045, 0.01, 16).rotateX(Math.PI / 2), '#0b0b0c', M4(vx, vyy, t0 + 0.0)); P(new THREE.TorusGeometry(0.047, 0.008, 6, 20), TR, M4(vx, vyy, t0 - 0.006)); for (let k = 0; k < 3; k++) P(bx(0.085, 0.006, 0.004), '#3a3d42', M4(vx, vyy, t0 - 0.004, 0, 0, k * 1.05)); }
      else { P(bx(0.09, 0.055, 0.012), '#0c0c0d', M4(vx, vyy, t0 + 0.002)); for (const d of [-0.012, 0.012]) P(bx(0.085, 0.005, 0.004), '#3a3d42', M4(vx, vyy + d, t0 - 0.005)); P(bx(0.094, 0.06, 0.004), TR, M4(vx, vyy, t0 + 0.009)); } }
    const cpY = IS.scr === 's' || IS.scr === 'tall' ? S.belt - low - 0.09 : S.belt - 0.16; P(bx(0.2, 0.05, 0.012), '#141516', M4(0, cpY, t0 + 0.004)); for (const kx of [-0.065, 0, 0.065]) P(new THREE.CylinderGeometry(0.016, 0.016, 0.02, 12).rotateX(Math.PI / 2), TR, M4(kx, cpY, t0 - 0.006));
    // orta konsol: torpido altından koltuk arasına, vites/selektör, bardaklık, el freni, kolçak
    const conTop = cush + 0.07, ce = dz - 0.12, cz0 = t0 + 0.12, gz = dz + 0.42, auto = IS.auto;
    P(bx(0.26, S.belt - 0.05 - fl, 0.22), DK, M4(0, (S.belt - 0.05 + fl) / 2, t0 + 0.12)); P(bx(0.24, conTop - fl, cz0 - ce), DK, M4(0, (conTop + fl) / 2, (cz0 + ce) / 2)); P(bx(0.2, 0.006, cz0 - ce - 0.1), TR, M4(0, conTop + 0.003, (cz0 + ce) / 2 + 0.03));
    if (auto) { P(bx(0.05, 0.07, 0.09), '#1b1b1d', M4(0, conTop + 0.035, gz)); P(bx(0.052, 0.012, 0.092), TR, M4(0, conTop + 0.072, gz)); }
    else { P(bx(0.1, 0.02, 0.1), '#111', M4(0, conTop + 0.01, gz)); P(barGeo([0, conTop + 0.02, gz], [0, conTop + 0.16, gz - 0.02], 0.018, 0.018), '#2b2b2b'); P(new THREE.SphereGeometry(0.034, 12, 9), '#1b1b1b', M4(0, conTop + 0.17, gz - 0.02)); P(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 12), TR, M4(0, conTop + 0.2, gz - 0.02));
      P(barGeo([0, conTop + 0.01, dz + 0.02], [0, conTop + 0.06, dz + 0.24], 0.035, 0.03), '#1b1b1d'); P(bx(0.04, 0.035, 0.08), TR, M4(0, conTop + 0.065, dz + 0.24, 0, -0.25)); }
    for (const s of [-0.05, 0.05]) P(new THREE.CylinderGeometry(0.036, 0.036, 0.006, 14), '#0b0b0c', M4(s, conTop + 0.004, gz - 0.16));
    P(bx(0.22, 0.08, 0.3), SC, M4(0, cush + 0.2, dz - 0.02)); P(bx(0.24, 0.12, 0.32), DK, M4(0, cush + 0.11, dz - 0.02));
    // pedallar
    const pz = Math.min(S.zA - 0.12, dz + 1.0); for (const [px, w] of auto ? [[0.3, 0.1], [0.46, 0.06]] : [[0.22, 0.07], [0.34, 0.07], [0.47, 0.055]]) { P(bx(w, 0.09, 0.015), '#2a2a2b', M4(px, fl + 0.13, pz, 0, -0.5)); P(barGeo([px, fl + 0.16, pz + 0.02], [px, lowB - 0.02, pz + 0.12], 0.015, 0.015), '#202020'); }
    // tavan döşemesi, güneşlikler, tavan lambası, dikiz aynası, direk kaplamaları
    for (const s of [-1, 1]) P(bx(0.3, 0.012, 0.15), HD, M4(s * 0.36, gh - 0.058, S.zB - 0.04, 0, 0.05));
    P(bx(0.15, 0.02, 0.08), '#d9d6cf', M4(0, gh - 0.06, S.zB - 0.3)); P(bx(0.11, 0.008, 0.05), '#fff8e0', M4(0, gh - 0.071, S.zB - 0.3));
    P(bx(0.2, 0.055, 0.022), '#141414', M4(0, gh - 0.1, S.zB - 0.06)); P(bx(0.18, 0.042, 0.003), '#8fa3b5', M4(0, gh - 0.1, S.zB - 0.073)); P(bx(0.025, 0.05, 0.02), '#141414', M4(0, gh - 0.05, S.zB - 0.04));
    // tavan döşemesi: camların üst kenarına oturan tek düz panel (ön camdan arka cama)
    P(bx((wt - 0.02) * 2, 0.02, S.zB - S.zC + 0.09), HD, M4(0, gh - 0.04, (S.zB + S.zC) / 2 + 0.005));
    // direk kaplamaları: camların arasına oturan düz paneller (A: ön cam–yan cam, B: kapılar arası, C: yan cam–arka cam)
    const q4 = (a, b, c, d, col) => P(quadGeo([a, b, c, d]), col);
    for (const s of [-1, 1]) { q4([s * (wb - 0.1), gb + 0.01, S.zA - 0.04], [s * (wt - 0.08), gh - 0.04, S.zB - 0.03], [s * (wt - 0.025), gh - 0.04, S.zB - 0.11], [s * (wb - 0.025), gb + 0.01, S.zA - 0.15], UP);
      q4([s * (wb - 0.03), gb, bpz2 + 0.06], [s * (wt - 0.03), gh - 0.04, bpz2 + 0.01], [s * (wt - 0.03), gh - 0.04, bpz2 - 0.11], [s * (wb - 0.03), gb, bpz2 - 0.06], HD);
      q4([s * (wt - 0.03), gh - 0.04, S.zC + 0.08], [s * (wb - 0.03), gb, S.zD + 0.12], [s * (wb - 0.12), gb, S.zD + 0.01], [s * (wt - 0.1), gh - 0.04, S.zC - 0.01], HD); }
    if (S.band) for (const s of [-1, 1]) P(barGeo([s * 0.42, gh - 0.12, S.zD + 0.3], [s * 0.42, gh - 0.12, dz - 0.4], 0.025, 0.025), TR);
    if (S.sign) { P(bx(0.15, 0.05, 0.08), '#111', M4(-0.06, S.belt + 0.08, t0 + 0.12)); P(bx(0.11, 0.022, 0.003), '#ff1744', M4(-0.06, S.belt + 0.085, t0 + 0.078)); }
    G.drv = seats[0]; G.inside = mergeColored(IN); G.four = !S.band && !S.bed && seats.length > 2; G.t0 = t0; }
  // motor bölmesi (kaput kopunca görünür) + tampon arkası demir (tampon kopunca boşluk görünmesin)
  const dE = D.length; { const ez0 = S.zA + 0.2, ez1 = S.f - 0.45, el = ez1 - ez0; if (el > 0.3) { const ew = S.W - (S.mdlOn ? 0.62 : 0.36), ey = S.hood - (S.mdlOn ? 0.22 : 0.1), ec = (ez0 + ez1) / 2, eb = S.y0 + 0.24;
      D.push([bx(ew, 0.03, el + 0.2), '#1b1c1e', M4(0, eb - 0.02, ec)], [bx(0.62, Math.max(0.12, ey - 0.08 - eb), Math.min(0.55, el * 0.6)), '#3a3c40', M4(0, (ey - 0.08 + eb) / 2, ec)], [bx(0.5, 0.05, Math.min(0.42, el * 0.5)), '#6a6e75', M4(0, ey - 0.105, ec)],
        [bx(0.22, 0.16, 0.16), '#111214', M4(S.W / 2 - 0.42, ey - 0.17, ez0 + 0.16)], [bx(0.12, 0.08, 0.12), '#c9a227', M4(-S.W / 2 + 0.4, ey - 0.15, ez0 + 0.2)], [bx(ew - 0.1, 0.28, 0.05), '#2c2e31', M4(0, ey - 0.2, ez1 + 0.08)]);
      for (const sx of [-1, 1]) D.push([bx(0.03, ey - eb, el + 0.1), '#1b1c1e', M4(sx * ew / 2, (ey + eb) / 2 - 0.03, ec)]); }
    D.push([bx(S.W - 0.5, 0.1, 0.08), '#3a3b3d', M4(0, (S.y0 + fy) / 2 + 0.04, S.f - 0.36)], [bx(S.W - 0.5, 0.1, 0.08), '#3a3b3d', M4(0, S.y0 + 0.2, S.r + 0.34)]); }
  // gerçekçi model (assets/cars/*.bin) yüklüyse: dış kasa, detay ve camlar modelden; iç mekân, motor bölmesi, taksi lambası, tekerler oyunun kendi parçaları
  const MD = S.mdlOn && CAR_MDL[S.mdl];
  if (MD) { G.paint = MD.paint.clone(); G.glassParts = MD.glass.map(g => g.clone()); G.detail = catGeo([MD.detail, mergeColored([...D.slice(dS0, dS0 + (S.sign ? 2 : 0)), ...D.slice(dE)])]);
    /* modelin kendi iç mekânı varsa (koltuk, torpido, direksiyon, kapı döşemesi): kutu iç mekân yerine o; direksiyonu da modelinki */
    if (MD.inside && CAR_MDL_IN) { G.inside = MD.inside.clone(); G.eye = mdlEye(G.inside, S); G.dashP = G.eye && mdlDash(G.inside, S, G.eye); G.eye && G.dashP && (G.sw = mdlWheel(G.inside, G.eye, G.dashP) || G.sw); G.swheel = mergeColored([[new THREE.BoxGeometry(0.001, 0.001, 0.001), '#000']]); G.mdlIn = true; } else fitInside(G); }
  else G.detail = mergeColored(D);
  partify(G, S);
  G.tw = 0.25; G.wheel = wheelGeo(S.wR, G.tw, S.rim); G.wheelPos = [[-(S.W / 2 - 0.2), S.wf], [S.W / 2 - 0.2, S.wf], [-(S.W / 2 - 0.2), S.wr], [S.W / 2 - 0.2, S.wr]];
  return G; }
// tekerlek: yuvarlak yanaklı lastik + jant stili (std 5 kol gümüş, blk siyah çok kollu, amg siyah-parlak, dia elmas kesim, cap jant kapağı, spor 10 kol)
const RIMS = { std: ['Standart', '#b9bec4', 5], blk: ['Siyah çok kollu', '#2a2c2f', 10], amg: ['AMG siyah', '#1e1f21', 5, '#cfd4d9'], dia: ['Elmas kesim', '#d7dade', 8, '#3a3d42'], cap: ['Jant kapağı', '#9ca1a6', 0], spor: ['Spor 10 kol', '#e5e7ea', 10], altin: ['Altın', '#c8a24a', 6], krom: ['Krom', '#eef1f4', 6, '#9aa0a6'] };
function wheelGeo(R, tw, style = 'std') { const prof = []; const sw = 0.09; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI; prof.push(new THREE.Vector2(R - sw * 0.5 + Math.cos(a) * sw * 0.5, Math.sin(a) * tw / 2)); }
  const tire = new THREE.LatheGeometry([new THREE.Vector2(R * 0.66, -tw / 2), ...prof, new THREE.Vector2(R * 0.66, tw / 2)], 26); tire.rotateZ(Math.PI / 2);
  const [, rc, n, rc2] = RIMS[style] || RIMS.std, rr = R * 0.68, parts = [[tire, '#141414']];
  const barrel = new THREE.CylinderGeometry(rr, rr, tw * 0.8, 20, 1, true); barrel.rotateZ(Math.PI / 2); parts.push([barrel, '#55595e']);
  const face = new THREE.CylinderGeometry(rr * 0.98, rr * 0.98, 0.02, 20); face.rotateZ(Math.PI / 2); const lip = new THREE.TorusGeometry(rr, 0.018, 5, 22); lip.rotateY(Math.PI / 2);
  for (const sx of [-1, 1]) { const fx = sx * (tw / 2 - 0.03); parts.push([lip, rc2 || rc, M4(fx, 0, 0)]);
    if (n === 0) parts.push([face, rc, M4(fx, 0, 0)], [new THREE.TorusGeometry(rr * 0.6, 0.012, 4, 18).rotateY(Math.PI / 2), '#6d7277', M4(fx + sx * 0.012, 0, 0)]);
    else { parts.push([face, '#191a1b', M4(fx - sx * 0.03, 0, 0)]); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, sp = new THREE.BoxGeometry(0.03, rr * 0.92, n > 6 ? 0.035 : 0.06); sp.translate(0, rr * 0.46, 0); sp.rotateX(a); sp.translate(fx, 0, 0); parts.push([sp, rc]); } }
    const hub = new THREE.CylinderGeometry(0.075, 0.075, 0.04, 12); hub.rotateZ(Math.PI / 2); parts.push([hub, rc2 || rc, M4(fx, 0, 0)]); }
  const disc = new THREE.CylinderGeometry(rr * 0.8, rr * 0.8, 0.03, 18); disc.rotateZ(Math.PI / 2); parts.push([disc, '#6a6e73']);
  return mergeColored(parts); }
// motosiklet: aynı araba sistemine (çizim, fizik, ağ) ayrı geometriyle girer. sw = gidon (direksiyon gibi döner, eller üstünde)
function buildMotoType(S) { const G = {}, P = [], D = [], wf = S.wf, wr = S.wr, R = S.wR;
  const cyl = (r, h, n = 14) => new THREE.CylinderGeometry(r, r, h, n), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), sph = (r) => new THREE.SphereGeometry(r, 16, 10);
  // boyalı gövde: depo, yan kapaklar, ön çamurluk, arka kuyruk
  { const t = sph(0.26); t.scale(0.75, 0.55, 1.25); P.push([t, '#fff', M4(0, 0.98, 0.32)]); }
  P.push([box(0.3, 0.22, 0.55), '#fff', M4(0, 0.78, -0.1)]); P.push([box(0.24, 0.12, 0.6), '#fff', M4(0, 0.88, -0.58, 0, 0.12)]);
  { const f = new THREE.CylinderGeometry(R + 0.05, R + 0.05, 0.16, 18, 1, true, -Math.PI * 0.15, Math.PI * 0.85); f.rotateZ(Math.PI / 2); P.push([f, '#fff', M4(0, R, wf, 0, 0, 0)]); }
  { const fa = box(0.42, 0.42, 0.16); P.push([fa, '#fff', M4(0, 1.12, 0.78, 0, -0.35)]); }
  // detay: şasi, motor, egzoz, sele, farlar, maşa, amortisör
  const DK = '#26282c', CH = '#c9ced3';
  D.push([barGeo([0, 0.55, wr], [0, 0.95, 0.05], 0.07, 0.06), DK]); D.push([barGeo([0, 0.95, 0.05], [0, 1.05, 0.6], 0.07, 0.07), DK]); D.push([barGeo([0, 0.5, -0.1], [0, 1.0, 0.55], 0.06, 0.06), DK]);
  D.push([box(0.32, 0.32, 0.42), '#3a3d42', M4(0, 0.5, 0.15)]); D.push([cyl(0.13, 0.34), '#4a4e54', M4(0, 0.48, 0.12, 0, 0, Math.PI / 2)]);
  for (const s of [-1, 1]) { D.push([barGeo([s * 0.09, wf > 0 ? R : R, wf], [s * 0.09, 1.08, 0.66], 0.045, 0.045), CH]); D.push([barGeo([s * 0.1, R, wr], [s * 0.12, 0.58, -0.05], 0.04, 0.06), DK]); }
  D.push([barGeo([0.16, 0.4, 0.15], [0.2, 0.42, -0.6], 0.09, 0.09), CH]); D.push([cyl(0.06, 0.25), '#8a8f95', M4(0.2, 0.44, -0.75, 0, Math.PI / 2 - 0.05)]);
  D.push([box(0.3, 0.1, 0.62), '#141416', M4(0, 0.96, -0.22, 0, 0.04)]); D.push([box(0.26, 0.08, 0.3), '#141416', M4(0, 1.0, -0.55, 0, 0.12)]);
  D.push([cyl(0.09, 0.06), '#fff8e1', M4(0, 1.12, 0.86, 0, Math.PI / 2 - 0.35)]); D.push([box(0.16, 0.06, 0.03), '#d50000', M4(0, 0.96, -0.9)]); D.push([box(0.22, 0.03, 0.03), '#ff9100', M4(0, 1.02, 0.82)]);
  for (const s of [-1, 1]) D.push([barGeo([s * 0.12, 0.42, 0.05], [s * 0.26, 0.42, 0.05], 0.04, 0.04), DK]); // ayak basma
  if (S.box) { D.push([box(0.48, 0.42, 0.46), S.box, M4(0, 1.27, -0.68)]); D.push([box(0.5, 0.06, 0.48), '#4a1a8c', M4(0, 1.5, -0.68)]); D.push([box(0.3, 0.12, 0.012), '#4a1a8c', M4(0, 1.3, -0.448)]); D.push([box(0.06, 0.2, 0.3), DK, M4(0, 1.03, -0.68)]); }
  G.paint = mergeColored(P); G.detail = mergeColored(D); G.inside = mergeColored([[box(0.001, 0.001, 0.001), '#000']]);
  G.glassParts = [0, 1, 2, 3].map(() => quadGeo([[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]]));
  // gidon: yerel Z dikey olacak şekilde döndürülür (direksiyonla aynı kod döndürür)
  const Rw = 0.34, SW = [[barGeo([-Rw, 0, 0], [Rw, 0, 0], 0.035, 0.035), '#1b1c1f']]; for (const s of [-1, 1]) { SW.push([cyl(0.022, 0.13).rotateZ(Math.PI / 2).translate(s * (Rw - 0.02), 0, 0), '#0e0e10']); SW.push([box(0.08, 0.02, 0.05), '#26282c', M4(s * (Rw - 0.05), 0.04, 0.03)]); }
  SW.push([box(0.16, 0.06, 0.1), '#111', M4(0, 0.06, 0.02)]); SW.push([box(0.12, 0.003, 0.07), '#4fc3f7', M4(0, 0.092, 0.02)]);
  G.swheel = mergeColored(SW); G.sw = { M: M4(0, 1.16, 0.6, 0, -Math.PI / 2 + 0.35), R: Rw, sh: [0, 1.36, 0.02], moto: 1 };
  G.seats = [[0, 1.52, -0.18], [0, 1.6, -0.6]]; G.drv = G.seats[0]; G.gh = 1.4; G.gb = 0;
  G.tw = 0.13; G.wheel = wheelGeo(R, G.tw, S.rim); G.wheelPos = [[0, wf], [0, wf], [0, wr], [0, wr]]; return G; }
const CARG = {}; for (const k of CAR_TYPES) CARG[k] = CAR_SPECS[k].moto ? buildMotoType(CAR_SPECS[k]) : buildCarType(CAR_SPECS[k]);
const carInsideM = MAT({ vertexColors: true, rough: 0.9, metal: 0, side: THREE.DoubleSide }), carDetailM = MAT({ vertexColors: true, rough: 0.45, metal: 0.2 }), carWheelM = MAT({ vertexColors: true, rough: 0.6, metal: 0.3 });
const carGlassM = PBR ? new THREE.MeshStandardMaterial({ color: 0x070b10, roughness: 0.1, metalness: 0.0, envMapIntensity: 0.3, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }) : new THREE.MeshPhongMaterial({ color: 0x1b2a38, shininess: 90, specular: 0x8899aa, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
// yan camlar: yansımasız düz füme (yansımalı camda güneş, içeriden bakınca camın bir kısmını beyaz bir kesik gibi gösteriyordu)
const carGlassSideM = new THREE.MeshLambertMaterial({ color: 0x0b1118, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
const PAINT = {}; /* boya iki yüzlü: içeriden bakınca kapı/tavan iç yüzü görünsün (modellerde içe bakan yüzler atılıyor, dışarısı görünüyordu) */ const paintM = c => PAINT[c] || (PAINT[c] = PBR ? new THREE.MeshStandardMaterial({ color: c, roughness: 0.28, metalness: 0.45, side: THREE.DoubleSide }) : new THREE.MeshPhongMaterial({ color: c, shininess: 60, specular: 0x444444, side: THREE.DoubleSide }));
function carMesh(color, ty = 'sedan') { // sahneye eklenmez: sadece konum/teker tutucu, çizim drawCars'ta
  const g = new THREE.Group(); g.userData.col = col(color); g.userData.hex = color; g.userData.ty = ty; const G = CARG[ty];
  const wheels = []; for (const [x, z] of G.wheelPos) { const w = new THREE.Object3D(); w.position.set(x, CAR_SPECS[ty].wR, z); w.rotation.order = 'YXZ'; g.add(w); wheels.push(w); }
  g.userData.wheels = wheels; return g;
}
function spinWheels(c, dist) { const W = c.mesh.userData.wheels; if (!W) return; for (let i = 0; i < 4; i++) { W[i].rotation.x += dist / 0.34; if (i < 2) W[i].rotation.y = c.steer || 0; } }
function spawnCars() {
  // park etmiş arabalar: sadece çift yönlü sokaklarda, sağ şeride, trafik yönüne bakarak; kavşak ağzına park yok
  const segs = []; for (const cls of ['minor', 'tertiary', 'secondary', 'service']) for (const [f, e] of (MAP.r[cls] || [])) { if (f & 6) continue; const R = dec(e); for (let i = 0; i + 1 < R.length; i++) segs.push([cls, R[i], R[i + 1]]); }
  const want = LOW ? 140 : 260; let tries = 0; seed = 4242;
  for (const [x, z, yaw] of EXTRA_CARS) { if (blocked(x, z)) continue; const ty = pickCarType(hash(x | 0, z | 0)), mesh = carMesh(carColor(ty, hash(z | 0, 77)), ty); mesh.position.set(x, 0, z); mesh.rotation.y = yaw; cars.push({ id: cars.length, ty, x, z, yaw, v: 0, steer: 0, mesh, driver: null, moved: false }); }
  const near = []; for (const l of LANDMARKS) { const [x, z] = LM[l.id]; near.push([x, z]); }
  while (cars.length < want && tries++ < want * 40) {
    const [cls, a, b] = segs[Math.floor(rnd() * segs.length)]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 14) continue;
    if (cars.length < 60) { const [nx, nz] = near[cars.length % near.length]; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if ((mx - nx) ** 2 + (mz - nz) ** 2 > 300 * 300) continue; }
    const t = 0.2 + rnd() * 0.6, sAl = t * L; if ((isJn(a) && sAl < 11) || (isJn(b) && L - sAl < 11)) continue;
    const side = rnd() < .5 ? 1 : -1, hw = roadSpec(cls)[0] / 2 - (cls === 'service' ? 1.1 : 0.95), ux = dx / L, uz = dz / L;
    const p = { x: a[0] + dx * t - uz * hw * side, z: a[1] + dz * t + ux * hw * side }; if (blocked(p.x, p.z) || insideBuilding(p.x, p.z)) continue;
    if (collide({ x: p.x, z: p.z }, 1.2)) continue; if (cars.some(c => (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 49)) continue;
    const yaw = Math.atan2(ux, uz) + (side > 0 ? 0 : Math.PI);
    let ty = pickCarType(rnd()); if (ty === 'minibus' && cls === 'service') ty = 'sedan'; const mesh = carMesh(carColor(ty, rnd()), ty); mesh.position.set(p.x, 0, p.z); mesh.rotation.y = yaw;
    cars.push({ id: cars.length, ty, x: p.x, z: p.z, yaw, v: 0, steer: 0, mesh, driver: null, moved: false });
  }
}
// ---------- arabalar tek seferde çizilir (instancing): araba başına 7 çizim yerine toplam 4 ----------
let CARI = null, DRVI = null; const RIDERS = new Map(); const addRider = (c, st, colr) => { if (!c || st == null || st < 1) return; let a = RIDERS.get(c); if (!a) RIDERS.set(c, a = []); a.push([st, colr]); }; const _eu = new THREE.Euler(); const _cm = new THREE.Matrix4(), _dv = new THREE.Vector3(), _dc = new THREE.Color(), _sm = new THREE.Matrix4(), _rz = new THREE.Matrix4(), _hv = new THREE.Vector3(), _sv = new THREE.Vector3(), _ov = new THREE.Vector3(), _ev = new THREE.Vector3(), _av = new THREE.Vector3(), _as = new THREE.Vector3(), _aq = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);
// ---------- MODİFİYE: neon, spoiler, basık süspansiyon, cam filmi ----------
const MOD_PRICE = { ne: 7500, sp: 6000, lo: 5000, tn: 2500 };
const NEONS = [['Yok', 0], ['Mavi', '#2979ff'], ['Kırmızı', '#ff1744'], ['Yeşil', '#00e676'], ['Mor', '#d500f9'], ['Turkuaz', '#00e5ff'], ['Beyaz', '#ffffff'], ['Sarı', '#ffea00']];
const MODX = {}, _mm = new THREE.Matrix4(); let MODI = null;
function modDims(ty) { if (MODX[ty]) return MODX[ty]; const P = CARG[ty].paint.attributes.position; let zmin = 1e9, zmax = -1e9, xmax = 0, yr = 0;
  for (let i = 0; i < P.count; i++) { const z = P.getZ(i); if (z < zmin) zmin = z; if (z > zmax) zmax = z; xmax = Math.max(xmax, Math.abs(P.getX(i))); }
  for (let i = 0; i < P.count; i++) if (P.getZ(i) < zmin + 0.45) yr = Math.max(yr, P.getY(i)); return MODX[ty] = { zmin, zmax, xmax, yr }; }
function cleanMods(m) { return m && typeof m === 'object' ? { ne: /^#[0-9a-f]{6}$/i.test(m.ne) ? m.ne : 0, sp: m.sp ? 1 : 0, lo: m.lo ? 1 : 0, tn: m.tn ? 1 : 0 } : null; }
const spoilerGeo = () => mergeColored([[new THREE.BoxGeometry(1, 0.035, 0.3), '#ffffff', M4(0, 0.21, 0)], [new THREE.BoxGeometry(0.02, 0.13, 0.34), '#ffffff', M4(0.5, 0.19, 0)], [new THREE.BoxGeometry(0.02, 0.13, 0.34), '#ffffff', M4(-0.5, 0.19, 0)],
  [new THREE.BoxGeometry(0.035, 0.2, 0.07), '#444444', M4(0.3, 0.1, 0.02)], [new THREE.BoxGeometry(0.035, 0.2, 0.07), '#444444', M4(-0.3, 0.1, 0.02)]]);
const neonMat = () => new THREE.MeshBasicMaterial({ map: radTex('rgba(255,255,255,0.95)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 });
const carTintM = carGlassM.clone(); carTintM.color.set(0x010203); carTintM.opacity = 0.88;
// tek araba için ek parçalar (drawCars içinden)
function drawMods(c, g, D, moto) { const md = c.mods; if (!md || !MODI) return;
  if (md.ne && MODI.nn < MODI.N) { _mm.makeScale(D.xmax * 3.2, 1, (D.zmax - D.zmin) * 1.25).setPosition(0, md.lo && !moto ? 0.16 : 0.09, (D.zmax + D.zmin) / 2); _cm.multiplyMatrices(g.matrix, _mm); MODI.neon.setMatrixAt(MODI.nn, _cm); _dc.set(md.ne).multiplyScalar(TOD.night > 0.5 ? 1 : 0.55); MODI.neon.setColorAt(MODI.nn++, _dc); }
  if (md.sp && !moto && MODI.sn < MODI.N) { _mm.makeScale(D.xmax * 1.7, 1, 1).setPosition(0, D.yr - 0.02, D.zmin + 0.3); _cm.multiplyMatrices(g.matrix, _mm); MODI.sp.setMatrixAt(MODI.sn, _cm); MODI.sp.setColorAt(MODI.sn++, c.wreck ? _wreckCol : g.userData.col); } }
function modPreview(g, ty, md) { md = md || {}; const D = modDims(ty), moto = CAR_SPECS[ty].moto;
  if (md.ne) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), neonMat()); m.material.color.set(md.ne); m.scale.set(D.xmax * 3.2, 1, (D.zmax - D.zmin) * 1.25); m.position.set(0, 0.07, (D.zmax + D.zmin) / 2); g.add(m); }
  if (md.sp && !moto) { const m = new THREE.Mesh(spoilerGeo(), MAT({ vertexColors: true, rough: 0.35, metal: 0.3 })); m.material.color.copy(g.userData.paint.material.color); m.scale.set(D.xmax * 1.7, 1, 1); m.position.set(0, D.yr - 0.02, D.zmin + 0.3); g.add(m); }
  if (md.lo && !moto) for (const ch of g.children) if (!g.userData.wheels.includes(ch)) ch.position.y -= 0.07;
  if (md.tn && !moto) g.traverse(o => { if (o.material === carGlassM || o.material === carGlassSideM) o.material = carTintM; }); }
function addCar(ty, color, x, z, yaw, id = cars.length) { const mesh = carMesh(color, ty); mesh.position.set(x, 0, z); mesh.rotation.y = yaw; const c = { id, ty, x, z, yaw, v: 0, steer: 0, mesh, driver: null, moved: true, extra: true, vis: true }; cars[id] = c; return c; }
const CAR_DEPTH = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); CAR_DEPTH.defines = { NOTERR: '' };
const CRIM = {}; function crimFor(ty, rim) { const k = ty + '|' + rim; if (!CRIM[k]) { carWheelM.defines = Object.assign(carWheelM.defines || {}, { NOTERR: '' }); const im = new THREE.InstancedMesh(rimGeo(ty, rim), carWheelM, 32); im.customDepthMaterial = CAR_DEPTH; im.frustumCulled = false; im.castShadow = SHADOWS; im.count = 0; scene.add(im); CRIM[k] = { im, n: 0, N: 32 }; } return CRIM[k]; }
// göçük: çarpılan noktanın çevresindeki köşeler arabanın içine doğru itilir, buruşuk görünsün diye biraz dalgalı ve koyu
function dentMat(m) { m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec4 dA;\nattribute vec4 dB;\nattribute vec4 dC;\nvarying float vDn;\nvec3 dentF(vec3 p, vec4 d, inout float acc) { if (d.w <= 0.0) return vec3(0.0); vec3 e = p - d.xyz; e.y *= 1.5; float f = max(0.0, 1.0 - dot(e, e) / 0.75); f = f * f * d.w * (0.75 + 0.25 * sin(p.x * 23.0) * sin(p.y * 19.0 + p.z * 17.0)); acc += f; vec2 dir = normalize(vec2(d.x, d.z * 0.35) + 1e-4); return vec3(-dir.x * f, -f * 0.2, -dir.y * f); }\n' +
    sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat dacc = 0.0; transformed += dentF(transformed, dA, dacc) + dentF(transformed, dB, dacc) + dentF(transformed, dC, dacc); vDn = dacc;');
  sh.fragmentShader = 'varying float vDn;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.0 - min(0.45, vDn * 2.4);\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.035, 0.036, 0.04);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (!gl_FrontFacing) metalnessFactor = 0.0;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (!gl_FrontFacing) roughnessFactor = 0.85;'); /* boyanın iç yüzü (kapı/tavan içi) koyu mat döşeme gibi */ }; m.customProgramCacheKey = () => 'dent'; return m; }
const CP_DECL = 'attribute float pid;\nattribute vec3 phg;\nattribute float pmk;\nattribute vec4 pdo;\nfloat cpBit(float i) { return mod(floor(pmk / exp2(i) + 0.01), 2.0); }\nfloat cpAng(float i) { return (i < 1.5 ? pdo.x : i < 2.5 ? pdo.y : i < 3.5 ? pdo.z : i < 4.5 ? pdo.w : i < 12.5 ? pdo.x : pdo.y) * phg.z; }\n';
const CP_N = '\n{ float ci = floor(pid + 0.5); if (ci > 0.5 && (ci < 4.5 || ci > 11.5)) { float a = cpAng(ci), cc = cos(a), ss = sin(a); objectNormal.xz = vec2(objectNormal.x * cc + objectNormal.z * ss, -objectNormal.x * ss + objectNormal.z * cc); } }';
const CP_V = '\n{ float ci = floor(pid + 0.5); if (ci > 0.5) { float mi = cpBit(ci); if (ci > 11.5) mi = max(mi, cpBit(ci - 11.0)); if (mi > 0.5) transformed = vec3(0.0); else if (ci < 4.5 || ci > 11.5) { float a = cpAng(ci), cc = cos(a), ss = sin(a); vec2 dd = transformed.xz - phg.xy; transformed.xz = phg.xy + vec2(dd.x * cc + dd.y * ss, -dd.x * ss + dd.y * cc); } } }';
// parça shader'ı: eksik parça görünmez (köşeler tek noktaya), kapılar menteşe etrafında döner
function partMat(m, key = '') { const prev = m.onBeforeCompile, own = prev && prev !== THREE.Material.prototype.onBeforeCompile; m.onBeforeCompile = (sh, r) => { if (own) prev(sh, r);
    sh.vertexShader = CP_DECL + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>' + CP_N).replace('#include <begin_vertex>', '#include <begin_vertex>' + CP_V); }; m.customProgramCacheKey = () => 'cpart' + key; return m; }
const _cpA = new Float32Array(4);
function cpSet(geo, j, pm) { const M = geo.attributes.pmk; if (!M) return; if (M.array[j] !== pm) { M.array[j] = pm; M.needsUpdate = true; } const D = geo.attributes.pdo, o = j * 4, a = D.array;
  if (a[o] !== _cpA[0] || a[o + 1] !== _cpA[1] || a[o + 2] !== _cpA[2] || a[o + 3] !== _cpA[3]) { a.set(_cpA, o); D.needsUpdate = true; } }
const _cfr = new THREE.Frustum(), _cpm = new THREE.Matrix4(), _csp = new THREE.Sphere();
function drawCars() {
  if (!CARI) { CARI = {}; const N = cars.length + TRAF_MAX + 40; const mk = (g, m, n) => { const im = new THREE.InstancedMesh(g, m, n); m.defines = Object.assign(m.defines || {}, { NOTERR: '' }); im.customDepthMaterial = CAR_DEPTH; // arabalar araziye JS'de tek parça oturur (eğimle birlikte)
 im.frustumCulled = false; im.castShadow = SHADOWS; im.count = 0; scene.add(im); return im; };
    const pm = PBR ? new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28, metalness: 0.45, side: THREE.DoubleSide }) : new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 60, specular: 0x444444, side: THREE.DoubleSide });
    partMat(dentMat(pm), 'd'); const dtm = partMat(dentMat(carDetailM.clone()), 'd'), insP = partMat(carInsideM.clone()), sideP = partMat(carGlassSideM.clone()), tintP = partMat(carTintM.clone()), depP = partMat(CAR_DEPTH.clone(), 'z');
    const pa = (gg, n) => { if (!gg.attributes.pid) return gg; gg.setAttribute('pmk', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); gg.setAttribute('pdo', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); return gg; };
    const pz = im => { im.customDepthMaterial = depP; return im; };
    for (const k of CAR_TYPES) { const G = CARG[k]; for (const gg of [G.paint, G.detail]) for (const a of ['dA', 'dB', 'dC']) gg.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4));
      for (const gg of [G.paint, G.detail, G.inside]) pa(gg, N);
      CARI[k] = { paint: pz(mk(G.paint, pm, N)), glass: G.glassParts.map((gg, q) => { const im = mk(q >= 2 ? pa(gg.clone(), N) : gg, q >= 2 ? sideP : carGlassM, N); im.castShadow = false; im.renderOrder = 2; return im; }), gn: [0, 0, 0, 0], tglass: G.glassParts.map((gg, q) => { const im = mk(q >= 2 ? pa(gg.clone(), 12) : gg, q >= 2 ? tintP : carTintM, 12); im.castShadow = false; im.renderOrder = 2; return im; }), tg: [0, 0, 0, 0], detail: pz(mk(G.detail, dtm, N)), inside: pz(mk(G.inside, insP, N)), sw: mk(G.swheel, carInsideM, N), wheel: mk(G.wheel, carWheelM, N * 4), n: 0, N };  }
    { const MN = 40, nm = neonMat(); nm.defines = { NOTERR: '' }; const neon = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), nm, MN); neon.frustumCulled = false; neon.count = 0; neon.renderOrder = 1; neon.setColorAt(0, new THREE.Color()); scene.add(neon);
      const sp = mk(spoilerGeo(), MAT({ vertexColors: true, rough: 0.35, metal: 0.3 }), MN); sp.setColorAt(0, new THREE.Color()); MODI = { neon, sp, N: MN, nn: 0, sn: 0 }; }
    // şoförler: gövde (gömlek rengi) + kafa
    const torso = mergeColored([[new THREE.CapsuleGeometry(0.17, 0.3, 4, 10), '#fff', M4(0, 0, 0)], [new THREE.CapsuleGeometry(0.055, 0.3, 3, 6), '#fff', M4(0.2, 0.02, 0.15, 0, 1.1)], [new THREE.CapsuleGeometry(0.055, 0.3, 3, 6), '#fff', M4(-0.2, 0.02, 0.15, 0, 1.1)]]);
    const hd = new THREE.SphereGeometry(0.115, 14, 10), hair = new THREE.SphereGeometry(0.122, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5); const neck = new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8);
    const head = mergeColored([[hd, '#d9a066'], [hair, '#2b1d14', M4(0, 0.01, -0.012, 0, -0.35)], [neck, '#d9a066', M4(0, -0.13, 0)]]);
    const dm = MAT({ vertexColors: true, rough: 0.8 }); DRVI = { torso: mk(torso, dm, TRAF_MAX + 24), head: mk(head, MAT({ vertexColors: true, rough: 0.7 }), TRAF_MAX + 24) };
    // şoför: kolsuz gövde + direksiyonu tutan eller ve iki parçalı kollar (pazu gömlek renginde, ön kol ten rengi)
    const body = mergeColored([[new THREE.CapsuleGeometry(0.17, 0.3, 4, 10), '#fff', M4(0, 0, 0)]]), armG = new THREE.CylinderGeometry(0.045, 0.038, 1, 8); armG.translate(0, 0.5, 0);
    const handG = mergeColored([[new THREE.CapsuleGeometry(0.034, 0.05, 4, 8), '#fff'], [new THREE.CapsuleGeometry(0.014, 0.03, 3, 6), '#fff', M4(0, 0.035, -0.028, 0, 0.6)]]);
    DRVI.body = mk(body, dm, TRAF_MAX + 24); DRVI.arm = mk(armG, MAT({ rough: 0.8 }), (TRAF_MAX + 24) * 4); DRVI.hand = mk(handG, MAT({ vertexColors: true, rough: 0.7 }), (TRAF_MAX + 24) * 2);
    for (const im of [DRVI.arm, DRVI.hand]) { im.castShadow = false; }
    { const th = (x0, a, b, r) => [barGeo(a, b, r, r), '#263238']; const L = []; for (const s of [-1, 1]) { L.push(th(0, [s * 0.12, 1.02, -0.2], [s * 0.17, 0.92, 0.22], 0.12), th(0, [s * 0.17, 0.92, 0.22], [s * 0.2, 0.5, 0.1], 0.1), [new THREE.BoxGeometry(0.1, 0.08, 0.24), '#1d1d1f', M4(s * 0.2, 0.46, 0.14)]); } DRVI.legs = mk(mergeColored(L), MAT({ vertexColors: true, rough: 0.85 }), 40); } }
  for (const k of CAR_TYPES) { CARI[k].n = 0; CARI[k].gn.fill(0); CARI[k].tg.fill(0); } if (MODI) MODI.nn = MODI.sn = 0; for (const k in CRIM) CRIM[k].n = 0; let dn = 0, bn = 0, an = 0, hn = 0, ln = 0;
  const mySkin = SKIN[ACC?.a?.look?.sk] || '#e0ac69';
  // direksiyon simidi: araba matrisi × simit yeri × direksiyon açısı (tekerlek açısının ~4 katı; sola çevirince saat yönünün tersine)
  const swheel = (c, g, I, n, hands, shirt, skin) => { const SWD = CARG[g.userData.ty].sw; _sm.multiplyMatrices(g.matrix, SWD.M).multiply(_rz.makeRotationZ(-(c.steer || 0) * (SWD.moto ? 1.1 : 4))); I.sw.setMatrixAt(n, _sm);
    if (!hands || hn + 2 > DRVI.hand.instanceMatrix.count) return;
    for (const s of [-1, 1]) { const hl = _hv.set(s * SWD.R, 0, -0.012); _cm.copy(_sm).multiply(_rz.makeTranslation(hl.x, hl.y, hl.z)); DRVI.hand.setMatrixAt(hn, _cm); _dc.set(skin); DRVI.hand.setColorAt(hn++, _dc);
      const hw = hl.applyMatrix4(_sm), sh = _sv.set(SWD.sh[0] + s * 0.19, SWD.sh[1], SWD.sh[2]).applyMatrix4(g.matrix);
      // dirsek: omuzla el arasının ortası, biraz aşağıda ve dışarıda
      const out = _ov.set(s, 0, 0).transformDirection(g.matrix), el = _ev.copy(sh).lerp(hw, 0.5).addScaledVector(out, 0.07); el.y -= 0.1;
      armSeg(sh, el, shirt); armSeg(el, hw, skin); } };
  const armSeg = (a, b, colr) => { if (an >= DRVI.arm.instanceMatrix.count) return; const d = _av.subVectors(b, a), L = d.length(); _aq.setFromUnitVectors(_up, d.divideScalar(L || 1)); _cm.compose(a, _aq, _as.set(1, L, 1)); DRVI.arm.setMatrixAt(an, _cm); _dc.set(colr); DRVI.arm.setColorAt(an++, _dc); };
  // yolcular: bizim (FPS'te kendimizi çizmeyiz) + online arkadaşlar
  RIDERS.clear(); if (me.ride && !(fps || gun.scoped)) addRider(me.ride, me.seat, me.color); for (const o of Object.values(net.others)) { const t = o.target; if (t.rd != null) addRider(cars[t.rd], t.st, o.color || '#4caf50'); }
  const one = c => { if (!c.vis || c.sunk && (c.sinkY || 0) < -2.4) return; const g = c.mesh, I = CARI[g.userData.ty]; if (I.n >= I.N) return; const n = I.n++;
    { const DN = c.dn, PG = I.paint.geometry.attributes, DG = I.detail.geometry.attributes; ['dA', 'dB', 'dC'].forEach((a, k) => { const d = DN && DN[k]; if (d || PG[a].array[n * 4 + 3]) { PG[a].setXYZW(n, d ? d[0] : 0, d ? d[1] : 0, d ? d[2] : 0, d ? d[3] : 0); DG[a].setXYZW(n, d ? d[0] : 0, d ? d[1] : 0, d ? d[2] : 0, d ? d[3] : 0); I.dnU = true; } }); }
    /* havadaki araba: bizimki carAir'den; online arkadaşınki ağdan (1 sn gelmezse yere iner); sürücüsüz kalan yere oturur */
    if (c !== me.car) { if (c.tah != null && performance.now() - (c.tahT || 0) < 1000) { c.ah = (c.ah || 0) + (c.tah - (c.ah || 0)) * 0.35; c.air = c.ah > 0.05; if (c.tap != null) c.aP = c.tap; } else if (c.ah) { c.ah = 0; c.air = false; c.tah = null; } }
    if (c.gx !== c.x || c.gz !== c.z) { const S0 = CAR_SPECS[c.ty], r0 = (c.gy ?? 0.6) + (c.ah || 0); if (S0 && !S0.moto && !INT) { /* kaldırım/bordür: tekerler tek tek çıkar; gövde ön-arka yükseklik ortalamasına yumuşak geçer ve eğilir (eskiden orta nokta 11 cm birden sıçrıyordu) */ const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), wf = S0.wf ?? S0.f - 0.9, wr = S0.wr ?? S0.r + 0.9, hf = groundH(c.x + sy * wf, c.z + cy * wf, r0), hb = groundH(c.x + sy * wr, c.z + cy * wr, r0), tg = (hf + hb) / 2;
        c.gyT = Math.abs(tg - r0) > 1.2 ? groundH(c.x, c.z, r0) : tg; c.cp = Math.abs(hf - hb) < 0.4 ? -Math.atan((hf - hb) / Math.max(1, wf - wr)) : 0; } else { c.gyT = groundH(c.x, c.z, r0); c.cp = 0; } c.gx = c.x; c.gz = c.z; }
    if (c.gyT != null) { const dg = c.gyT - (c.gy ?? c.gyT); c.gy = Math.abs(dg) > 1.2 ? c.gyT : (c.gy ?? c.gyT) + dg * 0.3; c.cpS = (c.cpS || 0) + ((c.cp || 0) - (c.cpS || 0)) * 0.3; }
    const fr = c.fr || 0, FL = c.tb ? flats(c) : null, SPc = CAR_SPECS[g.userData.ty]; g.position.y = c.gy + (c.ah || 0) + (c.wy || 0) + (c.sinkY || 0) + (fr ? Math.abs(Math.sin(fr)) * SPc.W / 2 + (1 - Math.cos(fr)) / 2 * (SPc.h || 1.45) * 0.97 : 0) - (FL ? FL.n * 0.02 : 0);
    let tp = c.cpS || 0, tr = 0; if (TERR.H && !INT) { const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), hf = terrH(c.x + sy * 1.3, c.z + cy * 1.3), hb = terrH(c.x - sy * 1.3, c.z - cy * 1.3), hr = terrH(c.x + cy * 0.8, c.z - sy * 0.8), hl = terrH(c.x - cy * 0.8, c.z + sy * 0.8);
      g.position.y += (hf + hb + hr + hl) / 4 - terrFocus(); tp = -Math.atan((hf - hb) / 2.6) + (c.cpS || 0); tr = SPc.moto ? 0 : Math.atan((hr - hl) / 1.6); } // yokuşta araba gövdesi eğimle birlikte döner
    if (c.air && (c.ah || 0) > 0.02) { tp = c.aP || 0; tr = c.aR || 0; } else { c.tpD = tp; c.trD = tr; } // havada: kalkış açısıyla uçar, burun yavaşça düşer
    if (SPc.moto) { g.rotation.order = 'YXZ'; g.rotation.x = tp; const tl = -(c.steer || 0) * Math.min(1, Math.abs(c.v || 0) / 14) * 0.9; g.rotation.z += (tl - g.rotation.z) * 0.25; if (!c.driver && c !== me.car && !c.traffic) g.rotation.z = 0.18; } else if (c.roll || c.pitch || g.rotation.z || g.rotation.x || fr || FL || tp || tr) { g.rotation.order = 'YXZ'; g.rotation.x = (c.pitch || 0) + tp + (FL ? FL.F * 0.025 - (FL.n - FL.F) * 0.02 : 0); g.rotation.z = (c.roll || 0) + tr + fr - (FL ? (FL.L - FL.R) * 0.035 : 0); } const md = c.mods, lw = md && md.lo && !SPc.moto; if (lw) g.position.y -= 0.07; g.updateMatrix();
    if (!SHADOWS && c !== me.car && !_cfr.intersectsSphere(_csp.set(g.position, 5))) { I.n--; return; } /* ekran dışındaki araba çizilmez (gölge varken dışarıdan gölgesi düşebilir, o yüzden yalnız gölgesizde) */
    I.paint.setMatrixAt(n, g.matrix); I.detail.setMatrixAt(n, g.matrix); I.inside.setMatrixAt(n, c._hi && hiShow(c, g) ? HI_Z : g.matrix); const tn = md && md.tn && !SPc.moto && I.tg[0] < 12;
    const pmk = c.pm || 0, dA = c.dA; for (let k = 0; k < 4; k++) _cpA[k] = dA ? dA[k] * 1.15 : 0; cpSet(I.paint.geometry, n, pmk); cpSet(I.detail.geometry, n, pmk); cpSet(I.inside.geometry, n, pmk);
    for (let q = 0; q < 4; q++) if (!((c.gb || 0) & (1 << q))) { if (tn) { if (q >= 2) cpSet(I.tglass[q].geometry, I.tg[q], pmk); I.tglass[q].setMatrixAt(I.tg[q]++, g.matrix); } else { if (q >= 2) cpSet(I.glass[q].geometry, I.gn[q], pmk); I.glass[q].setMatrixAt(I.gn[q]++, g.matrix); } } if (md) drawMods(c, g, modDims(g.userData.ty), SPc.moto); I.paint.setColorAt(n, c.wreck ? _wreckCol : g.userData.col);
    const ws = g.userData.wheels, ty = g.userData.ty, cr = c.rim && c.rim !== CAR_SPECS[ty].rim ? crimFor(ty, c.rim) : null; for (let k = 0; k < 4; k++) { const fk = (c.tb || 0) & (1 << k); if (fk) { ws[k].position.y -= 0.07; ws[k].scale.set(1, 0.84, 0.84); } if (lw) ws[k].position.y += 0.07; ws[k].updateMatrix(); if (lw) ws[k].position.y -= 0.07; if (fk) { ws[k].position.y += 0.07; ws[k].scale.set(1, 1, 1); } _cm.multiplyMatrices(g.matrix, ws[k].matrix); if (cr && cr.n < cr.N) { cr.im.setMatrixAt(cr.n++, _cm); I.wheel.setMatrixAt(n * 4 + k, _cm.makeScale(0, 0, 0)); } else I.wheel.setMatrixAt(n * 4 + k, _cm); }
    // şoför: trafik NPC'si, ya da arabayı süren oyuncu (kendi FPS kameramız hariç)
    const drv = c.traffic ? (c.npc || c.drvDead) : (c.drvDead || (c.driver && !(c === me.car && (fps || gun.scoped))));
    const alive = c.traffic ? c.npc && !c.drvDead : !c.drvDead && !!(c.driver || c === me.car), shirtC = c.shirt || (c === me.car ? me.color : net.others[c.driver]?.color || '#3b5f8a');
    swheel(c, g, I, n, alive && (I.n < 120 || c === me.car || (c.x - camera.position.x) ** 2 + (c.z - camera.position.z) ** 2 < 60 * 60), shirtC, c === me.car ? mySkin : '#d9a066');
    if (drv && dn < DRVI.torso.instanceMatrix.count) { const d = CARG[g.userData.ty].drv, sl = c.drvDead ? 0.6 : 0; _eu.set(sl, c.yaw, 0, 'YXZ');
      _dv.set(d[0], d[1] - 0.38, d[2]).applyMatrix4(g.matrix); _cm.makeRotationFromEuler(_eu).setPosition(_dv); _dc.set(shirtC);
      if (c.drvDead) { DRVI.torso.setMatrixAt(dn, _cm); DRVI.torso.setColorAt(dn, _dc); } else { DRVI.torso.setMatrixAt(dn, _cm.makeScale(0, 0, 0)); _cm.makeRotationFromEuler(_eu).setPosition(_dv); DRVI.body.setMatrixAt(bn, _cm); DRVI.body.setColorAt(bn++, _dc); }
      _dv.set(d[0] + (sl ? 0.05 : 0), d[1] - (sl ? 0.2 : 0), d[2] + (sl ? 0.22 : 0)).applyMatrix4(g.matrix); _cm.makeRotationFromEuler(_eu).setPosition(_dv); DRVI.head.setMatrixAt(dn, _cm); dn++; }
    if (drv && !c.drvDead && CAR_SPECS[g.userData.ty].moto && ln < DRVI.legs.instanceMatrix.count) { DRVI.legs.setMatrixAt(ln++, g.matrix); }
    const rs = RIDERS.get(c); if (rs) { const ss = CARG[g.userData.ty].seats; _eu.set(0, c.yaw, 0, 'YXZ'); for (const [st, colr] of rs) { const s = ss[st]; if (!s || dn >= DRVI.torso.instanceMatrix.count) continue;
      _dv.set(s[0], s[1] - 0.38, s[2]).applyMatrix4(g.matrix); _cm.makeRotationFromEuler(_eu).setPosition(_dv); DRVI.torso.setMatrixAt(dn, _cm); _dc.set(colr); DRVI.torso.setColorAt(dn, _dc);
      _dv.set(s[0], s[1], s[2]).applyMatrix4(g.matrix); _cm.makeRotationFromEuler(_eu).setPosition(_dv); DRVI.head.setMatrixAt(dn, _cm); dn++; } } };
  camera.updateMatrixWorld(); _cfr.setFromProjectionMatrix(_cpm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  hiPick(); for (const c of cars) if (c) one(c); for (const c of traffic) if (c.vis && (c.x - me.x) ** 2 + (c.z - me.z) ** 2 < 380 * 380) one(c);
  // GPU'ya sadece kullanılan örnekler gider; boş (0 araba) tamponlar hiç yüklenmez, gizlenir (eskiden her karede ~40 MB/sn boşuna yükleniyordu)
  const imSet = (im, n) => { im.count = n; im.visible = n > 0; imUp(im.instanceMatrix, n); if (im.instanceColor) imUp(im.instanceColor, n); };
  for (const k of CAR_TYPES) { const I = CARI[k]; for (const im of [I.paint, I.detail, I.inside, I.sw]) imSet(im, I.n); imSet(I.wheel, I.n * 4); for (let q = 0; q < 4; q++) { imSet(I.glass[q], I.gn[q]); imSet(I.tglass[q], I.tg[q]); } if (I.dnU) { I.dnU = false; for (const a of ['dA', 'dB', 'dC']) I.paint.geometry.attributes[a].needsUpdate = I.detail.geometry.attributes[a].needsUpdate = true; } }
  for (const k in CRIM) imSet(CRIM[k].im, CRIM[k].n);
  if (MODI) { imSet(MODI.neon, MODI.nn); imSet(MODI.sp, MODI.sn); }
  imSet(DRVI.legs, ln); imSet(DRVI.body, bn); imSet(DRVI.arm, an); imSet(DRVI.hand, hn); imSet(DRVI.torso, dn); imSet(DRVI.head, dn);
  drawPlates();
}
function imUp(a, n) { const k = n * a.itemSize; if (!k) return; a.clearUpdateRanges(); a.addUpdateRange(0, k); a.needsUpdate = true; }

// ---------- TRAFİK IŞIKLARI ----------
// büyük kavşaklarda (cadde/sokak, otoyol hariç) ışık; iki grup (kuzey-güney / doğu-batı gibi) sırayla yeşil. Saat herkes için aynı (Date.now) → online'da da aynı görünür
const TL = { list: [], byNode: new Map(), G: 14, Y: 3, R: 1.5 }; TL.C = 2 * (TL.G + TL.Y + TL.R);
function tlPhase(L, grp) { const t = ((Date.now() / 1000 + L.off) % TL.C + TL.C) % TL.C, h = TL.C / 2, u = grp ? (t + h) % TL.C : t; return u < TL.G ? 2 : u < TL.G + TL.Y ? 1 : 0; } // 2 yeşil, 1 sarı, 0 kırmızı
function tlGroup(L, yaw) { return Math.abs(Math.cos(yaw - L.ax)) > 0.7071 ? 0 : 1; }
function buildTLights() { if (!TG) buildTrafficGraph(); const OK = new Set(['primary', 'secondary', 'tertiary']), BAD = new Set(['trunk', 'motorway']), cand = [];
  for (const [k, arr] of TG.nodes) { let n = 0, bad = false; const v = TG.ways[arr[0][0]].R[arr[0][1]];
    for (const [wi, vi] of arr) { const w = TG.ways[wi]; if (BAD.has(w.cls)) bad = true; if (!OK.has(w.cls)) continue; if (w.R[vi - 1]) n++; if (w.R[vi + 1]) n++; }
    if (!bad && n >= 3) cand.push({ k, x: v[0], z: v[1], arr, n }); }
  // birbirine yakın düğümleri (çift yönlü yollar) tek kavşak say
  cand.sort((a, b) => b.n - a.n); const used = new Set(), MAXL = LOW ? 110 : 240;
  for (const c of cand) { if (used.has(c.k)) continue; const mem = cand.filter(o => !used.has(o.k) && (o.x - c.x) ** 2 + (o.z - c.z) ** 2 < 24 * 24); if (TL.list.some(L => (L.x - c.x) ** 2 + (L.z - c.z) ** 2 < 70 * 70)) { for (const o of mem) used.add(o.k); continue; }
    for (const o of mem) used.add(o.k); let x = 0, z = 0; for (const o of mem) { x += o.x; z += o.z; } x /= mem.length; z /= mem.length; if (XING.on && !xingNear('s', x, z, 40)) continue; /* yalnız OSM'de ışık olan kavşak */
    const L = { x, z, ax: 0, off: hash(x | 0, z | 0) * TL.C, poles: [], keys: new Set(mem.map(o => o.k)) }; let best = 0;
    for (const o of mem) for (const [wi, vi] of o.arr) { const w = TG.ways[wi]; if (!OK.has(w.cls)) continue; for (const d of [-1, 1]) { const nv = w.R[vi + d]; if (!nv || L.keys.has(tKey(nv))) continue;
      if (w.ow && w.ow !== -d) continue; // tek yön: sadece kavşağa gelen yön
      const ux = nv[0] - o.x, uz = nv[1] - o.z, ul = Math.hypot(ux, uz) || 1, ex = ux / ul, ez = uz / ul; if (w.hw > best) { best = w.hw; L.ax = Math.atan2(-ex, -ez); }
      const px = o.x + ex * 5 + ez * (w.hw + 0.9), pz = o.z + ez * 5 - ex * (w.hw + 0.9); if (blocked(px, pz) || insideBuilding(px, pz) || onCarriage(px, pz, 0.4) || L.poles.some(q => (q[0] - px) ** 2 + (q[1] - pz) ** 2 < 9)) continue; L.poles.push([px, pz, Math.atan2(ex, ez), -1]); } }
    if (L.poles.length < 2) continue; for (const q of L.poles) q[3] = tlGroup(L, q[2] + Math.PI); TL.list.push(L); for (const k of L.keys) TL.byNode.set(k, L); if (TL.list.length >= MAXL) break; }
  const N = TL.list.reduce((a, L) => a + L.poles.length, 0); if (!N) return;
  const pole = mergeColored([[new THREE.CylinderGeometry(0.08, 0.1, 3.4, 8), '#3d4146', M4(0, 1.7, 0)], [new THREE.BoxGeometry(0.4, 1.1, 0.3), '#1f2225', M4(0, 3.85, 0)], [new THREE.BoxGeometry(0.46, 1.16, 0.04), '#f2c200', M4(0, 3.85, -0.17)],
    ...[4.2, 3.85, 3.5].map(y => [new THREE.BoxGeometry(0.3, 0.05, 0.16), '#111', M4(0, y + 0.16, 0.22)]), [new THREE.CylinderGeometry(0.16, 0.2, 0.3, 8), '#3d4146', M4(0, 0.15, 0)]]);
  const im = new THREE.InstancedMesh(pole, MAT({ vertexColors: true, rough: 0.6, metal: 0.3 }), N); im.castShadow = SHADOWS; const lg = new THREE.CircleGeometry(0.12, 14); lg.translate(0, 0, 0.152);
  TL.lens = [4.2, 3.85, 3.5].map(y => { const g = lg.clone(); g.translate(0, y, 0); const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, toneMapped: false }), N); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); return m; });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(); let i = 0;
  for (const L of TL.list) for (const P of L.poles) { q.setFromAxisAngle(Y, P[2]); m4.compose(p.set(P[0], 0, P[1]), q, one); im.setMatrixAt(i, m4); for (const m of TL.lens) m.setMatrixAt(i, m4); addSeg(P[0] - 0.12, P[1], P[0] + 0.12, P[1]); P[4] = i++; }
  scene.add(im, ...TL.lens); TL.pole = im; console.log('trafik ışığı', TL.list.length, 'direk', N); stepTLights(true); }
const TLC = [[0.07, 0.015, 0.01], [1.6, 0.08, 0.04]], TLY = [[0.07, 0.05, 0.01], [1.6, 0.85, 0.02]], TLG = [[0.01, 0.06, 0.03], [0.1, 1.5, 0.45]];
function stepTLights(force) { if (!TL.lens) return; const now = Date.now(); if (!force && now - (TL.last || 0) < 250) return; TL.last = now; const [r, y, g] = TL.lens, ca = [r.instanceColor.array, y.instanceColor.array, g.instanceColor.array];
  for (const L of TL.list) { const ph = [tlPhase(L, 0), tlPhase(L, 1)]; for (const P of L.poles) { const s = ph[P[3]], i = P[4] * 3; ca[0].set(TLC[s === 0 ? 1 : 0], i); ca[1].set(TLY[s === 1 ? 1 : 0], i); ca[2].set(TLG[s === 2 ? 1 : 0], i); } }
  for (const m of TL.lens) m.instanceColor.needsUpdate = true;
  // kırmızıda geçen oyuncu
  const c = me.car; if (c && Math.abs(c.v) > 7) { for (const L of TL.list) { const dx = c.x - L.x, dz = c.z - L.z; if (dx * dx + dz * dz > 400) continue; const gp = tlGroup(L, c.yaw), was = L.redIn; if (tlPhase(L, gp) === 0 && dx * dx + dz * dz < 64 && !was && (TL.redT || 0) < now) { TL.redT = now + 15000; toast('🚦 Kırmızı ışıkta geçtin!', 1800); stat('red'); } } } }
// trafik arabası: önündeki düğüm kırmızı ışıklı kavşaksa dur
function tlStop(c) { const w = TG.ways[c.w], end = w.R[c.i + c.dir], st = w.R[c.i]; if (!end) return 99; const L = TL.byNode.get(tKey(end)); if (!L || TL.byNode.get(tKey(st)) === L) return 99;
  const rem = c.L - c.s; if (rem > 45) return 99; const ph = tlPhase(L, tlGroup(L, c.yaw)); if (ph === 2) return 99; if (ph === 1 && rem < Math.max(6, c.v * 1.3)) return 99; return Math.max(0, rem - 3.5); }
// ---------- KORNA ----------
const HORN = { on: false, snd: new Map() };
function hornSound(c, on) { const S = HORN.snd.get(c); if (!on) { if (S) { const t = AC.currentTime; S.g.gain.setTargetAtTime(0, t, 0.03); setTimeout(() => { try { S.o1.stop(); S.o2.stop(); } catch (e) {} }, 200); HORN.snd.delete(c); } return; }
  if (S) return; const ac = audio(); if (!ac) return; const g = ac.createGain(), f = ac.createBiquadFilter(), o1 = ac.createOscillator(), o2 = ac.createOscillator(), big = ['minibus', 'proace', 'pickup', 'suv', 'xc90'].includes(c.ty), moto = CAR_SPECS[c.ty]?.moto;
  o1.type = o2.type = 'sawtooth'; o1.frequency.value = moto ? 520 : big ? 330 : 410; o2.frequency.value = moto ? 640 : big ? 415 : 510; f.type = 'lowpass'; f.frequency.value = 1300; f.Q.value = 0.8;
  const d = c === me.car ? 0 : Math.hypot(c.x - me.x, c.z - me.z), vol = 0.07 / (1 + d / 18); o1.connect(f); o2.connect(f); f.connect(g); g.connect(masterOut()); g.gain.value = 0; g.gain.setTargetAtTime(vol, ac.currentTime, 0.015); o1.start(); o2.start(); HORN.snd.set(c, { o1, o2, g }); }
function setHorn(on) { const c = me.car; if (!c) on = false; if (HORN.on === on) return; HORN.on = on; const tc = HORN.car; HORN.car = on ? c : null; if (on) { hornSound(c, true); hornScare(c); } else if (tc) hornSound(tc, false); if (tc || c) sendCE(on ? c : tc, 'hn', { on: on ? 1 : 0 }); }
function hornScare(c) { if (net.mode === 'client') return; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
  for (const q of peds) { if (q.st !== 'walk') continue; const dx = q.x - c.x, dz = q.z - c.z, f = dx * fx + dz * fz; if (f > 0 && f < 16 && Math.abs(dx * fz - dz * fx) < 4) { q.flinch = 0.3; q.st = 'flee'; q.t = 0; talk(q.ch, 1.3); q.fx = c.x; q.fz = c.z; } } }

// ---------- trafik: yol ağında sağdan giden, öndekine göre yavaşlayan arabalar (her oyuncuda yerel) ----------
const traffic = []; const TRAF_N = LOW ? 10 : 24, TRAF_MAX = LOW ? 26 : 44; let TG = null;
// online: trafik ve yayaları sadece host yönetir, herkes aynısını görür. Host tüm oyuncuların çevresini doldurur.
function plrs() { const a = [[me.x, me.z]]; for (const o of Object.values(net.others)) a.push([o.target.x, o.target.z]); return a; }
function nearAnyP(x, z, r) { const r2 = r * r; for (const p of plrs()) if ((p[0] - x) ** 2 + (p[1] - z) ** 2 < r2) return true; return false; }
// birden çok oyuncu: bir oyuncunun çevresi boşsa, kalabalık olanın görüş dışındaki bir arabasını/yayasını ona taşı
function balanceNear(items, alive, P, R, quota, far, respawnAt) { if (P.length < 2) return; const cnt = P.map(() => 0), own = [];
  for (const it of items) { if (!alive(it)) continue; let bi = -1, bd = R * R; for (let i = 0; i < P.length; i++) { const d = (it.x - P[i][0]) ** 2 + (it.z - P[i][1]) ** 2; if (d < bd) { bd = d; bi = i; } } if (bi >= 0) { cnt[bi]++; own.push([it, bi, bd]); } }
  const need = cnt.findIndex(c => c < quota - 1); if (need < 0) return; let rich = 0; for (let i = 1; i < P.length; i++) if (cnt[i] > cnt[rich]) rich = i; if (cnt[rich] <= quota) return;
  let pick = null, pd = far * far; for (const [it, bi, d] of own) if (bi === rich && d > pd) { pd = d; pick = it; } if (pick) respawnAt(pick, P[need]); }
const trafN = () => Math.max(2, Math.round(TRAF_N * GFX.traf)), trafM = () => Math.max(4, Math.round(TRAF_MAX * GFX.traf));
function trafWant() { return net.mode === 'host' ? Math.min(trafM(), trafN() + 8 * Object.keys(net.others).length) : trafN(); }
function newTrafSlot(i, ty, cs) { if (!ty) { ty = pickCarType(Math.random()); if (i % 6 === 0) ty = 'taxi'; if (i % 11 === 5) ty = 'minibus'; } if (cs == null) cs = Math.floor(Math.random() * 1000);
  return { id: 't' + i, sl: i, ty, cs, mesh: carMesh(carColor(ty, cs / 1000), ty), x: 0, z: 0, yaw: 0, v: 0, steer: 0, vis: false, traffic: true, npc: true, si: i % 6, shirt: PED_SHIRTS[i % 6] }; }
function packTraffic(px, pz) { const o = []; for (const c of traffic) { if (!c.vis || (c.x - px) ** 2 + (c.z - pz) ** 2 > 380 * 380) { o.push(0); continue; }
    o.push([CAR_TYPES.indexOf(c.ty), c.cs, Math.round(c.x * 10), Math.round(c.z * 10), Math.round(c.yaw * 1000), Math.round(c.v * 10), (c.gb || 0) | (c.drvDead ? 16 : 0) | (c.npc ? 32 : 0), c.si || 0]); } return o; }
function applyTraffic(a) { const now = performance.now();
  for (let i = 0; i < a.length; i++) { const e = a[i]; let c = traffic[i]; if (!e) { if (c) c.vis = false; continue; }
    while (traffic.length < i) { const g = newTrafSlot(traffic.length); g.vis = false; traffic.push(g); }
    const ty = CAR_TYPES[e[0]] || 'sedan'; if (!c || c.ty !== ty || c.cs !== e[1]) traffic[i] = c = newTrafSlot(i, ty, e[1]);
    if (c.hideT > now) { c.vis = false; continue; }
    const x = e[2] / 10, z = e[3] / 10, yaw = e[4] / 1000; if (!c.vis || (c.x - x) ** 2 + (c.z - z) ** 2 > 400) { c.x = x; c.z = z; c.yaw = yaw; c.mesh.position.set(x, 0, z); c.mesh.rotation.y = yaw; }
    c.vis = true; c.nx = x; c.nz = z; c.nyaw = yaw; c.nv = e[5] / 10; c.v = c.nv; c.pt = 0; c.gb = e[6] & 15; c.drvDead = !!(e[6] & 16); c.npc = !!(e[6] & 32); c.si = e[7]; c.shirt = PED_SHIRTS[e[7]] || '#3b5f8a'; }
  for (let i = a.length; i < traffic.length; i++) traffic[i].vis = false; }
function stepTrafficRemote(dt) { const k = Math.min(1, dt * 8);
  for (const c of traffic) { if (!c.vis || c.nx === undefined || c.hold) continue; c.pt += dt; const la = Math.min(c.pt, 0.35);
    const ex = c.nx + Math.sin(c.nyaw) * c.nv * la, ez = c.nz + Math.cos(c.nyaw) * c.nv * la, ox = c.x, oz = c.z; c.x += (ex - c.x) * k; c.z += (ez - c.z) * k;
    let d = c.nyaw - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * k; c.steer = Math.max(-0.5, Math.min(0.5, d * 2));
    c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw; spinWheels(c, Math.hypot(c.x - ox, c.z - oz)); } }
function applyCarEv(m) { const c = m.tr ? traffic[m.i] : cars[m.i]; if (!c) return; if (m.t === 'gl') c.gb = (c.gb || 0) | (1 << m.q); else { c.npc = false; c.drvDead = true; if (net.mode !== 'client') panicPeds(c.x, c.z, 40); } }
const TSPD = { tertiary: 10, secondary: 12, primary: 14, trunk: 19, motorway: 22 };
const tKey = v => Math.round(v[0] * 2) + ',' + Math.round(v[1] * 2);
function buildTrafficGraph() {
  const ways = [], nodes = new Map(), segs = [];
  for (const cls of Object.keys(TSPD)) for (const [f, e] of (MAP.r[cls] || [])) { const R = dec(e); if (R.length < 2) continue;
    const wi = ways.push({ cls, br: f & 1, R, hw: roadSpec(cls, f)[0] / 2, ow: f & 2 ? 1 : f & 4 ? -1 : 0, sp: TSPD[cls] }) - 1;
    R.forEach((v, vi) => { const k = tKey(v); let a = nodes.get(k); if (!a) nodes.set(k, a = []); a.push([wi, vi]); if (vi + 1 < R.length) segs.push([wi, vi]); }); }
  TG = { ways, nodes, segs };
}
function tLane(c) { const w = TG.ways[c.w]; if (!w.ow) return Math.max(1.6, w.hw * 0.42); const nl = Math.max(1, Math.round(w.hw * 2 / 3.4)); return -w.hw + (c.lane % nl + 0.5) * w.hw * 2 / nl; }
function tSpawn(c, px, pz) {
  for (let k = 0; k < 120; k++) { const [wi, vi] = TG.segs[Math.floor(Math.random() * TG.segs.length)]; const w = TG.ways[wi], a = w.R[vi], b = w.R[vi + 1];
    const d2 = (a[0] - px) ** 2 + (a[1] - pz) ** 2; if (d2 > 260 * 260 || d2 < 50 * 50 || nearAnyP(a[0], a[1], 50)) continue;
    const dir = w.ow ? w.ow : (Math.random() < .5 ? 1 : -1); c.w = wi; c.i = dir > 0 ? vi : vi + 1; c.dir = dir; c.s = Math.random() * Math.hypot(b[0] - a[0], b[1] - a[1]); c.lane = Math.floor(Math.random() * 4);
    tPos(c); if (traffic.some(o => o !== c && o.vis && (o.x - c.x) ** 2 + (o.z - c.z) ** 2 < 15 * 15)) continue;
    c.x = c.tx2; c.z = c.tz2; c.yaw = c.ty2; c.v = w.sp * 0.6; c.vis = true; c.npc = true; c.drvDead = false; c.gb = 0; c.pm = 0; c.pd = null; c.stuck = 0; c.ghost = 0; c.knocked = false; c.pvx = c.pvz = c.pw = 0; c.hp = CAR_HP; c.wreck = c.sunk = c.sinking = c.flipBack = false; c.burn = 0; c.dn = null; c.tb = 0; c.fr = c.frv = c.sinkY = c.wy = c.vy = 0; c.gy = groundH(c.x, c.z, 99, w.cls) || 0.15; c.gx = c.x; c.gz = c.z; return true; }
  c.vis = false; return false; }
function tSeg(c) { const R = TG.ways[c.w].R; return [R[c.i], R[c.i + c.dir]]; }
function tPos(c) { const [a, b] = tSeg(c); const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, lo = tLane(c);
  c.tx2 = a[0] + ux * c.s - uz * lo; c.tz2 = a[1] + uz * c.s + ux * lo; c.ty2 = Math.atan2(ux, uz); c.L = L; }
function tNext(c) { // segment bitti: aynı yolda devam ya da kavşakta dön
  const w = TG.ways[c.w], end = w.R[c.i + c.dir], [a] = tSeg(c), hx = end[0] - a[0], hz = end[1] - a[1], hl = Math.hypot(hx, hz) || 1;
  const opts = []; const ok = (wj, d) => !TG.ways[wj].ow || TG.ways[wj].ow === d;
  for (const [wj, vj] of TG.nodes.get(tKey(end)) || []) { const R = TG.ways[wj].R;
    for (const d of [1, -1]) { const nv = R[vj + d]; if (!nv || !ok(wj, d)) continue; const dx = nv[0] - end[0], dz = nv[1] - end[1], L = Math.hypot(dx, dz) || 1; const dot = (dx * hx + dz * hz) / (L * hl); if (dot < -0.5) continue;
      opts.push([wj, vj, d, wj === c.w ? 3 : 1]); } }
  if (!opts.length) { if (!w.ow) { const ei = c.i + c.dir; c.dir = -c.dir; c.i = ei; c.s = 0; return; } c.vis = false; return; }
  let tot = 0; for (const o of opts) tot += o[3]; let r = Math.random() * tot; let pick = opts[0]; for (const o of opts) { r -= o[3]; if (r <= 0) { pick = o; break; } }
  c.w = pick[0]; c.i = pick[1]; c.dir = pick[2]; c.s = 0; }
function stepTraffic(dt) {
  if (net.mode === 'client') { stepTrafficRemote(dt); return; }
  if (!TG) return; const px = me.x, pz = me.z;
  for (const c of traffic) { if (!c.vis || c.knocked || c.hold) continue; if (c.drvDead) { c.v = Math.max(0, c.v - 8 * dt); if (c.v > 0) { c.x += Math.sin(c.yaw) * c.v * dt; c.z += Math.cos(c.yaw) * c.v * dt; c.mesh.position.set(c.x, 0, c.z); spinWheels(c, c.v * dt); } continue; } const w = TG.ways[c.w]; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    // önündeki engel: araba, oyuncu, diğer oyuncular
    let free = 40; const chk = (ox, oz, rw) => { const dx = ox - c.x, dz = oz - c.z, f = dx * fx + dz * fz; if (f < 0.5 || f > 40) return; const lat = Math.abs(dx * fz - dz * fx); if (lat < rw) free = Math.min(free, f); };
    if (c.ghost <= 0) { for (const o of traffic) if (o !== c && o.vis) chk(o.x, o.z, 2.0); for (const o of cars) if (o && (o.vis || o.driver)) chk(o.x, o.z, 2.0); if (!me.car && !me.dead) chk(px, pz, 1.6);
      for (const o of Object.values(net.others)) chk(o.x, o.z, 1.6); } else c.ghost -= dt;
    if (TL.list.length) { const sd = tlStop(c); if (sd < 99) free = Math.min(free, sd + 7); }
    const vt = free < 7 ? 0 : Math.min(w.sp, CAR_SPECS[c.ty].vmax * 0.5, (free - 7) * 0.9);
    c.v += Math.max(-9 * dt, Math.min(3 * dt, vt - c.v)); if (c.v < 0) c.v = 0;
    if (c.v < 0.3 && vt < 0.3) { c.stuck += dt; if (c.stuck > 7) { c.ghost = 2.5; c.stuck = 0; } } else c.stuck = 0;
    c.s += c.v * dt; let guard = 0; while (c.vis && c.s >= c.L && guard++ < 4) { const over = c.s - c.L; tNext(c); if (!c.vis) break; c.s = over; tPos(c); } if (!c.vis) continue;
    tPos(c); const k = Math.min(1, dt * 6); const ox = c.x, oz = c.z; c.x += (c.tx2 - c.x) * k; c.z += (c.tz2 - c.z) * k;
    const mv = Math.hypot(c.x - ox, c.z - oz); if (mv > 0.01) { const ty = Math.atan2(c.x - ox, c.z - oz); let d = ty - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 8); c.steer = Math.max(-0.5, Math.min(0.5, d * 2)); }
    c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw; spinWheels(c, c.v * dt); }
}
function updateTraffic(px, pz) { if (net.mode === 'client') return; if (!TG) buildTrafficGraph(); const P = plrs();
  for (const c of traffic) if (c.vis && !nearAnyP(c.x, c.z, 330)) c.vis = false;
  const cap = P.length === 1 ? trafN() : Math.min(trafM(), trafN() + 8 * (P.length - 1)), quota = P.length === 1 ? trafN() : Math.max(8, Math.floor(cap / P.length));
  const cnt = P.map(() => 0); for (const c of traffic) { if (!c.vis) continue; let bi = -1, bd = 260 * 260; for (let i = 0; i < P.length; i++) { const d = (c.x - P[i][0]) ** 2 + (c.z - P[i][1]) ** 2; if (d < bd) { bd = d; bi = i; } } if (bi >= 0) cnt[bi]++; }
  let budget = 6;
  for (let i = 0; i < P.length && budget > 0; i++) while (cnt[i] < quota && budget-- > 0) {
    let c = traffic.find(c => !c.vis && !c.tried); if (!c && traffic.length < cap) { c = newTrafSlot(traffic.length); traffic.push(c); }
    if (!c) { balanceNear(traffic, c => c.vis, P, 260, quota, 150, (c, p) => { c.drvDead = false; c.gb = 0; c.pm = 0; c.pd = null; c.npc = true; tSpawn(c, p[0], p[1]); }); break; }
    c.drvDead = false; c.gb = 0; c.pm = 0; c.pd = null; c.npc = true; if (tSpawn(c, P[i][0], P[i][1])) cnt[i]++; else c.tried = 1; }
  for (const c of traffic) c.tried = 0; }
function updateCarVis(px, pz) { const lim = (LOW ? 170 : 280) ** 2; for (const c of cars) c.vis = !c.ph && (c === me.car || (c.x - px) ** 2 + (c.z - pz) ** 2 < lim); updateTraffic(px, pz); }

// ---------- oyuncu ----------
const me = { id: 'me', name: 'Oyuncu', x: 0, y: 0, z: 0, vy: 0, yaw: 0, pitch: -0.15, car: null, run: false, phase: 0, moving: 0, color: '#ffb636' };
let fps = false, mesh;
const keys = {};
const input = { mx: 0, mz: 0, jump: false, gas: 0, brake: 0, hb: 0, nos: 0 };
function lockLand() { try { screen.orientation?.lock?.('landscape')?.catch?.(() => {}); } catch (e) {} }
function goFull(enterOnly) { const d = document.documentElement; const quiet = enterOnly === true; try { if (document.fullscreenElement || document.webkitFullscreenElement) { if (!quiet) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else lockLand(); } else { const f = d.requestFullscreen || d.webkitRequestFullscreen; if (!f) { if (!quiet) toast('Tam ekran bu tarayıcıda yok (iPhone ise: Paylaş → Ana Ekrana Ekle)'); return; } const r = f.call(d, { navigationUI: 'hide' }); if (r && r.then) r.then(lockLand, () => { if (!quiet) toast('Tam ekran açılamadı'); }); else lockLand(); } } catch (e) { if (!quiet) toast('Tam ekran açılamadı'); } }
if (IS_TOUCH) { document.documentElement.classList.add('touch'); document.getElementById('rotOk')?.addEventListener('click', () => document.documentElement.classList.add('rotok')); }
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());

// ---------- kontroller ----------
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return; if ((e.code === 'Escape' || e.code === 'KeyP') && uiBlock()) { if (PHOTO.on) { if (e.code === 'Escape') exitPhoto(); return; } if (BUILD) endBuild(); else if (STYLE) styleDone(false); else if (SHOW) closeShow(); else closeUI(); unlockT = performance.now(); return; }
  if (e.code === 'Escape' || e.code === 'KeyP') { if (started && performance.now() - unlockT > 350) { if (!$('bigmap').classList.contains('hidden')) toggleMap(); else togglePause(); } return; } if (paused) return; keys[e.code] = true;
  if (SHOW) { keys[e.code] = false; if (e.code === 'ArrowLeft' || e.code === 'KeyA') showNav(-1); if (e.code === 'ArrowRight' || e.code === 'KeyD') showNav(1); if (e.code === 'Enter') { if (SHOW.kind === 'galeri') showBuy(); else showApply(); } return; }
  if (PHOTO.on) { if (e.code === 'Space') { keys[e.code] = false; e.preventDefault(); photoShot(); } else if (e.code === 'KeyH') photoPanel(); return; }
  if (uiBlock()) { keys[e.code] = false; if (e.code === 'KeyB') bizKey(); if (BUILD && e.code === 'KeyR') { BUILD.r = (BUILD.r + 1) % 4; updGhost(); } return; }
  if (DBG && (e.code === 'F8' || e.code === 'F9')) { keys[e.code] = false; e.preventDefault(); if (e.code === 'F8') zScan(); else zNext(); return; }
  if (e.code === 'KeyT' || e.code === 'Enter' || e.code === 'NumpadEnter') { keys[e.code] = false; e.preventDefault(); chatOpen(); return; }
  if (e.code === 'KeyV') toggleCam(); if (e.code === 'KeyH' || e.code === 'KeyL') toggleLights(); if ((e.code === 'KeyQ' || e.code === 'KeyN') && me.car) setHorn(true); if (e.code === 'KeyE' || e.code === 'KeyF') { if (!bizUse()) toggleCar(); } if (e.code === 'KeyM') toggleMap(); if (e.code === 'KeyB') bizKey(); if (e.code === 'KeyG') openGarage(); if (e.code === 'KeyJ') openProfile(); if (e.code === 'KeyK') enterPhoto();
  if (e.code === 'Space') input.jump = true;
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyQ' || e.code === 'KeyN') setHorn(false); });
canvas.addEventListener('click', () => { if (!IS_TOUCH && started && !paused && !uiBlock() && $('bigmap').classList.contains('hidden')) canvas.requestPointerLock?.(); });
// ---------- duraklatma / oyundan ayrılma menüsü ----------
let paused = false;
document.addEventListener('pointerlockerror', () => { if (started && !IS_TOUCH) toast('Kamerayı döndürmek için ekrana bir kez tıkla', 2500); }); // tarayıcı fare kilidini vermediyse kamera sabit kalıyordu, sessizce
let unlockT = 0; document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) unlockT = performance.now(); if (!document.pointerLockElement && started && !paused && !uiBlock() && !CHAT.open && $('bigmap').classList.contains('hidden') && !me.dead) setPause(true); });
function togglePause() { setPause(!paused); }
function setPause(on) { paused = on; $('pause').classList.toggle('hidden', !on); gun.fire = false; for (const k in keys) keys[k] = false; input.mx = input.mz = input.gas = input.brake = input.hb = input.nos = 0;
  if (on) { document.exitPointerLock?.(); $('pSet').classList.add('hidden'); $('pKeys').classList.add('hidden'); $('pMain').classList.remove('hidden'); $('pLeave').textContent = 'Ana menüye dön'; $('pLeave').dataset.sure = '';
    $('pInfo').innerHTML = net.mode === 'solo' ? 'Tek başına · oyun durdu' : `Oda <b>${net.code}</b> · ${1 + Object.keys(net.others).length}/4 oyuncu · <span style="opacity:.75">online'da oyun durmaz</span>`;
    $('pCopy').classList.toggle('hidden', net.mode === 'solo'); }
  else if (!IS_TOUCH) canvas.requestPointerLock?.(); }
function leaveGame() { const b = $('pLeave'); if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = net.mode === 'solo' ? 'Emin misin? (konumun kaydedildi)' : 'Emin misin? Odadan çıkacaksın'; return; }
  saveEco(); try { sessionStorage.removeItem('bdz_resume'); } catch (e) {} try { for (const c of net.conns) c.close(); net.host?.close(); net.peer?.destroy(); } catch (e) {}
  const u = new URL(location.href); u.searchParams.delete('oda'); location.href = u.toString(); }
function setupPause() {
  const on = (id, f) => { const e = $(id); e.addEventListener('click', ev => { ev.stopPropagation(); f(); }); };
  on('pResume', () => setPause(false)); on('pLeave', leaveGame); on('tPause', () => setPause(true));
  on('pSetB', () => { $('pMain').classList.add('hidden'); $('pSet').classList.remove('hidden'); }); on('pProfB', () => openProfile()); on('pPhotoB', () => { setPause(false); enterPhoto(); }); on('pKeysB', () => { $('pMain').classList.add('hidden'); $('pKeys').classList.remove('hidden'); });
  for (const id of ['pSetBack', 'pKeysBack']) on(id, () => { $('pSet').classList.add('hidden'); $('pKeys').classList.add('hidden'); $('pMain').classList.remove('hidden'); });
  on('pCopy', () => { const l = location.href.split('?')[0] + '?oda=' + net.code; (navigator.clipboard?.writeText(l) || Promise.reject()).then(() => toast('Link kopyalandı', 1500), () => prompt('Oda linki:', l)); });
  const sl = (id, key, fmt, apply) => { const e = $(id), v = $(id + 'V'); e.value = SET[key]; v.textContent = fmt(SET[key]); e.oninput = () => { SET[key] = +e.value; v.textContent = fmt(SET[key]); store.set('bdz_' + key, e.value); apply && apply(); }; };
  sl('sSens', 'sens', x => x.toFixed(2) + 'x'); sl('sVol', 'vol', x => x + '%', () => { if (MG) masterOut(); click(1200, 0.04, 0.2); }); sl('sAmb', 'amb', x => x + '%'); sl('sFov', 'fov', x => x + '°', () => { if (!gun.scoped) { camera.fov = baseFov(); camera.updateProjectionMatrix(); } });
  $('sTod').value = SET.tod || store.get('bdz_tod') || 'dongu'; $('sTod').onchange = e => { SET.tod = e.target.value; store.set('bdz_tod', SET.tod); TOD.ek = -1; };
  setupGfx();
  $('sQual').value = QUAL; $('sQual').onchange = e => { store.set('bdz_q', e.target.value); $('sQualN').textContent = net.mode === 'solo' ? 'Kaydedildi, ana menüye dönünce uygulanır' : 'Kaydedildi, odadan çıkıp girince uygulanır'; };
}
// ---------- GRAFİK AYARLARI (hemen uygulanır): çözünürlük, görüş, gölge, parlama, ortam gölgesi, renk filtresi, trafik/yaya yoğunluğu, FPS sınırı ----------
function saveGfx() { store.set('bdz_gfx', JSON.stringify(GFX)); }
function applyGfx() { renderer.setPixelRatio(BASE_PR * GFX.res / 100); composer?.setPixelRatio(renderer.getPixelRatio()); fitView();
  scene.fog.near = VIEW * 0.3 * GFX.view; scene.fog.far = VIEW * 1.02 * GFX.view; camera.far = (VIEW + 400) * Math.max(0.7, GFX.view); camera.updateProjectionMatrix();
  sun.castShadow = SHADOWS && !!GFX.sh; if (gtao) gtao.enabled = !!GFX.ao; if (TONE) TONE.enabled = !!GFX.tone; if (BLOOM) BLOOM.enabled = !INT && !!GFX.bloom; }
function setupGfx() { const P = $('gfxBox'); if (!P) return; const opt = (id, key, list) => { const e = $(id); e.innerHTML = list.map(([v, n]) => `<option value="${v}">${n}</option>`).join(''); e.value = String(GFX[key]); e.onchange = () => { GFX[key] = +e.value; saveGfx(); applyGfx(); }; };
  const chk = (id, key, ok, why) => { const e = $(id); e.checked = ok && !!GFX[key]; e.disabled = !ok; if (!ok) e.parentElement.title = why; e.parentElement.classList.toggle('dis', !ok); e.onchange = () => { GFX[key] = e.checked ? 1 : 0; saveGfx(); applyGfx(); }; };
  const r = $('gRes'), rv = $('gResV'); r.value = GFX.res; rv.textContent = GFX.res + '%'; r.oninput = () => { GFX.res = +r.value; rv.textContent = GFX.res + '%'; }; r.onchange = () => { saveGfx(); applyGfx(); };
  opt('gView', 'view', [[0.55, 'Yakın (hızlı)'], [0.8, 'Orta'], [1, 'Uzak']]); opt('gTraf', 'traf', [[0.4, 'Az'], [1, 'Normal'], [1.5, 'Kalabalık']]); opt('gPed', 'ped', [[0.4, 'Az'], [1, 'Normal'], [1.6, 'Kalabalık']]); opt('gFps', 'fps', [[0, 'Sınırsız'], [60, '60 FPS'], [30, '30 FPS (pil tasarrufu)']]);
  const q = 'Grafik kalitesi Yüksek olunca açılır'; chk('gSh', 'sh', SHADOWS, q); chk('gBloom', 'bloom', !!BLOOM, q); chk('gAo', 'ao', !!gtao, q); chk('gTone', 'tone', !!TONE, q); chk('gAuto', 'auto', true, '');
  $('gReset').onclick = e => { e.stopPropagation(); Object.assign(GFX, { res: 100, view: 1, sh: 1, bloom: 1, ao: 1, tone: 1, traf: 1, ped: 1, fps: 0, auto: 1 }); saveGfx(); applyGfx(); setupGfx(); toast('Grafik ayarları sıfırlandı', 1200); }; }
// ---------- FOTO MODU (K): serbest kamera, zaman durdurma, saat, filtre, odak uzaklığı, eğim, sinema şeridi, PNG indirme ----------
const PH_FIL = [['', 'Normal'], ['saturate(1.45) contrast(1.08)', 'Canlı'], ['sepia(.25) saturate(1.3) brightness(1.03)', 'Sıcak'], ['hue-rotate(-12deg) saturate(1.1) brightness(1.04)', 'Soğuk'], ['sepia(.4) contrast(.9) brightness(1.08) saturate(.8)', 'Vintage'], ['sepia(.85) contrast(1.05)', 'Sepya'], ['grayscale(1) contrast(1.12)', 'Siyah-beyaz'], ['grayscale(1) contrast(1.6) brightness(.88)', 'Noir']];
function enterPhoto() { if (PHOTO.on || !started || me.dead || paused) return; PHOTO.on = true; document.exitPointerLock?.(); const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
  Object.assign(PHOTO, { x: camera.position.x, y: camera.position.y, z: camera.position.z, yaw: e.y, pitch: e.x, roll: 0, fov: camera.fov, ox: me.x, oz: me.z, y0: camera.position.y, h: null, mv: {}, fov0: camera.fov });
  document.body.classList.add('photo'); $('photo').classList.remove('hidden', 'min'); photoUI(); toast('📷 Foto modu · ESC: çık', 1500); }
function exitPhoto() { if (!PHOTO.on) return; PHOTO.on = false; PHOTO.h = null; TOD.ek = -1; canvas.style.filter = ''; mesh.visible = !fps && !me.car && !me.ride; camera.fov = PHOTO.fov0; camera.updateProjectionMatrix(); camera.rotation.z = 0;
  document.body.classList.remove('photo'); $('photo').classList.add('hidden'); $('lbox').classList.add('hidden'); for (const k in keys) keys[k] = false; unlockT = performance.now(); if (!IS_TOUCH) canvas.requestPointerLock?.(); }
function photoPanel() { $('photo').classList.toggle('min'); }
function photoCam(dt) { const P = PHOTO, sp = (keys.ShiftLeft || keys.ShiftRight ? 16 : 5) * dt, fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw), rx = Math.cos(P.yaw), rz = -Math.sin(P.yaw);
  const f = (keys.KeyW || keys.ArrowUp || P.mv.f ? 1 : 0) - (keys.KeyS || keys.ArrowDown || P.mv.b ? 1 : 0), r = (keys.KeyD || keys.ArrowRight || P.mv.r ? 1 : 0) - (keys.KeyA || keys.ArrowLeft || P.mv.l ? 1 : 0), u = (keys.KeyE || P.mv.u ? 1 : 0) - (keys.KeyQ || P.mv.d ? 1 : 0);
  P.x += (fx * f + rx * r) * sp; P.z += (fz * f + rz * r) * sp; P.y = Math.max(P.y0 - 25, Math.min(P.y0 + 60, P.y + u * sp)); const dx = P.x - me.x, dz = P.z - me.z, d = Math.hypot(dx, dz), R = 60; if (d > R) { P.x = me.x + dx / d * R; P.z = me.z + dz / d * R; }
  camera.position.set(P.x, P.y, P.z); camera.rotation.set(P.pitch, P.yaw, P.roll * Math.PI / 180, 'YXZ'); if (camera.fov !== P.fov) { camera.fov = P.fov; camera.updateProjectionMatrix(); } mesh.visible = !P.hide && !me.car && !me.ride; camera.updateMatrixWorld(); }
function photoUI() { const P = PHOTO, solo = net.mode === 'solo', hh = Math.round(todHour() * 2) / 2;
  $('phBody').innerHTML = `<label>Odak (FOV) <b id="phFv">${Math.round(P.fov)}°</b></label><input type="range" id="phFov" min="12" max="100" value="${Math.round(P.fov)}">
    <label>Eğim <b id="phRv">0°</b></label><input type="range" id="phRoll" min="-30" max="30" value="0">
    <label>Saat <b id="phHv">${String(Math.floor(hh)).padStart(2, '0')}:${hh % 1 ? '30' : '00'}</b></label><input type="range" id="phH" min="0" max="23.5" step="0.5" value="${hh}">
    <label>Filtre</label><select id="phFil">${PH_FIL.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>
    <div class="gchk"><label${solo ? '' : ' class="dis" title="Online oyunda zaman durmaz"'}><input type="checkbox" id="phFrz" ${P.frz && solo ? 'checked' : ''} ${solo ? '' : 'disabled'}> Zamanı durdur</label><label><input type="checkbox" id="phHide" ${P.hide ? 'checked' : ''}> Karakteri gizle</label><label><input type="checkbox" id="phLb" ${P.lb ? 'checked' : ''}> Sinema şeridi</label><label><input type="checkbox" id="phWm" ${P.wm ? 'checked' : ''}> Beylikdüzü damgası</label></div>
    <div class="phpad">${[['u', '⤒'], ['f', '▲'], ['d', '⤓'], ['l', '◀'], ['b', '▼'], ['r', '▶']].map(([k, t]) => `<button data-mv="${k}">${t}</button>`).join('')}</div>
    <div class="phb"><button class="pri" id="phShot">📸 Çek</button><button id="phMin">👁 Gizle (H)</button><button id="phX">✕ Çık</button></div><div id="phLast"></div>`;
  $('phFil').value = P.fil; const rg = (id, f) => { $(id).oninput = e => f(+e.target.value); };
  rg('phFov', v => { P.fov = v; $('phFv').textContent = v + '°'; }); rg('phRoll', v => { P.roll = v; $('phRv').textContent = v + '°'; }); rg('phH', v => { P.h = v; TOD.ek = -1; $('phHv').textContent = String(Math.floor(v)).padStart(2, '0') + ':' + (v % 1 ? '30' : '00'); });
  $('phFil').onchange = e => { P.fil = e.target.value; canvas.style.filter = P.fil; }; canvas.style.filter = P.fil;
  $('phFrz').onchange = e => { P.frz = e.target.checked ? 1 : 0; }; $('phHide').onchange = e => { P.hide = e.target.checked ? 1 : 0; }; $('phWm').onchange = e => { P.wm = e.target.checked ? 1 : 0; };
  $('phLb').onchange = e => { P.lb = e.target.checked ? 1 : 0; $('lbox').classList.toggle('hidden', !P.lb); }; $('lbox').classList.toggle('hidden', !P.lb);
  for (const b of document.querySelectorAll('[data-mv]')) { const k = b.dataset.mv; b.onpointerdown = e => { e.preventDefault(); P.mv[k] = 1; }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => { P.mv[k] = 0; }; }
  $('phShot').onclick = photoShot; $('phMin').onclick = photoPanel; $('phX').onclick = exitPhoto; }
function setupPhoto() { let drag = null; canvas.addEventListener('pointerdown', e => { if (!PHOTO.on) return; drag = [e.clientX, e.clientY]; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!PHOTO.on || !drag) return; const k = 0.0042 * SET.sens * PHOTO.fov / 70; PHOTO.yaw -= (e.clientX - drag[0]) * k; PHOTO.pitch = Math.max(-1.45, Math.min(1.45, PHOTO.pitch - (e.clientY - drag[1]) * k)); drag = [e.clientX, e.clientY]; });
  addEventListener('pointerup', () => { drag = null; }); canvas.addEventListener('wheel', e => { if (!PHOTO.on) return; e.preventDefault(); PHOTO.fov = Math.max(12, Math.min(100, PHOTO.fov + Math.sign(e.deltaY) * 3)); const f = $('phFov'); if (f) { f.value = PHOTO.fov; $('phFv').textContent = Math.round(PHOTO.fov) + '°'; } }, { passive: false });
  $('phOpen')?.addEventListener('click', e => { e.stopPropagation(); photoPanel(); }); $('tPhoto')?.addEventListener('click', e => { e.stopPropagation(); enterPhoto(); }); }
function photoShot() { if (!PHOTO.on) return; photoCam(0); syncAoCam?.(); if (composer) composer.render(0.016); else renderer.render(scene, camera);
  const W = canvas.width, H = canvas.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); if (PHOTO.fil) g.filter = PHOTO.fil; g.drawImage(canvas, 0, 0); g.filter = 'none';
  if (PHOTO.lb) { const b = Math.round(H * 0.11); g.fillStyle = '#000'; g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); }
  if (PHOTO.wm) { const fs = Math.max(14, Math.round(H * 0.028)); g.font = `800 ${fs}px Inter, system-ui, sans-serif`; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = fs * 0.4; g.fillStyle = 'rgba(255,255,255,.9)'; g.fillText('BEYLİKDÜZÜ', W - fs, H - fs * (PHOTO.lb ? 0.6 : 0.9) - (PHOTO.lb ? Math.round(H * 0.11) : 0)); }
  const d = new Date(), p2 = n => String(n).padStart(2, '0'), name = `beylikduzu_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.png`;
  c.toBlob(bl => { if (!bl) { toast('Fotoğraf kaydedilemedi', 1500); return; } const u = URL.createObjectURL(bl), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    const L = $('phLast'); if (L) L.innerHTML = `<img src="${u}" alt=""><span>Kaydedildi: ${name}</span>`; setTimeout(() => { if (!$('phLast')?.innerHTML.includes(u)) URL.revokeObjectURL(u); }, 60000); }, 'image/png');
  const fl = $('flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); click(3200, 0.02, 0.2); thump(0.25, 600); stat('foto'); addXP(2); }
setupPhoto();
setupPause();
addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { if (paused) return; me.yaw -= e.movementX * 0.0025 * SET.sens * (gun.scoped ? 0.3 : gun.ads ? 0.7 : 1); me.pitch = Math.max(-1.3, Math.min(1.2, me.pitch - e.movementY * 0.0025 * SET.sens * (gun.scoped ? 0.3 : gun.ads ? 0.7 : 1))); } });
function toggleCam() { fps = !fps; $('cross').classList.toggle('hidden', !(fps || gun.w)); toast(fps ? 'FPS kamera' : 'TPS kamera', 900); }

// dokunmatik
let stickId = null, stickC = null, lookId = null, lookP = null;
function setupTouch() {
  $('touch').classList.remove('hidden'); $('help').classList.add('hidden');
  const hold = (id, k) => { const el = $(id); const on = e => { e.preventDefault(); input[k] = 1; el.classList.add('on'); }, off = e => { input[k] = 0; el.classList.remove('on'); }; el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off); };
  hold('tGas', 'gas'); hold('tBrake', 'brake'); hold('tHb', 'hb'); hold('tNos', 'nos'); $('tLight').addEventListener('pointerdown', e => { e.preventDefault(); toggleLights(); }); { const hb = $('tHorn'); if (hb) { hb.addEventListener('pointerdown', e => { e.preventDefault(); setHorn(true); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) hb.addEventListener(ev, () => setHorn(false)); } }
  const st = $('stick'), knob = st.querySelector('i');
  st.addEventListener('pointerdown', e => { stickId = e.pointerId; const r = st.getBoundingClientRect(); stickC = [r.left + r.width / 2, r.top + r.height / 2]; st.setPointerCapture(e.pointerId); moveStick(e); });
  const moveStick = e => { if (e.pointerId !== stickId) return; let dx = e.clientX - stickC[0], dy = e.clientY - stickC[1]; const d = Math.hypot(dx, dy), mx = 55; if (d > mx) { dx *= mx / d; dy *= mx / d; } knob.style.transform = `translate(${dx}px,${dy}px)`; input.mx = dx / mx; input.mz = dy / mx; };
  st.addEventListener('pointermove', moveStick);
  const end = e => { if (e.pointerId !== stickId) return; stickId = null; input.mx = input.mz = 0; knob.style.transform = ''; };
  st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
  const lz = $('lookzone');
  lz.addEventListener('pointerdown', e => { lookId = e.pointerId; lookP = [e.clientX, e.clientY]; lz.setPointerCapture(e.pointerId); });
  lz.addEventListener('pointermove', e => { if (e.pointerId !== lookId) return; const ks = SET.sens * (gun.scoped ? 0.35 : gun.ads ? 0.7 : 1); me.yaw -= (e.clientX - lookP[0]) * 0.006 * ks; me.pitch = Math.max(-1.3, Math.min(1.2, me.pitch - (e.clientY - lookP[1]) * 0.005 * ks)); lookP = [e.clientX, e.clientY]; });
  const lend = e => { if (e.pointerId === lookId) lookId = null; }; lz.addEventListener('pointerup', lend); lz.addEventListener('pointercancel', lend);
  const tap = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); fn(); });
  tap('tFull', () => goFull());
  tap('tJump', () => input.jump = true); tap('tCar', () => { if (!bizUse()) toggleCar(); }); tap('tCam', toggleCam); tap('tMap', toggleMap);
  tap('tHol', () => setWeapon(gun.w)); // aynı silahı seçmek elden bırakır
  tap('tWep', () => { const w = nextGun(); if (!w && !gun.w) toast('Silahın yok: sanayideki silah dükkanından al', 2000); else setWeapon(w || gun.w); }); tap('tScope', () => { setScope(!(gun.scoped || gun.ads)); gun.wantScope = gun.scoped; }); tap('tReload', startReload);
  { const f = $('tFire'); f.addEventListener('pointerdown', e => { e.preventDefault(); audio(); gun.fire = true; gun.press = true; f.classList.add('on'); }); const off = () => { gun.fire = false; f.classList.remove('on'); }; f.addEventListener('pointerup', off); f.addEventListener('pointercancel', off); f.addEventListener('pointerleave', off); }
  tap('tRun', () => { me.run = !me.run; $('tRun').classList.toggle('on', me.run); });
}

// ---------- araba binme ----------
function nearestCar(r = 5) { let best = null, bd = r * r; for (const c of cars.concat(traffic)) { if (!c || !c.vis || c.wreck || c.sunk || c.sinking || (c.driver && c.driver !== me.id)) continue; const d = (c.x - me.x) ** 2 + (c.z - me.z) ** 2; if (d < bd) { bd = d; best = c; } } return best; }
function toggleCar() {
  if (STEAL) return;
  if (me.ride) { leaveRide(); return; }
  if (me.car) { const c = me.car, vx = Math.sin(c.yaw) * c.v + (c.kx || 0), vz = Math.cos(c.yaw) * c.v + (c.kz || 0); c.v = 0; c.kx = c.kz = 0; c.driver = null; screech(0); net.send({ t: 'exit', car: c.id, x: c.x, z: c.z, yaw: c.yaw });
    if (vx * vx + vz * vz > 1) { c.coast = 1; pushCar(c, vx, vz, (c.kw || 0)); sendPush(c, vx, vz, c.kw || 0); } c.kw = 0;
    const p = { x: c.x + Math.cos(c.yaw) * 2.2, z: c.z - Math.sin(c.yaw) * 2.2 }; collide(p, 0.4); if (!blocked(p.x, p.z)) { me.x = p.x; me.z = p.z; } else { me.x = c.x; me.z = c.z; }
    me.car = null; mesh.visible = !fps; $('speed').classList.add('hidden'); $('carBtns').classList.add('hidden'); $('tCar') && ($('tCar').textContent = 'Bin');
    if (!(c.sinking || c.sunk) && Math.hypot(vx, vz) < 4) { doorFx(c, 0.55); if (doorOK(c)) click(1700, 0.025, 0.15); sendCE(c, 'dr', { h: 55 }); }
    if (c.sinking || c.sunk) { me.x = c.x; me.z = c.z; me.y = -0.6; } // suda: yüzerek çık
    else { const esp = Math.hypot(vx, vz); if (esp > 9 && !INT) { me.rag = { t: 0.8 + esp / 25, vx: vx * 0.75, vz: vz * 0.75, rx: 0, sp: 6 + esp * 0.3 }; me.vy = 2.5; me.y = (c.gy || 0) + 0.3; selfHurt((esp - 9) * 2.2); } } // hızlı giderken inince yere savrulur
    return; }
  const c = nearestCar(), r = nearestRide(), d2 = q => q ? (q.x - me.x) ** 2 + (q.z - me.z) ** 2 : 1e12;
  if (r && (d2(r) < d2(c) || d2(r) < 4.5 * 4.5)) { net.requestSeat(r, st => { if (!(st >= 1)) { toast('Arabada boş koltuk yok'); return; } if (!me.car && !me.ride) enterRide(r, st); }); return; }
  if (!c) { toast('Yakında araba yok'); return; }
  if (Math.abs(c.fr || 0) > 0.6) { c.flipBack = true; c.frv = 0; sendCE(c, 'fr', { f: +c.fr.toFixed(2), w: 0, b: 1 }); toast('💪 Arabayı düzelttin', 1200); return; }
  if (c.traffic) { startSteal(c); return; }
  net.requestCar(c, ok => { if (!ok) { toast('Araba dolu'); return; } if (!me.car && !STEAL) startEnter(c); });
}
// ---------- yolcu koltuğu (online): arkadaşın sürdüğü arabaya yolcu olarak bin ----------
function nearestRide(r = 5) { if (net.mode === 'solo') return null; let best = null, bd = r * r;
  for (const c of cars) { if (!c || !c.vis || c.ph || c.traffic || !c.driver || c.driver === me.id || !net.others[c.driver]) continue; const d = (c.x - me.x) ** 2 + (c.z - me.z) ** 2; if (d < bd) { bd = d; best = c; } } return best; }
function enterRide(c, st) { setScope(false); gun.fire = false; me.ride = c; me.seat = st; { const di = seatDoor(c, st); doorFx(c, 0.35, 0, di); if (doorOK(c)) { sendCE(c, 'dr', { h: 35, i: di }); setTimeout(() => click(1700, 0.025, 0.15), 250); } } mesh.visible = false; me.yaw = c.yaw + Math.PI; $('tCar') && ($('tCar').textContent = 'İn');
  toast('🚗 ' + (net.others[c.driver]?.name || 'Arkadaşın') + ' sürüyor, yolcusun · ' + (IS_TOUCH ? 'İn' : 'E') + ': in', 2200); }
function leaveRide() { const c = me.ride; if (!c) return; const s = CARG[c.ty]?.seats?.[me.seat] || [-0.36, 0, 0]; if (!c.wreck && !(c.sinking || c.sunk)) { const di = seatDoor(c, me.seat); doorFx(c, 0.55, 0, di); if (doorOK(c)) sendCE(c, 'dr', { h: 55, i: di }); } net.send({ t: 'pexit', car: c.id, seat: me.seat }); me.ride = null; me.seat = null;
  const side = s[0] >= 0 ? 1 : -1, off = CAR_SPECS[c.ty].W / 2 + 0.8, lz = s[2], cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
  const p = { x: c.x + cy * off * side + sy * lz, z: c.z - sy * off * side + cy * lz }; collide(p, 0.4); if (!blocked(p.x, p.z)) { me.x = p.x; me.z = p.z; } else { me.x = c.x; me.z = c.z; }
  me.y = groundH(me.x, me.z, c.gy ?? 0.6); me.vy = 0; mesh.visible = !fps; $('tCar') && ($('tCar').textContent = 'Bin'); }
function stepRide(dt) { const c = me.ride; if (!c) return; if (c.ph || cars[c.id] !== c) { leaveRide(); return; } me.x = c.x; me.z = c.z; me.y = (c.gy ?? groundH(c.x, c.z)) + (c.ah || 0); me.vy = 0; me.moving = 0;
  if (!lookId && document.pointerLockElement !== canvas) { let d = (c.yaw + Math.PI) - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); me.yaw += d * Math.min(1, dt * 2.5); } }
function enterCar(c) { c.driver = me.id; me.car = c; if (TOD.night > 0.5 && !c.hl) setTimeout(() => me.car === c && !c.hl && toast('🌙 Hava karanlık · ' + (IS_TOUCH ? 'Far' : 'H') + ': farları aç', 2200), 600); lightBtn(c); c.kx = c.kz = c.kw = 0; if (c.pvx || c.pvz) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); c.v = c.pvx * fx + c.pvz * fz; c.kx = c.pvx - fx * c.v; c.kz = c.pvz - fz * c.v; c.pvx = c.pvz = c.pw = 0; c.coast = 0; } mesh.visible = false; $('speed').classList.remove('hidden'); if (IS_TOUCH) $('carBtns').classList.remove('hidden'); $('tCar') && ($('tCar').textContent = 'İn'); me.yaw = c.yaw + Math.PI; }
// ---------- GTA usulü: trafikteki arabanın şoförünü dışarı at, arabayı al ----------
// ---------- yayalar: kaldırımda yürüyenler, arabadan atılanlar; vurulunca ya da ezilince ölürler ----------
const peds = []; const SHOUTS = ['Abi ne yapıyorsun!', 'Polis çağırıyorum!', 'Arabam gitti yaa!', 'Hırsız var!', 'Kardeşim dur!', 'Bu ne ya!']; const PED_N = LOW ? 4 : IS_TOUCH ? 6 : 10;
const PED_SHIRTS = ['#3b5f8a', '#8a3b3b', '#2e6b3a', '#555', '#d9d2c3', '#1e1e1e', '#c9a227', '#6a4c93', '#e8e8e8', '#b5523b'];
const bloodM = new THREE.MeshBasicMaterial({ map: radTex('rgba(95,4,4,0.95)', 'rgba(70,0,0,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 }); const bloodG = new THREE.CircleGeometry(0.5, 20).rotateX(-Math.PI / 2);
const pools = [];
function bloodPool(x, z, r) { const m = new THREE.Mesh(bloodG, bloodM); m.position.set(x, groundH(x, z) + 0.012, z); m.scale.setScalar(0.05); scene.add(m); pools.push({ m, r, t: 0 }); if (pools.length > 30) scene.remove(pools.shift().m); return m; }
let pedSeq = 1; const pedById = new Map();
function newPed(x, z, shirt, sv, id) { const ch = makeChar(shirt, SKIN[Math.abs(sv) % 5], charLook(sv)); ch.position.set(x, groundH(x, z), z); scene.add(ch); const q = { ch, x, z, hp: 100, t: 0, ph: Math.random() * 6, dx: 1, dz: 0, st: 'walk', sp: 1.3 + Math.random() * 0.4, sv, si: Math.max(0, PED_SHIRTS.indexOf(shirt)), id: id || pedSeq++ }; peds.push(q); pedById.set(q.id, q); return q; }
function dropPed(i) { const q = peds[i]; if (q.pool) scene.remove(q.pool); scene.remove(q.ch); peds.splice(i, 1); pedById.delete(q.id); }
const PST = ['walk', 'flee', 'eject', 'dead', 'fight'];
function packPeds(px, pz) { const o = []; for (const q of peds) { if ((q.x - px) ** 2 + (q.z - pz) ** 2 > 170 * 170) continue; const st = Math.max(0, PST.indexOf(q.st)); let ex = 0;
    if (st === 3) { const fa = Math.round(Math.atan2(q.fdx || 0, q.fdz || 1) * 100); ex = fa * 2 + (q.hs ? 1 : 0); }
    o.push([q.id, Math.round(q.x * 10), Math.round(q.z * 10), Math.round(q.ch.rotation.y * 100), st, q.si, q.sv, ex]); } return o; }
function applyPeds(a) { const seen = new Set();
  for (const [id, x10, z10, an, st, si, sv, ex] of a) { seen.add(id); const x = x10 / 10, z = z10 / 10, ang = an / 100, S = PST[st]; let q = pedById.get(id);
    if (!q) { q = newPed(x, z, PED_SHIRTS[si] || '#555', sv, id); q.rem = true; q.ch.rotation.y = ang; q.vs = 0; if (S === 'dead') { q.fall = 1; q.t = 5; } }
    q.nx = x; q.nz = z; q.nang = ang;
    if (S !== q.st) { if (S === 'dead') { const hs = ex & 1, fa = (ex - hs) / 200; q.st = 'dead'; q.hp = 0; q.fdx = Math.sin(fa); q.fdz = Math.cos(fa); q.hs = !!hs; if (!q.fall) q.t = 0; q.pool = null; }
      else if (S === 'eject') { q.st = 'eject'; q.t = 0; q.x = x; q.z = z; q.dx = Math.sin(ang); q.dz = Math.cos(ang); }
      else { if (q.st === 'dead' || q.st === 'eject') resetPose(q.ch); q.st = S; q.t = 0; } }
    if ((q.x - x) ** 2 + (q.z - z) ** 2 > 400) { q.x = x; q.z = z; } }
  for (let i = peds.length - 1; i >= 0; i--) if (!seen.has(peds[i].id)) dropPed(i); }
function ejectNPC(x, z, yaw, shirt, dead = false) { const lx = Math.cos(yaw), lz = -Math.sin(yaw); const sv = (x * 13 + z * 7) | 0; const p = { x: x + lx * 1.4, z: z + lz * 1.4 }; collide(p, 0.4);
  const q = newPed(p.x, p.z, shirt || '#3b5f8a', sv); q.dx = lx; q.dz = lz; q.ch.rotation.y = yaw + Math.PI / 2; if (dead) { q.hp = 0; q.st = 'dead'; q.fall = 1; q.t = 0; q.fdx = lx; q.fdz = lz; } else { q.st = 'eject'; q.t = 0; } }
// kaldırım yürüyüşü için yol parçaları
let PSEGS = null, PGRID = null; function pedSegs() { if (PSEGS) return PSEGS; PSEGS = []; for (const cls of ['minor', 'tertiary', 'secondary', 'primary']) for (const [f, e] of (MAP.r[cls] || [])) { const R = dec(e), hw = roadSpec(cls, f)[0] / 2 + 0.9; for (let i = 0; i + 1 < R.length; i++) { const L = Math.hypot(R[i + 1][0] - R[i][0], R[i + 1][1] - R[i][1]); if (L > 6) PSEGS.push([R[i], R[i + 1], hw, L]); } } PGRID = new Map(); PSEGS.forEach((g, i) => { const k = Math.floor((g[0][0] + g[1][0]) / 200) * 1000 + Math.floor((g[0][1] + g[1][1]) / 200); let a = PGRID.get(k); if (!a) PGRID.set(k, a = []); a.push(i); }); return PSEGS; }
function spawnWalker(q, px, pz) { const S = pedSegs(); const near = []; const ci = Math.floor(px / 100), cj = Math.floor(pz / 100); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) { const a = PGRID.get(i * 1000 + j); if (a) for (const n of a) near.push(n); } if (!near.length) return q;
  for (let k = 0; k < 60; k++) { const [a, b, hw, L] = S[near[Math.floor(Math.random() * near.length)]]; const t = Math.random(), mx = a[0] + (b[0] - a[0]) * t, mz = a[1] + (b[1] - a[1]) * t, d2 = (mx - px) ** 2 + (mz - pz) ** 2; if (d2 > 85 * 85 || d2 < 25 * 25) continue;
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, sd = Math.random() < 0.5 ? 1 : -1, x = mx - uz * hw * sd, z = mz + ux * hw * sd; if (blocked(x, z) || insideBuilding(x, z) || onCarriage(x, z, 0.2)) continue;
    const dir = Math.random() < 0.5 ? 1 : -1; if (!q) q = newPed(x, z, PED_SHIRTS[Math.floor(Math.random() * PED_SHIRTS.length)], (x * 31 + z * 17) | 0); else { q.x = x; q.z = z; }
    Object.assign(q, { st: 'walk', walker: true, hp: 100, t: 0, dx: ux * dir, dz: uz * dir, sp: 1.25 + Math.random() * 0.45, ux, uz, end: L * (dir > 0 ? 1 - t : t) }); q.ch.visible = true; resetPose(q.ch); return q; } return q; }
function resetPose(ch) { const U = ch.userData; U.body.rotation.set(0, 0, 0); U.body.position.set(0, 0.93, 0); }
function updatePeds(px, pz) { if (!MAP) return; for (const q of peds) q.ch.visible = (q.x - px) ** 2 + (q.z - pz) ** 2 < 140 * 140;
  if (net.mode === 'client') return; const P = plrs(); let n = 0; for (const q of peds) if (q.walker && q.st !== 'dead') n++;
  const pick = () => { if (P.length === 1) return P[0]; let bp = P[0], bn = 1e9; for (const p of P) { let k = 0; for (const q of peds) if (q.walker && q.st !== 'dead' && (q.x - p[0]) ** 2 + (q.z - p[1]) ** 2 < 120 * 120) k++; if (k < bn) { bn = k; bp = p; } } return bp; };
  for (let i = peds.length - 1; i >= 0; i--) { const q = peds[i];
    if (!nearAnyP(q.x, q.z, 160) || (q.st === 'dead' && q.t > 45)) { if (q.walker && q.st !== 'dead') { const p = pick(); spawnWalker(q, p[0], p[1]); continue; } dropPed(i); } }
  const cnt = P.map(() => 0); for (const q of peds) { if (!q.walker || q.st === 'dead') continue; let bi = -1, bd = 120 * 120; for (let i = 0; i < P.length; i++) { const d = (q.x - P[i][0]) ** 2 + (q.z - P[i][1]) ** 2; if (d < bd) { bd = d; bi = i; } } if (bi >= 0) cnt[bi]++; }
  for (let i = 0, PN = Math.max(1, Math.round(PED_N * GFX.ped)); i < P.length; i++) for (let k = 0; k < 3 && cnt[i] < PN && n < PN * 4 + 6; k++) { const q = spawnWalker(null, P[i][0], P[i][1]); if (!q) break; cnt[i]++; n++; } }
function panicPeds(x, z, r = 45) { if (net.mode === 'client') return; for (const q of peds) if ((q.st === 'walk' || q.st === 'flee') && (q.x - x) ** 2 + (q.z - z) ** 2 < r * r) { q.st = 'flee'; q.t = 0; q.fx = x; q.fz = z; } }
// ölüm: vurulduğu yönün tersine düşer, dizler çözülür, kan göleti yayılır
function killPed(q, dx, dz, hs, sp = 0) { if (q.st === 'dead') return; q.st = 'dead'; q.hp = 0; q.t = 0; q.fdx = dx; q.fdz = dz; q.hs = hs; q.pool = null; panicPeds(q.x, q.z, 35);
  if (sp > 6) { const L = Math.hypot(dx, dz) || 1; q.fdx = dx / L * 3; q.fdz = dz / L * 3; q.fly = { vx: dx / L * sp * 0.75 + (Math.random() - 0.5) * 2, vz: dz / L * sp * 0.75 + (Math.random() - 0.5) * 2, vy: Math.min(9, 2.5 + sp * 0.28), y: 0.3, rx: 0, sp: (5 + sp * 0.4) * (Math.random() < 0.5 ? -1 : 1) }; } }
// yumruk duruşu (bizde ve yayalarda): k 0 = gard (yumruklar yüz hizasında), 0→1 sağ kol ileri uzanıp geri gelir
function punchPose(ch, k) { rigPx(ch, true); const L = ch.userData.limbs, e = Math.sin(Math.min(1, Math.max(0, k)) * Math.PI);
  L.aL.rotation.set(-1.05, 0, 0.3); L.eL.rotation.x = -1.9; L.aR.rotation.set(-0.7 - 0.9 * e, 0, -0.35 + 0.25 * e); L.eR.rotation.x = -1.8 * (1 - e); ch.userData.chest.rotation.set(0, 0.35 * e, 0); }
// kavgadaki yayanın rakibi: biz ya da (host isek) online oyunculardan biri
function foePos(id) { if (net.mode === 'solo' || id === net.myId) return me.dead ? null : { x: me.x, z: me.z, out: !!(me.car || me.ride || INT) }; const o = net.others[id]; return o && o.mesh ? { x: o.mesh.position.x, z: o.mesh.position.z, out: !o.mesh.visible } : null; }
function hitFoe(id, dmg) { thump(0.18, 110); if (net.mode === 'solo' || id === net.myId) selfHurt(dmg, 13); else if (net.mode === 'host') hostHit(id, { to: id, dmg: Math.round(dmg), w: 13 }); }
// yumruk: silahsız, yayada; önümüzdeki 1.8 m'deki yayaya vurur
const PUN = { t: 0, cd: 0 };
function punch() { if (PUN.cd > 0) return; PUN.cd = 0.5; PUN.t = 0.3; if (!fps) mesh.rotation.y = me.yaw + Math.PI; const fx = Math.sin(mesh.rotation.y), fz = Math.cos(mesh.rotation.y); click(300, 0.06, 0.12);
  let best = null, bd = 1.8; for (const q of peds) { if (q.st === 'dead' || !q.ch.visible) continue; const dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz); if (d < bd && (dx * fx + dz * fz) / (d || 1) > 0.4) { bd = d; best = q; } }
  let pl = null; if (net.mode !== 'solo') for (const [id, o] of Object.entries(net.others)) { if (!o.mesh?.visible) continue; const P = o.mesh.position, dx = P.x - me.x, dz = P.z - me.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(P.y - me.y) < 1.5 && (dx * fx + dz * fz) / (d || 1) > 0.4) { bd = d; pl = id; best = null; } }
  if (pl) { thump(0.25, 120); hitMarker(false); const m = { t: 'hit', to: pl, dmg: 12, w: 13 }; if (net.mode === 'host') hostHit(net.myId, m); else net.send(m); return; }
  if (!best) return; const dmg = 25; thump(0.25, 120); hitMarker(false); puff(best.x, 1.5, best.z, FX.dust, 3, 0.15, 1, 0.3);
  if (net.mode === 'client') { net.send({ t: 'ph', id: best.id, d: dmg, dx: +fx.toFixed(2), dz: +fz.toFixed(2), hs: 0, by: net.myId }); best.flinch = 0.25; } else hurtPed(best, dmg, fx, fz, false, net.mode === 'solo' ? 0 : net.myId); }
function hurtPed(q, dmg, dx, dz, hs, foe) { if (q.st === 'dead') return; q.hp -= dmg; q.flinch = 0.25; if (q.hp <= 0) killPed(q, dx, dz, hs);
  else if (foe != null && (q.st === 'fight' || Math.random() < 0.75)) { if (q.st !== 'fight') q.pcd = 0.5; q.st = 'fight'; q.t = 0; q.foe = foe; } // yumruk yiyen çoğu karşılık verir
  else { q.st = 'flee'; q.t = 0; q.fx = q.x - dx * 10; q.fz = q.z - dz * 10; } }
function stepPeds(dt) { COLY = 0; for (let i = peds.length - 1; i >= 0; i--) { const q = peds[i]; q.t += dt; const ch = q.ch, U = ch.userData;
    if (q.st === 'dead' && q.fly) { const F = q.fly; F.vy -= GRAV * dt; F.y += F.vy * dt; const pp = { x: q.x + F.vx * dt, z: q.z + F.vz * dt }; collide(pp, 0.3); if (!blocked(pp.x, pp.z)) { if (Math.abs(pp.x - q.x - F.vx * dt) + Math.abs(pp.z - q.z - F.vz * dt) > 0.01) { F.vx *= -0.3; F.vz *= -0.3; } q.x = pp.x; q.z = pp.z; }
      F.rx += F.sp * dt; U.body.rotation.set(F.rx, 0, 0.4); U.body.position.y = 0.6; const L = U.limbs; L.aL.rotation.set(-2 + Math.sin(q.t * 9), 0, -1.2); L.aR.rotation.set(-1.5 - Math.sin(q.t * 8), 0, 1.1); L.kL.rotation.x = 1; L.kR.rotation.x = 0.4;
      if (F.y <= 0) { F.y = 0; if (F.vy < -5) { F.vy *= -0.28; F.vx *= 0.45; F.vz *= 0.45; F.sp *= 0.5; puff(q.x, 0.3, q.z, FX.dust || FX.blood, 4, 0.3, 1.5, 0.5); } else { q.fly = null; q.fall = 1; q.t = 0.45; } }
      ch.position.set(q.x, groundH(q.x, q.z) + F.y, q.z); continue; }
    if (q.st === 'dead') { const T = q.fall ? 1 : Math.min(1, q.t / 0.55), e = T * T * (3 - 2 * T), back = ((q.fdx || 0) * Math.sin(ch.rotation.y) + (q.fdz || 0) * Math.cos(ch.rotation.y)) > 0 ? -1 : 1;
      if (q.t < 0.6 && !q.fall) animChar(ch, 0, 0, dt); const L = U.limbs; U.body.rotation.set(back * 1.5 * e, 0, (q.hs ? 0.3 : 0.12) * e); U.body.position.y = 0.93 - 0.72 * e;
      L.kL.rotation.x = 0.9 * Math.sin(e * Math.PI) + 0.15; L.kR.rotation.x = 0.6 * Math.sin(e * Math.PI) + 0.1; L.aL.rotation.set(-0.4 * e, 0, -1.1 * e); L.aR.rotation.set(-0.6 * e, 0, 0.9 * e); U.head.rotation.set(back * 0.3 * e, 0.6 * e, 0);
      if (q.t > 0.5 && !q.pool) q.pool = bloodPool(q.x + (q.fdx || 0) * back * -0.7, q.z + (q.fdz || 0) * back * -0.7, q.hs ? 1.1 : 0.9);
      if (q.t < 0.4) { const k = (0.4 - q.t) * 2.2 * dt; q.x += (q.fdx || 0) * k; q.z += (q.fdz || 0) * k; ch.position.set(q.x, groundH(q.x, q.z), q.z); } continue; }
    if (q.st === 'eject') { // arabadan çekilip yere düşer, kalkar, bağırarak kaçar
      const L = U.limbs; if (q.t < 0.35) { const e = q.t / 0.35; U.body.rotation.set(-1.45 * e * e, 0, 0.2 * e); U.body.position.y = 0.93 - 0.68 * e; L.aL.rotation.set(-1.2 * e, 0, -0.6); L.aR.rotation.set(-1.4 * e, 0, 0.6); L.kL.rotation.x = 0.6; L.kR.rotation.x = 0.3; q.x += q.dx * 2.2 * dt; q.z += q.dz * 2.2 * dt; }
      else if (q.t < 1.0) { U.body.rotation.set(-1.45, 0, 0.2); U.body.position.y = 0.25; L.aL.rotation.set(-0.3, 0, -0.9 + Math.sin(q.t * 18) * 0.2); L.aR.rotation.set(-0.2, 0, 0.9); }
      else if (q.t < 1.6) { const e = (q.t - 1.0) / 0.6; U.body.rotation.set(-1.45 * (1 - e) + 0.4 * Math.sin(e * Math.PI), 0, 0.2 * (1 - e)); U.body.position.y = 0.25 + 0.68 * e - 0.25 * Math.sin(e * Math.PI); L.kL.rotation.x = 1.6 * Math.sin(e * Math.PI); L.kR.rotation.x = 0.8 * Math.sin(e * Math.PI); L.lL.rotation.x = -1.2 * Math.sin(e * Math.PI); }
      else { q.st = 'flee'; q.t = 0; resetPose(ch); if ((q.x - me.x) ** 2 + (q.z - me.z) ** 2 < 900) toast('🗣️ ' + SHOUTS[Math.floor(Math.random() * SHOUTS.length)], 1800); }
      ch.position.set(q.x, groundH(q.x, q.z), q.z); continue; }
    if (q.rem) { // istemci: hostun gönderdiği konuma yumuşakça geç, hızına göre yürü/koş
      const ox = q.x, oz = q.z, k = Math.min(1, dt * 8); q.x += (q.nx - q.x) * k; q.z += (q.nz - q.z) * k; const v = Math.hypot(q.x - ox, q.z - oz) / Math.max(dt, 1e-3); q.vs += (v - q.vs) * Math.min(1, dt * 5);
      const mc = me.car; if (mc && Math.abs(mc.v) > 5 && !q.pk && (mc.x - q.x) ** 2 + (mc.z - q.z) ** 2 < 5.5) { q.pk = 1; net.send({ t: 'pk', id: q.id, dx: +(Math.sin(mc.yaw) * Math.sign(mc.v)).toFixed(2), dz: +(Math.cos(mc.yaw) * Math.sign(mc.v)).toFixed(2), sp: +Math.abs(mc.v).toFixed(1) }); mc.v *= 0.8; puff(q.x, 1, q.z, FX.blood, 8, 0.35, 2.5, 0.6); }
      if (!ch.visible) continue; let d = q.nang - ch.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); ch.rotation.y += d * Math.min(1, dt * 10);
      q.ph += dt * q.vs * (q.vs > 4 ? 1.25 : 2.3); ch.position.set(q.x, groundH(q.x, q.z), q.z); animChar(ch, q.ph, q.vs > 4 ? 0.95 : q.vs > 0.3 ? 0.5 : 0, dt);
      if (q.st === 'fight') { const k = (q.t % 1.1) / 0.32; punchPose(ch, q.vs < 0.5 && k < 1 ? k : 0); }
      if (q.flinch > 0) { q.flinch -= dt; U.chest.rotation.x -= q.flinch * 1.5; } continue; }
    let sp = q.sp, amt = 0.5;
    if (q.st === 'fight') { const F = foePos(q.foe), ax = F ? F.x - q.x : 0, az = F ? F.z - q.z : 0, d = Math.hypot(ax, az) || 1;
      if (!F || F.out || q.t > 20 || d > 30) { q.st = 'walk'; q.foe = null; } else { q.dx = ax / d; q.dz = az / d; if (d > 1.15) { sp = 4.2; amt = 0.85; } else { sp = 0; amt = 0; q.pcd -= dt; if (q.pcd <= 0) { q.pcd = 0.85 + Math.random() * 0.6; q.pu = 0.32; if (d < 1.5) hitFoe(q.foe, 4 + Math.random() * 4); } } } }
    else if (q.st === 'flee') { let ax = q.x - (q.fx ?? me.x), az = q.z - (q.fz ?? me.z); const al = Math.hypot(ax, az) || 1; ax /= al; az /= al; q.dx += (ax - q.dx) * dt * 2; q.dz += (az - q.dz) * dt * 2; sp = 6.2; amt = 0.95; if (q.t > 10) { q.st = 'walk'; if (!q.walker) q.t = 0; } }
    else if (q.walker) { q.end -= sp * dt; if (q.end < 0) { q.dx = -q.dx; q.dz = -q.dz; q.end = 20 + Math.random() * 40; } }
    const dl = Math.hypot(q.dx, q.dz) || 1; const p = { x: q.x + q.dx / dl * sp * dt, z: q.z + q.dz / dl * sp * dt }; if (collide(p, 0.35)) { const t = q.dx; q.dx = -q.dz; q.dz = t; } pushFromCars(p, 0.35); if (!blocked(p.x, p.z)) { q.x = p.x; q.z = p.z; }
    // araba çarparsa
    const mc = me.car; if (mc && Math.abs(mc.v) > 5 && (mc.x - q.x) ** 2 + (mc.z - q.z) ** 2 < 5.5) { killPed(q, Math.sin(mc.yaw) * Math.sign(mc.v), Math.cos(mc.yaw) * Math.sign(mc.v), false, Math.abs(mc.v)); if (!q.fly) { q.fdx *= 3; q.fdz *= 3; } mc.v *= 0.85; puff(q.x, 1, q.z, FX.blood, 8, 0.35, 2.5, 0.6); continue; }
    ch.rotation.y = Math.atan2(q.dx, q.dz); if (!ch.visible) continue; q.ph += dt * sp * (sp > 4 ? 1.25 : 2.3); ch.position.set(q.x, groundH(q.x, q.z), q.z); animChar(ch, q.ph, amt, dt);
    if (q.st === 'fight') { if (q.pu > 0) q.pu -= dt; punchPose(ch, q.pu > 0 ? 1 - q.pu / 0.32 : 0); }
    if (q.flinch > 0) { q.flinch -= dt; U.chest.rotation.x -= q.flinch * 1.5; }
  }
  for (const b of pools) if (b.t < 4) { b.t += dt; b.m.scale.setScalar(b.r * Math.min(1, 0.15 + b.t / 3)); } }
// ---------- araba çalma (retro): kapıya yürü → kapıyı aç → şoförü yere at → otur → kapıyı kapat ----------
let STEAL = null; const doorGeo = new THREE.BoxGeometry(0.06, 0.72, 1.0); doorGeo.translate(0, 0, -0.5);
function startSteal(t) { if (STEAL) return; const S = CAR_SPECS[t.ty], hw = (S.W || 1.8) / 2; t.hold = 1; t.v = 0; setScope(false); gun.fire = false;
  const live = t.traffic && t.npc && !t.drvDead; t.dA = t.dA || [0, 0, 0, 0];
  STEAL = { t: 0, c: t, hw, live, sx: me.x, sz: me.z, ej: false, moto: !!S.moto || !doorOK(t), pose: false }; }
function stepSteal(dt) { const S = STEAL, c = S.c; S.t += dt; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lx = Math.cos(c.yaw), lz = -Math.sin(c.yaw);
  if (!c.vis) { endSteal(false); return; }
  const T1 = S.own ? Math.max(0.2, Math.min(0.9, Math.hypot(S.sx - c.x, S.sz - c.z) / 4.5)) : 0.55, T2 = T1 + (S.own ? 0.3 : 0.4), T3 = T2 + (S.live ? 0.75 : 0.1), T4 = T3 + (S.own ? 0.35 : 0.45); // yürü, kapı, şoförü çek, otur
  const dx = c.x + lx * (S.hw + 0.55) + fx * 0.15, dz = c.z + lz * (S.hw + 0.55) + fz * 0.15; // kapı önü
  const sm = k => k * k * (3 - 2 * k);
  if (S.t < T1) { const k = sm(S.t / T1); me.x = S.sx + (dx - S.sx) * k; me.z = S.sz + (dz - S.sz) * k; me.moving = 3; me.phase = (me.phase || 0) + dt * 9; mesh.rotation.y = Math.atan2(dx - S.sx, dz - S.sz); }
  else { me.moving = 0; if (S.t < T3) { me.x = dx; me.z = dz; mesh.rotation.y = Math.atan2(-lx, -lz); } }
  S.pose = S.t > T1 && S.t < T3;
  // kapı: menteşe kapının önünde, dışa doğru açılır
  const open = S.t < T1 ? 0 : S.t < T2 ? sm((S.t - T1) / (T2 - T1)) : (S.own || S.t < T3 + 0.15) ? 1 : Math.max(0, 1 - (S.t - T3 - 0.15) / 0.25);
  if (!S.moto && c.dA) c.dA[0] = (c.pm || 0) & 2 ? 0 : open; // gerçek kapı: menteşesi önde, dışa açılır
  if (S.live && !S.ej && S.t > T2 + 0.25) { S.ej = true; if (net.mode !== 'client') { ejectNPC(c.x, c.z, c.yaw, c.shirt, false); c.npc = false; } else c.npc = false; screech(0); click(220, 0.08, 0.3, 0.1); }
  if (S.t > T3) { const k = sm(Math.min(1, (S.t - T3) / (T4 - T3))); me.x = dx + (c.x - dx) * k; me.z = dz + (c.z - dz) * k; }
  if (S.t >= T4) endSteal(true); }
function endSteal(ok) { const S = STEAL; STEAL = null; if (S.c.dA) S.c.dA[0] = 0; S.c.hold = 0; me.moving = 0; if (S.own) { if (ok && S.c.vis !== false && !me.car) { me.x = S.c.x; me.z = S.c.z; enterCar(S.c); doorFx(S.c, 0, 1); } else if (S.c.driver === me.id) S.c.driver = null; return; } if (ok) stealCar(S.c, S.ej); }
// ---------- araba kapısı: kendi arabana binerken kapıya yürü, kapı açılır, otur, kapı kapanır; inerken kapı açılıp kapanır (online herkes görür) ----------
const DOORS = [];
function doorOK(c) { const S = CAR_SPECS[c.ty]; return S && !S.moto && (S.h || 1.5) < 2.1 && !c.wreck; }
// i: 0 sağ ön (şoför), 1 sol ön, 2 sağ arka, 3 sol arka. Kapı arabanın kendi parçası: c.dA[i] açıklık (0..1), shader menteşe etrafında döndürür
function seatDoor(c, st) { const G = CARG[c.ty], s = G && G.seats && G.seats[st]; if (!s) return 0; const sx = s[0] > 0; return st < 2 || !G.four ? (sx ? 0 : 1) : (sx ? 2 : 3); }
function doorFx(c, hold, startOpen = 0, i = 0) { i &= 3; if (!doorOK(c) || DOORS.some(d => d.c === c && d.i === i) || (c.pm || 0) & (2 << i)) return; c.dA = c.dA || [0, 0, 0, 0]; DOORS.push({ c, i, t: startOpen ? 0.25 : 0, hold }); }
function stepDoors(dt) { for (let i = DOORS.length - 1; i >= 0; i--) { const D = DOORS[i], c = D.c; D.t += dt; const T = D.t, sm = k => k * k * (3 - 2 * k);
    const k2 = Math.min(1, Math.max(0, (T - 0.25 - D.hold) / 0.3)), open = T < 0.25 ? sm(T / 0.25) : T < 0.25 + D.hold ? 1 : 1 - k2 * k2; // kapanırken hızlanır (çarpar)
    if (open <= 0 && T > 0.3 || !c.vis || Math.abs(c.v || 0) > 6 || (c.pm || 0) & (2 << D.i)) { if (c.dA) c.dA[D.i] = 0; DOORS.splice(i, 1); if (open <= 0 && c.vis && Math.hypot(c.x - me.x, c.z - me.z) < 30) doorThud(c); continue; }
    c.dA[D.i] = open; } }
function doorThud(c) { const d = Math.hypot(c.x - me.x, c.z - me.z); thump(0.5 / (1 + d / 6), 150); }
function startEnter(c) { const S = CAR_SPECS[c.ty], d = Math.hypot(c.x - me.x, c.z - me.z);
  if (!doorOK(c) || INT || Math.abs(c.v || 0) > 1.5 || d > 6 || c.sinking || c.sunk) { enterCar(c); return; }
  startSteal(c); STEAL.own = true; sendCE(c, 'dr', { h: 30 }); setTimeout(() => click(1700, 0.025, 0.15), 350); }
function stealCar(t, noEj) { const ty = t.ty, hex = t.mesh.userData.hex, x = t.x, z = t.z, yaw = t.yaw, gb = t.gb || 0;
  if (net.mode === 'client') { t.vis = false; t.hideT = performance.now() + 1500; net.stealPending = true; net.host.send({ t: 'steal', ty, col: hex, x, z, yaw, tid: t.sl, gb }); return; }
  if (!noEj) ejectNPC(x, z, yaw, t.shirt, t.drvDead); t.vis = false; t.npc = false; t.drvDead = false;
  const c = addCar(ty, hex, x, z, yaw); c.gb = gb; c.hp = t.hp; c.tb = t.tb; c.dn = t.dn; t.dn = null; c.v = Math.min(t.v, 3); enterCar(c); if (net.mode === 'host') net.broadcast({ t: 'nc', id: c.id, ty, col: hex, x, z, yaw, d: me.id, ej: 1 });
  toast('🚗 ' + CAR_SPECS[ty].ad + ' senin!', 1500); }
function ensureCar(id, ty, hex, x, z, yaw) { while (cars.length < id) { const ph = addCar('sedan', '#999', 1e6, 1e6, 0); ph.ph = true; ph.vis = false; }
  let c = cars[id]; if (!c || c.ph) c = addCar(ty, hex, x, z, yaw, id); return c; }

// ---------- fizik ----------
const GRAV = 22;
function pushFromCars(p, r) { // araba gövdesi: uzunluk boyunca 3 daire
  for (const arr of [cars, traffic]) for (const c of arr) { if (!c || !c.vis) continue; const dx = p.x - c.x, dz = p.z - c.z; if (dx * dx + dz * dz > 16) continue; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw);
    const hl = CAR_SPECS[c.ty].L / 2 - 0.85; for (const o of [-hl, 0, hl]) { const cx = c.x + fx * o, cz = c.z + fz * o, ex = p.x - cx, ez = p.z - cz, d = Math.hypot(ex, ez), R = 0.95 + r; if (d < R) { const q = d || 0.01; p.x = cx + ex / q * R; p.z = cz + ez / q * R; } } } }
/* Shift'siz normal yürüyüş hızı (m/sn): Walk_Loop ayak kaymadan bu hızda oynar; Shift / koş tuşu 9 m/sn depar */
const WALK_V = 1.75;
function walkAmt(v) { return v < 0.15 ? 0 : v <= 4.5 ? 0.6 * v / 4.5 : Math.min(0.95, 0.6 + (v - 4.5) / 4.5 * 0.35); }
function floorY() { return INT ? INT.y : groundH(me.x, me.z, me.y); }
function stepWalk(dt) { COLY = me.y;
  if (me.rag && !INT) { stepRag(dt); return; }
  let fx = 0, fz = 0;
  if (keys.KeyW || keys.ArrowUp) fz -= 1; if (keys.KeyS || keys.ArrowDown) fz += 1; if (keys.KeyA || keys.ArrowLeft) fx -= 1; if (keys.KeyD || keys.ArrowRight) fx += 1;
  fx += input.mx; fz += input.mz; const len = Math.hypot(fx, fz); if (len > 1) { fx /= len; fz /= len; }
  const run = (keys.ShiftLeft || keys.ShiftRight || me.run); me.swim = !INT && blocked(me.x, me.z) === 2; if (me.swim && gun.w) setWeapon(0); const sp = (me.swim ? (run ? 3.6 : 2.2) : run ? 9 : WALK_V) * Math.min(1, len);
  const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
  const vx = (fx * c + fz * s) * sp, vz = (-fx * s + fz * c) * sp;
  const p = { x: me.x + vx * dt, z: me.z + vz * dt }; if (INT) { intWalk(p); me.x = p.x; me.z = p.z; } else { collide(p, 0.4); pushFromCars(p, 0.4);
  const bl = blocked(p.x, p.z); if (!bl || bl === 2) { me.x = p.x; me.z = p.z; } else if (me.swim && bl === 3 && !(me.seaT > performance.now())) { me.seaT = performance.now() + 4000; toast('🛟 Dubaları geçemezsin, daha açığa yüzmek yasak', 2200); } else if (blocked(me.x, me.z) & 1) { /* sıkıştıysa kaçmasına izin ver */ me.x = p.x; me.z = p.z; } }
  const gy = INT ? INT.y : groundH(me.x, me.z, me.y); if (input.jump && me.y <= gy + 0.001 && !me.swim) me.vy = 7.5; input.jump = false;
  if (me.swim) { me.vy = 0; me.y += (-1.15 - me.y) * Math.min(1, dt * 3); } // yüzme: başı su üstünde
  else { me.vy -= GRAV * dt; me.y += me.vy * dt; if (me.y < gy) { if (me.vy < -13) selfHurt((-me.vy - 13) * 7); me.y = gy; me.vy = 0; } }
  me.moving = sp > 0.1 ? sp : 0; me.spS = (me.spS || 0) + (sp - (me.spS || 0)) * Math.min(1, dt * 10); me.phase += dt * 2 * Math.PI * (me.swim ? 0.35 * me.spS : 0.72 + 0.125 * me.spS) * Math.min(1, me.spS / 0.6); /* adım sıklığı hızla orantılı */
  if (sp > 0.1 && !fps && !(gun.w && (gun.aimK || 0) > 0.3)) { const target = Math.atan2(vx, vz); let d = target - mesh.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); mesh.rotation.y += d * Math.min(1, dt * 12); }
  if (fps) mesh.rotation.y = me.yaw + Math.PI; else if (gun.w && (gun.aimK || 0) > 0.3) { let d = me.yaw + Math.PI - mesh.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); mesh.rotation.y += d * Math.min(1, dt * 18); }
  mesh.userData.swim = me.swim;
}
// ---------- araba fiziği (Most Wanted tarzı): ağırlık, yanal tutuş + aerodinamik baskı, el freniyle drift, gövde yatması, nitro ----------
const NOS = { v: 1 };
function stepCar(dt) {
  const c = me.car; let thr = 0, st = 0;
  if (keys.KeyW || keys.ArrowUp) thr += 1; if (keys.KeyS || keys.ArrowDown) thr -= 1; if (keys.KeyA || keys.ArrowLeft) st += 1; if (keys.KeyD || keys.ArrowRight) st -= 1;
  thr += -input.mz + input.gas - input.brake; st += -input.mx; thr = Math.max(-1, Math.min(1, thr)); st = Math.max(-1, Math.min(1, st));
  const SP = CAR_SPECS[c.ty] || CAR_SPECS.sedan, EF = ENG[c.eng || 0] || ENG[0], moto = !!SP.moto, m = CAR_MASS[c.ty] || 1;
  if (c.wreck || c.sinking || c.sunk || Math.abs(c.fr || 0) > 0.6) { thr = 0; st = 0; if (Math.abs(c.fr || 0) > 1.2 && !c.frT) { c.frT = 1; toast('🙃 Araba ters döndü · ' + (IS_TOUCH ? 'İn' : 'E') + ': in, sonra yanına gelip E ile çevir', 2600); } } else c.frT = 0;
  stepFuel(c, dt, thr); if (c.fuel <= 0 && thr > 0) thr = 0; c.thrIn = thr;
  const FLc = c.tb ? flats(c) : null, hpk = carHp(c) < 25 ? 0.72 : carHp(c) < 50 ? 0.9 : 1;
  /* havada (rampadan/tepeden uçunca): teker yere değmiyor, gaz/fren/el freni işlemez, direksiyon çok az */
  const inAir = !!c.air && (c.at || 0) > 0.12; if (inAir) { thr = 0; st *= 0.25; }
  const hb = !inAir && !!(keys.Space || input.hb);
  const nos = !!((keys.ShiftLeft || keys.ShiftRight || input.nos) && thr > 0 && NOS.v > 0.01 && c.v > 3);
  NOS.v = nos ? Math.max(0, NOS.v - dt / 4.5) : Math.min(1, NOS.v + dt / 25);
  const vmax = SP.vmax * EF[2] * (nos ? 1.18 : 1) * hpk * (FLc ? 1 - 0.16 * FLc.n : 1), brk = 26 / Math.pow(m, 0.3);
  let v = c.v, kx = c.kx || 0, kz = c.kz || 0; const v0 = v;
  // boyuna: motor gücü son hıza yaklaştıkça düşer; ağır araç daha geç durur
  if (thr > 0) { if (v < -0.3) v += brk * thr * dt; else { const r = Math.max(0, v) / vmax; v += SP.acc * EF[3] * hpk * (nos ? 1.7 : 1) * thr * Math.max(0, 1 - r * r * r) * dt; } }
  else if (thr < 0) { if (v > 0.3) v = Math.max(0, v + brk * thr * dt); else v = Math.max(-9, v + 7 * thr * dt); }
  else { const d = ((inAir ? 0 : 0.6) + 0.0025 * v * v) * dt; v = Math.abs(v) <= d ? 0 : v - Math.sign(v) * d; } // yuvarlanma (havada yok) + hava direnci
  if (TERR.H && !INT && !inAir) { const [gx, gz] = terrGrad(c.x, c.z), sl = gx * Math.sin(c.yaw) + gz * Math.cos(c.yaw); v -= 9.8 * 0.85 * sl * dt; } // yokuş: yukarı yavaşlar, aşağı hızlanır
  if (v > vmax) v = Math.max(vmax, v - 4 * dt);
  if (hb) { const d = (Math.abs(v) < 4 ? 9 : 4.5) * dt; v = Math.abs(v) <= d ? 0 : v - Math.sign(v) * d; }
  // direksiyon: hız arttıkça azalır, ağır araç daha yavaş döner
  const sp = Math.abs(v); c.steer += (st * 0.55 / (1 + sp * 0.045) + (FLc ? (FLc.L - FLc.R) * 0.035 * Math.min(1, sp / 8) : 0) - c.steer) * Math.min(1, dt * 8 / Math.pow(m, 0.25));
  const WB = Math.max(1.4, (SP.wf - SP.wr) * 0.92), wkin = v / WB * Math.tan(c.steer);
  let grip = (moto ? 17 : 14.5) * (1 + 0.6 * (sp / SP.vmax) ** 2) / Math.pow(m, 0.12) * (FLc ? 1 - 0.13 * FLc.n : 1) * (c.mods?.lo ? 1.05 : 1) * (c.mods?.sp ? 1 + 0.06 * Math.min(1, sp / 30) : 1); // yüksek hızda aerodinamik baskı tutuşu artırır
  const slide0 = Math.hypot(kx, kz); let w;
  if (hb && sp > 6 && !moto) { w = wkin * 1.55; grip *= 0.3; }
  else { const wg = grip * (slide0 > 2.5 ? 1.7 : 1.12) / Math.max(sp, 1); w = Math.max(-wg, Math.min(wg, wkin)); if (slide0 > 2.5 && thr > 0 && !moto) grip *= 0.72; }
  // hız vektörünü eski yönden al, yeni yöne göre ileri + yan diye ayır (yan kısım = kayma)
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), Vx = fx * v + kx, Vz = fz * v + kz; c.yaw += w * dt;
  const nfx = Math.sin(c.yaw), nfz = Math.cos(c.yaw); v = Vx * nfx + Vz * nfz; kx = Vx - nfx * v; kz = Vz - nfz * v;
  let ks = Math.hypot(kx, kz);
  if (ks > 0) { const rem = Math.min(ks, grip * dt + ks * (1 - Math.exp(-(hb ? 0.5 : 2.5) * dt))), q = (ks - rem) / ks; kx *= q; kz *= q; ks -= rem; if (v > 2 && slide0 > 2) v = Math.min(vmax * 1.02, v + rem * 0.3); }
  if (v > 1) v = Math.max(0, v - Math.abs(w) * v * 0.03 * dt); // virajda lastik sürtünmesi hızı biraz düşürür
  c.v = v; c.kx = ks < 0.03 ? 0 : kx; c.kz = ks < 0.03 ? 0 : kz;
  if (c.kw) { c.yaw += c.kw * dt; c.kw *= Math.max(0, 1 - 3 * dt); if (Math.abs(c.kw) < 0.02) c.kw = 0; }
  const p = { x: c.x + (nfx * c.v + c.kx) * dt, z: c.z + (nfz * c.v + c.kz) * dt };
  const hit = collideCar(c, p), bl = blocked(p.x, p.z);
  if (bl === 2) { c.x = p.x; c.z = p.z; const f = Math.max(0, 1 - 2.2 * dt); c.v *= f; c.kx *= f; c.kz *= f; // deniz: araba batar
    if (!c.sinking && !c.sunk) { c.sinking = true; c.sinkY = 0; c.sinkT = 0; sendCE(c, 'snk', {}); puff(c.x, 0.3, c.z, FX.glass, 26, 0.7, 4.5, 1.1); crashSound(0.5); toast('🌊 Denize girdin! Araba batıyor', 2000); } }
  else if (bl) { c.v *= -0.2; c.kx = c.kz = 0; toast('Harita sınırı', 800); }
  else { c.x = p.x; c.z = p.z; if (!c.sinking) { c.lx = c.x; c.lz = c.z; } }
  if (hit) wallHit(c, hit);
  for (const o of cars.concat(traffic)) { if (!o || o === c || o.vis === false) continue; const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz < 49) carBump(c, o); }
  if (net.mode !== 'solo') hitPlayers(c);
  // gövde yatması (virajda dışa yatar) ve öne/arkaya eğilme (gaz/fren); yaylı
  if (!moto) { const rk = (SP.h || 1.45) / 1.45 / Math.pow(m, 0.1), aL = (c.v - v0) / Math.max(dt, 1e-3);
    const tr = Math.max(-0.085, Math.min(0.085, w * c.v * 0.0042 * rk)), tp = Math.max(-0.05, Math.min(0.05, -aL * 0.0035 * rk));
    c.rv = (c.rv || 0) + ((tr - (c.roll || 0)) * 60 - (c.rv || 0) * 9) * dt; c.roll = (c.roll || 0) + c.rv * dt;
    c.pv = (c.pv || 0) + ((tp - (c.pitch || 0)) * 70 - (c.pv || 0) * 10) * dt; c.pitch = (c.pitch || 0) + c.pv * dt; }
  // lastik dumanı + cızlama sesi, nitro alevi
  const slip = ks + (hb && sp > 4 ? sp * 0.25 : 0); screech(moto ? 0 : (slip - 3) / 9);
  c.smT = (c.smT || 0) - dt; const lx = Math.cos(c.yaw), lz = -Math.sin(c.yaw);
  if (c.smT <= 0 && !moto && slip > (SMK_LO ? 5 : 3.5)) { c.smT = SMK_LO ? 0.16 : 0.06; /* Orta/Düşük: daha seyrek, küçük ve kısa ömürlü (her bulut ayrı çizim) */ const rx = c.x + nfx * SP.wr, rz = c.z + nfz * SP.wr, hw = SP.W * 0.42; for (const s of [-1, 1]) puff(rx + lx * hw * s, (c.gy || 0) + 0.35, rz + lz * hw * s, FX.tsmoke, 1, (1.5 + Math.min(1.5, slip * 0.08)) * (SMK_LO ? 0.75 : 1), 1.1, SMK_LO ? 1 : 1.7, false, -0.5); }
  c.nsT = (c.nsT || 0) - dt; if (nos && c.nsT <= 0) { c.nsT = 0.05; puff(c.x + nfx * (SP.r - 0.1), (c.gy || 0) + 0.38, c.z + nfz * (SP.r - 0.1), FX.nos, 2, 0.45, 0.6, 0.18, true); }
  c.moved = true; spinWheels(c, c.v * dt); c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw;
  carAir(c, dt); me.x = c.x; me.z = c.z; me.y = (c.gy || 0) + (c.ah || 0);
  // kamera yavaşça arkaya dönsün
  if (!lookId && document.pointerLockElement !== canvas && Math.abs(c.v) > 2) { let d = (c.yaw + Math.PI) - me.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); me.yaw += d * Math.min(1, dt * 2.5); }
  const chp = carHp(c); c.kmh = Math.round(Math.hypot(c.v, ks) * 3.6); $('speed').innerHTML = c.kmh + ' <small>km/sa</small><div class="nos' + (nos ? ' on' : '') + '"><i style="width:' + Math.round(NOS.v * 100) + '%"></i></div><div class="chp"><i style="width:' + Math.round(chp) + '%;background:' + (chp > 50 ? '#66bb6a' : chp > 25 ? '#ffb300' : '#e53935') + '"></i></div><div class="fu' + (c.fuel < 15 ? ' low' : '') + '"><svg class="ic"><use href="#i-fuel"/></svg><b><i style="width:' + Math.round(c.fuel) + '%"></i></b></div>';
}
// ---------- gündüz / gece: 20 dakikada bir tam gün; saat gerçek saatten hesaplanır, böylece odadaki herkes aynı saati görür ----------
const DAY_SEC = 1200; SET.tod = store.get('bdz_tod') || 'dongu';
const TOD = { h: 12, day: 1, night: 0, ek: -1, envT: 0, clk: '' }, SUN0 = SUN_DIR.clone();
const _fogDay = new THREE.Color(0xb9bcc7), _fogDusk = new THREE.Color(0xc4917a), _fogNight = new THREE.Color(0x0b1120), _sunDay = new THREE.Color(0xfff0d8), _sunDusk = new THREE.Color(0xff9a50), _moon = new THREE.Color(0x8fa6ff), _hemiDay = new THREE.Color(0xd8ebff), _hemiNight = new THREE.Color(0x2a3a66);
function todHour() { if (PHOTO.h != null) return PHOTO.h; if (window.__todH != null) return window.__todH; if (SET.tod === 'gunduz') return 13; if (SET.tod === 'gece') return 23; return (Date.now() / 1000 / DAY_SEC * 24 + 9) % 24; }
let STARS = null, HL = null;
function setEnvI(k) { scene.traverse(o => { const ms = o.material; if (!ms) return; for (const m of Array.isArray(ms) ? ms : [ms]) if (m.envMapIntensity !== undefined) { if (m.userData.ei0 === undefined) m.userData.ei0 = m.envMapIntensity; m.envMapIntensity = m.userData.ei0 * k; } }); }
function stepTod(dt) { const h = todHour(), sm = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); TOD.h = h;
  const day0 = sm(Math.min((h - 5.3) / 2.2, (20.7 - h) / 2.2)), day = INT ? 1 : day0, dusk = INT ? 0 : Math.sin(Math.PI * day); TOD.day = day0; TOD.night = 1 - day0; // iç mekânda hep aydınlık
  // güneş: sabah doğudan alçak, öğlen tepede, akşam batıda alçak; gece ay ışığı
  if (day > 0.03) { const t = Math.max(0, Math.min(1, (h - 5.6) / 14.8)), el = Math.max(0.07, Math.sin(Math.PI * t)) * Math.asin(SUN0.y), az = Math.atan2(SUN0.x, SUN0.z) + (h - 13) * 0.13; SUN_DIR.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); }
  else SUN_DIR.set(-0.38, 0.78, -0.5).normalize();
  sun.color.copy(_moon).lerp(_sunDay, day).lerp(_sunDusk, dusk * 0.7); sun.intensity = (PBR ? 2.4 : 1.8) * day ** 1.4 + 0.7 * (1 - day); // gece ay ışığı (0.45 çok karanlıktı)
  hemi.intensity = HEMI0 * (0.5 + 0.5 * day); hemi.color.copy(_hemiNight).lerp(_hemiDay, day);
  scene.fog.color.copy(_fogNight).lerp(_fogDay, day).lerp(_fogDusk, dusk * 0.45); scene.backgroundIntensity = 0.06 + 0.94 * day ** 1.6;
  if (PBR) { const ek = 0.2 + 0.8 * day; TOD.envT -= dt; if (Math.abs(ek - TOD.ek) > 0.04 || TOD.envT <= 0 && ek < 0.98) { TOD.ek = ek; TOD.envT = 15; setEnvI(ek); } }
  // yıldızlar
  if (!STARS && day < 0.7) { const N = 1400, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const u = Math.random() * 2 - 1, th = Math.random() * 6.283, y = Math.abs(u) * 0.95 + 0.05, r = Math.sqrt(1 - y * y); a.set([Math.cos(th) * r * 800, y * 800, Math.sin(th) * r * 800], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); STARS = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, depthWrite: false })); STARS.frustumCulled = false; STARS.renderOrder = -19; scene.add(STARS); }
  if (STARS) { STARS.visible = day < 0.7; STARS.material.opacity = Math.min(1, (0.7 - day) * 2); STARS.position.copy(camera.position); }
  // sokak lambaları akşam yanar
  const on = day < 0.55; if (LAMPI.bulb && LAMPI.on !== on) { LAMPI.on = on; LAMPI.bulb.material.color.set(on ? 0xffb860 : 0x8a8a84).multiplyScalar(on ? 3.2 : 1); LAMPI.pool.visible = on; }
  stepLights(); const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 5) * 5, clk = '<svg class="ic"><use href="#i-' + (day0 < 0.5 ? 'moon' : 'sun') + '"/></svg>' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  if (clk !== TOD.clk) { TOD.clk = clk; $('clock').innerHTML = clk; } }
// farlar: H (dokunmatikte FAR). Kendi arabamızda gerçek spot ışık; diğer arabalarda (arkadaşlar + gece trafik) parlayan far ve stop lambaları
/* farlar: kapalı → kısa far → uzun far → kapalı (H veya L) */
function toggleLights() { const c = me.car; if (!c) return; c.hl = ((c.hl | 0) + 1) % 3; click(c.hl ? 700 + c.hl * 150 : 500, 0.04, 0.15); toast(c.hl === 1 ? '💡 Kısa far' : c.hl === 2 ? '🔦 Uzun far' : 'Farlar kapalı', 900); lightBtn(c); }
function lightBtn(c) { const b = $('tLight'); if (!b) return; b.classList.toggle('on', !!c?.hl); b.classList.toggle('hi', c?.hl === 2); b.textContent = c?.hl === 2 ? 'Uzun' : c?.hl === 1 ? 'Kısa' : 'Far'; }
/* far/stop parıltısı modelin kendi lambalarına otursun: açık renkli far ve kırmızı stop köşelerinin ortası, en öndeki/arkadaki yüzeyde (eskiden kaput yüksekliğinden tahmin ediliyordu, gerçek modellerde havada duruyordu) */
function lampPts(ty, S) { if (S._lp !== undefined) return S._lp; const G = CARG[ty]; if (!G || !G.detail) return null; const L = [0, 1, 2, 3].map(i => [0, 0, 0, 0, i < 2 ? -9 : 9]);
  for (const gg of [G.detail, G.paint]) { if (!gg || !gg.attributes.color || !gg.attributes.pid) continue; const P = gg.attributes.position.array, C = gg.attributes.color.array, I = gg.attributes.pid.array;
    const noF = gg === G.detail && !I.some(i => i === 8 || i === 9) && !G.paint.attributes.pid.array.some(i => i === 8 || i === 9); /* far parçası ayrılmamışsa (dolmuş): öndeki açık renkli detay köşelerinden bul (boya köşeleri beyaz tabanlı, sayılmaz) */
    for (let v = 0; v < I.length; v++) { let id = I[v]; if (noF && P[v * 3 + 2] > S.f - 0.45 && Math.abs(P[v * 3]) > 0.3 && P[v * 3 + 1] > S.y0 + 0.25 && P[v * 3 + 1] < S.hood + 0.1) id = P[v * 3] > 0 ? 8 : 9; if (id < 8 || id > 11) continue; const r = C[v * 3], g = C[v * 3 + 1], b = C[v * 3 + 2]; if (id < 10 ? Math.min(r, g, b) <= 0.45 : !(r > 0.25 && g < 0.12 && b < 0.12)) continue;
      const l = L[id - 8]; l[0] += P[v * 3]; l[1] += P[v * 3 + 1]; l[3]++; l[4] = id < 10 ? Math.max(l[4], P[v * 3 + 2]) : Math.min(l[4], P[v * 3 + 2]); } }
  if (L.every(l => l[3] < 20)) return null; /* model hazır değilse eski tahmin; sonra yeniden dene. Bulunamayan tek lamba (ör. dolmuşun farı) eski tahminle */
  const sd = i => i % 2 ? -1 : 1; return S._lp = L.map((l, i) => [...(l[3] < 20 ? (i < 2 ? [sd(i) * S.W * 0.36, S.hood - 0.12, S.f - 0.08] : [sd(i) * S.W * 0.38, S.tail - 0.1, S.r + 0.05]) : [l[0] / l[3], l[1] / l[3], l[4] + (i < 2 ? 0.03 : -0.03)]), ...(i < 2 ? [1, 0.95, 0.85] : [0.9, 0.05, 0.03])]); }
// fren lambası: kendi arabamda fren/el freni tuşu, diğerlerinde hızın düşmesi (yavaşlama > 1.5 m/s², 0.3 sn yanık kalır)
function brakeOn(c) { const now = performance.now(); if (c === me.car) return (c.thrIn < -0.1 && c.v > 0.5) || (input.hb && Math.abs(c.v) > 0.5) ? 1 : 0;
  const dt = (now - (c._bt || now)) / 1000; if (dt > 0 && dt < 0.5 && (c._pv - c.v) / dt > 1.5 && c.v > 0.3) c._bkT = now + 300; c._bt = now; c._pv = c.v; return now < (c._bkT || 0) ? 1 : 0; }
function stepLights() { if (!HL) { const N = 4 * (TRAF_MAX + 60), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const mk = (geo, size) => { const q = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: radTex('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); q.frustumCulled = false; q.renderOrder = 3; scene.add(q); return q; };
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g2.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    const pts = mk(g, 0.42), rear = mk(g2, 0.26);
    /* far halesi: aynı noktalar büyük ve soluk, lamba tek nokta gibi durmasın. Spot ışık her ayarda: Düşük/zayıf Orta'da yoktu, kısa/uzun far yolu aydınlatmıyordu */
    const halo = mk(g, 1.9), haloR = mk(g2, 0.9); halo.material.opacity = 0.32; haloR.material.opacity = 0.35;
    const sp = new THREE.SpotLight(0xfff4e0, 0, 60, 0.38, 0.6, 1.2); scene.add(sp, sp.target); HL = { pts, rear, halo, haloR, sp, N }; }
  const P = HL.pts.geometry.attributes.position.array, C = HL.pts.geometry.attributes.color.array, P2 = HL.rear.geometry.attributes.position.array, C2 = HL.rear.geometry.attributes.color.array, night = TOD.night; let n = 0, n2 = 0;
  const remoteHl = new Map(); for (const o of Object.values(net.others)) if (o.target.car != null && o.target.hl) remoteHl.set(o.target.car, o.target.hl);
  const add = (c, k, bk = 0) => { const S = CAR_SPECS[c.ty]; if (!S || n + 4 > HL.N) return; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lx = Math.cos(c.yaw), lz = -Math.sin(c.yaw), y0 = (c.gy || 0), moto = S.moto;
    const pts = moto ? [[0, S.hood + 0.05, S.f, 1, 0.95, 0.85], [0, S.tail - 0.05, S.r, 0.9, 0.05, 0.03]] : lampPts(c.ty, S) || [[S.W * 0.36, S.hood - 0.12, S.f - 0.08, 1, 0.95, 0.85], [-S.W * 0.36, S.hood - 0.12, S.f - 0.08, 1, 0.95, 0.85], [S.W * 0.38, S.tail - 0.1, S.r + 0.05, 0.9, 0.05, 0.03], [-S.W * 0.38, S.tail - 0.1, S.r + 0.05, 0.9, 0.05, 0.03]];
    const pmk = moto ? 0 : c.pm || 0, e = c.mesh && c.mesh.matrix.elements, M = e && Math.abs(e[12] - c.x) < 1.5 && Math.abs(e[14] - c.z) < 1.5 ? e : null; /* M: drawCars'ın bu karede kurduğu gövde matrisi (fren/virajda eğilme dahil); eskiyse düz hesap */ for (let li = 0; li < pts.length; li++) { if (pmk & (256 << li)) continue; const [x, y, z, r, g, b] = pts[li], front = z > 0; if (front && k <= 0) continue; const A = front ? P : P2, Cc = front ? C : C2, j = front ? n++ : n2++, kk2 = front ? k : k * 0.7 + bk * 1.1; if (M) { A[j * 3] = M[0] * x + M[4] * y + M[8] * z + M[12]; A[j * 3 + 1] = M[1] * x + M[5] * y + M[9] * z + y0; /* yükseklik fizikten: matristeki y araziyi içerir, nokta ışıklar araziyi gölgelendiricide ayrıca alıyor (iki kez eklenince farlar havada kalıp yaklaştıkça iniyordu) */ A[j * 3 + 2] = M[2] * x + M[6] * y + M[10] * z + M[14]; } else { A[j * 3] = c.x + lx * x + fx * z; A[j * 3 + 1] = y0 + y; A[j * 3 + 2] = c.z + lz * x + fz * z; } Cc[j * 3] = r * kk2; Cc[j * 3 + 1] = g * kk2; Cc[j * 3 + 2] = b * kk2; } };
  const kk = 0.25 + 0.5 * night;
  for (const c of cars) { if (!c || c.vis === false) continue; const m = c === me.car ? c.hl | 0 : remoteHl.get(c.id) | 0, bk = c.driver ? brakeOn(c) : 0; if (m || bk) add(c, m ? kk * (m === 2 ? 1.3 : 1) : 0, bk); }
  for (const c of traffic) if (c.vis && c.npc && !c.drvDead && !c.knocked && (c.x - me.x) ** 2 + (c.z - me.z) ** 2 < 260 * 260) { const bk = brakeOn(c); if (night > 0.4 || bk) add(c, night > 0.4 ? kk * 0.85 : 0, bk); }
  for (const [q, m] of [[HL.pts, n], [HL.rear, n2], [HL.halo, n], [HL.haloR, n2]]) { q.geometry.setDrawRange(0, m); q.geometry.attributes.position.needsUpdate = q.geometry.attributes.color.needsUpdate = true; q.visible = m > 0; }
  const c = me.car, sp = HL.sp; if (sp) { if (c && c.hl) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), S = CAR_SPECS[c.ty]; sp.position.set(0, S.hood, S.f).applyMatrix4(c.mesh.matrix); sp.position.y += (c.gy || 0) - c.mesh.matrix.elements[13]; const hi = c.hl === 2, ah = hi ? 70 : 24; sp.target.position.set(c.x + fx * (S.f + ah), (c.gy || 0) + (hi ? -0.4 : -1.9), c.z + fz * (S.f + ah));
      sp.distance = hi ? 150 : 58; sp.angle = hi ? 0.44 : 0.36; sp.penumbra = hi ? 0.45 : 0.65; sp.intensity = (hi ? 50 + 300 * night : 25 + 160 * night) * (S.moto ? 1 : (((c.pm || 0) >> 8 & 1) ? 0 : 0.5) + (((c.pm || 0) >> 9 & 1) ? 0 : 0.5)); } else sp.intensity = 0; } }
// lastik cızlaması: döngüde çalan filtreli gürültü, sesi kaymaya göre
let SCR = null;
function screech(k) { k = Math.max(0, Math.min(1, k)); if (!SCR) { if (k <= 0) return; const ac = audio(); if (!ac) return; const n = ac.createBufferSource(); n.buffer = noiseBuf(); n.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 3; const g = ac.createGain(); g.gain.value = 0; n.connect(f).connect(g).connect(masterOut()); n.start(); SCR = { g, f, ac }; }
  const t = SCR.ac.currentTime; SCR.g.gain.setTargetAtTime(k * 0.12, t, 0.08); SCR.f.frequency.setTargetAtTime(1150 + k * 450, t, 0.12); }
// duvara/ağaca çarpma: hızın duvara dik kısmı sekerek söner, kalan kayar; sert çarpmada göçük, hasar, sürücüye hasar, yandan sert çarpmada takla
function wallHit(c, h) { const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); let Vx = fx * c.v + (c.kx || 0), Vz = fz * c.v + (c.kz || 0); const vn = -(Vx * h.nx + Vz * h.nz); if (vn <= 0) return;
  Vx += h.nx * vn * 1.25; Vz += h.nz * vn * 1.25; if (vn > 3) { Vx *= 0.85; Vz *= 0.85; } c.v = Vx * fx + Vz * fz; c.kx = Vx - fx * c.v; c.kz = Vz - fz * c.v;
  if (vn < 4) return; crashSound(Math.min(1, vn / 25)); camShake(Math.min(0.5, vn / 40)); if (c === me.car) jobCrash(vn); puff(h.px, 0.8, h.pz, h.tree ? FX.dust : FX.spark, h.tree ? 5 : 6, h.tree ? 0.6 : 0.12, 3, 0.4, !h.tree);
  dentCar(c, h.px, h.pz, (vn - 3) * 0.011); damageCar(c, (vn - 5) * 1.5); if (c === me.car && vn > 16) selfHurt((vn - 16) * 2);
  const S = CAR_SPECS[c.ty], lat = h.nx * Math.cos(c.yaw) - h.nz * Math.sin(c.yaw); if (!S.moto && vn > 12 && Math.abs(lat) > 0.7 && !c.fr) c.frv = Math.sign(lat) * (vn - 9) * 0.9;
  if (S.moto && c === me.car && vn > 8) { toggleCar(); selfHurt((vn - 8) * 3); } }
// ---------- çarpışma fiziği: arabalar itilir/döner, hasar alır ve göçer, insanlar hıza göre fırlar ----------
const CAR_MASS = { moto: 0.35, kurye: 0.38, minibus: 2.3, pickup: 1.7, xc90: 1.8, proace: 1.4, suv: 1.35 };
function carCircles(c, out) { const S = CAR_SPECS[c.ty], fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), hl = S.L / 2 - S.W / 2 + 0.05; out.length = 0; for (const o of [-hl, 0, hl]) out.push([c.x + fx * o, c.z + fz * o]); return S.W / 2 + 0.05; }
const _ca = [], _cb = [];
function carBump(c, o) { const ra = carCircles(c, _ca), rb = carCircles(o, _cb); let best = null;
  for (const a of _ca) for (const b of _cb) { const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), pen = ra + rb - d; if (pen > 0 && (!best || pen > best.pen)) best = { pen, nx: dx / (d || 1), nz: dz / (d || 1), px: (a[0] + b[0]) / 2, pz: (a[1] + b[1]) / 2 }; }
  if (!best) return; const { nx, nz, pen } = best, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), remote = !!(o.driver && o.driver !== net.myId && !o.traffic);
  // online: arkadaşın sürdüğü araba duvar değil; gerçek kütlesi ve (ağdan tahmin edilen) hızıyla çarpışır. Her oyuncu sadece kendi arabasını iter,
  // arkadaşın da aynı çarpışmayı kendi ekranında görüp kendi arabasını iter (böylece iki taraf da savrulur, ağda çift itme olmaz)
  const m1 = CAR_MASS[c.ty] || 1, m2 = (CAR_MASS[o.ty] || 1) * (o.traffic && !o.knocked && !o.drvDead ? 1.3 : 1);
  const ov = o.traffic && !o.knocked ? o.v || 0 : 0, ofx = Math.sin(o.yaw), ofz = Math.cos(o.yaw);
  const v1x = fx * c.v + (c.kx || 0), v1z = fz * c.v + (c.kz || 0), v2x = remote ? o.rvx || 0 : (o.pvx || 0) + ofx * ov, v2z = remote ? o.rvz || 0 : (o.pvz || 0) + ofz * ov, vn = (v1x - v2x) * nx + (v1z - v2z) * nz;
  // iç içe girmesin
  const k2 = m2 / (m1 + m2); c.x -= nx * pen * k2; c.z -= nz * pen * k2; if (!remote) { o.x += nx * pen * (1 - k2); o.z += nz * pen * (1 - k2); }
  if (vn <= 0) return; const j = 1.35 * vn / (1 / m1 + 1 / m2);
  const n1x = v1x - j / m1 * nx, n1z = v1z - j / m1 * nz; c.v = n1x * fx + n1z * fz; c.kx = (n1x - fx * c.v) * 0.85; c.kz = (n1z - fz * c.v) * 0.85; c.yaw += ((best.px - c.x) * nz - (best.pz - c.z) * nx) * j * 0.004;
  if (remote) c.kw = (c.kw || 0) + ((best.px - c.x) * nz - (best.pz - c.z) * nx) * j * 0.02;
  if (vn > 4) { crashSound(Math.min(1, vn / 25)); camShake(Math.min(0.5, vn / 40)); if (c === me.car) jobCrash(vn); }
  if (vn > 5) { const dm = (vn - 5) * 1.4, k1 = 2 * m2 / (m1 + m2), k2 = 2 * m1 / (m1 + m2); damageCar(c, dm * k1); dentCar(c, best.px, best.pz, (vn - 3) * 0.009 * k1); if (c === me.car && vn > 16) selfHurt((vn - 16) * 2 * k1);
    if (!remote) { damageCar(o, dm * k2); dentCar(o, best.px, best.pz, (vn - 3) * 0.009 * k2); const lat = nx * Math.cos(o.yaw) - nz * Math.sin(o.yaw); if (!CAR_SPECS[o.ty].moto && vn > 14 && Math.abs(lat) > 0.75 && !o.fr) { o.frv = -Math.sign(lat) * (vn - 12) * 0.9 / Math.sqrt(m2); sendCE(o, 'fr', { f: 0, w: +o.frv.toFixed(2) }); } }
    const latc = -(nx * Math.cos(c.yaw) - nz * Math.sin(c.yaw)); if (!CAR_SPECS[c.ty].moto && vn > 16 && Math.abs(latc) > 0.75 && !c.fr && m2 > m1 * 0.8) c.frv = -Math.sign(latc) * (vn - 13) * 0.9 / Math.sqrt(m1);
    if (CAR_SPECS[c.ty].moto && c === me.car && vn > 9) { toggleCar(); selfHurt((vn - 9) * 3); } }
  if (remote) return; const ix = j / m2 * nx, iz = j / m2 * nz, spin = ((best.px - o.x) * iz - (best.pz - o.z) * ix) * -0.35;
  pushCar(o, ix, iz, spin); if (vn > 2) sendPush(o, ix, iz, spin); }
function pushCar(o, ix, iz, spin) { o.pvx = (o.pvx || 0) + ix; o.pvz = (o.pvz || 0) + iz; o.pw = (o.pw || 0) + spin; o.moved = true; if (o.traffic) { o.knocked = true; o.v = 0; } if (!PUSHED.includes(o)) PUSHED.push(o); }
function sendPush(o, ix, iz, spin) { if (net.mode === 'solo') return; const m = { t: 'cp', tr: o.traffic ? 1 : 0, id: o.traffic ? o.sl : o.id, ix: +ix.toFixed(2), iz: +iz.toFixed(2), w: +spin.toFixed(2) }; if (o.coast) m.co = 1; if (net.mode === 'client') net.host?.send(m); else net.broadcast(m); }
function recvPush(m) { const o = m.tr ? traffic[m.id] : cars[m.id]; if (!o || o === me.car) return; if (m.co) o.coast = 1; pushCar(o, m.ix, m.iz, m.w); }
const PUSHED = [];
function stepPushed(dt) { for (let i = PUSHED.length - 1; i >= 0; i--) { const o = PUSHED[i]; if (o === me.car) { PUSHED.splice(i, 1); o.pvx = o.pvz = o.pw = 0; continue; }
    const sp = Math.hypot(o.pvx, o.pvz); if (sp < 0.15 && Math.abs(o.pw) < 0.05) { o.pvx = o.pvz = o.pw = 0; o.coast = 0; PUSHED.splice(i, 1); continue; }
    const dec = Math.max(0, sp - (o.coast ? 1.2 + 0.002 * sp * sp : 7) * dt) / (sp || 1); o.pvx *= dec; o.pvz *= dec; o.pw *= Math.max(0, 1 - 2.5 * dt);
    const p = { x: o.x + o.pvx * dt, z: o.z + o.pvz * dt }; if (collide(p, 1.6)) { o.pvx *= -0.3; o.pvz *= -0.3; o.coast = 0; } if (!blocked(p.x, p.z)) { o.x = p.x; o.z = p.z; } o.yaw += o.pw * dt;
    if (o.tx !== undefined) { o.tx = o.x; o.tz = o.z; o.tyaw = o.yaw; } spinWheels(o, sp * dt * (o.coast ? 1 : 0.3)); o.mesh.position.set(o.x, 0, o.z); o.mesh.rotation.y = o.yaw;
    // itilen araba da başkasına çarpsın (zincirleme)
    if (sp > 3) for (const q of cars.concat(traffic)) { if (!q || q === o || q.vis === false || q === me.car) continue; const dx = q.x - o.x, dz = q.z - o.z; if (dx * dx + dz * dz < 25) { const ra = carCircles(o, _ca), rb = carCircles(q, _cb); for (const a of _ca) for (const b of _cb) { const ex = b[0] - a[0], ez = b[1] - a[1], d = Math.hypot(ex, ez); if (d < ra + rb && d > 0.01) { const nx = ex / d, nz = ez / d, vn = o.pvx * nx + o.pvz * nz; if (vn > 0) { o.pvx -= vn * nx * 0.6; o.pvz -= vn * nz * 0.6; pushCar(q, vn * nx * 0.55, vn * nz * 0.55, 0); } } } } } } }
// ---------- HASAR + FİZİK: araba canı, duman/ateş/patlama, lastik patlatma, göçük, takla, su, devrilen direkler ----------
const CAR_HP = 100, _wreckCol = new THREE.Color(0x1d1b19);
const carHp = c => c.hp ?? CAR_HP;
const carKey = c => ({ tr: c.traffic ? 1 : 0, i: c.traffic ? c.sl : c.id });
function sendCE(c, k, extra) { if (net.mode === 'solo') return; net.send({ t: 'ce', ...carKey(c), o: net.myId, k, ...extra }); }
// hasar: kendi ekranımda olanı uygula, istenirse diğerlerine fark olarak gönder
function damageCar(c, dmg, send = true) { if (!c || c.wreck || c.sunk || dmg <= 0) return; const was = carHp(c); c.hp = Math.max(0, was - dmg);
  if (was >= 50 && c.hp < 50 && c === me.car) toast('💨 Motor duman atıyor · sanayide tamir ettir', 1800);
  if (c.hp <= 0 && !(c.burn > 0)) { c.burn = 5.5; if (c.traffic && !c.knocked) pushCar(c, 0, 0, 0); if (c === me.car) toast('🔥 Araba yanıyor! Hemen in! (' + (IS_TOUCH ? 'İn' : 'E') + ')', 2600); }
  if (send) sendCE(c, 'd', { v: +dmg.toFixed(1) }); }
// göçük: arabanın yerel uzayında çarpma noktası (gövde kenarına taşınır) + derinlik; en fazla 3 göçük
function worldToCar(c, x, z) { const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), ox = x - c.x, oz = z - c.z; return [ox * cs - oz * sn, ox * sn + oz * cs]; }
function dentCar(c, wx, wz, depth, send = true) { const S = CAR_SPECS[c.ty]; if (!S || S.moto || depth < 0.01) return; let [lx, lz] = worldToCar(c, wx, wz);
  const mz = (S.f + S.r) / 2, hw = S.W / 2, hl = (S.f - S.r) / 2; lz -= mz; const k = Math.max(Math.abs(lx) / hw, Math.abs(lz) / hl) || 1; lx /= k; lz = lz / k + mz;
  addDent(c, [+lx.toFixed(2), 0.62, +lz.toFixed(2), Math.min(0.26, depth)]); if (send) sendCE(c, 'dn', { p: c.dn[c.dn.length - 1] }); partHit(c, lx, lz, depth, send); }
// parça hasarı: çarpma noktasına yakın parçalar hasar toplar, eşiği geçen kopar (farlar/aynalar kolay, kapılar zor)
const PART_TH = [0, 0.34, 0.34, 0.34, 0.34, 0.4, 0.2, 0.2, 0.07, 0.07, 0.07, 0.07, 0.06, 0.06];
function partHit(c, lx, lz, depth, send) { const G = CARG[c.ty]; if (!G || !G.pb) return; const pd = c.pd || (c.pd = []), R = 0.7;
  for (let p = 1; p <= 13; p++) { const b = G.pb[p]; if (!b || (c.pm || 0) & (1 << p)) continue; const d = Math.hypot(Math.max(b[0] - lx, 0, lx - b[3]), Math.max(b[2] - lz, 0, lz - b[5])); if (d > R) continue;
    pd[p] = (pd[p] || 0) + depth * (1 - d / R) * (p === 5 && !((c.pm || 0) & 64) ? 0.6 : 1); if (pd[p] >= PART_TH[p] * (0.8 + 0.4 * hash((c.id | 0) + p * 13, c.traffic ? 7 : 3))) partOff(c, p, send); } }
function partShot(c, lp, dmg) { const G = CARG[c.ty]; if (!G || !G.pb || !lp) return; const pd = c.pd || (c.pd = []);
  for (let p = 1; p <= 13; p++) { const b = G.pb[p], e = p >= 8 ? 0.1 : 0.02; if (!b || (c.pm || 0) & (1 << p)) continue; if (lp[0] < b[0] - e || lp[0] > b[3] + e || lp[1] < b[1] - e || lp[1] > b[4] + e || lp[2] < b[2] - e || lp[2] > b[5] + e) continue;
    if (p >= 8) { partOff(c, p, true); return; } pd[p] = (pd[p] || 0) + dmg * 0.0015; if (pd[p] >= PART_TH[p]) partOff(c, p, true); return; } }
// kopan parça: arabada gizlenir, yerine fizikle savrulan bir parça çıkar
function partOff(c, p, send = true, boom = 0) { const G = CARG[c?.ty]; if (!G || !G.pb || !G.pb[p] || (c.pm || 0) & (1 << p)) return; c.pm = (c.pm || 0) | (1 << p); if (p <= 4 && c.dA) c.dA[p - 1] = 0;
  spawnDebris(c, p, boom); const d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z);
  if (d < 70) { if (p >= 8 && p <= 11) glassSound(); else { thump(0.55 / (1 + d / 8), 110); if (p <= 7) clang(); } }
  if (c === me.car && !boom) toast(['', '🚪 Kapı koptu!', '🚪 Kapı koptu!', '🚪 Arka kapı koptu!', '🚪 Arka kapı koptu!', '💥 Kaput uçtu!', '💥 Ön tampon düştü!', '💥 Arka tampon düştü!', '💡 Far kırıldı', '💡 Far kırıldı', '🔴 Stop kırıldı', '🔴 Stop kırıldı', '🪞 Ayna koptu', '🪞 Ayna koptu'][p], 1200);
  if (send) sendCE(c, 'pt', boom ? { p, b: 1 } : { p }); }
const DEBRIS = []; let debrisM = null;
// parça geometrisi (tür + parça başına bir kez): boyalı kısım ayrı (araba rengini alsın), gerisi kendi renkleriyle; merkez yerel koordinat
function partGeo(ty, p) { const G = CARG[ty], K = G.pgeo || (G.pgeo = {}); if (K[p]) return K[p]; const ids = p === 1 ? [1, 12] : p === 2 ? [2, 13] : [p], b = G.pb[p], cx = (b[0] + b[3]) / 2, cy = (b[1] + b[4]) / 2, cz = (b[2] + b[5]) / 2;
  const gc = col('#1b2a38'), mk = list => { const P = [], N = [], C = []; for (const [geo, cc] of list) { const pa = geo.attributes.position.array, na = geo.attributes.normal.array, ca = geo.attributes.color ? geo.attributes.color.array : null, I = geo.attributes.pid.array;
      for (let v = 0; v < I.length; v++) if (ids.includes(Math.round(I[v]))) { P.push(pa[v * 3] - cx, pa[v * 3 + 1] - cy, pa[v * 3 + 2] - cz); N.push(na[v * 3], na[v * 3 + 1], na[v * 3 + 2]); if (cc || !ca) C.push((cc || gc).r, (cc || gc).g, (cc || gc).b); else C.push(ca[v * 3], ca[v * 3 + 1], ca[v * 3 + 2]); } }
    if (!P.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeBoundingSphere(); return g; };
  const ext = [b[3] - b[0], b[4] - b[1], b[5] - b[2]];
  return K[p] = { paint: mk([[G.paint]]), rest: mk([[G.detail], [G.inside], [G.glassParts[2], gc], [G.glassParts[3], gc]]), c: [cx, cy, cz], th: Math.min(...ext), ax: ext.indexOf(Math.min(...ext)) }; }
const _dq = new THREE.Quaternion(), _dq2 = new THREE.Quaternion(), _dax = new THREE.Vector3(), _dv2 = new THREE.Vector3();
function spawnDebris(c, p, boom) { const g = c.mesh; if (!g || !c.vis || Math.hypot(c.x - me.x, c.z - me.z) > 260) return; const PG = partGeo(c.ty, p); if (!PG.paint && !PG.rest) return;
  const grp = new THREE.Group(); let pm = null; if (PG.paint) { pm = MAT({ color: c.wreck ? '#2a2826' : g.userData.hex || '#888', rough: 0.3, metal: 0.4 }); const m = new THREE.Mesh(PG.paint, pm); m.castShadow = SHADOWS; grp.add(m); }
  if (PG.rest) { if (!debrisM) debrisM = MAT({ vertexColors: true, rough: 0.55, metal: 0.2, side: THREE.DoubleSide }); const m = new THREE.Mesh(PG.rest, debrisM); m.castShadow = SHADOWS; grp.add(m); }
  const pos = new THREE.Vector3(...PG.c).applyMatrix4(g.matrix); if (TERR.H && !INT) pos.y -= terrH(pos.x, pos.z) - terrFocus(); grp.position.copy(pos); grp.quaternion.setFromRotationMatrix(g.matrix); scene.add(grp);
  const S = CAR_SPECS[c.ty], ox = PG.c[0], oz = PG.c[2] - (S.f + S.r) / 2, ol = Math.hypot(ox, oz) || 1, cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), wx = (ox * cs + oz * sn) / ol, wz = (-ox * sn + oz * cs) / ol, sp = 1.2 + Math.random() * 1.5 + boom * 7, vx = Math.sin(c.yaw) * (c.v || 0) + (c.kx || 0), vz = Math.cos(c.yaw) * (c.v || 0) + (c.kz || 0);
  DEBRIS.push({ m: grp, pm, t: 0, vx: vx * 0.75 + wx * sp, vz: vz * 0.75 + wz * sp, vy: 1.5 + Math.random() * 1.5 + boom * 6, w: [(Math.random() - 0.5) * 6 * (1 + boom), (Math.random() - 0.5) * 6 * (1 + boom), (Math.random() - 0.5) * 6 * (1 + boom)], th: Math.max(0.03, PG.th / 2), ax: PG.ax, rest: false });
  while (DEBRIS.length > 40) dropDebris(0); }
function dropDebris(i) { const D = DEBRIS[i]; scene.remove(D.m); if (D.pm) D.pm.dispose(); DEBRIS.splice(i, 1); }
function stepDebris(dt) { for (let i = DEBRIS.length - 1; i >= 0; i--) { const D = DEBRIS[i], m = D.m; D.t += dt; if (D.t > 150 || INT && D.t > 1) { dropDebris(i); continue; }
    if (D.rest) continue; const p = m.position; D.vy -= 9.8 * dt; p.x += D.vx * dt; p.y += D.vy * dt; p.z += D.vz * dt;
    const wl = Math.hypot(D.w[0], D.w[1], D.w[2]); if (wl > 1e-3) { _dax.set(D.w[0] / wl, D.w[1] / wl, D.w[2] / wl); _dq.setFromAxisAngle(_dax, wl * dt); m.quaternion.premultiply(_dq); }
    const fl = groundH(p.x, p.z) + D.th + 0.01;
    if (blocked(p.x, p.z) >= 2 && p.y < fl + 0.2) { D.vx *= 0.9; D.vz *= 0.9; if (p.y < fl - 1.5) { dropDebris(i); continue; } continue; } // denize düştü: batar
    if (p.y < fl) { p.y = fl; if (D.vy < -1.2) { D.vy = -D.vy * 0.28; const d = Math.hypot(p.x - camera.position.x, p.z - camera.position.z); if (d < 40) thump(Math.min(0.3, -D.vy * 0.05) / (1 + d / 8), 140); } else D.vy = 0; D.vx *= 0.55; D.vz *= 0.55; D.w = D.w.map(x => x * 0.5);
      // yere yatar: en ince ekseni dikey olsun
      _dax.set(D.ax === 0 ? 1 : 0, D.ax === 1 ? 1 : 0, D.ax === 2 ? 1 : 0).applyQuaternion(m.quaternion); if (_dax.y < 0) _dax.negate(); _dq2.setFromUnitVectors(_dax, _up).multiply(m.quaternion); m.quaternion.slerp(_dq2, Math.min(1, dt * 8));
      if (Math.abs(D.vy) < 0.3 && Math.hypot(D.vx, D.vz) < 0.15) { D.w = [0, 0, 0]; if (m.quaternion.angleTo(_dq2) < 0.02) { m.quaternion.copy(_dq2); D.rest = true; } } } } }
function addDent(c, d) { const A = c.dn || (c.dn = []); for (const e of A) if ((e[0] - d[0]) ** 2 + (e[2] - d[2]) ** 2 < 0.5) { e[3] = Math.min(0.3, e[3] + d[3] * 0.7); return; } A.push(d.slice()); if (A.length > 3) { A.sort((a, b) => b[3] - a[3]); A.length = 3; } }
// lastik: 0 sağ ön, 1 sol ön, 2 sağ arka, 3 sol arka
function burstTyre(c, q, send = true) { if ((c.tb || 0) & (1 << q)) return; c.tb = (c.tb || 0) | (1 << q); const W = c.mesh.userData.wheels[q], p = W.position.clone().applyMatrix4(c.mesh.matrixWorld);
  puff(p.x, p.y, p.z, FX.dust, 8, 0.5, 2.5, 0.6); popSound(); if (c === me.car) toast('💥 Lastik patladı!', 1200); if (send) sendCE(c, 'tb', { q }); }
const flats = c => { const b = c.tb || 0; return { n: (b & 1) + (b >> 1 & 1) + (b >> 2 & 1) + (b >> 3 & 1), L: (b >> 1 & 1) + (b >> 3 & 1), R: (b & 1) + (b >> 2 & 1), F: (b & 1) + (b >> 1 & 1) }; };
function popSound() { const ac = audio(); if (!ac || !sGate('pop', 120)) return; const t = ac.currentTime, n = ac.createBufferSource(); n.buffer = noiseBuf(); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2500; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.7, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25); n.connect(f).connect(g).connect(masterOut()); n.start(t); n.stop(t + 0.3); }
function boomSound(k) { const ac = audio(); if (!ac || k < 0.03) return; const t = ac.currentTime, n = ac.createBufferSource(), L = ac.sampleRate * 1.6 | 0, buf = ac.createBuffer(1, L, ac.sampleRate), d = buf.getChannelData(0); let lp = 0; for (let i = 0; i < L; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.08; d[i] = lp * 4 * Math.pow(1 - i / L, 2); }
  n.buffer = buf; const g = ac.createGain(); g.gain.value = Math.min(1.4, k * 1.4); n.connect(g).connect(masterOut()); n.start(t);
  const o = ac.createOscillator(); o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.8); const og = ac.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.8 * k, t + 0.005); og.gain.exponentialRampToValueAtTime(0.001, t + 0.9); o.connect(og).connect(masterOut()); o.start(t); o.stop(t + 1); }
// kendime hasar (kaza, düşme, patlama): online'da host üzerinden, tek başına oyunda direkt
function selfHurt(dmg, w = 11) { dmg = Math.round(dmg); if (me.dead || dmg < 1 || INT) return;
  if (net.mode === 'solo') { me.hp = Math.max(0, me.hp - dmg); updateHp(); $('dmg').style.opacity = 0.6; setTimeout(() => $('dmg').style.opacity = 0, 180); if (me.hp <= 0) { die(); $('deadby').textContent = w === 13 ? 'Kavgada bayıldın' : w === 10 ? '💥 Patlamada öldün' : w === 12 ? '🌊 Boğuldun' : '🚑 Kazada öldün'; setTimeout(() => me.dead && respawn(), 4000); } }
  else if (net.mode === 'host') hostHit(net.myId, { to: net.myId, dmg, w }); else net.send({ t: 'hit', to: net.myId, dmg, w }); }
// patlama: herkes kendi ekranında aynı patlamayı hesaplar (hasar gönderilmez, böylece çift sayılmaz)
function explodeCar(c) { if (c.wreck) return; c.wreck = true; c.burn = 0; c.hp = 0; c.fireT = 14; c.smokeT = 70; c.wreckT = 0; c.gb = 15; c.npc = false; c.drvDead = c.traffic ? true : c.drvDead; c.v = 0; c.kx = c.kz = 0;
  const S = CAR_SPECS[c.ty], y = (c.gy || 0) + 1; boomFx(c.x, y, c.z); if (CARG[c.ty].pb) { const hid = c.traffic ? 9000 + (c.sl | 0) : c.id | 0; for (let p = 1; p <= 13; p++) if (hash(hid + p * 31, 57) < (p >= 8 ? 0.8 : 0.5)) partOff(c, p, false, p >= 8 ? 0 : 1); } // patlamada parçalar her ekranda aynı uçar if (!c.fr && !S.moto && Math.random() < 0.5) { c.frv = (Math.random() < 0.5 ? -1 : 1) * 3.5; } pushCar(c, 0, 0, (Math.random() - 0.5) * 2); c.pvx = c.pvz = 0; c.vy = 6;
  if (c === me.ride) leaveRide();
  if (c === me.car) { selfHurt(150, 10); if (me.car) toggleCar(); }
  else { const d = Math.hypot(me.x - c.x, me.z - c.z); if (d < 9 && !me.dead) { selfHurt(110 * (1 - d / 9), 10); if (!me.car && !me.ride && d < 7) { const k = (7 - d) * 2.2 / (d || 1); me.rag = { t: 1.4, vx: (me.x - c.x) * k, vz: (me.z - c.z) * k, rx: 0, sp: 9 }; me.vy = 6; } } }
  for (const o of cars.concat(traffic)) { if (!o || o === c || o.vis === false || o.wreck) continue; const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d > 10) continue; const k = 1 - d / 10;
    damageCar(o, 70 * k, false); if (o !== me.car && !(o.driver && o.driver !== net.myId && !o.traffic)) { pushCar(o, dx / (d || 1) * 9 * k, dz / (d || 1) * 9 * k, (Math.random() - 0.5) * 3 * k); if (!CAR_SPECS[o.ty].moto && k > 0.45 && !o.fr) o.frv = (Math.random() < 0.5 ? -1 : 1) * 7 * k; }
    else if (o === me.car) { c.kx = (c.kx || 0); me.car.kx = (me.car.kx || 0) + dx / (d || 1) * 7 * k; me.car.kz = (me.car.kz || 0) + dz / (d || 1) * 7 * k; } }
  if (net.mode !== 'client') for (const q of peds) { if (q.st === 'dead') continue; const d = Math.hypot(q.x - c.x, q.z - c.z); if (d < 7) hurtPed(q, 200, (q.x - c.x) / (d || 1), (q.z - c.z) / (d || 1), false); else if (d < 40) panicPeds(c.x, c.z, 40); }
  if (c === me.car) { } }
function boomFx(x, y, z) { puff(x, y, z, FX.fire, 22, 2.6, 7, 0.9, true, -1); puff(x, y + 0.5, z, FX.flash.map, 6, 6, 3, 0.35, true, 0); puff(x, y + 1, z, FX.smokeD, 16, 3.2, 3.5, 3.2, false, -1.2); puff(x, y, z, FX.spark, 24, 0.25, 12, 0.9, true);
  const d = Math.hypot(camera.position.x - x, camera.position.z - z); boomSound(Math.min(1, 40 / (d + 8))); camShake(Math.min(1.2, 30 / (d + 6))); }
function wreckClear(c) { if (c === me.car) return; c.hp = CAR_HP; c.wreck = c.sunk = false; c.burn = 0; c.fireT = c.smokeT = 0; c.dn = null; c.tb = 0; c.gb = 0; c.pm = 0; c.pd = null; c.fr = c.frv = 0; c.sinkY = 0; c.vy = 0; c.wy = 0;
  if (c.lx != null && blocked(c.x, c.z)) { c.x = c.lx; c.z = c.lz; c.mesh.position.set(c.x, 0, c.z); } }
// her kare: tüm arabalar için duman/ateş, yanma sayacı, takla, batma, enkaz temizliği
function stepCarFx(dt) { const cx = camera.position.x, cz = camera.position.z;
  for (const list of [cars, traffic]) for (const c of list) { if (!c || c.ph) continue; const hp = carHp(c), S = CAR_SPECS[c.ty]; if (!S) continue;
    if (c.burn > 0) { c.burn -= dt; if (c.burn <= 0) explodeCar(c); }
    // takla: 0 ve ±π (tavan) dengede, π/2 (yan) dengesiz
    if (c.frNet && c.driver && c !== me.car && !c.traffic) c.frv = 0; else if (c.fr || c.frv) { c.fr = c.fr || 0; c.frv = c.frv || 0; if (c.flipBack) { c.fr = (c.fr || 0) * (1 - Math.min(1, dt * 3.5)); c.frv = 0; if (Math.abs(c.fr) < 0.02) { c.fr = 0; c.flipBack = false; } }
      else { c.frv += (-11 * Math.sin(2 * c.fr) - 1.6 * c.frv) * dt; c.fr += c.frv * dt; c.fr = Math.atan2(Math.sin(c.fr), Math.cos(c.fr)); if (Math.abs(c.frv) < 0.05 && Math.abs(Math.sin(2 * c.fr)) < 0.05) { c.frv = 0; if (Math.abs(c.fr) < 0.1) c.fr = 0; } } }
    if (c.vy || c.wy) { c.vy = (c.vy || 0) - GRAV * dt; c.wy = (c.wy || 0) + c.vy * dt; if (c.wy <= 0) { c.wy = 0; c.vy = Math.abs(c.vy) > 3 ? -c.vy * 0.25 : 0; } }
    // su: arabalar batar
    if (c.sinkY != null && (c.sinking || c.sunk)) { c.sinkY = Math.max(-2.6, c.sinkY - dt * (c.sinkY > -0.8 ? 0.35 : 0.7)); c.sinkT = (c.sinkT || 0) + dt; if (c.sinkT > 0.3 && Math.random() < dt * 8 && (c.x - cx) ** 2 + (c.z - cz) ** 2 < 120 * 120) puff(c.x + (Math.random() - 0.5) * S.W, 0.2, c.z + (Math.random() - 0.5) * 2, FX.glass, 1, 0.35, 0.8, 0.8);
      if (c.sinkT > 3 && !c.sunk) { c.sunk = true; c.sinking = false; if (c === me.car) { toggleCar(); toast('🌊 Araba battı! Yüzerek kıyıya çık', 2400); } } }
    if (c.wreck || c.sunk) { c.wreckT = (c.wreckT || 0) + dt; const far = (c.x - me.x) ** 2 + (c.z - me.z) ** 2 > 290 * 290; if (c.wreckT > 60 && far) wreckClear(c); }
    // duman ve ateş (yakındakiler)
    if (!c.vis || (c.x - cx) ** 2 + (c.z - cz) ** 2 > 160 * 160 || c.sunk) continue;
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), hx = c.x + fx * (S.f - 0.8), hz = c.z + fz * (S.f - 0.8), hy = (c.gy || 0) + (c.wy || 0) + (S.hood || 1) * Math.cos(c.fr || 0);
    c.fxT = (c.fxT || 0) - dt; if (c.fxT > 0) continue;
    if (c.wreck) { if (c.fireT > 0) { c.fireT -= 0.08; c.fxT = 0.08; puff(c.x, hy, c.z, FX.fire, 2, 1.6, 1.4, 0.7, true, -1.5); } else if (c.smokeT > 0) { c.smokeT -= 0.25; c.fxT = 0.25; } else continue; puff(c.x, hy + 0.6, c.z, FX.smokeD, 1, 2.4, 1.2, 3, false, -1.3); continue; }
    if (hp <= 0) { c.fxT = 0.06; puff(hx, hy, hz, FX.fire, 2, 1.3, 1.6, 0.6, true, -1.6); puff(hx, hy + 0.5, hz, FX.smokeD, 1, 1.8, 1.2, 2.2, false, -1.3); }
    else if (hp < 25) { c.fxT = 0.1; puff(hx, hy, hz, FX.fire, 1, 0.6, 1.1, 0.35, true, -1.5); puff(hx, hy + 0.2, hz, FX.smokeD, 1, 1.3, 1, 2, false, -1.2); }
    else if (hp < 50) { c.fxT = 0.18; puff(hx, hy, hz, FX.smoke, 1, 1.1, 0.8, 1.8, false, -1); }
    else c.fxT = 0.5;
    if (c.tb && c === me.car && Math.abs(c.v) > 8) { const W = c.mesh.userData.wheels; for (let q = 0; q < 4; q++) if (c.tb & 1 << q && Math.random() < 0.5) { const p = W[q].position, wx = c.x + Math.cos(c.yaw) * p.x + fx * p.z, wz = c.z - Math.sin(c.yaw) * p.x + fz * p.z; puff(wx, 0.1, wz, FX.spark, 2, 0.1, 2.5, 0.25, true); } }
  }
  stepLampsBack(dt); }
// arabanın duvar/ağaç/direk çarpışması: arabanın boyu boyunca 3 daire (tek daire burnu duvara gömüyordu)
const _sg2 = [];
/* ===== HAVALANMA: rampadan/tepeden hızlı çıkınca araba yerden kopar, yer çekimiyle düşer, sert inişte sarsılır ve hasar alır.
   Yalnız bizim sürdüğümüz arabada çalışır (c.ah: yerden yükseklik, c.vA: mutlak dikey hız, c.at: havada geçen süre, c.aP: havadaki burun açısı).
   Zemin = katmanlı yol yüksekliği (ön/arka teker ortalaması, çizimdeki gibi) + görsel arazi ortalaması. ===== */
const CAR_G = 15; // arabaya uygulanan yer çekimi (oyun hissi için gerçeğinden biraz güçlü: uçuşlar kısa ve tok)
function carGround(c, ref) { const S = CAR_SPECS[c.ty], sy = Math.sin(c.yaw), cy = Math.cos(c.yaw); let g;
  if (S && !S.moto) { const wf = S.wf ?? S.f - 0.9, wr = S.wr ?? S.r + 0.9; g = (groundH(c.x + sy * wf, c.z + cy * wf, ref) + groundH(c.x + sy * wr, c.z + cy * wr, ref)) / 2; if (Math.abs(g - ref) > 1.2 && !c.air) g = groundH(c.x, c.z, ref); } else g = groundH(c.x, c.z, ref);
  if (TERR.H && !INT) g += (terrH(c.x + sy * 1.3, c.z + cy * 1.3) + terrH(c.x - sy * 1.3, c.z - cy * 1.3) + terrH(c.x + cy * 0.8, c.z - sy * 0.8) + terrH(c.x - cy * 0.8, c.z + sy * 0.8)) / 4;
  return g; }
function carAir(c, dt) { if (INT || c.sinking || c.sunk || c.wreck || Math.abs(c.fr || 0) > 0.3 || dt <= 0) { c.air = false; c.ah = 0; c.vA = 0; c.Hp = null; return; }
  const ref = (c.gy || 0) + (c.ah || 0), g = carGround(c, ref), Hp = c.Hp, jump = c.Hx == null || Math.hypot(c.x - c.Hx, c.z - c.Hz) > 6;
  c.Hp = g; c.Hx = c.x; c.Hz = c.z; if (Hp == null || jump) { c.air = false; c.ah = 0; c.vA = 0; return; } // ışınlanma / ilk kare
  const gv = Math.max(-40, Math.min(25, (g - Hp) / dt)), A0 = Hp + (c.ah || 0);
  if (!c.air && g - Hp > 0.3) { c.vA = 0; c.ah = 0; return; } // ani yükselme (alttaki yoldan rampa katmanına geçiş, yüksek bordür): fırlatmaz, oturur
  if (!c.air) { /* yerdeyken dikey hız zeminin hızını amortisör gibi yumuşak izler (kaldırıma çarpınca fırlamasın).
       Zemin, serbest düşüşten hızlı uzaklaşıyorsa (rampa ağzı, tepe, kaldırım/uçurum kenarı) araba yerden kopar */
    const vB = (c.vA || 0) + (gv - (c.vA || 0)) * Math.min(1, dt * 12), An = A0 + (vB - CAR_G * dt) * dt;
    c.vA = vB; if (An > g + 0.01 && Math.abs(c.v) > 4) { c.air = true; c.at = 0; c.aP = c.tpD || 0; c.aR = c.trD || 0; c.aPv = 0; }
    else { c.ah = 0; return; } }
  c.at += dt; c.vA -= CAR_G * dt; const A = A0 + c.vA * dt;
  c.aPv = (c.aPv || 0) + 0.55 * dt; c.aP = Math.max(-0.6, Math.min(0.5, (c.aP || 0) + c.aPv * dt)); c.aR *= Math.max(0, 1 - 1.5 * dt); // burun yavaşça düşer, yan yatma düzelir
  if (A > g) { c.ah = A - g; return; }
  // iniş: yere çarpma hızı = arabanın aşağı hızı - zeminin dikey hızı
  const imp = Math.min(gv, 3) - c.vA, at = c.at; c.air = false; c.ah = 0; c.vA = Math.min(gv, 3); c.at = 0;
  if (at < 0.15 || imp < 2.5) return; // küçük sekme (kaldırım, tümsek): sessiz
  const S = CAR_SPECS[c.ty], k = Math.min(1, imp / 16);
  if (!S.moto) { c.pv = (c.pv || 0) + Math.min(3, imp * 0.12); c.rv = (c.rv || 0) + (Math.random() - 0.5) * imp * 0.08; } // amortisör: burun gömülür, hafif yalpa
  c.v *= 1 - 0.12 * k; if (c === me.car) camShake(Math.min(0.7, imp / 22)); crashSound(0.25 + 0.6 * k);
  const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), lx = Math.cos(c.yaw), lz = -Math.sin(c.yaw), hw = (S.W || 1.8) * 0.42;
  for (const z of [S.wf ?? S.f - 0.9, S.wr ?? S.r + 0.9]) for (const s of [-1, 1]) puff(c.x + fx * z + lx * hw * s, (c.gy || 0) + 0.25, c.z + fz * z + lz * hw * s, FX.tsmoke, SMK_LO ? 1 : 2, 1.2 + 1.5 * k, 1.1, SMK_LO ? 0.8 : 1.2, false, -0.4);
  if (imp > 9) damageCar(c, (imp - 9) * 5); // çok sert iniş araca zarar verir (≈ 4 m'den düz düşüş)
  if (c === me.car && at > 0.9) toast('🛫 ' + at.toFixed(1) + ' sn havada kaldın!', 1500); }
function collideCar(c, p) { COLY = (c.gy || 0) + (c.ah || 0); const S = CAR_SPECS[c.ty], r = Math.min(S.W / 2 + 0.05, 1.2), fx = Math.sin(c.yaw), fz = Math.cos(c.yaw); const offs = S.f - S.r > 2 * r + 0.2 ? [S.r + r, (S.f + S.r) / 2, S.f - r] : [(S.f + S.r) / 2];
  nearSegs(p.x, p.z, (S.f - S.r) / 2 + r + 1, _sg2); let hit = null; const sp = Math.hypot(c.v, c.kx || 0, c.kz || 0);
  for (let it = 0; it < 2; it++) for (const o of offs) { const qx = p.x + fx * o, qz = p.z + fz * o;
    for (const s of _sg2) { const dx = s[2] - s[0], dz = s[3] - s[1], L2 = dx * dx + dz * dz || 1; let t = ((qx - s[0]) * dx + (qz - s[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const kx = s[0] + dx * t, kz = s[1] + dz * t, ex = qx - kx, ez = qz - kz, d2 = ex * ex + ez * ez; if (d2 >= r * r) continue;
      if (s.lamp != null && sp > 6.5 && !s.down) { knockLamp(s.lamp, c.x + fx * o, c.z + fz * o, Math.sin(c.yaw) * Math.sign(c.v || 1), Math.cos(c.yaw) * Math.sign(c.v || 1), true); c.v *= 0.8; dentCar(c, kx, kz, 0.06); damageCar(c, 3); continue; }
      const d = Math.sqrt(d2) || 0.001, push = r - d; p.x += ex / d * push; p.z += ez / d * push; if (!hit || push > hit.pen) hit = { nx: ex / d, nz: ez / d, px: kx, pz: kz, pen: push, tree: !!s.tree }; } }
  return hit; }
// devrilen sokak lambaları (araba hızla çarpınca); 4 dk sonra, uzaktayken yerine konur
const LAMPDOWN = [];
function knockLamp(i, x, z, dx, dz, send) { const L = lamps[i]; if (!L || !LAMPI.pole || L.down) return; L.down = true; const s = LAMPI.segs[i]; if (s) { s.down = true; delSeg(s); }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), qy = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), L[2]), dl = Math.hypot(dx, dz) || 1, ax = new THREE.Vector3(dz / dl, 0, -dx / dl);
  q.setFromAxisAngle(ax, 1.42).multiply(qy); m.compose(new THREE.Vector3(L[0], 0.2, L[1]), q, new THREE.Vector3(1, 1, 1)); LAMPI.pole.setMatrixAt(i, m); LAMPI.pole.instanceMatrix.needsUpdate = true;
  const z0 = new THREE.Matrix4().makeScale(0, 0, 0); for (const im of [LAMPI.bulb, LAMPI.pool]) { im.setMatrixAt(i, z0); im.instanceMatrix.needsUpdate = true; }
  puff(L[0], 1, L[1], FX.spark, 10, 0.15, 5, 0.4, true); puff(L[0], 0.4, L[1], FX.dust, 5, 0.8, 1.5, 0.8); clang(); LAMPDOWN.push([i, 240]);
  if (send && net.mode !== 'solo') net.send({ t: 'lk', o: net.myId, i, dx: +dx.toFixed(2), dz: +dz.toFixed(2) }); }
function stepLampsBack(dt) { for (let k = LAMPDOWN.length - 1; k >= 0; k--) { const e = LAMPDOWN[k]; e[1] -= dt; const L = lamps[e[0]]; if (e[1] > 0 || (L[0] - me.x) ** 2 + (L[1] - me.z) ** 2 < 200 * 200) continue; LAMPDOWN.splice(k, 1); L.down = false;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), L[2]), one = new THREE.Vector3(1, 1, 1); m.compose(new THREE.Vector3(L[0], 0, L[1]), q, one); LAMPI.pole.setMatrixAt(e[0], m); LAMPI.bulb.setMatrixAt(e[0], m);
    m.compose(new THREE.Vector3(L[0], groundH(L[0], L[1]) + 0.07, L[1]), q, one); LAMPI.pool.setMatrixAt(e[0], m); for (const im of [LAMPI.pole, LAMPI.bulb, LAMPI.pool]) im.instanceMatrix.needsUpdate = true; const s = LAMPI.segs[e[0]]; s.down = false; LAMPI.segs[e[0]] = addSeg(s[0], s[1], s[2], s[3]); LAMPI.segs[e[0]].lamp = e[0]; } }
function clang() { const ac = audio(); if (!ac || !sGate('clang', 200)) return; const t = ac.currentTime; for (const f of [420, 1130, 2380]) { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f * (0.95 + Math.random() * 0.1); const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9); o.connect(g).connect(masterOut()); o.start(t); o.stop(t + 1); } crashSound(0.4); }
// ağ: araba olayları (fark olarak hasar, lastik, göçük, takla, batma, tamir)
function applyCE(m) { if (m.o === net.myId) return; if (m.t === 'lk') { const L = lamps[m.i]; if (L) knockLamp(m.i, L[0], L[1], +m.dx || 0, +m.dz || 1, false); return; }
  const c = m.tr ? traffic[m.i] : cars[m.i]; if (!c) return;
  if (m.k === 'd') damageCar(c, Math.min(200, +m.v || 0), false); else if (m.k === 'tb') burstTyre(c, m.q & 3, false); else if (m.k === 'dn' && Array.isArray(m.p)) addDent(c, m.p.map(Number));
  else if (m.k === 'fr') { if (c !== me.car) { c.fr = +m.f || 0; c.frv = +m.w || 0; c.flipBack = !!m.b; } } else if (m.k === 'snk') { c.sinking = true; c.sinkY = c.sinkY || 0; }
  else if (m.k === 'gone') { c.x = 1e6; c.vis = false; c.ph = true; c.driver = null; }
  else if (m.k === 'dr') { if (Math.hypot(c.x - me.x, c.z - me.z) < 120) doorFx(c, Math.min(3, (m.h || 55) / 100), 0, m.i | 0); }
  else if (m.k === 'pt') { const q = m.p | 0; if (q >= 1 && q <= 13) partOff(c, q, false, m.b ? 1 : 0); }
  else if (m.k === 'hn') hornSound(c, !!m.on && Math.hypot(c.x - me.x, c.z - me.z) < 250);
  else if (m.k === 'fix') { c.hp = CAR_HP; c.dn = null; c.tb = 0; c.gb = 0; c.pm = 0; c.pd = null; c.burn = 0; } }
// sanayide tamir
function carDamaged(c) { return c && (carHp(c) < CAR_HP || c.tb || (c.dn && c.dn.length) || c.gb || c.pm); }
const partsOff = c => { let b = (c.pm || 0) >> 1, n = 0; while (b) { n += b & 1; b >>= 1; } return n; };
function fixCost(c) { return Math.max(500, Math.round(((CAR_HP - carHp(c)) * 45 + flats(c).n * 650 + (c.dn || []).reduce((a, d) => a + d[3] * 2500, 0) + ((c.gb || 0) ? 400 : 0) + partsOff(c) * 900) / 50) * 50); }
function fixCar() { const c = me.car; if (!carDamaged(c)) { toast('Araban sağlam 👍'); return; } if (c.burn > 0 || c.wreck) { toast('Yanan arabayı tamir edemeyiz!'); return; } const cost = fixCost(c); if (!spend(cost)) return;
  c.hp = CAR_HP; c.dn = null; c.tb = 0; c.gb = 0; c.pm = 0; c.pd = null; sendCE(c, 'fix', {}); click(1200, 0.05, 0.2); click(1600, 0.05, 0.2, 0.12); toast('🔧 Araba tamir edildi · ' + fmtTL(cost), 2000); }
// oyuncuya çarpma: hızla orantılı fırlatma + hasar (host dağıtır)
const FLCD = {};
function hitPlayers(c) { const v = Math.abs(c.v); if (v < 3) return; const S = CAR_SPECS[c.ty], fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), now = performance.now();
  for (const [id, o] of Object.entries(net.others)) { if (o.target.car != null || o.target.rd != null || o.target.d || (FLCD[id] || 0) > now) continue; const dx = o.x - c.x, dz = o.z - c.z, lz = dx * fx + dz * fz, lx = dx * fz - dz * fx;
    if (Math.abs(lx) > S.W / 2 + 0.45 || Math.abs(lz) > S.L / 2 + 0.45 || o.y > (c.gy || 0) + 1.4) continue; FLCD[id] = now + 1200;
    const sg = Math.sign(c.v), side = Math.sign(lx) || 1, vx = fx * c.v * 0.9 + fz * side * v * 0.25 * sg, vz = fz * c.v * 0.9 - fx * side * v * 0.25 * sg;
    const m = { t: 'fl', to: id, vx: +vx.toFixed(2), vz: +vz.toFixed(2), vy: +Math.min(10, 2.5 + v * 0.3).toFixed(2), dmg: v < 6 ? 0 : Math.round((v - 5) * 4.5) };
    net.send(m); c.v *= 0.85; crashSound(Math.min(1, v / 25)); puff(o.x, 1, o.z, FX.blood, v > 10 ? 10 : 4, 0.35, 2.5, 0.6); } }
function netFling(from, m) { // host: hedefe ilet + hasarı işle
  if (m.to === net.myId) applyFling(m); else net.conns.find(cn => cn.pid === m.to && cn.open)?.send(m);
  if (m.dmg > 0) hostHit(from, { to: m.to, dmg: m.dmg, w: 9 }); }
function applyFling(m) { if (me.dead || INT) return; if (me.car || me.ride) return; me.rag = { t: 0.9 + Math.hypot(m.vx, m.vz) / 18, vx: m.vx, vz: m.vz, rx: 0, sp: 6 + Math.hypot(m.vx, m.vz) * 0.5 }; me.vy = m.vy; me.y += 0.05; setScope(false); gun.fire = false; camShake(0.5); }
// yerde savrulma (kendi oyuncum)
function stepRag(dt) { const R = me.rag; const gy = groundH(me.x, me.z, me.y), air = me.y > gy + 0.02;
  const p = { x: me.x + R.vx * dt, z: me.z + R.vz * dt }; if (collide(p, 0.4)) { R.vx *= -0.3; R.vz *= -0.3; } if (!blocked(p.x, p.z)) { me.x = p.x; me.z = p.z; }
  me.vy -= GRAV * dt; me.y += me.vy * dt; if (me.y < gy) { me.y = gy; if (me.vy < -13) selfHurt((-me.vy - 13) * 6); if (me.vy < -5) me.vy *= -0.3; else me.vy = 0; }
  if (!air) { const f = Math.max(0, 1 - 4 * dt); R.vx *= f; R.vz *= f; R.t -= dt; R.sp *= Math.max(0, 1 - 5 * dt); }
  R.rx += R.sp * dt; const U = mesh.userData; U.body.rotation.x = air ? R.rx : -1.45; U.body.position.y = air ? 0.6 : 0.25; me.moving = 0;
  if (R.t <= 0) { me.rag = null; U.body.rotation.x = 0; U.body.position.y = 0.93; resetPose?.(mesh); } }
let _ac = null;
function crashSound(k) { const ac = audio(); if (!ac || !sGate('crash', 140)) return; const t = ac.currentTime, n = ac.createBufferSource(), L = ac.sampleRate * 0.35 | 0, buf = ac.createBuffer(1, L, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.5);
  n.buffer = buf; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + k * 1500; const g = ac.createGain(); g.gain.value = 0.25 + k * 0.5; n.connect(f); f.connect(g); g.connect(masterOut()); n.start(t); }
let shakeA = 0; function camShake(a) { shakeA = Math.max(shakeA, a); }
const camT = new THREE.Vector3();
let CAMA = 0;
function setNear(n) { if (camera.near !== n) { camera.near = n; camera.updateProjectionMatrix(); } }
function updateCamera(dt) {
  if (BUILD) { mesh.visible = true; buildCam(); return; }
  if (STYLE) { styleCam(dt); return; }
  const veh = me.car || me.ride, inCar = !!veh;
  if (DASH) DASH.m.visible = false;
  if (fps || gun.scoped) {
    // araç içinde cam, kapı ve direk kafaya 0,3 m'den yakın: yakın kırpma mesafesi küçülmezse bunlar kesik kesik görünüyordu
    setNear(inCar ? 0.04 : 0.3);
    // araç içi FPS: oturulan koltukta kafa hizası (şoför direksiyonu görür)
    if (inCar) { const Gc = CARG[veh.ty], st = me.ride ? me.seat : 0, s = Gc?.seats?.[st] || [0.36, 1.3, -0.4], E = st < 2 && Gc?.eye, cy = Math.cos(veh.yaw), sy = Math.sin(veh.yaw), lz = E ? E[2] : s[2] + 0.06, ex = E ? Math.sign(s[0] || 1) * E[0] : s[0];
      dashSpeed(veh, ex, E ? E[1] : s[1], lz, st === 0 && veh === me.car); camera.position.set(veh.x + cy * ex + sy * lz, (veh.gy || 0) + (veh.ah || 0) + (E ? E[1] : Math.max(s[1] + 0.03, Math.min(CAR_SPECS[veh.ty].belt + 0.27, (CAR_SPECS[veh.ty].hIn ?? 9) - 0.1))) /* göz torpidonun üstünde: yol görünsün */, veh.z - sy * ex + cy * lz); }
    else camera.position.set(me.x, me.y + 1.68, me.z);
    camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ'); mesh.visible = false; return;
  }
  mesh.visible = !inCar; setNear(0.5); /* üçüncü şahısta kamera 4+ m geride: yakın düzlem 0.5 uzak derinlik hassasiyetini ~1.7 kat artırır (uzak titreme) */
  /* silah elde olsa da kamera aynı kalır (GTA gibi); yalnızca sağ tıkla nişan alınca yumuşakça omuz üstüne yaklaşır */
  const ads = gun.w && !inCar && !me.dead && gun.ads ? 1 : 0; CAMA = CAMA + (ads - CAMA) * Math.min(1, dt * 9);
  const dist = inCar ? (CAR_SPECS[veh.ty]?.cam || 9) : 4.2 - 1.9 * CAMA, hgt = inCar ? 1.6 : 1.55;
  camT.set(me.x, me.y + hgt, me.z); if (!inCar && CAMA > 0.005) { camT.x += Math.cos(me.yaw) * 0.55 * CAMA; camT.z -= Math.sin(me.yaw) * 0.55 * CAMA; }
  const cp = Math.cos(me.pitch), dx = Math.sin(me.yaw) * cp, dz = Math.cos(me.yaw) * cp;
  const d = Math.min(dist, rayDist(camT.x, camT.z, dx, dz, dist) - 0.3);
  /* tünel / alt geçitte zemin y<0: taban sınırı oyuncuya göre (eskiden mutlak 0,4 idi, kamera tepeye fırlıyordu); dar yerde duvara değince kamera biraz yükselir */
  const lift = inCar ? 0 : Math.min(1.6, Math.max(0, dist - d) * 0.45), fl = Math.min(0.4, (veh ? veh.gy || 0 : me.y) + 0.4);
  camera.position.set(camT.x + dx * d, Math.max(fl, camT.y - Math.sin(me.pitch) * d + (inCar ? 1.5 : 0.3) + lift), camT.z + dz * d);
  camera.lookAt(camT.x, camT.y + (inCar ? 0.8 : 0.2), camT.z);
}

// ---------- mini harita ----------
let mapCanvas, MS; // MS: m→px
function buildMinimap() {
  const W = 2048; const bw = MK.w * MK.c, bh = MK.h * MK.c; MS = W / Math.max(bw, bh);
  mapCanvas = document.createElement('canvas'); mapCanvas.width = Math.ceil(bw * MS); mapCanvas.height = Math.ceil(bh * MS); const g = mapCanvas.getContext('2d');
  const tx = x => (x - MK.x0) * MS, tz = z => (z - MK.z0) * MS;
  g.fillStyle = '#2f7fb5'; g.fillRect(0, 0, mapCanvas.width, mapCanvas.height);
  g.fillStyle = '#d8d3c4'; g.beginPath(); MAP.boundary.forEach(([x, z], i) => i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z))); g.closePath(); g.fill();
  const poly = (R, c) => { g.fillStyle = c; g.beginPath(); R.forEach(([x, z], i) => i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z))); g.closePath(); g.fill(); };
  for (const [c, e] of MAP.a) { if (!AREA_COL[c] || c === 'residential') continue; const R = dec(e); let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } if (blocked(cx / R.length, cz / R.length)) continue; poly(R, AREA_COL[c]); }
  for (const [k, L] of FILLS) poly(L, k === 'saha' ? AREA_COL.pitch : k === 'oyun' ? AREA_COL.playground : AREA_COL.park);
  for (const [c, e, he] of MAP.w) { g.fillStyle = c === 'swimming_pool' ? '#5ccbea' : '#2f7fb5'; g.beginPath(); for (const R of [dec(e), ...(he || []).map(dec)]) R.forEach(([x, z], i) => i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z))); g.fill('evenodd'); }
  g.fillStyle = '#a9a296'; for (const b of MAP.b) poly(dec(b[3]), '#aaa397');
  for (const gg of MAP.g) { g.fillStyle = '#b3ac9f'; const s = Math.max(1, gg[2] / 4 * MS); g.fillRect(tx(gg[0] / 4) - s / 2, tz(gg[1] / 4) - s / 2, s, s); }
  const RC = { trunk: ['#f6c343', 5], motorway: ['#f6c343', 5], primary: ['#fff1b8', 3.2], secondary: ['#ffffff', 2.6], tertiary: ['#ffffff', 2], minor: ['#ffffff', 1.3], busway: ['#c0504d', 1.5], service: ['#f4f4f4', 0.8] };
  g.lineCap = g.lineJoin = 'round';
  for (const cls of ['service', 'minor', 'tertiary', 'secondary', 'busway', 'primary', 'trunk', 'motorway']) { const rc = RC[cls]; g.strokeStyle = rc[0]; g.lineWidth = rc[1];
    for (const [, e] of (MAP.r[cls] || [])) { const R = dec(e); g.beginPath(); R.forEach(([x, z], i) => i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z))); g.stroke(); } }
  g.strokeStyle = '#e53935'; g.lineWidth = 4; g.beginPath(); MAP.boundary.forEach(([x, z], i) => i ? g.lineTo(tx(x), tz(z)) : g.moveTo(tx(x), tz(z))); g.closePath(); g.stroke();
}
const mm = $('minimap').getContext('2d');
function drawMinimap() {
  const S = $('minimap').width, zoom = (me.car ? 0.9 : 1.6) * S / 150; // px per map px
  mm.save(); mm.clearRect(0, 0, S, S); mm.beginPath(); mm.arc(S / 2, S / 2, S / 2, 0, 7); mm.clip();
  mm.fillStyle = '#2f7fb5'; mm.fillRect(0, 0, S, S);
  mm.translate(S / 2, S / 2); mm.rotate(me.yaw); mm.scale(zoom, zoom);
  mm.drawImage(mapCanvas, -(me.x - MK.x0) * MS, -(me.z - MK.z0) * MS);
  for (const p of Object.values(net.others)) { mm.fillStyle = p.color || '#0f0'; mm.beginPath(); mm.arc((p.x - me.x) * MS, (p.z - me.z) * MS, 4 / zoom, 0, 7); mm.fill(); }
  for (const l of LANDMARKS) { const [x, z] = LM[l.id]; mm.fillStyle = l.col; mm.beginPath(); mm.arc((x - me.x) * MS, (z - me.z) * MS, 3.5 / zoom, 0, 7); mm.fill(); }
  for (const H of HOUSES) { if (!myHome(H)) continue; const dx = (H.x - me.x) * MS, dz = (H.z - me.z) * MS; if (Math.abs(dx) > 200 || Math.abs(dz) > 200) continue; mm.fillStyle = '#43a047'; mm.strokeStyle = '#fff'; mm.lineWidth = 1.5 / zoom; mm.beginPath(); mm.rect(dx - 3.5 / zoom, dz - 3.5 / zoom, 7 / zoom, 7 / zoom); mm.fill(); mm.stroke(); }
  if (me.car) for (const f of FUELS) { const dx = (f.x - me.x) * MS, dz = (f.z - me.z) * MS; if (Math.abs(dx) > 200 || Math.abs(dz) > 200) continue; mm.fillStyle = '#ff6d00'; mm.strokeStyle = '#fff'; mm.lineWidth = 1.2 / zoom; mm.beginPath(); mm.arc(dx, dz, 3 / zoom, 0, 7); mm.fill(); mm.stroke(); }
  drawPlotMarks(mm, x => (x - me.x) * MS, z => (z - me.z) * MS, 1 / zoom, false); jobMinimap(mm, x => (x - me.x) * MS, z => (z - me.z) * MS, 1 / zoom, false);
  mm.restore();
  mm.fillStyle = '#ffb636'; mm.beginPath(); mm.moveTo(S / 2, S / 2 - 8); mm.lineTo(S / 2 - 6, S / 2 + 6); mm.lineTo(S / 2 + 6, S / 2 + 6); mm.fill();
  mm.fillStyle = '#fff'; if (mm.font !== 'bold 12px system-ui') mm.font = 'bold 12px system-ui'; /* font atamak sayfa stilini yeniden hesaplatıyordu (~2 ms) */ mm.textAlign = 'center'; mm.fillText('K', S / 2 + Math.sin(me.yaw) * -(S / 2 - 13), S / 2 - Math.cos(me.yaw) * (S / 2 - 13) + 4);
}
function toggleMap() {
  const bm = $('bigmap'); const show = bm.classList.contains('hidden'); bm.classList.toggle('hidden', !show);
  if (show) { document.exitPointerLock?.(); BMV.z = 1; BMV.cx = BMV.cz = null; drawBigMap(); }
}
/* büyük harita görünümü: yakınlaştırma (z) ve merkez (dünya x,z) */
const BMV = { z: 1, cx: null, cz: null, MAX: 8 };
function bmXf() { const c = $('bigc'), W = c.width, H = c.height, z = BMV.z; if (BMV.cx == null || z <= 1) { BMV.cx = MK.x0 + W / 2 / MS; BMV.cz = MK.z0 + H / 2 / MS; }
  /* kenarlardan taşmasın */ const hw = W / 2 / MS / z, hh = H / 2 / MS / z; BMV.cx = Math.max(MK.x0 + hw, Math.min(MK.x0 + W / MS - hw, BMV.cx)); BMV.cz = Math.max(MK.z0 + hh, Math.min(MK.z0 + H / MS - hh, BMV.cz));
  return { z, ox: W / 2 - z * (BMV.cx - MK.x0) * MS, oy: H / 2 - z * (BMV.cz - MK.z0) * MS }; }
function bmWorld(e) { const c = $('bigc'), r = c.getBoundingClientRect(), X = bmXf(), px = (e.clientX - r.left) / r.width * c.width, py = (e.clientY - r.top) / r.height * c.height; return [(px - X.ox) / X.z / MS + MK.x0, (py - X.oy) / X.z / MS + MK.z0]; }
function drawBigMap() {
  const c = $('bigc'); if (c.width !== mapCanvas.width) { c.width = mapCanvas.width; c.height = mapCanvas.height; } const g = c.getContext('2d'); const X = bmXf(), Z = X.z, k = 1 / Math.pow(Z, 0.75);
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#123'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = Z < 3;
  g.setTransform(Z, 0, 0, Z, X.ox, X.oy); g.drawImage(mapCanvas, 0, 0);
  const tx = x => (x - MK.x0) * MS, tz = z => (z - MK.z0) * MS;
  g.font = 'bold ' + (22 * k).toFixed(1) + 'px system-ui'; g.textAlign = 'center';
  for (const l of LANDMARKS) { const [x, z] = LM[l.id]; g.fillStyle = l.col; g.beginPath(); g.arc(tx(x), tz(z), 9 * k, 0, 7); g.fill(); g.lineWidth = 4 * k; g.strokeStyle = '#000a'; g.strokeText(l.n, tx(x), tz(z) - 14 * k); g.fillStyle = '#fff'; g.fillText(l.n, tx(x), tz(z) - 14 * k); }
  g.font = (34 * k).toFixed(1) + 'px system-ui'; for (const f of FUELS) g.fillText('⛽', tx(f.x), tz(f.z) + 12 * k); for (const H of HOUSES) { const m = myHome(H); g.font = ((m ? 40 : 24) * k).toFixed(1) + 'px system-ui'; g.fillText(m ? '🏠' : '🏷️', tx(H.x), tz(H.z) + 10 * k); } g.font = 'bold ' + (22 * k).toFixed(1) + 'px system-ui';
  drawPlotMarks(g, tx, tz, k, true); jobMinimap(g, tx, tz, k, true);
  for (const p of Object.values(net.others)) { g.fillStyle = p.color; g.beginPath(); g.arc(tx(p.x), tz(p.z), 10 * k, 0, 7); g.fill(); g.lineWidth = 4 * k; g.strokeStyle = '#000a'; g.strokeText(p.name || '?', tx(p.x), tz(p.z) - 16 * k); g.fillStyle = '#fff'; g.fillText(p.name || '?', tx(p.x), tz(p.z) - 16 * k); }
  g.fillStyle = '#ffb636'; g.strokeStyle = '#000'; g.lineWidth = 3 * k; g.beginPath(); g.arc(tx(me.x), tz(me.z), 13 * k, 0, 7); g.fill(); g.stroke();
  g.setTransform(1, 0, 0, 1, 0, 0); const tip = $('bmTip'); if (tip) tip.textContent = Z >= 4 ? 'Dokun: oraya ışınlan · sürükle: kaydır · － ile uzaklaş' : 'Dokun: yakınlaştır (x' + Z + ') · sürükle: kaydır · tekerlek / ＋－: yakınlaştır';
}
function bmZoom(f, wx, wz) { const z0 = BMV.z, z1 = Math.max(1, Math.min(BMV.MAX, z0 * f)); if (z1 === z0) return; bmXf(); if (wx != null) { /* imlecin altındaki nokta yerinde kalsın */ BMV.cx = wx - (wx - BMV.cx) * z0 / z1; BMV.cz = wz - (wz - BMV.cz) * z0 / z1; } BMV.z = z1; drawBigMap(); }
function teleport(x, z) { if (me.ride) leaveRide();
  if (INT) { INT.g.visible = false; INT = null; }
  // boş yer ara
  for (let r = 0; r < 80; r += 4) for (let a = 0; a < 6.28; a += 0.7) { const p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
    if (blocked(p.x, p.z) || insideBuilding(p.x, p.z)) continue; const q = { x: p.x, z: p.z }; if (collide(q, me.car ? 2.5 : 0.8)) continue;
    if (me.car) { me.car.x = p.x; me.car.z = p.z; me.car.v = 0; me.car.mesh.position.set(p.x, 0, p.z); }
    me.x = p.x; me.z = p.z; me.y = 0; $('bigmap').classList.add('hidden'); return true; }
  toast('Oraya ışınlanamadın'); return false;
}
function goLandmark(l) { if (me.ride) leaveRide(); const [tx, tz, TR] = l.tc || [...LM[l.id], 10];
  for (let r = TR + 18; r < TR + 200; r += 8) { let best = null;
    for (let a = 0; a < 6.283; a += 0.26) { const px = tx + Math.sin(a) * r, pz = tz + Math.cos(a) * r; const q = { x: px, z: pz };
      if (blocked(px, pz) || insideBuilding(px, pz) || collide(q, 1.5)) continue;
      const dx = tx - px, dz = tz - pz, L = Math.hypot(dx, dz); const free = rayDist(px, pz, dx / L, dz / L, L); const back = rayDist(px, pz, -dx / L, -dz / L, 6);
      if (free >= r - TR - 2 && back > 4.5) { const sc = free + back; if (!best || sc > best.sc) best = { px, pz, a, sc }; } }
    if (best) { me.x = best.px; me.z = best.pz; me.y = 0; if (me.car) { me.car.x = me.x; me.car.z = me.z; me.car.v = 0; me.car.mesh.position.set(me.x, 0, me.z); }
      $('bigmap').classList.add('hidden'); me.yaw = best.a; me.pitch = r > 70 ? 0.05 : -0.02; return; } }
  teleport(tx, tz + TR + 20); me.yaw = 0; }
function setupMapUI() {
  $('bmClose').onclick = toggleMap;
  { const c = $('bigc'); let dn = null;
    c.addEventListener('pointerdown', e => { dn = { x: e.clientX, y: e.clientY, cx: BMV.cx, cz: BMV.cz, mv: false }; c.setPointerCapture?.(e.pointerId); });
    c.addEventListener('pointermove', e => { if (!dn) return; const dx = e.clientX - dn.x, dy = e.clientY - dn.y; if (!dn.mv && Math.hypot(dx, dy) < 8) return; dn.mv = true; if (BMV.z <= 1) return;
      const r = c.getBoundingClientRect(), s = c.width / r.width / MS / BMV.z; BMV.cx = dn.cx - dx * s; BMV.cz = dn.cz - dy * s; drawBigMap(); });
    c.addEventListener('pointerup', e => { const d = dn; dn = null; if (!d || d.mv) return; const [x, z] = bmWorld(e); if (BMV.z >= 4) teleport(x, z); else bmZoom(2, x, z); });
    c.addEventListener('wheel', e => { e.preventDefault(); const [x, z] = bmWorld(e); bmZoom(e.deltaY < 0 ? 1.4 : 1 / 1.4, x, z); }, { passive: false });
    $('bmIn').onclick = () => bmZoom(2); $('bmOut').onclick = () => bmZoom(0.5); }
  const tp = $('tplist'); { const b = document.createElement('button'); b.textContent = '🏗️ Satılık arsalar / işletmelerim'; b.style.background = '#2e7d32'; b.onclick = () => { toggleMap(); openMyList(); }; tp.appendChild(b); }
  for (const l of LANDMARKS) { const b = document.createElement('button'); b.textContent = '📍 ' + l.n; b.onclick = () => goLandmark(l); tp.appendChild(b); }
}

// ---------- bölge adı ----------
let lastArea = '', areaT = 0;
function areaName() {
  const pl = plotAt(me.x, me.z, 3); if (pl) { const o = plotOwner(pl.id); return o === 'me' ? ECO.biz[pl.id].nm : o ? o.nm + ' (' + o.n + ')' : 'Satılık arsa #' + pl.id; }
  if (me.x > 1690 && me.x < 2760 && me.z > -1270 && me.z < 610) return 'Sanayi Bölgesi';
  let best = null, bd = 260 * 260; for (const l of LANDMARKS) { const [x, z] = LM[l.id]; const d = (x - me.x) ** 2 + (z - me.z) ** 2; if (d < bd) { bd = d; best = l; } }
  return best ? best.n.replace(' (tahmini)', '') : '';
}

// ---------- AĞ (PeerJS, host yetkili, en fazla 4 kişi) ----------
const PREFIX = 'bdz-acikdunya-v1-';
const PEER_OPT = new URLSearchParams(location.search).get('peerhost') ? { host: '127.0.0.1', port: 9000, path: '/', secure: false } : {};
const net = {
  mode: 'solo', peer: null, conns: [], host: null, others: {}, myId: 'me', pending: null,
  send(m) { if (this.mode === 'client' && this.host?.open) this.host.send(m); else if (this.mode === 'host') this.handle(this.myId, m); },
  broadcast(m) { for (const c of this.conns) if (c.open) c.send(m); },
  requestCar(c, cb) {
    if (this.mode === 'client') { this.pending = cb; this.host.send({ t: 'req', car: c.id }); setTimeout(() => { if (this.pending === cb) { this.pending = null; cb(false); } }, 3000); }
    else { if (c.driver && c.driver !== this.myId) cb(false); else { c.driver = this.myId; cb(true); } }
  },
  requestSeat(c, cb) {
    if (this.mode === 'client') { this.seatCb = cb; this.host.send({ t: 'preq', car: c.id }); setTimeout(() => { if (this.seatCb === cb) { this.seatCb = null; cb(-1); } }, 3000); }
    else if (this.mode === 'host') cb(this.giveSeat(c, this.myId)); else cb(-1);
  },
  // host: boş yolcu koltuğu ver (0 şoför koltuğu). Yeni verilen koltuk 3 sn ayrılır, sonra oyuncunun durumundan doğrulanır
  giveSeat(c, pid) { if (!c || !c.driver || c.driver === pid) return -1; const S = CARG[c.ty]?.seats || [], now = performance.now(); c.pax = c.pax || {};
    for (let s = 1; s < S.length; s++) { const q = c.pax[s]; if (q && q.pid !== pid && (now - q.t < 3000 || this.riding(q.pid, c.id, s))) continue;
      for (const k in c.pax) if (c.pax[k].pid === pid) delete c.pax[k]; c.pax[s] = { pid, t: now }; return s; } return -1; },
  riding(pid, cid, s) { if (pid === this.myId) return me.ride?.id === cid && me.seat === s; const t = this.others[pid]?.target; return !!t && t.rd === cid && t.st === s; },
  startHost(code) {
    return new Promise((res, rej) => {
      this.peer = new Peer(PREFIX + code, PEER_OPT); this.peer.on('open', id => { this.mode = 'host'; this.myId = 'h'; me.id = 'h'; res(); });
      this.peer.on('error', e => rej(e));
      this.peer.on('connection', conn => {
        conn.on('open', () => {
          if (this.conns.filter(c => c.open).length >= 3) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 300); return; }
          conn.pid = 'p' + Math.random().toString(36).slice(2, 7); this.conns.push(conn);
          conn.send({ t: 'welcome', id: conn.pid, cars: cars.filter(c => c.moved || c.driver).map(c => [c.id, c.x, c.z, c.yaw, c.driver]), nc: cars.filter(c => c.extra && !c.ph).map(c => [c.id, c.ty, c.mesh.userData.hex, c.x, c.z, c.yaw]) });
        });
        conn.on('data', m => this.handle(conn.pid, m, conn));
        conn.on('close', () => { this.conns = this.conns.filter(c => c !== conn); const o = this.others[conn.pid]; if (o) { toast(o.name + ' çıktı'); removeOther(conn.pid); } netPlotLeave(conn.pid); for (const c of cars) { if (!c) continue; if (c.driver === conn.pid) c.driver = null; if (c.pax) for (const k in c.pax) if (c.pax[k].pid === conn.pid) delete c.pax[k]; } });
      });
    });
  },
  startClient(code) {
    return new Promise((res, rej) => {
      this.peer = new Peer(PEER_OPT); this.peer.on('error', e => rej(e));
      this.peer.on('open', () => {
        const conn = this.peer.connect(PREFIX + code, { reliable: false }); this.host = conn; const to = setTimeout(() => rej(new Error('Oda bulunamadı')), 9000);
        conn.on('data', m => {
          if (m.t === 'full') { clearTimeout(to); rej(new Error('Oda dolu (4 kişi)')); }
          else if (m.t === 'welcome') { clearTimeout(to); this.mode = 'client'; this.myId = m.id; me.id = m.id; for (const [id, ty, hex, x, z, yaw] of m.nc || []) ensureCar(id, ty, hex, x, z, yaw); for (const [id, x, z, yaw, d] of m.cars) { const c = cars[id]; if (c) { c.x = x; c.z = z; c.yaw = yaw; c.driver = d; c.moved = true; c.mesh.position.set(x, 0, z); c.mesh.rotation.y = yaw; } } res(); }
          else this.onClient(m);
        });
        conn.on('close', () => { if (started) { toast('Oda kapandı, tek başına devam', 4000); this.mode = 'solo'; if (me.ride) leaveRide(); for (const id in this.others) removeOther(id); for (const t of traffic) t.vis = false; for (const q of peds) q.rem = false; } });
      });
    });
  },
  handle(pid, m, conn) { // host tarafı
    if (m.t === 's') { if (pid === this.myId) return; let o = this.others[pid]; if (!o) { if (!m.n) return; o = addOther(pid, m.n, m.c); toast(m.n + ' katıldı'); } stDefaults(m); Object.assign(o.target, m); if (m.n) o.name = m.n; if (m.c) o.color = m.c;
      if (m.car != null) { const c = cars[m.car]; if (c && c.driver === pid) { c.tx = m.cx; c.tz = m.cz; c.tyaw = m.cy; c.moved = true; c.tah = m.ca || 0; c.tap = m.cp || 0; c.tahT = performance.now(); } } }
    else if (m.t === 'sh') { this.broadcast(m); netEvent(m); if (m.a) panicPeds(m.a[0], m.a[2], 40); }
    else if (m.t === 'ph') { const q = pedById.get(m.id); if (q) hurtPed(q, Math.min(400, +m.d || 0), +m.dx || 0, +m.dz || 0, !!m.hs, m.by != null ? m.by : undefined); }
    else if (m.t === 'pk') { const q = pedById.get(m.id); if (q && q.st !== 'dead') { killPed(q, +m.dx || 0, +m.dz || 0, false, +m.sp || 0); puff(q.x, 1, q.z, FX.blood, 8, 0.35, 2.5, 0.6); } }
    else if (m.t === 'gl' || m.t === 'dk') { applyCarEv(m); this.broadcast(m); }
    else if (m.t === 'ce' || m.t === 'lk') { applyCE(m); this.broadcast(m); }
    else if (m.t === 'plc' || m.t === 'plu' || m.t === 'buy') netPlotHost(pid, m, conn);
    else if (m.t === 'hit') { hostHit(pid, m); }
    else if (m.t === 'fl') netFling(pid, m);
    else if (m.t === 'bz') bzRelay(pid, m);
    else if (m.t === 'bbp' || m.t === 'bbs' || m.t === 'bbt' || m.t === 'bbd' || m.t === 'bbr') bbHandle(pid, m);
    else if (m.t === 'cp') { recvPush(m); for (const cn of this.conns) if (cn.open && cn.pid !== pid) cn.send(m); }
    else if (m.t === 'chat') { const out = { t: 'chat', id: pid, n: String(m.n || this.others[pid]?.name || '?').slice(0, 20), x: String(m.x || '').slice(0, 100) }; if (pid !== this.myId) chatShow(pid, out.n, out.x); for (const cn of this.conns) if (cn.open && cn.pid !== pid) cn.send(out); }
    else if (m.t === 'pay' || m.t === 'payack' || m.t === 'pinv' || m.t === 'prem') { m.fp = pid; m.fn = pid === this.myId ? (me.name || '') : (this.others[pid]?.name || ''); if (m.to === this.myId) ortMsg(m); else this.conns.find(cn => cn.pid === m.to && cn.open)?.send(m); }
    else if (m.t === 'preq') { conn?.send({ t: 'preqr', car: m.car, seat: this.giveSeat(cars[m.car], pid) }); }
    else if (m.t === 'pexit') { const c = cars[m.car]; if (c?.pax?.[m.seat]?.pid === pid) delete c.pax[m.seat]; }
    else if (m.t === 'req') { const c = cars[m.car]; const ok = c && (!c.driver || c.driver === pid) && !(me.car === c); if (ok) c.driver = pid; conn?.send({ t: 'reqr', car: m.car, ok }); }
    else if (m.t === 'steal') { const tr = m.own ? null : traffic[m.tid]; const c = addCar(m.ty, m.col, m.x, m.z, m.yaw); c.driver = pid; c.gb = m.gb || 0; if (m.rim) c.rim = m.rim; if (m.pl) c.pl = m.pl; if (!m.own) ejectNPC(m.x, m.z, m.yaw, tr?.shirt, tr?.drvDead); if (tr) { tr.vis = false; tr.drvDead = false; } this.broadcast({ t: 'nc', id: c.id, ty: m.ty, col: m.col, rim: m.rim, pl: m.pl, x: m.x, z: m.z, yaw: m.yaw, d: pid, ej: m.own ? 0 : 1 }); }
    else if (m.t === 'cc') { const c = cars[m.id]; if (c) { setCarLook(c, m.col, m.rim, m.md); if (m.pl) c.pl = m.pl; } this.broadcast(m); }
    else if (m.t === 'lv') { const o = this.others[pid]; if (o) { o.lv = +m.lv || 1; o.xp = +m.xp || 0; } this.broadcast({ t: 'lv', id: pid, lv: +m.lv || 1, xp: +m.xp || 0 }); }
    else if (m.t === 'exit') { const c = cars[m.car]; if (c && (c.driver === pid || pid === this.myId || m.gone && !c.driver)) { c.driver = null; c.x = m.x; c.z = m.z; c.yaw = m.yaw; c.tx = undefined; c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw; } this.broadcast({ t: 'exit', car: m.car, x: m.x, z: m.z, yaw: m.yaw }); }
  },
  onClient(m) {
    if (m.t === 'snap') {
      const seen = new Set();
      for (const p of m.p) { if (p.id === this.myId) continue; seen.add(p.id); let o = this.others[p.id]; if (!o) { if (!p.n) { this.wantFull = 1; continue; } o = addOther(p.id, p.n, p.c); toast(p.n + ' burada'); } stDefaults(p); Object.assign(o.target, p); if (p.n) o.name = p.n; if (p.c) o.color = p.c; }
      for (const id in this.others) if (!seen.has(id) && !m.p.some(q => q.id === id)) removeOther(id);
      for (const [id, ty, hex, rim] of m.nc || []) { const cc = cars[id]; if (cc && !cc.ph && cc !== me.car && (cc.mesh.userData.hex !== hex || (rim && cc.rim !== rim))) setCarLook(cc, hex, rim || cc.rim); } for (const [id, ty, hex] of m.nc || []) if (!cars[id] || cars[id].ph) { const e = m.c.find(q => q[0] === id); ensureCar(id, ty, hex, e ? e[1] : 1e6, e ? e[2] : 1e6, e ? e[3] : 0); }
      for (const [id, x, z, yaw, d] of m.c) { const c = cars[id]; if (!c || c === me.car) continue; c.driver = d; c.tx = x; c.tz = z; c.tyaw = yaw; c.moved = true; }
      if (m.tr) applyTraffic(m.tr); if (m.pd) applyPeds(m.pd);
    } else if (m.t === 'sh' || m.t === 'hp' || m.t === 'kill') netEvent(m);
    else if (m.t === 'gl' || m.t === 'dk') applyCarEv(m);
    else if (m.t === 'ce' || m.t === 'lk') applyCE(m);
    else if (m.t === 'fl') applyFling(m);
    else if (m.t === 'bz') bzRecv(m);
    else if (m.t === 'bb') bbRecv(m);
    else if (m.t === 'bbg') bbGoal(m);
    else if (m.t === 'bbe') bbEv(m);
    else if (m.t === 'cp') recvPush(m);
    else if (m.t === 'chat') { if (m.id !== this.myId) chatShow(m.id, m.n, m.x); }
    else if (m.t === 'pay' || m.t === 'payack' || m.t === 'pinv' || m.t === 'prem') ortMsg(m);
    else if (m.t === 'pls' || m.t === 'plx' || m.t === 'buyr') netPlotClient(m);
    else if (m.t === 'cc') { const c = cars[m.id]; if (c && c !== me.car) { setCarLook(c, m.col, m.rim, m.md); if (m.pl) c.pl = m.pl; } }
    else if (m.t === 'lv') { const o = this.others[m.id]; if (o && m.id !== this.myId) { o.lv = +m.lv || 1; o.xp = +m.xp || 0; } }
    else if (m.t === 'nc') { const c = ensureCar(m.id, m.ty, m.col, m.x, m.z, m.yaw); c.driver = m.d; if (m.rim) c.rim = m.rim; if (m.pl) c.pl = m.pl;
      if (m.d === this.myId) { if (this.stealPending) { this.stealPending = false; if (this.ownPending) { c.own = this.ownPending.u; c.pl = this.ownPending.pl; c.eng = this.ownPending.eng || 0; c.rim = this.ownPending.rim; c.fuel = this.ownPending.fu ?? 100; c.mods = cleanMods(this.ownPending.md); if (c.mods) this.send({ t: 'cc', id: c.id, col: this.ownPending.col, rim: c.rim, md: c.mods }); this.ownPending = null; } enterCar(c); toast('🚗 ' + CAR_SPECS[m.ty].ad + ' senin!', 1500); } }
      else if (m.ej) { for (const t of traffic) if (t.vis && (t.x - m.x) ** 2 + (t.z - m.z) ** 2 < 9) { t.vis = false; t.hideT = performance.now() + 800; } } }
    else if (m.t === 'preqr') { if (this.seatCb) { const cb = this.seatCb; this.seatCb = null; cb(m.seat); } }
    else if (m.t === 'reqr') { if (this.pending) { const cb = this.pending; this.pending = null; cb(m.ok); } }
    else if (m.t === 'exit') { const c = cars[m.car]; if (c && c !== me.car) { c.driver = null; c.x = m.x; c.z = m.z; c.yaw = m.yaw; c.tx = undefined; c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw; } }
  },
  myState() { this.stc = ((this.stc || 0) + 1) % 25; const full = this.stc === 1 || this.lastLk !== (ACC?.a?.look ? packLook(ACC.a.look) : ''); const s = { t: 's', id: this.myId, n: full ? me.name : undefined, c: full ? me.color : undefined, x: +me.x.toFixed(2), y: +me.y.toFixed(2), z: +me.z.toFixed(2), r: +(mesh.rotation.y).toFixed(2), m: me.moving ? (me.moving > 5 ? 2 : 1) : 0, j: me.y > floorY() + 0.08 ? 1 : 0, car: me.car ? me.car.id : null, rd: me.ride ? me.ride.id : null, st: me.ride ? me.seat : null, w: me.car || me.ride ? 0 : gun.w, ak: gun.w && (gun.aimK || 0) < 0.5 ? 0 : undefined, p: +me.pitch.toFixed(2), d: me.dead ? 1 : 0, lk: full && ACC?.a?.look ? (this.lastLk = packLook(ACC.a.look)) : undefined, rg: me.rag ? (me.y > groundH(me.x, me.z, me.y) + 0.05 ? 2 : 1) : 0 };
    if (me.car) { s.hl = me.car.hl | 0; s.fr = +(me.car.fr || 0).toFixed(2); s.cx = +me.car.x.toFixed(2); s.cz = +me.car.z.toFixed(2); s.cy = +me.car.yaw.toFixed(3); if (me.car.ah > 0.03) { s.ca = +me.car.ah.toFixed(2); s.cp = +(me.car.aP || 0).toFixed(2); } } for (const k in s) if (s[k] === undefined || s[k] === null || s[k] === 0 && k !== 'x' && k !== 'y' && k !== 'z' && k !== 'r') delete s[k]; return s; },
  tick() {
    if (this.mode === 'client' && this.host?.open) this.host.send(this.myState());
    else if (this.mode === 'host') {
      const ms = this.myState(), full = this.stc === 1 || ms.lk !== undefined; ms.n = me.name; ms.c = me.color; if (!full) { delete ms.n; delete ms.c; }
      const p = [ms]; for (const [id, o] of Object.entries(this.others)) { const T = o.target, q = { id, x: T.x, y: T.y, z: T.z, r: T.r }; for (const k of ['m', 'j', 'car', 'rd', 'st', 'w', 'p', 'd', 'rg', 'hl', 'fr']) if (T[k] != null && T[k] !== 0) q[k] = T[k]; if (full || o.lkSent !== T.lk) { q.n = o.name; q.c = o.color; q.lk = T.lk; o.lkSent = T.lk; } p.push(q); }
      const c = cars.filter(c => c.driver).map(c => [c.id, +(c.tx ?? c.x).toFixed(2), +(c.tz ?? c.z).toFixed(2), +(c.tyaw ?? c.yaw).toFixed(3), c.driver]);
      const base = { t: 'snap', p, c }; if (full || (this.ncT = (this.ncT || 0) + 1) % 8 === 0) base.nc = cars.filter(c => c.extra && !c.ph).map(c => [c.id, c.ty, c.mesh.userData.hex, c.rim || '']); this.wt = (this.wt || 0) + 1;
      // dünya durumu (trafik + yayalar) 6 Hz, her oyuncuya sadece çevresindekiler
      if (this.wt % 2) { this.broadcast(base); return; }
      for (const cn of this.conns) { if (!cn.open) continue; const o = this.others[cn.pid]; const px = o ? o.target.x : me.x, pz = o ? o.target.z : me.z; cn.send({ ...base, tr: packTraffic(px, pz), pd: packPeds(px, pz) }); }
    }
  }
};
// ağ: sıfır/boş alanlar gönderilmez (trafik azalsın); gelmeyenler varsayılan değerine döner
function stDefaults(m) { for (const k of ['m', 'j', 'w', 'p', 'd', 'rg', 'hl', 'fr']) if (m[k] === undefined) m[k] = 0; for (const k of ['car', 'rd', 'st']) if (m[k] === undefined) m[k] = null; }
// ---------- karakter görünümü (hesapta saklanır, online herkese gider) ----------
const SHIRTC = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#f5f5f5', '#212121', '#795548', '#00897b', '#ec407a', '#546e7a'];
const PANTC = ['#283548', '#1f2a3a', '#3b3b3b', '#4b5d73', '#5c4a3a', '#2e3b2e', '#20232a', '#c8b48a', '#7d8a99'];
const SHOEC = ['#1d1d1f', '#f2f2f2', '#6b4a2b', '#b71c1c', '#1565c0'];
const HAIRS = [['Kısa', 0], ['Uzun', 1], ['Kel', 2], ['Topuz', 3], ['Kıvırcık', 4], ['Uzun kıvırcık', 5]];
function defLook(sv) { const L = charLook(sv); return { bd: L.body || 0, g: L.female ? 1 : 0, sk: Math.abs(sv) % 5, hs: L.hairStyle, hc: Math.max(0, HAIR.indexOf(L.hair)), sh: SHIRTC[Math.abs(sv >> 3) % SHIRTC.length], pa: L.pants, ht: +L.height.toFixed(2), top: 'tee', hat: 0, gl: 0, so: SHOEC[0], in: '#f2f2f2', own: {} }; }
function lookOpts(L) { return { pants: L.pa, hair: HAIR[L.hc] || HAIR[0], hairStyle: L.hs, female: !!L.g, height: L.ht || 1, top: L.top || 'tee', hat: L.hat || 0, hatC: L.hatC, body: L.bd || 0, glasses: L.gl || 0, shoe: L.so || '#1d1d1f', inner: L.in || '#f2f2f2' }; }
function lookChar(L) { return makeChar(L.sh, SKIN[L.sk] || SKIN[0], lookOpts(L)); }
const packLook = L => [L.g, L.sk, L.hs, L.hc, L.sh, L.pa, L.ht, L.top, L.hat, L.gl, L.so, L.in, L.hatC || '', L.bd || 0].join('|');
const unpackLook = s => { const a = String(s).split('|'); return { g: +a[0], sk: +a[1], hs: +a[2], hc: +a[3], sh: a[4], pa: a[5], ht: +a[6], top: a[7], hat: +a[8], gl: +a[9], so: a[10], in: a[11], hatC: a[12] || undefined, bd: +a[13] || 0 }; };
function rebuildMe() { const old = mesh, L = ACC.a.look; me.color = L.sh; mesh = lookChar(L); if (old) { mesh.position.copy(old.position); mesh.rotation.y = old.rotation.y; mesh.visible = old.visible; scene.remove(old); } scene.add(mesh); }
// ---------- karakter oluşturma (ilk hesapta) + kıyafet mağazası (Perlavista) ----------
let STYLE = null;
const STYLE_PRICE = { 'top:tee': 0, 'top:hoodie': 450, 'top:shirt': 350, 'top:jacket': 900, 'hat:1': 200, 'hat:2': 150, 'gl:1': 300, 'so': 400, 'pa': 250, 'sh': 120, 'hair': 100 };
const TOPS = [['tee', 'Tişört'], ['hoodie', 'Kapüşonlu'], ['shirt', 'Gömlek'], ['jacket', 'Ceket']];
function styleCost(S) { const L = S.L, O = S.orig, own = O.own || {}; if (S.mode === 'create') return [0, []]; let c = 0; const k = [];
  const need = key => { if (!own[key] && STYLE_PRICE[key]) { c += STYLE_PRICE[key]; k.push(key); } };
  need('top:' + L.top); if (L.hat) need('hat:' + L.hat); if (L.gl) need('gl:1');
  if (L.sh !== O.sh || L.top !== O.top) { c += STYLE_PRICE.sh; } if (L.pa !== O.pa) c += STYLE_PRICE.pa; if (L.so !== O.so) c += STYLE_PRICE.so; if (L.hs !== O.hs || L.hc !== O.hc) c += STYLE_PRICE.hair; return [c, k]; }
function openStyle(mode) { if (me.ride) leaveRide(); if (!ACC?.a?.look) return; document.exitPointerLock?.(); for (const k in keys) keys[k] = false; input.mx = input.mz = 0; if (me.car) toggleCar();
  const orig = JSON.parse(JSON.stringify(ACC.a.look)); STYLE = { mode, orig, L: JSON.parse(JSON.stringify(orig)), rot: 0, cam: null };
  if (!$('crt')) { const d = document.createElement('div'); d.id = 'crt'; document.body.appendChild(d); } $('crt').classList.remove('hidden'); $('hud').classList.add('building'); $('touch')?.classList.add('bhide'); renderStyle(); }
function sw(list, cur, key, lab) { return `<div class="cs"><b>${lab}</b><div class="sws">${list.map((c, i) => { const v = typeof c === 'string' ? c : i; return `<button class="sw${String(v) === String(cur) ? ' on' : ''}" style="background:${typeof c === 'string' ? c : SKIN[i]}" data-k="${key}" data-v="${v}"></button>`; }).join('')}</div></div>`; }
function opts(list, cur, key, lab, priced) { return `<div class="cs"><b>${lab}</b><div class="ops">${list.map(([v, n, pk]) => { const own = !priced || !pk || !STYLE_PRICE[pk] || (STYLE.orig.own || {})[pk]; return `<button class="op${String(v) === String(cur) ? ' on' : ''}" data-k="${key}" data-v="${v}">${n}${own ? '' : ' <small>' + fmtTL(STYLE_PRICE[pk]) + '</small>'}</button>`; }).join('')}</div></div>`; }
function renderStyle() { const S = STYLE, L = S.L, cr = S.mode === 'create', brb = S.mode === 'berber', dol = S.mode === 'dolap', shop = S.mode === 'shop' || brb || dol; let h = `<h3><span class="sign">${cr ? 'Karakterini oluştur' : brb ? (CUR_SHOP?.name || 'Berber') : dol ? 'Gardırop' : 'Perla Moda'}</span></h3>${dol ? '<p class="mut">Aldıkların ücretsiz</p>' : !cr && !brb ? '<p class="mut">Kıyafet mağazası</p>' : ''}`;
  if (cr) h += opts([[0, 'Erkek'], [1, 'Kadın']], L.g, 'g', 'Cinsiyet') + sw(SKIN.map((_, i) => i), L.sk, 'sk', 'Ten rengi').replace(/background:\d+/g, '');
  h += opts(HAIRS.map(([n, v]) => [v, n]), L.hs, 'hs', 'Saç' + (shop ? ' <small>(berber ' + fmtTL(STYLE_PRICE.hair) + ')</small>' : '')) + sw(HAIR, HAIR[L.hc], 'hc', 'Saç rengi');
  if (!brb) { h += opts(TOPS.filter(t => cr ? t[0] === 'tee' : true).map(([v, n]) => [v, n, 'top:' + v]), L.top, 'top', 'Üst', shop) + sw(SHIRTC, L.sh, 'sh', 'Üst rengi');
  if (shop && L.top === 'jacket') h += sw(SHIRTC, L.in, 'in', 'Ceketin içi');
  h += sw(PANTC, L.pa, 'pa', 'Pantolon') + sw(SHOEC, L.so, 'so', 'Ayakkabı');
  if (shop) h += opts([[0, 'Yok'], [1, 'Kep', 'hat:1'], [2, 'Bere', 'hat:2']], L.hat, 'hat', 'Şapka', true) + (L.hat ? sw(SHIRTC, L.hatC || '#1d1f24', 'hatC', 'Şapka rengi') : '') + opts([[0, 'Yok'], [1, 'Güneş gözlüğü', 'gl:1']], L.gl, 'gl', 'Gözlük', true);
  if (cr || shop) h += opts(BODIES.map(([n, v]) => [v, n]), L.bd || 0, 'bd', 'Vücut'); }
  if (cr) h += `<div class="cs"><b>Boy</b><input type="range" id="crH" min="0.92" max="1.08" step="0.01" value="${L.ht}"></div>`;
  const [cost] = styleCost(S); h += `<div class="cf">${cr ? '<button class="btn" id="crOk">Tamam, oyuna başla</button>' : `<button class="btn" id="crOk">${cost ? 'Satın al · ' + fmtTL(cost) : 'Kaydet'}</button><button class="btn ghost" id="crNo">Vazgeç</button><span class="mut num">Paran ${fmtTL(ECO.money)}</span>`}</div><p class="mut">Karakteri döndürmek için sürükle</p>`;
  $('crt').innerHTML = h;
  $('crt').querySelectorAll('[data-k]').forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.k, v = b.dataset.v; L[k] = ['g', 'sk', 'hs', 'hat', 'gl', 'bd'].includes(k) ? +v : k === 'hc' ? HAIR.indexOf(v) : v; if (k === 'g' && cr) L.hs = +v ? 1 : 0; previewStyle(); renderStyle(); });
  const hs = $('crH'); if (hs) hs.oninput = () => { L.ht = +hs.value; previewStyle(); };
  $('crOk').onclick = e => { e.stopPropagation(); styleDone(true); }; const no = $('crNo'); if (no) no.onclick = e => { e.stopPropagation(); styleDone(false); }; }
function previewStyle() { const old = mesh; mesh = lookChar(STYLE.L); mesh.position.copy(old.position); mesh.rotation.y = old.rotation.y; scene.remove(old); scene.add(mesh); }
function styleDone(ok) { const S = STYLE; if (!S) return; if (ok && S.mode !== 'create') { const [cost, keysB] = styleCost(S); if (cost && !spend(cost)) return; S.L.own = Object.assign({}, S.orig.own || {}); for (const k of keysB) S.L.own[k] = 1; if (cost) toast('Alışveriş tamam · ' + fmtTL(cost), 2500); }
  if (ok) { if (!S.L.own) S.L.own = S.orig.own || {}; ACC.a.look = S.L; ACC.needLook = false; saveAcc(); } STYLE = null; rebuildMe(); $('crt').classList.add('hidden'); $('hud').classList.remove('building'); $('touch')?.classList.remove('bhide');
  if (ok && S.mode === 'create') toast('🎉 Hoş geldin ' + me.name + '! Perlavista’daki Perla Moda’dan kıyafet alabilirsin', 5000); if (!IS_TOUCH) canvas.requestPointerLock?.(); }
let styleDrag = null;
addEventListener('pointerdown', e => { if (STYLE && e.target === canvas) styleDrag = e.clientX; }); addEventListener('pointerup', () => styleDrag = null);
addEventListener('pointermove', e => { if (STYLE && styleDrag != null) { mesh.rotation.y += (e.clientX - styleDrag) * 0.01; styleDrag = e.clientX; } });
function styleCam(dt) { const S = STYLE; mesh.visible = true; if (!S.cam) { const r = mesh.rotation.y; S.cam = { r }; }
  const r = S.cam.r, H = (S.L.ht || 1), wide = innerWidth > innerHeight * 1.2; const cx = me.x + Math.sin(r) * 2.7 - Math.cos(r) * (wide ? 0.75 : 0), cz = me.z + Math.cos(r) * 2.7 + Math.sin(r) * (wide ? 0.75 : 0);
  camera.position.set(cx, me.y + 1.15 * H, cz); camera.lookAt(me.x - Math.cos(r) * (wide ? 0.75 : 0), me.y + 0.95 * H, me.z + Math.sin(r) * (wide ? 0.75 : 0)); if (styleDrag == null && S.mode === 'create') mesh.rotation.y += dt * 0.25; }
// ---------- etkileşim noktaları (kapılar, kasalar, galeri, sanayi) ----------
const PLACES = []; // { x, z, r, inside: bool (iç mekân mı), t: ipucu, use() }
// ---------- İHTİYAÇLAR (açlık, enerji) + GİRİLEBİLEN DÜKKANLAR ----------
// ---------- YAKIT ----------
const FUELS = []; const FUEL_TL = 46; // ₺ / litre
const tankL = c => { const S = CAR_SPECS[c.ty] || {}; return S.moto ? 12 : ['suv', 'xc90', 'pickup'].includes(c.ty) ? 70 : c.ty === 'proace' ? 60 : 50; };
const usePer100 = c => { const S = CAR_SPECS[c.ty] || {}; return S.moto ? 3.5 : ['suv', 'xc90', 'pickup'].includes(c.ty) ? 10 : c.ty === 'proace' ? 9 : c.ty === 'cla' ? 8.5 : 7; };
function stepFuel(c, dt, thr) { if (c.fuel == null) c.fuel = String(c.own || '').startsWith('job') ? 100 : 30 + Math.random() * 60; if (c.wreck) return;
  if (ECO.can && c.fuel < 90) { ECO.can = 0; c.fuel = Math.min(100, c.fuel + 1000 / tankL(c)); ecoDirty = true; toast('⛽ Bidondaki 10 L benzin depoya boşaltıldı', 2200); }
  const was = c.fuel, k = 15; // oyun ölçeği: gerçeğin 15 katı hızlı biter (dolu depo ~40-60 km)
  c.fuel = Math.max(0, c.fuel - (Math.abs(c.v) * dt * (0.35 + 0.65 * Math.max(0, thr)) * usePer100(c) / 1e5 / tankL(c) * 100 * k + dt * 0.002 * (thr ? 1 : 0.4)) * (NOS.v < 1 && thr > 0 && c.v > 3 && (keys.ShiftLeft || keys.ShiftRight || input.nos) ? 2 : 1));
  if (was >= 15 && c.fuel < 15) toast('⛽ Benzin azaldı · haritada ⛽ benzinliğe git', 3000); if (was > 0 && c.fuel <= 0) { toast('⛽ Benzin bitti! Araba durdu · inip başka araç bul ya da benzinliğe it', 3500); }
  if (c.own && !String(c.own).startsWith('job')) { c.fuT = (c.fuT || 0) + dt; if (c.fuT > 5) { c.fuT = 0; const o = garage().find(o => o.u === c.own); if (o) { o.fu = Math.round(c.fuel * 10) / 10; ecoDirty = true; } } } }
function openFuel(name) { const c = me.car; if (!c) return; if (Math.abs(c.v) > 1) { toast('Önce dur'); return; } if (c.fuel == null) c.fuel = 50; const T = tankL(c), miss = (100 - c.fuel) / 100 * T;
  const opt = [[Math.min(miss, 10), '10 litre'], [Math.min(miss, T / 2), 'Yarım depo'], [miss, 'Depoyu doldur']].filter(o => o[0] > 0.3);
  openUI(`<p class="bi">⛽ ${name}<br><span class="mut">${CAR_SPECS[c.ty]?.ad || ''} · depo ${Math.round(c.fuel)}% (${(c.fuel / 100 * T).toFixed(1)} / ${T} L) · benzin ${fmtTL(FUEL_TL)}/L</span></p><div class="list">${opt.length ? opt.map(([l, n], i) => `<div class="row"><div><b>${n}</b><span>${l.toFixed(1)} L</span></div><button class="btn" data-fu="${i}">${fmtTL(Math.ceil(l * FUEL_TL))}</button></div>`).join('') : '<p class="mut">Depo zaten dolu</p>'}</div><p class="mut">Paran: ${fmtTL(ECO.money)}</p>`, '⛽ Benzinlik');
  onClicks({ '[data-fu]': d => { const [l] = opt[+d.fu]; if (!spend(Math.ceil(l * FUEL_TL))) return; c.fuel = Math.min(100, c.fuel + l / T * 100); stat('fuel'); addXP(3); const o = garage().find(o => o.u === c.own); if (o) o.fu = c.fuel; ecoDirty = true; click(900, 0.05, 0.15); click(700, 0.08, 0.15, 0.15); toast('⛽ ' + l.toFixed(1) + ' L benzin alındı', 1800); closeUI(); } }); }
const SHOPS = []; // { x, z, nx, nz, name, kind }
const SHOP_KIND = (cls, sub) => cls === 'pharmacy' ? 'eczane' : cls === 'bakery' || sub === 'confectionery' ? 'firin' : cls === 'grocery' || ['convenience', 'general', 'kiosk', 'supermarket'].includes(sub) ? 'market'
  : cls === 'cafe' || cls === 'ice_cream' ? 'kafe' : cls === 'restaurant' || cls === 'fast_food' ? 'lokanta' : cls === 'hairdresser' || sub === 'beauty' ? 'berber' : sub === 'hotel' ? 'otel' : null;
const SHOP_DEF = {
  market: { ad: 'Market', ic: '🛒', wall: '#f4f1ea', floor: '#d9d4c7', items: [['🍞 Ekmek', 10, { f: 15 }], ['🥪 Sandviç', 45, { f: 30 }], ['🍌 Muz', 20, { f: 10 }], ['🍫 Çikolata', 25, { f: 10, e: 5 }], ['🧃 Ayran', 15, { f: 6, e: 2 }], ['💧 Su', 8, { f: 2, e: 4 }], ['🥤 Enerji içeceği', 40, { e: 35 }]] },
  firin: { ad: 'Fırın', ic: '🥖', wall: '#f6ead8', floor: '#c9a27a', items: [['🥯 Simit', 15, { f: 18 }], ['🥐 Poğaça', 20, { f: 20 }], ['🥖 Ekmek', 10, { f: 15 }], ['🍰 Pasta dilimi', 60, { f: 25, e: 5 }], ['🫖 Çay', 10, { e: 10 }]] },
  eczane: { ad: 'Eczane', ic: '💊', wall: '#f7fbf8', floor: '#e3e8e5', items: [['💊 Ağrı kesici', 60, { h: 25 }], ['🩹 İlk yardım çantası', 180, { h: 70 }], ['🍊 Vitamin', 90, { e: 25 }]] },
  kafe: { ad: 'Kafe', ic: '☕', wall: '#efe3d3', floor: '#7b5b45', items: [['🫖 Çay', 15, { e: 12 }], ['☕ Türk kahvesi', 45, { e: 30 }], ['🧋 Latte', 70, { e: 30, f: 5 }], ['🥪 Tost', 70, { f: 30 }], ['🍰 Cheesecake', 110, { f: 25, e: 5 }]] },
  lokanta: { ad: 'Lokanta', ic: '🍽️', wall: '#f3e6d6', floor: '#a7896d', items: [['🍲 Mercimek çorbası', 70, { f: 25 }], ['🌯 Dürüm döner', 150, { f: 50 }], ['🍕 Lahmacun + ayran', 130, { f: 45 }], ['🍔 Hamburger menü', 190, { f: 60 }], ['🍖 Köfte porsiyon', 220, { f: 70 }]] },
  berber: { ad: 'Berber', ic: '💈', wall: '#f2f2f2', floor: '#3a3a3a', items: [] },
  otel: { ad: 'Otel', ic: '🛏️', wall: '#ece6dc', floor: '#6d4c41', items: [['🛏️ Oda tut, sabaha kadar uyu', 300, { sleep: 1 }]] } };
const NEED = { warnF: 0, warnE: 0, hurtT: 0, saveT: 0, eatT: 0 };
function needs() { if (!ECO.need) ECO.need = { f: 100, e: 100 }; return ECO.need; }
function drawNeeds() { const N = needs(), f = $('nF'), e = $('nE'); if (!f) return; f.style.width = N.f + '%'; e.style.width = N.e + '%'; f.parentNode.classList.toggle('low', N.f < 25); e.parentNode.classList.toggle('low', N.e < 25); }
function selfHeal(n) { n = Math.round(n); if (me.dead || n < 1) return; if (net.mode === 'solo') { me.hp = Math.min(100, me.hp + n); updateHp(); } else if (net.mode === 'host') hostHit(net.myId, { to: net.myId, dmg: -n, w: 0 }); else net.send({ t: 'hit', to: net.myId, dmg: -n, w: 0 }); }
function consume(it) { const [name, price, fx] = it; if (!spend(price)) return false; const N = needs();
  if (fx.sleep) { sleepFade(); return true; }
  stat('eat'); addXP(2); if (fx.f) N.f = Math.min(100, N.f + fx.f); if (fx.e) N.e = Math.min(100, N.e + fx.e); if (fx.h) selfHeal(fx.h); NEED.eatT = 1.8; ecoDirty = true; drawNeeds();
  toast(name + (fx.h ? ' · ❤️ +' + fx.h : ' · afiyet olsun'), 1800); return true; }
function sleepFade() { let f = $('sleepf'); if (!f) { f = document.createElement('div'); f.id = 'sleepf'; f.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;transition:opacity .8s;pointer-events:none;z-index:50;display:flex;align-items:center;justify-content:center;color:#fff;font:800 26px system-ui'; document.body.appendChild(f); }
  stat('sleep'); f.textContent = '💤 Uyuyorsun…'; f.style.opacity = 1; closeUI(); setTimeout(() => { const N = needs(); N.e = 100; N.f = Math.max(0, N.f - 12); selfHeal(30); drawNeeds(); ecoDirty = true; f.style.opacity = 0; toast('🌅 Dinlendin · ❤️ +30', 2500); }, 2600); }
// yeme/içme pozu: sağ el ağza
function eatPose(ch, t) { const U = ch.userData, L = U.limbs; const k = Math.min(1, NEED.eatT * 3, (1.8 - NEED.eatT) * 4); L.aR.rotation.x = -1.25 * k + L.aR.rotation.x * (1 - k); L.aR.rotation.z = 0.35 * k; L.eR.rotation.x = -1.9 * k - 0.1 * Math.sin(t * 9) * k; U.head.rotation.x += 0.12 * Math.sin(t * 9) * k; }
// paylaşımlı iç mekân: her tür için bir tane kurulur, girilen dükkânın üstüne taşınır
let CUR_SHOP = null;
function shopInt(kind) { const id = 'shop_' + kind; if (INTS[id]) return INTS[id]; const D = SHOP_DEF[kind];
  const I = { id, x: 0, z: 0, y: 400, w: 12, d: 10, h: 3.4, solid: [], out: [0, 0], outYaw: 0, spawn: [0, 3.4], spawnYaw: 0, welcome: '' };
  const g = new THREE.Group(); g.visible = false; scene.add(g); I.g = g; INTS[id] = I; const W = I.w, Dd = I.d, H = I.h;
  ibox(g, W, 0.05, Dd, 0, 0, 0, D.floor, 0.5, 0.25); ibox(g, W, 0.1, Dd, 0, H, 0, '#fafafa', 0.9, 0.6);
  for (const [w, d, x, z] of [[W, 0.2, 0, -Dd / 2], [0.2, Dd, -W / 2, 0], [0.2, Dd, W / 2, 0], [W / 2 - 1.2, 0.2, -W / 4 - 0.6, Dd / 2], [W / 2 - 1.2, 0.2, W / 4 + 0.6, Dd / 2]]) ibox(g, w, H, d, x, H / 2, z, D.wall, 0.85, 0.35);
  ibox(g, 2.4, 0.8, 0.2, 0, H - 0.4, Dd / 2, D.wall, 0.85, 0.35); const glass = new THREE.MeshStandardMaterial({ color: 0x9ec7dc, roughness: 0.05, transparent: true, opacity: 0.35 }); ibox(g, 2.4, 2.6, 0.05, 0, 1.3, Dd / 2, glass);
  for (const x of [-3, 3]) for (const z of [-2.5, 2]) ibox(g, 1.6, 0.05, 0.5, x, H - 0.06, z, '#ffffff', 0.2, 1.4);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.7), new THREE.MeshBasicMaterial({ map: signTexture(D.ic + ' ' + D.ad.toLocaleUpperCase('tr'), '#263238', '#ffffff') })); sign.position.set(0, H - 0.6, -Dd / 2 + 0.12); g.add(sign);
  const R = (a, b) => a + Math.random() * (b - a), PC = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#fb8c00', '#8e24aa', '#f5f5f5', '#6d4c41'];
  const keeperAt = (x, z, look) => { const ch = lookChar(Object.assign(defLook(Math.floor(Math.random() * 999)), look || {})); ch.position.set(x, 0, z); g.add(ch); I.keeper = ch; };
  let cx = 0, cz = -2.6; // tezgâh
  if (kind === 'market') { cx = 3.6; cz = 2.4; for (const z of [-2.2, 0.2]) { ibox(g, 6, 1.7, 0.6, -1.6, 0.85, z, '#e0e0e0', 0.6, 0.3); I.solid.push([-4.6, z - 0.3, 1.4, z + 0.3]); for (let k = 0; k < 3; k++) for (let i = 0; i < 14; i++) for (const s of [-1, 1]) ibox(g, 0.32, 0.3, 0.16, -4.35 + i * 0.42, 0.42 + k * 0.5, z + s * 0.24, PC[(i * 3 + k + (s > 0 ? 2 : 0)) % PC.length], 0.6, 0.35); }
    for (let i = 0; i < 4; i++) { ibox(g, 1.3, 2.2, 0.7, -5.3 + 0, 1.1, -3.9 + i * 1.4 + 0, '#cfd8dc', 0.3, 0.3); ibox(g, 0.05, 1.9, 0.6, -4.62, 1.1, -3.9 + i * 1.4, '#bbdefb', 0.1, 1.0); } I.solid.push([-6, -4.6, -4.6, 1.5]);
    ibox(g, 1.6, 1.0, 0.7, cx, 0.5, cz, '#37474f', 0.5, 0.2); ibox(g, 0.4, 0.3, 0.3, cx + 0.4, 1.15, cz, '#212121', 0.3, 0.2); I.solid.push([cx - 0.85, cz - 0.4, cx + 0.85, cz + 0.4]); keeperAt(cx + 1.2, cz - 0.2, { sh: '#d32f2f', top: 'shirt' }); }
  else if (kind === 'firin') { ibox(g, 5, 1.1, 0.8, 0, 0.55, cz, '#8d6e63', 0.6, 0.2); ibox(g, 5, 0.5, 0.8, 0, 1.35, cz, glass); for (let i = 0; i < 18; i++) { const m = ibox(g, 0.28, 0.1, 0.28, -2.2 + (i % 9) * 0.55, 1.18, cz - 0.15 + Math.floor(i / 9) * 0.3, i % 3 ? '#c68a3f' : '#e0b070', 0.8, 0.35); m.rotation.y = R(0, 1); }
    for (let k = 0; k < 3; k++) { ibox(g, 5, 0.06, 0.5, 0, 0.9 + k * 0.6, -Dd / 2 + 0.4, '#6d4c41', 0.8, 0.2); for (let i = 0; i < 9; i++) ibox(g, 0.4, 0.22, 0.25, -2.2 + i * 0.55, 1.05 + k * 0.6, -Dd / 2 + 0.4, '#b9773a', 0.9, 0.35); }
    I.solid.push([-2.6, cz - 0.45, 2.6, cz + 0.45]); keeperAt(0.6, cz - 1, { sh: '#ffffff', top: 'tee' }); for (const x of [-3.5, 3.5]) { ibox(g, 0.8, 0.75, 0.8, x, 0.37, 2, '#5d4037', 0.6, 0.2); I.solid.push([x - 0.45, 1.55, x + 0.45, 2.45]); } }
  else if (kind === 'eczane') { for (const [x, z, w, d] of [[-W / 2 + 0.35, 0, 0.5, Dd - 1.5], [W / 2 - 0.35, 0, 0.5, Dd - 1.5], [0, -Dd / 2 + 0.35, W - 1, 0.5]]) { ibox(g, w, 2.4, d, x, 1.2, z, '#ffffff', 0.4, 0.4); for (let k = 0; k < 4; k++) for (let i = 0; i < 10; i++) ibox(g, w > d ? 0.35 : 0.2, 0.2, w > d ? 0.2 : 0.35, x + (w > d ? -w / 2 + 0.4 + i * (w - 0.8) / 9 : (x < 0 ? 0.2 : -0.2)), 0.45 + k * 0.5, z + (w > d ? 0.2 : -d / 2 + 0.4 + i * (d - 0.8) / 9), PC[(i + k) % 7], 0.5, 0.35); }
    I.solid.push([-W / 2, -Dd / 2, -W / 2 + 0.7, Dd / 2], [W / 2 - 0.7, -Dd / 2, W / 2, Dd / 2]); ibox(g, 4, 1.05, 0.7, 0, 0.52, cz, '#e8f5e9', 0.4, 0.3); ibox(g, 4.1, 0.05, 0.8, 0, 1.06, cz, '#2e7d32', 0.4, 0.3); I.solid.push([-2, cz - 0.4, 2, cz + 0.4]);
    const cr = new THREE.Group(); cr.position.set(3.4, 2.75, -Dd / 2 + 0.62); g.add(cr); ibox(cr, 0.7, 0.22, 0.05, 0, 0, 0, '#00c853', 0.3, 1.2); ibox(cr, 0.22, 0.7, 0.05, 0, 0, 0, '#00c853', 0.3, 1.2); keeperAt(0.8, cz - 1, { sh: '#ffffff', top: 'jacket', in: '#90caf9' }); }
  else if (kind === 'berber') { for (const x of [-3, 0, 3]) { ibox(g, 0.7, 0.5, 0.7, x, 0.55, -3.3, '#b71c1c', 0.5, 0.3); ibox(g, 0.7, 0.8, 0.15, x, 1.05, -3.6, '#b71c1c', 0.5, 0.3); ibox(g, 0.18, 0.3, 0.18, x, 0.15, -3.3, '#9e9e9e', 0.3, 0.2); ibox(g, 1.3, 1.2, 0.04, x, 1.8, -Dd / 2 + 0.13, new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.02, metalness: 1 })); I.solid.push([x - 0.4, -3.8, x + 0.4, -2.9]); }
    ibox(g, W - 1, 0.9, 0.4, 0, 0.45, -Dd / 2 + 0.3, '#eeeeee', 0.4, 0.3); const pole = ibox(g, 0.2, 1.2, 0.2, 5.3, 1.6, 4.4, '#e53935', 0.4, 0.8); cz = -2.2; keeperAt(1.4, -2.9, { sh: '#ffffff', top: 'shirt' }); for (let i = 0; i < 3; i++) { ibox(g, 0.6, 0.45, 0.6, -4.8, 0.22, 1 + i * 0.9, '#424242', 0.6, 0.2); } I.solid.push([-5.2, 0.6, -4.4, 3.4]); }
  else if (kind === 'otel') { ibox(g, 4, 1.15, 0.8, 0, 0.57, cz, '#4e342e', 0.4, 0.25); ibox(g, 4.1, 0.06, 0.9, 0, 1.17, cz, '#d7ccc8', 0.3, 0.3); I.solid.push([-2, cz - 0.45, 2, cz + 0.45]); for (let i = 0; i < 8; i++) ibox(g, 0.12, 0.2, 0.03, -1.4 + i * 0.4, 2, -Dd / 2 + 0.13, '#ffca28', 0.3, 0.8);
    keeperAt(0.5, cz - 1, { sh: '#1a237e', top: 'jacket', in: '#ffffff' }); for (const x of [-4, 4]) { ibox(g, 2, 0.45, 0.8, x, 0.42, 2.5, '#8d6e63', 0.7, 0.2); I.solid.push([x - 1, 2.1, x + 1, 2.9]); } }
  else { // kafe / lokanta
    ibox(g, 5, 1.1, 0.8, 0, 0.55, cz, kind === 'kafe' ? '#4e342e' : '#5d4037', 0.5, 0.25); ibox(g, 5.1, 0.06, 0.9, 0, 1.12, cz, '#eeeeee', 0.3, 0.3); I.solid.push([-2.5, cz - 0.45, 2.5, cz + 0.45]);
    if (kind === 'kafe') { ibox(g, 0.6, 0.5, 0.45, -1.5, 1.4, cz, '#b0bec5', 0.2, 0.3); ibox(g, 1.6, 0.9, 0.05, 3.6, 2.2, -Dd / 2 + 0.14, '#212121', 0.6, 0.2); }
    else { const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.8, 10), IMAT('#8d4f2a', 0.8, 0.35)); sp.position.set(-1.5, 1.6, cz - 0.1); g.add(sp); ibox(g, 0.05, 1.3, 0.05, -1.5, 1.6, cz - 0.1, '#9e9e9e', 0.3, 0.2); }
    keeperAt(0.6, cz - 1, { sh: kind === 'kafe' ? '#33691e' : '#ffffff', top: 'tee' });
    for (const [x, z] of [[-3.6, 0.2], [3.6, 0.2], [-3.6, 2.8], [3.6, 2.8]]) { ibox(g, 1, 0.05, 1, x, 0.75, z, '#efebe9', 0.4, 0.3); ibox(g, 0.08, 0.75, 0.08, x, 0.37, z, '#424242', 0.4, 0.2); for (const s of [-1, 1]) { ibox(g, 0.42, 0.05, 0.42, x + s * 0.75, 0.46, z, '#6d4c41', 0.6, 0.2); ibox(g, 0.05, 0.5, 0.42, x + s * 0.96, 0.72, z, '#6d4c41', 0.6, 0.2); } I.solid.push([x - 1, z - 0.55, x + 1, z + 0.55]); } }
  for (const [x, z] of [[-5.4, 4.3], [5.4, 4.3]]) { ibox(g, 0.5, 0.5, 0.5, x, 0.25, z, '#eceff1', 0.4, 0.2); const p = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), IMAT('#2e7d32', 0.9, 0.25)); p.position.set(x, 0.85, z); g.add(p); }
  I.cx = cx; I.cz = cz;
  PLACES.push({ get x() { return I.x; }, get z() { return I.z + Dd / 2 - 1.1; }, r: 1.9, inside: true, get t() { return INT === I ? (CUR_SHOP?.name || D.ad) + ' · çık' : ''; }, use: () => { if (INT === I) exitInt(); } });
  PLACES.push({ get x() { return I.x + I.cx; }, get z() { return I.z + I.cz + (kind === 'market' ? -0.9 : 0.9); }, r: 2.2, inside: true, get t() { return INT === I ? (kind === 'berber' ? '💈 Saç / sakal kestir' : kind === 'otel' ? '🛏️ Resepsiyon' : D.ic + ' Sipariş ver') : ''; }, use: () => { if (INT === I) openShopMenu(kind); } });
  return I; }
function enterShop(S) { if (me.car) { toast('Önce araçtan in'); return; } const I = shopInt(S.kind); CUR_SHOP = S; I.x = S.x - S.nx * 30; I.z = S.z - S.nz * 30; I.g.position.set(I.x, 400, I.z); I.out = [S.x + S.nx * 0.4, S.z + S.nz * 0.4]; I.outYaw = Math.atan2(-S.nx, -S.nz) + Math.PI;
  I.welcome = SHOP_DEF[S.kind].ic + ' ' + S.name; enterInt(I.id); }
function openShopMenu(kind) { const D = SHOP_DEF[kind]; talk(INT?.keeper, 1.6); if (kind === 'berber') { openStyle('berber'); return; } const N = needs();
  openUI(`<p class="bi">${CUR_SHOP?.name || D.ad}<br><span class="mut">❤️ Can ${me.hp}</span></p><div class="list">${D.items.map((it, i) => `<div class="row"><div><b>${it[0]}</b><span>${[it[2].h && '❤️ +' + it[2].h, it[2].sleep && '❤️ +30'].filter(Boolean).join(' · ')}</span></div><button class="btn" data-si="${i}">${fmtTL(it[1])}</button></div>`).join('')}</div><p class="mut">Paran: ${fmtTL(ECO.money)}</p>`, D.ic + ' ' + D.ad);
  onClicks({ '[data-si]': d => { if (consume(D.items[+d.si]) && !D.items[+d.si][2].sleep) openShopMenu(kind); } }); }
function addShopPlaces() { for (const S of SHOPS) PLACES.push({ x: S.x, z: S.z, r: 2.4, t: SHOP_DEF[S.kind].ic + ' ' + S.name + ' · gir', use: () => enterShop(S) }); }
function placeTarget(inCar) { const ins = !!INT; let best = null, bd = 1e9; for (const P of PLACES) { if (!!P.inside !== ins || (inCar && !P.car)) continue; const d = (me.x - P.x) ** 2 + (me.z - P.z) ** 2; if (d < P.r * P.r && d < bd && P.t /* t yazısı pahalı (para biçimi): yalnız menzildekilerde hesaplanır */) { bd = d; best = P; } }
  return best ? { k: 'place', t: (IS_TOUCH ? 'Bin tuşu: ' : 'E: ') + best.t, use: best.use } : null; }
// ---------- iç mekânlar: dünyanın 400 m üstünde kurulur, içerideyken görünür ----------
let INT = null; const INTS = {};
const IMAT = (c, r = 0.7, em = 0.32) => { const m = MAT({ color: c, rough: r }); if (m.emissive) { m.emissive.set(c); m.emissiveIntensity = em; } return m; };
function ibox(g, w, h, d, x, y, z, c, r, em) { const m = new THREE.Mesh(BOXG, typeof c === 'string' ? IMAT(c, r, em) : c); m.scale.set(w, h, d); m.position.set(x, y, z); g.add(m); return m; }
function enterInt(id) { if (me.ride) leaveRide(); const I = INTS[id]; if (!I) return; if (me.car) toggleCar(); INT = I; I.g.visible = true; I.back = [me.x, me.z]; me.x = I.x + I.spawn[0]; me.z = I.z + I.spawn[1]; me.y = I.y; me.vy = 0; me.yaw = I.spawnYaw; if (mesh) mesh.rotation.y = me.yaw + Math.PI; toast(I.welcome, 2500); }
function exitInt() { const I = INT; if (!I) return; INT = null; I.g.visible = false; const [x, z] = I.out; me.x = x; me.z = z; me.y = groundH(x, z); me.vy = 0; me.yaw = I.outYaw; }
function intWalk(p) { const I = INT, hx = I.w / 2 - 0.45, hz = I.d / 2 - 0.45; p.x = Math.max(I.x - hx, Math.min(I.x + hx, p.x)); p.z = Math.max(I.z - hz, Math.min(I.z + hz, p.z));
  for (const [x0, z0, x1, z1] of I.solid) { const ax = I.x + x0 - 0.35, bx = I.x + x1 + 0.35, az = I.z + z0 - 0.35, bz = I.z + z1 + 0.35; if (p.x > ax && p.x < bx && p.z > az && p.z < bz) { const dl = p.x - ax, dr = bx - p.x, du = p.z - az, dd = bz - p.z, m = Math.min(dl, dr, du, dd); if (m === dl) p.x = ax; else if (m === dr) p.x = bx; else if (m === du) p.z = az; else p.z = bz; } } }
function intCam() { const I = INT; if (!I) return; const m = 0.3; camera.position.x = Math.max(I.x - I.w / 2 + m, Math.min(I.x + I.w / 2 - m, camera.position.x)); camera.position.z = Math.max(I.z - I.d / 2 + m, Math.min(I.z + I.d / 2 - m, camera.position.z)); camera.position.y = Math.max(I.y + 0.4, Math.min(I.y + I.h - 0.3, camera.position.y)); }
// Perlavista: dörtyol ağzındaki köşeye cam giriş kapısı, içeride AVM koridoru + Perla Moda mağazası
function setupPerla() { const pl = PLANS.find(p => p.l.id === 'perla' && p.b); if (!pl || INTS.perla) return; const R = pl.b.R; let cx = 0, cz = 0; for (const v of R) { cx += v[0]; cz += v[1]; } cx /= R.length; cz /= R.length;
  // en yakın kalabalık kavşak (4 yol varsa onu tercih et) ve ona en yakın bina köşesi
  let best = null; for (const [k, n] of JN) { if (n < 3) continue; const [a, b] = k.split(',').map(Number), jx = a / 2, jz = b / 2; const dc = Math.hypot(jx - cx, jz - cz); if (dc > 170) continue; let vd = 1e9, vi = 0; R.forEach((v, i) => { const d = Math.hypot(v[0] - jx, v[1] - jz); if (d < vd) { vd = d; vi = i; } }); const sc = vd - (n >= 4 ? 25 : 0); if (!best || sc < best.sc) best = { sc, jx, jz, vi }; }
  let vx, vz, fx, fz; if (best) { const v = R[best.vi]; fx = best.jx - v[0]; fz = best.jz - v[1]; const L = Math.hypot(fx, fz) || 1; fx /= L; fz /= L; vx = v[0] + fx * 0.6; vz = v[1] + fz * 0.6; }
  else { const e = longestEdge(R); vx = (e.a[0] + e.b[0]) / 2 + e.nx * 0.6; vz = (e.a[1] + e.b[1]) / 2 + e.nz * 0.6; fx = e.nx; fz = e.nz; }
  const yaw = Math.atan2(fx, fz), dg = new THREE.Group(); dg.position.set(vx, groundH(vx, vz), vz); dg.rotation.y = yaw; scene.add(dg);
  const glass = new THREE.MeshStandardMaterial({ color: 0x0d1a24, roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.6 });
  ibox(dg, 5.4, 0.25, 0.4, 0, 3.3, 0, '#2b2d31', 0.5, 0); for (const sx of [-2.6, 2.6, 0]) ibox(dg, 0.14, 3.2, 0.2, sx, 1.6, 0, '#2b2d31', 0.5, 0);
  ibox(dg, 2.4, 3.05, 0.05, -1.3, 1.55, 0, glass); ibox(dg, 2.4, 3.05, 0.05, 1.3, 1.55, 0, glass); ibox(dg, 0.05, 1.2, 0.08, -0.2, 1.3, 0.06, '#c9ced3', 0.3, 0); ibox(dg, 0.05, 1.2, 0.08, 0.2, 1.3, 0.06, '#c9ced3', 0.3, 0);
  ibox(dg, 6.6, 0.3, 2.6, 0, 3.75, 1.1, '#6a2c91', 0.5, 0.1); const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.7), new THREE.MeshBasicMaterial({ map: signTexture('PERLAVISTA · GİRİŞ', '#6a2c91', '#fff') })); sg.position.set(0, 4.3, 0.3); dg.add(sg);
  ibox(dg, 5.6, 0.04, 3, 0, 0.02, 1.4, '#3a3d42', 0.9, 0);
  const ox = vx + fx * 2.2, oz = vz + fz * 2.2; PLACES.push({ x: vx + fx * 1.0, z: vz + fz * 1.0, r: 3.2, t: 'Perlavista AVM’ye gir', use: () => enterInt('perla') });
  // iç mekân
  const I = { id: 'perla', x: cx, z: cz, y: 400, w: 34, d: 22, h: 6, solid: [], out: [ox, oz], outYaw: Math.atan2(fx, fz) + Math.PI, spawn: [0, 9.2], spawnYaw: 0, welcome: '🛍️ Perlavista AVM · Perla Moda solda' };
  const g = new THREE.Group(); g.position.set(cx, 400, cz); g.visible = false; scene.add(g); I.g = g; INTS.perla = I;
  // zemin (parlak taş), duvarlar, tavan ışıkları
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(I.w, I.d), new THREE.MeshStandardMaterial({ color: 0xe9e4dc, roughness: 0.18, metalness: 0.05, emissive: 0x3a3833 })); fl.rotation.x = -Math.PI / 2; g.add(fl);
  for (let i = -16; i <= 16; i += 4) ibox(g, 0.04, 0.005, I.d, i, 0.003, 0, '#cfc8bd', 0.3, 0.2);
  ibox(g, I.w, I.h, 0.3, 0, I.h / 2, -I.d / 2, '#f1ede6'); ibox(g, I.w, I.h, 0.3, 0, I.h / 2, I.d / 2, '#f1ede6'); ibox(g, 0.3, I.h, I.d, -I.w / 2, I.h / 2, 0, '#f1ede6'); ibox(g, 0.3, I.h, I.d, I.w / 2, I.h / 2, 0, '#f1ede6');
  ibox(g, I.w, 0.2, I.d, 0, I.h, 0, '#f7f5f1', 0.9, 0.5); for (let x = -14; x <= 14; x += 7) for (const z of [-5, 5]) ibox(g, 3.2, 0.06, 0.8, x, I.h - 0.12, z, '#ffffff', 0.2, 1.4);
  // çıkış kapısı (güney duvar)
  ibox(g, 4.4, 3.2, 0.1, 0, 1.6, I.d / 2 - 0.2, glass); ibox(g, 4.8, 0.3, 0.2, 0, 3.3, I.d / 2 - 0.2, '#2b2d31', 0.5, 0); { const t = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), new THREE.MeshBasicMaterial({ map: signTexture('ÇIKIŞ', '#1b5e20', '#fff') })); t.position.set(0, 3.9, I.d / 2 - 0.32); t.rotation.y = Math.PI; g.add(t); }
  PLACES.push({ x: cx, z: cz + I.d / 2 - 1.2, r: 2.6, inside: true, t: 'AVM’den çık', use: exitInt });
  // Perla Moda mağazası (batı yarı): cam vitrin, askılar, mankenler, kasa
  const SX = -8.5; ibox(g, 0.25, I.h, 8, SX + 8, I.h / 2, -7, '#d8d2c8'); ibox(g, 0.25, 1.0, 6, SX + 8, 0.5, 4.5, '#d8d2c8'); ibox(g, 0.08, 3.6, 6, SX + 8, 2.6, 4.5, glass);
  { const t = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.9), new THREE.MeshBasicMaterial({ map: signTexture('PERLA MODA', '#111', '#ffb636') })); t.position.set(SX + 8.15, 4.6, 0); t.rotation.y = Math.PI / 2; g.add(t); }
  ibox(g, 16.5, 0.02, I.d - 0.6, SX, 0.012, 0, '#c4a882', 0.6, 0.25);
  const rail = (x, z, rot, cols) => { const r0 = new THREE.Group(); r0.position.set(x, 0, z); r0.rotation.y = rot; g.add(r0); ibox(r0, 2.4, 0.05, 0.05, 0, 1.6, 0, '#b8bcc0', 0.3, 0.1); ibox(r0, 0.05, 1.6, 0.05, -1.15, 0.8, 0, '#b8bcc0', 0.3, 0.1); ibox(r0, 0.05, 1.6, 0.05, 1.15, 0.8, 0, '#b8bcc0', 0.3, 0.1);
    cols.forEach((c, i) => { const sh = ibox(r0, 0.06, 0.7, 0.45, -1 + i * 0.25, 1.22, 0, c, 0.9, 0.25); sh.rotation.y = 0.05 * (i % 3 - 1); }); I.solid.push([x - 1.3, z - 0.4, x + 1.3, z + 0.4]); };
  rail(SX - 4, -6, 0, SHIRTC.slice(0, 9)); rail(SX + 1, -6, 0, SHIRTC.slice(3, 12)); rail(SX - 4, 0, 0, PANTC.slice(0, 9)); rail(SX + 1, 0, 0, SHIRTC.slice(1, 10).reverse());
  // raflar (katlanmış tişörtler) arka duvarda
  for (let i = 0; i < 4; i++) { const x = SX - 6 + i * 3; ibox(g, 2.6, 2.4, 0.5, x, 1.2, -I.d / 2 + 0.45, '#efe9df'); for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) ibox(g, 0.5, 0.12, 0.35, x - 0.9 + j * 0.6, 0.55 + k * 0.7, -I.d / 2 + 0.55, SHIRTC[(i * 5 + j + k * 3) % SHIRTC.length], 0.95, 0.3); I.solid.push([x - 1.3, -I.d / 2, x + 1.3, -I.d / 2 + 0.75]); }
  // mankenler
  [[SX - 6.5, 5, { sh: '#212121', top: 'jacket', in: '#f5f5f5', pa: '#1f2a3a', hat: 0, gl: 1 }], [SX - 3.5, 5.6, { sh: '#ec407a', top: 'hoodie', pa: '#c8b48a', g: 1, hs: 1 }], [SX + 4.5, 5.2, { sh: '#1e88e5', top: 'shirt', pa: '#3b3b3b', hat: 1, hatC: '#212121' }]].forEach(([x, z, o]) => {
    const L = Object.assign(defLook(7), { sk: 0, hc: 6, hs: 2, g: 0, ht: 1.02 }, o); const ch = lookChar(L); ch.position.set(x, 0.18, z); ch.rotation.y = Math.PI * 0.9; ch.traverse(m => { if (m.isMesh) m.castShadow = false; }); g.add(ch); ibox(g, 0.7, 0.18, 0.7, x, 0.09, z, '#f5f5f5', 0.3, 0.3); I.solid.push([x - 0.4, z - 0.4, x + 0.4, z + 0.4]); });
  // ayna + kabin
  ibox(g, 0.05, 2.4, 1.4, -I.w / 2 + 0.2, 1.4, 4, new THREE.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.02, metalness: 1 })); for (let k = 0; k < 2; k++) { ibox(g, 2, 2.6, 0.1, -I.w / 2 + 1.2, 1.3, -1 - k * 2.6 + 1.25, '#8e2b5e', 0.9, 0.2); }
  // kasa + satıcı
  ibox(g, 3.2, 1.05, 0.9, SX + 4.5, 0.52, -1.8, '#2b2d31', 0.4, 0.15); ibox(g, 3.3, 0.06, 1.0, SX + 4.5, 1.08, -1.8, '#f5f5f5', 0.2, 0.3); ibox(g, 0.35, 0.3, 0.25, SX + 5.4, 1.27, -1.9, '#111', 0.3, 0.1); I.solid.push([SX + 2.9, -2.3, SX + 6.1, -1.3]);
  { const L = Object.assign(defLook(31), { sh: '#6a2c91', top: 'shirt', g: 1, hs: 3, hc: 1, sk: 1 }); const ch = lookChar(L); ch.position.set(SX + 4.5, 0, -2.9); g.add(ch); I.keeper = ch; }
  PLACES.push({ x: cx + SX + 4.5, z: cz - 0.6, r: 2.4, inside: true, t: 'Perla Moda · kıyafet al / berber', use: () => openStyle('shop') });
  // koridorun doğusu: diğer dükkân vitrinleri + bank + saksı
  [['TEKNO MARKET', '#1565c0'], ['AYAKKABI DÜNYASI', '#5d4037'], ['KAHVE KÖŞESİ', '#2e7d32']].forEach(([n, c], i) => { const x = 3 + i * 4.8; ibox(g, 4.4, 4, 0.3, x, 2, -I.d / 2 + 0.3, '#ddd6cc'); ibox(g, 3.8, 2.8, 0.06, x, 1.6, -I.d / 2 + 0.47, glass); const t = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.6), new THREE.MeshBasicMaterial({ map: signTexture(n, c, '#fff') })); t.position.set(x, 3.5, -I.d / 2 + 0.5); g.add(t); I.solid.push([x - 2.2, -I.d / 2, x + 2.2, -I.d / 2 + 0.6]); });
  for (const [x, z] of [[6, 2], [12, 2], [6, -3], [12, -3]]) { ibox(g, 2.2, 0.45, 0.6, x, 0.42, z, '#8d6e63', 0.7, 0.2); ibox(g, 0.1, 0.4, 0.5, x - 1, 0.2, z, '#555', 0.5, 0); ibox(g, 0.1, 0.4, 0.5, x + 1, 0.2, z, '#555', 0.5, 0); I.solid.push([x - 1.1, z - 0.3, x + 1.1, z + 0.3]); }
  for (const [x, z] of [[15.5, -9.5], [15.5, 9.5], [1.2, 9.5]]) { const pot = ibox(g, 0.8, 0.8, 0.8, x, 0.4, z, '#eceff1', 0.4, 0.2); const pl2 = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), IMAT('#2e7d32', 0.9, 0.25)); pl2.position.set(x, 1.4, z); pl2.scale.y = 1.3; g.add(pl2); I.solid.push([x - 0.45, z - 0.45, x + 0.45, z + 0.45]); }
  g.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } }); }
// ---------- GALERİ + SANAYİ + GARAJ (menü ilhamı: 2000'lerin yarış oyunları) ----------
var GALERI_SPOT = null, SANAYI_SPOT = null;
const GAL_LIST = [['moto', 28000], ['punto', 45000], ['hatch', 85000], ['sedan', 95000], ['corolla', 120000], ['proace', 160000], ['pickup', 175000], ['suv', 210000], ['cla', 420000], ['xc90', 650000]];
const PAINTS = [['Beyaz', '#f4f4f4'], ['Siyah', '#121315'], ['Gri metalik', '#6b6e72'], ['Gümüş', '#b8bcc0'], ['Kırmızı', '#b71c1c'], ['Bordo', '#5d1220'], ['Lacivert', '#1d2f55'], ['Mavi', '#1565c0'], ['Askeri yeşil', '#2f3b25'], ['Turuncu', '#e65100'], ['Sarı', '#f9a825'], ['Mor', '#4a148c'], ['Bej', '#c8b48a'], ['Bebek mavisi', '#81d4fa'], ['Mat siyah', '#202124'], ['Pembe', '#ec407a']];
const RIM_PRICE = { std: 0, cap: 0, blk: 6000, amg: 12000, dia: 15000, spor: 9000, altin: 22000, krom: 18000 };
const ENG = [['Fabrika', 0, 1, 1], ['Stage 1', 15000, 1.08, 1.15], ['Stage 2', 40000, 1.16, 1.32], ['Stage 3', 90000, 1.25, 1.5]];
const PAINT_PRICE = 8000;
function carStats(ty, eng = 0) { const S = CAR_SPECS[ty], E = ENG[eng] || ENG[0]; return { hiz: Math.round(S.vmax * E[2] * 3.6 * 1.25), ivme: S.acc * E[3], tut: ty === 'cla' ? 0.85 : ty === 'xc90' || ty === 'pickup' || ty === 'proace' ? 0.55 : 0.68 }; }
// statik araba (galeri vitrini, sanayi, menü sahnesi)
function staticCar(ty, hex, rim, pl) { const G = CARG[ty], S = CAR_SPECS[ty], g = new THREE.Group(); const add = (geo, m) => { const x = new THREE.Mesh(geo, m); x.castShadow = SHADOWS; g.add(x); return x; };
  g.userData.paint = add(G.paint, paintM(hex)); add(G.detail, carDetailM); add(G.inside, carInsideM); add(G.swheel, carInsideM).applyMatrix4(G.sw.M); G.glassParts.forEach((gg, q) => { add(gg, q >= 2 ? carGlassSideM : carGlassM).castShadow = false; });
  const wg = rim && rim !== S.rim ? rimGeo(ty, rim) : G.wheel; g.userData.wheels = G.wheelPos.map(([x, z]) => { const w = add(wg, carWheelM); w.position.set(x, S.wR, z); return w; }); addPlates(g, ty, pl); return g; }
// ---------- PLAKA: galeride alırken seçilir (rastgele ücretsiz, özel plaka ücretli), sanayide değiştirilir; arabanın önünde/arkasında görünür ----------
// Türk plakası: il kodu + 1 harf/4 rakam, 2 harf/3-4 rakam, 3 harf/2-3 rakam. Q, W, X ve Türkçe harfler yok
const PLATE_IL = '34', PLATE_HARF = 'ABCDEFGHIJKLMNOPRSTUVYZ', PLATE_PRICE = 25000, PLATE_CHG = 3000;
const PLATE_ND = { 1: [4, 4], 2: [3, 4], 3: [2, 3] };
function randPlate() { const r = n => Math.floor(Math.random() * n), nl = 1 + r(3), [a, b] = PLATE_ND[nl], nd = a + r(b - a + 1); let h = ''; for (let i = 0; i < nl; i++) h += PLATE_HARF[r(PLATE_HARF.length)];
  return PLATE_IL + ' ' + h + ' ' + (10 ** (nd - 1) + r(9 * 10 ** (nd - 1))); }
function uniquePlate(skip) { const used = new Set((ECO.garage || []).filter(o => o !== skip).map(o => o.pl)); let p; do p = randPlate(); while (used.has(p)); return p; }
// yazılanı düzeltir ("34abc123", "abc 123" → "34 ABC 123"); kurala uymuyorsa hata metni döner
function normPlate(s) { let t = String(s || '').toUpperCase().replace(/\s+/g, ''); if (t.startsWith(PLATE_IL)) t = t.slice(2); const m = /^([A-Z]{1,3})(\d{2,4})$/.exec(t);
  if (!m) return { err: 'Plaka 34 + 1-3 harf + 2-4 rakam olmalı (ör. 34 ABC 123)' }; const [, h, d] = m, [a, b] = PLATE_ND[h.length];
  if ([...h].some(ch => !PLATE_HARF.includes(ch))) return { err: 'Q, W, X harfleri plakada kullanılmaz' }; if (d.length < a || d.length > b) return { err: h.length + ' harfle ' + (a === b ? a : a + '-' + b) + ' rakam olmalı' };
  if (d[0] === '0') return { err: 'Rakamlar 0 ile başlayamaz' }; return { pl: PLATE_IL + ' ' + h + ' ' + d }; }
const PLATE_GEO = new THREE.PlaneGeometry(0.52, 0.11), PLATE_MATS = new Map();
function plateMat(text) { let m = PLATE_MATS.get(text); if (m) return m; const cv = document.createElement('canvas'); cv.width = 512; cv.height = 108; const x = cv.getContext('2d');
  x.fillStyle = '#111'; x.fillRect(0, 0, 512, 108); x.fillStyle = '#f7f7f5'; x.fillRect(4, 4, 504, 100); x.fillStyle = '#1d4ed8'; x.fillRect(4, 4, 46, 100);
  x.fillStyle = '#fff'; x.font = 'bold 22px Arial'; x.textAlign = 'center'; x.fillText('TR', 27, 92); x.fillStyle = '#111'; x.font = 'bold 74px Arial'; x.textBaseline = 'middle'; x.fillText(text, 281, 58, 440);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0 }); m.defines = { NOTERR: '' }; m.polygonOffset = true; m.polygonOffsetFactor = -2;
  if (PLATE_MATS.size > 40) { const [k, old] = PLATE_MATS.entries().next().value; old.map.dispose(); old.dispose(); PLATE_MATS.delete(k); } PLATE_MATS.set(text, m); return m; }
// plakalık kutuların (araba modelindeki beyaz kutular) hemen önü: [x, y, z, dönüş]
const PLATE_SPOT = {}; function plateSpots(ty) { if (PLATE_SPOT[ty]) return PLATE_SPOT[ty]; const S = CAR_SPECS[ty];
  if (S.moto) return PLATE_SPOT[ty] = []; const F = S.plF || S.plA, R = S.plR || S.plB; // plF/plR: modelin plaka yuvası [y, z]; plA/plB: elle verilen yer
  const sp = [F ? M4(0, F[0], F[1] + 0.012) : M4(0, S.y0 + 0.17, S.f + 0.032), R ? M4(0, R[0], R[1] - 0.012, Math.PI) : M4(0, (S.y0 + S.tail) / 2 - 0.02, S.r - 0.022, Math.PI)];
  if (!S.mdl || S.mdlOn) PLATE_SPOT[ty] = sp; return sp; } // model yüklenmeden önce önbelleğe alma
function addPlates(g, ty, text) { if (!text) return; for (const M of plateSpots(ty)) { const p = new THREE.Mesh(PLATE_GEO, plateMat(text)); p.applyMatrix4(M); g.add(p); } }
// dünyada: yakındaki plakalı arabalara (oyuncu arabaları) havuzdan plaka yerleştir
const PLATE_POOL = []; function drawPlates() { let n = 0; const cx = camera.position.x, cz = camera.position.z;
  for (const c of cars) { if (!c || !c.pl || !c.vis || c.ph || c.wreck || (c.x - cx) ** 2 + (c.z - cz) ** 2 > 80 * 80) continue; const g = c.mesh, m = plateMat(c.pl);
    for (const M of plateSpots(g.userData.ty)) { let p = PLATE_POOL[n]; if (!p) { p = PLATE_POOL[n] = new THREE.Mesh(PLATE_GEO, m); p.matrixAutoUpdate = false; p.frustumCulled = false; scene.add(p); }
      p.material = m; p.matrix.multiplyMatrices(g.matrix, M); p.matrixWorldNeedsUpdate = true; p.visible = true; n++; } }
  for (let i = n; i < PLATE_POOL.length; i++) PLATE_POOL[i].visible = false; }
const RIMG = {}; function rimGeo(ty, rim) { const k = ty + '|' + rim; return RIMG[k] || (RIMG[k] = wheelGeo(CAR_SPECS[ty].wR, CAR_SPECS[ty].moto ? 0.13 : 0.25, rim)); }
function garage() { const G = ECO.garage || (ECO.garage = []); for (const o of G) if (!o.pl) o.pl = uniquePlate(o); return G; } // eski kayıtlardaki plakasız arabalara plaka ver
// sahiplenilen araba: yanına çağır / galeriden al
function spawnOwned(o, x, z, yaw) { if (me.ride) leaveRide(); if (me.car) toggleCar(); const old = cars.find(c => c.own === o.u && !c.ph); if (old && net.mode === 'solo') { old.x = 1e6; old.vis = false; old.ph = true; }
  if (net.mode === 'client') { net.stealPending = true; net.ownPending = o; net.host.send({ t: 'steal', own: 1, ty: o.ty, col: o.col, rim: o.rim, pl: o.pl, x, z, yaw, tid: -1, gb: 0 }); return; }
  const c = addCar(o.ty, o.col, x, z, yaw); c.own = o.u; c.pl = o.pl; c.rim = o.rim; c.eng = o.eng || 0; c.fuel = o.fu ?? 100; c.mods = cleanMods(o.md); enterCar(c); if (net.mode === 'host') { net.broadcast({ t: 'nc', id: c.id, ty: o.ty, col: o.col, rim: o.rim, pl: o.pl, x, z, yaw, d: me.id }); if (c.mods) net.broadcast({ t: 'cc', id: c.id, col: o.col, rim: o.rim, md: c.mods }); } toast('🚗 ' + CAR_SPECS[o.ty].ad + ' hazır!', 1800); }
// ---------- ARABA AL-SAT: ikinci el pazarı, arabanı satma, çalıntıyı hurdaya verme ----------
const galPrice = ty => (GAL_LIST.find(g => g[0] === ty) || [0, 60000])[1];
function carValue(o) { const md = o.md || {}; const mods = ENG.slice(1, (o.eng || 0) + 1).reduce((a, e) => a + e[1], 0) * 0.45 + (RIM_PRICE[o.rim] || 0) * 0.4 + ((md.ne ? MOD_PRICE.ne : 0) + (md.sp ? MOD_PRICE.sp : 0) + (md.lo ? MOD_PRICE.lo : 0) + (md.tn ? MOD_PRICE.tn : 0)) * 0.35;
  return Math.round(Math.min(galPrice(o.ty) * (o.used ? 0.55 : 0.62) + mods, o.paid ? o.paid * 0.85 + mods : 1e9) / 500) * 500; }
function usedOffers() { const day = Math.floor(Date.now() / 864e5), R = n => { let t = (day * 1013 + n * 7919 + 0x6d2b79f5) >>> 0; t = Math.imul(t ^ t >>> 15, 1 | t); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }, taken = (ECO.usedTk && ECO.usedTk.d === day) ? ECO.usedTk.l : [];
  return [0, 1, 2, 3, 4].map(i => { const [ty, pr] = GAL_LIST[Math.floor(R(i + 1) * GAL_LIST.length)], col = PAINTS[Math.floor(R(i + 7) * PAINTS.length)][1], r2 = R(i + 13), md = r2 > 0.6 ? { ne: 0, sp: r2 > 0.8 ? 1 : 0, lo: r2 > 0.7 ? 1 : 0, tn: 1 } : null;
    return { i, day, ty, col, rim: CAR_SPECS[ty].rim, eng: R(i + 19) > 0.75 ? 1 : 0, md, km: Math.round(40 + R(i + 23) * 210) * 1000, price: Math.round(pr * (0.52 + R(i + 29) * 0.22) / 500) * 500, sold: taken.includes(i) }; }); }
function buyUsed(u) { if (u.sold || !spend(u.price)) return; const day = u.day; if (!ECO.usedTk || ECO.usedTk.d !== day) ECO.usedTk = { d: day, l: [] }; ECO.usedTk.l.push(u.i);
  const o = { u: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ty: u.ty, col: u.col, rim: u.rim, eng: u.eng, md: u.md, used: 1, km: u.km, fu: 40, paid: u.price, pl: uniquePlate() }; garage().push(o); stat('carbuy'); addXP(40); saveEco();
  toast('🚗 İkinci el ' + CAR_SPECS[u.ty].ad + ' senin! (' + (u.km / 1000) + ' bin km)', 3500); closeShow(); const P = GALERI_SPOT || { x: me.x + 4, z: me.z, yaw: me.yaw }; spawnOwned(o, P.x, P.z, P.yaw); }
function removeCarObj(c) { if (!c) return; if (me.car === c) toggleCar(); c.x = 1e6; c.vis = false; c.ph = true; c.driver = null; sendCE(c, 'gone', {}); }
function sellCar(i) { const G = garage(), o = G[i]; if (!o) return; const v = carValue(o); G.splice(i, 1); for (const c of cars) if (c && c.own === o.u && !c.ph) removeCarObj(c); addMoney(v); stat('sell'); saveEco(); toast('💸 ' + CAR_SPECS[o.ty].ad + ' satıldı · +' + fmtTL(v), 3000); }
function chopValue(c) { return Math.round(galPrice(c.ty) * 0.05 * (carHp(c) / CAR_HP * 0.6 + 0.4) / 100) * 100; }
function chopCar() { const c = me.car; if (!c || c.own) return; const now = Date.now(); if ((ECO.chopT || 0) > now) { toast('🔩 Usta: "Şimdi olmaz, ' + Math.ceil((ECO.chopT - now) / 60000) + ' dk sonra gel"', 2500); return; }
  const v = chopValue(c); ECO.chopT = now + 300000; stat('chop'); addXP(20); removeCarObj(c); addMoney(v); ecoDirty = true; click(500, 0.08, 0.2); click(350, 0.1, 0.2, 0.12); toast('🔩 Çalıntı araba parçalandı · +' + fmtTL(v), 3000); }
// ---------- EV: satılık daireler (gerçek apartmanların kapısı), iç mekân, uyku, buzdolabı, gardırop, doğma noktası ----------
const HCAND = [], HOUSES = [], HOME_NAMES = ['Gül', 'Lale', 'Papatya', 'Menekşe', 'Yıldız', 'Deniz', 'Güneş', 'Ece', 'Özgür', 'Barış', 'Umut', 'Park', 'Mavi', 'Yaşam', 'Huzur', 'Bahar', 'Nur', 'Doğa', 'Ada', 'Zambak', 'Defne', 'Çınar', 'Selvi', 'Ilgaz'];
function buildHouses() { const MAXH = 40; HCAND.sort((a, b) => hash(Math.round(a.cx * 3), Math.round(a.cz * 7)) - hash(Math.round(b.cx * 3), Math.round(b.cz * 7)));
  for (const b of HCAND) { if (HOUSES.length >= MAXH) break; if (HOUSES.some(H => (H.x - b.cx) ** 2 + (H.z - b.cz) ** 2 < 240 * 240)) continue; const rd = nearRoad(b.cx, b.cz, 45); if (!rd) continue;
    const e = nearestEdge(b.R, rd.px, rd.pz); if (!e || e.L < 5 || edgeUse.get(e.key)?.length) continue; const c = Math.max(1.6, Math.min(e.L - 1.6, e.t * e.L)), bx = e.a[0] + e.ux * c, bz = e.a[1] + e.uz * c;
    const ox = bx + e.nx * 1.4, oz = bz + e.nz * 1.4; if (blocked(ox, oz) || insideBuilding(ox, oz) || onCarriage(ox, oz, 0.5)) continue; edgeUse.set(e.key, [c]);
    const ry = Math.atan2(e.nx, e.nz), at = (o, u, y) => [bx + e.nx * o + e.ux * u, y, bz + e.nz * o + e.uz * u], hh = hash(Math.round(b.cx), Math.round(b.cz)); let p;
    p = at(0.08, 0, 1.25); addGeo('box', p[0], p[1], p[2], 1.5, 2.5, 0.16, ry, '#4e342e'); p = at(0.12, 0.3, 1.2); addGeo('box', p[0], p[1], p[2], 0.08, 0.08, 0.1, ry, '#d4af37');
    p = at(0.75, 0, 2.75); addGeo('box', p[0], p[1], p[2], 2.2, 0.12, 1.5, ry, '#eceff1'); p = at(0.6, 0, 0.08); addGeo('box', p[0], p[1], p[2], 2.2, 0.16, 1.2, ry, '#9e9e9e');
    p = at(0.1, 1.15, 1.5); addGeo('box', p[0], p[1], p[2], 0.25, 0.35, 0.05, ry, '#b0bec5');
    const name = HOME_NAMES[HOUSES.length % HOME_NAMES.length] + ' Apt.', tier = b.h > 22 ? 2 : b.a > 500 ? 1 : 0, price = Math.round(((tier === 2 ? 900000 : tier === 1 ? 600000 : 380000) * (0.85 + hh * 0.4)) / 5000) * 5000;
    SIGNS.push({ x: bx + e.nx * 0.2, y: 3.25, z: bz + e.nz * 0.2, ry, w: 2.4, h: 0.5, text: name, bg: '#263238', fg: '#ffffff' });
    HOUSES.push({ id: 'h' + Math.round(bx) + '_' + Math.round(bz), x: ox, z: oz, nx: e.nx, nz: e.nz, name, tier, price, flat: (tier === 2 ? 'Çatı katı 3+1' : tier === 1 ? 'Daire 2+1' : 'Daire 1+1') }); }
  for (const H of HOUSES) PLACES.push({ x: H.x, z: H.z, r: 2.4, get t() { return myHome(H) ? '🏠 Evine gir · ' + H.name : '🏷️ ' + H.name + ' · satılık ' + H.flat + ' · ' + fmtTL(H.price); }, use: () => myHome(H) ? enterHome(H) : offerHome(H) });
  console.log('ev', HOUSES.length); }
const myHome = H => (ECO.homes || []).includes(H.id);
function offerHome(H) { openUI(`<p class="bi">🏠 ${H.name} · ${H.flat}<br><span class="mut">Kendi evinde ücretsiz uyursun, buzdolabından yersin, gardırobun olur, ölünce evinde doğarsın.</span></p><div class="list"><div class="row"><div><b>${H.flat}</b><span>Tapusu senin olur · istediğin zaman %80'ine satabilirsin</span></div><button class="btn" data-hb="1">${fmtTL(H.price)}</button></div></div><p class="mut">Paran: ${fmtTL(ECO.money)}</p>`, '🏷️ Satılık daire');
  onClicks({ '[data-hb]': () => { if (!spend(H.price)) return; (ECO.homes = ECO.homes || []).push(H.id); stat('home'); addXP(150); if (!ECO.home) ECO.home = H.id; saveEco(); closeUI(); toast('🔑 Tebrikler! ' + H.name + ' artık senin evin', 3500); click(700, 0.05, 0.2); click(1000, 0.05, 0.2, 0.12); } }); }
let CUR_HOME = null;
function homeInt(tier) { const id = 'ev' + tier; if (INTS[id]) return INTS[id]; const W = tier === 2 ? 14 : 12, Dd = 10, H = tier === 2 ? 3.6 : 3.0;
  const I = { id, x: 0, z: 0, y: 400, w: W, d: Dd, h: H, solid: [], out: [0, 0], outYaw: 0, spawn: [0, 3.6], spawnYaw: 0, welcome: '' }; const g = new THREE.Group(); g.visible = false; scene.add(g); I.g = g; INTS[id] = I;
  ibox(g, W, 0.05, Dd, 0, 0, 0, tier ? '#8d6e63' : '#a1887f', 0.6, 0.25); ibox(g, W, 0.1, Dd, 0, H, 0, '#fafafa', 0.9, 0.55);
  const wall = tier === 2 ? '#e8e3da' : tier ? '#efe6d8' : '#e6e0d3'; for (const [w, d, x, z] of [[W, 0.2, 0, -Dd / 2], [0.2, Dd, -W / 2, 0], [0.2, Dd, W / 2, 0], [W / 2 - 0.8, 0.2, -W / 4 - 0.4, Dd / 2], [W / 2 - 0.8, 0.2, W / 4 + 0.4, Dd / 2]]) ibox(g, w, H, d, x, H / 2, z, wall, 0.85, 0.33);
  ibox(g, 1.6, H - 2.3, 0.2, 0, H - (H - 2.3) / 2, Dd / 2, wall, 0.85, 0.33); ibox(g, 1.2, 2.3, 0.08, 0.15, 1.15, Dd / 2 + 0.02, '#4e342e', 0.6, 0.2);
  // pencere (arka duvar), halı, tavan lambası
  const win = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.5), new THREE.MeshBasicMaterial({ map: textTex('', '#7fb3d9', '#fff', 64, 32, 10) })); win.position.set(-2.5, 1.7, -Dd / 2 + 0.11); g.add(win); ibox(g, 3.4, 0.08, 0.16, -2.5, 0.92, -Dd / 2 + 0.15, '#ffffff', 0.4, 0.4); ibox(g, 0.06, 1.5, 0.1, -2.5, 1.7, -Dd / 2 + 0.13, '#ffffff', 0.4, 0.4);
  ibox(g, 3.6, 0.02, 2.6, -2, 0.035, 0.4, '#8e2430', 0.95, 0.2); for (const x of [-2.5, 2.5]) ibox(g, 0.9, 0.04, 0.9, x, H - 0.05, 0, '#ffffff', 0.2, 1.2);
  // salon: kanepe + sehpa + TV
  ibox(g, 2.6, 0.45, 0.9, -2, 0.32, 1.9, '#455a64', 0.9, 0.25); ibox(g, 2.6, 0.55, 0.22, -2, 0.72, 2.3, '#455a64', 0.9, 0.25); for (const s of [-1, 1]) ibox(g, 0.22, 0.6, 0.9, -2 + s * 1.3, 0.45, 1.9, '#37474f', 0.9, 0.25); I.solid.push([-3.4, 1.4, -0.6, 2.5]);
  ibox(g, 1.2, 0.4, 0.6, -2, 0.2, 0.4, '#6d4c41', 0.5, 0.25); I.solid.push([-2.7, 0.05, -1.3, 0.75]);
  ibox(g, 2.2, 0.5, 0.45, -2, 0.25, -Dd / 2 + 0.5, '#3e2723', 0.6, 0.2); ibox(g, 1.9, 1.1, 0.06, -2, 1.2 + (tier === 2 ? 0.3 : 0), -Dd / 2 + 0.45, '#111111', 0.3, 0.2); const tv = ibox(g, 1.8, 1.0, 0.02, -2, 1.2 + (tier === 2 ? 0.3 : 0), -Dd / 2 + 0.49, '#1e5a8c', 0.3, 0.9); I.tv = tv; I.solid.push([-3.1, -Dd / 2, -0.9, -Dd / 2 + 0.8]);
  // yatak
  const bx = W / 2 - 1.3; ibox(g, 1.9, 0.45, 2.2, bx, 0.25, -2.6, '#5d4037', 0.6, 0.2); ibox(g, 1.8, 0.2, 2.1, bx, 0.55, -2.55, '#eceff1', 0.9, 0.35); ibox(g, 1.82, 0.08, 1.4, bx, 0.67, -2.2, tier ? '#283593' : '#00796b', 0.9, 0.3); for (const s of [-0.45, 0.45]) ibox(g, 0.7, 0.16, 0.4, bx + s, 0.72, -3.4, '#ffffff', 0.9, 0.4); ibox(g, 1.9, 1.0, 0.1, bx, 0.75, -3.75, '#4e342e', 0.6, 0.2); I.solid.push([bx - 1, -3.8, bx + 1, -1.45]);
  // mutfak: tezgâh + buzdolabı
  ibox(g, 0.7, 0.9, 2.8, W / 2 - 0.45, 0.45, 1.6, '#cfd8dc', 0.4, 0.3); ibox(g, 0.72, 0.05, 2.82, W / 2 - 0.45, 0.92, 1.6, '#263238', 0.3, 0.25); ibox(g, 0.75, 2.0, 0.8, W / 2 - 0.45, 1.0, 3.6, '#eceff1', 0.25, 0.35); ibox(g, 0.04, 0.5, 0.05, W / 2 - 0.84, 1.3, 3.35, '#90a4ae', 0.3, 0.3); I.solid.push([W / 2 - 0.9, 0.2, W / 2, 4.05]);
  // gardırop + masa/bilgisayar
  ibox(g, 0.6, 2.2, 1.8, -W / 2 + 0.4, 1.1, -2.6, '#795548', 0.6, 0.2); ibox(g, 0.02, 2.1, 0.02, -W / 2 + 0.71, 1.1, -2.6, '#3e2723', 0.6, 0.2); I.solid.push([-W / 2, -3.5, -W / 2 + 0.75, -1.7]);
  ibox(g, 1.3, 0.05, 0.65, 1.2, 0.76, -Dd / 2 + 0.45, '#8d6e63', 0.5, 0.25); for (const x of [0.6, 1.8]) ibox(g, 0.05, 0.76, 0.6, x, 0.38, -Dd / 2 + 0.45, '#5d4037', 0.5, 0.2); ibox(g, 0.5, 0.32, 0.02, 1.2, 1.0, -Dd / 2 + 0.3, '#111111', 0.3, 0.2); ibox(g, 0.46, 0.28, 0.01, 1.2, 1.0, -Dd / 2 + 0.312, '#90caf9', 0.3, 0.9); I.solid.push([0.5, -Dd / 2, 1.9, -Dd / 2 + 0.85]);
  if (tier === 2) { ibox(g, 1.2, 1.4, 0.5, -W / 2 + 1.2, 0.7, 4.5, '#3e2723', 0.6, 0.2); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) ibox(g, 0.12, 0.3, 0.2, -W / 2 + 0.75 + i * 0.17, 0.3 + k * 0.45, 4.4, ['#c62828', '#1565c0', '#2e7d32', '#f9a825'][(i + k) % 4], 0.7, 0.3); I.solid.push([-W / 2 + 0.5, 4.2, -W / 2 + 1.9, 5]); }
  for (const [x, z] of [[-W / 2 + 0.6, 0.6], [W / 2 - 0.6, -0.4]]) { ibox(g, 0.45, 0.45, 0.45, x, 0.22, z, '#eceff1', 0.4, 0.2); const pl = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), IMAT('#2e7d32', 0.9, 0.25)); pl.position.set(x, 0.8, z); g.add(pl); }
  const P = (x, z, r, t, use) => PLACES.push({ get x() { return I.x + x; }, get z() { return I.z + z; }, r, inside: true, get t() { return INT === I ? t : ''; }, use: () => { if (INT === I) use(); } });
  P(0, Dd / 2 - 1.1, 1.6, '🚪 Dışarı çık', () => exitInt()); P(bx - 1.4, -2.6, 1.6, '🛏️ Uyu', () => sleepFade());
  P(W / 2 - 1.3, 3.4, 1.5, '🧊 Buzdolabı', () => homeFridge()); P(-W / 2 + 1.3, -2.6, 1.5, '🚪 Gardırop', () => openStyle('dolap')); P(1.2, -Dd / 2 + 1.5, 1.4, '💻 Bilgisayar · ev ayarları', () => homeMenu()); P(-2, -Dd / 2 + 1.6, 1.5, '📺 Televizyon', () => homeTV(I));
  return I; }
function enterHome(H) { if (me.car) { toast('Önce araçtan in'); return; } const I = homeInt(H.tier); CUR_HOME = H; I.x = H.x - H.nx * 30; I.z = H.z - H.nz * 30; I.g.position.set(I.x, 400, I.z); I.out = [H.x + H.nx * 0.3, H.z + H.nz * 0.3]; I.outYaw = Math.atan2(-H.nx, -H.nz) + Math.PI; I.welcome = '🏠 Evine hoş geldin · ' + H.name; enterInt(I.id); }
function homeFridge() { const now = Date.now(); if ((ECO.fridgeT || 0) > now) { toast('🧊 Buzdolabı boş · ' + Math.ceil((ECO.fridgeT - now) / 60000) + ' dk sonra market alışverişi gelir', 2500); return; } ECO.fridgeT = now + 15 * 60000; const N = needs(); N.f = Math.min(100, N.f + 40); NEED.eatT = 1.8; ecoDirty = true; drawNeeds(); toast('🍳 Evde yemek yaptın · 🍔 +40', 2200); }
const TV_NEWS = ['Beylikdüzü’nde trafik yoğun, E-5 yanında kuyruk var', 'Perlavista’da indirim günleri başladı', 'Marmara Denizi’nde hava güzel, sahil kalabalık', 'Sezen Aksu Parkı’nda basket turnuvası yapılacak', 'Akaryakıta yeni zam bekleniyor', 'Galeride ikinci el fiyatlar düştü', 'Yakuplu’da kargo firmaları kurye arıyor', 'Gece Beylikdüzü sokaklarında neonlu arabalar dikkat çekti'];
function homeTV(I) { toast('📺 Haber: ' + TV_NEWS[Math.floor(Math.random() * TV_NEWS.length)], 3500); if (I.tv) I.tv.material.color.setHSL(Math.random(), 0.5, 0.45); const N = needs(); N.e = Math.min(100, N.e + 3); }
function homeMenu() { const H = CUR_HOME; if (!H) return; const sp = ECO.home === H.id, v = Math.round(H.price * 0.8 / 1000) * 1000;
  openUI(`<p class="bi">🏠 ${H.name} · ${H.flat}</p><div class="list"><div class="row"><div><b>📍 Doğma noktası</b><span>${sp ? 'Ölünce bu evde doğuyorsun' : 'Ölünce rastgele bir yerde doğuyorsun'}</span></div><button class="btn" data-hs="1">${sp ? '✔ Seçili' : 'Burayı seç'}</button></div>
    <div class="row"><div><b>💸 Evi sat</b><span>Alış fiyatının %80'i</span></div><button class="btn ghost" data-hsell="1">${fmtTL(v)}</button></div></div>`, '💻 Ev ayarları');
  onClicks({ '[data-hs]': () => { ECO.home = H.id; saveEco(); homeMenu(); }, '[data-hsell]': d => { const b = document.querySelector('[data-hsell]'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Emin misin? ' + fmtTL(v); return; } ECO.homes = (ECO.homes || []).filter(x => x !== H.id); if (ECO.home === H.id) ECO.home = ECO.homes[0] || null; addMoney(v); saveEco(); closeUI(); exitInt(); toast('🏠 Ev satıldı · +' + fmtTL(v), 3000); } }); }
// ---------- SEVİYE / BAŞARIMLAR / LİDERLİK ----------
const ACH = [['ilk_araba', '🚗', 'İlk arabam', 'Galeriden araba al', 150, S => S.carbuy >= 1], ['ev', '🏠', 'Ev sahibi', 'Kendi evini al', 300, S => S.home >= 1], ['patron', '🏪', 'Patron', 'İlk işletmeni kur', 250, S => S.biz >= 1],
  ['kurye10', '📦', 'Kurye', '10 teslimat yap', 150, S => S.del >= 10], ['kurye100', '🏅', 'Usta kurye', '100 teslimat yap', 600, S => S.del >= 100], ['yol10', '🛣️', 'Yolcu', '10 km araba sür', 100, S => S.dm >= 10000], ['yol100', '🏎️', 'Yol canavarı', '100 km araba sür', 500, S => S.dm >= 100000],
  ['modifiye', '💡', 'Modifiyeci', 'Arabana aksesuar tak', 150, S => S.mod >= 1], ['zengin', '💰', 'Milyoner', '₺1.000.000 biriktir', 500, S => S.rich >= 1], ['kirmizi', '🚦', 'Kural tanımaz', 'Kırmızı ışıkta geç', 50, S => S.red >= 1],
  ['doymak', '🍔', 'Gurme', '20 kez bir şey ye / iç', 120, S => S.eat >= 20], ['uyku', '🛏️', 'Uykucu', 'Otelde ya da evinde uyu', 60, S => S.sleep >= 1], ['benzin', '⛽', 'Depo full', 'Benzinlikte yakıt al', 60, S => S.fuel >= 1],
  ['hurda', '🔩', 'Hurdacı', 'Çalıntı arabayı hurdaya sat', 100, S => S.chop >= 1], ['yuzucu', '🏊', 'Yüzücü', 'Denizde yüz', 60, S => S.swim >= 1], ['galerici', '💸', 'Galerici', 'Bir arabanı sat', 100, S => S.sell >= 1], ['sv10', '⭐', 'Tecrübeli', '10. seviyeye ulaş', 400, S => S.lv >= 10], ['sv25', '👑', 'Beylikdüzü efsanesi', '25. seviyeye ulaş', 1500, S => S.lv >= 25], ['foto', '📸', 'Fotoğrafçı', 'Foto modunda 5 fotoğraf çek', 100, S => S.foto >= 5]];
const lvOf = xp => { let L = 1; while (xp >= 50 * L * (L + 1)) L++; return L; }, lvBase = L => 50 * L * (L - 1);
const stt = () => ECO.st || (ECO.st = {});
function stat(k, n = 1) { if (!ACC) return; const S = stt(); S[k] = (S[k] || 0) + n; ecoDirty = true; checkAch(); }
function addXP(n, quiet) { if (!ACC || !(n > 0)) return; ECO.xp = (ECO.xp || 0) + Math.round(n); const L0 = ECO.lv || 1, L = lvOf(ECO.xp); if (L > L0) { ECO.lv = L; stt().lv = L; const bonus = L * 1000; addMoney(bonus); banner('⭐ SEVİYE ' + L, 'Ödül: ' + fmtTL(bonus)); fanfare(); checkAch(); } else ECO.lv = L; ecoDirty = true; drawLv(); }
function checkAch() { const S = stt(), A = ECO.ach || (ECO.ach = {}); if (ECO.money >= 1e6) S.rich = 1; for (const [id, ic, n, d, xp, f] of ACH) if (!A[id] && f(S)) { A[id] = Date.now(); setTimeout(() => { banner(ic + ' ' + n, 'Başarım açıldı · +' + xp + ' XP'); fanfare(1); addXP(xp); }, 400); } }
function drawLv() { const b = $('lvB'), x = $('xpBar'); if (!b) return; const xp = ECO.xp || 0, L = lvOf(xp); b.textContent = 'Sv ' + L; x.style.width = Math.round((xp - lvBase(L)) / (L * 100) * 100) + '%'; }
function banner(t, sub) { let d = $('banner'); if (!d) { d = document.createElement('div'); d.id = 'banner'; document.body.appendChild(d); } d.innerHTML = `<b>${t}</b><span>${sub || ''}</span>`; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on'); }
function fanfare(small) { const ac = audio(); if (!ac) return; const t = ac.currentTime, N = small ? [660, 880, 1320] : [523, 659, 784, 1047, 1319]; N.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * 0.09); g.gain.linearRampToValueAtTime(0.055, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.5); o.connect(g); g.connect(masterOut()); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.55); }); }
const PROG = { dm: 0, lvT: 0 };
function stepProg(dt) { if (!ACC) return; const c = me.car; if (c && !c.wreck) { PROG.dm += Math.abs(c.v) * dt; if (PROG.dm >= 100) { PROG.dm -= 100; stat('dm', 100); if (stt().dm % 500 === 0) addXP(3); } } if (me.swim && !PROG.sw) { PROG.sw = 1; stat('swim'); }
  if ((PROG.lvT -= dt) <= 0) { PROG.lvT = 10; if (net.mode !== 'solo') net.send({ t: 'lv', lv: lvOf(ECO.xp || 0), xp: ECO.xp || 0 }); } }
function lbRows() { const rows = [{ n: me.name + ' (sen)', xp: ECO.xp || 0, w: 'sen' }]; for (const o of Object.values(net.others)) rows.push({ n: o.name || '?', xp: o.xp || 0, w: 'odada' });
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (!k.startsWith('bdz_acc_') || k === ACC?.key) continue; const a = JSON.parse(localStorage.getItem(k)); if (a?.name) rows.push({ n: a.name, xp: a.eco?.xp || 0, w: 'bu cihaz' }); } } catch (e) {}
  return rows.sort((a, b) => b.xp - a.xp); }
function openProfile(tab = 'bas') { if (paused) setPause(false); const xp = ECO.xp || 0, L = lvOf(xp), S = stt(), A = ECO.ach || {}, done = ACH.filter(a => A[a[0]]).length;
  let h = `<div class="pf"><div class="pfh"><b>⭐ ${L}</b><div><span>${me.name} · ${xp - lvBase(L)} / ${L * 100} XP</span><i><em style="width:${Math.round((xp - lvBase(L)) / (L * 100) * 100)}%"></em></i></div></div><div class="pft">${[['bas', '🏆 Başarımlar ' + done + '/' + ACH.length], ['lid', '📊 Liderlik'], ['ist', '📈 İstatistik']].map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-pt="${k}">${n}</button>`).join('')}</div>`;
  if (tab === 'bas') h += `<div class="achs">${ACH.map(([id, ic, n, d, x]) => `<div class="ach${A[id] ? ' ok' : ''}"><b>${ic}</b><div><strong>${n}</strong><span>${d}</span></div><em>${A[id] ? '✔' : '+' + x}</em></div>`).join('')}</div>`;
  if (tab === 'lid') h += `<div class="list">${lbRows().slice(0, 20).map((r, i) => `<div class="row${r.w === 'sen' ? ' me' : ''}"><div><b>${i + 1}. ${r.n}</b><span>${r.w}</span></div><b>⭐ ${lvOf(r.xp)} · ${r.xp} XP</b></div>`).join('')}</div><p class="mut">Odadaki oyuncular ve bu cihazdaki hesaplar. Tüm Türkiye listesi için online hesap sistemi (sunucu) gerekiyor.</p>`;
  if (tab === 'ist') { const I = [['📦 Teslimat', S.del || 0], ['🛣️ Araba ile yol', ((S.dm || 0) / 1000).toFixed(1) + ' km'], ['🍔 Yenilen', S.eat || 0], ['⛽ Yakıt alma', S.fuel || 0], ['🚗 Alınan araba', S.carbuy || 0], ['💸 Satılan araba', S.sell || 0], ['🚦 Kırmızıda geçiş', S.red || 0], ['💰 Toplam kazanç', fmtTL(ECO.earned || 0)]]; h += `<div class="list">${I.map(([a, b]) => `<div class="row"><div><b>${a}</b></div><b>${b}</b></div>`).join('')}</div>`; }
  openUI(h + '</div>', '👤 Profil'); onClicks({ '[data-pt]': d => openProfile(d.pt) }); }
function callCar(o) { let x = me.x, z = me.z, yaw = me.yaw + Math.PI; for (let r = 4; r < 40; r += 3) { let ok = false; for (let a = 0; a < 6.28; a += 0.5) { const px = me.x + Math.cos(a) * r, pz = me.z + Math.sin(a) * r; const q = { x: px, z: pz }; if (blocked(px, pz) || insideBuilding(px, pz) || collide(q, 2.2)) continue; if (cars.some(c => c.vis && (c.x - px) ** 2 + (c.z - pz) ** 2 < 25)) continue; x = px; z = pz; ok = true; break; } if (ok) break; }
  spawnOwned(o, x, z, yaw); }
function openGarage() { if (INT) { toast('Önce dışarı çık'); return; } const G = garage(); let h = G.length ? '<div class="list">' + G.map((o, i) => `<div class="row"><div><b>🚗 ${CAR_SPECS[o.ty].ad}</b> <span class="plk sm"><i>TR</i><b>${o.pl}</b></span><span><i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${o.col};vertical-align:middle"></i> ${RIMS[o.rim]?.[0] || 'Standart jant'} · ${ENG[o.eng || 0][0]} · ${carStats(o.ty, o.eng).hiz} km/sa</span></div><button class="btn" data-call="${i}">Yanıma çağır</button></div>`).join('') + '</div>' : '<p class="bi">Henüz araban yok. Sanayi bölgesindeki <b>Oto Galeri</b>’den araba alabilirsin.</p>';
  h += `<button class="btn ghost" data-gal="1">📍 Galeriye git</button><button class="btn ghost" data-san="1">📍 Sanayiye git</button><p class="mut">Kısayol: G</p>`; openUI(h, '🔑 Garajım');
  onClicks({ '[data-call]': d => { closeUI(); callCar(G[+d.call]); }, '[data-gal]': () => { closeUI(); if (LM.galeri) teleport(LM.galeri[0], LM.galeri[1]); }, '[data-san]': () => { closeUI(); if (LM.sanayi) teleport(LM.sanayi[0], LM.sanayi[1]); } }); }
// 3B vitrin sahnesi (menü açıkken dünya yerine bu çizilir)
let SHOW = null;
function showScene() { if (SHOW?.scene) return SHOW.scene; const sc = new THREE.Scene(); sc.background = new THREE.Color(0x07090c); sc.environment = scene.environment;
  const fl = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.25, metalness: 0.6 })); fl.rotation.x = -Math.PI / 2; sc.add(fl);
  const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 3.5, 64), new THREE.MeshBasicMaterial({ color: 0xff8f00 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; sc.add(ring);
  const k = new THREE.DirectionalLight(0xffffff, 2.2); k.position.set(4, 7, 5); sc.add(k); const r = new THREE.DirectionalLight(0xffa040, 1.1); r.position.set(-6, 3, -4); sc.add(r); sc.add(new THREE.HemisphereLight(0x8899aa, 0x111111, 0.6));
  return sc; }
function openShow(kind) { const G = garage(); if (kind === 'sanayi') { const c = me.car; if (!c || c.own == null) { toast(G.length ? 'Kendi arabanla sanayiye gir (G: garajım)' : 'Önce galeriden bir araba al'); return; } }
  document.exitPointerLock?.(); for (const k in keys) keys[k] = false; input.mx = input.mz = 0;
  const sc = showScene(); SHOW = { kind, scene: sc, cam: new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 60), i: 0, rot: 0.6, tab: kind === 'galeri' ? 'al' : 'boya', col: null, sel: null };
  if (kind === 'sanayi') { const o = G.find(x => x.u === me.car.own); SHOW.o = o; SHOW.pv = { col: o.col, rim: o.rim, eng: o.eng || 0, pl: o.pl, plc: 0, md: Object.assign({ ne: 0, sp: 0, lo: 0, tn: 0 }, o.md || {}) }; }
  if (!$('show')) { const d = document.createElement('div'); d.id = 'show'; document.body.appendChild(d); } $('show').classList.remove('hidden'); $('hud').classList.add('building'); $('touch')?.classList.add('bhide'); showCar(); renderShow(); }
function showCar() { const S = SHOW; if (S.car) S.scene.remove(S.car); let ty, col, rim, md = S.pv?.md, pl; if (S.kind === 'galeri' && S.tab !== 'al') { const L = S.tab === 'ikinci' ? usedOffers() : garage(), u = L[S.j || 0]; if (!u) { S.car = null; return; } ty = u.ty; col = u.col; rim = u.rim; md = u.md; pl = u.pl; } else if (S.kind === 'galeri') { ty = GAL_LIST[S.i][0]; col = S.col || CAR_SPECS[ty].cols?.[0] || '#888'; rim = CAR_SPECS[ty].rim; pl = S.pl || (S.pl = uniquePlate()); } else { ty = S.o.ty; col = S.pv.col; rim = S.pv.rim; pl = S.pv.pl; }
  S.car = staticCar(ty, col, rim, pl); if (md) modPreview(S.car, ty, md); S.car.rotation.y = S.rot; S.scene.add(S.car); S.ty = ty; }
function bar(lab, v, max, v2) { const p = Math.min(100, v / max * 100), p2 = v2 != null ? Math.min(100, v2 / max * 100) : null; return `<div class="sbar"><span>${lab}</span><div><i style="width:${p}%"></i>${p2 != null && p2 > p ? `<em style="left:${p}%;width:${p2 - p}%"></em>` : ''}</div></div>`; }
// plaka seçimi (galeride alırken ve sanayide): önizleme + rastgele + özel plaka yazma
function plateUI(pl, custom, note) { const S = SHOW, sn = S.kind === 'sanayi' && S.pv.pl !== S.o.pl;
  return `<div class="splate"><div class="plk"><i>TR</i><b>${pl}</b></div><button data-plr="1">🎲 BAŞKA PLAKA</button>${sn ? '<button data-pl0="1">↺ ESKİSİ</button>' : ''}</div>
    <div class="splate"><input id="plIn" maxlength="12" autocomplete="off" placeholder="Özel plaka yaz: 34 ABC 123" value="${(S.plIn || '').replace(/[^A-Za-z0-9 ]/g, '')}"><button data-plc="1">ÖZEL PLAKA · ${fmtTL(PLATE_PRICE)}</button></div>
    <p class="${S.plErr ? 'plerr' : ''}">${S.plErr || note}</p>`; }
function plateCustom() { const S = SHOW, v = $('plIn')?.value || ''; S.plIn = v; const r = normPlate(v);
  if (r.pl && garage().some(o => o.pl === r.pl && o !== S.o)) r.err = 'Bu plaka zaten garajındaki başka bir arabada';
  if (r.err) { S.plErr = '⚠ ' + r.err; renderShow(); return; } S.plIn = ''; if (S.kind === 'galeri') { S.pl = r.pl; S.plc = 1; } else { S.pv.pl = r.pl; S.pv.plc = r.pl !== S.o.pl ? 1 : 0; } click(900, 0.03, 0.15); showCar(); renderShow(); }
function renderShow() { const S = SHOW, G = garage(); let h = `<div class="stop"><b>${S.kind === 'galeri' ? 'OTO GALERİ' : 'USTA OTO SANAYİ'}</b><span>${fmtTL(ECO.money)}</span></div>`;
  const gtabs = S.kind === 'galeri' ? `<div class="stabs">${[['al', 'SIFIR'], ['ikinci', 'İKİNCİ EL'], ['sat', 'SAT (' + G.length + ')']].map(([k, n]) => `<button class="${S.tab === k ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div>` : '';
  if (S.kind === 'galeri' && S.tab !== 'al') { const used = S.tab === 'ikinci', L = used ? usedOffers() : G; h += `<div class="sbot">${gtabs}<div class="slist sl2">${L.length ? L.map((u, j) => `<button class="${(S.j || 0) === j ? 'on' : ''}${u.sold ? ' dis' : ''}" data-j="${j}"><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${u.col};margin-right:5px"></i>${CAR_SPECS[u.ty].ad}<small>${used ? (u.sold ? 'satıldı' : fmtTL(u.price) + ' · ' + u.km / 1000 + ' bin km' + (u.eng ? ' · Stage 1' : '') + (u.md ? ' · modifiyeli' : '')) : 'değeri ' + fmtTL(carValue(u))}</small></button>`).join('') : '<p>Garajında araba yok</p>'}</div>`;
    const u = L[S.j || 0]; if (u) h += `<div class="sact">${used ? `<button class="sbig" data-ub="1"${u.sold ? ' disabled' : ''}>${u.sold ? 'SATILDI' : 'SATIN AL · ' + fmtTL(u.price)}</button>` : `<button class="sbig" data-sell="1">${S.sure ? 'EMİN MİSİN? · ' : 'SAT · '}${fmtTL(carValue(u))}</button>`}<button data-x="1">ÇIK</button></div><p>${used ? 'İkinci el arabalar her gün yenilenir' : 'Satılan araba garajdan çıkar'}</p></div>`; else h += `<div class="sact"><button data-x="1">ÇIK</button></div></div>`; }
  else if (S.kind === 'galeri') { const [ty, price] = GAL_LIST[S.i], st = carStats(ty), own = G.filter(o => o.ty === ty).length;
    h += `<div class="sbot">${gtabs}<div class="snav"><button data-nav="-1">◀</button><div><small>${S.i + 1} / ${GAL_LIST.length}</small><h2>${CAR_SPECS[ty].ad}</h2><h3>${fmtTL(price)}${own ? ' · garajında ' + own + ' tane' : ''}</h3></div><button data-nav="1">▶</button></div>
      ${bar('MAKS HIZ', st.hiz, 250)}${bar('HIZLANMA', st.ivme, 22)}${bar('YOL TUTUŞ', st.tut, 1)}
      <div class="spal">${PAINTS.map(([n, c]) => `<button title="${n}" style="background:${c}" class="${(S.col || CAR_SPECS[ty].cols?.[0]) === c ? 'on' : ''}" data-col="${c}"></button>`).join('')}</div>
      ${plateUI(S.pl, S.plc, S.plc ? 'Özel plaka seçtin: +' + fmtTL(PLATE_PRICE) : 'Rastgele plaka ücretsiz')}
      <div class="sact"><button class="sbig" data-buy="1">SATIN AL · ${fmtTL(price + (S.plc ? PLATE_PRICE : 0))}</button><button data-gar="1">GARAJIM (${G.length})</button><button data-x="1">ÇIK</button></div><p>◀ ▶ / A D: araba değiştir · Enter: satın al · Esc: çık</p></div>`; }
  else { const o = S.o, pv = S.pv, st0 = carStats(o.ty, o.eng || 0), st1 = carStats(o.ty, pv.eng); const om = o.md || {}, pm = pv.md, moto = !!CAR_SPECS[o.ty].moto; const cost = (pv.col !== o.col ? PAINT_PRICE : 0) + (pv.rim !== o.rim ? RIM_PRICE[pv.rim] || 0 : 0) + ENG.slice((o.eng || 0) + 1, pv.eng + 1).reduce((a, e) => a + e[1], 0) + (pm.ne && pm.ne !== om.ne ? MOD_PRICE.ne : 0) + (pm.sp && !om.sp ? MOD_PRICE.sp : 0) + (pm.lo && !om.lo ? MOD_PRICE.lo : 0) + (pm.tn && !om.tn ? MOD_PRICE.tn : 0) + (pv.pl !== o.pl ? (pv.plc ? PLATE_PRICE : PLATE_CHG) : 0);
    h += `<div class="sbot"><div class="stabs">${[['boya', 'BOYA'], ['jant', 'JANT'], ['motor', 'MOTOR'], ['ekstra', 'AKSESUAR'], ['plaka', 'PLAKA']].map(([k, n]) => `<button class="${S.tab === k ? 'on' : ''}" data-tab="${k}">${n}</button>`).join('')}</div><h2>${CAR_SPECS[o.ty].ad}</h2>`;
    if (S.tab === 'boya') h += `<div class="spal">${PAINTS.map(([n, c]) => `<button title="${n}" style="background:${c}" class="${pv.col === c ? 'on' : ''}" data-pc="${c}"></button>`).join('')}</div><p>Boya: ${fmtTL(PAINT_PRICE)}</p>`;
    if (S.tab === 'jant') h += `<div class="slist">${Object.entries(RIMS).map(([k, r]) => `<button class="${pv.rim === k ? 'on' : ''}" data-rim="${k}">${r[0]}<small>${RIM_PRICE[k] ? fmtTL(RIM_PRICE[k]) : 'ücretsiz'}</small></button>`).join('')}</div>`;
    if (S.tab === 'motor') h += `<div class="slist">${ENG.map((e, i) => `<button class="${pv.eng === i ? 'on' : ''}${i < (o.eng || 0) ? ' dis' : ''}" data-eng="${i}">${e[0]}<small>${i <= (o.eng || 0) ? (i === (o.eng || 0) ? 'takılı' : '') : fmtTL(e[1])}</small></button>`).join('')}</div>${bar('MAKS HIZ', st0.hiz, 250, st1.hiz)}${bar('HIZLANMA', st0.ivme, 22, st1.ivme)}`;
    if (S.tab === 'ekstra') { const opt = (k, v, n, pr) => `<button class="${pm[k] === v ? 'on' : ''}" data-md="${k}:${v}">${n}<small>${v && !(k === 'ne' ? om.ne === v : om[k]) ? fmtTL(pr) : v ? 'takılı' : ''}</small></button>`;
      h += `<p>💡 Neon (alt ışık) · ${fmtTL(MOD_PRICE.ne)}</p><div class="spal">${NEONS.map(([n, c]) => `<button title="${n}" style="background:${c || '#333'}" class="${pm.ne === c ? 'on' : ''}" data-md="ne:${c}">${c ? '' : '✕'}</button>`).join('')}</div>`;
      if (!moto) h += `<div class="slist">${opt('sp', 0, 'Spoiler yok', 0)}${opt('sp', 1, 'Spoiler', MOD_PRICE.sp)}${opt('lo', 0, 'Standart yükseklik', 0)}${opt('lo', 1, 'Basık süspansiyon', MOD_PRICE.lo)}${opt('tn', 0, 'Cam filmi yok', 0)}${opt('tn', 1, 'Koyu cam filmi', MOD_PRICE.tn)}</div><p class="mut">Basık + spoiler virajda biraz daha iyi tutar</p>`; }
    if (S.tab === 'plaka') h += plateUI(pv.pl, pv.plc, `Şu anki plakan: ${o.pl} · Rastgele yeni plaka ${fmtTL(PLATE_CHG)} · Özel plaka ${fmtTL(PLATE_PRICE)}`);
    h += `<div class="sact"><button class="sbig" data-apply="1">${cost ? 'UYGULA · ' + fmtTL(cost) : 'TAMAM'}</button><button data-x="1">ÇIK</button></div></div>`; SHOW.cost = cost; }
  $('show').innerHTML = h; SHOW.plErr = '';
  const pi = $('plIn'); if (pi) pi.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') plateCustom(); });
  onClicks({ '[data-nav]': d => showNav(+d.nav), '[data-col]': d => { SHOW.col = d.col; showCar(); renderShow(); }, '[data-buy]': () => showBuy(), '[data-gar]': () => { closeShow(); openGarage(); }, '[data-x]': () => closeShow(),
    '[data-plr]': () => { const S = SHOW; if (S.kind === 'galeri') { S.pl = uniquePlate(); S.plc = 0; } else { S.pv.pl = uniquePlate(S.o); S.pv.plc = 0; } showCar(); renderShow(); }, '[data-plc]': () => plateCustom(), '[data-pl0]': () => { SHOW.pv.pl = SHOW.o.pl; SHOW.pv.plc = 0; showCar(); renderShow(); },
    '[data-tab]': d => { SHOW.tab = d.tab; SHOW.j = 0; SHOW.sure = 0; if (SHOW.kind === 'galeri') showCar(); renderShow(); }, '[data-j]': d => { SHOW.j = +d.j; SHOW.sure = 0; showCar(); renderShow(); }, '[data-ub]': () => { const u = usedOffers()[SHOW.j || 0]; if (u) buyUsed(u); }, '[data-sell]': () => { if (!SHOW.sure) { SHOW.sure = 1; renderShow(); return; } sellCar(SHOW.j || 0); SHOW.j = 0; SHOW.sure = 0; showCar(); renderShow(); }, '[data-pc]': d => { SHOW.pv.col = d.pc; showCar(); renderShow(); }, '[data-rim]': d => { SHOW.pv.rim = d.rim; showCar(); renderShow(); }, '[data-eng]': d => { if (+d.eng >= (SHOW.o.eng || 0)) { SHOW.pv.eng = +d.eng; renderShow(); } }, '[data-apply]': () => showApply(), '[data-md]': d => { const [k, v] = d.md.split(':'); SHOW.pv.md[k] = k === 'ne' ? (v === '0' ? 0 : v) : +v; showCar(); renderShow(); } }); }
function showNav(d) { const S = SHOW; if (!S || S.kind !== 'galeri') return; if (S.tab !== 'al') { const n = (S.tab === 'ikinci' ? usedOffers() : garage()).length; if (!n) return; S.j = ((S.j || 0) + d + n) % n; S.sure = 0; showCar(); renderShow(); return; } S.i = (S.i + d + GAL_LIST.length) % GAL_LIST.length; S.col = null; showCar(); renderShow(); click(900, 0.03, 0.15); }
function showBuy() { const S = SHOW; if (S.tab === 'ikinci') { const u = usedOffers()[S.j || 0]; if (u) buyUsed(u); return; } if (S.tab !== 'al') return; const [ty, price] = GAL_LIST[S.i]; if (!spend(price + (S.plc ? PLATE_PRICE : 0))) return; const o = { u: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), ty, col: S.col || CAR_SPECS[ty].cols?.[0] || '#888', rim: CAR_SPECS[ty].rim, eng: 0, paid: price, pl: S.pl || uniquePlate() }; garage().push(o); saveEco();
  toast('🎉 ' + CAR_SPECS[ty].ad + ' artık senin! Plakan: ' + o.pl + ' (G: garajım)', 4500); stat('carbuy'); addXP(60); closeShow(); const P = GALERI_SPOT || { x: me.x + 4, z: me.z, yaw: me.yaw }; spawnOwned(o, P.x, P.z, P.yaw); }
function showApply() { const S = SHOW, o = S.o, pv = S.pv; if (S.cost && !spend(S.cost)) return; o.col = pv.col; o.rim = pv.rim; o.eng = pv.eng; o.md = cleanMods(pv.md); o.pl = pv.pl; if (S.cost) { addXP(Math.min(80, Math.round(S.cost / 500))); if (o.md && (o.md.ne || o.md.sp || o.md.lo || o.md.tn)) stat('mod'); } saveEco(); const c = me.car; if (c && c.own === o.u) { setCarLook(c, o.col, o.rim, o.md); c.eng = o.eng; c.pl = o.pl; if (net.mode !== 'solo') net.send({ t: 'cc', id: c.id, col: o.col, rim: o.rim, md: o.md, pl: o.pl }); }
  if (S.cost) toast('🔧 Usta işini yaptı! ' + fmtTL(S.cost), 3000); closeShow(); }
function setCarLook(c, col_, rim, md) { c.mesh.userData.col = col(col_); c.mesh.userData.hex = col_; c.rim = rim; if (md !== undefined) c.mods = cleanMods(md); }
function closeShow() { if (!SHOW) return; SHOW = null; $('show').classList.add('hidden'); $('hud').classList.remove('building'); $('touch')?.classList.remove('bhide'); if (!IS_TOUCH) canvas.requestPointerLock?.(); }
function renderShowFrame(dt) { const S = SHOW; S.rot += dt * 0.35; if (S.car) S.car.rotation.y = S.rot; const L = CAR_SPECS[S.ty].L, wide = innerWidth / innerHeight; const d = 6.2 + L * 0.9 + (wide < 1.4 ? 3 : 0);
  S.cam.aspect = wide; S.cam.updateProjectionMatrix(); S.cam.position.set(d * 0.78, 2.3, d * 0.62); S.cam.lookAt(0, -0.35, 0); renderer.render(S.scene, S.cam); }
function addOther(id, name, color) {
  const sv = [...String(name || '?')].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) | 0; const g = makeChar(color || '#4caf50', SKIN[Math.abs(sv) % 5], charLook(sv)); g.add(nameTag(name || '?')); scene.add(g);
  return net.others[id] = { id, name, color, mesh: g, x: 0, y: 0, z: 0, target: { x: 0, y: 0, z: 0, r: 0 }, phase: 0, first: true };
}
function otherLook(o) { const L = unpackLook(o.target.lk); const g = lookChar(L); g.add(nameTag(o.name || '?')); g.position.copy(o.mesh.position); g.rotation.y = o.mesh.rotation.y; scene.remove(o.mesh); scene.add(g); o.mesh = g; o.lk = o.target.lk;
}
function removeOther(id) { const o = net.others[id]; if (!o) return; scene.remove(o.mesh); if (o.ctag) scene.remove(o.ctag); delete net.others[id]; for (const c of cars) if (c.driver === id) c.driver = null; }
function updateOthers(dt) {
  const k = Math.min(1, dt * 10);
  for (const o of Object.values(net.others)) { const t = o.target; if (t.lk && t.lk !== o.lk) otherLook(o); if (o.first) { o.x = t.x; o.y = t.y; o.z = t.z; o.first = false; }
    o.x += (t.x - o.x) * k; o.y += (t.y - o.y) * k; o.z += (t.z - o.z) * k; o.mesh.position.set(o.x, o.y, o.z);
    let d = (t.r || 0) - o.mesh.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); o.mesh.rotation.y += d * k;
    o.mesh.visible = t.car == null && t.rd == null && ((t.y > 300) === !!INT); { const c = t.car != null ? cars[t.car] : null; if (c && !o.ctag) { o.ctag = nameTag(o.name || '?'); scene.add(o.ctag); } if (o.ctag) { o.ctag.visible = !!c && c.vis !== false; if (c) o.ctag.position.set(c.x, (c.gy || 0) + (c.ah || 0) + 2.2, c.z); } } o.mesh.userData.swim = t.y < -0.6 && t.car == null; if (t.car != null && cars[t.car] && cars[t.car] !== me.car) { cars[t.car].fr = t.fr || 0; cars[t.car].frNet = true; } o.spS = (o.spS || 0) + ((t.m === 2 ? 9 : t.m ? 4.5 : 0) - (o.spS || 0)) * Math.min(1, dt * 8); o.phase += dt * 2 * Math.PI * (0.72 + 0.125 * o.spS) * Math.min(1, o.spS / 0.6); { const U = o.mesh.userData, yy = o.mesh.position.y; U.vy = dt > 0 ? (U.vy || 0) * 0.7 + ((yy - (o.ly ?? yy)) / dt) * 0.3 : 0; o.ly = yy; } animChar(o.mesh, o.phase, walkAmt(o.spS), dt, !!t.j); o.akS = (o.akS ?? 1) + ((t.ak ?? 1) - (o.akS ?? 1)) * Math.min(1, dt * 10); gunDraw(o.mesh, t.w || 0, dt, t.p || 0, o.akS); if (t.d) fallPose(o.mesh, true); else if (t.rg) { const B = o.mesh.userData.body; if (t.rg === 2) { B.rotation.x += dt * 9; B.position.y = 0.6; } else { B.rotation.x = -1.45; B.position.y = 0.25; } } else { o.mesh.userData.body.rotation.x = 0; o.mesh.userData.body.position.y = 0.93; } }
  for (const c of cars) { if (!c || c === me.car || c.tx === undefined) continue; const ox = c.x, oz = c.z; c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k;
    if (dt > 0) { const a = Math.min(1, dt * 6); c.rvx = (c.rvx || 0) + ((c.x - ox) / dt - (c.rvx || 0)) * a; c.rvz = (c.rvz || 0) + ((c.z - oz) / dt - (c.rvz || 0)) * a; } let d = c.tyaw - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * k; if (dt > 0) { const sp = Math.hypot(c.rvx || 0, c.rvz || 0), fw = (c.rvx || 0) * Math.sin(c.yaw) + (c.rvz || 0) * Math.cos(c.yaw), want = sp > 1 ? Math.max(-0.55, Math.min(0.55, Math.atan(d * k / dt * 2.7 / (fw || sp)))) : c.steer || 0; c.steer = (c.steer || 0) + (want - (c.steer || 0)) * Math.min(1, dt * 5); if (!CAR_SPECS[c.ty]?.moto) { const tr = Math.max(-0.085, Math.min(0.085, d * k / dt * fw * 0.0042)); c.roll = (c.roll || 0) + (tr - (c.roll || 0)) * Math.min(1, dt * 6); } } spinWheels(c, Math.hypot(c.x - c.mesh.position.x, c.z - c.mesh.position.z)); c.mesh.position.set(c.x, 0, c.z); c.mesh.rotation.y = c.yaw; }
}

// ---------- SOHBET: T / Enter ile yaz; mesaj sol alttaki sohbet kutusunda ve yazanın kafasının üstünde balonda görünür ----------
const CHAT = { open: false, bubs: new Map(), last: 0 }, _chv = new THREE.Vector3();
function chatOpen() { if (!started || CHAT.open || me.dead) return; CHAT.open = true; for (const k in keys) keys[k] = false; input.mx = input.mz = 0; gun.fire = false; document.exitPointerLock?.();
  $('chatbox').classList.remove('hidden'); $('chatlog').classList.add('on'); const i = $('chatin'); i.value = ''; setTimeout(() => i.focus(), 0); }
function chatClose(send) { if (!CHAT.open) return; const i = $('chatin'), txt = i.value.replace(/\s+/g, ' ').trim().slice(0, 100); CHAT.open = false; i.blur(); $('chatbox').classList.add('hidden'); $('chatlog').classList.remove('on');
  if (send && txt) chatSend(txt); unlockT = performance.now(); if (!IS_TOUCH && !uiBlock() && !paused) canvas.requestPointerLock?.(); }
function chatSend(txt) { const now = performance.now(); if (now - CHAT.last < 600) { toast('Biraz yavaş yaz 🙂', 900); return; } CHAT.last = now;
  chatShow(net.myId, me.name || 'Ben', txt); if (net.mode !== 'solo') net.send({ t: 'chat', x: txt, n: me.name || 'Misafir' }); }
function chatShow(id, name, txt) { txt = String(txt || '').slice(0, 100); if (!txt) return; const log = $('chatlog'), l = document.createElement('div'); l.className = 'cl';
  const b = document.createElement('b'); b.textContent = (name || '?') + ': '; if (id === net.myId) b.style.color = '#80d8ff'; l.append(b, document.createTextNode(txt)); log.appendChild(l);
  while (log.children.length > 8) log.firstChild.remove(); setTimeout(() => l.classList.add('old'), 12000);
  let B = CHAT.bubs.get(id); if (!B) { const d = document.createElement('div'); d.className = 'cbub'; $('hud').appendChild(d); B = { d }; CHAT.bubs.set(id, B); }
  B.d.textContent = txt; B.t = 5 + txt.length * 0.06; talk(charOf(id), Math.min(4.5, 0.7 + txt.length * 0.07)); if (id !== net.myId && chatPos(id)) beep(); }
// konuşanın balon noktası: yürürken kafasının üstü, arabadaysa arabanın tavanının üstü
function chatPos(id) { let x, y, z; const inC = c => { x = c.x; z = c.z; y = (c.gy || 0) + (CAR_SPECS[c.ty]?.h || 1.5) + 0.75; };
  if (id === net.myId) { const v = me.car || me.ride; if (v) inC(v); else { if (fps || gun.scoped) return null; x = me.x; y = me.y + 2.45; z = me.z; } }
  else { const o = net.others[id]; if (!o) return null; const t = o.target, c = t.car != null ? cars[t.car] : t.rd != null ? cars[t.rd] : null; if (c) inC(c); else { x = o.x; y = o.y + 2.75; z = o.z; } }
  return [x, y, z]; }
function stepChat(dt) { for (const [id, B] of CHAT.bubs) { B.t -= dt; if (B.t <= 0 || (id !== net.myId && !net.others[id])) { B.d.remove(); CHAT.bubs.delete(id); continue; }
    const P = chatPos(id); if (!P) { B.d.style.opacity = 0; continue; } _chv.set(P[0], P[1], P[2]); const dist = _chv.distanceTo(camera.position); _chv.project(camera);
    if (_chv.z > 1 || dist > 140 || Math.abs(_chv.x) > 1.2 || (INT && P[1] < 300) || (!INT && P[1] > 300)) { B.d.style.opacity = 0; continue; }
    B.d.style.opacity = Math.min(1, B.t * 2); B.d.style.left = ((_chv.x + 1) / 2 * innerWidth) + 'px'; B.d.style.top = ((1 - _chv.y) / 2 * innerHeight) + 'px';
    B.d.style.transform = 'translate(-50%,-100%) scale(' + Math.max(0.55, Math.min(1, 1.25 - dist / 70)).toFixed(2) + ')'; } }
function setupChat() { const i = $('chatin'); i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); chatClose(true); } else if (e.key === 'Escape' || (e.code === 'KeyT' && !i.value.trim())) { e.preventDefault(); chatClose(false); } }); // boşken T de kapatır
  $('chatSend').addEventListener('click', e => { e.stopPropagation(); chatClose(true); }); $('chatX').addEventListener('click', e => { e.stopPropagation(); chatClose(false); });
  const tc = $('tChat'); if (tc) tc.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); chatOpen(); }); }
function beep() { try { const ac = audio(); if (!ac || !sGate('beep', 250)) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 880; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(g); g.connect(masterOut()); o.start(t); o.stop(t + 0.16); } catch (e) {} }

// ---------- SİLAHLAR (AK-47, AWP, Desert Eagle) ----------
const WEPS = {
  1: { id: 1, name: 'AK-47', dmg: 34, hs: 3.2, rate: 0.1, auto: true, mag: 30, res: 90, reload: 2.4, sp: 0.006, spMove: 0.035, spRun: 0.07, kick: 0.016, range: 320, kv: 0.0125, kh: 0.0045, bloom: 0.0035, bloomMax: 0.028 },
  2: { id: 2, name: 'AWP', dmg: 115, hs: 2, rate: 1.45, auto: false, mag: 5, res: 30, reload: 3.4, sp: 0.09, spMove: 0.12, spRun: 0.2, spScope: 0.0006, kick: 0.07, range: 600, kv: 0.085, kh: 0.012, bloom: 0, bloomMax: 0 },
  3: { id: 3, name: 'Desert Eagle', dmg: 54, hs: 2.6, rate: 0.24, auto: false, mag: 7, res: 35, reload: 2.1, sp: 0.005, spMove: 0.04, spRun: 0.08, kick: 0.045, range: 260, kv: 0.048, kh: 0.014, bloom: 0.012, bloomMax: 0.03 }
};
const gun = { ads: false, recP: 0, recY: 0, recAcc: 0, recT: 0, bloom: 0, fovT: 70, w: 0, cd: 0, rel: 0, ammo: { 1: [30, 90], 2: [5, 30], 3: [7, 35] }, fire: false, scoped: false, shots: 0, kickP: 0, kickY: 0, flash: 0, bob: 0, hitT: 0 };
me.hp = 100; me.dead = false;
// silah modelleri (+z namlu yönü, kabzası orijinde)
// gerçekçi silah modelleri: metal ve ahşap/polimer ayrı malzeme (ahşap parlamaz)
const GUNG = (() => { const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d); const cy = (r, l, s = 12, r2 = r) => { const c = new THREE.CylinderGeometry(r2, r, l, s); c.rotateX(Math.PI / 2); return c; };
  const rb = (w, h, d, r = 0.008) => { const g = new THREE.CapsuleGeometry(Math.min(w, h) / 2, d - Math.min(w, h), 3, 8); g.rotateX(Math.PI / 2); g.scale(w / Math.min(w, h), h / Math.min(w, h), 1); return g; };
  const BL = '#1c1d1f', BL2 = '#2a2c2f', BL3 = '#3a3d42', WD = '#8c4a1e', WD2 = '#6e3816', WD3 = '#a65a26', MAG = '#2e2f31';
  // AK-47
  const akM = [[bx(0.05, 0.068, 0.3), BL2, M4(0, 0.05, 0.2)], [rb(0.046, 0.03, 0.28), BL3, M4(0, 0.092, 0.2)], [bx(0.04, 0.03, 0.06), BL2, M4(0, 0.098, 0.37)],
    [bx(0.006, 0.016, 0.03), BL, M4(0, 0.118, 0.37)], [cy(0.011, 0.44), BL, M4(0, 0.066, 0.64)], [cy(0.018, 0.05), BL2, M4(0, 0.084, 0.67)], [bx(0.012, 0.05, 0.016), BL, M4(0, 0.11, 0.78)],
    [cy(0.016, 0.065, 10), BL, M4(0, 0.066, 0.885)], [cy(0.011, 0.26), BL2, M4(0, 0.1, 0.52)], [bx(0.03, 0.004, 0.1), BL3, M4(0.027, 0.07, 0.22)], [cy(0.006, 0.03), BL3, M4(0.032, 0.092, 0.31, Math.PI / 2)],
    [bx(0.008, 0.008, 0.07), BL, M4(0, -0.02, 0.18)], [bx(0.008, 0.03, 0.008), BL, M4(0, -0.008, 0.145)], [bx(0.05, 0.112, 0.016), BL, M4(0, 0.0, -0.272, 0, 0.12)], [bx(0.004, 0.012, 0.022), BL3, M4(0, 0.008, 0.21)]];
  const akMag = []; for (let k = 0; k < 5; k++) akMag.push([bx(0.034, 0.06, 0.07 + k * 0.003), MAG, M4(0, -0.005 - k * 0.048, 0.285 + k * 0.018 + k * k * 0.004, 0, 0.12 + k * 0.11)]);
  const akW = [[rb(0.05, 0.034, 0.2), WD, M4(0, 0.1, 0.5)], [rb(0.058, 0.052, 0.23), WD, M4(0, 0.048, 0.5)], [bx(0.036, 0.1, 0.045), WD2, M4(0, -0.035, 0.115, 0, -0.32)],
    [bx(0.046, 0.075, 0.27), WD3, M4(0, 0.03, -0.13, 0, 0.12)], [bx(0.046, 0.05, 0.08), WD3, M4(0, -0.02, -0.2, 0, 0.3)]];
  // AWP
  const GR = '#3f4a30', GR2 = '#2f3826';
  const awM = [[cy(0.016, 0.72, 14, 0.013), BL, M4(0, 0.07, 0.7)], [cy(0.024, 0.09, 12), BL, M4(0, 0.07, 1.1)], [rb(0.044, 0.05, 0.26), BL2, M4(0, 0.075, 0.18)], [cy(0.008, 0.07), '#c9c9c9', M4(0.05, 0.08, 0.1, Math.PI / 2)], [new THREE.SphereGeometry(0.014, 10, 8), BL3, M4(0.085, 0.08, 0.1)],
    [cy(0.027, 0.32, 16), BL, M4(0, 0.155, 0.14)], [cy(0.033, 0.08, 16, 0.027), BL, M4(0, 0.155, 0.33)], [cy(0.031, 0.06, 16, 0.027), BL, M4(0, 0.155, -0.05)], [cy(0.035, 0.012, 16), '#111', M4(0, 0.155, 0.37)],
    [cy(0.015, 0.035), BL2, M4(0, 0.19, 0.14, 0, Math.PI / 2)], [cy(0.015, 0.035), BL2, M4(0.033, 0.155, 0.14, Math.PI / 2)], [bx(0.02, 0.04, 0.02), BL2, M4(0, 0.115, 0.06)], [bx(0.02, 0.04, 0.02), BL2, M4(0, 0.115, 0.22)],
    [bx(0.008, 0.02, 0.06), BL, M4(0, -0.03, 0.08)], [cy(0.008, 0.2), BL3, M4(0.02, 0.0, 0.62, 0, 0.05)], [cy(0.008, 0.2), BL3, M4(-0.02, 0.0, 0.62, 0, 0.05)]];
  const awW = [[bx(0.066, 0.075, 0.5), GR, M4(0, 0.035, 0.25)], [bx(0.06, 0.13, 0.08), GR, M4(0, 0.0, -0.06, 0, -0.2)], [bx(0.06, 0.05, 0.3), GR, M4(0, 0.06, -0.25)], [bx(0.06, 0.06, 0.12), GR, M4(0, -0.05, -0.33)],
    [bx(0.06, 0.15, 0.03), GR2, M4(0, 0.01, -0.41)], [bx(0.05, 0.03, 0.1), GR2, M4(0, 0.1, -0.24)]];
  // Desert Eagle
  const dM = [[bx(0.036, 0.048, 0.27), '#a7acb2', M4(0, 0.07, 0.08)], [bx(0.03, 0.02, 0.2), '#8d9298', M4(0, 0.1, 0.09)], [bx(0.032, 0.034, 0.21), '#8a8f95', M4(0, 0.03, 0.06)], [cy(0.01, 0.02), '#333', M4(0, 0.08, 0.215)],
    [bx(0.008, 0.014, 0.012), '#222', M4(0, 0.1, 0.2)], [bx(0.016, 0.012, 0.012), '#222', M4(0, 0.1, -0.04)], [bx(0.012, 0.03, 0.018), '#777', M4(0, 0.092, -0.06, 0, -0.5)], [bx(0.006, 0.02, 0.006), '#222', M4(0, 0.0, 0.035)], [bx(0.006, 0.006, 0.05), '#777', M4(0, -0.012, 0.04)]];
  for (let k = 0; k < 6; k++) dM.push([bx(0.037, 0.03, 0.004), '#6f7379', M4(0, 0.075, -0.03 + k * 0.009)]);
  const awMag = [[bx(0.04, 0.075, 0.09), BL3, M4(0, -0.005, 0.2)]], dMag = [[bx(0.026, 0.05, 0.04), '#555', M4(0, -0.1, -0.045, 0, -0.22)]];
  const dW = [[bx(0.034, 0.125, 0.056), '#1b1b1b', M4(0, -0.035, -0.02, 0, -0.22)], [bx(0.038, 0.09, 0.04), '#262626', M4(0, -0.03, -0.02, 0, -0.22)]];
  return { 1: [mergeColored(akM), mergeColored(akW), mergeColored(akMag)], 2: [mergeColored(awM), mergeColored(awW), mergeColored(awMag)], 3: [mergeColored(dM), mergeColored(dW), mergeColored(dMag)] }; })();
const gunM = MAT({ vertexColors: true, rough: 0.38, metal: 0.75 }), gunWoodM = MAT({ vertexColors: true, rough: 0.55, metal: 0.0 });
function gunMesh(w) { const g = new THREE.Group(); for (const [geo, m] of [[GUNG[w][0], gunM], [GUNG[w][1], gunWoodM], [GUNG[w][2], gunM]]) { const x = new THREE.Mesh(geo, m); x.castShadow = SHADOWS; g.add(x); } g.userData.mag = g.children[2]; return g; }
const MUZZLE = { 1: 0.93, 2: 1.15, 3: 0.24 };
function attachGuns(ch) { const holder = {}; for (const w of [1, 2, 3]) { const m = gunMesh(w); m.scale.setScalar(w === 3 ? 0.9 : 0.8); /* model büyük (AK ~1.23 m); gerçek boya yakın */ m.visible = false; m.position.set(...GUN_AIM[w][0]); ch.userData.chest.add(m); holder[w] = m; } ch.userData.guns = holder; ch.userData.w = 0; }
function showGun(ch, w) { if (!ch.userData.guns) attachGuns(ch); if (ch.userData.w === w) return; for (const k of [1, 2, 3]) ch.userData.guns[k].visible = +k === w; ch.userData.w = w; }
/* silah tutuşu: k=1 nişan (silah omuzda), k=0 alçak tutuş (GTA gibi namlu aşağı, gövdeye çapraz). Gerçekçi karakterde eller IK ile kabzaya / el kundağına oturur (rigAimIK) */
/* tek elle tutulan silah: yalnız tabanca (Desert Eagle); AK ve AWP iki elle */ const ONE_H = w => w === 3;
const GUN_AIM = { 1: [[-0.21, 0.42, 0.36], [-0.04, 0.17, 0.27, 0.3, 0.6]], 2: [[-0.13, 0.46, 0.06], [-0.04, 0.17, 0.27, 0.3, 0.6]], 3: [[-0.19, 0.47, 0.46], [-0.1, 0.0, 0.3, 1.05, 0.15]] };
function aimPose(ch, w, pitch = 0, k = 1, d = 1) { if (!w) return; rigPx(ch, true); const L = ch.userData.limbs; const c = ch.userData.chest; c.rotation.x = -pitch * 0.55 * k; c.rotation.y = 0;
  const gm = ch.userData.guns?.[w]; if (gm) { const [A, B] = GUN_AIM[w], j = 1 - k; gm.position.set(A[0] * k + B[0] * j, A[1] * k + B[1] * j, A[2] * k + B[2] * j); gm.rotation.set(-pitch * 0.45 * k + B[3] * j, B[4] * j, 0); }
  if (ONE_H(w)) { L.aL.rotation.set(0.06, 0, -0.12); L.eL.rotation.x = -0.25; L.aR.rotation.set(-1.45, 0, -0.1); L.eR.rotation.x = -0.1; }
  else { L.aL.rotation.set(-0.95, 0, -0.05); L.eL.rotation.x = -0.9; L.aR.rotation.set(-1.35, 0, -0.55); L.eR.rotation.x = -0.35; }
  if (d < 1) { const e = d * d * (3 - 2 * d); for (const p of [L.aL, L.aR]) p.rotation.set(p.rotation.x * e, p.rotation.y * e, p.rotation.z * e); L.eL.rotation.x *= e; L.eR.rotation.x *= e; c.rotation.x *= e; } }
// silah çekme/bırakma (bizde ve online oyuncularda aynı): kollar ~0.4 sn'de kalkar/iner, silah yolun yarısında ele gelir/gider
function gunDraw(ch, w, dt, pitch, k) { const U = ch.userData; if (w && U.dwW && w !== U.dwW) U.dw = 0; if (w) U.dwW = w;
  U.dw = Math.max(0, Math.min(1, (U.dw ?? 0) + (w ? dt : -dt) / 0.4)); const cw = U.dw > 0 ? U.dwW || 0 : 0;
  showGun(ch, U.dw > 0.5 ? cw : 0); if (cw) aimPose(ch, cw, pitch, w ? k : 0, U.dw); else U.dwW = 0; }
function fallPose(ch, dead) { ch.userData.eyesShut = !!dead; if (ch.userData.face) ch.userData.face.lid.visible = !!dead; if (dead) rigPx(ch); ch.userData.body.rotation.x = dead ? -1.45 : 0; if (dead) ch.userData.body.position.y = 0.25; }
// FPS görünüm modeli (kameraya bağlı silah + eller)
scene.add(camera); const view = new THREE.Group(); vmScene.add(view); const VM = {};
// iki kol: omuz (ekran dışı) -> dirsek (IK) -> el; eldiven + kol yeni
const ARMG = { seg: new THREE.CylinderGeometry(0.8, 1, 1, 12, 1), segL: new THREE.CylinderGeometry(0.72, 1, 1, 12, 1), j: new THREE.SphereGeometry(1, 12, 8),
  palm: (() => { const g = new THREE.CapsuleGeometry(0.03, 0.045, 4, 10); g.scale(1.05, 1, 0.78); return g; })(), fing: (() => { const g = new THREE.CapsuleGeometry(0.019, 0.06, 4, 8); g.rotateZ(Math.PI / 2); return g; })(),
  thumb: (() => { const g = new THREE.CapsuleGeometry(0.014, 0.035, 3, 8); return g; })(), cuff: new THREE.CylinderGeometry(1, 1, 1, 12, 1) };
const V_Y = new THREE.Vector3(0, 1, 0), V_a = new THREE.Vector3(), V_b = new THREE.Vector3(), V_c = new THREE.Vector3(), V_d = new THREE.Vector3(), V_e = new THREE.Vector3();
function mkArm(g, sleeveC) { const sl = vmMat(cmat(sleeveC, 0.88)), gl = vmMat(cmat('#1f2022', 0.7)), cf = vmMat(cmat('#15161a', 0.9)); const A = { up: new THREE.Mesh(ARMG.seg, sl), lo: new THREE.Mesh(ARMG.segL, sl), el: new THREE.Mesh(ARMG.j, sl), cuff: new THREE.Mesh(ARMG.cuff, cf), hand: new THREE.Group() };
  const palm = new THREE.Mesh(ARMG.palm, gl); A.hand.add(palm); const f = new THREE.Mesh(ARMG.fing, gl); f.position.set(0, 0.035, 0.018); f.scale.set(1, 1, 0.95); A.hand.add(f); const th = new THREE.Mesh(ARMG.thumb, gl); th.position.set(0.028, 0.01, 0.02); th.rotation.set(0.5, 0, -0.4); A.hand.add(th);
  for (const k of ['up', 'lo', 'el', 'cuff', 'hand']) g.add(A[k]); return A; }
function segTo(m, A, B, r) { V_d.subVectors(B, A); const L = V_d.length() || 1e-4; m.position.addVectors(A, B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(V_Y, V_d.multiplyScalar(1 / L)); m.scale.set(r, L, r); }
// iki kemik IK: S omuz, H el hedefi, pole dirseğin gideceği yön
function poseArm(A, S, H, pole, la = 0.52, lb = 0.5) { V_a.subVectors(H, S); let d = V_a.length(); const dir = V_a.multiplyScalar(1 / (d || 1)); d = Math.min(d, la + lb - 0.002);
  const ca = (la * la + d * d - lb * lb) / (2 * la * d), sa = Math.sqrt(Math.max(0, 1 - ca * ca)); V_b.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
  const E = V_c.copy(S).addScaledVector(dir, la * ca).addScaledVector(V_b, la * sa); const W = V_e.copy(S).addScaledVector(dir, d);
  segTo(A.up, S, E, 0.062); A.el.position.copy(E); A.el.scale.setScalar(0.058);
  V_d.subVectors(W, E).normalize(); const wr = W.clone().addScaledVector(V_d, -0.05); segTo(A.lo, E, wr, 0.052); A.cuff.position.copy(wr).addScaledVector(V_d, -0.012); A.cuff.quaternion.setFromUnitVectors(V_Y, V_d); A.cuff.scale.set(0.05, 0.03, 0.05);
  A.hand.position.copy(W); A.hand.quaternion.setFromUnitVectors(V_Y, V_d); }
// silaha göre tutuş: g içindeki koordinatlar (namlu -z)
const GRIP = { 1: { R: [0, -0.07, -0.1], L: [0, -0.06, -0.6], SR: [0.12, -0.5, 0.32], SL: [-0.5, -0.5, 0.32], magP: [0, -0.1, -0.31] },
  2: { R: [0, -0.04, 0.07], L: [0.01, -0.07, -0.5], SR: [0.12, -0.5, 0.36], SL: [-0.5, -0.5, 0.32], magP: [0, -0.07, -0.2] },
  3: { R: [0, -0.06, 0.03], L: [-0.035, -0.075, 0.04], SR: [0.2, -0.5, 0.36], SL: [-0.42, -0.5, 0.36], magP: [0, -0.12, 0.05] } };
// şarjör değiştirme anahtar kareleri: [u, sol el x,y,z, şarjör kayma, gövde yatırma, eğme]
const RELK = { 1: [[0, 0, -0.06, -0.6, 0, 0, 0], [0.12, 0, -0.13, -0.31, 0, 0.45, 0.1], [0.25, 0, -0.32, -0.27, -0.2, 0.45, 0.1], [0.33, -0.15, -0.65, -0.15, -0.7, 0.45, 0.1], [0.5, -0.15, -0.65, -0.15, -0.7, 0.45, 0.1],
    [0.64, 0, -0.32, -0.27, -0.2, 0.45, 0.1], [0.74, 0, -0.13, -0.31, 0, 0.45, 0.1], [0.84, -0.07, 0.1, -0.22, 0, 0.2, 0.06], [0.9, -0.07, 0.1, -0.08, 0, 0.2, 0.06], [1, 0, -0.06, -0.6, 0, 0, 0]],
  2: [[0, 0, -0.02, -0.36, 0, 0, 0], [0.12, 0, -0.1, -0.2, 0, 0.3, 0.08], [0.25, 0, -0.3, -0.18, -0.2, 0.3, 0.08], [0.33, -0.15, -0.65, -0.1, -0.7, 0.3, 0.08], [0.5, -0.15, -0.65, -0.1, -0.7, 0.3, 0.08],
    [0.62, 0, -0.3, -0.18, -0.2, 0.3, 0.08], [0.72, 0, -0.1, -0.2, 0, 0.3, 0.08], [0.8, -0.08, 0.06, -0.1, 0, 0.15, 0.04], [0.86, -0.08, 0.06, 0.02, 0, 0.15, 0.04], [0.92, -0.08, 0.06, -0.1, 0, 0.1, 0.02], [1, 0, -0.02, -0.36, 0, 0, 0]],
  3: [[0, -0.035, -0.075, 0.04, 0, 0, 0], [0.14, -0.16, -0.22, 0.06, 0, 0.35, 0.12], [0.3, -0.16, -0.3, 0.06, -0.35, 0.35, 0.12], [0.5, -0.12, -0.6, 0.1, -0.7, 0.35, 0.12], [0.7, 0, -0.2, 0.04, -0.12, 0.35, 0.12],
    [0.8, 0, -0.135, 0.04, 0, 0.3, 0.1], [0.88, -0.01, 0.09, 0.1, 0, 0.1, 0.05], [0.93, -0.01, 0.09, 0.2, 0, 0.1, 0.05], [1, -0.035, -0.075, 0.04, 0, 0, 0]] };
const VM_MAT = new Map(), vmMat = m => { if (!VM_MAT.has(m)) { const c = m.clone(); c.defines = Object.assign({}, c.defines, { NOTERR: '' }); VM_MAT.set(m, c); } return VM_MAT.get(m); };
for (const w of [1, 2, 3]) { const g = new THREE.Group(); const m = gunMesh(w); g.add(m); m.rotation.y = Math.PI; for (const c of m.children) { c.castShadow = false; c.material = vmMat(c.material); }
  if (w === 3) { g.position.set(0.1, -0.15, -0.5); g.scale.setScalar(0.85); g.userData.hip = [0.14, -0.17]; g.userData.adsY = -0.075; }
  else { g.position.set(0.135, -0.125, -0.25); g.scale.setScalar(0.68); g.userData.hip = [0.135, -0.125]; g.userData.adsY = -0.076; }
  const G = GRIP[w]; g.userData.arms = { R: mkArm(g, '#3a4a5e'), L: mkArm(g, '#3a4a5e'), SR: new THREE.Vector3(...G.SR), SL: new THREE.Vector3(...G.SL), HR: new THREE.Vector3(...G.R), HL: new THREE.Vector3(...G.L) }; g.userData.gun = m;
  g.visible = false; view.add(g); VM[w] = g; }
/* FPS kolları: oyuncunun kendi gerçekçi modeli (aynı ten ve tişört), shader yalnız kolları ve elleri çizer; eller IK ile silaha oturur */
let VMR = null;
function vmRig() { const o = mesh?.userData?.o; if (!RIG.ready || !o || !mesh.userData.rig?.fist) return null; if (VMR && VMR.o === o) return VMR;
  if (VMR) view.remove(VMR.sc); const base = RIG.base[o.female ? 'f' : 'm'], sc = SkeletonUtils.clone(base.sc), B = {}; sc.traverse(b => { if (b.isBone) B[b.name] = b; });
  sc.traverse(m => { if (!m.isMesh) return; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
    if (m.isSkinnedMesh && (/Superhero|Retopology/.test(m.name) || m.material.name?.startsWith('MI_Superhero'))) m.material = rigBodyMat(m.material, o, o.skin, true); else m.visible = false; });
  const bind = {}; for (const k in B) bind[k] = B[k].quaternion.clone();
  sc.scale.setScalar(1.78 / base.h * 1.1); sc.rotation.y = Math.PI - 0.45; /* nişancı duruşu: sol omuz önde */ view.add(sc);
  VMR = { o, sc, R: { bones: B, bind, fing: Object.values(B).filter(b => /^(index|middle|ring|pinky|thumb)_0[123]_/.test(b.name)), fist: mesh.userData.rig.fist } }; return VMR; }
const _vq = new THREE.Quaternion(), _vn = new THREE.Vector3(), _vl = new THREE.Vector3(), _vt = new THREE.Vector3(), _va = new THREE.Vector3(), _vb = new THREE.Vector3();
function vmArms(w) { const V = vmRig(), A = VM[w].userData.arms; for (const s of ['R', 'L']) for (const k of ['up', 'lo', 'el', 'cuff', 'hand']) A[s][k].visible = !V; if (!V) return;
  const R = V.R, B = R.bones; for (const k in B) B[k].quaternion.copy(R.bind[k]);
  V.sc.position.set(0, 0, 0); V.sc.updateMatrixWorld(true); view.worldToLocal(B.neck_01.getWorldPosition(_vn)); V.sc.position.set(0.03 - _vn.x, -0.36 - _vn.y, 0.04 - _vn.z); /* omuzlar kameranın altında: kollar ekranın altından uzanır, önkol kameraya yapışmaz */ V.sc.updateMatrixWorld(true);
  /* omuzları silaha göre ileri al: iki kol da boyunun ~%95'inden kısa mesafede kalsın, el silaha yetişsin */
  const gm = VM[w].userData.gun, tL = ONE_H(w) && !VM_REL ? view.localToWorld(_vl.set(-0.28, -0.95, -0.05)) /* tek el: sol kol aşağıda, ekran dışında */ : VM[w].localToWorld(_vl.copy(V_hl)), tR = gm.localToWorld(_vt.set(...GUN_HOLD[w].R)), bl = (a, b) => B[a].getWorldPosition(_va).distanceTo(B[b].getWorldPosition(_vb));
  if (!V.aL) V.aL = bl('upperarm_l', 'lowerarm_l') + bl('lowerarm_l', 'hand_l');
  for (let i = 0; i < 14; i++) { const rL = B.upperarm_l.getWorldPosition(_va).distanceTo(tL), rR = B.upperarm_r.getWorldPosition(_vb).distanceTo(tR); if (Math.max(rL, rR) < V.aL * 0.95) break; V.sc.position.z -= 0.025; V.sc.updateMatrixWorld(true); }
  rigAimIK(R, V.sc.getWorldQuaternion(_vq), gm, w, tL, [-0.6, -1, -0.35], [0.6, -1, -0.2]); V.sc.visible = true; }
const V_pR = new THREE.Vector3(1, -0.6, 0.2).normalize(), V_pL = new THREE.Vector3(-1, -0.7, 0.1).normalize(), V_hl = new THREE.Vector3();
// her kare: el hedefleri + şarjör değiştirme animasyonu
let VM_REL = false;
function poseView(w, u) { VM_REL = u != null; const g = VM[w], A = g.userData.arms, m = g.userData.gun, K = RELK[w]; let roll = 0, pit = 0, mdy = 0;
  if (u == null) V_hl.copy(A.HL); else { let i = 0; while (i < K.length - 2 && K[i + 1][0] < u) i++; const a = K[i], b = K[i + 1], t = Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0] || 1))), e = t * t * (3 - 2 * t), L = j => a[j] + (b[j] - a[j]) * e;
    V_hl.set(L(1), L(2), L(3)); mdy = L(4); roll = L(5); pit = L(6); }
  m.rotation.set(pit, Math.PI, roll); g.updateMatrix(); const mg = m.userData.mag; mg.position.set(0, mdy, 0); mg.visible = mdy > -0.55;
  // sağ el kabzada: silahın dönüşünü takip etsin
  V_a.copy(A.HR).applyEuler(m.rotation.clone().set(pit, 0, roll)); poseArm(A.R, A.SR, V_a, V_pR); poseArm(A.L, A.SL, V_hl, V_pL); }

// efektler: namlu alevi, iz mermisi, toz/kıvılcım/kan, kurşun deliği
function radTex(inner, outer) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, inner); gr.addColorStop(1, outer); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
const FX = { flash: new THREE.SpriteMaterial({ map: radTex('rgba(255,240,180,1)', 'rgba(255,140,20,0)'), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
  dust: radTex('rgba(200,190,170,0.9)', 'rgba(200,190,170,0)'), blood: radTex('rgba(170,10,10,0.95)', 'rgba(120,0,0,0)'), spark: radTex('rgba(255,220,120,1)', 'rgba(255,120,0,0)'), glass: radTex('rgba(230,245,255,1)', 'rgba(170,210,240,0)'), nos: radTex('rgba(140,200,255,1)', 'rgba(40,90,255,0)'), hole: radTex('rgba(20,20,20,0.95)', 'rgba(40,40,40,0)'), smoke: radTex('rgba(150,150,150,0.55)', 'rgba(130,130,130,0)'), smokeD: radTex('rgba(40,38,36,0.75)', 'rgba(30,30,30,0)'), tsmoke: radTex('rgba(236,236,236,0.55)', 'rgba(215,215,215,0)'), fire: radTex('rgba(255,210,110,1)', 'rgba(255,70,0,0)') };
const parts = []; const tracers = []; const holes = [];
/* parçacıklar ayrı katmanda: GTAO (yüksek kalite) onları katı kare sanıp etrafını karartıyordu (drift dumanı siyah görünüyordu) */
const FXL = 3; camera.layers.enable(FXL);
function puff(x, y, z, tex, n = 5, size = 0.35, spd = 1.5, life = 0.5, add = false, gr = 2) { for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }));
  s.layers.set(FXL); s.position.set(x, y, z); s.scale.setScalar(size * (0.6 + Math.random() * 0.6)); scene.add(s); parts.push({ s, v: new THREE.Vector3((Math.random() - 0.5) * spd, Math.random() * spd, (Math.random() - 0.5) * spd), life, t: life, size: s.scale.x, gr }); } }
const traceM = new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
function tracer(a, b) { const g = new THREE.BufferGeometry().setFromPoints([a, b]); const l = new THREE.Line(g, traceM.clone()); scene.add(l); tracers.push({ l, t: 0.07 }); }
const holeGeo = new THREE.PlaneGeometry(0.14, 0.14), holeM = new THREE.MeshBasicMaterial({ map: FX.hole, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
function bulletHole(p, nx, nz) { const h = new THREE.Mesh(holeGeo, holeM); h.position.set(p.x + nx * 0.02, p.y, p.z + nz * 0.02); h.rotation.y = Math.atan2(nx, nz); scene.add(h); holes.push(h); if (holes.length > 80) scene.remove(holes.shift()); }
function stepFx(dt) {
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t -= dt; if (p.t <= 0) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); continue; } p.s.position.addScaledVector(p.v, dt); p.v.y -= p.gr * dt; if (p.gr < 0) { p.v.x *= 1 - dt; p.v.z *= 1 - dt; p.v.y = Math.min(p.v.y, 3); } const k = p.t / p.life; p.s.material.opacity = k; p.s.scale.setScalar(p.size * (1.6 - k * 0.6)); }
  for (let i = tracers.length - 1; i >= 0; i--) { const t = tracers[i]; t.t -= dt; t.l.material.opacity = Math.max(0, t.t / 0.07); if (t.t <= 0) { scene.remove(t.l); t.l.geometry.dispose(); t.l.material.dispose(); tracers.splice(i, 1); } } }
// ses (WebAudio, prosedürel)
let AC = null; function audio() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
let MG = null; function masterOut() { if (!MG) { MG = AC.createGain(); const cp = AC.createDynamicsCompressor(); cp.threshold.value = -16; cp.knee.value = 12; cp.ratio.value = 8; cp.attack.value = 0.003; cp.release.value = 0.25; const tg = AC.createGain(); tg.gain.value = 0.85; MG.connect(cp).connect(tg).connect(AC.destination); MG.gain.value = SET.vol / 100; MG.v = SET.vol; }
  else if (MG.v !== SET.vol) { MG.v = SET.vol; MG.gain.setTargetAtTime(SET.vol / 100, AC.currentTime, 0.03); } return MG; }
/* aynı sesin üst üste spamlenmesini ve aşırı ses sayısını engelle */ const SGATE = new Map(); let VOX = 0;
function sGate(k, ms) { const n = performance.now(); if (n - (SGATE.get(k) || 0) < ms || VOX > 26) return false; SGATE.set(k, n); return true; }
function vox(node, dur) { VOX++; setTimeout(() => { VOX = Math.max(0, VOX - 1); }, dur * 1000 + 50); return node; }
let NOISE = null; function noiseBuf() { if (!NOISE) { const b = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; NOISE = b; } return NOISE; }
function gunSound(w, vol = 1) { const ac = audio(); if (!ac || vol < 0.02) return; const t = ac.currentTime; const P = { 1: [1800, 0.16, 110, 0.9], 2: [900, 0.45, 60, 1.3], 3: [1300, 0.22, 80, 1.1] }[w];
  const n = ac.createBufferSource(); n.buffer = noiseBuf(); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(P[0] * 2.5, t); f.frequency.exponentialRampToValueAtTime(P[0] * 0.3, t + P[1]);
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.55 * vol * P[3], t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + P[1]); n.connect(f).connect(g).connect(masterOut()); n.start(t); n.stop(t + P[1] + 0.05);
  const o = ac.createOscillator(); o.frequency.setValueAtTime(P[2] * 2, t); o.frequency.exponentialRampToValueAtTime(P[2] * 0.5, t + 0.12); const og = ac.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.5 * vol, t + 0.005); og.gain.exponentialRampToValueAtTime(0.001, t + 0.15); o.connect(og).connect(masterOut()); o.start(t); o.stop(t + 0.2); }
// ---------- SESLER: motor (devir + vites), yakındaki arabalar, adımlar, yüzme, şehir uğultusu, trafik, dalga, kuş / cırcır böceği / martı ----------
const SND = { on: false, ph: 0, bird: 3, gull: 8, cr: 0, sea: 0, seaT: 0, wasAir: false };
function ambOut() { if (!SND.amb) { SND.amb = AC.createGain(); SND.amb.connect(masterOut()); } return SND.amb; }
function loopNoise(type, freq, q = 0.7) { const n = AC.createBufferSource(); n.buffer = noiseBuf(); n.loop = true; n.loopEnd = 0.6; n.playbackRate.value = 0.9 + Math.random() * 0.2; const f = AC.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = AC.createGain(); g.gain.value = 0; n.connect(f).connect(g).connect(ambOut()); n.start(); return { n, f, g }; }
function engineVoice() { const o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(), ws = AC.createWaveShaper();
  /* yumuşak motor: üçgen dalga + yarım frekans sinüs (alt ton) + hafif filtreli testere, distorsiyon yok */ o1.type = 'triangle'; o2.type = 'sine'; f.type = 'lowpass'; f.Q.value = 0.7;
  const o3 = AC.createOscillator(); o3.type = 'sawtooth'; const g3 = AC.createGain(), g2 = AC.createGain(); g3.gain.value = 0.18; g2.gain.value = 0.8; o1.connect(f); o2.connect(g2).connect(f); o3.connect(g3).connect(f); f.connect(g); g.gain.value = 0; g.connect(ambOut()); o1.start(); o2.start(); o3.start();
  /* eskiden 0.6 sn'lik döngülü gürültü katmanı vardı: motorun üstünde ayrı bir 'şşş' gibi duyuluyordu, kaldırıldı */ return { o1, o2, o3, f, g, rpm: 900 }; }
function setEngine(E, c, load, vol, dt) { const t = AC.currentTime, SP = CAR_SPECS[c?.ty] || CAR_SPECS.sedan, moto = !!SP.moto, st = (c?.eng || 0);
  let rpm = 850; if (c) { const r = Math.min(1.1, Math.abs(c.v) / Math.max(8, SP.vmax)), gs = 4.6, gp = Math.min(gs, r * gs), gi = Math.min(4, Math.floor(gp)), fr = gp - gi;
    rpm = Math.abs(c.v) < 0.6 ? 850 + Math.max(0, load) * 2600 : (gi === 0 ? 900 : 2300) + fr * (gi === 0 ? 4300 : 3200) + Math.max(0, load) * 400; if (c.v < -0.3) rpm = 1200 + Math.abs(c.v) * 280; }
  rpm = Math.min(6200, rpm); E.rpm += (rpm - E.rpm) * Math.min(1, dt * (rpm > E.rpm ? 6 : 4)); const f0 = Math.max(32, E.rpm / 60 * (moto ? 1.5 : 2) * (SP.h > 2.2 ? 0.7 : 1)), L = Math.max(0, load);
  E.o1.frequency.setTargetAtTime(f0, t, 0.06); E.o2.frequency.setTargetAtTime(f0 * 0.5, t, 0.06); E.o3.frequency.setTargetAtTime(f0 * 1.005, t, 0.06); E.f.frequency.setTargetAtTime(Math.min(1400, 220 + L * 520 + E.rpm * 0.09 + st * 90), t, 0.08);
  E.g.gain.setTargetAtTime(vol * (0.05 + 0.035 * L + 0.008 * st) * (moto ? 1.1 : 1), t, 0.12); }
function thump(v, f = 160) { const ac = audio(); if (!ac || v < 0.01 || !sGate('th' + f, 70)) return; const t = ac.currentTime, n = ac.createBufferSource(); n.buffer = noiseBuf(); const fl = ac.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = f * 2; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.5, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14); n.connect(fl).connect(g).connect(masterOut()); n.start(t); n.stop(t + 0.16);
  const o = ac.createOscillator(); o.frequency.setValueAtTime(f * 0.6, t); o.frequency.exponentialRampToValueAtTime(f * 0.3, t + 0.1); const og = ac.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(v * 0.4, t + 0.005); og.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(og).connect(masterOut()); o.start(t); o.stop(t + 0.13); }
function stepSnd(type, v) { const ac = AC, t = ac.currentTime, n = ac.createBufferSource(); n.buffer = noiseBuf(); n.playbackRate.value = 0.8 + Math.random() * 0.5; const f = ac.createBiquadFilter(), g = ac.createGain();
  if (type === 'su') { f.type = 'highpass'; f.frequency.value = 900; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 0.7, t + 0.05); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); n.connect(f).connect(g).connect(ambOut()); n.start(t, Math.random() * 0.2); n.stop(t + 0.4); return; }
  f.type = 'bandpass'; f.frequency.value = type === 'cim' ? 900 + Math.random() * 300 : 420 + Math.random() * 160; f.Q.value = type === 'cim' ? 0.6 : 1.4; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + (type === 'cim' ? 0.09 : 0.06)); n.connect(f).connect(g).connect(ambOut()); n.start(t, Math.random() * 0.5); n.stop(t + 0.1); }
function birdSnd(v) { const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(), n = 2 + (Math.random() * 4 | 0), b = 2600 + Math.random() * 1800; o.type = 'sine'; g.gain.value = 0;
  for (let i = 0; i < n; i++) { const s = t + i * (0.09 + Math.random() * 0.06); o.frequency.setValueAtTime(b * (0.9 + Math.random() * 0.2), s); o.frequency.exponentialRampToValueAtTime(b * (1.2 + Math.random() * 0.4), s + 0.06); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + 0.015); g.gain.linearRampToValueAtTime(0, s + 0.07); }
  o.connect(g).connect(ambOut()); o.start(t); o.stop(t + n * 0.16 + 0.1); }
function gullSnd(v) { const t = AC.currentTime, o = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain(); o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 3; g.gain.value = 0;
  for (let i = 0; i < 3; i++) { const s = t + i * 0.32; o.frequency.setValueAtTime(1500, s); o.frequency.exponentialRampToValueAtTime(820, s + 0.25); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + 0.04); g.gain.linearRampToValueAtTime(0, s + 0.26); }
  o.connect(f).connect(g).connect(ambOut()); o.start(t); o.stop(t + 1.1); }
function sndInit() { if (SND.on || !audio() || AC.state !== 'running') return; SND.on = true;
  SND.city = loopNoise('lowpass', 320); SND.traf = loopNoise('lowpass', 160, 1.5); SND.wave = loopNoise('lowpass', 650); SND.wind = loopNoise('bandpass', 500, 0.5);
  /* gece cırcır böceği sesi (4400 Hz sürekli titreşim) çalar saat gibi ötüyordu: kaldırıldı */ SND.eng = engineVoice(); SND.eng2 = engineVoice(); }
function seaNear() { let n = 0; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; for (const r of [25, 70]) if (blocked(me.x + Math.sin(a) * r, me.z + Math.cos(a) * r) >= 2) n += r === 25 ? 1 : 0.5; } return Math.min(1, n / 5); }
function stepSound(dt) { if (!started) return; if (!SND.on) { sndInit(); if (!SND.on) return; }
  const t = AC.currentTime, k = (x, v, tc = 0.25) => x.gain.setTargetAtTime(v, t, tc), live = !paused && !document.hidden && !me.dead, A = live ? SET.amb / 100 : 0, out = !INT, day = TOD.day, night = TOD.night;
  k(SND.amb, A, 0.15);
  // motor: kendi arabam + en yakın başka araç
  const c = me.car && !me.car.wreck && !me.car.sunk ? me.car : null; setEngine(SND.eng, c || { ty: 'sedan', v: 0 }, c ? (c.fuel > 0 ? c.thrIn || 0 : -1) : 0, c ? 1 : 0, dt);
  let nb = null, nd = 45; if (out) { for (const q of traffic) { if (!q.vis || q === c || q.drvDead) continue; const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < nd) { nd = d; nb = q; } } for (const q of cars) { if (!q || !q.vis || !q.driver || q === c) continue; const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < nd) { nd = d; nb = q; } } }
  setEngine(SND.eng2, nb || { ty: 'sedan', v: 0 }, nb ? Math.min(1, 0.25 + Math.abs(nb.v) / 12) : 0, nb && !c ? 0.7 / (1 + nd / 7) : 0, dt); // arabadayken yakındaki aracın motoru ikinci bir uğultu gibi üst üste biniyordu
  // şehir + trafik uğultusu, rüzgâr (arabada hızla)
  let tr = 0; if (out) for (const q of traffic) { if (!q.vis) continue; const d = Math.hypot(q.x - me.x, q.z - me.z); if (d < 160) tr += Math.min(1, Math.abs(q.v) / 12) / (1 + d / 25); }
  k(SND.city.g, out ? 0.05 * (0.55 + 0.45 * day) : 0.012); k(SND.traf.g, out ? Math.min(0.09, tr * 0.03) : 0); k(SND.wind.g, c ? Math.min(0.06, Math.abs(c.v) * Math.abs(c.v) / 6000) : 0, 0.1);
  // deniz: yakında su varsa dalga sesi (yavaş dalgalanır) + bazen martı
  SND.seaT -= dt; if (SND.seaT <= 0) { SND.seaT = 1; SND.sea = out ? seaNear() : 0; } const sw = SND.sea * (0.55 + 0.45 * Math.sin(t * 0.85) * Math.sin(t * 0.31 + 1)); k(SND.wave.g, 0.11 * sw, 0.4);
  // kuşlar gündüz, cırcır böceği gece
  SND.bird -= dt; if (SND.bird <= 0) { SND.bird = 2.5 + Math.random() * 7; if (live && out && day > 0.5 && !c) birdSnd(0.02 + Math.random() * 0.03); }
  SND.gull -= dt; if (SND.gull <= 0) { SND.gull = 6 + Math.random() * 12; if (live && out && SND.sea > 0.2 && day > 0.5) gullSnd(0.025 * SND.sea); }
  
  // adımlar: yürüme döngüsünün her yarısında bir adım; suda kulaç sesi; yere düşüşte tok ses
  if (live && !me.car && !me.ride) { const ph = me.phase || 0, h = Math.floor(ph / Math.PI); const gy = INT ? INT.y : groundH(me.x, me.z, me.y), air = me.y > gy + 0.25;
    if (h !== SND.ph && me.moving && !air) { const run = me.moving > 5; if (me.swim) { if (h % 2 === 0) stepSnd('su', run ? 0.12 : 0.08); } else stepSnd(INT || !onGrassish() ? 'tas' : 'cim', run ? 0.16 : 0.09); }
    SND.ph = h; if (SND.wasAir && !air && !me.swim) thump(0.35, 120); SND.wasAir = air; } }
function onGrassish() { const r = nearRoad(me.x, me.z, 24); return !r || r.d > 5; }
function click(f = 2400, d = 0.03, v = 0.25, at = 0) { const ac = audio(); if (!ac || !sGate('c' + f, 45)) return; const t = ac.currentTime + at, fr = Math.max(90, Math.min(1800, f)), dd = Math.max(0.045, d), vv = Math.min(0.12, v * 0.4);
  const o = ac.createOscillator(); o.type = fr < 400 ? 'triangle' : 'sine'; o.frequency.setValueAtTime(fr, t); o.frequency.exponentialRampToValueAtTime(fr * 0.82, t + dd); const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vv, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0005, t + dd);
  o.connect(g).connect(masterOut()); o.start(t); o.stop(t + dd + 0.02); vox(o, dd + at); }
// ışın testi: oyuncular, arabalar, duvarlar, zemin
function rayHit(x, z, dx, dz, maxD) { nearSegs(x + dx * maxD / 2, z + dz * maxD / 2, maxD / 2 + 2, _segs); let best = maxD, nx = 0, nz = 0;
  for (const s of _segs) { const ex = s[2] - s[0], ez = s[3] - s[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue; const t = ((s[0] - x) * ez - (s[1] - z) * ex) / den, u = ((s[0] - x) * dz - (s[1] - z) * dx) / den;
    if (t > 0 && t < best && u >= 0 && u <= 1) { best = t; const L = Math.hypot(ex, ez) || 1; nx = -ez / L; nz = ex / L; if (nx * dx + nz * dz > 0) { nx = -nx; nz = -nz; } } } return { t: best, nx, nz }; }
function traceShot(o, d, range) {
  let best = { t: range, kind: 'none' };
  if (d.y < -1e-4) { const t = -o.y / d.y; if (t < best.t) best = { t, kind: 'ground' }; }
  const hl = Math.hypot(d.x, d.z); if (hl > 1e-4) { const step = Math.min(range * hl, 160); const r = rayHit(o.x, o.z, d.x / hl, d.z / hl, step); const t = r.t / hl; if (t < best.t && o.y + d.y * t < 40) best = { t, kind: 'wall', nx: r.nx, nz: r.nz }; }
  for (const c of cars.concat(traffic)) { if (!c || !c.vis || c === me.car) continue; const S = CAR_SPECS[c.ty]; if (rayCyl(o, d, c.x, c.z, S.L / 2 + 0.3, -1, 4) === null && (o.x - c.x) ** 2 + (o.z - c.z) ** 2 > (S.L / 2 + 0.3) ** 2) continue;
    const r = carRay(c, o, d, best.t); if (r && r.t < best.t) best = r; }
  for (const q of peds) { if (q.st === 'dead' || !q.ch.visible) continue; const y = q.ch.position.y, sc = q.ch.children[0].scale.x;
    const th = raySph(o, d, q.x, y + 1.63 * sc, q.z, 0.15); if (th !== null && th < best.t) best = { t: th, kind: 'npc', ped: q, hs: true };
    const tb = rayCyl(o, d, q.x, q.z, 0.28, y, y + 1.48 * sc); if (tb !== null && tb < best.t) best = { t: tb, kind: 'npc', ped: q, hs: false }; }
  for (const [id, ot] of Object.entries(net.others)) { if (ot.target.car != null || ot.target.rd != null || ot.target.d) continue; const px = ot.x, py = ot.y, pz = ot.z;
    const th = raySph(o, d, px, py + 1.63, pz, 0.17); if (th !== null && th < best.t) best = { t: th, kind: 'player', id, hs: true };
    const tb = rayCyl(o, d, px, pz, 0.3, py, py + 1.5); if (tb !== null && tb < best.t) best = { t: tb, kind: 'player', id, hs: false }; }
  best.p = o.clone().addScaledVector(d, best.t); return best; }
// araba isabet modeli (araba yerel uzayında): gövde ve tavan mermiyi durdurur, sağlam cam kırılır ve mermi geçer, içerideki şoför vurulabilir
const _lo = new THREE.Vector3(), _ld = new THREE.Vector3();
function carRay(c, o, d, maxT) { const S = CAR_SPECS[c.ty], G = CARG[c.ty], cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), ox = o.x - c.x, oz = o.z - c.z;
  _lo.set(ox * cs - oz * sn, o.y - (c.gy || 0), ox * sn + oz * cs); _ld.set(d.x * cs - d.z * sn, d.y, d.x * sn + d.z * cs);
  const hits = [];
  // gövde kutusu
  { let t0 = 0, t1 = maxT; const lo = [-S.W / 2, 0.15, S.r], hi = [S.W / 2, S.belt, S.f], O = [_lo.x, _lo.y, _lo.z], D = [_ld.x, _ld.y, _ld.z]; let ok = true;
    for (let k = 0; k < 3; k++) { if (Math.abs(D[k]) < 1e-9) { if (O[k] < lo[k] || O[k] > hi[k]) { ok = false; break; } continue; } let a = (lo[k] - O[k]) / D[k], b = (hi[k] - O[k]) / D[k]; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 > t1) { ok = false; break; } }
    if (ok && t0 > 0) hits.push([t0, 'body']); }
  // tavan
  if (!S.moto && Math.abs(_ld.y) > 1e-6) { const t = (S.h - _lo.y) / _ld.y, z = _lo.z + _ld.z * t, x = _lo.x + _ld.x * t; if (t > 0 && z < S.zB && z > S.zC && Math.abs(x) < S.W / 2 - 0.1) hits.push([t, 'body']); }
  // ön ve arka cam (eğimli düzlem), yan camlar
  const gh = G.gh, gb = G.gb; const slant = (z1, y1, z2, y2, q) => { const ez = z2 - z1, ey = y2 - y1, den = _ld.z * ey - _ld.y * ez; if (Math.abs(den) < 1e-9) return; const t = ((z1 - _lo.z) * ey - (y1 - _lo.y) * ez) / den, u = ((z1 - _lo.z) * _ld.y - (y1 - _lo.y) * _ld.z) / den; const x = _lo.x + _ld.x * t; if (t > 0 && u >= 0 && u <= 1 && Math.abs(x) < S.W / 2 - 0.12) hits.push([t, 'g', q]); };
  if (!S.moto) { slant(S.zA, gb, S.zB, gh, 0); slant(S.zC, gh, S.zD, gb, 1); }
  if (!S.moto) for (const [sx, q] of [[1, 2], [-1, 3]]) { if (Math.abs(_ld.x) < 1e-9) continue; const t = (sx * (S.W / 2 - 0.11) - _lo.x) / _ld.x; if (t <= 0) continue; const y = _lo.y + _ld.y * t, z = _lo.z + _ld.z * t; if (y < gb || y > gh) continue;
    const f = (y - gb) / (gh - gb), zf = S.zA + (S.zB - S.zA) * f, zr = S.zD + (S.zC - S.zD) * f; if (z < zf && z > zr) hits.push([t, 'g', q]); }
  // şoför
  if (c.npc || c.drvDead || (c.driver && c !== me.car)) { const dv = G.drv; const hx = dv[0] - _lo.x, hy = dv[1] - _lo.y, hz = dv[2] - _lo.z; const b = hx * _ld.x + hy * _ld.y + hz * _ld.z, cc = hx * hx + hy * hy + hz * hz - 0.13 * 0.13, D = b * b - cc; if (D > 0 && b - Math.sqrt(D) > 0) hits.push([b - Math.sqrt(D), 'drv', 1]);
    const tx = dv[0] - _lo.x, ty = dv[1] - 0.4 - _lo.y, tz = dv[2] - _lo.z; const b2 = tx * _ld.x + ty * _ld.y + tz * _ld.z, c2 = tx * tx + ty * ty + tz * tz - 0.24 * 0.24, D2 = b2 * b2 - c2; if (D2 > 0 && b2 - Math.sqrt(D2) > 0) hits.push([b2 - Math.sqrt(D2), 'drv', 0]); }
  // lastikler (gövdeyle çakışınca lastik öncelikli)
  if (!c.wreck) { const W = c.mesh.userData.wheels, wr = (S.wR || 0.34) + 0.03; for (let q = 0; q < 4; q++) { if (S.moto && (q & 1)) continue; const p = W[q].position, hx = p.x - _lo.x, hy = p.y - _lo.y, hz = p.z - _lo.z, b = hx * _ld.x + hy * _ld.y + hz * _ld.z, D = b * b - (hx * hx + hy * hy + hz * hz - wr * wr); if (D > 0 && b - Math.sqrt(D) > 0) hits.push([b - Math.sqrt(D) - 0.3, 't', q, b - Math.sqrt(D)]); } }
  hits.sort((a, b) => a[0] - b[0]); const broke = [];
  for (const h of hits) { if (h[0] > maxT) break;
    if (h[1] === 'g') { if ((c.gb || 0) & (1 << h[2])) continue; broke.push(h); continue; }
    if (h[1] === 'drv') { if (c.drvDead && !c.npc) continue; return { t: h[0], kind: 'driver', car: c, hs: !!h[2], broke }; }
    if (h[1] === 't') { if (h[3] > maxT) continue; return { t: h[3], kind: (c.tb || 0) & (1 << h[2]) ? 'car' : 'tyre', car: c, q: h[2], broke }; }
    return { t: h[0], kind: 'car', car: c, broke, lp: [_lo.x + _ld.x * h[0], _lo.y + _ld.y * h[0], _lo.z + _ld.z * h[0]] }; }
  if (broke.length) return { t: broke[0][0], kind: 'glass', car: c, q: broke[0][2], broke, pass: true };
  return null; }
function breakGlass(c, q, p) { if ((c.gb || 0) & (1 << q)) return; c.gb = (c.gb || 0) | (1 << q); if (net.mode !== 'solo') net.send({ t: 'gl', tr: c.traffic ? 1 : 0, i: c.traffic ? c.sl : c.id, q }); puff(p.x, p.y, p.z, FX.glass, 14, 0.09, 3.2, 0.7); glassSound(); }
function glassSound() { const ac = audio(); if (!ac || !sGate('glass', 150)) return; const t = ac.currentTime; const n = ac.createBufferSource(); n.buffer = noiseBuf(); const f = ac.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3500; const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.35, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35); n.connect(f).connect(g).connect(masterOut()); n.start(t); n.stop(t + 0.4);
  for (let k = 0; k < 4; k++) { const o = ac.createOscillator(); o.frequency.value = 3000 + Math.random() * 4000; const og = ac.createGain(); const tt = t + Math.random() * 0.15; og.gain.setValueAtTime(0.0001, tt); og.gain.linearRampToValueAtTime(0.05, tt + 0.005); og.gain.exponentialRampToValueAtTime(0.001, tt + 0.08); o.connect(og).connect(masterOut()); o.start(tt); o.stop(tt + 0.1); } }
function rayCyl(o, d, cx, cz, r, y0, y1) { const ox = o.x - cx, oz = o.z - cz, a = d.x * d.x + d.z * d.z; if (a < 1e-8) return null; const b = 2 * (ox * d.x + oz * d.z), c = ox * ox + oz * oz - r * r, D = b * b - 4 * a * c; if (D < 0) return null;
  const t = (-b - Math.sqrt(D)) / (2 * a); if (t < 0) return null; const y = o.y + d.y * t; return y >= y0 && y <= y1 ? t : null; }
function raySph(o, d, cx, cy, cz, r) { const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz; const b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, D = b * b - c; if (D < 0) return null; const t = -b - Math.sqrt(D); return t > 0 ? t : null; }
// ateş
const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _mz = new THREE.Vector3();
function muzzlePos(out) { const w = gun.w; if (fps || gun.scoped) { VM[w].updateMatrixWorld(true); camera.updateMatrixWorld(); return out.set(0, 0.06, -MUZZLE[w]).applyMatrix4(VM[w].matrixWorld).applyMatrix4(camera.matrixWorld); } const g = mesh.userData.guns?.[w]; if (!g) return out.copy(camera.position); g.updateMatrixWorld(true); return out.set(0, 0.07, MUZZLE[w]).applyMatrix4(g.matrixWorld); }
// yayılma: duruş + hareket + art arda atış (bloom); nişan alınca (ADS) azalır
function curSpread() { const W = WEPS[gun.w]; if (!W) return 0; const air = me.y > floorY() + 0.08; let sp = air ? W.spRun * 1.4 : me.moving ? (me.moving > 5 ? W.spRun : W.spMove) : W.sp;
  if (gun.w === 2 && gun.scoped) sp = me.moving || air ? W.spMove * 0.6 : W.spScope; else if (gun.ads) sp *= me.moving ? 0.55 : 0.35; return sp + gun.bloom * (gun.ads ? 0.6 : 1); }
// PUBG tarzı geri tepme: AK yukarı tırmanır, 8. mermiden sonra yana kayar; bırakınca kısmen toparlanır
const AK_PAT = [1, 1.1, 1.25, 1.35, 1.4, 1.35, 1.25, 1.15, 1.05, 1, 0.95, 0.9];
function addRecoil(W) { const n = gun.shots - 1, m = gun.ads || gun.scoped ? 0.72 : 1; let v = W.kv * m, hz = (Math.random() - 0.5) * 2 * W.kh * m;
  if (gun.w === 1) { v *= AK_PAT[Math.min(n, AK_PAT.length - 1)]; if (n >= 7) hz += Math.sin(n * 0.55) * W.kh * 1.6 * m; }
  gun.recP += v; gun.recY += hz; gun.recT = 0; gun.bloom = Math.min(W.bloomMax, gun.bloom + W.bloom); }
function stepRecoil(dt) { const k = Math.min(1, dt * 22); const dp = gun.recP * k, dy = gun.recY * k; gun.recP -= dp; gun.recY -= dy; me.pitch = Math.min(1.2, me.pitch + dp); me.yaw += dy; gun.recAcc += dp;
  gun.recT += dt; if (gun.recT > 0.14 && gun.recAcc > 0) { const r = Math.min(gun.recAcc, gun.recAcc * dt * 5 + dt * 0.01); me.pitch -= r * 0.65; gun.recAcc -= r; }
  gun.bloom = Math.max(0, gun.bloom - dt * (gun.fire ? 0.01 : 0.08)); }
// ekran ışını (kameradan, görüntü uzayında) → düz fizik dünyası: her noktada y -= terrH - odak. Kısa parçalarla izlenir.
const _tbA = new THREE.Vector3(), _tbB = new THREE.Vector3();
function traceBent(o, d, range) { if (!TERR.H || INT) return traceShot(o, d, range); const F = terrFocus();
  const ph = (t, out) => { out.copy(o).addScaledVector(d, t); out.y -= terrH(out.x, out.z) - F; return out; };
  ph(0, _tbA); let t0 = 0;
  while (t0 < range - 1e-3) { const t1 = Math.min(range, t0 + (t0 < 60 ? 6 : t0 < 160 ? 15 : 40)); ph(t1, _tbB); const sd = _tbB.clone().sub(_tbA), len = sd.length(); sd.multiplyScalar(1 / len);
    const h = traceShot(_tbA, sd, len); if (h.kind !== 'none') { h.so = _tbA.clone(); h.sd = sd; return h; } _tbA.copy(_tbB); t0 = t1; }
  const h = { t: range, kind: 'none', p: _tbA.clone() }; return h; }
function shoot() {
  const W = WEPS[gun.w], am = gun.ammo[gun.w]; if (gun.rel > 0 || gun.cd > 0) return; if (am[0] <= 0) { click(900, 0.05, 0.2); gun.cd = 0.25; if (am[1] > 0) startReload(); return; }
  am[0]--; gun.cd = W.rate; gun.shots++;
  camera.updateMatrixWorld(); camera.getWorldPosition(_o); camera.getWorldDirection(_d);
  let sp = curSpread();
  _d.x += (Math.random() - 0.5) * 2 * sp; _d.y += (Math.random() - 0.5) * 2 * sp; _d.z += (Math.random() - 0.5) * 2 * sp; _d.normalize();
  // arazi: ekranda gördüğün ışın düz fizik dünyasında eğri; parça parça izle ki mermi tam artıya gitsin
  let h = traceBent(_o, _d, W.range); const so = h.so || _o, sd = h.sd || _d; if (h.sd) _d.copy(h.sd);
  muzzlePos(_mz);
  for (let k = 0; k < 4 && h.broke; k++) { for (const b of h.broke) if (b[0] <= h.t + 1e-4) breakGlass(b.car || h.car || null, b[2], so.clone().addScaledVector(sd, b[0])); if (!h.pass) break; const t0 = h.t + 0.01; const o2 = so.clone().addScaledVector(sd, t0); const h2 = traceShot(o2, sd, W.range - t0); h2.t += t0; h = h2; }
  if (h.kind === 'npc') { const dmg = W.dmg * (h.hs ? W.hs : 1); if (net.mode === 'client') { net.send({ t: 'ph', id: h.ped.id, d: Math.round(dmg), dx: +_d.x.toFixed(2), dz: +_d.z.toFixed(2), hs: h.hs ? 1 : 0 }); h.ped.flinch = 0.25; } else hurtPed(h.ped, dmg, _d.x, _d.z, h.hs); hitMarker(h.hs); }
  else if (h.kind === 'driver') { const c = h.car; if (c.npc || (!c.driver)) { c.npc = false; c.drvDead = true; hitMarker(h.hs); panicPeds(c.x, c.z, 40); if (net.mode !== 'solo') net.send({ t: 'dk', tr: c.traffic ? 1 : 0, i: c.traffic ? c.sl : c.id }); } }
  else if (h.kind === 'tyre') { burstTyre(h.car, h.q); damageCar(h.car, 2); } else if (h.kind === 'car') { damageCar(h.car, W.dmg * 0.1); partShot(h.car, h.lp, W.dmg); }
  panicPeds(me.x, me.z, 40);
  tracer(_mz.clone(), h.p.clone()); flashAt(_mz); gunSound(gun.w, 1); gun.flash = 0.05;
  impact(h); gun.kickP += W.kick; addRecoil(W);
  if (h.kind === 'player') { const dmg = Math.round(W.dmg * (h.hs ? W.hs : 1)); net.send({ t: 'hit', to: h.id, dmg, hs: h.hs ? 1 : 0, w: gun.w }); hitMarker(h.hs); }
  net.send({ t: 'sh', id: net.myId, w: gun.w, a: [+_mz.x.toFixed(2), +_mz.y.toFixed(2), +_mz.z.toFixed(2)], b: [+h.p.x.toFixed(2), +h.p.y.toFixed(2), +h.p.z.toFixed(2)], k: h.kind, n: h.nx != null ? [+h.nx.toFixed(2), +h.nz.toFixed(2)] : null });
  if (gun.w === 2 && gun.scoped) { setScope(false); gun.rescope = 1; }
  if (am[0] === 0 && am[1] > 0) setTimeout(startReload, 250);
  updateAmmo(); }
const flashSpr = new THREE.Sprite(FX.flash); flashSpr.visible = false; flashSpr.scale.setScalar(0.45); scene.add(flashSpr);
function flashAt(p) { flashSpr.position.copy(p); flashSpr.visible = true; flashSpr.material.rotation = Math.random() * 6; }
function impact(h) { const p = h.p; if (h.kind === 'wall') { puff(p.x, p.y, p.z, FX.dust, 4, 0.4, 1.2, 0.6); puff(p.x, p.y, p.z, FX.spark, 3, 0.12, 3, 0.25, true); bulletHole(p, h.nx, h.nz); }
  else if (h.kind === 'ground') puff(p.x, p.y + 0.05, p.z, FX.dust, 4, 0.45, 1.2, 0.7);
  else if (h.kind === 'car') puff(p.x, p.y, p.z, FX.spark, 6, 0.14, 3.5, 0.3, true);
  else if (h.kind === 'tyre') { puff(p.x, p.y, p.z, FX.smokeD, 4, 0.35, 1.5, 0.5); puff(p.x, p.y, p.z, FX.spark, 3, 0.1, 3, 0.2, true); }
  else if (h.kind === 'player' || h.kind === 'npc' || h.kind === 'driver') { puff(p.x, p.y, p.z, FX.blood, 9, 0.3, 2.2, 0.6); puff(p.x, p.y, p.z, FX.blood, 4, 0.12, 4, 0.35); } }
function startReload() { const W = WEPS[gun.w]; if (!W) return; const am = gun.ammo[gun.w]; if (gun.rel > 0 || am[0] >= W.mag || am[1] <= 0) return; gun.rel = W.reload; gun.relW = gun.w; setScope(false); click(1500, 0.04, 0.2, 0.1); click(1100, 0.05, 0.25, W.reload * 0.6); click(1900, 0.04, 0.25, W.reload - 0.15); updateAmmo(); }
function setWeapon(w) { if (me.car || me.ride || me.dead) return; if (w && BB.h === bbMyId()) { toast('Önce topu at 🏀', 900); return; } if (w && w !== gun.w && !ownsGun(w)) { toast('🔫 ' + WEPS[w].name + ' yok. Sanayideki silah dükkanından satın al', 2200); return; } if (w === gun.w) w = 0; gun.wantScope = false; gun.ads = false; gun.bloom = 0; gun.w = w; gun.rel = 0; gun.cd = 0.35; gun.shots = 0; setScope(false); showGun(mesh, w); for (const k of [1, 2, 3]) VM[k].visible = false; click(700, 0.05, 0.15);
  $('cross').classList.toggle('hidden', !(fps || w)); $('ammo').classList.toggle('hidden', !w); $('tScope') && $('tScope').classList.toggle('hidden', !w); $('tFire') && ($('tFire').textContent = w ? 'Ateş' : 'Yumruk'); $('tReload') && $('tReload').classList.toggle('hidden', !w); $('tHol') && $('tHol').classList.toggle('hidden', !w);
  if ($('tWep')) $('tWep').textContent = w ? WEPS[w].name.replace('Desert Eagle', 'DEAGLE') : 'Silah'; if (w) toast(WEPS[w].name + (IS_TOUCH ? '' : ' · Sol tık ateş · R şarjör' + (w === 2 ? ' · Sağ tık dürbün' : '')), 1800); updateAmmo(); }
function baseFov() { return camera.aspect < 1 ? 82 : SET.fov; }
function setScope(on) { if (on && (!gun.w || gun.rel > 0 || me.car || me.ride)) return; if (gun.w !== 2) { gun.ads = on; gun.scoped = false; $('scope').classList.add('hidden'); gun.fovT = on ? baseFov() * 0.72 : baseFov(); return; }
  gun.ads = false; gun.scoped = on; $('scope').classList.toggle('hidden', !on); camera.fov = gun.fovT = on ? 16 : baseFov(); camera.updateProjectionMatrix(); }
function updateAmmo() { const e = $('ammo'); if (!gun.w) return; const am = gun.ammo[gun.w]; e.innerHTML = gun.rel > 0 ? `<small>${WEPS[gun.w].name}</small><br>ŞARJÖR…` : `<small>${WEPS[gun.w].name}</small><br><b>${am[0]}</b> / ${am[1]}`; }
function updateHp() { $('hpbar').style.width = Math.max(0, me.hp) + '%'; $('hpbar').style.background = me.hp > 50 ? '#4caf50' : me.hp > 25 ? '#ffb300' : '#e53935'; $('hpv').textContent = Math.max(0, me.hp); }
function hitMarker(hs) { const h = $('hitm'); h.classList.remove('hidden'); h.classList.toggle('hs', !!hs); gun.hitT = 0.18; click(hs ? 3200 : 2600, 0.03, 0.12); }
function killFeed(t) { const k = $('kills'); const d = document.createElement('div'); d.innerHTML = t; k.prepend(d); setTimeout(() => d.remove(), 6000); while (k.children.length > 5) k.lastChild.remove(); }
const SPAWNS = ['perla', 'sezen', 'marmara', 'bizimkent', 'migros', 'yasam', 'akm'];
function die(by) { me.dead = true; if (me.ride) leaveRide(); gun.fire = false; setScope(false); if (me.car) toggleCar(); fallPose(mesh, true); $('dead').classList.remove('hidden'); $('deadby').textContent = by ? by + ' seni vurdu' : ''; }
function respawn() { me.dead = false; me.hp = 100; updateHp(); { const N = needs(); N.f = Math.max(N.f, 50); N.e = Math.max(N.e, 50); } fallPose(mesh, false); $('dead').classList.add('hidden'); const HM = ECO.home && HOUSES.find(H => H.id === ECO.home && myHome(H)); if (HM) { teleport(HM.x + HM.nx * 1.5, HM.z + HM.nz * 1.5); toast('🏠 Evinin önünde uyandın', 2200); updateAmmo(); return; } const id = SPAWNS[Math.floor(Math.random() * SPAWNS.length)]; const [x, z] = LM[id] || LM.perla; teleport(x + (Math.random() - 0.5) * 20, z + 35); updateAmmo(); }
// ağ olayları (host ve istemci ortak)
const HP = {}; // host: oyuncu canları
function netEvent(m) {
  if (m.t === 'sh') { if (m.id === net.myId) return; const a = new THREE.Vector3(...m.a), b = new THREE.Vector3(...m.b); tracer(a, b); const d = a.distanceTo(camera.position); gunSound(m.w, Math.min(1, 25 / (d + 5)) * (m.w === 2 ? 1.2 : 1)); impact({ kind: m.k, p: b, nx: m.n?.[0], nz: m.n?.[1] }); const o = net.others[m.id]; if (o) { flashSpr.position.copy(a); flashSpr.visible = true; gun.flash = 0.05; } }
  else if (m.t === 'hp') { if (m.id === net.myId) { const was = me.hp; me.hp = m.hp; updateHp(); if (m.hp < was) { $('dmg').style.opacity = 0.6; setTimeout(() => $('dmg').style.opacity = 0, 180); } if (m.hp > 0 && me.dead) respawn(); } }
  else if (m.t === 'kill') { killFeed(`<b>${m.k}</b> ${['', '🔫 AK', '🎯 AWP', '🔫 DEAGLE', '', '', '', '', '', '🚗 EZDİ', '💥', '🚑', '🌊', 'yumruk'][m.w] || ''}${m.hs ? ' 💀' : ''} <b>${m.v}</b>`); if (m.id === net.myId) { die(m.kid === m.id ? '' : m.k); if (m.kid === m.id) $('deadby').textContent = m.w === 10 ? '💥 Patlamada öldün' : m.w === 12 ? '🌊 Boğuldun' : '🚑 Kazada öldün'; } if (m.kid === net.myId && m.id !== m.kid) { toast('Vurdun: ' + m.v + ' (+1 leş)', 2000); me.kills = (me.kills || 0) + 1; } }
}
function hostHit(from, m) { // sadece host
  const to = m.to; if (HP[to] === undefined) HP[to] = 100; if (HP[to] <= 0) return;
  HP[to] = Math.min(100, Math.max(0, HP[to] - Math.min(200, m.dmg | 0))); const hpm = { t: 'hp', id: to, hp: HP[to] }; net.broadcast(hpm); netEvent(hpm);
  if (HP[to] <= 0) { const nm = id => id === net.myId ? me.name : (net.others[id]?.name || '?'); const km = { t: 'kill', id: to, kid: from, k: nm(from), v: nm(to), w: m.w, hs: m.hs }; net.broadcast(km); netEvent(km);
    setTimeout(() => { HP[to] = 100; const r = { t: 'hp', id: to, hp: 100 }; net.broadcast(r); netEvent(r); }, 4000); } }
function updateWeapons(dt) {
  gun.cd -= dt; stepFx(dt); stepRecoil(dt); updateCross(dt);
  if (!gun.scoped) gun.fovT = baseFov() * (gun.ads && gun.w && !me.car && !me.ride ? 0.72 : 1);
  if (!gun.scoped && Math.abs(camera.fov - gun.fovT) > 0.05) { camera.fov += (gun.fovT - camera.fov) * Math.min(1, dt * 14); camera.updateProjectionMatrix(); } if (gun.flash > 0) { gun.flash -= dt; if (gun.flash <= 0) flashSpr.visible = false; }
  if (gun.hitT > 0) { gun.hitT -= dt; if (gun.hitT <= 0) $('hitm').classList.add('hidden'); }
  if (gun.rel > 0) { gun.rel -= dt; if (gun.rel <= 0) { const W = WEPS[gun.relW], am = gun.ammo[gun.relW]; const need = W.mag - am[0], take = Math.min(need, am[1]); am[0] += take; am[1] -= take; gun.rel = 0; } updateAmmo(); }
  if (gun.rescope && gun.cd <= 0 && gun.rel <= 0) { gun.rescope = 0; if (gun.wantScope) setScope(true); }
  const armed = gun.w && !me.car && !me.ride && !me.dead && !uiBlock();
  const want = gun.fire || gun.press; gun.press = false;
  PUN.cd -= dt; if (!gun.w && want && !me.car && !me.ride && !me.dead && !me.swim && !uiBlock() && !BBC.on) { punch(); gun.fire = false; }
  if (armed && want) { if (gun.cd <= 0 && gun.rel <= 0) { shoot(); if (!WEPS[gun.w].auto) gun.fire = false; } else if (!WEPS[gun.w].auto && !gun.fire) gun.press = gun.cd < 0.12; } else if (!gun.fire) gun.shots = 0;
  // geri tepme toparlanması
  const kp = Math.min(gun.kickP, 0.4); gun.kickP = Math.max(0, gun.kickP - dt * (0.3 + gun.kickP * 9));
  // görünüm modeli
  const fpv = !!(armed && fps && !gun.scoped && !me.car && !me.ride); for (const k of [1, 2, 3]) VM[k].visible = fpv && +k === gun.w; if (VMR && !fpv) VMR.sc.visible = false; VMON = fpv; if (VMPASS) VMPASS.enabled = fpv; if (fpv) syncVm();
  if (fpv) { const v = VM[gun.w]; gun.bob += dt * (me.moving ? me.moving * 1.6 : 1); const bob = (me.moving ? 0.012 : 0.003) * (gun.ads ? 0.3 : 1); gun.adsK = (gun.adsK || 0) + ((gun.ads ? 1 : 0) - (gun.adsK || 0)) * Math.min(1, dt * 12);
    const ax = -VM[gun.w].userData.hip[0] * gun.adsK, ay = (VM[gun.w].userData.adsY - VM[gun.w].userData.hip[1]) * gun.adsK;
    const ru = gun.rel > 0 && gun.relW === gun.w ? 1 - gun.rel / WEPS[gun.w].reload : null; if (ru != null && gun.lastRu != null && gun.lastRu < 0.74 && ru >= 0.74) click(1800, 0.03, 0.3, 0.05); gun.lastRu = ru; poseView(gun.w, ru); vmArms(gun.w);
    /* akıcılık: fareyle dönerken silah hafif geride kalır (sway), koşarken silah yana yatırılır, ateş edince geri tepme yumuşak döner */
    const dyw = Math.atan2(Math.sin(me.yaw - (gun.lyw ?? me.yaw)), Math.cos(me.yaw - (gun.lyw ?? me.yaw))), dpt = me.pitch - (gun.lpt ?? me.pitch); gun.lyw = me.yaw; gun.lpt = me.pitch;
    const swK = Math.min(1, dt * 9), sm = gun.ads ? 0.35 : 1; gun.swX = (gun.swX || 0) + (Math.max(-0.06, Math.min(0.06, dyw * 0.9)) * sm - (gun.swX || 0)) * swK; gun.swY = (gun.swY || 0) + (Math.max(-0.05, Math.min(0.05, dpt * 0.9)) * sm - (gun.swY || 0)) * swK;
    gun.runK = (gun.runK || 0) + (((me.spS || 0) > 5 && !gun.ads && gun.cd < -0.3 ? 1 : 0) - (gun.runK || 0)) * Math.min(1, dt * 8); const rk = gun.runK;
    view.position.set(Math.sin(gun.bob) * bob + ax - gun.swX * 0.4 - rk * 0.05, -Math.abs(Math.cos(gun.bob)) * bob + ay + (ru != null ? -0.03 : 0) - gun.swY * 0.3 - rk * 0.06, kp * 0.6 - 0.09 * gun.adsK + rk * 0.03);
    view.rotation.set(kp * 1.5 + (ru != null ? -0.08 : 0) + gun.swY * 0.8 - rk * 0.25, gun.swX * 0.9 + rk * 0.55, gun.recY * 4 + gun.swX * 0.6 + rk * 0.2); }
  /* nişan: sağ tık, ateş veya son 1.6 sn içinde ateş edildiyse silah kalkar; yoksa alçak tutuş */
  gun.aimHold = Math.max(0, (gun.aimHold || 0) - dt); if (armed && (gun.fire || gun.press)) gun.aimHold = 1.6;
  gun.aimK = (gun.aimK || 0) + ((armed && (gun.ads || gun.scoped || gun.aimHold > 0 || fps) ? 1 : 0) - (gun.aimK || 0)) * Math.min(1, dt * 11);
  if (mesh) gunDraw(mesh, armed ? gun.w : 0, dt, me.pitch, gun.aimK); if (mesh && PUN.t > 0) { PUN.t -= dt; if (!gun.w) punchPose(mesh, 1 - PUN.t / 0.3); }
}
// dinamik nişangah: 4 çizgi, açıklığı gerçek yayılmayı gösterir
function updateCross(dt) { const el = $('cross'); if (!el || el.classList.contains('hidden')) return; const sp = curSpread();
  const gap = 4 + Math.tan(sp) / Math.tan(camera.fov * Math.PI / 360) * innerHeight / 2; el.style.setProperty('--g', Math.min(90, gap).toFixed(1) + 'px'); el.classList.toggle('ads', !!gun.ads && fps); }
// silah girişleri
addEventListener('mousedown', e => { if (document.pointerLockElement !== canvas || !started || uiBlock()) return; if (e.button === 0) { gun.fire = true; gun.press = true; } if (e.button === 2) { setScope(!(gun.scoped || gun.ads)); gun.wantScope = gun.scoped; } });
addEventListener('mouseup', e => { if (e.button === 0) gun.fire = false; });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !started) return; if (e.code === 'Digit1') setWeapon(1); if (e.code === 'Digit2') setWeapon(2); if (e.code === 'Digit3') setWeapon(3); if (e.code === 'Digit4' || e.code === 'KeyQ') setWeapon(0); if (e.code === 'KeyR' && !uiBlock()) startReload(); });

// ================= İŞLETMELER: para, sanayi arsaları, restoran ve fabrika =================
// Para ve işletmeler oyuncunun kendi tarayıcısında saklanır (bdz_eco). Online'da arsa sahipliğini host yönetir.
const fmtTL = n => '₺' + Math.round(n).toLocaleString('tr-TR');
const START_MONEY = 36000; // yeni hesaplar 36.000 TL ile başlar (eski hesapların parası olduğu gibi kalır)
const ECO = { money: START_MONEY, biz: {}, t: Date.now(), earned: 0 };
// ---------- hesaplar: nick + şifre, her hesabın kendi kaydı (para, işletmeler, konum) ----------
let ACC = null; // { key, name }
const accKey = n => 'bdz_acc_' + n.trim().toLocaleLowerCase('tr-TR');
// şifre düz saklanmaz: her yerde aynı sonucu veren basit karma (bu cihazdaki hesapları ayırmak için)
async function pwHash(name, pw) { const txt = 'bdz|' + name.trim().toLocaleLowerCase('tr-TR') + '|' + pw; let h1 = 0x811c9dc5, h2 = 0x1234567;
  for (let r = 0; r < 400; r++) for (let i = 0; i < txt.length; i++) { const c = txt.charCodeAt(i) + r; h1 = Math.imul(h1 ^ c, 16777619); h2 = Math.imul(h2 ^ c, 2246822519) ^ (h2 >>> 13) ^ h1; }
  return 'h' + (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0'); }
// giriş: hesap yoksa oluşturur. Eski (hesapsız) kayıt varsa ilk açılan hesaba aktarılır.
// ---------- BULUT HESAP (Supabase, tools/supabase.sql): telefon ve bilgisayarda aynı nick = aynı kayıt ----------
// anahtar herkese açık "publishable" anahtardır; tablolara doğrudan erişim kapalı, sadece acc_login/acc_save çağrılabilir
const CLOUD = { url: 'https://pklinkdqyhfupcpmtlkq.supabase.co', key: 'sb_publishable_Xf7sufto8F_ObFhAiGDYmQ_Zp77PAlG' };
async function cloudRpc(fn, body, ms = 9000, keepalive = false) { const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
  try { const r = await fetch(CLOUD.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: CLOUD.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ac.signal, keepalive }); if (!r.ok) throw new Error('bulut ' + r.status); return await r.json(); } finally { clearTimeout(t); } }
const cloudData = a => { const d = Object.assign({}, a); delete d.ph; return d; }; // şifre karması buluta gitmez
const accScore = a => [a?.eco?.xp || 0, a?.last || 0]; // iki kayıttan hangisi ileride: önce XP, eşitse en son oynanan
function accBetter(x, y) { const [p, q] = [accScore(x), accScore(y)]; return p[0] !== q[0] ? p[0] > q[0] : p[1] > q[1]; }
async function login(name, pw) { const guest = !name; if (!guest && pw.length < 3) return 'Şifre yaz (en az 3 karakter). Yeni nick ise bu şifreyle hesap açılır.';
  const key = guest ? 'bdz_guest' : accKey(name); if (guest) pw = ''; let a = null; try { a = JSON.parse(store.get(key) || 'null'); } catch (e) {}
  let isNew = false, cloud = null, push = false; const ph = guest ? '' : await pwHash(name, pw), localOk = a && (guest || a.ph === ph);
  if (!guest) { // önce bulut: hesap yoksa bu cihazdaki kayıtla açılır, varsa şifre orada kontrol edilir
    try { const r = await cloudRpc('acc_login', { p_key: key.slice(8), p_name: name, p_pw: pw, p_data: localOk ? cloudData(a) : null });
      if (r.err === 'pw') return 'Şifre yanlış: ' + name + ' hesabının şifresi bu değil';
      cloud = { key: key.slice(8), token: r.token }; const cd = r.data && r.data.eco ? r.data : null;
      if (r.new) { if (!localOk) a = null; } // bulutta yeni açıldı (bu cihazda kayıt varsa onunla)
      else if (cd && (!localOk || accBetter(cd, a))) { a = Object.assign(cd, { name: cd.name || name }); } // buluttaki daha ileride: onu al
      else if (localOk) push = true; // bu cihazdaki daha ileride: buluta gönder
      else a = null; // bulutta boş hesap, bu cihazdaki başka şifreli: sıfırdan başla
      if (a) a.ph = ph;
    } catch (e) { console.warn('bulut giriş', e); cloud = false; } } // internet yok / sunucu kapalı: eskisi gibi bu cihazda devam
  if (a && !guest && cloud === false) { if (a.ph !== ph) return 'Şifre yanlış: ' + name + ' hesabı bu cihazda başka şifreyle açılmış'; }
  else if (!a) { isNew = true; a = { name, ph, created: Date.now() }; const old = store.get('bdz_eco'); if (old && !guest && !store.get('bdz_eco_moved')) { try { a.eco = JSON.parse(old); a.pos = JSON.parse(store.get('bdz_pos') || 'null'); store.set('bdz_eco_moved', key); push = true; } catch (e) {} } }
  if (cloud === false) setTimeout(() => toast('⚠ Sunucuya bağlanılamadı: kayıt şimdilik bu cihazda tutuluyor', 4500), 2500);
  CLOUDS.c = cloud || null; CLOUDS.pw = cloud === false ? pw : null; CLOUDS.dirty = push || isNew;
  const e = a.eco && typeof a.eco.money === 'number' ? a.eco : { money: START_MONEY, biz: {}, t: Date.now(), earned: 0 }; for (const k of Object.keys(ECO)) delete ECO[k]; Object.assign(ECO, e); if (!ECO.biz) ECO.biz = {};
  if (!a.m1m) a.m1m = 1; // (test dönemindeki 1.000.000 tamamlama kaldırıldı; mevcut bakiyeler korunur)
  ECO.guns = ECO.guns || {}; if (ECO.ammo) for (const w of [1, 2, 3]) if (ECO.ammo[w]) gun.ammo[w] = ECO.ammo[w].slice();
  ACC = { key, name, a }; store.set(key, JSON.stringify(a)); return isNew ? 'new' : 'ok'; }
function saveAcc() { if (!ACC) return; const a = ACC.a; ECO.ammo = { 1: gun.ammo[1], 2: gun.ammo[2], 3: gun.ammo[3] }; a.eco = ECO; a.pos = INT ? INT.out.slice() : [me.x, me.z]; a.last = Date.now(); store.set(ACC.key, JSON.stringify(a)); CLOUDS.dirty = true; cloudSave(); }
// buluta kayıt: en fazla 20 sn'de bir (ücretsiz sunucuyu yormasın) + sayfa kapanırken/arka plana geçerken hemen
const CLOUDS = { c: null, pw: null, dirty: false, t: 0, busy: false, retry: 0 };
async function cloudSave(now) { if (!ACC || ACC.key === 'bdz_guest' || CLOUDS.busy || !CLOUDS.dirty) return; const T = performance.now(); if (!now && T - CLOUDS.t < 20000) return;
  if (!CLOUDS.c) { if (!CLOUDS.pw || T - CLOUDS.retry < 60000) return; CLOUDS.retry = T; // çevrimdışı girildiyse arada bir yeniden bağlanmayı dene
    try { const r = await cloudRpc('acc_login', { p_key: ACC.key.slice(8), p_name: ACC.name, p_pw: CLOUDS.pw, p_data: cloudData(ACC.a) }); if (r.err) { CLOUDS.pw = null; return; } CLOUDS.c = { key: ACC.key.slice(8), token: r.token }; CLOUDS.pw = null; toast('☁ Sunucuya bağlandı, kaydın eşitlendi', 2500); } catch (e) { return; } }
  CLOUDS.busy = true; CLOUDS.t = T; CLOUDS.dirty = false; const body = { p_key: CLOUDS.c.key, p_token: CLOUDS.c.token, p_data: cloudData(ACC.a) };
  try { const ok = await cloudRpc('acc_save', body, 9000, !!now && JSON.stringify(body).length < 60000); if (ok === false) { CLOUDS.c = null; toast('⚠ Oturum süresi doldu: oyunu yeniden açıp giriş yap', 4000); } }
  catch (e) { CLOUDS.dirty = true; } finally { CLOUDS.busy = false; } }
addEventListener('pagehide', () => { if (ACC) { saveAcc(); cloudSave(true); } });
document.addEventListener('visibilitychange', () => { if (document.hidden && ACC) { saveAcc(); cloudSave(true); } });
let ecoDirty = false, ecoSaveT = 0;
function saveEco(now) { ECO.t = Date.now(); saveAcc(); ecoDirty = false; }
addEventListener('pagehide', () => { if (ACC) saveEco(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && ACC) saveEco(); });
function addMoney(v, x, z, label) { ECO.money = Math.max(0, ECO.money + v); if (v > 0) ECO.earned = (ECO.earned || 0) + v; ecoDirty = true; updateMoney(v); if (x !== undefined) moneyPop(v, x, z, label); }
function spend(v) { if (ECO.money < v) { toast('Paran yetmiyor: ' + fmtTL(v) + ' lazım', 2200); return false; } ECO.money -= v; ecoDirty = true; updateMoney(-v); return true; }
function updateMoney(d) { const e = $('moneyV'); if (!e) return; e.textContent = fmtTL(ECO.money); if (d) { const m = $('money'); m.classList.remove('up', 'down'); void m.offsetWidth; m.classList.add(d > 0 ? 'up' : 'down'); } }
const pops = [];
function moneyPop(v, x, z, label) { const d = document.createElement('div'); d.className = 'mpop' + (v < 0 ? ' neg' : ''); d.textContent = (label ? label + ' ' : '') + (v > 0 ? '+' : '') + fmtTL(v); $('hud').appendChild(d); pops.push({ d, x, z, y: 2.2, t: 0 }); }
const _pv = new THREE.Vector3();
function stepPops(dt) { for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; if (p.t > 1.6) { p.d.remove(); pops.splice(i, 1); continue; }
    _pv.set(p.x, p.y + p.t * 0.8, p.z).project(camera); if (_pv.z > 1 || (p.x - me.x) ** 2 + (p.z - me.z) ** 2 > 60 * 60) { p.d.style.opacity = 0; continue; }
    p.d.style.opacity = Math.min(1, (1.6 - p.t) * 2); p.d.style.left = ((_pv.x + 1) / 2 * innerWidth) + 'px'; p.d.style.top = ((1 - _pv.y) / 2 * innerHeight) + 'px'; } }

// ---------- arsalar ----------
const PW = 36, PD = 30; // arsa: yola paralel 36 m, derinlik 30 m. Yerel +z yola bakar.
const PLOTS = PLOT_RAW.map(([x, z, yaw, L], i) => { const loc = L ?? Math.max(0.15, Math.min(1, 1 - Math.hypot(x - 1950, z + 1250) / 1900));
  return { id: i + 1, x, z, yaw, loc, price: Math.round((9000 + loc * 13000) / 500) * 500, c: Math.cos(yaw), s: Math.sin(yaw) }; });
// yerel (u: sağ, v: yola doğru) <-> dünya
const p2w = (p, u, v) => [p.x + u * p.c + v * p.s, p.z - u * p.s + v * p.c];
const w2p = (p, x, z) => { const dx = x - p.x, dz = z - p.z; return [dx * p.c - dz * p.s, dx * p.s + dz * p.c]; };
function plotAt(x, z, pad = 0) { for (const p of PLOTS) { const [u, v] = w2p(p, x, z); if (Math.abs(u) < PW / 2 + pad && Math.abs(v) < PD / 2 + pad) return p; } return null; }
const BSPEC = { rest: { W: 24, D: 16, cv: -2, h: 4.4, price: 6000, door: 3 }, fab: { W: 30, D: 22, cv: -3, h: 7.5, price: 12000, door: 6 } }; BSPEC.cafe = Object.assign({}, BSPEC.rest, { price: 4500, h: 4.2 }); BSPEC.farm = Object.assign({}, BSPEC.fab, { price: 9000, h: 1.2 });
const RL = k => k === 'rest' || k === 'cafe', FL = k => k === 'fab' || k === 'farm', KIC = { rest: '🍽️', cafe: '☕', fab: '🏭', farm: '🚜' };
const inCat = (k, I) => k === 'rest' ? !I.only : k === 'fab' ? !I.only : k === 'cafe' ? (I.only === 'cafe' || I.cafe) : (I.only === 'farm' || I.farm);
const itName = (k, I) => (k === 'farm' && I.nf) || I.n;
const stars = l => { const n = Math.max(1, Math.min(5, Math.round(l * 5))); return '★'.repeat(n) + '☆'.repeat(5 - n) + (l > 1 ? ' ÖZEL' : ''); };

// ---------- eşya kataloğu ----------
const BIZI = {
  rest: {
    kasa: { n: 'Kasa tezgahı', p: 600, w: 3, d: 1, one: 1, ic: '🧾', info: 'Gerekli: işletmeyi açar', cafe: 1 },
    masa2: { n: '2 kişilik masa', p: 350, w: 2, d: 2, ic: '🪑', cafe: 1, seats: [[0, -0.72, 0], [0, 0.72, Math.PI]] },
    masa4: { n: '4 kişilik masa', p: 800, w: 3, d: 3, ic: '🍽️', cafe: 1, seats: [[0, -1.05, 0], [0, 1.05, Math.PI], [-1.05, 0, Math.PI / 2], [1.05, 0, -Math.PI / 2]] },
    ocak: { n: 'Ocak', p: 1200, w: 2, d: 1, st: 'ocak', ic: '🔥', info: 'Çay, çorba' },
    izgara: { n: 'Izgara', p: 2500, w: 2, d: 1, st: 'izgara', ic: '🥩', info: 'Köfte, balık, iskender' },
    firin: { n: 'Taş fırın', p: 3500, w: 2, d: 2, st: 'firin', ic: '🫓', info: 'Lahmacun, pide, künefe' },
    bitki: { n: 'Saksı bitki', p: 150, w: 1, d: 1, dec: 3, cafe: 1, ic: '🪴' },
    tablo: { n: 'Tablo', p: 300, w: 1, d: 1, dec: 5, cafe: 1, ic: '🖼️' },
    lamba: { n: 'Ayaklı lamba', p: 400, w: 1, d: 1, dec: 6, cafe: 1, ic: '💡' },
    hoparlor: { n: 'Müzik sistemi', p: 900, w: 1, d: 1, dec: 12, max: 2, cafe: 1, ic: '🔊' },
    akvaryum: { n: 'Akvaryum', p: 1800, w: 2, d: 1, dec: 20, max: 2, cafe: 1, ic: '🐠' },
    // kahveci
    espresso: { n: 'Espresso makinesi', p: 1800, w: 2, d: 1, st: 'espresso', only: 'cafe', ic: '☕', info: 'Espresso, americano, latte, cappuccino, mocha' },
    cezve: { n: 'Cezve ocağı (közde)', p: 900, w: 2, d: 1, st: 'cezve', only: 'cafe', ic: '🫖', info: 'Türk kahvesi, menengiç, dibek' },
    soguk: { n: 'Soğuk kahve barı', p: 2800, w: 2, d: 1, st: 'soguk', only: 'cafe', ic: '🧊', info: 'Ice latte, frappe, cold brew' },
    bar: { n: 'Bar tezgahı + tabure', p: 700, w: 3, d: 1, only: 'cafe', ic: '🪑', seats: [[-1, 0.72, Math.PI], [0, 0.72, Math.PI], [1, 0.72, Math.PI]] },
    kanepe: { n: 'Kanepe köşesi', p: 1100, w: 2, d: 2, only: 'cafe', ic: '🛋️', dec: 4, seats: [[-0.45, -0.35, 0], [0.45, -0.35, 0]] },
    kitap: { n: 'Kitaplık', p: 500, w: 2, d: 1, only: 'cafe', dec: 7, ic: '📚' }
  },
  fab: {
    depo: { n: 'Hammadde deposu', nf: 'Yem & tohum ambarı', p: 2500, w: 3, d: 2, one: 1, ic: '📦', info: 'Gerekli: malzeme verir', farm: 1 },
    raf: { n: 'Ürün rafı', nf: 'Soğuk hava dolabı', p: 700, w: 3, d: 1, ic: '🗄️', info: 'Depo +40 ürün', farm: 1 },
    dikis: { n: 'Dikiş makinesi', p: 3000, w: 2, d: 2, ic: '🧵', m: { pr: 'Tişört', t: 8, raw: 25, val: 70 } },
    marangoz: { n: 'Marangoz tezgahı', p: 6000, w: 3, d: 2, ic: '🪚', m: { pr: 'Sandalye', t: 14, raw: 80, val: 250 } },
    ekmek: { n: 'Ekmek fırını hattı', p: 9000, w: 4, d: 2, ic: '🍞', m: { pr: 'Ekmek kasası', t: 10, raw: 45, val: 165 } },
    pres: { n: 'Pres makinesi', p: 16000, w: 3, d: 3, ic: '⚙️', m: { pr: 'Metal parça', t: 12, raw: 120, val: 430 } },
    elektronik: { n: 'Elektronik montaj', p: 32000, w: 3, d: 2, ic: '📱', m: { pr: 'Telefon', t: 20, raw: 420, val: 1350 } },
    paket: { n: 'Paketleme makinesi', nf: 'Organik sertifika ofisi', p: 12000, w: 3, d: 2, one: 1, ic: '🎁', info: 'Satılan her ürün %30 daha değerli', farm: 1 },
    // çiftlik
    tavuk: { n: 'Tavuk kümesi', p: 2500, w: 3, d: 2, only: 'farm', ic: '🐔', m: { pr: 'Yumurta viyolü', t: 8, raw: 20, val: 65 } },
    domates: { n: 'Domates tarlası', p: 3500, w: 4, d: 3, only: 'farm', ic: '🍅', m: { pr: 'Domates kasası', t: 12, raw: 35, val: 120 } },
    bugday: { n: 'Buğday tarlası', p: 5000, w: 4, d: 4, only: 'farm', ic: '🌾', m: { pr: 'Buğday çuvalı', t: 16, raw: 60, val: 210 } },
    ari: { n: 'Arı kovanları', p: 7000, w: 2, d: 2, only: 'farm', ic: '🐝', m: { pr: 'Bal kavanozu', t: 14, raw: 50, val: 230 } },
    koyun: { n: 'Koyun ağılı', p: 11000, w: 4, d: 3, only: 'farm', ic: '🐑', m: { pr: 'Yün balyası', t: 15, raw: 90, val: 340 } },
    inek: { n: 'İnek ahırı', p: 18000, w: 4, d: 3, only: 'farm', ic: '🐄', m: { pr: 'Süt bidonu', t: 12, raw: 130, val: 470 } },
    sera: { n: 'Çilek serası', p: 30000, w: 4, d: 3, only: 'farm', ic: '🍓', m: { pr: 'Çilek kasası', t: 18, raw: 300, val: 1050 } }
  }
}; BIZI.cafe = BIZI.rest; BIZI.farm = BIZI.fab;
const DISH = {
  cay: { n: 'Çay', p: 25, t: 3, st: 'ocak', c: 0 }, corba: { n: 'Mercimek çorbası', p: 90, t: 6, st: 'ocak', c: 0 },
  lahmacun: { n: 'Lahmacun', p: 140, t: 7, st: 'firin', c: 2000 }, kofte: { n: 'Izgara köfte', p: 260, t: 10, st: 'izgara', c: 1500 },
  balik: { n: 'Balık ekmek', p: 210, t: 8, st: 'izgara', c: 3000 }, pide: { n: 'Kıymalı pide', p: 250, t: 11, st: 'firin', c: 3500 },
  kunefe: { n: 'Künefe', p: 300, t: 12, st: 'firin', c: 5000 }, iskender: { n: 'İskender', p: 450, t: 15, st: 'izgara', c: 7000 },
  turk: { n: 'Türk kahvesi', p: 80, t: 5, st: 'cezve', c: 0, cafe: 1 }, espresso: { n: 'Espresso', p: 70, t: 3, st: 'espresso', c: 0, cafe: 1 },
  americano: { n: 'Americano', p: 95, t: 4, st: 'espresso', c: 800, cafe: 1 }, latte: { n: 'Caffè latte', p: 125, t: 5, st: 'espresso', c: 1500, cafe: 1 },
  cappuccino: { n: 'Cappuccino', p: 125, t: 5, st: 'espresso', c: 1500, cafe: 1 }, menengic: { n: 'Menengiç kahvesi', p: 105, t: 6, st: 'cezve', c: 2000, cafe: 1 },
  mocha: { n: 'Mocha', p: 145, t: 6, st: 'espresso', c: 2500, cafe: 1 }, icelatte: { n: 'Ice latte', p: 150, t: 5, st: 'soguk', c: 3000, cafe: 1 },
  frappe: { n: 'Frappe', p: 170, t: 6, st: 'soguk', c: 4500, cafe: 1 }, coldbrew: { n: 'Cold brew', p: 160, t: 4, st: 'soguk', c: 6000, cafe: 1 }
};
const UPG = {
  rest: [
    { k: 'waiter', n: 'Garson işe al', d: 'Sipariş alır, yemeği masaya götürür', max: 4, cost: l => 1500, wage: 25 },
    { k: 'cook', n: 'Aşçı işe al', d: 'Ocak/ızgara/fırında yemeği kendisi pişirir', max: 3, cost: l => 2000, wage: 35 },
    { k: 'train', n: 'Personel eğitimi', d: 'Personel her seviyede %15 daha hızlı', max: 5, cost: l => 3000 * (l + 1) },
    { k: 'moto', n: 'Paket servis motoru', d: 'Aşçın varsa dakikada ek gelir: 40 / 90 / 180', max: 3, cost: l => [8000, 20000, 45000][l] },
    { k: 'ad', n: 'Reklam panosu (5 dk)', d: '5 dakika boyunca %60 daha fazla müşteri', max: 99, cost: l => 2500, temp: 1 }
  ],
  fab: [
    { k: 'worker', n: 'İşçi işe al', d: 'Her işçi bir makineyi sürekli çalıştırır', max: 8, cost: l => 1200, wage: 20 },
    { k: 'maint', n: 'Makine bakımı', d: 'Makineler her seviyede %20 daha hızlı', max: 5, cost: l => 5000 * (l + 1) },
    { k: 'truck', n: 'Kamyonu büyüt', d: 'Kamyon kapasitesi 25 → 50 → 100 → 200', max: 3, cost: l => [8000, 20000, 50000][l] },
    { k: 'sales', n: 'Satış müdürü', d: 'Kamyonu otomatik gönderir', max: 1, cost: l => 8000, wage: 50 }
  ]
};
UPG.cafe = UPG.rest.map(u => Object.assign({}, u, { waiter: { n: 'Garson işe al', d: 'Sipariş alır, kahveyi masaya götürür' }, cook: { n: 'Barista işe al', d: 'Makinede kahveyi kendisi hazırlar' }, train: { n: 'Barista eğitimi', d: 'Personel her seviyede %15 daha hızlı' }, moto: { n: 'Kurye (paket kahve)', d: 'Baristan varsa dakikada ek gelir: 40 / 90 / 180' }, ad: { n: 'Sosyal medya reklamı (5 dk)', d: '5 dakika boyunca %60 daha fazla müşteri' } }[u.k] || {}));
UPG.farm = UPG.fab.map(u => Object.assign({}, u, { worker: { n: 'Çiftçi işe al', d: 'Her çiftçi bir kümes/tarla/ahırı sürekli çalıştırır' }, maint: { n: 'Gübre & veteriner', d: 'Üretim her seviyede %20 daha hızlı' }, truck: { n: 'Kamyoneti büyüt', d: 'Kapasite 25 → 50 → 100 → 200' }, sales: { n: 'Pazarcı', d: 'Kamyoneti otomatik pazara gönderir' } }[u.k] || {}));
const TRUCKCAP = [25, 50, 100, 200];

// ---------- 3B modeller ----------
const BOXG = new THREE.BoxGeometry(1, 1, 1), CYLG = new THREE.CylinderGeometry(1, 1, 1, 14), SPHG = new THREE.SphereGeometry(1, 14, 10);
/* geniş zemin kutusu: arazi eğimini (gölgelendiricide köşe başına) takip etsin diye ~1.5 m'de bir bölünmüş */
const FBXG = {}; function fbx(g, w, h, d, c, x, y, z, mat) { const sx = Math.ceil(w / 1.5), sz = Math.ceil(d / 1.5), k = sx + 'x' + sz; const geo = FBXG[k] || (FBXG[k] = new THREE.BoxGeometry(1, 1, 1, sx, 1, sz)); const m = bx(g, w, h, d, c, x, y, z, 0, mat); m.geometry = geo; return m; }
function bx(g, w, h, d, c, x, y, z, ry = 0, mat) { const m = new THREE.Mesh(BOXG, mat || lam(c)); m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = SHADOWS; m.receiveShadow = SHADOWS; g.add(m); return m; }
function cy(g, r, h, c, x, y, z, mat) { const m = new THREE.Mesh(CYLG, mat || lam(c)); m.scale.set(r, h, r); m.position.set(x, y, z); m.castShadow = SHADOWS; g.add(m); return m; }
function sp(g, r, c, x, y, z, mat) { const m = new THREE.Mesh(SPHG, mat || lam(c)); m.scale.setScalar(r); m.position.set(x, y, z); m.castShadow = SHADOWS; g.add(m); return m; }
const glowM = c => MATS['g' + c] || (MATS['g' + c] = new THREE.MeshBasicMaterial({ color: c }));
const bizGlass = new THREE.MeshPhysicalMaterial ? new THREE.MeshStandardMaterial({ color: 0x9fc6d8, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.32, depthWrite: false }) : lam('#9fc6d8');
function chair(g, x, z, yaw, c = '#5d4037') { const h = new THREE.Group(); h.position.set(x, 0, z); h.rotation.y = yaw; g.add(h);
  bx(h, 0.46, 0.05, 0.44, c, 0, 0.46, 0); bx(h, 0.46, 0.5, 0.05, c, 0, 0.73, -0.2); for (const [a, b] of [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]]) bx(h, 0.04, 0.45, 0.04, '#3e2723', a, 0.22, b); }
function itemMesh(kind, type) { const g = new THREE.Group(), I = BIZI[kind][type];
  if (kind === 'farm') { if (type === 'depo') { for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.2, 14), new THREE.MeshStandardMaterial({ color: '#e8d27a', roughness: 0.95 })); b.rotation.z = Math.PI / 2; b.position.set(-0.7 + (i % 2) * 1.4, 0.55 + Math.floor(i / 2) * 0.95, -0.3 + (i % 2) * 0.4); b.castShadow = true; g.add(b); } bx(g, 2.9, 0.1, 1.9, '#8d6e63', 0, 0.05, 0); g.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = true; }); return g; }
    if (type === 'paket') { bx(g, 2.9, 0.1, 0.9, '#6d4c41', 0, 0.85, 0); for (const a of [-1.3, 1.3]) bx(g, 0.1, 0.85, 0.8, '#5d4037', a, 0.42, 0); for (let i = 0; i < 4; i++) bx(g, 0.5, 0.28, 0.4, '#a1887f', -1.0 + i * 0.6, 1.04, 0); for (let i = 0; i < 4; i++) sp(g, 0.07, '#e53935', -1.1 + i * 0.6, 1.2, 0.05); g.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = true; }); return g; } }
  switch (type) {
    case 'kasa': bx(g, 2.9, 1.0, 0.8, '#6d4c41', 0, 0.5, 0); bx(g, 3.0, 0.06, 0.9, '#e0d6cf', 0, 1.03, 0); bx(g, 0.45, 0.28, 0.38, '#263238', 0.8, 1.2, 0); bx(g, 0.36, 0.22, 0.03, '#4fc3f7', 0.8, 1.28, 0.2, 0, glowM('#4fc3f7')); bx(g, 0.5, 0.5, 0.3, '#eceff1', -0.9, 1.3, -0.1); break;
    case 'masa2': cy(g, 0.46, 0.04, '#efebe9', 0, 0.75, 0); cy(g, 0.05, 0.72, '#424242', 0, 0.37, 0); cy(g, 0.26, 0.03, '#424242', 0, 0.02, 0); for (const s of I.seats) chair(g, s[0], s[1], s[2]); break;
    case 'masa4': bx(g, 1.35, 0.05, 1.35, '#8d6e63', 0, 0.76, 0); for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) bx(g, 0.06, 0.74, 0.06, '#4e342e', a, 0.37, b); bx(g, 1.2, 0.01, 0.4, '#c62828', 0, 0.79, 0); for (const s of I.seats) chair(g, s[0], s[1], s[2]); break;
    case 'ocak': bx(g, 1.9, 0.9, 0.85, '#b0bec5', 0, 0.45, 0); bx(g, 1.9, 0.04, 0.85, '#212121', 0, 0.92, 0); for (const a of [-0.5, 0.5]) for (const b of [-0.18, 0.18]) cy(g, 0.13, 0.02, '#e65100', a, 0.95, b, glowM('#ff6d00')); cy(g, 0.2, 0.28, '#9e9e9e', -0.5, 1.08, -0.18); bx(g, 1.9, 0.35, 0.8, '#90a4ae', 0, 2.25, -0.05); bx(g, 0.3, 0.9, 0.3, '#90a4ae', 0, 2.85, -0.2); break;
    case 'izgara': bx(g, 1.9, 0.9, 0.85, '#37474f', 0, 0.45, 0); bx(g, 1.8, 0.06, 0.75, '#bf360c', 0, 0.93, 0, 0, glowM('#ff3d00')); for (let i = -4; i <= 4; i++) bx(g, 0.02, 0.03, 0.75, '#111', i * 0.2, 0.97, 0); for (const a of [-0.5, 0, 0.5]) bx(g, 0.25, 0.06, 0.1, '#6d4c41', a, 1.0, 0); bx(g, 1.9, 0.35, 0.8, '#78909c', 0, 2.25, -0.05); bx(g, 0.3, 0.9, 0.3, '#78909c', 0, 2.85, -0.2); break;
    case 'firin': bx(g, 1.95, 0.85, 1.9, '#8d6e63', 0, 0.42, 0); { const d = sp(g, 0.95, '#a0522d', 0, 0.85, -0.05); d.scale.set(0.95, 0.85, 0.95); } bx(g, 0.7, 0.5, 0.1, '#1b0f0a', 0, 1.05, 0.86); bx(g, 0.5, 0.3, 0.05, '#ff6f00', 0, 1.0, 0.85, 0, glowM('#ff8f00')); cy(g, 0.14, 1.4, '#5d4037', 0, 2.2, -0.4); break;
    case 'bitki': cy(g, 0.22, 0.4, '#8d6e63', 0, 0.2, 0); { const b = sp(g, 0.38, '#2e7d32', 0, 0.75, 0); b.scale.set(0.35, 0.5, 0.35); } sp(g, 0.25, '#388e3c', 0.1, 1.05, 0.05); break;
    case 'tablo': bx(g, 0.05, 1.3, 0.05, '#4e342e', -0.25, 0.65, 0); bx(g, 0.05, 1.3, 0.05, '#4e342e', 0.25, 0.65, 0); bx(g, 0.8, 0.6, 0.04, '#3e2723', 0, 1.35, 0.03); bx(g, 0.7, 0.5, 0.02, '#1565c0', 0, 1.35, 0.06); bx(g, 0.7, 0.18, 0.025, '#f9a825', 0, 1.2, 0.065); break;
    case 'lamba': cy(g, 0.15, 0.04, '#333', 0, 0.02, 0); cy(g, 0.025, 1.6, '#333', 0, 0.8, 0); { const s = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.32, 16, 1, true), glowM('#fff3c4')); s.position.y = 1.7; g.add(s); } break;
    case 'hoparlor': bx(g, 0.5, 1.2, 0.45, '#212121', 0, 0.6, 0); cy(g, 0.15, 0.02, '#555', 0, 0.85, 0.23).rotation.x = Math.PI / 2; cy(g, 0.09, 0.02, '#555', 0, 0.45, 0.23).rotation.x = Math.PI / 2; break;
    case 'akvaryum': bx(g, 1.8, 0.8, 0.7, '#3e2723', 0, 0.4, 0); bx(g, 1.75, 0.7, 0.65, '#4fc3f7', 0, 1.15, 0, 0, bizGlass); bx(g, 1.7, 0.08, 0.6, '#d7ccc8', 0, 0.84, 0); for (let i = 0; i < 6; i++) sp(g, 0.05, ['#ff7043', '#ffeb3b', '#e91e63'][i % 3], -0.6 + i * 0.24, 1.0 + (i % 3) * 0.15, (i % 2) * 0.2 - 0.1, glowM(['#ff7043', '#ffeb3b', '#e91e63'][i % 3])); break;
    case 'depo': for (let i = 0; i < 6; i++) bx(g, 0.9, 0.7, 0.85, i % 2 ? '#a1887f' : '#bcaaa4', -1 + (i % 3) * 1.0, 0.35 + Math.floor(i / 3) * 0.72, -0.2 + (i % 2) * 0.1); bx(g, 2.9, 0.12, 1.9, '#8d6e63', 0, 0.06, 0); for (let i = 0; i < 3; i++) cy(g, 0.3, 0.85, '#1565c0', -1 + i, 0.43, 0.6); break;
    case 'raf': for (const y of [0.05, 0.8, 1.55, 2.3]) bx(g, 2.9, 0.05, 0.75, '#78909c', 0, y, 0); for (const a of [-1.42, 1.42]) for (const b of [-0.34, 0.34]) bx(g, 0.05, 2.35, 0.05, '#ff6f00', a, 1.17, b); for (let i = 0; i < 9; i++) bx(g, 0.7, 0.5, 0.55, '#c8a27a', -1.0 + (i % 3) * 1.0, 0.33 + Math.floor(i / 3) * 0.75, 0); break;
    case 'dikis': bx(g, 1.6, 0.05, 0.8, '#eceff1', 0, 0.78, 0); for (const [a, b] of [[-0.75, -0.35], [0.75, -0.35], [-0.75, 0.35], [0.75, 0.35]]) bx(g, 0.05, 0.76, 0.05, '#546e7a', a, 0.39, b); bx(g, 0.55, 0.3, 0.22, '#e0e0e0', -0.2, 0.96, -0.1); bx(g, 0.12, 0.25, 0.2, '#e0e0e0', 0.08, 1.12, -0.1); bx(g, 0.6, 0.02, 0.5, '#e91e63', 0.4, 0.82, 0.1); chair(g, 0, 0.75, Math.PI, '#455a64'); break;
    case 'marangoz': bx(g, 2.6, 0.1, 1.0, '#a1887f', 0, 0.85, 0); for (const [a, b] of [[-1.2, -0.4], [1.2, -0.4], [-1.2, 0.4], [1.2, 0.4]]) bx(g, 0.1, 0.8, 0.1, '#6d4c41', a, 0.4, b); cy(g, 0.3, 0.02, '#b0bec5', 0.6, 0.95, 0).rotation.z = Math.PI / 2; bx(g, 1.2, 0.08, 0.3, '#d7a86e', -0.5, 0.94, 0.1); bx(g, 0.45, 0.45, 0.45, '#8d6e63', -1.0, 0.23, 0.75); bx(g, 0.05, 0.45, 0.4, '#5d4037', -1.2, 0.68, 0.75); break;
    case 'ekmek': bx(g, 3.9, 0.12, 0.8, '#424242', 0, 0.9, 0); for (const a of [-1.8, 1.8]) bx(g, 0.1, 0.9, 0.8, '#616161', a, 0.45, 0); bx(g, 1.6, 1.0, 1.2, '#b0bec5', 0.4, 1.45, 0); bx(g, 1.4, 0.3, 0.05, '#ff6f00', 0.4, 1.2, 0.61, 0, glowM('#ffa000')); for (let i = 0; i < 4; i++) { const b = sp(g, 0.12, '#d19a4c', -1.5 + i * 0.3, 1.02, 0); b.scale.set(0.16, 0.08, 0.1); } break;
    case 'pres': bx(g, 2.6, 0.4, 2.6, '#455a64', 0, 0.2, 0); for (const a of [-1.1, 1.1]) bx(g, 0.35, 3.2, 0.35, '#fbc02d', a, 1.8, 0); bx(g, 2.6, 0.6, 0.8, '#fbc02d', 0, 3.3, 0); cy(g, 0.25, 1.4, '#9e9e9e', 0, 2.3, 0); bx(g, 1.2, 0.25, 1.2, '#607d8b', 0, 1.5, 0); bx(g, 0.4, 0.3, 0.1, '#d32f2f', 1.1, 1.3, 0.2, 0, glowM('#ff1744')); break;
    case 'elektronik': for (const a of [-0.8, 0.8]) { bx(g, 1.4, 0.05, 1.5, '#eceff1', a, 0.78, 0); bx(g, 0.05, 0.76, 1.4, '#90a4ae', a - 0.66, 0.39, 0); bx(g, 0.05, 0.76, 1.4, '#90a4ae', a + 0.66, 0.39, 0); bx(g, 0.6, 0.38, 0.04, '#111', a, 1.15, -0.5); bx(g, 0.55, 0.32, 0.02, '#26c6da', a, 1.15, -0.475, 0, glowM('#26c6da')); bx(g, 0.5, 0.03, 0.3, '#37474f', a, 0.82, 0.1); } break;
    case 'espresso': bx(g, 1.9, 0.95, 0.85, '#4e342e', 0, 0.47, 0); bx(g, 1.95, 0.05, 0.9, '#d7ccc8', 0, 0.97, 0); bx(g, 0.9, 0.55, 0.55, '#b0bec5', -0.3, 1.27, -0.1); bx(g, 0.85, 0.08, 0.5, '#263238', -0.3, 1.58, -0.1); for (const a of [-0.55, -0.05]) cy(g, 0.05, 0.12, '#212121', a, 1.06, 0.2); cy(g, 0.12, 0.2, '#90a4ae', 0.55, 1.1, -0.15); for (let i = 0; i < 4; i++) cy(g, 0.04, 0.07, '#fafafa', 0.35 + i * 0.12, 1.03, 0.25); bx(g, 0.3, 0.12, 0.02, '#ff7043', -0.3, 1.32, 0.18, 0, glowM('#ff7043')); break;
    case 'cezve': bx(g, 1.9, 0.95, 0.85, '#6d4c41', 0, 0.47, 0); bx(g, 1.95, 0.05, 0.9, '#bcaaa4', 0, 0.97, 0); bx(g, 1.2, 0.18, 0.6, '#8d6e63', -0.2, 1.08, 0); bx(g, 1.1, 0.06, 0.5, '#e65100', -0.2, 1.18, 0, 0, glowM('#ff6d00')); for (const a of [-0.5, -0.2, 0.1]) { cy(g, 0.07, 0.16, '#b87333', a, 1.29, 0); bx(g, 0.2, 0.02, 0.02, '#5d4037', a + 0.15, 1.33, 0); } for (let i = 0; i < 3; i++) cy(g, 0.05, 0.06, '#fff8e1', 0.6, 1.03, -0.25 + i * 0.25); break;
    case 'soguk': bx(g, 1.9, 0.95, 0.85, '#eceff1', 0, 0.47, 0); bx(g, 1.95, 0.05, 0.9, '#455a64', 0, 0.97, 0); bx(g, 0.7, 0.7, 0.6, '#cfd8dc', -0.5, 1.35, -0.1); bx(g, 0.55, 0.45, 0.02, '#b3e5fc', -0.5, 1.4, 0.21, 0, bizGlass); cy(g, 0.12, 0.45, '#90a4ae', 0.2, 1.22, -0.1); for (let i = 0; i < 3; i++) { cy(g, 0.06, 0.18, '#d7b98e', 0.45 + i * 0.16, 1.09, 0.2); cy(g, 0.008, 0.12, '#e53935', 0.45 + i * 0.16, 1.24, 0.2); } break;
    case 'bar': bx(g, 2.9, 1.05, 0.5, '#5d4037', 0, 0.52, -0.2); bx(g, 3.0, 0.06, 0.65, '#3e2723', 0, 1.08, -0.18); for (const s of I.seats) { cy(g, 0.2, 0.06, '#263238', s[0], 0.78, s[1] - 0.1); cy(g, 0.03, 0.75, '#9e9e9e', s[0], 0.38, s[1] - 0.1); cy(g, 0.16, 0.02, '#9e9e9e', s[0], 0.02, s[1] - 0.1); } break;
    case 'kanepe': bx(g, 1.8, 0.4, 0.75, '#5d4037', 0, 0.2, -0.55); bx(g, 1.8, 0.45, 0.6, '#795548', 0, 0.55, -0.6); bx(g, 1.8, 0.6, 0.18, '#6d4c41', 0, 0.75, -0.88); for (const a of [-0.85, 0.85]) bx(g, 0.15, 0.6, 0.75, '#6d4c41', a, 0.5, -0.55); for (const a of [-0.45, 0.45]) bx(g, 0.75, 0.12, 0.6, '#8d6e63', a, 0.83, -0.5); cy(g, 0.4, 0.04, '#3e2723', 0, 0.45, 0.45); cy(g, 0.05, 0.42, '#3e2723', 0, 0.22, 0.45); cy(g, 0.05, 0.08, '#fafafa', 0.1, 0.51, 0.45); bx(g, 1.8, 0.01, 1.2, '#a1887f', 0, 0.12, 0.2).castShadow = false; break;
    case 'kitap': bx(g, 1.9, 2.2, 0.4, '#5d4037', 0, 1.1, -0.25); for (let r = 0; r < 4; r++) { bx(g, 1.8, 0.04, 0.35, '#3e2723', 0, 0.25 + r * 0.52, -0.22); for (let i = 0; i < 9; i++) bx(g, 0.12 + (i % 3) * 0.03, 0.34 + (i % 2) * 0.06, 0.26, ['#c62828', '#1565c0', '#2e7d32', '#f9a825', '#6a1b9a', '#ef6c00'][(i + r) % 6], -0.78 + i * 0.19, 0.45 + r * 0.52, -0.18); } break;
    case 'tavuk': bx(g, 1.6, 1.3, 1.4, '#a1887f', -0.5, 0.65, -0.1); { const r = bx(g, 1.8, 0.08, 1.7, '#8d2f1f', -0.5, 1.4, -0.1); r.rotation.z = 0.12; } bx(g, 0.4, 0.5, 0.02, '#3e2723', -0.5, 0.4, 0.61); for (const [x0, z0, x1, z1] of [[0.4, -0.9, 1.45, -0.9], [1.45, -0.9, 1.45, 0.9], [0.4, 0.9, 1.45, 0.9]]) bx(g, Math.hypot(x1 - x0, z1 - z0) + 0.05, 0.5, 0.03, '#d7ccc8', (x0 + x1) / 2, 0.25, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2); for (let i = 0; i < 5; i++) { const x = 0.6 + (i % 3) * 0.35, z = -0.6 + (i * 0.37) % 1.3; sp(g, 0.13, i % 2 ? '#fafafa' : '#a1673a', x, 0.15, z).scale.set(1, 0.85, 1.25); sp(g, 0.07, i % 2 ? '#fafafa' : '#a1673a', x, 0.3, z + 0.15); bx(g, 0.04, 0.05, 0.03, '#d32f2f', x, 0.38, z + 0.15); } break;
    case 'domates': bx(g, 3.9, 0.12, 2.9, '#5d4037', 0, 0.06, 0); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { const x = -1.6 + i * 0.64, z = -1.1 + r * 0.72; cy(g, 0.015, 0.9, '#a1887f', x, 0.5, z); const b = sp(g, 0.22, '#388e3c', x, 0.6, z); b.scale.set(1, 1.5, 1); for (let k = 0; k < 3; k++) sp(g, 0.06, '#e53935', x + (k - 1) * 0.1, 0.45 + k * 0.15, z + 0.15); } break;
    case 'bugday': bx(g, 3.9, 0.1, 3.9, '#6d4c41', 0, 0.05, 0); for (let r = 0; r < 8; r++) { const s = bx(g, 3.7, 0.7, 0.32, '#d4b25a', 0, 0.45, -1.68 + r * 0.48); s.castShadow = false; bx(g, 3.7, 0.12, 0.34, '#e9cf7a', 0, 0.85, -1.68 + r * 0.48).castShadow = false; } break;
    case 'ari': for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) { bx(g, 0.55, 0.12, 0.55, '#5d4037', x, 0.25, z); for (let k = 0; k < 3; k++) bx(g, 0.5, 0.2, 0.5, k % 2 ? '#fff176' : '#ffffff', x, 0.42 + k * 0.21, z); bx(g, 0.58, 0.05, 0.58, '#9e9e9e', x, 0.76, z); bx(g, 0.2, 0.03, 0.02, '#212121', x, 0.33, z + 0.26); } for (let i = 0; i < 8; i++) sp(g, 0.03, '#fbc02d', -0.8 + i * 0.23, 1.0 + (i % 3) * 0.2, (i % 2) - 0.5); break;
    case 'koyun': case 'inek': { const cow = type === 'inek'; bx(g, 3.9, 0.06, 2.9, cow ? '#8d6e63' : '#9ccc65', 0, 0.04, 0).castShadow = false; for (const [x0, z0, x1, z1] of [[-1.9, -1.4, 1.9, -1.4], [-1.9, -1.4, -1.9, 1.4], [1.9, -1.4, 1.9, 1.4], [-1.9, 1.4, -0.6, 1.4], [0.6, 1.4, 1.9, 1.4]]) { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2; for (const y of [0.4, 0.8]) bx(g, L, 0.08, 0.05, '#8d6e63', (x0 + x1) / 2, y, (z0 + z1) / 2, ry); bx(g, 0.1, 1.0, 0.1, '#6d4c41', x0, 0.5, z0); bx(g, 0.1, 1.0, 0.1, '#6d4c41', x1, 0.5, z1); }
      if (cow) { bx(g, 1.4, 0.5, 0.5, '#bcaaa4', 1.1, 0.35, -1.05); bx(g, 3.9, 0.12, 1.0, '#8d2f1f', 0, 2.2, -0.95); for (const a of [-1.8, 1.8]) bx(g, 0.12, 2.2, 0.12, '#5d4037', a, 1.1, -0.5); }
      const n = cow ? 2 : 4; for (let i = 0; i < n; i++) { const x = cow ? -0.9 + i * 1.6 : -1.2 + i * 0.8, z = cow ? 0.2 : (i % 2 ? 0.5 : -0.3), A = new THREE.Group(); A.position.set(x, 0, z); A.rotation.y = i * 1.3; g.add(A);
        if (cow) { bx(A, 0.55, 0.6, 1.3, '#fafafa', 0, 0.95, 0); bx(A, 0.3, 0.42, 0.4, '#212121', 0.14, 1.05, 0.15); bx(A, 0.35, 0.35, 0.45, '#fafafa', 0, 1.1, 0.8); bx(A, 0.3, 0.18, 0.12, '#f8bbd0', 0, 1.0, 1.06); for (const sx of [-0.2, 0.2]) for (const sz of [-0.5, 0.5]) bx(A, 0.12, 0.7, 0.12, '#424242', sx, 0.35, sz); bx(A, 0.25, 0.1, 0.25, '#f8bbd0', 0, 0.62, -0.2); }
        else { const b = sp(A, 0.38, '#f5f5f5', 0, 0.62, 0); b.scale.set(0.95, 0.8, 1.3); bx(A, 0.2, 0.25, 0.3, '#3e2723', 0, 0.72, 0.5); for (const sx of [-0.13, 0.13]) for (const sz of [-0.25, 0.25]) bx(A, 0.07, 0.42, 0.07, '#3e2723', sx, 0.21, sz); } } break; }
    case 'sera': { const gl = new THREE.MeshStandardMaterial({ color: '#e3f2fd', transparent: true, opacity: 0.35, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }); bx(g, 3.9, 0.08, 2.9, '#5d4037', 0, 0.04, 0); const h = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 3.9, 16, 1, true, 0, Math.PI), gl); h.rotation.z = Math.PI / 2; h.position.y = 0.6; g.add(h); for (const sz of [-1.45, 1.45]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 0.6), gl); w.position.set(0, 0.3, sz); g.add(w); } for (let i = -2; i <= 2; i++) { const a = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.03, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: '#eceff1', metalness: 0.6, roughness: 0.4 })); a.position.set(i * 0.95, 0.6, 0); a.rotation.y = Math.PI / 2; g.add(a); } for (const z of [-0.8, 0, 0.8]) { bx(g, 3.5, 0.25, 0.45, '#6d4c41', 0, 0.2, z); for (let i = 0; i < 8; i++) { sp(g, 0.13, '#43a047', -1.55 + i * 0.44, 0.4, z); sp(g, 0.05, '#e53935', -1.5 + i * 0.44, 0.38, z + 0.12); } } break; }
    case 'paket': bx(g, 2.9, 0.1, 0.9, '#37474f', 0, 0.85, 0); for (const a of [-1.3, 1.3]) bx(g, 0.1, 0.85, 0.8, '#546e7a', a, 0.42, 0); bx(g, 0.9, 1.2, 1.0, '#1e88e5', 0.6, 1.4, 0); for (let i = 0; i < 3; i++) bx(g, 0.4, 0.3, 0.4, '#c8a27a', -1.0 + i * 0.5, 1.05, 0); break;
  }
  g.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = true; }); return g; }

// kabuk: zemin, duvarlar (kapı boşluklu), cam vitrin, çatı, tabela
function signTexture(text, bg, fg) { return textTex(text, bg, fg, 512, 128, 60); }
// çiftlik: ahşap çit, çimen zemin, silo + ahır cephesi, kapı (çatı yok)
function buildFarmShell(p, name, g, segs, S) { const W = S.W, D = S.D, cv = S.cv, fr = cv + D / 2, bk = cv - D / 2, dw = S.door;
  fbx(g, W, 0.08, D, '#7cb342', 0, 0.07, cv, plotFloorMat('farm', W, D)).receiveShadow = true;
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0) + Math.PI / 2; for (const y of [0.45, 0.9]) bx(g, L, 0.1, 0.06, '#8d6e63', (x0 + x1) / 2, y, (z0 + z1) / 2, ry); for (let k = 0; k <= L; k += 2) { const t = k / L; bx(g, 0.12, 1.2, 0.12, '#6d4c41', x0 + (x1 - x0) * t, 0.6, z0 + (z1 - z0) * t); } };
  fence(-W / 2, bk, W / 2, bk); fence(-W / 2, bk, -W / 2, fr); fence(W / 2, bk, W / 2, fr); fence(-W / 2, fr, -dw / 2, fr); fence(dw / 2, fr, W / 2, fr);
  // kapı kemeri + tabela
  for (const sx of [-1, 1]) bx(g, 0.3, 3.6, 0.3, '#6d4c41', sx * dw / 2, 1.8, fr); bx(g, dw + 0.6, 0.35, 0.35, '#6d4c41', 0, 3.6, fr);
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(dw + 3, 10), 1.3), new THREE.MeshBasicMaterial({ map: signTexture('🌾 ' + name, '#33691e', '#fff8e1') })); sg.position.set(0, 4.4, fr + 0.2); g.add(sg);
  // silo (arsanın yan boşluğunda)
  cy(g, 1.3, 7, '#cfd8dc', W / 2 + 1.7, 3.5, bk + 2.5); { const d = sp(g, 1.32, '#90a4ae', W / 2 + 1.7, 7, bk + 2.5); d.scale.y = 0.6; }
  const roof = new THREE.Group(); g.add(roof);
  const W2 = (u0, v0, u1, v1) => { const a = p2w(p, u0, v0), b = p2w(p, u1, v1); segs.push(addSeg(a[0], a[1], b[0], b[1])); };
  W2(-W / 2, bk, W / 2, bk); W2(-W / 2, bk, -W / 2, fr); W2(W / 2, bk, W / 2, fr); W2(-W / 2, fr, -dw / 2, fr); W2(dw / 2, fr, W / 2, fr);
  return roof; }
function buildPlotBase(p, g) { fbx(g, PW, 0.5, PD, '#9e9e9e', 0, -0.165, 0) /* üst yüz 0.085: çimen/park katmanlarının (≤0.06) üstünde, içerideki dükkan zemininin (0.03-0.11) altında; eskiden çimenle aynı (0.05) olup titriyordu */.receiveShadow = true; for (const [w, d, x, z] of [[PW, 0.3, 0, -PD / 2], [0.3, PD, -PW / 2, 0], [0.3, PD, PW / 2, 0]]) bx(g, w, 0.25, d, '#cfd8dc', x, 0.12, z); }
function buildSaleSign(p, g, text, sub, col = '#2e7d32') { const s = new THREE.Group(); s.position.set(-PW / 2 + 4, 0, PD / 2 - 1.2); g.add(s);
  bx(s, 0.12, 2.4, 0.12, '#555', -1.4, 1.2, 0); bx(s, 0.12, 2.4, 0.12, '#555', 1.4, 1.2, 0);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.3), new THREE.MeshBasicMaterial({ map: signTexture(text, col, '#fff') })); m.position.set(0, 2.55, 0.07); s.add(m);
  const m2 = m.clone(); m2.rotation.y = Math.PI; m2.position.z = -0.07; s.add(m2);
  if (sub) { const n = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.5), new THREE.MeshBasicMaterial({ map: signTexture(sub, '#fff', '#222') })); n.position.set(0, 1.65, 0.07); s.add(n); } return s; }
/* zemin deseni dokuda: ayrı ince karo/tahta kutuları, arazi eğimindeki zeminle titreşip (z-fighting) bozuk görünüyordu */
const PFM = {}; function plotFloorMat(kind, W, D) { const k = kind + W + 'x' + D; if (PFM[k]) return PFM[k]; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d'); let rx = 1, ry = 1;
  if (kind === 'rest') { x.fillStyle = '#d7ccc8'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#bcaaa4'; x.fillRect(0, 0, 128, 128); x.fillRect(128, 128, 128, 128); x.strokeStyle = 'rgba(90,70,60,.25)'; x.lineWidth = 2; for (const v of [1, 128, 255]) { x.beginPath(); x.moveTo(v, 0); x.lineTo(v, 256); x.moveTo(0, v); x.lineTo(256, v); x.stroke(); } rx = W / 4; ry = D / 4; }
  else if (kind === 'cafe') { x.fillStyle = '#a1887f'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(80,55,45,${0.05 + Math.random() * 0.08})`; x.fillRect(0, Math.random() * 256, 256, 2 + Math.random() * 6); } x.fillStyle = '#8d6e63'; x.fillRect(0, 0, 8, 256); x.fillRect(0, 96, 256, 3); rx = W; ry = D / 3; }
  else { x.fillStyle = '#7cb342'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 160; i++) { x.fillStyle = i % 3 ? 'rgba(141,110,99,.55)' : 'rgba(85,139,47,.5)'; x.beginPath(); x.ellipse(Math.random() * 256, Math.random() * 256, 3 + Math.random() * 10, 2 + Math.random() * 6, Math.random() * 3, 0, 7); x.fill(); } rx = W / 8; ry = D / 8; }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return PFM[k] = MAT({ color: '#ffffff', map: t }); }
function buildShell(p, kind, name, g, segs) { const S = BSPEC[kind], W = S.W, D = S.D, cv = S.cv, h = S.h, fr = cv + D / 2, bk = cv - D / 2;
  if (kind === 'farm') return buildFarmShell(p, name, g, segs, S);
  const wallC = { rest: '#f3e5d0', cafe: '#efe3d3', fab: '#90a4ae' }[kind], t = 0.25;
  const floorTex = { rest: '#d7ccc8', cafe: '#a1887f', fab: '#8a8a8a' }[kind]; fbx(g, W, 0.08, D, floorTex, 0, 0.07, cv, kind === 'fab' ? null : plotFloorMat(kind, W, D)).receiveShadow = true;
  const wall = (w, x, z, ry) => { bx(g, w, h, t, wallC, x, h / 2, z, ry); };
  wall(W, 0, bk, 0); wall(D, -W / 2, cv, Math.PI / 2); wall(D, W / 2, cv, Math.PI / 2);
  const dw = S.door, side = (W - dw) / 2;
  if (RL(kind)) { // cam vitrin + kapı
    for (const sx of [-1, 1]) { const cx = sx * (dw / 2 + side / 2); bx(g, side, 0.6, t, '#6d4c41', cx, 0.3, fr); bx(g, side, h - 3.0, t, wallC, cx, h - (h - 3.0) / 2, fr); bx(g, side, 2.4, 0.06, '#9fc6d8', cx, 1.8, fr, 0, bizGlass); for (let k = 0; k <= side; k += 2.5) bx(g, 0.08, 2.4, 0.1, '#37474f', sx * (dw / 2) + sx * k, 1.8, fr); }
    bx(g, dw, h - 3.0, t, wallC, 0, h - (h - 3.0) / 2, fr);
    // tente
    const aw = bx(g, W + 0.4, 0.08, 2.2, kind === 'cafe' ? '#2e5d34' : '#c62828', 0, 3.25, fr + 1.0); aw.rotation.x = 0.28; for (let i = 0; i < 12; i++) { const st = bx(g, (W + 0.4) / 24, 0.085, 2.2, kind === 'cafe' ? '#f3e5c8' : '#fafafa', -W / 2 + (i * 2 + 1.5) * (W + 0.4) / 24 - 0.2, 3.252, fr + 1.0); st.rotation.x = 0.28; st.castShadow = false; }
  } else { for (const sx of [-1, 1]) bx(g, side, h, t, wallC, sx * (dw / 2 + side / 2), h / 2, fr); bx(g, dw, h - 4.5, t, wallC, 0, h - (h - 4.5) / 2, fr); bx(g, dw + 0.4, 0.3, 0.3, '#ffb300', 0, 4.5, fr + 0.1); for (const sx of [-1, 1]) bx(g, 0.3, 4.5, 0.3, '#ffb300', sx * (dw / 2 + 0.15), 2.25, fr + 0.1);
    for (let i = -W / 2 + 1.5; i < W / 2; i += 3) bx(g, 0.1, h, 0.08, '#78909c', i, h / 2, bk - 0.15); }
  const roof = new THREE.Group(); g.add(roof); bx(roof, W + 0.6, 0.3, D + 0.6, { rest: '#8d6e63', cafe: '#4e342e', fab: '#607d8b' }[kind], 0, h + 0.15, cv); if (kind === 'fab') for (let i = -W / 2 + 2; i < W / 2; i += 4) bx(roof, 2.2, 0.25, D - 2, '#b0bec5', i, h + 0.42, cv); else bx(roof, W + 0.8, 0.5, 0.3, '#6d4c41', 0, h + 0.3, fr + 0.3);
  // tabela
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(W - 4, 14), 1.8), new THREE.MeshBasicMaterial({ map: signTexture((kind === 'cafe' ? '☕ ' : '') + name, { rest: '#b71c1c', cafe: '#3e2723', fab: '#0d47a1' }[kind], kind === 'cafe' ? '#ffe0b2' : '#fff') })); if (RL(kind)) { sg.position.set(0, h + 1.05, fr + 0.2); bx(g, Math.min(W - 4, 14) + 0.5, 2.3, 0.3, '#3a2a22', 0, h + 1.05, fr); for (const sx of [-1, 1]) bx(g, 0.15, 1.4, 0.15, '#3a2a22', sx * Math.min(W - 4, 14) * 0.35, h + 0.1, fr - 0.1); } else sg.position.set(0, h - 1.2, fr + 0.16); g.add(sg);
  // çarpışma (kapı boşluğu açık)
  const W2 = (u0, v0, u1, v1) => { const a = p2w(p, u0, v0), b = p2w(p, u1, v1); segs.push(addSeg(a[0], a[1], b[0], b[1])); };
  W2(-W / 2, bk, W / 2, bk); W2(-W / 2, bk, -W / 2, fr); W2(W / 2, bk, W / 2, fr); W2(-W / 2, fr, -dw / 2, fr); W2(dw / 2, fr, W / 2, fr);
  return roof; }
// kamyon (fabrika önü) ve motor (restoran önü)
function truckMesh() { const g = new THREE.Group(); bx(g, 2.3, 2.6, 4.6, '#eceff1', 0, 1.75, -1.0); bx(g, 2.3, 1.8, 1.8, '#1565c0', 0, 1.35, 2.2); bx(g, 2.1, 0.8, 0.05, '#0b1a26', 0, 1.8, 3.11); bx(g, 2.4, 0.4, 6.6, '#263238', 0, 0.55, 0);
  for (const [a, b] of [[-1.05, 2.1], [1.05, 2.1], [-1.05, -2.2], [1.05, -2.2]]) { const w = cy(g, 0.5, 0.35, '#111', a, 0.5, b); w.rotation.z = Math.PI / 2; }
  const s = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.2), new THREE.MeshBasicMaterial({ map: signTexture('LOJİSTİK', '#1565c0', '#fff') })); s.rotation.y = Math.PI / 2; s.position.set(1.16, 2.1, -1.0); g.add(s); return g; }
function motoMesh() { const g = new THREE.Group(); for (const b of [-0.6, 0.6]) { const w = cy(g, 0.3, 0.1, '#111', 0, 0.3, b); w.rotation.z = Math.PI / 2; } bx(g, 0.3, 0.35, 1.1, '#d32f2f', 0, 0.6, 0); bx(g, 0.5, 0.45, 0.5, '#d32f2f', 0, 1.0, -0.45); bx(g, 0.6, 0.05, 0.05, '#333', 0, 1.05, 0.55); return g; }

// ---------- işletme verisi ----------
function bizOf(id) { return ECO.biz[id]; }
const REJ = new Set(); // online: bu odada başkasına ait olduğu için kilitli arsalarım
const isMine = id => !!ECO.biz[id] && !REJ.has(id);
let PNET = {}; // online: arsa → { o: sahip id, n: ad, k, nm, it }
function plotOwner(id) { if (isMine(id)) return 'me'; const e = PNET[id]; if (e && e.o !== net.myId) return e; return null; }
function footprint(kind, it) { const I = BIZI[kind][it[0]]; const r = it[3] & 1; return [r ? I.d : I.w, r ? I.w : I.d]; }
function itemCenter(kind, it) { const S = BSPEC[kind], [w, d] = footprint(kind, it); return [-S.W / 2 + it[1] + w / 2, S.cv - S.D / 2 + it[2] + d / 2]; }
function canPlace(kind, items, type, ci, cj, r, skip = -1) { const S = BSPEC[kind], I = BIZI[kind][type], w = r & 1 ? I.d : I.w, d = r & 1 ? I.w : I.d;
  if (ci < 0 || cj < 0 || ci + w > S.W || cj + d > S.D) return 'Duvara taşıyor';
  const dz0 = S.W / 2 - S.door / 2 - 0.5, dz1 = S.W / 2 + S.door / 2 + 0.5; if (cj + d > S.D - 3 && ci < dz1 && ci + w > dz0) return 'Kapının önü boş kalmalı';
  for (let i = 0; i < items.length; i++) { if (i === skip) continue; const o = items[i], [ow, od] = footprint(kind, o); if (ci < o[1] + ow && ci + w > o[1] && cj < o[2] + od && cj + d > o[2]) return 'Başka eşyanın üstüne gelmez'; }
  if (I.one && items.some((o, i) => i !== skip && o[0] === type)) return 'Bundan sadece 1 tane olur';
  if (I.max && items.filter((o, i) => i !== skip && o[0] === type).length >= I.max) return 'En fazla ' + I.max + ' tane';
  return null; }

// ---------- görsel yönetimi: her arsa için grup (kabuk + eşyalar) ----------
const PV = {}; // id → { key, g, roof, segs, items: [{mesh, it, ...sim}] , sim }
function plotKey(id) { const o = plotOwner(id); if (o === 'me') { const b = ECO.biz[id]; return 'me|' + b.k + '|' + b.nm + '|' + JSON.stringify(b.it) + '|' + (b.up.moto || 0); } if (o) return 'o|' + o.n + '|' + o.k + '|' + o.nm + '|' + JSON.stringify(o.it || []); return 'sale'; }
function disposePV(v) { scene.remove(v.g); for (const s of v.segs) delSeg(s); }
function buildPV(p) { const old = PV[p.id]; const key = plotKey(p.id); if (old && old.key === key) return old;
  const keepSim = old && old.sim && old.key.startsWith('me|') && key.startsWith('me|') ? old.sim : null; if (old) disposePV(old);
  if (keepSim) { keepSim.npcs = []; keepSim.cust = []; keepSim.staff = []; keepSim.orders = []; keepSim.carry = null; keepSim.G = keepSim.seats = keepSim.sts = null; }
  const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.yaw; scene.add(g); const v = { key, g, segs: [], items: [], roof: null, sim: null };
  buildPlotBase(p, g); const o = plotOwner(p.id);
  if (!o) buildSaleSign(p, g, p.loc > 1 ? 'ÖZEL ARSA' : 'SATILIK ARSA', fmtTL(p.price) + ' · Konum ' + stars(p.loc));
  else { const b = o === 'me' ? ECO.biz[p.id] : o; v.roof = buildShell(p, b.k, b.nm, g, v.segs);
    if (o !== 'me') buildSaleSign(p, g, (o.n || '?') + "'in arsası", null, '#0d47a1');
    for (const it of b.it || []) { if (!BIZI[b.k][it[0]]) continue; const m = itemMesh(b.k, it[0]); const [cx, cz] = itemCenter(b.k, it); m.position.set(cx, 0.11, cz); m.rotation.y = -it[3] * Math.PI / 2; g.add(m);
      const [w, d] = footprint(b.k, it); const a = p2w(p, cx - w / 2 + 0.15, cz - d / 2 + 0.15), bb = p2w(p, cx + w / 2 - 0.15, cz - d / 2 + 0.15), c = p2w(p, cx + w / 2 - 0.15, cz + d / 2 - 0.15), dd = p2w(p, cx - w / 2 + 0.15, cz + d / 2 - 0.15);
      if (!BIZI[b.k][it[0]].seats) for (const [s0, s1] of [[a, bb], [bb, c], [c, dd], [dd, a]]) v.segs.push(addSeg(s0[0], s0[1], s1[0], s1[1]));
      v.items.push({ mesh: m, it, cx, cz }); }
    if (FL(b.k)) { v.truck = truckMesh(); v.truck.position.set(PW / 2 - 6, 0.06, BSPEC.fab.cv + BSPEC.fab.D / 2 + 4.2); v.truck.rotation.y = Math.PI / 2; g.add(v.truck); }
    if (RL(b.k) && o === 'me' && (b.up.moto || 0) > 0) for (let i = 0; i < b.up.moto; i++) { const m = motoMesh(); m.position.set(PW / 2 - 3 - i * 1.4, 0.06, BSPEC.rest.cv + BSPEC.rest.D / 2 + 3); g.add(m); } }
  g.traverse(m => { if (m.isMesh) { m.receiveShadow = SHADOWS; } });
  PV[p.id] = v; if (o === 'me') v.sim = keepSim || newSim(p); if (v.sim) v.sim.v = v; return v; }
function refreshPlot(id) { const p = PLOTS[id - 1]; if (p) buildPV(p); }
function updateBizVis(px, pz) { for (const p of PLOTS) { const near = (p.x - px) ** 2 + (p.z - pz) ** 2 < 420 * 420; let v = PV[p.id]; if (near && (!v || v.key !== plotKey(p.id))) v = buildPV(p); if (v) v.g.visible = near; } }

// ---------- simülasyon ----------
function newSim(p) { return { p, npcs: [], cust: [], staff: [], orders: [], spawnT: 3, wageT: 60, carry: null, unpaid: false, rate: 0, inc: [], truckT: 0, truckAway: 0, prod: {} }; }
function cellsOf(sim) { const b = ECO.biz[sim.p.id], S = BSPEC[b.k], G = new Uint8Array(S.W * S.D); for (const it of b.it) { const [w, d] = footprint(b.k, it); for (let i = it[1]; i < it[1] + w; i++) for (let j = it[2]; j < it[2] + d; j++) G[j * S.W + i] = 1; } return G; }
function astar(kind, G, a, b) { const S = BSPEC[kind], W = S.W, D = S.D; const key = (i, j) => j * W + i; const ok = (i, j) => i >= 0 && j >= 0 && i < W && j < D && (!G[key(i, j)] || (i === b[0] && j === b[1]));
  const open = [[a[0], a[1], 0, 0]], came = new Map(), gs = new Map([[key(a[0], a[1]), 0]]); let it = 0;
  while (open.length && it++ < 3000) { let bi = 0; for (let k = 1; k < open.length; k++) if (open[k][3] < open[bi][3]) bi = k; const [i, j] = open.splice(bi, 1)[0]; if (i === b[0] && j === b[1]) break;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const ni = i + di, nj = j + dj; if (!ok(ni, nj)) continue; if (di && dj && (!ok(i + di, j) || !ok(i, j + dj))) continue;
      const ng = gs.get(key(i, j)) + (di && dj ? 1.414 : 1); const k = key(ni, nj); if (gs.has(k) && gs.get(k) <= ng) continue; gs.set(k, ng); came.set(k, key(i, j)); open.push([ni, nj, ng, ng + Math.hypot(b[0] - ni, b[1] - nj)]); } }
  const path = []; let k = key(b[0], b[1]); if (!came.has(k) && k !== key(a[0], a[1])) return null; while (k !== undefined && k !== key(a[0], a[1])) { path.push([k % W, Math.floor(k / W)]); k = came.get(k); } path.reverse();
  return path.map(([i, j]) => [-W / 2 + i + 0.5, S.cv - D / 2 + j + 0.5]); }
const cellOf = (kind, u, v) => { const S = BSPEC[kind]; return [Math.max(0, Math.min(S.W - 1, Math.floor(u + S.W / 2))), Math.max(0, Math.min(S.D - 1, Math.floor(v - S.cv + S.D / 2)))]; };
// bir eşyanın önündeki boş hücre (personelin durduğu yer)
function accessPt(kind, G, x) { const S = BSPEC[kind], [w, d] = footprint(kind, x.it); const r = x.it[3]; const fx = [0, -1, 0, 1][r], fz = [1, 0, -1, 0][r];
  const cands = []; for (let i = x.it[1] - 1; i <= x.it[1] + w; i++) for (let j = x.it[2] - 1; j <= x.it[2] + d; j++) { if (i < 0 || j < 0 || i >= S.W || j >= S.D || G[j * S.W + i]) continue; if (i >= x.it[1] && i < x.it[1] + w && j >= x.it[2] && j < x.it[2] + d) continue;
    const u = -S.W / 2 + i + 0.5, v = S.cv - S.D / 2 + j + 0.5; const fr = (u - x.cx) * fx + (v - x.cz) * fz; cands.push([u, v, -fr + Math.hypot(u - x.cx, v - x.cz) * 0.3]); }
  cands.sort((a, b) => a[2] - b[2]); return cands[0] ? [cands[0][0], cands[0][1]] : [x.cx, x.cz + d / 2 + 0.5]; }
function seatList(sim) { const b = ECO.biz[sim.p.id], out = []; for (const x of sim.v.items) { const I = BIZI.rest[x.it[0]]; if (!I.seats) continue; const a = -x.it[3] * Math.PI / 2, c = Math.cos(a), s = Math.sin(a);
    I.seats.forEach((st, si) => { const u = x.cx + st[0] * c + st[1] * s, v = x.cz - st[0] * s + st[1] * c; out.push({ x, si, u, v, yaw: st[2] + a, key: x.it[1] + ',' + x.it[2] + ',' + si }); }); } return out; }
function stations(sim) { return sim.v.items.filter(x => BIZI.rest[x.it[0]]?.st); }
function bizState(b) { const has = t => b.it.some(i => i[0] === t); if (RL(b.k)) { const st = new Set(b.it.map(i => BIZI.rest[i[0]]?.st).filter(Boolean)); const tables = b.it.some(i => BIZI.rest[i[0]]?.seats);
    const open = has('kasa') && tables && st.size > 0; return { open, why: !has('kasa') ? 'Kasa tezgahı koy' : !tables ? (b.k === 'cafe' ? 'Masa / bar / kanepe koy' : 'Masa koy') : !st.size ? (b.k === 'cafe' ? 'Kahve makinesi / cezve ocağı koy' : 'Ocak / ızgara / fırın koy') : '', st }; }
  const machines = b.it.filter(i => BIZI.fab[i[0]]?.m).length; return { open: has('depo') && machines > 0, why: !has('depo') ? (b.k === 'farm' ? 'Yem & tohum ambarı koy' : 'Hammadde deposu koy') : !machines ? (b.k === 'farm' ? 'Kümes, tarla ya da ahır koy' : 'Bir üretim makinesi koy') : '', machines }; }
function ambiance(b) { let a = 0; for (const i of b.it) a += BIZI.rest[i[0]]?.dec || 0; return a; }
function menuFor(b, st) { return (b.menu || (b.k === 'cafe' ? ['turk', 'espresso'] : ['cay', 'corba'])).filter(k => DISH[k] && st.has(DISH[k].st)); }
function wageOf(b) { let w = 0; for (const u of UPG[b.k]) if (u.wage) w += (b.up[u.k] || 0) * u.wage; return w; }
const spd = b => RL(b.k) ? 1 + 0.15 * (b.up.train || 0) : 1 + 0.2 * (b.up.maint || 0);
// soyut gelir (oyuncu uzaktayken / oyun kapalıyken): tamamen personelle dönüyorsa dakikalık net
function autoRatePerMin(b) { const S = bizState(b); if (!S.open) return 0;
  if (RL(b.k)) { if (!(b.up.waiter > 0 && b.up.cook > 0)) return 0; const menu = menuFor(b, S.st); if (!menu.length) return 0; const avgP = menu.reduce((a, k) => a + DISH[k].p, 0) / menu.length, avgT = menu.reduce((a, k) => a + DISH[k].t, 0) / menu.length;
    const seats = b.it.reduce((a, i) => a + (BIZI.rest[i[0]]?.seats?.length || 0), 0), p = PLOTS[b.id - 1]; const lam_ = arrivalPerMin(b, p, ambiance(b));
    const cap = Math.min(seats * 1.2, b.up.waiter * 4 * spd(b), Math.min(b.up.cook, S.st.size) * 60 / avgT * spd(b)); const tip = Math.min(0.3, ambiance(b) / 200);
    return Math.min(lam_, cap) * avgP * (1 + tip) + motoRate(b) - wageOf(b); }
  return fabRate(b) - wageOf(b); }
function arrivalPerMin(b, p, amb) { return 3.2 * (0.45 + (b.rating ?? 3) / 5) * (1 + amb / 80) * (0.7 + 0.6 * p.loc) * ((b.adT || 0) > Date.now() ? 1.6 : 1); }
function motoRate(b) { return (b.up.cook > 0) ? [0, 40, 90, 180][b.up.moto || 0] : 0; }
function fabRate(b) { const ms = b.it.filter(i => BIZI.fab[i[0]]?.m).map(i => BIZI.fab[i[0]].m).sort((a, c) => c.val - c.raw - (a.val - a.raw)); const pk = b.it.some(i => i[0] === 'paket') ? 1.3 : 1; let r = 0;
  if (!(b.up.sales > 0)) return 0; ms.slice(0, b.up.worker || 0).forEach(m => { r += 60 / (m.t / spd(b)) * (m.val * pk - m.raw); }); return Math.min(r, 60 / 35 * TRUCKCAP[b.up.truck || 0] * 400); }
function newBizData(p, k, nm) { return { id: p.id, k, nm, it: [], up: {}, menu: k === 'cafe' ? ['turk', 'espresso'] : ['cay', 'corba'], rating: 3, stock: 0, made: 0, sold: 0, earned: 0 }; }

// NPC yardımcıları
function npcChar(shirt, sv, opts) { const ch = makeChar(shirt, SKIN[Math.abs(sv) % 5], Object.assign(charLook(sv), opts || {})); ch.userData.lk = opts?.pants ? [shirt, sv, opts.pants] : [shirt, sv]; return ch; }
// ---------- online: işletmedeki müşteri/personel diğer oyunculara da görünsün (sahibi 5 Hz yollar, host dağıtır) ----------
let NPC_NID = 0; const RNPC = {}; let bzT = 0;
function bzPack(sim, full) { const out = [], sent = sim.bzSent || (sim.bzSent = new Set());
  for (const o of sim.npcs) { if (!o.nid) o.nid = ++NPC_NID; const pose = o.st === 'eat' ? 2 : (o.st === 'order' || o.st === 'food') ? 1 : 0;
    const e = [o.nid, Math.round(o.u * 10), Math.round(o.v * 10), Math.round((o.ch.rotation.y || 0) * 100), pose, o.bt || 0]; if (full || !sent.has(o.nid)) { const L = o.ch.userData.lk; if (L) e.push(L); sent.add(o.nid); } out.push(e); }
  return out; }
function bzSend(dt) { if (net.mode === 'solo') return; bzT -= dt; if (bzT > 0) return; bzT = 0.2; const others = Object.values(net.others); if (!others.length) return; bzSend.k = ((bzSend.k || 0) + 1) % 10;
  for (const id in ECO.biz) { if (!isMine(+id)) continue; const v = PV[id], sim = v?.sim; if (!sim) continue; const p = sim.p; if (!others.some(o => (o.target.x - p.x) ** 2 + (o.target.z - p.z) ** 2 < 250 * 250)) { sim.bzSent = null; continue; }
    net.send({ t: 'bz', id: +id, n: bzPack(sim, bzSend.k === 0) }); } }
function bzRelay(pid, m) { const p = PLOTS[m.id - 1]; if (!p) return; if (pid !== net.myId) bzRecv(m); for (const cn of net.conns) { if (!cn.open || cn.pid === pid) continue; const o = net.others[cn.pid]; if (o && (o.target.x - p.x) ** 2 + (o.target.z - p.z) ** 2 > 260 * 260) continue; cn.send(m); } }
function bzRecv(m) { if (isMine(m.id)) return; const v = PV[m.id]; if (!v || !v.g.visible) return; const R = RNPC[m.id] || (RNPC[m.id] = { map: new Map(), g: v.g }); R.t = performance.now();
  if (R.g !== v.g) { for (const r of R.map.values()) v.g.add(r.ch); R.g = v.g; } const seen = new Set();
  for (const e of m.n) { const [nid, u, vv, ry, pose, bt, L] = e; seen.add(nid); let r = R.map.get(nid);
    if (!r) { if (!L) continue; const ch = npcChar(L[0], L[1], L[2] ? { pants: L[2] } : undefined); r = { ch, u: u / 10, v: vv / 10, tu: u / 10, tv: vv / 10, yaw: ry / 100, t: 0, ph: 0 }; ch.position.set(r.u, 0.11, r.v); v.g.add(ch); R.map.set(nid, r); }
    r.tu = u / 10; r.tv = vv / 10; r.tyaw = ry / 100; r.pose = pose; setBubble(r, bt || null); }
  for (const [nid, r] of R.map) if (!seen.has(nid)) { v.g.remove(r.ch); R.map.delete(nid); } }
function stepRemoteNpcs(dt) { const now = performance.now();
  for (const id in RNPC) { const R = RNPC[id]; if (now - R.t > 3000 || isMine(+id)) { for (const r of R.map.values()) R.g.remove(r.ch); delete RNPC[id]; continue; } if (!R.g.visible) continue;
    for (const r of R.map.values()) { const dx = r.tu - r.u, dz = r.tv - r.v, d = Math.hypot(dx, dz), k = Math.min(1, dt * 8); r.u += dx * k; r.v += dz * k; r.t += dt;
      let dy = (r.tyaw ?? r.yaw) - r.ch.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.ch.rotation.y += dy * Math.min(1, dt * 10); r.ch.position.set(r.u, 0.11, r.v);
      if (r.pose) sitPose(r.ch, r.t, r.pose === 2); else { const mv = d > 0.03; r.ph += dt * 7 * (mv ? 1 : 0); animChar(r.ch, r.ph, mv ? 0.55 : 0, dt); } } } }

function sitPose(ch, t, eat) { const U = ch.userData, L = U.limbs; rigPx(ch); U.body.position.set(0, 0.52, 0); U.body.rotation.set(0, 0, 0); L.lL.rotation.set(-1.45, 0, -0.05); L.lR.rotation.set(-1.45, 0, 0.05); L.kL.rotation.x = 1.5; L.kR.rotation.x = 1.5;
  U.chest.rotation.set(0.08, 0, 0); const e = eat ? Math.max(0, Math.sin(t * 5)) : 0; L.aL.rotation.set(-0.7, 0, -0.1); L.aR.rotation.set(-0.7 - e * 0.6, 0, 0.1); L.eL.rotation.x = -0.9; L.eR.rotation.x = -0.9 - e * 0.8; U.head.rotation.set(0.15 + e * 0.1, 0, 0); }
function workPose(ch, t, k = 1) { const U = ch.userData, L = U.limbs; animChar(ch, 0, 0, 0.016); rigPx(ch, true); const s = Math.sin(t * 7 * k); L.aL.rotation.set(-0.9 + s * 0.25, 0, -0.15); L.aR.rotation.set(-0.9 - s * 0.25, 0, 0.15); L.eL.rotation.x = -0.6; L.eR.rotation.x = -0.6; U.chest.rotation.x = 0.18; U.head.rotation.x = 0.25; }
const bubbleTex = {}; function bubble(txt) { if (!bubbleTex[txt]) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 56, 50, 0, 7); g.fill(); g.beginPath(); g.moveTo(52, 100); g.lineTo(64, 124); g.lineTo(76, 100); g.fill(); g.font = '60px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 64, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; bubbleTex[txt] = new THREE.SpriteMaterial({ map: t, depthTest: true }); }
  const s = new THREE.Sprite(bubbleTex[txt]); s.scale.set(0.55, 0.55, 1); return s; }
function setBubble(o, txt) { if (o.bt === txt) return; if (o.bub) { o.ch.remove(o.bub); o.bub = null; } o.bt = txt; if (txt) { o.bub = bubble(txt); o.bub.position.y = 2.35; o.ch.add(o.bub); } }
function walkTo(o, pts, sp = 1.5) { o.path = pts || []; o.pi = 0; o.sp = sp; }
function stepWalker(o, dt, sim) { if (!o.path || o.pi >= o.path.length) { animChar(o.ch, o.ph || 0, 0, dt); return true; } const [tu, tv] = o.path[o.pi]; const du = tu - o.u, dv = tv - o.v, L = Math.hypot(du, dv);
  if (L < 0.08) { o.pi++; return o.pi >= o.path.length; } const st = Math.min(L, o.sp * dt); o.u += du / L * st; o.v += dv / L * st; o.yaw = Math.atan2(du, dv); o.ph = (o.ph || 0) + dt * o.sp * 2.3; animChar(o.ch, o.ph, 0.5, dt); placeNpc(o, sim); return false; }
function placeNpc(o, sim) { o.ch.position.set(o.u, 0.11, o.v); o.ch.rotation.y = o.yaw; }
function addNpc(sim, ch, u, v) { const o = { ch, u, v, yaw: 0, t: 0 }; sim.v.g.add(ch); placeNpc(o, sim); sim.npcs.push(o); return o; }
function dropNpc(sim, o) { sim.v.g.remove(o.ch); sim.npcs = sim.npcs.filter(x => x !== o); }
function doorIn(kind) { const S = BSPEC[kind]; return [0, S.cv + S.D / 2 - 0.6]; }
function doorOut(kind) { const S = BSPEC[kind]; return [0, S.cv + S.D / 2 + 1.2]; }
function pathFromDoor(sim, kind, u, v) { const G = sim.G || (sim.G = cellsOf(sim)); const a = cellOf(kind, ...doorIn(kind)), b = cellOf(kind, u, v); const p = astar(kind, G, a, b); return p ? [doorOut(kind), doorIn(kind), ...p, [u, v]] : null; }
function pathInside(sim, kind, fu, fv, u, v) { const G = sim.G || (sim.G = cellsOf(sim)); const p = astar(kind, G, cellOf(kind, fu, fv), cellOf(kind, u, v)); return p ? [...p, [u, v]] : [[u, v]]; }

// restoran simülasyonu (oyuncu yakındayken NPC'lerle, uzaktayken soyut)
function stepRest(sim, b, dt, near) { const p = sim.p, S = bizState(b); sim.S = S; sim.G = sim.G || cellsOf(sim);
  if (!near || !S.open) { if (sim.cust.length || sim.staff.length) clearNpcs(sim); if (S.open && !near) { const r = autoRatePerMin(b) + wageOf(b); if (r > 0) bank(sim, b, r * dt / 60); } return; }
  const seats = sim.seats || (sim.seats = seatList(sim)), sts = sim.sts || (sim.sts = stations(sim)); const amb = ambiance(b), menu = menuFor(b, S.st); const k = spd(b);
  // personel
  ensureStaff(sim, b, sts);
  // müşteri gelişi
  sim.spawnT -= dt; const used = new Set(sim.cust.map(c => c.seat.key));
  if (sim.spawnT <= 0) { sim.spawnT = 60 / arrivalPerMin(b, p, amb) * (0.6 + Math.random() * 0.8); const free = seats.filter(s => !used.has(s.key));
    if (free.length && menu.length && sim.cust.length < 24) { const seat = free[Math.floor(Math.random() * free.length)], sv = (Math.random() * 1e6) | 0; const path = pathFromDoor(sim, 'rest', seat.u, seat.v);
      if (path) { const su = (Math.random() - 0.5) * PW * 0.8, c = addNpc(sim, npcChar(PED_SHIRTS[sv % PED_SHIRTS.length], sv), su, PD / 2 - 0.5); c.seat = seat; c.st = 'come'; c.dish = menu[Math.floor(Math.random() * menu.length)]; walkTo(c, [[su, BSPEC.rest.cv + BSPEC.rest.D / 2 + 1.8], ...path], 1.5); c.wait = 0; sim.cust.push(c); } } }
  for (const c of [...sim.cust]) { c.t += dt;
    if (c.st === 'come') { if (stepWalker(c, dt, sim)) { c.st = 'order'; c.wait = 0; c.yaw = c.seat.yaw; c.u = c.seat.u; c.v = c.seat.v; placeNpc(c, sim); setBubble(c, '📝'); } continue; }
    if (c.st === 'order' || c.st === 'food') { sitPose(c.ch, c.t, false); c.wait += dt; if (c.wait > (c.st === 'order' ? 50 : 100)) { leaveCust(sim, b, c, true); } continue; }
    if (c.st === 'eat') { sitPose(c.ch, c.t, true); c.eatT -= dt; if (c.eatT <= 0) { const D_ = DISH[c.dish], tip = Math.round(D_.p * Math.min(0.3, amb / 200) * ((b.rating ?? 3) / 5)); const [x, z] = p2w(p, c.u, c.v); bank(sim, b, D_.p + tip, x, z, D_.n);
        b.rating = Math.max(1, Math.min(5, (b.rating ?? 3) * 0.9 + Math.max(1, 5 - c.waited / 25) * 0.1)); b.served = (b.served || 0) + 1; leaveCust(sim, b, c, false); } continue; }
    if (c.st === 'leave') { if (stepWalker(c, dt, sim)) { dropNpc(sim, c); sim.cust = sim.cust.filter(x => x !== c); } } }
  // istasyonlar: pişirme
  for (const s of sts) { if (s.cook && s.cook.ord) { s.cook.prog += dt * (s.cook.staff ? k : 1); const ord = s.cook.ord; if (s.cook.prog >= DISH[ord.dish].t) { s.ready = ord; ord.st = 'ready'; s.cook = null; showPlate(sim, s, true); } } }
  for (const s of sts) setStationBubble(s);
  // personelin işleri
  for (const w of sim.staff) stepStaff(sim, b, w, dt, sts, k);
  // paket servis
  if (motoRate(b) > 0) bank(sim, b, motoRate(b) * dt / 60); }
function leaveCust(sim, b, c, angry) { setBubble(c, angry ? '😠' : '😊'); if (c.plate) { c.ch.remove(c.plate); c.plate = null; } if (angry) { b.rating = Math.max(1, (b.rating ?? 3) * 0.9 + 0.1); sim.orders = sim.orders.filter(o => o.cust !== c); for (const s of sim.sts || []) { if (s.ready && s.ready.cust === c) { s.ready = null; showPlate(sim, s, false); } if (s.cook && s.cook.ord.cust === c) s.cook = null; } if (sim.carry && sim.carry.cust === c) sim.carry = null; }
  c.st = 'leave'; resetPose(c.ch); const path = pathInside(sim, 'rest', c.u, c.v, ...doorIn('rest')); walkTo(c, [...path, doorOut('rest'), [(Math.random() - 0.5) * PW * 0.8, PD / 2 + 0.5]], 1.6); setTimeout(() => setBubble(c, null), 1500); }
function clearNpcs(sim) { for (const o of sim.npcs) sim.v.g.remove(o.ch); sim.npcs = []; sim.cust = []; sim.staff = []; sim.orders = []; sim.carry = null; for (const s of sim.sts || []) { s.cook = null; s.ready = null; s.cookStaff = null; showPlate(sim, s, false); } }
function showPlate(sim, s, on) { if (on && !s.plate) { const g = new THREE.Group(); cy(g, 0.22, 0.03, '#fafafa', 0, 0, 0); sp(g, 0.13, '#a1572a', 0, 0.06, 0).scale.set(0.16, 0.08, 0.14); g.position.set(s.cx, 1.05, s.cz); sim.v.g.add(g); s.plate = g; } else if (!on && s.plate) { sim.v.g.remove(s.plate); s.plate = null; } }
function setStationBubble(s) { const t = s.ready ? '🍽️' : s.cook ? '⏳' : null; if (s.sbt === t) return; s.sbt = t; if (s.sb) { s.mesh.remove(s.sb); s.sb = null; } if (t) { s.sb = bubble(t); s.sb.position.set(0, 2.9, 0); s.mesh.add(s.sb); } }
function ensureStaff(sim, b, sts) { const want = { waiter: Math.min(4, b.up.waiter || 0), cook: Math.min(3, b.up.cook || 0) }; if (sim.unpaid) { want.waiter = want.cook = 0; }
  for (const role of ['waiter', 'cook']) { let have = sim.staff.filter(w => w.role === role); while (have.length > want[role]) { const w = have.pop(); dropNpc(sim, w); sim.staff = sim.staff.filter(x => x !== w); if (w.st) w.st.cookStaff = null; }
    while (have.length < want[role]) { const sv = (Math.random() * 1e6) | 0; const kasa = sim.v.items.find(x => x.it[0] === 'kasa'); const [u, v] = kasa ? accessPt('rest', sim.G || (sim.G = cellsOf(sim)), kasa) : doorIn('rest');
      const w = addNpc(sim, npcChar(role === 'cook' ? '#fafafa' : '#212121', sv, { pants: role === 'cook' ? '#eeeeee' : '#111' }), u, v); w.role = role; w.task = null; w.home = [u, v]; have.push(w); sim.staff.push(w); } }
  // aşçıları istasyonlara dağıt
  const cooks = sim.staff.filter(w => w.role === 'cook'); cooks.forEach((w, i) => { const s = sts[i % Math.max(1, sts.length)]; if (s && w.st !== s) { if (w.st) w.st.cookStaff = null; w.st = s; s.cookStaff = w; const [u, v] = accessPt('rest', sim.G, s); walkTo(w, pathInside(sim, 'rest', w.u, w.v, u, v), 1.8); w.at = [u, v]; } }); }
function stepStaff(sim, b, w, dt, sts, k) { w.t += dt;
  if (w.role === 'cook') { const s = w.st; if (!s) return; if (stepWalker(w, dt, sim)) { const [u, v] = w.at; w.yaw = Math.atan2(s.cx - u, s.cz - v); placeNpc(w, sim);
      if (!s.cook && !s.ready) { const i = sim.orders.findIndex(o => o.st === 'queued' && DISH[o.dish].st === BIZI.rest[s.it[0]].st); if (i >= 0) { const o = sim.orders[i]; o.st = 'cooking'; s.cook = { ord: o, prog: 0, staff: 1 }; } }
      if (s.cook) workPose(w.ch, w.t, 1); else animChar(w.ch, 0, 0, dt); } return; }
  // garson
  if (w.task && stepWalker(w, dt, sim)) { const T = w.task; w.task = null;
    if (T.k === 'take' && T.c.st === 'order') { T.c.st = 'food'; T.c.waited = T.c.wait; T.c.wait = 0; setBubble(T.c, '⏳'); sim.orders.push({ cust: T.c, dish: T.c.dish, st: 'queued' }); }
    else if (T.k === 'pick' && T.s.ready === T.o) { T.s.ready = null; showPlate(sim, T.s, false); w.hold = T.o; const c = T.o.cust; if (c.st === 'food') { const pt = [c.u + Math.sin(c.yaw + Math.PI) * 0.0, c.v]; w.task = { k: 'serve', c, o: T.o }; const ap = nearFree(sim, c.u, c.v); walkTo(w, pathInside(sim, 'rest', w.u, w.v, ap[0], ap[1]), 2.0 * k); } else w.hold = null; }
    else if (T.k === 'serve') { serveCust(sim, T.c, T.o); w.hold = null; }
    else if (T.k === 'home') {} }
  if (w.task) return; animChar(w.ch, 0, 0, dt);
  // yeni iş: hazır yemek > sipariş al > yerine dön
  const claimed = new Set(sim.staff.map(x => x.task && (x.task.o || x.task.c)).filter(Boolean));
  for (const s of sts) if (s.ready && !claimed.has(s.ready)) { const [u, v] = accessPt('rest', sim.G, s); w.task = { k: 'pick', s, o: s.ready }; walkTo(w, pathInside(sim, 'rest', w.u, w.v, u, v), 2.0 * k); return; }
  const c = sim.cust.find(c => c.st === 'order' && !claimed.has(c) && c.wait > 1.5); if (c) { const ap = nearFree(sim, c.u, c.v); w.task = { k: 'take', c }; walkTo(w, pathInside(sim, 'rest', w.u, w.v, ap[0], ap[1]), 2.0 * k); return; }
  if (Math.hypot(w.u - w.home[0], w.v - w.home[1]) > 0.5) { w.task = { k: 'home' }; walkTo(w, pathInside(sim, 'rest', w.u, w.v, ...w.home), 1.6); } }
function nearFree(sim, u, v) { const S = BSPEC.rest, G = sim.G; let best = [u, v], bd = 1e9; const [ci, cj] = cellOf('rest', u, v); for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) { if (i < 0 || j < 0 || i >= S.W || j >= S.D || G[j * S.W + i]) continue; const cu = -S.W / 2 + i + 0.5, cv_ = S.cv - S.D / 2 + j + 0.5, d = Math.hypot(cu - u, cv_ - v); if (d < bd) { bd = d; best = [cu, cv_]; } } return best; }
function serveCust(sim, c, o) { if (c.st !== 'food') return; c.st = 'eat'; c.eatT = 7 + Math.random() * 4; c.waited = (c.waited || 0) + c.wait; setBubble(c, null); sim.orders = sim.orders.filter(x => x !== o);
  const pl = new THREE.Group(); cy(pl, 0.2, 0.02, '#fafafa', 0, 0, 0); sp(pl, 0.12, '#a1572a', 0, 0.05, 0).scale.set(0.14, 0.07, 0.12); pl.position.set(Math.sin(c.yaw) * 0.42, 0.68, Math.cos(c.yaw) * 0.42); pl.rotation.y = -c.yaw; c.ch.add(pl); c.plate = pl; }
function bank(sim, b, v, x, z, label) { b.earned = (b.earned || 0) + v; sim.inc.push([performance.now(), v]); v -= ortCut(b, v); if (x !== undefined) addMoney(v, x, z, label); else { sim.acc = (sim.acc || 0) + v; if (sim.acc >= 1) { addMoney(Math.floor(sim.acc)); sim.acc -= Math.floor(sim.acc); } } }
// ---------- ORTAKLIK: işletmeye arkadaşını yüzdeyle ortak et ----------
// b.ort = [{ n: nick, pct, owed: birikmiş pay, paid: ödenen }]. İşletmenin kazandığı her liradan ortağın yüzdesi ayrılır ("owed"),
// ikiniz aynı odadayken otomatik olarak onun hesabına aktarılır (onay gelene kadar tekrar denenir, aynı ödeme iki kez yazılmaz).
const ORT_MAX = 90, nkey = n => String(n || '').trim().toLocaleLowerCase('tr-TR');
const ortPct = b => (b.ort || []).reduce((a, o) => a + o.pct, 0);
function ortCut(b, v) { if (!b.ort || !b.ort.length || v <= 0) return 0; let tot = 0; for (const o of b.ort) { const s = v * o.pct / 100; o.owed = (o.owed || 0) + s; tot += s; } ecoDirty = true; return tot; }
function pidByName(n) { if (net.mode === 'solo') return null; const k = nkey(n); for (const [id, o] of Object.entries(net.others)) if (nkey(o.name) === k) return id; return null; }
function ortSend(m) { if (net.mode !== 'solo') net.send(m); }
let ortT = 0;
function stepOrt() { const now = Date.now(); if (now - ortT < 4000) return; ortT = now; if (net.mode === 'solo') return; // gerçek saatle: düşük FPS'te oyun zamanı yavaşlıyor
  for (const id in ECO.biz) { const b = ECO.biz[id]; if (!b.ort && !b.ortOld) continue;
    for (const o of [...(b.ort || []), ...(b.ortOld || [])]) { const pid = pidByName(o.n); if (!pid) continue;
      if (o.pend && now - o.pend.t < 6000) continue; if (!o.pend) { if ((o.owed || 0) < 1) continue; o.pend = { id: 'p' + Math.random().toString(36).slice(2, 10), v: Math.floor(o.owed) }; }
      o.pend.t = now; ortSend({ t: 'pay', to: pid, id: o.pend.id, v: o.pend.v, bn: b.nm, pct: o.pct, k: b.k }); }
    if (b.ortOld) { b.ortOld = b.ortOld.filter(o => o.pend || (o.owed || 0) >= 1); if (!b.ortOld.length) delete b.ortOld; } } }
// gelen ortaklık mesajları (host üzerinden: fp = gönderenin id'si, fn = gönderenin nick'i)
function ortMsg(m) { if (m.t === 'pay') { const v = Math.max(0, Math.min(1e7, Math.floor(+m.v || 0))); ECO.payIds = ECO.payIds || [];
    if (!ECO.payIds.includes(m.id)) { ECO.payIds.push(m.id); if (ECO.payIds.length > 200) ECO.payIds.splice(0, ECO.payIds.length - 200); ECO.ort = ECO.ort || {};
      const key = nkey(m.fn) + '|' + m.bn, r = ECO.ort[key] || (ECO.ort[key] = { o: m.fn, bn: m.bn, k: m.k, got: 0 }); r.pct = m.pct; r.got += v; r.t = Date.now();
      if (v > 0) { addMoney(v); toast('🤝 ' + m.fn + ' · ' + m.bn + ': +' + fmtTL(v) + ' ortaklık payın (%' + m.pct + ')', 3500); } saveEco(); }
    ortSend({ t: 'payack', to: m.fp, id: m.id }); }
  else if (m.t === 'payack') { for (const id in ECO.biz) { const b = ECO.biz[id]; for (const o of [...(b.ort || []), ...(b.ortOld || [])]) if (o.pend && o.pend.id === m.id) { o.owed = Math.max(0, (o.owed || 0) - o.pend.v); o.paid = (o.paid || 0) + o.pend.v; o.pend = null; saveEco(); } } }
  else if (m.t === 'pinv') { ECO.ort = ECO.ort || {}; const key = nkey(m.fn) + '|' + m.bn, r = ECO.ort[key] || (ECO.ort[key] = { o: m.fn, bn: m.bn, k: m.k, got: 0 }); const ch = r.pct != null && r.pct !== m.pct; r.pct = m.pct; saveEco();
    toast(ch ? '🤝 ' + m.fn + ' · ' + m.bn + ': ortaklık payın %' + m.pct + ' oldu' : '🤝 ' + m.fn + ' seni ' + m.bn + ' işletmesine %' + m.pct + ' ortak yaptı!', 5000); }
  else if (m.t === 'prem') { if (ECO.ort) { const key = nkey(m.fn) + '|' + m.bn; if (ECO.ort[key]) ECO.ort[key].pct = 0; saveEco(); } toast('🤝 ' + m.fn + ' seni ' + m.bn + ' ortaklığından çıkardı', 4000); } }
function ortTab(b, sim, inc5, mins) { const ps = b.ort || [], tot = ortPct(b), perMin = inc5 / mins, auto = Math.max(0, autoRatePerMin(b));
  const online = net.mode === 'solo' ? [] : Object.values(net.others).filter(o => o.name && !ps.some(x => nkey(x.n) === nkey(o.name)) && nkey(o.name) !== nkey(me.name));
  let h = `<p class="bi">Arkadaşını işletmene <b>ortak</b> et: işletmenin kazandığı her liradan seçtiğin yüzde ona gider. Payı birikir ve ikiniz aynı odadayken <b>otomatik</b> onun hesabına aktarılır.</p>`;
  h += `<div class="stats"><div><b>%${tot}</b><span>Ortaklara giden</span></div><div><b>%${100 - tot}</b><span>Sana kalan</span></div><div><b>${fmtTL(perMin * (100 - tot) / 100)}</b><span>Sana / dk (son dakikalar)</span></div><div><b>${fmtTL(ps.reduce((a, o) => a + (o.paid || 0), 0))}</b><span>Ortaklara ödenen</span></div></div>`;
  h += '<div class="list" style="margin-top:10px">' + (ps.length ? ps.map((o, i) => { const on = !!pidByName(o.n);
    return `<div class="row"><div><b>${on ? '🟢' : '⚪'} ${esc(o.n)} <small>%${o.pct}</small></b><span>Bekleyen pay ${fmtTL(o.owed || 0)} · ödenen ${fmtTL(o.paid || 0)} · dakikada ~${fmtTL(perMin * o.pct / 100)}${on ? '' : ' · odada değil (pay birikiyor)'}</span></div>
      <button class="btn ghost" data-op="${i}" data-d="-5">−5%</button><button class="btn ghost" data-op="${i}" data-d="5">+5%</button><button class="btn ghost" data-orm="${i}">Çıkar</button></div>`; }).join('') : '<div class="row"><div><b>Henüz ortağın yok</b><span>Aşağıdan bir arkadaşını seç, yüzdesini ayarla ve ortak ekle.</span></div></div>') + '</div>';
  const left = ORT_MAX - tot;
  if (left >= 5) h += `<div class="row" style="margin-top:10px;flex-wrap:wrap"><div style="min-width:180px"><b>➕ Ortak ekle</b><span>${online.length ? 'Odadaki oyunculardan seç ya da nick yaz' : 'Ortağın nick\'ini yaz (odada olunca payı aktarılır)'}</span></div>
    ${online.length ? `<select id="ortSel" style="padding:9px;border-radius:8px;border:0;font-size:14px"><option value="">Oyuncu seç…</option>${online.map(o => `<option>${esc(o.name)}</option>`).join('')}</select>` : ''}
    <input id="ortNick" maxlength="20" placeholder="nick" style="width:120px"><label style="display:flex;align-items:center;gap:6px;font-size:13px">%<input type="range" id="ortPct" min="5" max="${left}" step="5" value="${Math.min(25, left)}" style="width:110px"><b id="ortPctV">${Math.min(25, left)}</b></label><button class="btn" data-oadd="1">Ortak ekle</button></div>`;
  else h += '<p class="mut">Ortaklara en fazla %' + ORT_MAX + ' verebilirsin.</p>';
  // hesap makinesi: tutar yaz, kimin ne alacağını gör
  h += `<div class="row" style="margin-top:10px;flex-direction:column;align-items:stretch"><div><b>🧮 Pay hesaplayıcı</b><span>Bir kazanç tutarı yaz, kime ne düşeceğini gör. Tahminler: saatte ~${fmtTL(perMin * 60)} (son dakikalar), otomatikte ${fmtTL(auto * 60)}/saat</span></div>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><input id="ortCalc" type="number" min="0" step="100" value="${Math.max(1000, Math.round(perMin * 60 / 100) * 100)}" style="width:140px"><button class="btn ghost" data-oc="${Math.round(perMin * 60)}">Saatlik kazanç</button><button class="btn ghost" data-oc="${Math.round(auto * 60 * 24)}">Günlük (otomatik)</button><button class="btn ghost" data-oc="${Math.round(b.earned || 0)}">Toplam kazanç</button></div>
    <div id="ortRes" style="margin-top:6px"></div></div>`;
  h += `<p class="mut">Payı yalnızca sen ortaklara ayırırsın, işletmeyi yine sen yönetirsin. Ortak çıkarılırsa birikmiş payı yine de ödenir. Ortak olduğun işletmeleri B → İşletmelerim'de görürsün.</p>`;
  return h; }
function ortCalcRender(b) { const el = $('ortRes'), inp = $('ortCalc'); if (!el || !inp) return; const v = Math.max(0, +inp.value || 0), ps = b.ort || [], tot = ortPct(b);
  el.innerHTML = '<div class="list">' + ps.map(o => `<div class="row"><div><b>${esc(o.n)}</b><span>%${o.pct}</span></div><i>${fmtTL(v * o.pct / 100)}</i></div>`).join('') + `<div class="row"><div><b>Sen (${esc(me.name || 'sahip')})</b><span>%${100 - tot}</span></div><i style="color:#69f0ae">${fmtTL(v * (100 - tot) / 100)}</i></div></div>`; }
function ortWire(b) { const pr = $('ortPct'); if (pr) pr.oninput = () => { $('ortPctV').textContent = pr.value; }; const sel = $('ortSel'); if (sel) sel.onchange = () => { if (sel.value) $('ortNick').value = sel.value; };
  const ci = $('ortCalc'); if (ci) { ci.oninput = () => ortCalcRender(b); ci.addEventListener('keydown', e => e.stopPropagation()); } $('ortNick')?.addEventListener('keydown', e => e.stopPropagation()); ortCalcRender(b);
  onClicks({ '[data-oc]': d => { if (ci) { ci.value = d.oc; ortCalcRender(b); } },
    '[data-oadd]': () => { const n = ($('ortNick')?.value || '').trim().slice(0, 20), pct = +($('ortPct')?.value || 0); if (!n) { toast('Ortağın nick\'ini yaz ya da odadan seç'); return; }
      if (nkey(n) === nkey(me.name)) { toast('Kendini ortak yapamazsın 🙂'); return; } b.ort = b.ort || []; if (b.ort.some(o => nkey(o.n) === nkey(n))) { toast(n + ' zaten ortağın'); return; } if (ortPct(b) + pct > ORT_MAX) { toast('Toplam pay %' + ORT_MAX + '\'ı geçemez'); return; }
      const old = (b.ortOld || []).find(o => nkey(o.n) === nkey(n)); if (old) b.ortOld = b.ortOld.filter(o => o !== old);
      b.ort.push({ n, pct, owed: old ? old.owed || 0 : 0, paid: old ? old.paid || 0 : 0, pend: old ? old.pend || null : null }); saveEco(); const pid = pidByName(n); if (pid) ortSend({ t: 'pinv', to: pid, bn: b.nm, pct, k: b.k });
      toast('🤝 ' + n + ' artık %' + pct + ' ortağın' + (pid ? '' : ' (odaya gelince haber verilecek)'), 3000); openBizMenu('ort'); },
    '[data-op]': d => { const o = b.ort[+d.op]; if (!o) return; const np = Math.max(5, Math.min(o.pct + (+d.d), ORT_MAX - (ortPct(b) - o.pct))); if (np === o.pct) { toast('Toplam pay en fazla %' + ORT_MAX); return; } o.pct = np; saveEco(); const pid = pidByName(o.n); if (pid) ortSend({ t: 'pinv', to: pid, bn: b.nm, pct: np, k: b.k }); openBizMenu('ort'); },
    '[data-orm]': d => { const o = b.ort[+d.orm]; if (!o) return; b.ort.splice(+d.orm, 1); if (!b.ort.length) delete b.ort; if ((o.owed || 0) >= 1 || o.pend) (b.ortOld = b.ortOld || []).push(o); saveEco(); const pid = pidByName(o.n); if (pid) ortSend({ t: 'prem', to: pid, bn: b.nm }); toast(o.n + ' ortaklıktan çıkarıldı', 2000); openBizMenu('ort'); } }); }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// fabrika simülasyonu: makineler sayaçla çalışır (uzakta da aynı), yakındayken işçiler görünür
function stepFab(sim, b, dt, near) { const S = bizState(b); sim.S = S; if (!S.open) { if (sim.npcs.length) clearNpcs(sim); return; }
  const cap = 30 + 40 * b.it.filter(i => i[0] === 'raf').length, pk = b.it.some(i => i[0] === 'paket') ? 1.3 : 1, k = spd(b); sim.cap = cap;
  const ms = sim.v.items.filter(x => BIZI.fab[x.it[0]]?.m); const workers = sim.unpaid ? 0 : (b.up.worker || 0);
  // en kârlı makineler önce işçi alır
  const order = [...ms].sort((a, c) => { const A = BIZI.fab[a.it[0]].m, C = BIZI.fab[c.it[0]].m; return (C.val - C.raw) - (A.val - A.raw); }); order.forEach((x, i) => x.staffed = i < workers);
  for (const x of ms) { const M = BIZI.fab[x.it[0]].m; if (!x.run && x.staffed && b.stock < cap && ECO.money >= M.raw) { x.run = 1; x.prog = 0; addMoney(-M.raw); b.spentRaw = (b.spentRaw || 0) + M.raw; }
    if (x.run) { x.prog += dt * (x.staffed ? k : 1); if (x.prog >= M.t) { x.run = 0; b.stock = (b.stock || 0) + 1; b.made = (b.made || 0) + 1; b.val = (b.val || 0) + M.val * pk; ecoDirty = true; if (near) { const [wx, wz] = p2w(sim.p, x.cx, x.cz); puff(wx, 1.4, wz, FX.dust, 3, 0.3, 0.8, 0.5); } } } }
  // kamyon
  if (sim.truckAway > 0) { sim.truckAway -= dt; const T = sim.v.truck; if (T) { const ph = 1 - sim.truckAway / 35; T.visible = ph > 0.92 || ph < 0.08; T.position.x = PW / 2 - 6 + (ph < 0.5 ? ph : 1 - ph) * 30; } if (sim.truckAway <= 0 && T) { T.visible = true; T.position.x = PW / 2 - 6; } }
  else if (b.up.sales > 0 && !sim.unpaid && b.stock >= Math.min(TRUCKCAP[b.up.truck || 0], cap) * 0.5) sendTruck(sim, b);
  // işçi NPC'leri
  if (near) { const want = ms.filter(x => x.staffed).length; let ws = sim.staff; while (ws.length > want) { const w = ws.pop(); dropNpc(sim, w); }
    for (const x of ms) { if (!x.staffed) { if (x.w) { dropNpc(sim, x.w); sim.staff = sim.staff.filter(y => y !== x.w); x.w = null; } continue; } if (!x.w || !sim.npcs.includes(x.w)) { sim.G = sim.G || cellsOf(sim); const [u, v] = accessPt('fab', sim.G, x); const sv = (Math.random() * 1e6) | 0; x.w = addNpc(sim, npcChar('#1565c0', sv, { pants: '#263238' }), u, v); x.w.yaw = Math.atan2(x.cx - u, x.cz - v); placeNpc(x.w, sim); sim.staff.push(x.w); }
      x.w.t += dt; if (x.run) workPose(x.w.ch, x.w.t, k); else animChar(x.w.ch, 0, 0, dt); } }
  else if (sim.npcs.length) { clearNpcs(sim); for (const x of ms) x.w = null; } }
function sendTruck(sim, b) { if (sim.truckAway > 0) return false; const n = Math.min(b.stock || 0, TRUCKCAP[b.up.truck || 0]); if (n <= 0) return false; const per = (b.val || 0) / Math.max(1, b.stock); const v = Math.round(per * n);
  b.stock -= n; b.val = Math.max(0, (b.val || 0) - per * n); b.sold = (b.sold || 0) + n; sim.truckAway = 35; const [x, z] = p2w(sim.p, PW / 2 - 6, BSPEC.fab.cv + BSPEC.fab.D / 2 + 4); bank(sim, b, v, x, z, '🚚 ' + n + ' ürün'); return true; }

// tüm işletmeler: maaşlar, ilerleme
function stepBiz(dt) { if (!PLOTS.length) return; ecoSaveT -= dt; if (ecoSaveT <= 0) { ecoSaveT = 4; if (ecoDirty) saveEco(); }
  for (const id in ECO.biz) { if (!isMine(+id)) continue; const b = ECO.biz[id], v = PV[id]; if (!v || !v.sim) { const p = PLOTS[id - 1]; if (p) buildPV(p); continue; } const sim = v.sim; sim.b = b;
    const near = (sim.p.x - me.x) ** 2 + (sim.p.z - me.z) ** 2 < 160 * 160 && v.g.visible;
    // maaşlar dakikada bir
    sim.wageT -= dt; if (sim.wageT <= 0) { sim.wageT = 60; const w = wageOf(b); if (w > 0) { if (ECO.money >= w) { addMoney(-w); b.wages = (b.wages || 0) + w; if (sim.unpaid) toast(b.nm + ': maaşlar ödendi, personel işbaşında', 2500); sim.unpaid = false; } else { if (!sim.unpaid) toast('⚠️ ' + b.nm + ': maaş ödenemedi, personel çalışmıyor!', 3500); sim.unpaid = true; } } }
    if (RL(b.k)) stepRest(sim, b, dt, near); else stepFab(sim, b, dt, near);
    if (v.roof) { const [u, vv] = w2p(sim.p, me.x, me.z), S = BSPEC[b.k]; v.roof.visible = !(BUILD && BUILD.id === +id) && !(Math.abs(u) < S.W / 2 && vv > S.cv - S.D / 2 && vv < S.cv + S.D / 2); }
    const now = performance.now(); while (sim.inc.length && now - sim.inc[0][0] > 300000) sim.inc.shift(); }
  for (const id in PV) { const v = PV[id]; if (v.roof && !isMine(+id)) { const p = PLOTS[id - 1], o = PNET[id]; if (!o) continue; const [u, vv] = w2p(p, me.x, me.z), S = BSPEC[o.k]; v.roof.visible = !(Math.abs(u) < S.W / 2 && vv > S.cv - S.D / 2 && vv < S.cv + S.D / 2); } }
  stepOrt(); stepPops(dt); bzSend(dt); stepRemoteNpcs(dt); }
// çevrimdışı kazanç: sadece tamamen personelle dönen işletmeler, %30 verimle, en fazla 2 saat
function offlineEarnings() { const mins = Math.min(120, (Date.now() - (ECO.t || Date.now())) / 60000); if (mins < 1) return; let tot = 0; for (const id in ECO.biz) { const b = ECO.biz[id]; b.id = +id; b.up = b.up || {}; const r = autoRatePerMin(b); if (r > 0) { const v = r * mins * 0.3; tot += v - ortCut(b, v); b.earned = (b.earned || 0) + v; } }
  if (tot >= 1) { addMoney(Math.round(tot)); setTimeout(() => toast('💰 Sen yokken işletmelerin ' + fmtTL(tot) + ' kazandı', 5000), 2500); } }

// ---------- etkileşim (E tuşu) ----------
let BUILD = null, BIZUI = null;
const uiBlock = () => !!(BUILD || BIZUI || STYLE || SHOW || PHOTO.on);
function myPlotHere() { const p = plotAt(me.x, me.z); return p && isMine(p.id) ? p : null; }
function bizTarget() { if (me.dead || me.ride) return null; if (me.car) return placeTarget(true); const pt = placeTarget(); if (pt) return pt; const p = plotAt(me.x, me.z, 2); if (!p) return null; const o = plotOwner(p.id); const [u, v] = w2p(p, me.x, me.z);
  if (!o) return { p, k: 'buy', t: (IS_TOUCH ? 'İŞLET tuşu' : 'E') + (movable().length ? ': İşletmeni buraya kur / arsayı incele' : ': Satılık arsa ' + fmtTL(p.price) + ' (incele)') };
  if (o !== 'me') return null; const b = ECO.biz[p.id], v_ = PV[p.id], sim = v_ && v_.sim; if (!sim) return null;
  if (FL(b.k)) { const S = BSPEC.fab; if (Math.hypot(u - (PW / 2 - 6), v - (S.cv + S.D / 2 + 4)) < 5 && !(b.up.sales > 0)) return { p, k: 'truck', t: sim.truckAway > 0 ? 'Kamyon yolda (' + Math.ceil(sim.truckAway) + ' sn)' : (b.stock > 0 ? 'E: Kamyonu gönder (' + b.stock + ' ürün)' : 'Depoda ürün yok') };
    for (const x of v_.items) { const M = BIZI.fab[x.it[0]].m; if (!M || Math.hypot(u - x.cx, v - x.cz) > 2.6) continue; if (x.run) return { p, k: 'none', t: M.pr + ' üretiliyor… %' + Math.round(x.prog / M.t * 100) }; if (x.staffed) return null; return { p, k: 'make', x, t: 'E: ' + M.pr + ' üret (malzeme ' + fmtTL(M.raw) + ', değer ' + fmtTL(M.val) + ')' }; }
    return null; }
  // restoran
  if (!sim.S || !sim.S.open) return null; const near = (a, bb, r = 1.9) => Math.hypot(u - a, v - bb) < r;
  if (sim.carry) { const c = sim.carry.cust; if (c && near(c.u, c.v)) return { p, k: 'serve', c, t: 'E: ' + (b.k === 'cafe' ? 'Kahveyi' : 'Yemeği') + ' servis et (' + DISH[sim.carry.dish].n + ')' }; }
  for (const s of sim.sts || []) { if (!near(s.cx, s.cz, 2.3)) continue; if (s.ready && !sim.carry) return { p, k: 'pick', s, t: 'E: Hazır ' + (b.k === 'cafe' ? 'kahveyi' : 'yemeği') + ' al (' + DISH[s.ready.dish].n + ')' };
    if (!s.cook && !s.ready && !s.cookStaff) { const o = sim.orders.find(o => o.st === 'queued' && DISH[o.dish].st === BIZI.rest[s.it[0]].st); if (o) return { p, k: 'cook', s, o, t: 'E: ' + DISH[o.dish].n + (b.k === 'cafe' ? ' hazırla' : ' pişir') }; } }
  for (const c of sim.cust) if (c.st === 'order' && near(c.u, c.v)) return { p, k: 'take', c, t: 'E: Siparişi al' };
  return null; }
function bizUse() { if (bbKeyE()) return true; const T = bizTarget(); if (!T) return false; if (T.k === 'place') { T.use(); return true; } const sim = PV[T.p.id]?.sim, b = ECO.biz[T.p.id];
  switch (T.k) {
    case 'place': T.use(); return true;
    case 'buy': openBuy(T.p); return true;
    case 'truck': if (sim.truckAway <= 0 && b.stock > 0) sendTruck(sim, b); return true;
    case 'make': { const M = BIZI.fab[T.x.it[0]].m; if ((b.stock || 0) >= sim.cap) { toast('Depo dolu, kamyonu gönder'); return true; } if (!spend(M.raw)) return true; T.x.run = 1; T.x.prog = 0; b.spentRaw = (b.spentRaw || 0) + M.raw; return true; }
    case 'take': T.c.st = 'food'; T.c.waited = T.c.wait; T.c.wait = 0; setBubble(T.c, '⏳'); sim.orders.push({ cust: T.c, dish: T.c.dish, st: 'queued' }); toast('Sipariş: ' + DISH[T.c.dish].n, 1500); return true;
    case 'cook': T.o.st = 'cooking'; T.s.cook = { ord: T.o, prog: 0 }; return true;
    case 'pick': sim.carry = T.s.ready; T.s.ready = null; showPlate(sim, T.s, false); toast('Tabağı ' + (sim.carry.cust ? 'masaya götür' : 'götür'), 1500); return true;
    case 'serve': serveCust(sim, T.c, sim.carry); sim.carry = null; return true;
  } return T.k === 'none'; }

// ---------- arayüz ----------
function openUI(html, title) { BIZUI = true; document.exitPointerLock?.(); $('bizT').innerHTML = title; $('bizC').innerHTML = html; $('bizp').classList.remove('hidden'); for (const k in keys) keys[k] = false; input.mx = input.mz = 0; gun.fire = false; }
function closeUI() { BIZUI = null; $('bizp').classList.add('hidden'); if (!IS_TOUCH && !BUILD) canvas.requestPointerLock?.(); }
function onClicks(map) { for (const [sel, f] of Object.entries(map)) document.querySelectorAll(sel).forEach(e => e.onclick = ev => { ev.stopPropagation(); f(e.dataset, e); }); }
function openBuy(p) { const rest = p.price + BSPEC.rest.price, fab = p.price + BSPEC.fab.price, cafe = p.price + BSPEC.cafe.price, farm = p.price + BSPEC.farm.price; const ab = arrivalPerMin({ rating: 3 }, p, 0);
  openUI(`<p class="bi">Sanayi bölgesi · ${PW}×${PD} m · Konum ${stars(p.loc)}<br><span class="mut">Konum restoranına gelen müşteri sayısını etkiler (bu arsada dakikada ~${ab.toFixed(1)} müşteri).</span></p>
    <div class="bcards"><div class="bcard"><div class="ic">🍽️</div><b>Restoran kur</b><span>Masalar koy, müşteri gelsin, yemek pişir. Garson ve aşçı tutunca kendi kendine para kazanır.</span><em>${fmtTL(rest)}</em><input id="nmR" maxlength="18" placeholder="Restoran adı" value="${(me.name + ' Lokantası').slice(0, 18)}"><button class="btn" data-k="rest">Satın al ve kur</button></div>
    <div class="bcard"><div class="ic">🏭</div><b>Fabrika kur</b><span>Makine koy, ürün üret, kamyonla sat. İşçi ve satış müdürü tutunca otomatik çalışır.</span><em>${fmtTL(fab)}</em><input id="nmF" maxlength="18" placeholder="Fabrika adı" value="${(me.name + ' Sanayi').slice(0, 18)}"><button class="btn" data-k="fab">Satın al ve kur</button></div>
    <div class="bcard"><div class="ic">☕</div><b>Kahveci kur</b><span>Sadece kahve: Türk kahvesi, espresso, latte, soğuk kahveler. Küçük ve ucuz, müşteri çabuk gelir gider.</span><em>${fmtTL(cafe)}</em><input id="nmC" maxlength="18" placeholder="Kahveci adı" value="${(me.name + ' Kahve').slice(0, 18)}"><button class="btn" data-k="cafe">Satın al ve kur</button></div>
    <div class="bcard"><div class="ic">🚜</div><b>Çiftlik kur</b><span>Tavuk, koyun, inek besle; domates, buğday, çilek ek. Ürünleri kamyonla sat. Çiftçi tutunca kendi döner.</span><em>${fmtTL(farm)}</em><input id="nmT" maxlength="18" placeholder="Çiftlik adı" value="${(me.name + ' Çiftliği').slice(0, 18)}"><button class="btn" data-k="farm">Satın al ve kur</button></div></div>
    <p class="mut">Paran: ${fmtTL(ECO.money)} · Arsa ${fmtTL(p.price)} + bina</p>${movable().map(id => { const b = ECO.biz[id]; return `<div class="row mv"><div><b>🔒 ${KIC[b.k]} ${b.nm}</b><span>Bu odada henüz kurulmadı. Tüm eşyaları, menüsü ve personeliyle buraya kur.</span></div><button class="btn alt" data-mv="${id}">Ücretsiz buraya kur</button></div>`; }).join('')}`, '🏗️ Arsa #' + p.id + ' · ' + fmtTL(p.price));
  onClicks({ '[data-mv]': d => moveBiz(+d.mv, p), '.bcard button': d => { const nm = ($({ rest: 'nmR', fab: 'nmF', cafe: 'nmC', farm: 'nmT' }[d.k]).value.trim() || { rest: 'Lokanta', fab: 'Fabrika', cafe: 'Kahveci', farm: 'Çiftlik' }[d.k]).slice(0, 18); buyPlot(p, d.k, nm); } }); }
// online (Restaurant Tycoon 3 usulü): işletmeler hesabında durur, her odada boş bir arsaya E ile kurulur
function unplaceAll() { const ids = Object.keys(ECO.biz).map(Number); if (!ids.length) return; for (const id of ids) { REJ.add(id); refreshPlot(id); }
  setTimeout(() => toast('🏗️ İşletmelerin seninle geldi! Sanayi bölgesinde boş (yeşil) bir arsaya git, E ile kur. B: işletmelerim', 8000), 2500); }
function movable() { return Object.keys(ECO.biz).map(Number).filter(id => REJ.has(id)); }
function moveBiz(oldId, p) { const b = ECO.biz[oldId]; if (!b || plotOwner(p.id)) return;
  const done = () => { const other = ECO.biz[p.id]; delete ECO.biz[oldId]; if (other && other !== b) { other.id = oldId; ECO.biz[oldId] = other; } else REJ.delete(oldId); b.id = p.id; ECO.biz[p.id] = b; REJ.delete(p.id); saveEco(); refreshPlot(oldId); refreshPlot(p.id); closeUI(); toast('🏗️ ' + b.nm + ' buraya kuruldu!', 3500); netPlotUpdate(p.id); };
  if (net.mode === 'client') { net.buyCb = ok => ok ? done() : toast('Bu arsayı az önce başkası aldı'); net.host.send({ t: 'buy', id: p.id, k: b.k, nm: b.nm, n: me.name }); }
  else if (PNET[p.id] && PNET[p.id].o !== net.myId) toast('Bu arsa başkasının'); else done(); }
function buyPlot(p, k, nm) { const cost = p.price + BSPEC[k].price; if (ECO.money < cost) { toast('Paran yetmiyor: ' + fmtTL(cost) + ' lazım'); return; }
  const done = () => { if (!spend(cost)) return; ECO.biz[p.id] = newBizData(p, k, nm); REJ.delete(p.id); stat('biz'); addXP(120); saveEco(); refreshPlot(p.id); closeUI(); toast('🎉 ' + nm + ' senin! İçeri gir ve B ile işletme menüsünü aç', 4500); netPlotUpdate(p.id); };
  if (net.mode === 'client') { net.buyCb = ok => ok ? done() : toast('Bu arsayı az önce başkası aldı'); net.host.send({ t: 'buy', id: p.id, k, nm, n: me.name }); }
  else if (PNET[p.id] && PNET[p.id].o !== net.myId) toast('Bu arsa başkasının'); else done(); }
function openBizMenu(tab) { const p = myPlotHere(); if (!p) return openMyList(); const b = ECO.biz[p.id], sim = PV[p.id]?.sim; tab = tab || 'ozet';
  const tabs = RL(b.k) ? [['ozet', 'Özet'], ['insa', 'İnşa et'], ['menu', 'Menü'], ['pers', 'Personel & geliştirme'], ['ort', '🤝 Ortaklar']] : [['ozet', 'Özet'], ['insa', 'İnşa et'], ['pers', 'İşçi & geliştirme'], ['ort', '🤝 Ortaklar']];
  const S = bizState(b); let h = '<div class="tabs">' + tabs.map(([k, n]) => `<button class="${k === tab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('') + '</div>';
  const inc5 = sim ? sim.inc.reduce((a, e) => a + e[1], 0) : 0, mins = sim ? Math.max(1, Math.min(5, (performance.now() - (sim.inc[0]?.[0] || performance.now())) / 60000)) : 1;
  if (tab === 'ozet') { h += `<div class="stats"><div><b>${S.open ? '🟢 Açık' : '🔴 Kapalı'}</b><span>${S.open ? 'Çalışıyor' : S.why}</span></div><div><b>${fmtTL(b.earned || 0)}</b><span>Toplam kazanç</span></div><div><b>${fmtTL(inc5 / mins)}</b><span>Son dakikalarda / dk</span></div><div><b>${fmtTL(wageOf(b))}</b><span>Maaşlar / dk</span></div>`;
    if (RL(b.k)) h += `<div><b>${'★'.repeat(Math.round(b.rating ?? 3))}${'☆'.repeat(5 - Math.round(b.rating ?? 3))}</b><span>Puan</span></div><div><b>${ambiance(b)}</b><span>Ambiyans (dekor)</span></div><div><b>${b.served || 0}</b><span>Doyurulan müşteri</span></div><div><b>${b.it.reduce((a, i) => a + (BIZI.rest[i[0]]?.seats?.length || 0), 0)}</b><span>Sandalye</span></div>`;
    else h += `<div><b>${b.stock || 0} / ${sim?.cap || 30}</b><span>Depodaki ürün</span></div><div><b>${TRUCKCAP[b.up.truck || 0]}</b><span>Kamyon kapasitesi</span></div><div><b>${b.made || 0}</b><span>Üretilen</span></div><div><b>${b.sold || 0}</b><span>Satılan</span></div>`;
    h += `</div><p class="mut">${RL(b.k) ? 'Kendin çalıştır: müşterinin yanında E ile sipariş al, ocakta E ile pişir, hazır tabağı E ile alıp masaya götür. Garson + aşçı tutarsan sen yokken de kazanır.' : 'Kendin çalıştır: makinenin yanında E ile üret, kamyonun yanında E ile sat. İşçi + satış müdürü tutarsan sen yokken de kazanır.'}<br>Oyundan çıkınca tam otomatik işletmeler 2 saate kadar %30 verimle kazanmaya devam eder (şu an ${fmtTL(Math.max(0, autoRatePerMin(b)))}/dk).</p>
      <button class="btn" data-go="insa">🛠️ İnşa moduna geç</button>${FL(b.k) && !(b.up.sales > 0) ? `<button class="btn alt" data-tr="1">🚚 Kamyonu gönder (${b.stock || 0} ürün)</button>` : ''}`; }
  if (tab === 'menu') { const st = S.st; h += '<div class="list">' + Object.entries(DISH).filter(([, D]) => !!D.cafe === (b.k === 'cafe')).map(([k, D]) => { const has = (b.menu || []).includes(k), ok = st.has(D.st); const stn = { ocak: 'Ocak', izgara: 'Izgara', firin: 'Taş fırın', espresso: 'Espresso makinesi', cezve: 'Cezve ocağı', soguk: 'Soğuk kahve barı' }[D.st];
      return `<div class="row"><div><b>${D.n}</b><span>${fmtTL(D.p)} · ${D.t} sn · ${stn}${ok ? '' : ' (yok)'}</span></div>${has ? '<i>Menüde ✓</i>' : `<button class="btn" data-dish="${k}">${fmtTL(D.c)} tarifi al</button>`}</div>`; }).join('') + '</div><p class="mut">Müşteriler menüden ve sahip olduğun ocaklara göre sipariş verir. Pahalı yemek = daha çok para.</p>'; }
  if (tab === 'pers') { h += '<div class="list">' + UPG[b.k].map(u => { const l = u.temp ? 0 : (b.up[u.k] || 0), max = l >= u.max; const lab = u.temp ? ((b.adT || 0) > Date.now() ? 'Aktif: ' + Math.ceil(((b.adT) - Date.now()) / 60000) + ' dk' : '') : u.max > 1 ? `${l}/${u.max}` : (l ? 'Var' : '');
      return `<div class="row"><div><b>${u.n} ${lab ? '<small>' + lab + '</small>' : ''}</b><span>${u.d}${u.wage ? ' · maaş ' + fmtTL(u.wage) + '/dk' : ''}</span></div>${max ? '<i>Tamam ✓</i>' : `<button class="btn" data-up="${u.k}">${fmtTL(u.cost(l))}</button>`}${u.wage && l > 0 ? `<button class="btn ghost" data-fire="${u.k}">Çıkar</button>` : ''}</div>`; }).join('') + '</div>'; }
  if (tab === 'ort') h += ortTab(b, sim, inc5, mins);
  if (tab === 'insa') { closeUI(); startBuild(p); return; }
  openUI(h, (KIC[b.k] + ' ') + b.nm + (b.ort?.length ? ' <small style="opacity:.7">· 🤝 ' + b.ort.length + ' ortak</small>' : '')); if (tab === 'ort') { BIZUI = { ort: 1 }; ortWire(b); }
  onClicks({ '.tabs button': d => openBizMenu(d.t), '[data-go]': d => openBizMenu(d.go), '[data-tr]': () => { if (sim && !sendTruck(sim, b)) toast(sim.truckAway > 0 ? 'Kamyon yolda' : 'Depoda ürün yok'); openBizMenu('ozet'); },
    '[data-dish]': d => { if (spend(DISH[d.dish].c)) { b.menu = [...new Set([...(b.menu || []), d.dish])]; saveEco(); toast('Menüye eklendi: ' + DISH[d.dish].n); } openBizMenu('menu'); },
    '[data-up]': d => { const u = UPG[b.k].find(x => x.k === d.up), l = u.temp ? 0 : (b.up[u.k] || 0); if (l >= u.max) return; if (!spend(u.cost(l))) return; if (u.temp) b.adT = Math.max(Date.now(), b.adT || 0) + 5 * 60000; else b.up[u.k] = l + 1; saveEco(); if (u.k === 'moto') refreshPlot(p.id); openBizMenu('pers'); },
    '[data-fire]': d => { b.up[d.fire] = Math.max(0, (b.up[d.fire] || 0) - 1); saveEco(); openBizMenu('pers'); } }); }
function openMyList() { const ids = Object.keys(ECO.biz).filter(id => isMine(+id)); let h = movable().map(id => { const b = ECO.biz[id]; return `<div class="row mv"><div><b>🔒 ${b.nm}</b><span>Bu odada henüz kurulmadı. Boş bir arsaya git, E ile "buraya kur" de.</span></div><button class="btn alt" data-near="1">Boş arsaya git</button></div>`; }).join('');
  if (!ids.length) h += `<p class="bi">Henüz işletmen yok. Haritada sanayi bölgesindeki <b style="color:#66bb6a">yeşil</b> kareler satılık arsalar.</p><button class="btn" data-near="1">📍 En yakın satılık arsaya git</button>`;
  else h += '<div class="list">' + ids.map(id => { const b = ECO.biz[id]; b.id = +id; return `<div class="row"><div><b>${KIC[b.k]} ${b.nm}</b><span>Toplam ${fmtTL(b.earned || 0)} · otomatik ${fmtTL(Math.max(0, autoRatePerMin(b)))}/dk${bizState(b).open ? '' : ' · ' + bizState(b).why}</span></div><button class="btn" data-tp="${id}">Git</button></div>`; }).join('') + '</div><button class="btn ghost" data-near="1">📍 En yakın satılık arsa</button>';
  const myOrt = Object.values(ECO.ort || {}).filter(r => r.pct > 0); if (myOrt.length) h += '<p class="bi" style="margin-top:12px"><b>🤝 Ortak olduğun işletmeler</b></p><div class="list">' + myOrt.map(r => `<div class="row"><div><b>${KIC[r.k] || '🏢'} ${esc(r.bn)} <small>%${r.pct}</small></b><span>Sahibi ${esc(r.o)} · şimdiye kadar aldığın ${fmtTL(r.got || 0)}</span></div></div>`).join('') + '</div>';
  h += `<button class="btn ghost" data-garage="1">🔑 Garajım (${garage().length})</button>`;
  h += `<p class="mut">Toplam kazancın: ${fmtTL(ECO.earned || 0)}${REJ.size ? ' · Bu odada ' + REJ.size + ' işletmen henüz kurulmadı' : ''}</p>`;
  openUI(h, '💼 İşletmelerim · ' + fmtTL(ECO.money)); onClicks({ '[data-garage]': () => { closeUI(); openGarage(); }, '[data-tp]': d => { closeUI(); goPlot(PLOTS[d.tp - 1]); }, '[data-near]': () => { const f = PLOTS.filter(p => !plotOwner(p.id)).sort((a, b) => ((a.x - me.x) ** 2 + (a.z - me.z) ** 2) - ((b.x - me.x) ** 2 + (b.z - me.z) ** 2))[0]; closeUI(); if (f) goPlot(f); else toast('Boş arsa kalmadı'); } }); }
function goPlot(p) { if (me.ride) leaveRide(); const [x, z] = p2w(p, 0, PD / 2 - 2); if (me.car) toggleCar(); me.x = x; me.z = z; me.y = 0; me.yaw = p.yaw; $('bigmap').classList.add('hidden'); updateBizVis(me.x, me.z); }

// ---------- inşa modu: yukarıdan bakış, ızgaraya eşya yerleştir ----------
const ghostOk = new THREE.MeshBasicMaterial({ color: 0x4caf50, transparent: true, opacity: 0.35, depthWrite: false }), ghostBad = new THREE.MeshBasicMaterial({ color: 0xf44336, transparent: true, opacity: 0.35, depthWrite: false });
function startBuild(p) { const b = ECO.biz[p.id]; BUILD = { id: p.id, p, b, sel: null, r: 0, del: false, mov: false, carry: null, zoom: 1, ci: 0, cj: 0, ghost: null }; document.exitPointerLock?.(); for (const k in keys) keys[k] = false;
  $('buildbar').classList.remove('hidden'); $('touch')?.classList.add('bhide'); $('hud').classList.add('building');
  const S = BSPEC[b.k], g = new THREE.Group(); const lines = []; for (let i = 0; i <= S.W; i++) lines.push(-S.W / 2 + i, 0.13, S.cv - S.D / 2, -S.W / 2 + i, 0.13, S.cv + S.D / 2); for (let j = 0; j <= S.D; j++) lines.push(-S.W / 2, 0.13, S.cv - S.D / 2 + j, S.W / 2, 0.13, S.cv - S.D / 2 + j);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)); g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 })));
  const dz = new THREE.Mesh(new THREE.PlaneGeometry(S.door + 1, 3), new THREE.MeshBasicMaterial({ color: 0xffb300, transparent: true, opacity: 0.18, depthWrite: false })); dz.rotation.x = -Math.PI / 2; dz.position.set(0, 0.14, S.cv + S.D / 2 - 1.5); g.add(dz);
  PV[p.id].g.add(g); BUILD.grid = g; renderBuildBar(); }
function endBuild() { if (!BUILD) return; dropCarry(); const v = PV[BUILD.id]; if (BUILD.grid) v?.g.remove(BUILD.grid); if (BUILD.ghost) v?.g.remove(BUILD.ghost); BUILD = null; $('buildbar').classList.add('hidden'); $('touch')?.classList.remove('bhide'); $('hud').classList.remove('building'); if (!IS_TOUCH) canvas.requestPointerLock?.(); }
function renderBuildBar() { const B = BUILD, b = B.b, cat = Object.fromEntries(Object.entries(BIZI[b.k]).filter(([, I]) => inCat(b.k, I)));
  $('bbItems').innerHTML = Object.entries(cat).map(([k, I]) => `<button data-it="${k}" class="${B.sel === k ? 'on' : ''}" title="${I.info || ''}"><span>${I.ic}</span><b>${itName(b.k, I)}</b><em>${fmtTL(I.p)}</em></button>`).join('');
  $('bbInfo').innerHTML = B.carry ? `✋ <b>Taşınıyor: ${itName(b.k, BIZI[b.k][B.carry[0]])}</b> — yeni yerine ${IS_TOUCH ? 'dokun' : 'tıkla'} · R: döndür · Bitti: eski yerine döner` : B.mov ? '✋ <b>Taşıma modu</b>: taşımak istediğin eşyaya ' + (IS_TOUCH ? 'dokun' : 'tıkla') : B.del ? '🗑 <b>Satma modu</b>: satmak istediğin eşyaya tıkla (%60 iade)' : B.sel ? `<b>${itName(b.k, cat[B.sel])}</b> · ${fmtTL(cat[B.sel].p)}${cat[B.sel].info ? ' · ' + cat[B.sel].info : ''} — ${IS_TOUCH ? 'yere dokun' : 'tıkla'}: koy · R: döndür` : 'Bir eşya seç, sonra yere ' + (IS_TOUCH ? 'dokun' : 'tıkla') + `. Paran: <b>${fmtTL(ECO.money)}</b>`;
  $('bbDel').classList.toggle('on', B.del); $('bbMov')?.classList.toggle('on', B.mov || !!B.carry); onClicks({ '#bbItems button': d => { dropCarry(); B.sel = B.sel === d.it ? null : d.it; B.del = false; B.mov = false; renderBuildBar(); updGhost(); } }); }
function updGhost() { const B = BUILD; if (!B) return; const v = PV[B.id]; if (B.ghost) { v.g.remove(B.ghost); B.ghost = null; } if (!B.sel) return; const I = BIZI[B.b.k][B.sel]; const g = itemMesh(B.b.k, B.sel); const w = B.r & 1 ? I.d : I.w, d = B.r & 1 ? I.w : I.d;
  const box = new THREE.Mesh(BOXG, ghostOk); box.scale.set(w - 0.05, 0.05, d - 0.05); box.position.y = 0.02; g.add(box); g.userData.box = box; g.traverse(m => { if (m.isMesh && m !== box) { m.material = m.material.clone(); m.material.transparent = true; m.material.opacity = 0.6; m.castShadow = false; } }); B.ghost = g; v.g.add(g); placeGhost(); }
function placeGhost() { const B = BUILD; if (!B || !B.ghost) return; const I = BIZI[B.b.k][B.sel], S = BSPEC[B.b.k]; const w = B.r & 1 ? I.d : I.w, d = B.r & 1 ? I.w : I.d;
  const ci = Math.round(B.mu + S.W / 2 - w / 2), cj = Math.round(B.mv - S.cv + S.D / 2 - d / 2); B.ci = ci; B.cj = cj; const [cx, cz] = itemCenter(B.b.k, [B.sel, ci, cj, B.r]);
  B.ghost.position.set(cx, 0.11, cz); B.ghost.rotation.y = -B.r * Math.PI / 2; const err = canPlace(B.b.k, B.b.it, B.sel, ci, cj, B.r); B.err = err; B.ghost.userData.box.material = err ? ghostBad : ghostOk; }
const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1), _hit = new THREE.Vector3();
function buildPoint(cx, cy) { const r = canvas.getBoundingClientRect(); _ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); _ray.setFromCamera(_ndc, camera); if (!_ray.ray.intersectPlane(_plane, _hit)) return null; return w2p(BUILD.p, _hit.x, _hit.z); }
function itemAt(b, pt) { return b.it.findIndex(it => { const [w, d] = footprint(b.k, it), [x, z] = itemCenter(b.k, it); return Math.abs(pt[0] - x) < w / 2 && Math.abs(pt[1] - z) < d / 2; }); }
/* taşıma: eşyayı yerden al (parasız), yeni yere bırak; vazgeçilirse eski yerine döner */
function dropCarry() { const B = BUILD; if (!B || !B.carry) return; B.b.it.push(B.carry); B.carry = null; B.sel = null; bizLayoutChanged(B.id); }
function pickUp(i) { const B = BUILD, b = B.b, it = b.it[i]; b.it.splice(i, 1); B.carry = it; B.sel = it[0]; B.r = it[3]; B.del = false; bizLayoutChanged(B.id); click(500, 0.04, 0.2); renderBuildBar(); updGhost(); }
function buildClick(cx, cy) { const B = BUILD, pt = buildPoint(cx, cy); if (!pt) return; B.mu = pt[0]; B.mv = pt[1]; const b = B.b;
  if (B.carry) { placeGhost(); if (B.err) { toast(B.err, 1500); return; } b.it.push([B.sel, B.ci, B.cj, B.r]); B.carry = null; B.sel = null; bizLayoutChanged(B.id); click(700, 0.05, 0.25); renderBuildBar(); updGhost(); return; }
  if (B.mov || (!B.del && !B.sel)) { const i = itemAt(b, pt); if (i >= 0) pickUp(i); return; }
  if (B.del) { const i = itemAt(b, pt); if (i < 0) return;
    const it = b.it[i], I = BIZI[b.k][it[0]]; b.it.splice(i, 1); addMoney(Math.round(I.p * 0.6)); bizLayoutChanged(B.id); toast(itName(b.k, I) + ' satıldı +' + fmtTL(I.p * 0.6), 1500); renderBuildBar(); return; }
  if (!B.sel) return; placeGhost(); if (B.err) { toast(B.err, 1500); return; } const I = BIZI[b.k][B.sel]; if (!spend(I.p)) return; b.it.push([B.sel, B.ci, B.cj, B.r]); bizLayoutChanged(B.id); click(700, 0.05, 0.25); if (I.one) B.sel = null; renderBuildBar(); updGhost(); }
function bizLayoutChanged(id) { const v = PV[id]; if (v && v.sim) { clearNpcs(v.sim); v.sim.G = null; v.sim.seats = null; v.sim.sts = null; } saveEco(); const keepB = BUILD; const grid = keepB && keepB.grid, ghost = keepB && keepB.ghost; if (grid) v.g.remove(grid); if (ghost) v.g.remove(ghost); refreshPlot(id); const nv = PV[id]; if (grid) nv.g.add(grid); if (ghost) nv.g.add(ghost); netPlotUpdate(id); }
function buildCam() { const B = BUILD, S = BSPEC[B.b.k]; const [x, z] = p2w(B.p, 0, S.cv + 6 * B.zoom); const [tx, tz] = p2w(B.p, 0, S.cv + 0.5); camera.position.set(x, 30 * B.zoom, z); camera.lookAt(tx, 0, tz); }
function setupBiz() {
  $('bizX').onclick = e => { e.stopPropagation(); closeUI(); };
  $('bbRot').onclick = e => { e.stopPropagation(); if (!BUILD) return; BUILD.r = (BUILD.r + 1) % 4; updGhost(); };
  $('bbDel').onclick = e => { e.stopPropagation(); if (!BUILD) return; dropCarry(); BUILD.del = !BUILD.del; BUILD.mov = false; BUILD.sel = null; updGhost(); renderBuildBar(); };
  $('bbMov').onclick = e => { e.stopPropagation(); if (!BUILD) return; const was = BUILD.mov || !!BUILD.carry; dropCarry(); BUILD.mov = !was; BUILD.del = false; BUILD.sel = null; updGhost(); renderBuildBar(); };
  $('bbDone').onclick = e => { e.stopPropagation(); endBuild(); };
  $('bbMenu').onclick = e => { e.stopPropagation(); endBuild(); openBizMenu('ozet'); };
  canvas.addEventListener('pointermove', e => { if (!BUILD) return; const pt = buildPoint(e.clientX, e.clientY); if (pt) { BUILD.mu = pt[0]; BUILD.mv = pt[1]; placeGhost(); } });
  canvas.addEventListener('pointerdown', e => { if (!BUILD) return; e.preventDefault(); buildClick(e.clientX, e.clientY); });
  addEventListener('wheel', e => { if (!BUILD) return; BUILD.zoom = Math.max(0.55, Math.min(1.6, BUILD.zoom * (e.deltaY > 0 ? 1.1 : 0.9))); }, { passive: true });
  const tb = $('tBiz'); if (tb) tb.addEventListener('pointerdown', e => { e.preventDefault(); bizKey(); });
  updateMoney(); }
function bizKey() { if (BUILD) { endBuild(); return; } if (BIZUI) { closeUI(); return; } if (me.car || me.ride) { toast('Önce arabadan in'); return; } const T = bizTarget(); if (T && T.k === 'buy') { openBuy(T.p); return; } openBizMenu(); }

// ---------- online: arsa sahipliği (host karar verir) ----------
function myClaims() { return Object.entries(ECO.biz).map(([id, b]) => [+id, b.k, b.nm, b.it]); }
function netPlotUpdate(id) { if (net.mode === 'solo') return; const b = ECO.biz[id]; if (!b) return; const m = { t: 'plu', id: +id, k: b.k, nm: b.nm, it: b.it, n: me.name }; if (net.mode === 'host') { netPlotHost(net.myId, m); } else net.host?.send(m); }
function netPlotHost(pid, m, conn) { // sadece host
  if (m.t === 'plc') { const rej = []; for (const [id, k, nm, it] of m.l || []) { if (!PLOTS[id - 1]) continue; const e = PNET[id]; if (!e || e.o === pid) PNET[id] = { o: pid, n: m.n, k, nm, it }; else rej.push(id); } if (rej.length) conn?.send({ t: 'plx', ids: rej }); plotBroadcast(); }
  else if (m.t === 'plu') { const e = PNET[m.id]; if (!PLOTS[m.id - 1]) return; if (!e || e.o === pid) { PNET[m.id] = { o: pid, n: m.n, k: m.k, nm: m.nm, it: m.it }; plotBroadcast(); } }
  else if (m.t === 'buy') { const ok = PLOTS[m.id - 1] && (!PNET[m.id] || PNET[m.id].o === pid) && !(isMine(m.id)); if (ok) PNET[m.id] = { o: pid, n: m.n, k: m.k, nm: m.nm, it: [] }; conn?.send({ t: 'buyr', id: m.id, ok }); if (ok) plotBroadcast(); } }
function plotBroadcast() { net.broadcast({ t: 'pls', s: PNET }); for (const p of PLOTS) if (PV[p.id]) buildPV(p); }
function netPlotClient(m) { if (m.t === 'pls') { PNET = m.s || {}; for (const p of PLOTS) if (PV[p.id]) buildPV(p); }
  else if (m.t === 'plx') { for (const id of m.ids) REJ.add(id); toast('⚠️ Kayıtlı arsan bu odada başka oyuncuda. Boş bir arsaya git, E ile işletmeni oraya taşı (B: işletmelerim)', 7000); for (const id of m.ids) refreshPlot(id); }
  else if (m.t === 'buyr') { const cb = net.buyCb; net.buyCb = null; cb && cb(m.ok); } }
function netPlotLeave(pid) { let ch = false; for (const id in PNET) if (PNET[id].o === pid) { delete PNET[id]; ch = true; } if (ch) plotBroadcast(); }

// harita işaretleri
function drawPlotMarks(g, tx, tz, scale, big) { for (const p of PLOTS) { const o = plotOwner(p.id); g.fillStyle = o === 'me' ? '#ffb636' : o ? '#42a5f5' : '#66bb6a'; const s = (big ? 14 : 9) * scale; g.fillRect(tx(p.x) - s / 2, tz(p.z) - s / 2, s, s); if (big) { g.strokeStyle = '#000a'; g.lineWidth = 2; g.strokeRect(tx(p.x) - s / 2, tz(p.z) - s / 2, s, s); } } }
setupBiz();

function rideHint() { const r = nearestRide(4.5); if (!r) return null;
  return (IS_TOUCH ? 'Bin tuşu: ' : 'E: ') + 'yolcu olarak bin (' + (net.others[r.driver]?.name || 'arkadaşın') + ' sürüyor)'; }
// ---------- ana döngü ----------
let shadowF = 0; let started = false, last = performance.now(), netT = 0, visT = 0, saveT = 0, fpsC = 0, fpsT = 0, fpsV = 0;
function loop(now) { if (window.__top) return;
  requestAnimationFrame(loop); if (GFX.fps && now - last < 1000 / GFX.fps - 3) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!started) return;
  const frozen = (paused || (PHOTO.on && PHOTO.frz)) && net.mode === 'solo';
  if ($('bigmap').classList.contains('hidden') && !me.dead && !paused && !uiBlock()) { if (me.car) stepCar(dt); else if (STEAL) stepSteal(dt); else if (!me.ride) stepWalk(dt); }
  if (started && !paused && !PHOTO.on && NEED.eatT > 0) NEED.eatT -= dt; // açlık/enerji kaldırıldı; yalnız yeme pozu sayacı
  if (SCR && (!me.car || paused || me.dead)) screech(0);
  mesh.position.set(me.x, me.y, me.z); mesh.userData.vy = me.vy; animChar(mesh, me.phase, me.car || me.ride ? 0 : walkAmt(me.moving ? me.spS || me.moving : 0), dt, me.y > floorY() + 0.08); if (me.dead) fallPose(mesh, true); if (STEAL?.pose) workPose(mesh, STEAL.t, 1.6); if (NEED.eatT > 0 && !me.car) eatPose(mesh, performance.now() / 1000);
  updateOthers(dt); if (me.ride) stepRide(dt); if (!frozen) { stepTraffic(dt); stepPushed(dt); stepCarFx(dt); stepDebris(dt); stepPeds(dt); stepBiz(dt); } updateCamera(dt); stepRoadSigns(dt); if (INT) intCam(); if (PHOTO.on) photoCam(dt); if (BLOOM) BLOOM.enabled = !INT && !!GFX.bloom; /* iç mekânda beyaz duvarlar sis gibi parlamasın */ stepChat(dt); stepBasket(dt); stepJob(dt); stepTLights(); stepProg(dt); stepKeeper(dt); stepSound(dt); if (DOORS.length) stepDoors(dt); if (shakeA > 0) { camera.position.x += (Math.random() - 0.5) * shakeA * 0.25; camera.position.y += (Math.random() - 0.5) * shakeA * 0.25; shakeA = Math.max(0, shakeA - dt * 1.8); } if (!frozen) updateWeapons(dt);
  stepChunks(); stepDetailJob(); stepIdx(); visT -= dt; if (visT <= 0) { visT = 0.5; updateChunks(me.x, me.z); updateDetail(me.x, me.z); updateTreeVis(me.x, me.z); updateLampVis(me.x, me.z); updateSignVis(me.x, me.z); updateGroundVis(me.x, me.z); updateCarVis(me.x, me.z); updatePeds(me.x, me.z); updateLandmarkVis(me.x, me.z); updateSigns(me.x, me.z); updateBizVis(me.x, me.z); for (const s of labels) { const d2 = (s.position.x - me.x) ** 2 + (s.position.z - me.z) ** 2; s.visible = d2 < 320 * 320 && d2 > 45 * 45; }
    const a = areaName(); if (a && a !== lastArea) { lastArea = a; $('area').textContent = a; $('area').style.opacity = 1; areaT = 3; } }
  areaT -= dt; if (areaT < 0) $('area').style.opacity = 0;
  netT -= dt; if (netT <= 0) { netT = 0.08; net.tick(); }
  saveT -= dt; if (saveT <= 0) { saveT = 5; saveAcc(); }
  // ipucu
  const hint = $('hint'); const bt = !uiBlock() && bizTarget(); if (bt) { hint.textContent = IS_TOUCH ? bt.t.replace(/^E: /, 'Bin tuşu: ') : bt.t; hint.classList.remove('hidden'); } else if (!me.car && !me.ride && rideHint()) { hint.textContent = rideHint(); hint.classList.remove('hidden'); } else if (!me.car && !me.ride && nearestCar(4.5)) { const nc = nearestCar(4.5); hint.textContent = Math.abs(nc.fr || 0) > 0.6 ? (IS_TOUCH ? 'Bin tuşu' : 'E') + ': arabayı çevir' : nc.traffic ? (IS_TOUCH ? 'Bin tuşu: şoförü at, arabayı al' : 'E: şoförü at, arabayı al') : (IS_TOUCH ? 'Bin tuşu: arabaya bin' : 'E: arabaya bin') + ' (' + CAR_SPECS[nc.ty].ad + ')'; hint.classList.remove('hidden'); } else hint.classList.add('hidden');
  if (fpsC & 1) drawMinimap(); // mini harita iki karede bir (her karede tam yeniden çizim pahalıydı)
  fpsC++; fpsT += (now - (window.__lastNow || now)) / 1000; window.__lastNow = now; if (fpsT > 1) { fpsV = Math.round(fpsC / fpsT); fpsC = 0; fpsT = 0; updateTopL(); autoQual(); }
  drawCars(); stepTod(dt);
  // gölge haritası: hareket varken her karede, dururken 2 karede bir. Güneş/gölge kamerası sadece harita yenilenirken kayar (yoksa gölgeler ve üstündekiler titriyordu)
  { const mv = (me.car && Math.abs(me.car.v || 0) > 0.3) || me.moving || me.ride || Math.abs(TERR.P[3] - (window.__sP3 ?? TERR.P[3])) > 0.001; shadowF = (shadowF + 1) % 2; const upd = !SHADOWS || shadowF === 0 || mv || !!BUILD;
    if (upd) { updateSun(me.x, me.z); window.__sP3 = terrFocus(); } else sky.position.copy(camera.position); if (SHADOWS) renderer.shadowMap.needsUpdate = upd; } if (RIG.ready) { RIG.f++; RIG.t = (RIG.t || 0) + Math.min(dt, 0.1); const t0r = performance.now(); stepRigs(dt); RIG.ms = (RIG.ms || 0) * 0.9 + (performance.now() - t0r) * 0.1; } if (gtao) { const hi = camera.position.y - (me.y || 0) > 30; if (hi && gtao.enabled) { gtao.enabled = false; gtao._hiOff = true; } else if (!hi && gtao._hiOff) { gtao.enabled = true; gtao._hiOff = false; } } if (gtao?.enabled) syncAoCam(); /* yüksek kamerada (foto modu/havadan) GTAO derinlik hassasiyeti bozulup dev siyah kare çiziyordu */ if (SHOW) { TERR.P[0] = 0; renderShowFrame(dt); } else { TERR.P[0] = TERR.H ? 1 : 0; TERR.P[3] = terrFocus(); if (composer) composer.render(dt); else { renderer.render(scene, camera); if (VMON) { renderer.autoClear = false; renderer.state.buffers.depth.setMask(true); renderer.clearDepth(); renderer.render(vmScene, vmCam); renderer.autoClear = true; } } }
}
// FPS çok düşükse ağır efektleri canlı kapat, bir dahaki açılış için kaliteyi düşür
let slowN = 0, autoDone = 0; function autoQual() { if (paused || !started || autoDone > 1 || !GFX.auto) return; slowN = fpsV < (IS_TOUCH ? Math.min(45, (GFX.fps || 60) * 0.75) : 22) ? slowN + 1 : 0; if (slowN < 4) return; slowN = 0;
  if (autoDone === 0 && gtao && gtao.enabled) { gtao.enabled = false; autoDone = 1; toast('FPS düşük: ortam gölgesi kapatıldı', 2500); return; }
  autoDone = 2; GFX.res = Math.max(70, Math.round(100 / BASE_PR / 5) * 5); applyGfx(); /* yalnız bu oturum: eskiden kaydediliyordu, bir kez takılan oyun hep %50 çözünürlükle (pikselli) açılıyordu */ if (QUAL === 'yuksek') store.set('bdz_q', 'orta'); toast('FPS düşük: çözünürlük düşürüldü (ayarlardan değiştirebilirsin)', 3000); }
function updateTopL() {
  const room = net.mode === 'solo' ? 'Tek başına' : net.mode === 'host' ? `Oda: <b>${net.code}</b> (sen kurdun)` : `Oda: <b>${net.code}</b>`;
  $('topl').innerHTML = `${room} · ${fpsV} FPS`;
  const list = [me.name + ' (sen)', ...Object.values(net.others).map(o => o.name)];
  $('players').innerHTML = net.mode === 'solo' ? '' : '👥 ' + list.length + '/4<br>' + list.join('<br>');
}

// ================= BASKETBOL: Sezen Aksu sahasında fizikli top (online'da host yönetir) =================
const BR = 0.12, BBG = 9.81;
const BB = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: null, o: null, sx: 0, sz: 0, shot: false, dunk: 0, sc: {}, nm: {}, idle: 0, cd: {}, mesh: null, sendT: 0, last: 0, hadMove: false };
let BBC = { charge: 0, on: false, dir: 1, inCourt: false, hint: 0, prevW: 0, stealT: 0, panel: null, ph: 0 };
const bbMyId = () => net.mode === 'solo' ? 'me' : net.myId;
const bbAuth = () => net.mode !== 'client';
const bbName = id => id === bbMyId() ? me.name : (net.others[id]?.name || BB.nm[id] || '?');
function bbLocal(x, z) { return [x - COURT.x, z - COURT.z]; }
function inCourt(x, z, pad = 0) { if (!COURT.ok) return false; const [lx, lz] = bbLocal(x, z); return Math.abs(lx) < CT.FX + pad && Math.abs(lz) < CT.FZ + pad; }
function bbFloor() { return COURT.gy + 0.13 + BR; }
function bbReset() { Object.assign(BB, { x: COURT.x, y: bbFloor() + 1.2, z: COURT.z, vx: 0, vy: 0, vz: 0, h: null, o: null, shot: false, idle: 0 }); }
function bbMesh() { if (BB.mesh) return BB.mesh; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const k = c.getContext('2d'); k.fillStyle = '#e8661a'; k.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 900; i++) { k.fillStyle = `rgba(90,30,0,${Math.random() * 0.25})`; k.fillRect(Math.random() * 256, Math.random() * 128, 1.5, 1.5); }
  k.strokeStyle = '#1a0f08'; k.lineWidth = 4; k.beginPath(); k.moveTo(0, 64); k.lineTo(256, 64); k.moveTo(64, 0); k.lineTo(64, 128); k.moveTo(192, 0); k.lineTo(192, 128); k.stroke();
  k.beginPath(); for (let x = 0; x <= 256; x += 4) k.lineTo(x, 64 + Math.sin(x / 256 * Math.PI * 2) * 40); k.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(BR, 20, 14), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75 })); m.castShadow = SHADOWS; scene.add(m); BB.mesh = m; return m; }
function bbSound(v, hi) { const ac = audio(); if (!ac || v < 0.6) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(hi ? 420 : 140, t); o.frequency.exponentialRampToValueAtTime(hi ? 200 : 60, t + 0.12);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.min(0.35, v * 0.05), t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16); o.connect(g); g.connect(masterOut()); o.start(t); o.stop(t + 0.18); }
function bbBox(cx, cy, cz, hx, hy, hz, e) { const px = Math.max(cx - hx, Math.min(BB.x, cx + hx)), py = Math.max(cy - hy, Math.min(BB.y, cy + hy)), pz = Math.max(cz - hz, Math.min(BB.z, cz + hz));
  let dx = BB.x - px, dy = BB.y - py, dz = BB.z - pz, d = Math.hypot(dx, dy, dz); if (d >= BR) return false; if (d < 1e-5) { dy = 1; d = 1; dx = dz = 0; }
  const nx = dx / d, ny = dy / d, nz = dz / d; BB.x = px + nx * BR; BB.y = py + ny * BR; BB.z = pz + nz * BR; const vn = BB.vx * nx + BB.vy * ny + BB.vz * nz;
  if (vn < 0) { BB.vx -= (1 + e) * vn * nx; BB.vy -= (1 + e) * vn * ny; BB.vz -= (1 + e) * vn * nz; bbSound(-vn, true); } return true; }
function bbPlayers() { const a = []; if (!me.car && !me.dead && !INT) a.push([bbMyId(), me.x, me.y, me.z]); for (const [id, o] of Object.entries(net.others)) if (o.target.car == null && !o.target.d) a.push([id, o.mesh.position.x, o.mesh.position.y, o.mesh.position.z]); return a; }
function bbStep(h, auth) { const prevY = BB.y; BB.vy -= BBG * h; const dr = 1 - 0.008 * h; BB.vx *= dr; BB.vz *= dr; BB.x += BB.vx * h; BB.y += BB.vy * h; BB.z += BB.vz * h;
  const F = bbFloor(); if (BB.y < F) { BB.y = F; if (BB.vy < -0.9) { bbSound(-BB.vy); BB.vy = -BB.vy * 0.78; BB.vx *= 0.9; BB.vz *= 0.9; } else { BB.vy = 0; const f = Math.max(0, 1 - 1.1 * h); BB.vx *= f; BB.vz *= f; } }
  const [lx, lz] = bbLocal(BB.x, BB.z), lim = (v, L) => Math.abs(v) > L;
  if (lim(lx, CT.FX - BR)) { BB.x = COURT.x + Math.sign(lx) * (CT.FX - BR); BB.vx = -BB.vx * 0.45; bbSound(Math.abs(BB.vx) * 2, true); }
  if (lim(lz, CT.FZ - BR)) { BB.z = COURT.z + Math.sign(lz) * (CT.FZ - BR); BB.vz = -BB.vz * 0.45; bbSound(Math.abs(BB.vz) * 2, true); }
  const gy = COURT.gy, cx = COURT.x, cz = COURT.z;
  bbBox(cx, gy + 0.9, cz - 11.6, 9, 0.9, 1.7, 0.4); // tribün
  for (const s of [-1, 1]) { bbBox(cx + s * (CT.BOARDX + 0.03), gy + CT.RIMY + 0.375, cz, 0.03, 0.525, 0.9, 0.62); // pano
    const rx = cx + s * CT.RIMX, ry = gy + CT.RIMY, dx = BB.x - rx, dz = BB.z - cz, L = Math.hypot(dx, dz);
    if (L > 1e-4) { const px = rx + dx / L * CT.RIMR, pz = cz + dz / L * CT.RIMR, ex = BB.x - px, ey = BB.y - ry, ez = BB.z - pz, d = Math.hypot(ex, ey, ez), rr = BR + 0.018;
      if (d < rr) { const nx = ex / d, ny = ey / d, nz = ez / d; BB.x = px + nx * rr; BB.y = ry + ny * rr; BB.z = pz + nz * rr; const vn = BB.vx * nx + BB.vy * ny + BB.vz * nz; if (vn < 0) { BB.vx -= 1.55 * vn * nx; BB.vy -= 1.55 * vn * ny; BB.vz -= 1.55 * vn * nz; BB.vx *= 0.92; BB.vz *= 0.92; bbSound(-vn * 1.4, true); } } }
    { const px = cx + s * CT.POLEX, dx2 = BB.x - px, dz2 = BB.z - cz, d2 = Math.hypot(dx2, dz2); if (d2 < 0.2 + BR && BB.y < gy + 3.5) { const nx = dx2 / d2, nz = dz2 / d2; BB.x = px + nx * (0.2 + BR); BB.z = cz + nz * (0.2 + BR); const vn = BB.vx * nx + BB.vz * nz; if (vn < 0) { BB.vx -= 1.5 * vn * nx; BB.vz -= 1.5 * vn * nz; } } }
    if (auth && BB.shot && prevY >= ry && BB.y < ry && BB.vy < 0 && L < CT.RIMR - BR * 0.35) bbScore(s); }
  for (const [id, px, py, pz] of bbPlayers()) { if (id === BB.h || (id === BB.o && performance.now() < (BB.ownT || 0))) continue; const dx = BB.x - px, dz = BB.z - pz, d = Math.hypot(dx, dz); if (d < 0.36 + BR && d > 1e-4 && BB.y < py + 1.85 && BB.y > py) { const nx = dx / d, nz = dz / d; BB.x = px + nx * (0.36 + BR); BB.z = pz + nz * (0.36 + BR); const vn = BB.vx * nx + BB.vz * nz; if (vn < 0) { BB.vx -= 1.35 * vn * nx; BB.vz -= 1.35 * vn * nz; } } } }
function bbPhys(dt, auth) { const sp = Math.hypot(BB.vx, BB.vy, BB.vz); const n = Math.min(10, Math.max(1, Math.ceil(sp * dt / 0.04))); for (let i = 0; i < n; i++) bbStep(dt / n, auth); }
function bbScore(s) { const o = BB.o; BB.shot = false; if (!o) return; const hx = COURT.x + s * CT.RIMX, d = Math.hypot(BB.sx - hx, BB.sz - COURT.z), pts = BB.dunk ? 2 : d > 6.75 ? 3 : 2;
  BB.sc[o] = (BB.sc[o] || 0) + pts; BB.nm[o] = bbName(o); const m = { t: 'bbg', id: o, n: BB.nm[o], p: pts, s, dk: BB.dunk ? 1 : 0, sc: BB.sc, nm: BB.nm }; bbGoal(m); if (net.mode === 'host') net.broadcast(m); }
function bbGoal(m) { BB.sc = m.sc || BB.sc; BB.nm = m.nm || BB.nm; const net0 = COURT.nets[m.s > 0 ? 1 : 0]; if (net0) net0.userData.sw = 1;
  const mine = m.id === bbMyId(); toast((m.dk ? '🔥 SMAÇ! ' : m.p === 3 ? '🎯 ÜÇLÜK! ' : '🏀 ') + m.n + ' +' + m.p + (mine ? '' : ''), 1800); if (inCourt(me.x, me.z, 12)) { bbSound(3); setTimeout(() => bbSound(2.5, true), 90); }
  if (mine) { const k = 'bdz_bb_best'; const tot = BB.sc[m.id] || 0; if (tot > (+store.get(k) || 0)) store.set(k, tot); }
  bbBoard(); }
function bbBoard() { const rows = Object.entries(BB.sc).sort((a, b) => b[1] - a[1]).map(([id, p]) => (bbName(id) + ' ').slice(0, 14).padEnd(15, '.') + ' ' + String(p).padStart(3)); if (COURT.sbT) scoreTex(rows); if (BBC.panel) BBC.panel.innerHTML = '🏀 <b>BASKET</b>' + (rows.length ? '<br>' + rows.map(r => r.replace(/\.+/, ' ')).join('<br>') : '<br><span style="opacity:.7">ilk sayıyı at!</span>'); }
// --- yetkili taraf (solo / host): istekleri işle ---
function bbHandle(pid, m) { const pos = pid === bbMyId() ? [me.x, me.z] : (() => { const o = net.others[pid]; return o ? [o.target.x, o.target.z] : null; })(); if (!pos) return;
  if (m.t === 'bbp') { if (BB.h || (BB.cd[pid] || 0) > performance.now()) return; if (Math.hypot(pos[0] - BB.x, pos[1] - BB.z) > 2.6) return; BB.h = pid; BB.o = pid; BB.shot = false; BB.nm[pid] = bbName(pid); bbPush(true); }
  else if (m.t === 'bbs') { if (BB.h !== pid) return; const [x, y, z] = m.p, [vx, vy, vz] = m.v; Object.assign(BB, { x, y, z, vx: Math.max(-30, Math.min(30, vx)), vy: Math.max(-30, Math.min(30, vy)), vz: Math.max(-30, Math.min(30, vz)), h: null, o: pid, sx: m.s[0], sz: m.s[1], shot: !!m.sh, dunk: m.dk ? 1 : 0, idle: 0 }); BB.cd[pid] = performance.now() + 450; BB.ownT = performance.now() + 900; bbPush(true); }
  else if (m.t === 'bbt') { if (!BB.h || BB.h === pid) return; const hp = BB.h === bbMyId() ? [me.x, me.z] : (() => { const o = net.others[BB.h]; return o ? [o.target.x, o.target.z] : null; })(); if (!hp || Math.hypot(hp[0] - pos[0], hp[1] - pos[1]) > 1.9) return;
    if (Math.random() < 0.5) { const from = BB.h; BB.h = pid; BB.o = pid; BB.cd[from] = performance.now() + 1200; bbPush(true); const n = { t: 'bbe', k: 'st', a: pid, b: from }; bbEv(n); if (net.mode === 'host') net.broadcast(n); } else { const n = { t: 'bbe', k: 'sf', a: pid, b: BB.h }; bbEv(n); if (net.mode === 'host') net.broadcast(n); } }
  else if (m.t === 'bbd') { if (BB.h !== pid) return; BB.h = null; BB.x = pos[0]; BB.z = pos[1]; BB.y = bbFloor() + 0.6; BB.vx = BB.vy = BB.vz = 0; bbPush(true); }
  else if (m.t === 'bbr') { if (BB.h && BB.h !== pid) return; const sc = BB.sc; bbReset(); BB.sc = m.clr ? {} : sc; bbPush(true); bbBoard(); } }
function bbAct(m) { if (bbAuth()) bbHandle(bbMyId(), m); else net.send(m); }
function bbEv(m) { const a = bbName(m.a), b = bbName(m.b); if (m.k === 'st') toast(m.a === bbMyId() ? '🖐️ Topu çaldın!' : m.b === bbMyId() ? '😤 ' + a + ' topu çaldı!' : a + ', ' + b + '’den topu çaldı', 1500); else if (m.a === bbMyId()) toast('Çalamadın, tekrar dene', 900); }
const bbPack = () => [+BB.x.toFixed(3), +BB.y.toFixed(3), +BB.z.toFixed(3), +BB.vx.toFixed(2), +BB.vy.toFixed(2), +BB.vz.toFixed(2), BB.h || '', BB.o || '', BB.shot ? 1 : 0];
function bbPush(now) { if (net.mode !== 'host') return; if (now) BB.sendT = 0; }
function bbHostSend(dt) { if (net.mode !== 'host' || !COURT.ok) return; const moving = !BB.h && (Math.abs(BB.vx) + Math.abs(BB.vy) + Math.abs(BB.vz) > 0.03 || BB.y > bbFloor() + 0.01);
  BB.sendT -= dt; if (BB.sendT > 0) return; BB.sendT = moving ? 1 / 15 : 1.0; const msg = { t: 'bb', b: bbPack() };
  for (const cn of net.conns) { if (!cn.open) continue; const o = net.others[cn.pid]; if (o && !inCourt(o.target.x, o.target.z, 90)) continue; cn.send(msg); } }
function bbRecv(m) { const [x, y, z, vx, vy, vz, h, o, sh] = m.b; const was = BB.h; BB.h = h || null; BB.o = o || null; BB.shot = !!sh;
  // kendi şutumuzu zaten tahmin ettik: küçük farkları yumuşak düzelt
  const err = Math.hypot(BB.x - x, BB.y - y, BB.z - z); if (BB.h || err > 0.6 || !BB.last) { BB.x = x; BB.y = y; BB.z = z; } else { BB.x += (x - BB.x) * 0.35; BB.y += (y - BB.y) * 0.35; BB.z += (z - BB.z) * 0.35; }
  BB.vx = vx; BB.vy = vy; BB.vz = vz; BB.last = performance.now(); if (was !== BB.h) bbHoldChanged(was); }
function bbHoldChanged(was) { const mine = BB.h === bbMyId(), had = was === bbMyId();
  if (mine && !had) { BBC.prevW = gun.w; if (gun.w) setWeapon(0); if (fps) {} const f = $('tFire'); if (f) { f.classList.remove('hidden'); f.textContent = 'Şut'; } if (!BBC.hint) { BBC.hint = 1; toast(IS_TOUCH ? '🏀 Top sende! ŞUT tuşunu basılı tut, yeşilde bırak. Potaya bakmıyorsan pas atarsın.' : '🏀 Top sende! Sol tıkı basılı tut, çubuk yeşildeyken bırak. Potaya bakmıyorsan pas atarsın.', 5000); } }
  if (had && !mine) { BBC.on = false; BBC.charge = 0; $('bbpow')?.classList.add('hidden'); const f = $('tFire'); if (f) { f.textContent = gun.w ? 'Ateş' : 'Yumruk'; f.classList.remove('hidden'); } } }
// atış hızı: pota merkezine θ açısıyla gidecek hız
function bbShotVel(px, py, pz, tx, ty, tz, th) { const dx = tx - px, dz = tz - pz, D = Math.hypot(dx, dz), H = ty - py, c = Math.cos(th), den = 2 * c * c * (D * Math.tan(th) - H); if (den <= 0.01) return null;
  const v = Math.sqrt(BBG * D * D / den); return [dx / D * v * c, v * Math.sin(th), dz / D * v * c, D]; }
function bbShoot() { const p = BBC.charge; BBC.on = false; BBC.charge = 0; $('bbpow')?.classList.add('hidden');
  const fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw), sx = me.x + fx * 0.35, sz = me.z + fz * 0.35, sy = me.y + 2.15;
  // en uygun pota: baktığın yöndeki
  let best = null, bd = -1; for (const H of COURT.hoops) { const dx = H.x - me.x, dz = H.z - me.z, D = Math.hypot(dx, dz), dot = (dx * fx + dz * fz) / (D || 1); if (dot > 0.55 && dot > bd) { bd = dot; best = H; } }
  let v, shot = false, dk = 0;
  if (best) { const D = Math.hypot(best.x - me.x, best.z - me.z);
    if (D < 1.7 && p > 0.35) { // smaç
      dk = 1; shot = true; if (me.y <= floorY() + 0.01) me.vy = 6.2; const ang = Math.atan2(best.x - me.x, best.z - me.z);
      bbAct({ t: 'bbs', p: [best.x - Math.sin(ang) * 0.05, best.y + 0.35, best.z - Math.cos(ang) * 0.05], v: [0, -3, 0], s: [me.x, me.z], sh: 1, dk: 1 }); bbLocalShot([best.x, best.y + 0.35, best.z], [0, -3, 0]); return; }
    const err = p - 0.75, perfect = Math.abs(err) < 0.07, far = Math.max(0, D - 7) * 0.012, mv = me.moving ? 0.035 : 0;
    const th = (D < 3 ? 60 : 52) * Math.PI / 180, ax = best.x - sx, az = best.z - sz, aL = Math.hypot(ax, az) || 1, r = bbShotVel(sx, sy, sz, best.x + ax / aL * 0.03, best.y + 0.02, best.z + az / aL * 0.03, th);
    if (r) { const k = 1 + (perfect ? (Math.random() - 0.5) * 0.004 : err * 0.11 + (Math.random() - 0.5) * 0.01) + (Math.random() - 0.5) * (far + mv) * 0.4, yaw = (Math.random() - 0.5) * (perfect ? 0.006 : 0.02 + Math.abs(err) * 0.08 + far + mv);
      const c = Math.cos(yaw), s = Math.sin(yaw); v = [(r[0] * c - r[2] * s) * k, r[1] * k, (r[0] * s + r[2] * c) * k]; shot = true; if (perfect) toast('✨ Mükemmel zamanlama', 700); } }
  if (!v) { // pas / fırlatma: baktığın yöne
    const pw = 5 + p * 11, pp = Math.max(-0.2, me.pitch + 0.25); v = [fx * Math.cos(pp) * pw, Math.sin(pp) * pw + 1.5, fz * Math.cos(pp) * pw]; }
  if (me.y <= floorY() + 0.01 && shot) me.vy = 3.2;
  bbAct({ t: 'bbs', p: [sx, sy, sz], v, s: [me.x, me.z], sh: shot ? 1 : 0 }); bbLocalShot([sx, sy, sz], v, shot); }
function bbLocalShot(p, v, shot) { if (bbAuth()) return; const was = BB.h; Object.assign(BB, { x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], h: null, o: bbMyId(), shot: !!shot, last: performance.now() }); BB.cd[bbMyId()] = performance.now() + 450; BB.ownT = performance.now() + 900; bbHoldChanged(was); }
function bbKeyE() { if (!COURT.ok || !inCourt(me.x, me.z) || me.car || BB.h === bbMyId()) return false; if (BB.h && performance.now() > BBC.stealT) { const o = net.others[BB.h]; if (o && Math.hypot(o.mesh.position.x - me.x, o.mesh.position.z - me.z) < 1.9) { BBC.stealT = performance.now() + 900; bbAct({ t: 'bbt' }); return true; } } return false; }
function bbHoldPos(id) { let x, y, z, fx, fz, mv, ch = false; if (id === bbMyId()) { x = me.x; y = me.y; z = me.z; fx = -Math.sin(me.yaw); fz = -Math.cos(me.yaw); mv = me.moving; ch = BBC.on; if (!fps && !gun.w) { fx = Math.sin(mesh.rotation.y); fz = Math.cos(mesh.rotation.y); if (BBC.on) { fx = -Math.sin(me.yaw); fz = -Math.cos(me.yaw); } } }
  else { const o = net.others[id]; if (!o) return null; x = o.mesh.position.x; y = o.mesh.position.y; z = o.mesh.position.z; fx = Math.sin(o.mesh.rotation.y); fz = Math.cos(o.mesh.rotation.y); mv = o.target.m; }
  const rx = -fz, rz = fx; if (ch) return [x + fx * 0.3, y + 2.0, z + fz * 0.3];
  BBC.ph += 0; const t = performance.now() / 1000 * (mv ? (mv > 5 || mv === 2 ? 3.4 : 2.6) : 1.9) + (id.charCodeAt?.(0) || 0); const bounce = Math.abs(Math.sin(t * Math.PI));
  const fl = bbFloor(); return [x + fx * 0.5 + rx * 0.32, fl + bounce * 0.82, z + fz * 0.5 + rz * 0.32]; }
function stepBasket(dt) { if (!COURT.ok) return; const near = Math.hypot(me.x - COURT.x, me.z - COURT.z) < 160 || BB.h === bbMyId(); const m = bbMesh();
  if (!BB.last) { bbReset(); BB.last = 1; }
  const ic = inCourt(me.x, me.z, 0.5) && !INT; if (ic !== BBC.inCourt) { BBC.inCourt = ic; if (!BBC.panel) { BBC.panel = document.createElement('div'); BBC.panel.id = 'bbpanel'; $('hud').appendChild(BBC.panel); } BBC.panel.style.display = ic ? 'block' : 'none'; if (ic) { bbBoard(); toast('🏀 Basket sahası · topa yürü, otomatik alırsın' + (net.mode !== 'solo' ? ' · E: rakipten top çal' : ''), 3000); } }
  const auth = bbAuth(), mine = BB.h === bbMyId();
  // top bendeyken: sahadan çıkma, arabaya binme, ölüm → topu bırak
  if (mine && (!inCourt(me.x, me.z, 1.5) || me.car || me.dead || INT || me.ride)) { const was = BB.h; bbAct({ t: 'bbd' }); if (!auth) { BB.h = null; bbHoldChanged(was); } if (!inCourt(me.x, me.z, 1.5)) toast('Top sahada kalır 🏀', 1200); }
  if (BB.h) { const p = bbHoldPos(BB.h); if (p) { BB.x = p[0]; BB.y = p[1]; BB.z = p[2]; BB.vx = BB.vy = BB.vz = 0; } else if (auth) { BB.h = null; bbPush(true); } }
  else if (near || auth) { bbPhys(dt, auth); }
  if (auth && !BB.h) { const sp = Math.abs(BB.vx) + Math.abs(BB.vz); BB.idle = sp < 0.05 ? BB.idle + dt : 0; const [lx, lz] = bbLocal(BB.x, BB.z); if (BB.idle > 45 && bbPlayers().every(p => !inCourt(p[1], p[3]))) { bbReset(); bbPush(true); } }
  // otomatik alma (istek; host karar verir)
  if (!BB.h && ic && !me.car && !me.dead && (BB.cd[bbMyId()] || 0) < performance.now() && Math.hypot(me.x - BB.x, me.z - BB.z) < 1.0 && BB.y < me.y + 1.9 && Math.hypot(BB.vx, BB.vz) < 9 && (BBC.reqT || 0) < performance.now()) { BBC.reqT = performance.now() + 300; bbAct({ t: 'bbp' }); }
  if (mine && !uiBlock()) { if (gun.fire) { if (!BBC.on) { BBC.on = true; BBC.charge = 0; BBC.dir = 1; $('bbpow')?.classList.remove('hidden'); } BBC.charge += BBC.dir * dt * 1.15; if (BBC.charge > 1) { BBC.charge = 1; BBC.dir = -1; } if (BBC.charge < 0) { BBC.charge = 0; BBC.dir = 1; } const f = $('bbpowf'); if (f) { f.style.height = (BBC.charge * 100).toFixed(1) + '%'; f.style.background = Math.abs(BBC.charge - 0.75) < 0.07 ? '#00e676' : BBC.charge > 0.82 ? '#ff5252' : '#ffd54f'; } }
    else if (BBC.on) bbShoot(); gun.press = false; }
  m.visible = near; if (near) { m.position.set(BB.x, BB.y, BB.z); const sp = Math.hypot(BB.vx, BB.vz); if (!BB.h && sp > 0.01) { m.rotation.x += BB.vz * dt / BR; m.rotation.z -= BB.vx * dt / BR; } else if (BB.h) m.rotation.x += dt * 8; }
  for (const n of COURT.nets) { const s = n.userData.sw || 0; if (s > 0) { n.userData.sw = Math.max(0, s - dt * 2.2); n.scale.set(1 - s * 0.25, 1 + Math.sin(s * 12) * 0.25 * s, 1 - s * 0.25); } }
  if (auth) bbHostSend(dt); }
// ================= SİLAH DÜKKANI + KURYE İŞLERİ (kargo merkezi, Getir moto kurye) =================
const GUN_PRICE = { 3: 12000, 1: 35000, 2: 60000 }, AMMO_PRICE = { 3: 600, 1: 1200, 2: 2000 };
const ownsGun = w => !!ECO.guns?.[w];
function nextGun() { for (let k = 1; k <= 3; k++) { const w = ((gun.w + k - 1) % 3) + 1; if (ownsGun(w)) return w === gun.w ? 0 : w; } return 0; }
function openGunShop() { if (me.car) { toast('Önce araçtan in'); return; } ECO.guns = ECO.guns || {};
  const row = w => { const W = WEPS[w], o = ownsGun(w), am = gun.ammo[w]; return `<div class="row"><div><b>${['', '🔫', '🎯', '🔫'][w]} ${W.name}</b><span>Hasar ${W.dmg} · şarjör ${W.mag} · ${o ? 'mermi ' + am[0] + '/' + am[1] : 'tuş ' + w}</span></div>${o ? `<button class="btn alt" data-am="${w}"${am[1] >= W.res && am[0] >= W.mag ? ' disabled' : ''}>Mermi doldur ${fmtTL(AMMO_PRICE[w])}</button>` : `<button class="btn" data-gb="${w}">${fmtTL(GUN_PRICE[w])} satın al</button>`}</div>`; };
  openUI(`<p class="bi">Silahlar artık satın alınır. Aldığın silah hesabında kalır, mermisi bitince buradan doldurursun.</p><div class="list">${[3, 1, 2].map(row).join('')}</div><p class="mut">Paran: ${fmtTL(ECO.money)}</p>`, '🔫 Atış & Av · Silah Dükkanı');
  onClicks({ '[data-gb]': d => { const w = +d.gb; if (ECO.money < GUN_PRICE[w]) { toast('Paran yetmiyor'); return; } addMoney(-GUN_PRICE[w]); ECO.guns[w] = 1; gun.ammo[w] = [WEPS[w].mag, WEPS[w].res]; saveEco(); toast('🔫 ' + WEPS[w].name + ' senin! Tuş ' + w, 2500); openGunShop(); },
    '[data-am]': d => { const w = +d.am; if (ECO.money < AMMO_PRICE[w]) { toast('Paran yetmiyor'); return; } addMoney(-AMMO_PRICE[w]); gun.ammo[w] = [WEPS[w].mag, WEPS[w].res]; updateAmmo(); saveEco(); toast('Mermi dolduruldu', 1200); openGunShop(); } }); }
// ---- kurye ----
const JOBK = { kargo: { ad: 'Kargo', ic: '📦', base: 90, perM: 0.32, sp: 10, min: 350, max: 2200, veh: 'car', ty: 'proace', col: '#f4b400', sizes: [[3, 'Kısa tur', 0], [5, 'Normal tur', 0], [8, 'Uzun tur', 2]] },
  getir: { ad: 'Getir', ic: '🛵', base: 50, perM: 0.24, sp: 11, min: 220, max: 1200, veh: 'moto', ty: 'kurye', col: '#5d3ebc', sizes: [[3, '3 sipariş', 0], [6, '6 sipariş', 0], [10, 'Yoğun saat (10)', 2]] } };
const GETIR_ITEMS = ['🥛 Süt', '🍞 Ekmek', '🍫 Çikolata', '🧃 Meyve suyu', '🍌 Muz', '🧀 Peynir', '☕ Kahve', '🍦 Dondurma', '🧻 Havlu', '🥤 Kola', '🥚 Yumurta', '🍉 Karpuz', '🍕 Pizza', '🧴 Şampuan'];
const JOB_SPOT = {}; let JOB = null, jobBeacon = null;
function kurLv(kind) { const K = (ECO.kur = ECO.kur || {}); return K[kind] || (K[kind] = { n: 0, lv: 0, earned: 0 }); }
const lvMul = kind => 1 + 0.06 * kurLv(kind).lv;
function jobVehicleOk(kind) { const c = me.car; if (!c) return false; return JOBK[kind].veh === 'moto' ? !!CAR_SPECS[c.ty].moto : !CAR_SPECS[c.ty].moto; }
function openJobs(kind) { const J = JOBK[kind], L = kurLv(kind), in_ = jobVehicleOk(kind); let h = `<p class="bi">${kind === 'kargo' ? 'Araçla şehirdeki dükkanlara kargo dağıt. Uzak adres daha çok para eder, zamanında teslimde ikramiye, üst üste zamanında teslimde seri bonusu var. 🥚 işaretli paketler kırılabilir, kaza yapma!' : 'Getir motoruyla siparişleri kapılara yetiştir. Süre kısa, hızlı gidersen bahşiş alırsın. 🍦 dondurma eriyor, acele et!'}</p>
  <div class="stats"><div><b>Seviye ${L.lv}</b><span>kurye seviyen</span></div><div><b>${L.n}</b><span>teslimat</span></div><div><b>+%${Math.round(L.lv * 6)}</b><span>seviye bonusu</span></div><div><b>${fmtTL(L.earned)}</b><span>toplam kazanç</span></div></div>`;
  if (JOB) h += `<div class="row"><div><b>${JOBK[JOB.kind].ic} Devam eden iş: ${Math.min(JOB.i, JOB.list.length - 1)}/${JOB.list.length - 1}</b><span>Kasada ${fmtTL(JOB.earned)} birikti. Para tur bitip ${JOB.rent ? 'araç şubeye teslim edilince' : 'şubeye dönünce'} hesabına yatar (+%10 bonus). Yarıda bırakırsan bonus yok${JOB.rent ? ', araç şubede değilse çekici ücreti ₺500' : ''}.</span></div><button class="btn alt" data-jq="1">İşi bırak</button></div>`;
  else { h += `<div class="list">` + J.sizes.map(([n, ad, lv], i) => `<div class="row"><div><b>${J.ic} ${ad}</b><span>${n} ${kind === 'kargo' ? 'paket' : 'sipariş'}${lv > L.lv ? ' · seviye ' + lv + ' gerekli' : ''}</span></div><button class="btn" data-js="${i}"${lv > L.lv ? ' disabled' : ''}>${in_ ? 'Başla' : 'Şirket ' + (J.veh === 'moto' ? 'motoruyla' : 'aracıyla') + ' başla'}</button></div>`).join('') + `</div>`;
    h += `<p class="mut">${in_ ? 'Kendi aracınla çalışacaksın.' : (J.veh === 'moto' ? 'Getir sana mor bir motor verir.' : 'Merkez sana sarı bir kargo minibüsü verir.')} Her ${8} teslimatta seviye atlarsın. Kazanç kasada birikir, tur bitince ${in_ ? 'şubeye dönünce' : 'aracı şubeye geri getirince'} hepsi +%10 bonusla hesabına yatar.</p>`; }
  openUI(h, J.ic + ' ' + (kind === 'kargo' ? 'Beylikdüzü Kargo Merkezi' : 'Getir · Moto Kurye Şubesi'));
  onClicks({ '[data-jq]': () => { jobEnd(false); closeUI(); }, '[data-js]': d => { const n = J.sizes[+d.js][0]; closeUI(); jobStart(kind, n); } }); }
function jobDests(kind, x0, z0, n) { const J = JOBK[kind], out = []; let px = x0, pz = z0; const pool = SIGNS.filter(s => s.y === 4.15 && s.text && s.text.length > 1);
  for (let k = 0; k < n; k++) { let best = null; for (let tries = 0; tries < 60 && !best; tries++) { const s = pool[Math.floor(Math.random() * pool.length)]; if (!s) break; const d = Math.hypot(s.x - px, s.z - pz); if (d < J.min || d > J.max * (tries > 40 ? 1.6 : 1)) continue;
      for (const off of [3.5, 5.5, 7.5]) { const x = s.x + Math.sin(s.ry) * off, z = s.z + Math.cos(s.ry) * off; if (!blocked(x, z) && !insideBuilding(x, z)) { best = { name: s.text, x, z, d }; break; } } if (out.some(o => o.name === best?.name)) best = null; }
    if (!best) break; const fr = kind === 'kargo' && Math.random() < 0.25, items = kind === 'getir' ? Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => GETIR_ITEMS[Math.floor(Math.random() * GETIR_ITEMS.length)]) : null;
    out.push({ ...best, fr, items, tl: Math.round((kind === 'kargo' ? 30 : 22) + best.d / J.sp), pay: Math.round((J.base + best.d * J.perM) * lvMul(kind)) }); px = best.x; pz = best.z; }
  return out; }
function jobStart(kind, n) { const J = JOBK[kind], S = JOB_SPOT[kind] || { x: me.x, z: me.z, yaw: me.yaw };
  const list = jobDests(kind, me.x, me.z, n); if (!list.length) { toast('Şu an adres bulunamadı, tekrar dene'); return; }
  const rent = !jobVehicleOk(kind); if (rent) { spawnOwned({ u: 'job_' + kind, ty: J.ty, col: J.col, rim: CAR_SPECS[J.ty].rim, eng: 0 }, S.x, S.z, S.yaw); }
  // son durak: şubeye dönüş (kiralık aracı bırak, kasadaki parayı al)
  list.push({ ret: true, name: (kind === 'kargo' ? 'Kargo Merkezi' : 'Getir şubesi') + (rent ? ' · aracı teslim et' : ' · parayı al'), x: S.x, z: S.z, tl: 1e5, pay: 0 });
  JOB = { kind, list, i: 0, earned: 0, streak: 0, t: 0, rent }; jobNext(); toast(J.ic + ' İş başladı! Haritadaki sarı işarete git. ' + (kind === 'getir' ? 'Siparişler motorda.' : 'Paketler araçta.'), 4000); }
function jobNext() { const P = JOB.list[JOB.i]; if (!P) return; P.t0 = JOB.t; P.dmg = false;
  if (!jobBeacon) { const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0xffd600, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }); const c = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 70, 20, 1, true), m); c.position.y = 35; g.add(c);
    const r = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.2, 32), new THREE.MeshBasicMaterial({ color: 0xffd600, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); r.rotation.x = -Math.PI / 2; r.position.y = 0.25; g.add(r); g.userData.r = r; scene.add(g); jobBeacon = g; }
  jobBeacon.visible = true; jobBeacon.position.set(P.x, groundH(P.x, P.z), P.z); jobHud(); }
function jobEnd(done) { if (!JOB) return; const J = JOBK[JOB.kind];
  if (done) { const b = Math.round(JOB.earned * 0.1); if (JOB.earned + b > 0) addMoney(JOB.earned + b, me.x, me.z, J.ic); toast('🏁 ' + (JOB.rent ? 'Araç teslim edildi! ' : 'Tur bitti! ') + fmtTL(JOB.earned + b) + ' hesabına yattı (tur bonusu ' + fmtTL(b) + ')', 5000); }
  else { // işi yarıda bırakma: kasadaki para bonussuz verilir; kiralık araç şubede değilse çekici ücreti kesilir
    const c = JOB.rent ? jobCar() : null, S = JOB_SPOT[JOB.kind] || { x: me.x, z: me.z }, far = c && (c.x - S.x) ** 2 + (c.z - S.z) ** 2 > 60 * 60 && me.car !== c, fee = far ? 500 : 0, net_ = Math.max(0, JOB.earned - fee);
    if (c) jobReturnCar(c); if (net_ > 0) addMoney(net_, me.x, me.z, J.ic); if (JOB.earned < fee) addMoney(JOB.earned - fee);
    toast('İş bırakıldı' + (net_ > 0 ? ' · ' + fmtTL(net_) + ' hesabına yattı' : '') + (fee ? ' · araç şubede değildi, çekici ücreti −' + fmtTL(fee) : ''), 3500); }
  JOB = null; if (jobBeacon) jobBeacon.visible = false; $('jobp')?.classList.add('hidden'); $('jobarr')?.classList.add('hidden'); saveEco(); }
function jobCrash(v) { if (!JOB || v < 4) return; const P = JOB.list[JOB.i]; if (P?.fr && !P.dmg) { P.dmg = true; toast('💥 Kırılacak paket hasar gördü! Ödeme yarıya düşer', 2500); } }
function jobDeliver() { const P = JOB.list[JOB.i], J = JOBK[JOB.kind], L = kurLv(JOB.kind), used = JOB.t - P.t0, onT = used <= P.tl;
  let pay = P.pay, notes = []; if (onT) { JOB.streak++; const sb = Math.min(0.3, (JOB.streak - 1) * 0.05); pay *= 1.2 + sb; notes.push('zamanında +%' + Math.round((0.2 + sb) * 100)); } else { JOB.streak = 0; pay *= 0.7; notes.push('geç kaldın −%30'); }
  if (P.dmg) { pay *= 0.5; notes.push('hasarlı −%50'); } let tip = 0; if (JOB.kind === 'getir' && used < P.tl * 0.6) { tip = 15 + Math.floor(Math.random() * 46); notes.push('bahşiş ' + fmtTL(tip)); }
  pay = Math.round(pay) + tip; JOB.earned += pay; stat('del'); addXP(onT ? 25 : 12); L.n++; L.earned += pay; if (L.n % 8 === 0 && L.lv < 10) { L.lv++; setTimeout(() => toast('⭐ Kurye seviyesi ' + L.lv + '! Artık her teslimat %' + L.lv * 6 + ' fazla öder', 3500), 1600); }
  JOB.i++; const last = JOB.list[JOB.i]?.ret;
  toast(J.ic + ' Teslim edildi: ' + P.name + ' · kasaya +' + fmtTL(pay) + ' (' + notes.join(', ') + ')' + (JOB.streak > 1 ? ' · seri x' + JOB.streak : '') + (last ? ' · 🏁 Hepsi bitti! ' + (JOB.rent ? 'Aracı şubeye geri götür, ' : 'Şubeye dön, ') + fmtTL(JOB.earned) + ' + tur bonusu orada hesabına yatacak' : ''), last ? 5500 : 3000); crashSound && beep();
  if (JOB.i >= JOB.list.length) jobEnd(true); else jobNext(); saveEco(); }
function jobCar() { return JOB ? cars.find(c => c && c.own === 'job_' + JOB.kind && !c.ph) : null; }
// kiralık aracı şubeye teslim: araç kaybolur (online: herkesten kalkar)
function jobReturnCar(c) { if (!c) return; if (me.car === c) { c.v = 0; c.kx = c.kz = c.kw = 0; toggleCar(); } c.pvx = c.pvz = c.pw = 0; c.coast = 0; const i = PUSHED.indexOf(c); if (i >= 0) PUSHED.splice(i, 1);
  c.x = c.z = 1e6; c.vis = false; c.ph = true; c.mesh.position.set(c.x, 0, c.z); net.send({ t: 'exit', car: c.id, x: 1e6, z: 1e6, yaw: 0, gone: 1 }); }
function jobArrive() { const c = jobCar(), S = JOB_SPOT[JOB.kind] || { x: me.x, z: me.z };
  if (JOB.rent && c && me.car !== c && (c.x - S.x) ** 2 + (c.z - S.z) ** 2 > 20 * 20) { if (!(JOB.nagT > JOB.t)) { JOB.nagT = JOB.t + 6; toast('🚐 Şirket aracını da getirmen lazım! Para araç teslim edilince yatar', 3000); } return; }
  if (JOB.rent) jobReturnCar(c); JOB.i = JOB.list.length; jobEnd(true); }
function jobHud() { let p = $('jobp'); if (!p) { p = document.createElement('div'); p.id = 'jobp'; $('hud').appendChild(p); const a = document.createElement('div'); a.id = 'jobarr'; a.textContent = '⬆'; $('hud').appendChild(a); }
  if (!JOB) return; const P = JOB.list[JOB.i], J = JOBK[JOB.kind], d = Math.hypot(P.x - me.x, P.z - me.z), left = P.tl - (JOB.t - P.t0);
  p.classList.remove('hidden'); $('jobarr').classList.remove('hidden');
  if (P.ret) { p.innerHTML = `<b>${J.ic} ${J.ad} · 🏁 Şubeye dön</b><br>📍 ${P.name}<br>${d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'} · kasada <b>${fmtTL(JOB.earned)}</b> + %10 bonus`; return; }
  p.innerHTML = `<b>${J.ic} ${J.ad} ${JOB.i + 1}/${JOB.list.length - 1}</b>${JOB.streak > 1 ? ' <span class="st">seri x' + JOB.streak + '</span>' : ''}<br>📍 ${P.name}${P.fr ? ' 🥚' : ''}${P.dmg ? ' 💥' : ''}<br>${P.items ? '<small>' + P.items.join(' · ') + '</small><br>' : ''}${d > 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m'} · <span style="color:${left < 0 ? '#ff5252' : left < 15 ? '#ffd54f' : '#b9f6ca'}">⏱ ${left < 0 ? '−' : ''}${Math.floor(Math.abs(left) / 60)}:${String(Math.floor(Math.abs(left) % 60)).padStart(2, '0')}</span> · ${fmtTL(P.pay)}`; }
function stepJob(dt) { if (!JOB) return; JOB.t += dt; const P = JOB.list[JOB.i]; if (!P) return; const dx = P.x - me.x, dz = P.z - me.z, d = Math.hypot(dx, dz);
  if (P.ret) { if (me.car ? d < 12 && Math.abs(me.car.v) < 5 : d < 6 && !INT) { jobArrive(); if (!JOB) return; } }
  else { const ok = me.car ? d < 9 && Math.abs(me.car.v) < 5 && jobVehicleOk(JOB.kind) : d < 4 && !INT; if (ok) { jobDeliver(); return; } }
  if (jobBeacon) { jobBeacon.userData.r.scale.setScalar(1 + Math.sin(JOB.t * 4) * 0.08); jobBeacon.visible = d > 3; }
  stepJob.h = (stepJob.h || 0) - dt; if (stepJob.h <= 0) { stepJob.h = 0.25; jobHud(); }
  const rx = Math.cos(me.yaw), rz = -Math.sin(me.yaw), fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw); $('jobarr').style.transform = `translateX(-50%) rotate(${Math.atan2(dx * rx + dz * rz, dx * fx + dz * fz)}rad)`; }
function jobMinimap(g, tx, tz, s, big) { if (!JOB) return; const P = JOB.list[JOB.i]; if (!P) return; g.fillStyle = '#ffd600'; g.strokeStyle = '#000'; g.lineWidth = 2 * s; g.beginPath(); g.arc(tx(P.x), tz(P.z), (big ? 12 : 6) * s, 0, 7); g.fill(); g.stroke(); }
// ---------- başlat ----------
let starting = false;
async function start(mode, code) {
  if (starting || started) return; starting = true;
  const nm0 = $('name').value.trim().slice(0, 14), lr = await login(nm0, $('pass').value); const nm = nm0 || 'Misafir' + Math.floor(Math.random() * 100); if (lr !== 'ok' && lr !== 'new') { alertBox(lr); starting = false; return; }
  me.name = nm; store.set('bdz_name', me.name); if (mode === 'solo') try { sessionStorage.setItem('bdz_resume', JSON.stringify({ n: nm0, p: $('pass').value, t: Date.now() })); } catch (e) {}
  me.color = '#' + new THREE.Color().setHSL(Math.random(), 0.7, 0.5).getHexString();
  if (IS_TOUCH) goFull(true);
  $('menu').classList.add('hidden'); $('loading').classList.remove('hidden'); lobbyViewStop();
  try {
    if (!MAP) { setLoad('Arabalar hazırlanıyor…', 0.03); await carModelsReady(); setLoad('Harita indiriliyor…', 0.05); loadGround().catch(e => console.warn('zemin dokuları', e)); NAMES_P = loadNames(); [MAP] = await Promise.all([MAP_P.catch(mapFetch), loadTerrain()]); for (const p of PLOTS) terrFlat(p.x, p.z, 24 + TGS, 24 + TGS, 24); /* arsa zemini eğimli arazide çimen/karo arasından titriyordu */ K = MAP.k; ORIGIN = MAP.origin; await buildWorld(); spawnCars(); setupMapUI(); setupChat(); }
    if (mode === 'host') { setLoad('Oda kuruluyor…', 0.95); code = code || Math.random().toString(36).slice(2, 6).toUpperCase(); await net.startHost(code); net.code = code; lobbyHostStart(); history.replaceState(null, '', '?oda=' + code); unplaceAll(); }
    if (mode === 'join') { setLoad('Odaya bağlanılıyor…', 0.95); await net.startClient(code); net.code = code; unplaceAll(); }
  } catch (e) { console.error(e); $('loading').classList.add('hidden'); $('menu').classList.remove('hidden'); alertBox('Bağlanamadı: ' + (e.message || e.type || e)); net.mode = 'solo'; starting = false; setTimeout(lobbyView, 500); return; }
  if (mesh) scene.remove(mesh);
  { const sv = [...me.name].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) | 0; if (!ACC.a.look) { ACC.a.look = defLook(sv); ACC.needLook = true; } ACC.a.look.own = ACC.a.look.own || {}; me.color = ACC.a.look.sh; mesh = lookChar(ACC.a.look); } scene.add(mesh);
  const sp = ACC.a.pos; const [px, pz] = LM.perla;
  if (sp && !blocked(sp[0], sp[1]) && mode !== 'join') { me.x = sp[0]; me.z = sp[1]; } else { me.x = px; me.z = pz + 40; } // yeni oyuncu ve odaya katılan: Perlavista'da (arkadaşlar aynı yerde buluşsun)
  teleport(me.x, me.z);
  $('loading').classList.add('hidden'); $('hud').classList.remove('hidden'); if (IS_TOUCH) setupTouch(); fitView(); updateHp(); audio();
  started = true; applyGfx(); updateChunks(me.x, me.z); updateCarVis(me.x, me.z); updateTopL(); $('money').classList.remove('hidden'); offlineEarnings(); updateMoney(); { const S = stt(); if (Object.keys(ECO.biz || {}).length) S.biz = Math.max(S.biz || 0, 1); if ((ECO.garage || []).length) S.carbuy = Math.max(S.carbuy || 0, 1); if ((ECO.homes || []).length) S.home = Math.max(S.home || 0, 1); S.lv = lvOf(ECO.xp || 0); ECO.lv = S.lv; drawLv(); setTimeout(checkAch, 4000); } updateBizVis(me.x, me.z);
  if (mode === 'host') { const link = location.origin + location.pathname + '?oda=' + net.code; navigator.clipboard?.writeText(link).catch(() => {}); toast('Oda kodu: ' + net.code + ' — link kopyalandı, kankalarına at!', 6000); }
  else toast(!nm0 ? '👤 Misafir olarak oynuyorsun. İlerlemen için nick + şifre ile gir' : lr === 'new' ? '👤 Yeni hesap açıldı: ' + me.name + ' (şifreni unutma!)' : '👋 Tekrar hoş geldin ' + me.name + ' · ' + fmtTL(ECO.money), 4000);
  setupPerla();
  if (ACC.needLook) setTimeout(() => openStyle('create'), 700);
}
// ---------- ODA LİSTESİ (lobi): kurulan odalar giriş ekranında görünür, tıklayınca girilir ----------
// Sabit bir lobi kimliğini (PREFIX+'LOBI') ilk oda kuran sahiplenir ve kayıt defteri olur; diğer odalar ona kendini bildirir.
// O kapanırsa sıradaki oda kurucusu birkaç saniye içinde lobiyi devralır. Menüdekiler lobiye bağlanıp listeyi ister.
const LOBBY = { id: PREFIX + 'LOBI', reg: null, rooms: new Map(), peer: null, conn: null, timer: 0, view: null, vconn: null, vtimer: 0, list: [] };
function lobbyServe() { // bu oyuncu lobi kayıt defteri olmayı dener
  if (LOBBY.reg || NO_RTC) return; let p; try { p = new Peer(LOBBY.id, PEER_OPT); } catch (e) { return; } LOBBY.reg = p;
  p.on('error', () => { try { p.destroy(); } catch (e) {} if (LOBBY.reg === p) LOBBY.reg = null; });
  p.on('connection', c => c.on('data', m => { if (!m) return; const now = Date.now(); for (const [k, r] of LOBBY.rooms) if (now - r.t > 25000) LOBBY.rooms.delete(k);
    if (m.t === 'reg' && /^[A-Z0-9]{3,6}$/.test(m.code || '')) LOBBY.rooms.set(m.code, { code: m.code, n: String(m.n || 'Oda').slice(0, 14), c: Math.max(1, Math.min(4, +m.c || 1)), t: now });
    else if (m.t === 'unreg') LOBBY.rooms.delete(m.code);
    else if (m.t === 'list') c.send({ t: 'rooms', r: [...LOBBY.rooms.values()].map(r => [r.code, r.n, r.c]) }); })); }
function lobbyRegister() { // oda kurucusu: her 8 sn'de kendini lobiye bildir
  if (net.mode !== 'host' || NO_RTC) return; const msg = () => ({ t: 'reg', code: net.code, n: me.name || 'Misafir', c: 1 + net.conns.filter(c => c.open).length });
  if (LOBBY.reg?.open) { const r = msg(); LOBBY.rooms.set(r.code, { code: r.code, n: r.n, c: r.c, t: Date.now() }); return; } // lobi biziz
  if (LOBBY.conn?.open) { LOBBY.conn.send(msg()); return; }
  if (LOBBY.conn) return; const c = net.peer.connect(LOBBY.id, { reliable: true }); LOBBY.conn = c;
  const fail = setTimeout(() => { if (!c.open) { try { c.close(); } catch (e) {} LOBBY.conn = null; lobbyServe(); } }, 6000);
  c.on('open', () => { clearTimeout(fail); c.send(msg()); }); c.on('close', () => { if (LOBBY.conn === c) LOBBY.conn = null; }); c.on('error', () => { if (LOBBY.conn === c) LOBBY.conn = null; }); }
function lobbyHostStart() { if (NO_RTC) return; lobbyServe(); clearInterval(LOBBY.timer); LOBBY.timer = setInterval(lobbyRegister, 8000); setTimeout(lobbyRegister, 1500); }
// menü: listeyi iste ve göster
function lobbyView() { if (NO_RTC || started) return; const ask = () => { if (started) return lobbyViewStop(); const v = LOBBY.view; if (!v || v.destroyed) return;
    if (LOBBY.vconn?.open) { LOBBY.vconn.send({ t: 'list' }); return; } if (LOBBY.vconn) { try { LOBBY.vconn.close(); } catch (e) {} } if (!v.open) return;
    const c = v.connect(LOBBY.id, { reliable: true }); LOBBY.vconn = c; c.on('open', () => c.send({ t: 'list' })); c.on('data', m => { if (m?.t === 'rooms') { LOBBY.list = m.r || []; drawRooms(); } }); c.on('close', () => { if (LOBBY.vconn === c) LOBBY.vconn = null; }); };
  try { LOBBY.view = new Peer(PEER_OPT); } catch (e) { return; } LOBBY.view.on('open', ask); LOBBY.view.on('error', e => { if (e.type === 'peer-unavailable') { LOBBY.list = []; drawRooms(); LOBBY.vconn = null; } });
  LOBBY.vtimer = setInterval(ask, 5000); }
function lobbyViewStop() { clearInterval(LOBBY.vtimer); try { LOBBY.view?.destroy(); } catch (e) {} LOBBY.view = LOBBY.vconn = null; }
function drawRooms() { const box = $('rooms'), L = $('roomlist'); if (!box) return; box.classList.remove('hidden'); L.innerHTML = '';
  if (!LOBBY.list.length) { L.innerHTML = '<div class="none">Şu an açık oda yok. İlk odayı sen kur!</div>'; return; }
  for (const [code, n, c] of LOBBY.list) { const b = document.createElement('button'); const full = c >= 4; b.innerHTML = '<span></span><i></i>'; b.firstChild.textContent = '🏠 ' + n; b.lastChild.textContent = c + '/4' + (full ? ' · dolu' : ' · Katıl ▶');
    if (full) b.style.opacity = 0.5; else b.onclick = () => { $('code').value = code; start('join', code); }; L.appendChild(b); } }
function alertBox(t) { const s = document.querySelector('#menu small'); s.innerHTML = '<b style="color:#ff8a80">' + t + '</b>'; }
$('name').value = store.get('bdz_name') || '';
$('qual').value = QUAL; $('qual').onchange = e => { store.set('bdz_q', e.target.value); location.reload(); };
$('bSolo').onclick = () => start('solo');
try { const r = JSON.parse(sessionStorage.getItem('bdz_resume') || 'null'); if (r && Date.now() - r.t > 45000 && !/[?&]oda=/.test(location.search)) { $('name').value = r.n; $('pass').value = r.p; setTimeout(() => start('solo'), 0); } } catch (e) {}
const NO_RTC = typeof RTCPeerConnection === 'undefined';
const rtcMsg = 'Online oyun bu önizleme penceresinde çalışmıyor (tarayıcı burada WebRTC bağlantısını engelliyor). Online için oyunun tek dosya halini (BEYLIKDUZU-ACIK-DUNYA.html) bilgisayarına indirip Chrome ile aç, ya da GitHub linkinden gir. Tek başına gez burada da çalışır.';
$('bHost').onclick = () => NO_RTC ? alertBox(rtcMsg) : start('host');
$('bJoin').onclick = () => { if (NO_RTC) return alertBox(rtcMsg); const c = $('code').value.trim().toUpperCase(); if (c) start('join', c); };
if (!NO_RTC) setTimeout(lobbyView, 300);
if (NO_RTC) { $('bHost').style.opacity = 0.55; $('bJoin').style.opacity = 0.55; $('bHost').textContent = 'Oda kur (bu pencerede kapalı ⓘ)'; }
const qp = new URLSearchParams(location.search).get('oda'); if (qp) { $('code').value = qp.toUpperCase(); $('bJoin').textContent = 'Katıl ▶'; $('bJoin').className = ''; }
/* ---- ?debug=1: zemin çakışma bulucu · F8: çevreyi tara (kırmızı direkler) · F9: sıradaki çakışmaya git ----
   Ekranda görünen yükseklik = katman y + arazi; arazi üçgenin yalnız köşelerinde örneklenip içinde doğrusal çekilir (gölgelendirici böyle yapar).
   Aynı noktada iki katmanın görünen sırası gerçek sırasından farklıysa ya da aralarında < 1 cm kaldıysa o nokta titrer (z-fighting). */
const ZS = { hits: [], k: 0, mk: null };
function zScan(cx = me.x, cz = me.z, R = 250, show = true) {
  const t0 = performance.now(), cells = new Map(), x0 = cx - R, z0 = cz - R, N = 2 * R, v = new THREE.Vector3(), wx = [0, 0, 0], wy = [0, 0, 0], wz = [0, 0, 0], wd = [0, 0, 0], co = [0, 0, 0];
  let mid = 0, tris = 0, skipped = 0; const DEC = []; scene.updateMatrixWorld(); ZS.ms = []; ZS.cells = cells; ZS.o = [x0, z0]; // incelemek için (__game.ZS)
  scene.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.visible || Array.isArray(o.material)) return; for (let q = o.parent; q && q !== scene; q = q.parent) if (!q.visible && !q.userData.chunk) return; /* gizli gruptaki (iç mekân, hazır model) şeyler sayılmaz */ const m = o.material, df = m.defines || {};
    if ('NOTERR' in df || 'TERR_SEA' in df || m.transparent) return; /* deniz araziyle kaymaz, kıyı ayrı konu */ const G = o.geometry, P = G.attributes.position; if (!P) return; if (!P.array) { skipped++; return; }
    if (!G.boundingSphere) G.computeBoundingSphere(); v.copy(G.boundingSphere.center).applyMatrix4(o.matrixWorld); const br = G.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis();
    if (Math.abs(v.x - cx) > R + br || Math.abs(v.z - cz) > R + br || v.y - br > 0.6) return;
    const id = ++mid; ZS.ms[id] = o; DEC[id] = m === matDecal; /* çizgi katmanı: yalnız altındaki asfaltın üstüne çıkıp çıkmadığına bakılır (yırtık) */ const E = o.matrixWorld.elements, TB = 'TERR_BASE' in df && G.attributes.tb?.array ? G.attributes.tb : null, C = G.attributes.color?.array ? G.attributes.color : null, I = G.index?.array, n = I ? I.length : P.count, DT = G.attributes.dtag?.array, cs = C && !(C.array instanceof Float32Array) ? 1 / 127.5 : 1, mc = m.color ? m.color.r * 7 + m.color.g * 3 + m.color.b : 0; // renk: Uint8 (0..2 aralığı) ya da Float32
    for (let t = 0; t + 2 < n; t += 3) {
      for (let k = 0; k < 3; k++) { const i = I ? I[t + k] : t + k, x = P.getX(i), y = P.getY(i), z = P.getZ(i);
        wx[k] = E[0] * x + E[4] * y + E[8] * z + E[12]; wy[k] = E[1] * x + E[5] * y + E[9] * z + E[13]; wz[k] = E[2] * x + E[6] * y + E[10] * z + E[14];
        wd[k] = wy[k] + (TB && TB.getZ(i) > 0.5 ? terrH(TB.getX(i) * 0.25, TB.getY(i) * 0.25) : terrH(wx[k], wz[k])); co[k] = C ? (C.array[i * 3] * 7 + C.array[i * 3 + 1] * 3 + C.array[i * 3 + 2]) * cs : mc; }
      const ylo = Math.min(wy[0], wy[1], wy[2]), yhi = Math.max(wy[0], wy[1], wy[2]); if (yhi - ylo > 0.02 || ylo < -0.5 || yhi > 0.6) continue; // yalnız yerdeki yatay yüzeyler
      const ax = wx[0], az = wz[0], bx = wx[1] - ax, bz = wz[1] - az, qx = wx[2] - ax, qz = wz[2] - az, det = bx * qz - bz * qx; if (det > -1e-6 && m.side !== THREE.DoubleSide) continue; tris++; // aşağı bakan yüz (kutu tabanı) görünmez
      const gx0 = Math.max(0, Math.ceil(Math.min(wx[0], wx[1], wx[2]) - x0 - 0.37)), gx1 = Math.min(N - 1, Math.floor(Math.max(wx[0], wx[1], wx[2]) - x0 - 0.37)),
        gz0 = Math.max(0, Math.ceil(Math.min(wz[0], wz[1], wz[2]) - z0 - 0.41)), gz1 = Math.min(N - 1, Math.floor(Math.max(wz[0], wz[1], wz[2]) - z0 - 0.41));
      for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) { const dx = x0 + gx + 0.37 - ax, dz = z0 + gz + 0.41 - az; // kenarlara denk gelmesin diye kaydırılmış örnek noktası
        const u = (dx * qz - dz * qx) / det, w = (bx * dz - bz * dx) / det; if (u < 0 || w < 0 || u + w > 1) continue;
        const key = gx * 100000 + gz; let L = cells.get(key); if (!L) cells.set(key, L = []);
        L.push(wd[0] + u * (wd[1] - wd[0]) + w * (wd[2] - wd[0]), wy[0] + u * (wy[1] - wy[0]) + w * (wy[2] - wy[0]), co[0] + u * (co[1] - co[0]) + w * (co[2] - co[0]), id * 65536 + (DT ? DT[I ? I[t] : t] : 65535)); } } }); // id·65536 + kaynak etiketi
  const B = new Map(); let pts = 0, tears = 0, decs = 0;
  for (const [key, L] of cells) { if (L.length < 8) continue; let worst = null, tear = 0, dec2 = 0;
    for (let a = 0; a < L.length; a += 4) for (let b = a + 4; b < L.length; b += 4) { const dn = L[b + 1] - L[a + 1], dd = L[b] - L[a]; let bad;
      const da = DEC[L[a + 3] / 65536 | 0], db = DEC[L[b + 3] / 65536 | 0];
      if (da && db) { if (Math.abs(dn) < 0.0015 && Math.abs(L[a + 2] - L[b + 2]) >= 0.15) { bad = 1.5; dec2 = 1; if (!worst || bad > worst) worst = bad; } continue; } /* iki çizgi (ok/yama/rögar) aynı yükseklikte farklı renkte: birbirini yer */
      if (da || db) { const d = da ? a : b, f = da ? b : a; /* çizginin altındaki (ya da aynı yükseklikteki) zemin görünüşte çizginin üstüne çıkıyorsa çizgi yırtılır */
        if (L[f + 1] > L[d + 1] + 0.004 || L[f] - L[d] < 0.003) continue; bad = 2 + L[f] - L[d]; tear = 1; if (!worst || bad > worst) worst = bad; continue; }
      if (Math.abs(L[a + 2] - L[b + 2]) < 0.15) continue; // aynı renk: titrese de görünmez
      if (Math.abs(dn) < 0.004) bad = 1; // aynı yükseklikte iki farklı renkli yüzey
      else bad = Math.sign(dn) * dd < 0.01 ? 1 + Math.abs(dn) - Math.sign(dn) * dd : 0; // üstteki katman görünüşte alttakine değiyor / altına geçiyor
      if (bad && (!worst || bad > worst)) worst = bad; }
    if (!worst) continue; pts++; tears += tear; decs += dec2; const gx = Math.floor(key / 100000), gz = key % 100000, x = x0 + gx, z = z0 + gz, bk = Math.floor(x / 8) * 1e5 + Math.floor(z / 8), h = B.get(bk);
    if (!h || worst > h[2]) B.set(bk, [x, z, worst]); }
  ZS.hits = [...B.values()].sort((a, b) => Math.hypot(a[0] - cx, a[1] - cz) - Math.hypot(b[0] - cx, b[1] - cz)); ZS.k = 0;
  if (show) { if (ZS.mk) { scene.remove(ZS.mk); ZS.mk.dispose(); } const n = ZS.hits.length;
    if (n) { const mk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 4, 0.25), new THREE.MeshBasicMaterial({ color: 0xff1744 }), n), M = new THREE.Matrix4(); ZS.hits.forEach(([x, z], i) => mk.setMatrixAt(i, M.makeTranslation(x, 2, z))); mk.frustumCulled = false; scene.add(mk); ZS.mk = mk; }
    toast(`🔍 ${tris} yüzey · ${pts} m² çakışma (${tears} m² çizgi yırtığı, ${decs} m² çizgi üst üste) · ${n} yer (${Math.round(performance.now() - t0)} ms) · F9: sıradakine git`, 5000); }
  return { tris, pts, tears, decs, spots: ZS.hits.length, skipped, ms: Math.round(performance.now() - t0) };
}
/* ekran dedektörü (zShot): kavşak önlerinde oyuncu gözünden bakılır; aynı kare iki kez çizilir (çizgi katmanı normal / güçlü öne alınmış).
   Fark eden piksel = çizginin üstüne çıkan zemin (yırtık). Yalnız 20 m'ye kadar bakılır: güçlü öne alma uzakta bordürü deler. */
function zShot({ max = 600, lift: LY = 0.003, w: W = 256, show = true } = {}) {
  const t0 = performance.now(), H = Math.round(W * 0.75), rt = new THREE.WebGLRenderTarget(W, H), A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4), C = new Uint8Array(W * H * 4), cam = new THREE.PerspectiveCamera(60, W / H, camera.near, 20);
  const P3 = TERR.P[3], P0 = TERR.P[0], u0 = matDecal.polygonOffsetUnits, out = []; let views = 0, px = 0; TERR.P[0] = TERR.H ? 1 : 0;
  const lift = y => { for (const c of chunks.values()) for (const m of c.group.children) if (m.userData.lift) m.position.y = y; }; lift(LY); /* lift: denenecek çizgi yüksekliği (0 = yamasız) */
  const E2 = RN.edges.filter(E => E.w.hw >= 1.9 && E.L - E.cb - E.ca > 12 && !(E.E && E.E.some(e => Math.abs(e) > 0.01))), k = Math.max(1, Math.ceil(E2.length * 2 / max));
  for (let i = 0; i < E2.length * 2; i += k) { const E = E2[i >> 1], end = i & 1, s = end ? E.L - E.cb - 9 : E.ca + 9, p = rnAt(E, s), d = end ? 1 : -1, tx = p.x + p.ux * d * 9, tz = p.z + p.uz * d * 9;
    for (const c of chunks.values()) { const on = Math.abs(c.cx - p.x) < CHUNK && Math.abs(c.cz - p.z) < CHUNK; if (on) idxChunk(c); c.group.visible = on; }
    TERR.P[3] = terrH(p.x, p.z); cam.position.set(p.x, 2.4, p.z); cam.lookAt(tx, 0.15 + terrH(tx, tz) - TERR.P[3], tz); cam.updateMatrixWorld();
    renderer.setRenderTarget(rt); matDecal.polygonOffsetUnits = u0; renderer.render(scene, cam); /* ısınma: yeni açılan parçanın ilk karesi (yükleme) farklı çıkıyordu */ renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, W, H, A);
    matDecal.polygonOffsetUnits = -200; renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, W, H, B); matDecal.polygonOffsetUnits = u0; renderer.render(scene, cam); renderer.readRenderTargetPixels(rt, 0, 0, W, H, C); views++;
    const df = (X, Y, q) => Math.abs(X[q] - Y[q]) + Math.abs(X[q + 1] - Y[q + 1]) + Math.abs(X[q + 2] - Y[q + 2]); let n = 0; for (let q = 0; q < A.length; q += 4) if (df(A, B, q) > 30 && df(A, C, q) < 8) n++; /* yalnız kararlı pikseller (aynı ayarla iki çizimde aynı) */
    if (n > 2) { px += n; out.push([p.x, p.z, n, tx, tz]); } }
  renderer.setRenderTarget(null); rt.dispose(); TERR.P[3] = P3; TERR.P[0] = P0; lift(0.003); updateChunks(me.x, me.z); out.sort((a, b) => b[2] - a[2]); ZS.hits = out.map(([x, z, n]) => [x, z, n]); ZS.k = 0;
  if (show) toast(`📷 ${views} bakış · ${out.length} yırtıklı · ${px} piksel (${Math.round(performance.now() - t0)} ms) · F9: sıradakine git`, 5000);
  return { views, torn: out.length, px, ms: Math.round(performance.now() - t0), top: out.slice(0, 8).map(r => r.map(v => Math.round(v))) };
}
/* ---------- mimari bulucular ----------
   zOverlap: bina ayak izi yola/kaldırıma taşıyor mu (m², en kötüden). zPass: kapılardan yürüme/araba hattı çarpışma çizgisine takılıyor mu.
   zPerf: sabit bakışlardan çizim çağrısı, üçgen, FPS (önce/sonra karşılaştırması için; tarayıcı paneli görünür olmalı). */
function zOverlap(cx = me.x, cz = me.z, R = 450) { const out = [], seen = new Set();
  for (const L of bGrid.values()) for (const o of L) { if (seen.has(o)) continue; seen.add(o); const ox = (o.x0 + o.x1) / 2, oz = (o.z0 + o.z1) / 2; if (Math.abs(ox - cx) > R || Math.abs(oz - cz) > R) continue;
    let n = 0; for (let x = o.x0 + 0.5; x < o.x1; x += 1) for (let z = o.z0 + 0.5; z < o.z1; z += 1) { if (!pip(x, z, o.R)) continue; const rd = nearRoad(x, z, 30); if (rd && rd.d < -0.6) n++; }
    if (n) out.push([Math.round(ox), Math.round(oz), n]); }
  return out.sort((a, b) => b[2] - a[2]); }
function zPass(list = (INV.G2 || []).map(([x, z]) => [x, z])) { const segX = (ax, az, bx, bz, s) => { const d1x = bx - ax, d1z = bz - az, d2x = s[2] - s[0], d2z = s[3] - s[1], den = d1x * d2z - d1z * d2x; if (Math.abs(den) < 1e-9) return false;
    const t = ((s[0] - ax) * d2z - (s[1] - az) * d2x) / den, u = ((s[0] - ax) * d1z - (s[1] - az) * d1x) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1; };
  const hit = (ax, az, bx, bz) => { for (let i = Math.floor(Math.min(ax, bx) / CG); i <= Math.floor(Math.max(ax, bx) / CG); i++) for (let j = Math.floor(Math.min(az, bz) / CG); j <= Math.floor(Math.max(az, bz) / CG); j++) for (const s of colGrid.get(i * 100000 + j) || []) if (segX(ax, az, bx, bz, s)) return true; return false; };
  return list.map(([x, z, ang]) => { if (ang === undefined) { const rd = nearRoad(x, z, 25); ang = rd ? rd.ang : 0; } const s = Math.sin(ang), c = Math.cos(ang); let bad = 0;
    for (const o of [-1.5, 0, 1.5]) if (hit(x - s * 16 + c * o, z - c * 16 - s * o, x + s * 16 + c * o, z + c * 16 - s * o)) bad++; return { x: Math.round(x), z: Math.round(z), bloklu: bad }; }); }
async function zPerf(views, statik = false) { const I = renderer.info, out = []; /* statik: araba ve yayalar ölçümde kameradan gizlenir (yalnız yapıların maliyeti, tekrarlanabilir) */
  const hideDyn = on => { for (const c of cars) c.mesh?.traverse(o => o.layers.set(on ? 1 : 0)); for (const p of peds) p.ch?.traverse(o => o.layers.set(on ? 1 : 0)); };
  for (const [x, z, yaw] of views) { teleport(x, z); await new Promise(r => setTimeout(r, 4000)); me.yaw = yaw; me.pitch = 0.1; await new Promise(r => setTimeout(r, 2500)); if (statik) hideDyn(true); I.autoReset = false; I.reset(); let n = 0; const t0 = performance.now();
    await new Promise(res => { const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); }); I.autoReset = true; if (statik) hideDyn(false);
    out.push({ x, z, cizim: Math.round(I.render.calls / n), ucgen: Math.round(I.render.triangles / n / 1000) + 'k', fps: Math.round(n / ((performance.now() - t0) / 1000)) }); }
  return out; }
function zNext() { if (!ZS.hits.length) return toast('Önce F8 ile tara'); if (me.car) return toast('Arabadan in'); const [x, z] = ZS.hits[ZS.k++ % ZS.hits.length];
  me.x = x; me.z = z + 7; me.yaw = 0; me.pitch = -0.35; toast(`Çakışma ${(ZS.k - 1) % ZS.hits.length + 1}/${ZS.hits.length} · (${x | 0}, ${z | 0})`); }
requestAnimationFrame(loop);
window.__game = { zScan, zShot, zOverlap, zPass, zPerf, INV, ZS, DTAG, nearRoad, insideBuilding, plotAt, carAir, carGround, exitPhoto, rnAt, nearSegs, colGrid, setCOLY: y => { COLY = y; }, rnE, traceBent, terrFocus, PERLA_PL, perlaR, toggleCam, VMR: () => VMR, camera, vmScene, vmCam, VMP: () => VMPASS, vmDbg: () => ({ on: VMON, pass: VMPASS?.enabled, comp: !!composer, vis: [1, 2, 3].map(k => VM[k].visible), vp: view.position.toArray(), sc: VMR?.sc.visible, kids: vmScene.children.length, passes: composer?.passes.map(p => p.constructor.name + (p.enabled ? 1 : 0)) }),  get fps() { return fps; }, HOLE, HOLEU, inHole, RN, rnAt, hGrid, HG, RSIGN, THREE_B: THREE.Box3, PHOTO, partOff, CARG, DEBRIS, stepDebris, seatDoor, doorFx, enterRide, partHit, enterPhoto, dbgP: () => ({ started, paused, dead: me.dead, ui: uiBlock(), B: !!BUILD, BI: !!BIZUI, ST: !!STYLE, SH: !!SHOW }), trafWant, GFX, SND, get AC() { return AC; }, getDoors: () => DOORS, THREE, talk, get mesh() { return mesh; }, addXP, stat, openProfile, lvOf, ACH, lbRows, checkAch, HOUSES, enterHome, offerHome, homeMenu, homeFridge, respawn, usedOffers, buyUsed, sellCar, carValue, chopCar, chopValue, THREE_MB: THREE.MeshBasicMaterial, modDims, getMODI: () => MODI, openShow, getSHOW: () => SHOW, renderShow, showCar, spawnOwned, cleanMods, TL, tlPhase, tlGroup, tlStop, setHorn, HORN, stepTLights, FUELS, openFuel, stepFuel, tankL, SHOPS, SHOP_DEF, needs, NEED, enterShop, openShopMenu, consume, exitInt, placeTarget, getMeHp: () => me.hp, FILLS, JOB: () => JOB, TERR, terrH, startSteal, getSteal: () => STEAL, damageCar, explodeCar, burstTyre, dentCar, carHp, collideCar, lamps, LAMPI, knockLamp, fixCar, stepCarFx, flats, selfHurt, addSeg, carRay, wallHit, drawCars, stepWalk, RIG, makeChar, charLook, SKIN, animChar, scene, aimPose, fallPose, sitPose, showGun, workPose, uiB: () => [!!BUILD, !!BIZUI, !!STYLE, !!SHOW, paused], TOD, toggleLights, stepCar, NOS, keys, blocked, input, PUSHED, toggleCar, RNPC, collideP: (p, r) => collide(p, r), BB, BBC, COURT, CT, stepBasket, bbAct, bbShoot, bbPhys, inCourt, chatOpen, chatClose, chatSend, CHAT, stepOrt, openShow, openGarage, garage, showNav, showBuy, PLACES, INTS, INT: () => INT, openStyle, enterCar, THREE_V: THREE.Vector3, CAR_SPECS, saveEco, poseView, VM, gunS: gun, startReload, setWeapon,  renderer, composer, gtao, sun, perf: () => { const i = renderer.info; return { calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures, progs: i.programs?.length }; }, fire: v => { gun.fire = v; }, shoot1: () => { gun.cd = 0; gun.rel = 0; shoot(); }, scope: v => setScope(v), gun, PRE, SIGNS, which: (x, z) => { const a = bGrid.get(Math.floor(x / BG) * 100000 + Math.floor(z / BG)) || []; return a.filter(o => pip(x, z, o.R)).map(o => [Math.round(o.x1 - o.x0), Math.round(o.z1 - o.z0), o.R.length]); }, dbg: (x, z) => [blocked(x, z), insideBuilding(x, z), collide({ x, z }, 1.2)], goLandmark, LMS: LANDMARKS, me, cars, net, teleport, LM, scene, camera, renderer, chunks, JN, traffic, groundH, addCar, CAR_TYPES, peds, stealCar, nearestCar, traceShot, hurtPed, ECO, PLOTS, PV, PNET: () => PNET, REJ, stepBiz, bizLayoutChanged, refreshPlot, BSPEC, bizUse, bizTarget, bizKey, buyPlot, startBuild, endBuild, buildClick, openBizMenu, closeUI, p2w, w2p, BIZI, plotOwner, sendTruck, isMine, get BUILD() { return BUILD; } };
