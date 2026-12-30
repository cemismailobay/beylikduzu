/* Arora Cappucino S50: tek dokulu scooter (üretimi tools/arac/skuter.py). Gövde (govde), gidonla dönen takım (on), teker ve uzak hali (lo) aynı malzemeyi kullanır.
   Renk dokusunun alfası: 1 = boya (arabanın rengi), 0,5 = sabit renk. Kabartmanın mavisi pürüz. Eksen: x sol, y yukarı, z ileri */
import * as THREE from './three.module.min.js'
const FI = 0.3875 /* gidon ekseninin yatıklığı */, EKSEN = new THREE.Matrix4().makeRotationX(-Math.PI / 2 - FI).setPosition(0, 1.061, 0.316), TERS_E = EKSEN.clone().invert()
/** oturma ve tutma yerleri (m): sele, elcik, taban, yere basan ayak */
export const SK = { sele: [0, 0.885, -0.17], el: [0.262, 1.066, 0.224], ayak: [0.125, 0.425, 0.085], yer: [0.30, 0.09, -0.06], KUTU_Z: -0.70, KUTU_Y: 0.82 }
const DOKU = {}
/** ac(yol, doku, bos): oyunun parça parça yükleyicisi (resimAc). İki 2048'lik resim eskiden scooter'ın ilk göründüğü karede birden karta gidiyordu: GeForce 840M'de 0,28 sn donma */
export function skuterDoku(v, kucuk, ac) { if (DOKU.renk) return DOKU; const y = (ad, uzay, bos) => { const t = new THREE.Texture(); t.colorSpace = uzay; t.flipY = false; t.anisotropy = kucuk ? 4 : 8; ac(`assets/cars/arora_${ad}${kucuk ? '_m' : ''}.webp?v=${v}`, t, bos); return t }; DOKU.renk = y('renk', THREE.SRGBColorSpace, [200, 200, 200, 255]); DOKU.kabart = y('kabart', THREE.NoColorSpace, [128, 128, 160, 255]); return DOKU }
/** sar: oyunun göçük / parça / gök yansıması zinciri (malzemeyi alır, geri verir). kutu: arka kutunun sabit rengi (Getir). boya: örneksiz çizimde renk */
export function skuterMat({ PBR, doku, kutu, boya, isik, sar = m => m }) {
  const o = { map: doku.renk, normalMap: doku.kabart, side: THREE.DoubleSide, normalScale: new THREE.Vector2(0.75, 0.75) /* kıvrım kenarları beyaz çizgi gibi parlıyordu */ }, m = sar(PBR ? new THREE.MeshStandardMaterial({ ...o, envMapIntensity: 0.8 }) : new THREE.MeshPhongMaterial({ ...o, shininess: 45, specular: 0x333333 })), onceki = m.onBeforeCompile, ad = m.customProgramCacheKey(), uK = { value: new THREE.Color(kutu || '#fff') }, uB = { value: new THREE.Color(boya || '#fff') }; m.userData.boya = uB.value
  m.onBeforeCompile = (sh, r) => { onceki(sh, r); Object.assign(sh.uniforms, { uKt: uK, uBo: uB })
    sh.vertexShader = 'varying vec3 vSk;\nvarying float vSt;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSk = position; vSt = ' + (isik ? 'float((uint(pmk + 0.5) >> 17u) & 7u) / 3.0' : '0.0') + ';')
    sh.fragmentShader = 'varying vec3 vSk;\nvarying float vSt;\nuniform vec3 uKt, uBo;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `vec4 skR = texture2D(map, vMapUv), skN = texture2D(normalMap, vNormalMapUv); float skB = smoothstep(0.62, 0.88, skR.a);
        #ifdef USE_COLOR /* parça gölgelendiricisinde örnek rengi bu adla gelir */
          vec3 skC = vColor;
        #else
          vec3 skC = uBo;
        #endif
        ${kutu ? `if (vSk.z < ${SK.KUTU_Z.toFixed(3)} && vSk.y > ${SK.KUTU_Y.toFixed(3)}) skC = uKt;` : ''} diffuseColor.rgb *= skR.rgb * mix(vec3(1.0), skC, skB); float skG = max(skR.r, max(skR.g, skR.b)) - min(skR.r, min(skR.g, skR.b)), skM = skB > 0.5 ? 0.16 : skN.b < 0.3 && skG < 0.1 && skR.g < 0.845 ? 0.85 : 0.0;`)
      .replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = max(0.05, skN.b) + 0.17 * skB + 0.26 * step(0.2, skR.r - max(skR.g, skR.b)) * (1.0 - skB); /* boya ve stop camı ayna gibi durmasın */').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = skM;').replace('#include <specularmap_fragment>', 'float specularStrength = 1.0 - skN.b;')
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = vec3(skN.xy * 2.0 - 1.0, 0.0); mapN.z = sqrt(max(0.05, 1.0 - dot(mapN.xy, mapN.xy)));'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.9, 0.03, 0.02) * step(0.2, skR.r - max(skR.g, skR.b)) * (1.0 - skB) * vSt;') }
  m.customProgramCacheKey = () => ad + 'sk' + (kutu ? 1 : 0) + (isik ? 1 : 0); return m }
/* dokunun içindeki hazır yama (plaka, getir yazısı) için dörtgen: orta, yarı en, yarı boy, yön */
function yama(H, ad, o, w, h, yon, egim = 0) { const [u0, v0, u1, v1] = H.yama[ad], g = new THREE.PlaneGeometry(w, h).rotateX(egim).rotateY(yon).translate(...o).toNonIndexed(), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, u0 + (u1 - u0) * U.getX(i), v0 + (v1 - v0) * U.getY(i)); return g }
function birles(L) { const g = new THREE.BufferGeometry(); for (const [a, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const d = new Float32Array(L.reduce((t, q) => t + q.attributes[a].array.length, 0)); let i = 0; for (const q of L) { d.set(q.attributes[a].array, i); i += q.attributes[a].array.length } g.setAttribute(a, new THREE.BufferAttribute(d, n)) } g.computeBoundingSphere(); return g }
/** arabaların beklediği parça düzeni. ayakGeo: park ayağı (köşe renkli), bosGeo: boş parça üretir */
export function skuterKur(M, S, { ayakGeo, bosGeo }) { const P = M.parca, ek = [yama(M.H, 'plaka', [0, 0.427, -1.0], 0.198, 0.099, Math.PI, 0.5)]
  if (S.box) for (const s of [-1, 1]) ek.push(yama(M.H, 'getir', [s * 0.183, 0.912, -0.84], 0.17, 0.085, s * Math.PI / 2, 0.37)); if (S.box) ek.push(yama(M.H, 'getir', [0, 0.9, -1.038], 0.15, 0.075, Math.PI, 0.46))
  const G = { skuter: 1, paint: birles([P.govde, ...ek]), detail: ayakGeo, inside: bosGeo(), glassParts: [0, 1, 2, 3].map(bosGeo), swheel: P.on.clone().applyMatrix4(TERS_E), wheel: P.teker, lo: P.lo }
  G.sw = { M: EKSEN, R: SK.el[0], el: new THREE.Vector3(0, SK.el[1], SK.el[2]).applyMatrix4(TERS_E), sh: [0, 1.26, -0.14], moto: 2 }; G.seats = [[0, 1.38, -0.2], [0, 1.42, -0.52]]; G.drv = G.seats[0]; G.gh = 1.4; G.gb = 0; G.wheelPos = [[0, S.wf], [0, S.wf], [0, S.wr], [0, S.wr]]; return G }
/** gidonla dönen noktanın gövdeye göre yeri */
export const gidonda = (v, aci) => v.applyMatrix4(TERS_E).applyMatrix4(_a.makeRotationZ(aci)).applyMatrix4(EKSEN)
/** ön teker gidon ekseninde döner: aks yeri + dönüş */
const _a = new THREE.Matrix4(), _b = new THREE.Matrix4()
export function onTeker(hedef, govde, S, aci, donus, y = S.wR) { return hedef.copy(govde).multiply(EKSEN).multiply(_a.makeRotationZ(aci)).multiply(TERS_E).multiply(_b.makeTranslation(0, y, S.wf)).multiply(_a.makeRotationX(donus)) }
