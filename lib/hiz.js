/* PARÇA D: hız. Kurallar: docs/GRAFIK-PARCALAR.md
   Kapatma: adrese ?kapat=hiz (hepsi) ya da ?kapat=deniz, zemin, duman, doku, gizle (tek tek) */
import * as T from './three.module.min.js';

/** Deniz ağı: PlaneGeometry yerine kullanılacak geometri ya da null (eskisi: 40 km, 160x160). Yatık düzlem (XY), merkez (-12000, 6000); uv gerekli. ort: { PHONE, LOW, PBR, VIEW } */
export function denizAg(ort) { const g = new T.PlaneGeometry(40000, 40000, DN, DN); g.setIndex(new T.BufferAttribute(new Uint16Array(DK * DK * 6), 1)); g.setDrawRange(0, 0); return g; }
/* Köşeler eskisiyle birebir aynı; yalnız görüşteki 250 m'lik gözler çizilir (eskiden 40 km'nin 51 bin üçgeni her karede gidiyordu, şimdi en çok 1250). Karada da kalır: tepeden bakınca zemin parçalarının bittiği yerde ufuk çizgisini sisli deniz kapatıyor. */
const DN = 160, DG = 250, DX = -32000, DZ = -14000, DK = 25; let denizYer = '';
/** Denizin her görünürlük turunda (saniyede ~2) çağrısı: deniz.visible kapatılabilir. */
export function denizGor(deniz, px, pz, { VIEW }) { const R = 2.2 * (VIEW + 400) + 300, a = v => Math.max(0, Math.min(DN - 1, Math.floor(v / DG))), i0 = a(px - R - DX), i1 = a(px + R - DX), j0 = a(pz - R - DZ), j1 = a(pz + R - DZ), k = i0 + ',' + i1 + ',' + j0 + ',' + j1; /* uzak düzlem VIEW + 400; geniş ekranın köşesinde bu 2,2 katı uzağa denk gelir. 300: kameranın oyuncudan uzaklığı ve iki tur arasında gidilen yol */
  if (k === denizYer) return; denizYer = k; const I = deniz.geometry.index, A = I.array; let n = 0;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const p = j * (DN + 1) + i, q = p + DN + 1; A[n++] = p; A[n++] = q; A[n++] = p + 1; A[n++] = q; A[n++] = q + 1; A[n++] = p + 1; }
  I.needsUpdate = true; deniz.geometry.setDrawRange(0, n); }

/** Arazi zemini parçaları (1 km, userData.c = [x, z, yarı en]) kurulunca bir kez. ort: { terrH, TERR, TGS, VIEW, PHONE, LOW } */
let AR = null, ZEMIN = null;
export function zeminKur(parcalar, ort) { AR = ort; ZEMIN = parcalar; }
/** updateGroundVis görünürlüğü yazdıktan sonra, saniyede ~2: geometriyi uzaklığa göre değiştirebilirsin. */
export function zeminGor(parcalar, px, pz) {}

/* Duman, kıvılcım, alev: her bulut ayrı çizimdi (patlamada 68, uzun kaymada 15-25 çizim). Aynı doku ve karışımdakiler tek örnekli ağda, uzaktan yakına çizilir; gölgelendirici eski Sprite'ın aynısı. */
const DY = new Map(), DMAX = 512; let DP = null; /* ortak dörtgen */
function yigin(scene, tex, ek, katman) { DP ||= new T.Sprite().geometry; const g = new T.InstancedBufferGeometry(), yer = new T.InstancedBufferAttribute(new Float32Array(DMAX * 4), 4), sol = new T.InstancedBufferAttribute(new Float32Array(DMAX), 1);
  for (const q of [yer, sol]) q.setUsage(T.DynamicDrawUsage); g.index = DP.index; g.setAttribute('position', DP.attributes.position); g.setAttribute('uv', DP.attributes.uv); g.setAttribute('bulut', yer); g.setAttribute('solma', sol); g.instanceCount = 0;
  const m = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: ek ? T.AdditiveBlending : T.NormalBlending });
  m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec4 bulut; attribute float solma; varying float vSolma;\n' + sh.vertexShader.replace(/vec4\( 0\.0, 0\.0, 0\.0, 1\.0 \)/g, 'vec4( bulut.xyz, 1.0 )').replace('vec2 alignedPosition', 'scale *= bulut.w; vSolma = solma;\n\tvec2 alignedPosition'); sh.fragmentShader = 'varying float vSolma;\n' + sh.fragmentShader.replace('vec4( diffuse, opacity )', 'vec4( diffuse, opacity * vSolma )'); };
  m.customProgramCacheKey = () => 'duman'; const ag = new T.Mesh(g, m); ag.center = new T.Vector2(0.5, 0.5); /* Sprite malzemesi nesneden okur */ ag.frustumCulled = false; ag.layers.set(katman); scene.add(ag); return { ag, g, yer, sol, L: [], bos: [], ek }; }
