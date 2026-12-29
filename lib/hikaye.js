/* HİKÂYE KARAKTERLERİ: dört arkadaş, görünümleri, üstlerindeki küçük işler (dövme, göğüs yazısı, saat) ve kendi menülerinin içeriği.
   Yüzleri lib/yuz.js'te (yz 4-7), saçları tools/karakter/erkek_sac.py, üstleri tools/karakter/hikaye_kiyafet.py. Oyuna bağlantısı game.js içinde `hk` adları */
const boy = cm => +(cm / 178).toFixed(4); /* modelin boyu 1,78 m */
const ORTAK = { g: 0, bd: 1, hc: 0, sb: 0, top: 'tee', ic: 'tisort', pt: 'kot', hat: 0, gl: 0, so: '#f2f2f0', in: '#f2f2f2' };
/* menu: [iş, açıklama, simge (lib/tus.js)]. Hiçbiri daha oyunda yok; menü bunu açıkça söyler */
export const HIKAYE = [
  { id: 'maruf', ad: 'Maruf', cm: 180, renk: '#ff6a3d', is: 'Araba yarışları', look: { ...ORTAK, ht: boy(180), sk: 4, hs: 11, yz: 4, sh: '#17171a', pa: '#8fa9c4' },
    menu: [['Sokak yarışı', 'Botlara karşı, Beylikdüzü’nde', 'drift'], ['Süreye karşı', 'Tek başına, en iyi dereceni geç', 'sure'], ['Çevrimiçi yarış', 'Odadaki arkadaşlarınla', 'sohbet']] },
  { id: 'mert', ad: 'Mert', cm: 184, renk: '#e5484d', is: 'Ölüm menüsü', look: { ...ORTAK, ht: boy(184), sk: 1, hs: 10, yz: 7, ic: 'yarim', sh: '#d3c7aa', pa: '#22262e' },
    menu: [['Botlara karşı takım savaşı', 'İlk harita: Köfteci Yusuf ve çevresi', 'nisan'], ['Çevrimiçi takım savaşı', 'Odadaki arkadaşlarınla', 'sohbet']] },
  { id: 'emre', ad: 'Emre', cm: 186, renk: '#a78bfa', is: 'İllegal işler ve görevler', look: { ...ORTAK, ht: boy(186), sk: 1, hs: 12, yz: 5, ic: 'kapson', sh: '#cdc3b0', pa: '#2f4468' },
    menu: [['Görevler', 'Hikâyenin bölümleri', 'harita'], ['Mekân basma', 'Küçük bir depo, içeride beş kişi', 'giris'], ['Kaçak teslimat', 'Yakalanmadan yerine ulaştır', 'kutu']] },
  { id: 'erdem', ad: 'Erdem', cm: 177, renk: '#e9b949', is: 'Dolandırıcılık ve flört', look: { ...ORTAK, ht: boy(177), sk: 1, hs: 13, sb: 7, yz: 6, sh: '#b39a72', pa: '#1d1f24' },
    menu: [['Dolandırıcılık', 'Adamı bul, güvenini kazan, parayı al', 'el'], ['Flört', 'Tanış, konuş, buluşmaya çağır', 'sohbet']] }];
const tuval = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
/* Emre'nin sol bileğinin içindeki göz: badem, içinde halkalar */
const gozCiz = (x, w, h) => { x.lineWidth = 5; x.lineCap = 'round'; x.strokeStyle = '#000'; x.translate(w / 2, h / 2); x.beginPath(); x.moveTo(-54, 6); x.quadraticCurveTo(-8, -50, 54, -4); x.quadraticCurveTo(6, 46, -54, 6); x.stroke(); x.beginPath(); for (let a = 0; a < 15.5; a += 0.2) { const r = 3 + a * 1.5; x.lineTo(Math.cos(a) * r * 1.12, Math.sin(a) * r * 0.92); } x.stroke(); };
const yaziCiz = (yazi, font) => (x, w, h) => { x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(yazi, w / 2, h / 2, w - 12); };
/* yer: ten = kol ve el, govde = üst. orta ve yarı boylar metre, bağ pozunda. mod 0: mürekkep, 1: kabartma dikiş (kumaşın kendi rengi), 2: beyaz baskı */
const CIZIM = {
  5: { ten: { c: [128, 96, gozCiz], mod: 0, orta: [0.4875, 1.0525, -0.012], yari: [0.0175, 0.0125], u: [0.083, 0.297, 0.951], v: [-0.647, 0.743, -0.176], n: [-0.759, -0.631, 0.164] },
    govde: { c: [512, 160, yaziCiz('Beylikdüzü', 'italic 600 104px "Snell Roundhand","Segoe Script","Brush Script MT","Dancing Script",cursive')], mod: 1, orta: [0, 1.285, 0.1], yari: [0.135, 0.042] } },
  6: { govde: { c: [512, 48, yaziCiz('EXTREMELY ENERGETIC', '500 34px Helvetica,Arial,sans-serif')], mod: 2, orta: [0.078, 1.312, 0.1], yari: [0.046, 0.0043] } } };
