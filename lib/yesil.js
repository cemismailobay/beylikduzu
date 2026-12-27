/* PARÇA C: ağaç, çalı, çit. Kurallar: docs/GRAFIK-PARCALAR.md
   Kapatma: adrese ?kapat=yesil

   Yakındaki ağaç gerçek yaprak resimlerinden salkım kartlarıyla kurulur (InstancedMesh, tür başına 1 çizim). Uzaktaki ağaç,
   aynı ağacın dört yandan önceden çekilmiş resmidir (hücre başına 1 çizim, ağaç başına 2 üçgen). İkisi 6 m'lik kuşakta noktalı geçişle
   birbirinin yerini alır, sıçrama olmaz. Doku: tools/yesil/yap.py üretir, sol yarı renk, sağ yarı maske:
     üst yarı  ıhlamur salkımı | akasya salkımı          alt yarı  4 satır tür (ıhlamur, akasya, selvi, çalı) x 4 sütun yön
               çam dalı | çalı salkımı | kabuk */
import * as T from './three.module.min.js';

/** Bütün haritadaki cadde ağacı üst sınırı. Uzak ağaç 2 üçgen olduğundan telefonda da bilgisayardaki kadar ağaç var. */
export const agacSinir = LOW => 14000;

/* tür: H boy, W yarı en (uzak resmin kırpılacağı yer), my tacın ortası */
export const TUR = [{ H: 5.9, W: 2.65, my: 3.6 }, { H: 6.1, W: 2.65, my: 3.7 }, { H: 7.3, W: 1.15, my: 3.9 }, { H: 1.35, W: 0.95, my: 0.5 }];
export const KARE = TUR.map(t => Math.max(t.H, t.W * 2) * 1.03); /* uzak resmin gösterdiği kare, metre */
const SALKIM = [[0, 0, 0.5, 0.25], [0.5, 0, 0.5, 0.25], [0, 0.25, 0.5, 0.25], [0.5, 0.25, 0.375, 0.25]], KABUK = [0.885, 0.255, 0.105, 0.24];