export const duman = {
  /** position, scale, material.opacity taşıyan parça; ek: toplamalı karışım mı */
  al(scene, tex, ek, katman) { const k = tex.uuid + ek; let Y = DY.get(k); if (!Y) DY.set(k, Y = yigin(scene, tex, ek, katman)); const s = Y.bos.pop() || { position: new T.Vector3(), scale: new T.Vector3(1, 1, 1), material: { opacity: 1 }, Y, d: 0 }; s.material.opacity = 1; Y.L.push(s); Y.ag.visible = true; return s; },
  ver(s) { const L = s.Y.L, i = L.indexOf(s); if (i < 0) return; L[i] = L[L.length - 1]; L.pop(); s.Y.bos.push(s); },
  /** her kare, parçalar yürüdükten sonra */
  ciz(camera) { const e = camera.matrixWorld.elements; for (const Y of DY.values()) { const { L, ag, g } = Y; if (!L.length) { ag.visible = false; g.instanceCount = 0; continue; }
    const o = ag.position.set(0, 0, 0); for (const s of L) { const p = s.position; o.add(p); s.d = p.x * e[8] + p.y * e[9] + p.z * e[10]; } o.divideScalar(L.length); /* öteki saydamlarla sırası bulutun ortasına göre */ if (!Y.ek) L.sort((a, b) => a.d - b.d);
    const n = Math.min(DMAX, L.length), A = Y.yer.array, S = Y.sol.array; for (let i = 0; i < n; i++) { const s = L[L.length - n + i], p = s.position; A[i * 4] = p.x - o.x; A[i * 4 + 1] = p.y - o.y; A[i * 4 + 2] = p.z - o.z; A[i * 4 + 3] = s.scale.x; S[i] = s.material.opacity; }
    for (const [q, it] of [[Y.yer, 4], [Y.sol, 1]]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * it); q.needsUpdate = true; } g.instanceCount = n; ag.visible = true; } }
};

/* ARABA DOKULARI. Eskiden bütün arabaların 2048'lik resmi açılışta çözülüp bellekte bekliyordu (araba başına 16 MB), araba ilk göründüğü karede de tamamı birden karta gidiyordu
   (GeForce 840M'de 40-73 ms donma, resmi bellekten atmak da 27 ms). Şimdi dosya sıkışık bekler; doku ilk kez çizilmek istendiğinde işçi (Worker) resmi açıp 1 MB'lık şeritlere böler, her karede bir şerit karta gider.
   O ana kadar (~20 kare) 1x1'lik düz doku durur: kabartma ve kapı çizgisi yok. */
async function seritle(b) { const S = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, im = await createImageBitmap(b, S), w = im.width, h = im.height, n = Math.max(1, 262144 / w | 0), L = []; for (let y = 0; y < h; y += n) L.push(await createImageBitmap(im, 0, y, w, Math.min(n, h - y), S)); im.close(); return { w, h, L }; }
let dkW; const dkBek = [];
function isciAc() { try { const u = URL.createObjectURL(new Blob([seritle + ';onmessage = async e => { try { const o = await seritle(e.data); postMessage(o, o.L); } catch (h) { postMessage({ hata: "" + h }); } }'], { type: 'text/javascript' })); dkW = new Worker(u); URL.revokeObjectURL(u); dkW.onmessage = e => dkBek.shift()(e.data); dkW.onerror = () => { dkW = null; for (const f of dkBek.splice(0)) f({ hata: 'işçi' }); }; } catch { dkW = null; } }
async function dkCoz(b, safari) { if (safari) { const im = new Image(), u = URL.createObjectURL(b); im.src = u; await im.decode(); URL.revokeObjectURL(u); return { w: im.width, h: im.height, L: [im] }; } /* Safari resim eşlemde saydamlığı bozabiliyor: tarayıcının kendi açması, tek parça */
  if (dkW === undefined) isciAc(); if (dkW) { const o = await new Promise(r => { dkBek.push(r); dkW.postMessage(b); }); if (!o.hata) return o; } return seritle(b); }