const DUZ = { u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }, RENK = ['diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.045, 0.05), da * 0.78);', 'float dk = dy * (texture2D(uDv, du + vec2(0.006, -0.02)).a - texture2D(uDv, du - vec2(0.006, -0.02)).a); diffuseColor.rgb *= 1.0 - 0.10 * da + 0.30 * dk;', 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86), da * 0.9);'];
const DK = new Map();
/* yalnız bu karakterlerde gölgelendiriciye eklenir, öteki oyuncuların çizimi değişmez */
export const hkVar = (yz, yer) => CIZIM[yz]?.[yer] ? 'hk' + yz : '';
export function hkKat(THREE, sh, yz, yer) { const Z = CIZIM[yz]?.[yer]; if (!Z) return; let t = DK.get(yz + yer); if (!t) { t = new THREE.CanvasTexture(tuval(...Z.c)); t.anisotropy = 4; DK.set(yz + yer, t); }
  const D = { ...DUZ, ...Z }, v3 = a => `vec3(${a.map(x => x.toFixed(4)).join()})`; sh.uniforms.uDv = { value: t };
  sh.fragmentShader = 'uniform sampler2D uDv;\n' + sh.fragmentShader.replace('#include <alphamap_fragment>', `{ vec3 dq = vBp - ${v3(D.orta)}; vec2 du = vec2(dot(dq, ${v3(D.u)}) / ${D.yari[0].toFixed(4)}, dot(dq, ${v3(D.v)}) / ${D.yari[1].toFixed(4)}) * 0.5 + 0.5; float dy = step(abs(du.x - 0.5), 0.5) * step(abs(du.y - 0.5), 0.5) * step(-0.04, dot(dq, ${v3(D.n)})), da = texture2D(uDv, du).a * dy; ${RENK[D.mod]} }\n#include <alphamap_fragment>`); }
/* Maruf'un sol bileğindeki siyah saat: kordon, çelik kasa, kadran. Bağ pozunda kurulur, ön kol kemiğine asılır */
let SAAT = null;
export function hkSaat(THREE, yz, bones, ters, bagla, vm) { if (yz !== 4 || !bones.lowerarm_l || !ters) return;
  if (!SAAT) { const D = new THREE.Vector3(0.629, -0.757, 0.179).normalize(), N = new THREE.Vector3(0.759, 0.631, -0.164).addScaledVector(D, -(0.759 * D.x + 0.631 * D.y - 0.164 * D.z)).normalize(), B = new THREE.Vector3().crossVectors(D, N), yer = new THREE.Matrix4().makeBasis(B, D, N).setPosition(0.347 + D.x * 0.226, 1.223 + D.y * 0.226, -0.049 + D.z * 0.226);
    const kordon = new THREE.CylinderGeometry(1, 1, 0.020, 28, 1, true); kordon.scale(0.0355, 1, 0.0285); const kasa = new THREE.CylinderGeometry(0.0205, 0.0215, 0.010, 32); kasa.rotateX(Math.PI / 2); kasa.translate(0, 0, 0.032); const kadran = new THREE.CircleGeometry(0.0180, 32); kadran.translate(0, 0, 0.0373); const kurma = new THREE.CylinderGeometry(0.0026, 0.0026, 0.005, 10); kurma.rotateZ(Math.PI / 2); kurma.translate(0.0235, 0, 0.032);
    const yuz = new THREE.CanvasTexture(tuval(128, 128, x => { x.fillStyle = '#0b0c0e'; x.fillRect(0, 0, 128, 128); x.translate(64, 64); x.strokeStyle = '#d8dade'; for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * Math.PI / 6); x.lineWidth = i % 3 ? 3 : 6; x.beginPath(); x.moveTo(0, -58); x.lineTo(0, -42); x.stroke(); x.restore(); } x.strokeStyle = '#8b9098'; x.lineWidth = 2; for (const [a, b, r] of [[-13, 9, 13], [12, 12, 10], [6, -14, 9]]) { x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); x.beginPath(); x.arc(a, b, r * 0.45, 0, 7); x.stroke(); } x.strokeStyle = '#f4f5f6'; x.lineCap = 'round'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(-20, -18); x.stroke(); x.lineWidth = 3.5; x.beginPath(); x.moveTo(0, 0); x.lineTo(22, -32); x.stroke(); })); yuz.colorSpace = THREE.SRGBColorSpace;
    SAAT = { yer, yuz, P: [[kordon, 0], [kasa, 1], [kurma, 1], [kadran, 2]] }; }
  const g = new THREE.Group(); g.name = 'hk_saat'; g.matrixAutoUpdate = false; g.matrix.multiplyMatrices(ters, SAAT.yer); const M = [{ color: '#0d0d0f', roughness: 0.8, side: THREE.DoubleSide }, { color: '#3a3c41', roughness: 0.32, metalness: 0.85 }, { map: SAAT.yuz, roughness: 0.25 }].map(q => { const m = new THREE.MeshStandardMaterial(q); if (vm) m.defines = { NOTERR: '' }; else bagla(m); return m; });
  for (const [G, i] of SAAT.P) { const s = new THREE.Mesh(G, M[i]); s.userData.privateMaterial = true; g.add(s); } bones.lowerarm_l.add(g); }