/** Yakın ağacın ağı: gövde, üç dal, n yaprak kartı. Kartın normali tacın dışına bakar (yumuşak ışık), köşe rengi iç ve alt yaprakları koyultur. */
export function agacAg(tur, n) {
  let s = 7919 * (tur + 1); const R = () => (s = (s * 16807) % 2147483647) / 2147483647, r2 = () => R() * 2 - 1;
  const P = [], N = [], U = [], C = [], K = [], I = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), d = new T.Vector3(), orta = new T.Vector3(0, TUR[tur].my, 0);
  const boru = (p, q, r0, r1, k) => { const i0 = P.length / 3, [u, v, w, h] = KABUK; a.subVectors(q, p).normalize(); b.set(a.y, -a.x, 0).normalize(); c.crossVectors(a, b);
    for (let i = 0; i <= k; i++) for (const [m, r, e] of [[p, r0, 1], [q, r1, 0]]) { const t = i / k * Math.PI * 2; d.copy(b).multiplyScalar(Math.cos(t)).addScaledVector(c, Math.sin(t)); N.push(d.x, d.y, d.z); P.push(m.x + d.x * r, m.y + d.y * r, m.z + d.z * r); U.push(u + w * Math.abs(i / k * 2 - 1), v + h * e); const g = 0.95 - 0.4 * Math.min(1, m.y / 3); C.push(g, g, g); K.push(0, 0, 0); }
    for (let i = 0; i < k; i++) { const j = i0 + i * 2; I.push(j, j + 2, j + 1, j + 1, j + 2, j + 3); } };
  const kart = (o, yon, ust, en, boy, golge) => { const i0 = P.length / 3, [u, v, w, h] = SALKIM[tur]; b.crossVectors(ust, yon).normalize(); c.crossVectors(yon, b).normalize();
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { a.copy(o).addScaledVector(b, x * en / 2).addScaledVector(c, y * boy / 2); P.push(a.x, a.y, a.z); d.subVectors(a, orta).normalize(); d.y += 0.75; d.normalize(); N.push(d.x, d.y, d.z); U.push(u + w * (x + 1) / 2, v + h * (1 - y) / 2); C.push(golge, golge, golge); K.push(yon.x, yon.y, yon.z); }
    I.push(i0, i0 + 1, i0 + 2, i0 + 2, i0 + 1, i0 + 3); };
  const V = (x, y, z) => new T.Vector3(x, y, z), yon = V(), ust = V(), o = V();
  if (tur === 2) { boru(V(0, 0, 0), V(0, 1.6, 0), 0.13, 0.1, 6);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, y = 0.75 + t * 5.6, e = 0.68 * Math.min(1, 0.45 + t * 2.6) * Math.sqrt(1 - t * 0.94), f = i * 2.39996; yon.set(Math.cos(f), 0.25 + r2() * 0.2, Math.sin(f)).normalize(); o.set(yon.x * e * 0.7, y, yon.z * e * 0.7); ust.set(yon.x * 0.22 + r2() * 0.2, 1, yon.z * 0.22 + r2() * 0.2); kart(o, yon, ust, 1.15 - t * 0.45, 1.5, 0.62 + 0.38 * t); } }
  else { const L = tur === 3 ? [[0, 0.5, 0, 0.62]] : tur === 0 ? [[0, 3.6, 0, 1.5], [0.9, 3.2, 0.3, 1.1], [-0.8, 3.3, -0.4, 1.15], [0.1, 4.4, -0.2, 1.05]] : [[0, 3.5, 0, 1.45], [-0.95, 3.9, 0.5, 1.1], [0.95, 3.6, -0.6, 1.1], [0.1, 4.7, 0.1, 0.95], [0.2, 3.3, 1, 0.9]];
    if (tur < 3) { const ç = V(0.05, 2.3, 0.03); boru(V(0, 0, 0), V(0.02, 0.35, 0), 0.23, 0.14, 7); boru(V(0.02, 0.35, 0), ç, 0.14, 0.1, 7); for (const [x, y, z] of L.slice(1, 4)) boru(ç, V(x, y, z), 0.075, 0.03, 4); }
    const A = L.reduce((t, q) => t + q[3] ** 2, 0), B = tur === 3 ? 0.95 : 1.75; let k = 0;
    L.forEach(([x, y, z, r], li) => { const m = li === L.length - 1 ? n - k : Math.round(n * r * r / A); for (let i = 0; i < m; i++, k++) {
      let den = 0; do { const h = 1 - 2 * (i + 0.5) / m + r2() * 0.1 * den, f = i * 2.39996 + den, e = Math.sqrt(Math.max(0, 1 - h * h)); yon.set(Math.cos(f) * e, tur === 3 ? Math.abs(h) : h, Math.sin(f) * e); o.set(x, y, z).addScaledVector(yon, r * (0.56 + R() * 0.42)); } while (++den < 6 && L.some((q, qi) => qi !== li && Math.hypot(o.x - q[0], o.y - q[1], o.z - q[2]) < q[3] * 0.6));
      const g = Math.min(1, 0.6 + 0.28 * (yon.y + 1) / 2 + 0.3 * Math.min(1, Math.max(0, (o.y - TUR[tur].my) / 1.6 + 0.35)));
      ust.set(yon.x * 0.6 + r2() * 0.6, 0.9, yon.z * 0.6 + r2() * 0.6); yon.x += r2() * 0.75; yon.y += r2() * 0.65; yon.z += r2() * 0.75; yon.normalize(); const q = B * (0.85 + R() * 0.3) * (tur < 3 ? 0.75 + r * 0.18 : 1); if (tur === 3) o.y = Math.max(o.y, q * 0.42); kart(o, yon, ust, q, q, g); } }); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.setAttribute('aK', new T.Float32BufferAttribute(K, 3)); /* kartın düzlemi */ G.setIndex(I); return G; }