const DK_S = []; let dkIs = false;
/** Araba dokusu açılmadan önce: true = resmi burası açar. t.version hep 0 döner ki kütüphane kendisi yüklemesin; grafik bağlantısı kopunca kart kaydı silinir, ilk çizimde yeniden açılır. bos: resim gelene kadarki renk */
export function dokuAc(yol, t, { renderer, safari }, bos = [128, 128, 255, 255]) {
  const getir = () => fetch(yol).then(r => r.ok ? r.blob() : Promise.reject(Error(yol + ' ' + r.status))); let dosya = getir(); dosya.catch(() => {});
  Object.defineProperty(t, 'version', { set() {}, get() { const k = renderer.properties.get(t); if (!k.__webglTexture) { const gl = renderer.getContext(), bicim = t.colorSpace === T.SRGBColorSpace ? gl.SRGB8_ALPHA8 : gl.RGBA8, e = gl.getParameter(gl.TEXTURE_BINDING_2D); /* çizimin ortasındayız: bağlı doku yerine konur */
    gl.bindTexture(gl.TEXTURE_2D, k.__webglTexture = gl.createTexture()); hizala(gl); gl.texImage2D(gl.TEXTURE_2D, 0, bicim, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(bos)); gl.bindTexture(gl.TEXTURE_2D, e);
    DK_S.push(async () => { const b = await dosya.catch(() => dosya = getir()); await yukle(renderer, t, k, await dkCoz(b, safari), bicim); }); dkYuru(); } return 0; } }); return true; }
