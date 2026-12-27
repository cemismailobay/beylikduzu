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
export function zeminKur(parcalar, ort) {}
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

/** Araba dokusu açılmadan önce: sen açacaksan true döndür (t.image / t.mipmaps / t.needsUpdate senin işin; grafik bağlantısı kopunca yeniden çağrılır). */
export function dokuAc(yol, t, ort) { return false; }

/** Arkada kalan şehir karesini gizleme; her kare çizimden hemen önce. kareler: Map('i,j' → { cx, cz, group, seen, on (görüşte), gizli }).
    Gizlemek için c.gizli = true/false yaz, sonra c.group.visible = c.on && c.seen && !c.gizli. ort: { me, lmGroups, SHADOWS, PHONE, dt } */
export function gizle(kareler, camera, ort) {}

/** Kare ilk kez görünmeden (ekran kartına yüklenmeden) hemen önce, bir kez. */
export function kareHazir(c) {}