/** Resmi (sol renk, sağ maske) dokuya çevirir. Küçük kademelerde her karenin doluluğu korunur: yoksa ağaçlar uzaklaştıkça seyrelir. */
export function dokuYap(im, tex) {
  const w = im.width / 2, h = im.height, cv = document.createElement('canvas'); cv.width = im.width; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, h).data; cv.width = cv.height = 0;
  let a = new Uint8Array(w * h * 4); for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) { const i = (y * im.width + x) * 4; a[k] = d[i]; a[k + 1] = d[i + 1]; a[k + 2] = d[i + 2]; a[k + 3] = d[i + w * 4]; }
  const M = [{ data: a, width: w, height: h }], kare = w / 4, dolu = (q, W, x0, y0, n, e) => { let t = 0; for (let y = y0; y < y0 + n; y++) for (let x = x0; x < x0 + n; x++) if (q[(y * W + x) * 4 + 3] >= e) t++; return t / (n * n); };
  for (let W = w, k = 0; k < 5; k++) { const q = new Uint8Array(W * W * 2), V = W / 2; /* boy = 2 en: V * 2V * 4 = 2 W² */
    for (let y = 0, o = 0; y < W; y++) for (let x = 0; x < V; x++, o += 4) { const i = (y * 2 * W + x * 2) * 4, S = [i, i + 4, i + W * 4, i + W * 4 + 4]; let t = 0, r = 0, e = 0, b = 0, al = 0; for (const j of S) { const p = a[j + 3] + 1; t += p; al += a[j + 3]; r += a[j] * p; e += a[j + 1] * p; b += a[j + 2] * p; } q[o] = r / t; q[o + 1] = e / t; q[o + 2] = b / t; q[o + 3] = al / 4; }
    const n = kare >> k + 1; for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const hedef = dolu(M[0].data, w, x * kare, y * kare, kare, 128); if (!hedef || hedef > 0.99) continue; let lo = 1, hi = 255; for (let t = 0; t < 8; t++) { const m = lo + hi >> 1; if (dolu(q, V, x * n, y * n, n, m) > hedef) lo = m; else hi = m; }
      for (let v = y * n; v < y * n + n; v++) for (let u = x * n; u < x * n + n; u++) { const j = (v * V + u) * 4 + 3; q[j] = Math.min(255, q[j] * 128 / hi); } }
    M.push({ data: q, width: V, height: W }); a = q; W = V; }
  tex.image = { data: M[0].data, width: w, height: h }; tex.mipmaps = M; tex.needsUpdate = true; }