function hizala(gl) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); }
async function dkYuru() { if (dkIs) return; dkIs = true; while (DK_S.length) await DK_S.shift()().catch(e => console.warn('doku', e?.message)); dkIs = false; }
/** Açık resimli doku (karakterler) ilk çizileceği karede toptan gitmesin: sıraya girer, o ana kadar tek renk görünür. Bağlantı kopunca kütüphane kendisi yükler. */
const DK_G = new WeakSet(), SAR = { 1000: 10497, 1001: 33071, 1002: 33648 };
export function sirayaKoy(t, renderer) { const im = t?.image; if (!im?.width || im.width < 512 || DK_G.has(t) || renderer.properties.get(t).__webglTexture || t.minFilter !== T.LinearMipmapLinearFilter || t.format !== T.RGBAFormat || t.flipY) return; DK_G.add(t); const v = t.version, k = renderer.properties.get(t), gl = renderer.getContext(), sr = t.colorSpace === T.SRGBColorSpace;
  k.__webglTexture = gl.createTexture(); renderer.state.bindTexture(gl.TEXTURE_2D, k.__webglTexture); hizala(gl); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(sr ? [120, 95, 80, 255] : [128, 128, 255, 255])); renderer.state.unbindTexture();
  const bit = () => { delete t.version; t.version = v; }; Object.defineProperty(t, 'version', { configurable: true, set() {}, get() { return renderer.properties.get(t) === k ? 0 : v; } });
  DK_S.push(async () => { try { if (!(typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap)) { await new Promise(requestAnimationFrame); gl.deleteTexture(k.__webglTexture); delete k.__webglTexture; bit(); return renderer.initTexture(t); }
    const w = im.width, h = im.height, n = Math.max(1, 262144 / w | 0), L = []; for (let y = 0; y < h; y += n) L.push(await createImageBitmap(im, 0, y, w, Math.min(n, h - y), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
    await yukle(renderer, t, k, { w, h, L }, sr ? gl.SRGB8_ALPHA8 : gl.RGBA8); k.__version = v; bit(); } catch (e) { bit(); throw e; } }); dkYuru(); }
async function yukle(renderer, t, k, { w, h, L }, bicim = 32856 /* RGBA8 */) { const gl = renderer.getContext(), D = gl.TEXTURE_2D, x = gl.createTexture(), kare = () => document.getElementById('hud')?.classList.contains('hidden') ? null : new Promise(requestAnimationFrame) /* yükleme ekranında beklemeden */, bagla = () => { renderer.state.bindTexture(D, x); hizala(gl); };
  bagla(); gl.texStorage2D(D, Math.log2(Math.max(w, h)) + 1 | 0, bicim, w, h); gl.texParameteri(D, gl.TEXTURE_WRAP_S, SAR[t.wrapS]); gl.texParameteri(D, gl.TEXTURE_WRAP_T, SAR[t.wrapT]); gl.texParameteri(D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const a = renderer.extensions.get('EXT_texture_filter_anisotropic'); if (a) gl.texParameterf(D, a.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(t.anisotropy, renderer.capabilities.getMaxAnisotropy()));
  let y = 0; for (const im of L) { await kare(); bagla(); gl.texSubImage2D(D, 0, 0, y, gl.RGBA, gl.UNSIGNED_BYTE, im); y += im.height; im.close?.(); }
  await kare(); bagla(); gl.generateMipmap(D); const eski = k.__webglTexture; k.__webglTexture = x; gl.deleteTexture(eski); renderer.state.unbindTexture(); }

/* ŞEHİR KARELERİ. Kütüphane 250 m'lik kareyi, arazi payı da eklenmiş 300 metrelik küreyle sınıyordu: ekranda olmayan kareler de bütün üçgenleriyle gidiyordu.
   Burada kare 4x4 göze bölünür (üçgen sırası gözlere göre dizilir, çizim sayısı artmaz), her gözün arazide durduğu gerçek kutu görüşle sınanır, yalnız görünen aralık çizilir.
   Kutular köşelerin kendisinden çıkar: görünen bir şey elenmez. */
const HB = [0, 1, 14, 15, 3, 2, 13, 12, 4, 7, 8, 11, 5, 6, 9, 10], GK = new T.Frustum(), GG = new T.Frustum(), PM = new T.Matrix4(); let isik = null, kam = null, SON = null;
/** kare ilk kez gösterilmeden (ekran kartına yüklenmeden) hemen önce, bir kez */
export function kareHazir(c) { if (AR) for (const m of c.group.children) if (!m.userData.goz && m.userData.kat !== 'su') hazirla(m, c, 250); }
function hazirla(m, c, en) { m.onBeforeRender = (r, s, k) => aralik(m, k === kam ? 0 : -1); m.onBeforeShadow = () => aralik(m, 2); m.userData.goz = gozler(m, c, en); }
function aralik(m, k) { const G = m.userData.goz, R = m.geometry.drawRange; if (k < 0 || !G.n) { R.start = 0; R.count = Infinity; } else { R.start = G.r[k]; R.count = G.r[k + 1] - G.r[k]; } }
function gozler(m, c, en) { const g = m.geometry, I = g.index?.array, P = g.attributes.position?.array, tb = g.attributes.tb?.array, bos = { n: 0, r: [0, 0, 0, 0] }; if (!I?.length || !(P instanceof Float32Array) || (g.boundingBox?.max.y > 280)) return bos;
  const t = I.length / 3, K = t > 300 ? 4 : 1, N = K * K, x0 = c.cx - en / 2, z0 = c.cz - en / 2, w = en / K, H = new Uint8Array(t), S = new Uint32Array(N + 1), B = new Float32Array(N * 6), Y = new Float32Array(N * 2); for (let k = 0; k < N; k++) { B[k * 6] = B[k * 6 + 1] = B[k * 6 + 2] = Y[k * 2] = 1e9; B[k * 6 + 3] = B[k * 6 + 4] = B[k * 6 + 5] = Y[k * 2 + 1] = -1e9; }
  let bx = NaN, bz = NaN, by = 0; for (let q = 0; q < t; q++) { const a = I[q * 3], b = I[q * 3 + 1], d = I[q * 3 + 2], u = Math.floor(((P[a * 3] + P[b * 3] + P[d * 3]) / 3 - x0) / w), v = Math.floor(((P[a * 3 + 2] + P[b * 3 + 2] + P[d * 3 + 2]) / 3 - z0) / w), k = N === 1 ? 0 : HB[(v < 0 ? 0 : v > 3 ? 3 : v) * 4 + (u < 0 ? 0 : u > 3 ? 3 : u)]; H[q] = k; S[k + 1]++;
    const o = k * 6, bina = tb && tb[a * 3 + 2] > 0.5; if (bina && (tb[a * 3] !== bx || tb[a * 3 + 1] !== bz)) { bx = tb[a * 3]; bz = tb[a * 3 + 1]; by = AR.terrH(bx * 0.25, bz * 0.25); }
    for (let e = 0; e < 3; e++) { const i = I[q * 3 + e] * 3, x = P[i], y = P[i + 1], z = P[i + 2]; if (x < B[o]) B[o] = x; if (x > B[o + 3]) B[o + 3] = x; if (z < B[o + 2]) B[o + 2] = z; if (z > B[o + 5]) B[o + 5] = z; if (bina) { const h = y + by; if (h < B[o + 1]) B[o + 1] = h; if (h > B[o + 4]) B[o + 4] = h; } else { if (y < Y[k * 2]) Y[k * 2] = y; if (y > Y[k * 2 + 1]) Y[k * 2 + 1] = y; } } }
  for (let k = 0; k < N; k++) { S[k + 1] += S[k]; if (S[k + 1] === S[k]) continue; const o = k * 6; if (Y[k * 2] < 1e8) { let lo = 1e9, hi = -1e9; const G = AR.TGS, X = AR.TERR.x0, Z = AR.TERR.z0; for (let i = Math.floor((B[o] - X) / G); i <= Math.ceil((B[o + 3] - X) / G); i++) for (let j = Math.floor((B[o + 2] - Z) / G); j <= Math.ceil((B[o + 5] - Z) / G); j++) { const h = AR.terrH(X + i * G, Z + j * G); if (h < lo) lo = h; if (h > hi) hi = h; } B[o + 1] = Math.min(B[o + 1], Y[k * 2] + lo); B[o + 4] = Math.max(B[o + 4], Y[k * 2 + 1] + hi); }
    for (let e = 0; e < 3; e++) { B[o + e] -= 0.5; B[o + 3 + e] += 0.5; } B[o + 4] += 0.06 * (B[o + 4] - B[o + 1]); /* ışınlanınca şehir yerden yükselirken binalar kısa süre %5 uzar */ }
  if (N > 1) { const J = new I.constructor(I.length), s = S.slice(); for (let q = 0; q < t; q++) { const o = s[H[q]]++ * 3; J[o] = I[q * 3]; J[o + 1] = I[q * 3 + 1]; J[o + 2] = I[q * 3 + 2]; } I.set(J); g.index.needsUpdate = true; }
  if (m.userData.kat === 'f' && !SIRASIZ) ustten(m, I, P, S, N);
  return { n: N, S, B, r: [0, 0, 0, 0] }; }
/* Zemin katmanları (mahalle, çim, kaldırım, yol) üst üste durur. Alttan üste çizilince her katman ayrı ayrı boyanıyordu; üstten alta çizilince örtülen katmanı kart boyamadan geçer. Eşit derinlikte eskiden son çizilen kalırdı, sıra tam tersine döndüğü için şimdi ilk çizilen kalır: görüntü aynı */
function ustten(m, I, P, S, N) { const t = I.length / 3, y = new Float64Array(t), J = new I.constructor(I.length); /* anahtar: önce yükseklik (0,3 mm adım, yukarıdan aşağı), eşitse sondan başa */ for (let q = 0; q < t; q++) y[q] = (3e6 - Math.round((P[I[q * 3] * 3 + 1] + P[I[q * 3 + 1] * 3 + 1] + P[I[q * 3 + 2] * 3 + 1]) * 1000)) * t + t - 1 - q;
  for (let k = 0; k < N; k++) y.subarray(S[k], S[k + 1]).sort(); for (let i = 0; i < t; i++) { const q = t - 1 - y[i] % t; J[i * 3] = I[q * 3]; J[i * 3 + 1] = I[q * 3 + 1]; J[i * 3 + 2] = I[q * 3 + 2]; } I.set(J); m.geometry.index.needsUpdate = true;
  const f = m.onBeforeRender; m.onBeforeRender = (r, s, k, g, M) => { f(r, s, k); M.depthFunc = T.LessDepth; }; m.onAfterRender = (r, s, k, g, M) => { M.depthFunc = T.LessEqualDepth; }; /* malzeme başka ağlarda da kullanılıyor */ }
const SIRASIZ = /[=,]sira\b/.test(location.search);
/* kutu görüşte mi (dy: görüntünün odak yüksekliği) */
function kutu(F, B, o, dy) { for (let i = 0; i < 6; i++) { const p = F.planes[i], n = p.normal; if (n.x * B[n.x > 0 ? o + 3 : o] + n.y * (B[n.y > 0 ? o + 4 : o + 1] - dy) + n.z * B[n.z > 0 ? o + 5 : o + 2] + p.constant < 0) return false; } return true; }
function gorunen(F, G, k, dy) { let a = -1, b = -1; for (let i = 0; i < G.n; i++) if (G.S[i + 1] > G.S[i] && kutu(F, G.B, i * 6, dy)) { if (a < 0) a = i; b = i; } G.r[k] = a < 0 ? 0 : G.S[a] * 3; G.r[k + 1] = a < 0 ? 0 : G.S[b + 1] * 3; return a >= 0; }
/** Görünmeyen şehir karesini gizleme; her kare çizimden hemen önce. kareler: Map('i,j' → { cx, cz, group, seen, on (görüşte), gizli }).
    Gizlemek için c.gizli = true/false yaz, sonra c.group.visible = c.on && c.seen && !c.gizli. ort: { me, lmGroups, SHADOWS, PHONE, dt } */
export function gizle(kareler, camera, ort) { if (!AR) return; const dy = AR.TERR.P[3]; kam = camera; SON = kareler; camera.updateMatrixWorld(); GK.setFromProjectionMatrix(PM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); let golge = false, ilk = true;
  if (ZEMIN) for (const m of ZEMIN) if (m.visible) { if (!m.userData.goz) hazirla(m, { cx: m.userData.c[0], cz: m.userData.c[1] }, 1024); m.layers.mask = !m.userData.goz.n || gorunen(GK, m.userData.goz, 0, dy) ? 1 : 0; }
  for (const c of kareler.values()) { if (!c.on || !c.seen || !c.group) continue;
    if (ilk && ort.SHADOWS) { isik ||= c.group.parent.children.find(o => o.isDirectionalLight && o.castShadow); if (golge = !!isik?.castShadow) { isik.updateMatrixWorld(); isik.target.updateMatrixWorld(); isik.shadow.updateMatrices(isik); GG.copy(isik.shadow.getFrustum()); } } ilk = false;
    if (c.goz !== c.group) { kareHazir(c); c.goz = c.group; } let var_ = false;
    for (const m of c.group.children) { const G = m.userData.goz; let v = true; if (G?.n) { const a = gorunen(GK, G, 0, dy), b = golge && m.castShadow && gorunen(GG, G, 2, dy); v = a || b; } m.layers.mask = v ? 1 : 0; if (v) var_ = true; }
    c.gizli = !var_; c.group.visible = var_; } }
/** Şehri oyun kamerasından başka bir kamerayla çizen geçiş (gölge haritası gibi) buradan çizer: elenen kareler f süresince açılır */
export function tumKareler(f) { const L = [], G = [], k = kam; kam = null; for (const c of SON?.values() || []) if (c.on && c.seen && c.group) { G.push([c.group, c.group.visible]); c.group.visible = true; L.push(...c.group.children); } if (ZEMIN) L.push(...ZEMIN); const M = L.map(m => m.layers.mask); for (const m of L) m.layers.mask = 1; try { return f(); } finally { L.forEach((m, i) => { m.layers.mask = M[i]; }); for (const [g, v] of G) g.visible = v; kam = k; } }