const IGN = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))';
/* yaprak kartının iki yüzü de tacın dışına bakan normalle ışıklanır: arka yüzde ters çevrilmez */
const parca = isaret => s => { s.fragmentShader = 'varying float vGec;\n' + s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\nif (vGec ${isaret} ${IGN}) discard;`).replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
  /* güneş yaprağın içinden geçer: gölgeli taraf kapkara kalmaz */.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\nreflectedLight.indirectDiffuse += directionalLights[0].color * diffuseColor.rgb * .15;\n#endif'); };

/** Ağaçlar çizime hazırlanırken bir kez (yükleme ekranında) çağrılır. null dönerse oyunun eski ağaçları kurulur.
    { gor(px, pz, ort2) } döner: gor saniyede ~2 kez (ışınlanınca hemen) çağrılır, yakın listeyi ve görünen hücreleri seçer; ort2: { surus, dynR }.
    ort: { trees: [[x, z, boy, tür?]] (yerler ve gövde çarpışması bitmiş, dokunma), scene, MAT, hash, blobGeo, PHONE, LOW, PBR, SHADOWS, VIEW,
           alanlar() → [[sınıf, köşeler]] (park, grass, wood...), yer(x, z, pay) → oraya çalı konabilir mi, renk(m) → yaprak malzemesini ayarlardaki renk filtresine bağlar } */
export function yesil(ort) {
  const { trees, scene, MAT, hash, PHONE, LOW, SHADOWS, VIEW } = ort, cali = calilar(ort), n = trees.length + cali.length; if (!n) return null;
  const tex = new T.DataTexture(new Uint8Array(4), 1, 1); Object.assign(tex, { colorSpace: T.SRGBColorSpace, magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, anisotropy: PHONE ? 1 : 4 });
  const yukle = k => { const im = new Image(); im.onload = () => { dokuYap(im, tex); tex.dispose(); }; im.onerror = () => k && setTimeout(yukle, 3000, k - 1); im.src = `assets/yesil/yesil-${PHONE ? 1 : 2}.jpg?v=1`; }; yukle(5);

  /* ---- veri: yer, boy, tür, dönüş, renk payı ---- */
  const X = new Float32Array(n), Z = new Float32Array(n), S = new Float32Array(n), D = new Float32Array(n), Tu = new Uint8Array(n), Rk = new Uint8Array(n * 3), YK = 40, yakin = new Map(), uzak = new Map(), UK = 400;
  const ekle = (M, k, i) => { const a = M.get(k); a ? a.push(i) : M.set(k, [i]); }, anah = (a, b) => a * 100000 + b;
  for (let i = 0; i < n; i++) { const c = i >= trees.length, t = c ? cali[i - trees.length] : trees[i], h = hash(t[1] | 0, t[0] | 0), h2 = hash(t[0] | 0, t[1] * 3 | 0); X[i] = t[0]; Z[i] = t[1]; S[i] = t[2]; Tu[i] = c ? 3 : t[3] ?? (hash(i, 5) < 0.12 ? 2 : i % 2); D[i] = h2;
    const p = (0.8 + h * 0.2) * (PHONE ? 1 : 0.88) * (c ? 0.8 : 1), s = h2 * 0.12; Rk[i * 3] = 255 * p * ((PHONE ? 0.7 : 0.74) + s); /* renk filtresi yaprağı sarartıyor (FILTRE.yaprak), payı burada geri alınır */ Rk[i * 3 + 1] = 255 * p; Rk[i * 3 + 2] = 255 * p * (0.94 - s);
    ekle(yakin, anah(Math.floor(X[i] / YK), Math.floor(Z[i] / YK)), i); ekle(uzak, anah(Math.floor(X[i] / UK), Math.floor(Z[i] / UK)), i); }

  /* ---- malzeme ---- */
  const U = { uYak: { value: new T.Vector3(0, 0, 1) }, uZ: { value: 0 }, uOl: { value: TUR.map((t, i) => new T.Vector4(t.W, t.H, t.my, KARE[i])) } }, BANT = 6, CALI_R = PHONE ? 110 : LOW ? 150 : 240;
  const yap = o => PHONE ? /* çevre ışığı yok, ucuz malzeme aynı görünür */ new T.MeshLambertMaterial(o) : MAT({ rough: 0.9, ...o }), ek = (m, ad, f) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U); f(s); }; m.customProgramCacheKey = () => ad; return m; };
  const ortak = { map: tex, alphaTest: 0.5, vertexColors: true, side: T.DoubleSide };
  const yakM = ek(yap(ortak), 'yesilY', s => { parca('<=')(s);
    s.vertexShader = 'attribute vec3 aK; uniform vec3 uYak; uniform float uZ; varying float vGec;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec2 yk = instanceMatrix[3].xz; vGec = clamp((uYak.z - distance(yk, uYak.xy)) / ${BANT}., 0., 1.); bool yok = vGec <= 0.;
      float sl = .035 * smoothstep(.4, 4., position.y); transformed.xz += sl * vec2(sin(uZ * 1.7 + yk.x + position.y * 1.3), sin(uZ * 1.3 + yk.y + position.x * 1.9));
      /* yandan görünen kart çizgi gibi uzuyordu: yan döndükçe silinir */
      vec3 kn = mat3(instanceMatrix) * aK; float kb = dot(kn, kn); if (kb > 0.) { vec3 kv = cameraPosition - (instanceMatrix * vec4(transformed, 1.)).xyz; float ku = length(kv); vGec *= max(smoothstep(.295, .305, abs(dot(kn, kv)) / (ku * sqrt(kb))), 1. - smoothstep(4., 7., ku)); }
      if (yok) transformed = vec3(0.); }`); });
  const uzM = ek(yap(ortak), 'yesilU', s => { parca('>')(s);
    s.vertexShader = 'attribute vec4 aT; uniform vec3 uYak; uniform vec4 uOl[4]; varying float vGec; vec3 yPos;\n' + s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal;
      { int tr = int(aT.w); vec4 ol = uOl[tr]; vec3 k = cameraPosition - vec3(aT.x, 0., aT.y); vec2 kd = normalize(k.xz + vec2(1e-4)); vec3 sag = vec3(kd.y, 0., -kd.x), on = vec3(kd.x, 0., kd.y);
      float ds = length(k.xz), eg = .6 * atan(max(0., k.y - 12.), ds); vec3 yuk = vec3(-kd.x * sin(eg), cos(eg), -kd.y * sin(eg));
      vGec = clamp((uYak.z - distance(aT.xy, uYak.xy)) / ${BANT}., 0., 1.); if (tr == 3) vGec = max(vGec, step(${CALI_R}., ds));
      yPos = vGec >= 1. ? vec3(0.) : vec3(aT.x, 0., aT.y) + aT.z * (sag * position.x * ol.x + yuk * position.y * ol.y);
      objectNormal = normalize(sag * position.x * .9 + yuk * (position.y * ol.y - ol.z) / ol.x * .8 + on * .55 + vec3(0., .6, 0.));
      float yn = floor(mod(atan(kd.x, kd.y) / 6.2831853 - fract(aT.w) + .125, 1.) * 4.);
      vMapUv = vec2((yn + .5 + position.x * ol.x / ol.w) * .25, .5 + .125 * (float(tr) + 1. - position.y * ol.y / ol.w)); }`).replace('#include <begin_vertex>', 'vec3 transformed = yPos;'); });
  uzM.color = yakM.color; ort.renk(yakM);

  /* ---- ağlar ---- */
  const grp = new T.Group(); grp.name = 'yesil'; grp.userData.trees = trees; grp.userData.cali = cali; const EN = PHONE ? 220 : LOW ? 500 : 1600, son = [0, 0, 0], hucre = [];
  /* geçiş merkezi her kare kamerayla kayar ama listenin payını aşmaz: listede olmayan ağaç asla boş kalmaz */
  const kare = (r, s, cam) => { const e = cam.matrixWorld.elements, dx = e[12] - son[0], dz = e[14] - son[1], l = Math.hypot(dx, dz), k = l > son[2] ? son[2] / l : 1; U.uYak.value.x = son[0] + dx * k; U.uYak.value.y = son[1] + dz * k; U.uZ.value = performance.now() / 1000 % 6283; };
  const kart = PHONE ? [46, 56, 26, 14] : LOW ? [60, 62, 34, 18] : [110, 115, 60, 30];
  const Y = kart.map((k, t) => { const m = new T.InstancedMesh(agacAg(t, k), yakM, EN); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, new T.Color()); m.instanceColor = new T.InstancedBufferAttribute(new Uint8Array(EN * 3), 3, true).setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = SHADOWS; m.onBeforeRender = kare; m.count = 0; grp.add(m); return m; });
  const dort = new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3), dortN = new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3), dortU = new T.Float32BufferAttribute(new Float32Array(8), 2);
  for (const L of uzak.values()) { const g = new T.InstancedBufferGeometry(), A = new Float32Array(L.length * 4), C = new Uint8Array(L.length * 3); let x = 0, z = 0, r = 0; L.forEach((i, k) => { A.set([X[i], Z[i], S[i], Tu[i] + D[i] * 0.999], k * 4); C.set(Rk.subarray(i * 3, i * 3 + 3), k * 3); x += X[i] / L.length; z += Z[i] / L.length; }); for (const i of L) r = Math.max(r, Math.hypot(X[i] - x, Z[i] - z));
    g.setAttribute('position', dort); g.setAttribute('normal', dortN); g.setAttribute('uv', dortU); g.setAttribute('aT', new T.InstancedBufferAttribute(A, 4)); g.setAttribute('color', new T.InstancedBufferAttribute(C, 3, true)); g.setIndex([0, 1, 2, 2, 1, 3]); g.instanceCount = L.length; g.boundingSphere = new T.Sphere(new T.Vector3(x, 0, z), r + 40);
    const m = new T.Mesh(g, uzM); m.onBeforeRender = kare; m.userData.c = [x, z, r]; grp.add(m); hucre.push(m); }
  scene.add(grp);

  let ox = 1e9, oz = 0, ot = 0;
  return grp.userData.yesil = { gor(px, pz, { surus, dynR }) {
    const t = performance.now(), yol = Math.hypot(px - ox, pz - oz), hiz = yol < 90 ? yol / Math.max(0.2, (t - ot) / 1000) : 0; ox = px; oz = pz; ot = t;
    const R = (PHONE ? 36 : LOW ? 55 : 90) * (surus ? 0.75 : 1) * (dynR < 0.94 ? 0.85 : 1), pay = 12 + Math.min(40, hiz * 0.9), lim = (R + pay) ** 2, say = [0, 0, 0, 0]; U.uYak.value.z = R; son[0] = px; son[1] = pz; son[2] = pay;
    const g = Math.ceil((R + pay) / YK), ci = Math.floor(px / YK), cj = Math.floor(pz / YK);
    for (let a = ci - g; a <= ci + g; a++) for (let b = cj - g; b <= cj + g; b++) { const L = yakin.get(anah(a, b)); if (L) for (const i of L) { if ((X[i] - px) ** 2 + (Z[i] - pz) ** 2 > lim) continue; const m = Y[Tu[i]], k = say[Tu[i]]; if (k >= EN) continue; say[Tu[i]]++;
      const q = D[i] * 0.999 * Math.PI * 2, s = S[i], c = Math.cos(q) * s, e = Math.sin(q) * s, M = m.instanceMatrix.array, o = k * 16; M[o] = c; M[o + 2] = -e; M[o + 5] = s; M[o + 8] = e; M[o + 10] = c; M[o + 12] = X[i]; M[o + 14] = Z[i]; M[o + 15] = 1; m.instanceColor.array.set(Rk.subarray(i * 3, i * 3 + 3), k * 3); } }
    Y.forEach((m, k) => { m.count = say[k]; m.visible = say[k] > 0; if (say[k]) for (const a of [m.instanceMatrix, m.instanceColor]) { a.clearUpdateRanges(); a.addUpdateRange(0, say[k] * a.itemSize); a.needsUpdate = true; } });
    const G = VIEW * (LOW ? 1.1 : 1); for (const m of hucre) { const [x, z, r] = m.userData.c; m.visible = Math.hypot(x - px, z - pz) - r < G; }
  } }; }

/** Park ve çimenlik kenarına aralıklı çit. Çarpışmasız süs; yerler tohumlu, her cihazda aynı. Harita büyük: pay, bütün parklara eşit dağılsın diye önce aday sayılır. */
function calilar({ alanlar, yer, hash }) {
  const A = [], C = [];
  for (const [c, R] of alanlar()) { if (!/^(park|grass|garden|meadow|scrub)$/.test(c) || R.length < 3) continue; let S = 0; for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length]; S += p[0] * q[1] - q[0] * p[1]; } if (Math.abs(S) < 600) continue; const y = S > 0 ? 1.3 : -1.3;
    for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L; for (let d = 1.5; d < L - 1; d += 1.15) A.push([p[0] + ux * d - uz * y, p[1] + uz * d + ux * y]); } }
  const pay = Math.min(0.45, 9000 / (A.length || 1)); for (const [x, z] of A) if (hash(x >> 3, z >> 3) < pay && yer(x, z, 0.9)) C.push([x, z, 0.85 + hash(x * 7 | 0, z * 7 | 0) * 0.3]);
  return C; }
