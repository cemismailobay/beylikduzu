/* Ofis ve 12 arabalık garaj: hazır model (tools/ofis/ofis.py), pişmiş ışık, parlak zemin, pencere manzarası.
   Tek ağ, tek çizim; ışık önceden hesaplı. Parlak yüzeylerde tavandaki ışık ağı formülle yansır (ayna çizimi yok). */
import * as THREE from './three.module.min.js';

export const OF = { W: 34, D: 17, H: 3.9, CAM: -5.4, BX: -4.7, BW: 3.4, BD: 5.7, KAP: 12 };
/* bölme i'nin orta noktası ve arabanın yönü (burnu ortadaki yola) */
export const bolme = i => { const s = i < 6 ? -1 : 1; return { x: OF.BX + OF.BW * (i % 6 + .5), z: s * (OF.D / 2 - OF.BD / 2 - .12), yaw: s < 0 ? 0 : Math.PI, s }; };
/* yürünmeyen yerler: [x0, z0, x1, z1] */
export const ENGEL = [[-5.46, -8.5, -5.34, -1.1], [-5.46, 1.1, -5.34, 8.5], [-13, -5.8, -10.2, -4.65], [-14.9, -8.5, -8.2, -8.35], [-17, -8.5, -14.8, -8], [-8.4, -8.5, -5.4, -8], [-13.7, 2.5, -10.8, 3.4], [-14.55, 3.5, -13.5, 6.2], [-12.6, 4.15, -11.4, 5.4], [-14.4, 8, -9.4, 8.5], [-6.15, -8, -5.4, -5.85], [-17, -8.5, -16, -7.4], [-17, 7.4, -16, 8.5], [-6.2, -2.1, -5.6, -1.4], [-6.2, 1.4, -5.6, 2.1], [16.25, -5.1, 17, -2.9], [16.2, 2.75, 17, 4.4], [-11.2, -4.2, -10.5, -3.5], [-12.7, -4.2, -12, -3.5]];

const ORT = `
uniform vec3 uKam; uniform vec2 uMer; uniform float uGece, uGuc; varying vec3 vP; varying vec3 vN;
float cizgi(vec2 q, vec4 r, float b) { vec2 d = abs(q - r.xy) - r.zw; return (1.0 - smoothstep(-b, b, d.x)) * (1.0 - smoothstep(-b, b, d.y)); }
/* tavandaki ışıklar: garajda altıgen ağ, ofiste çizgiler. b: bulanıklık (m) */
vec3 tavanIsik(vec2 q, float b) { if (q.x > ${OF.CAM.toFixed(2)}) { vec2 S = vec2(4.08, 2.35559), o = q - vec2(${(OF.CAM + 2.25).toFixed(2)}, 0.0), a = o - S * floor(o / S + 0.5), c = o - S * (floor(o / S) + 0.5); vec2 d = abs(dot(a, a) < dot(c, c) ? a : c);
    float k = 1.17779 - max(d.y, d.x * 0.866 + d.y * 0.5), g = 0.03 + b; float ic = smoothstep(-5.1, -4.9, q.x) * (1.0 - smoothstep(16.4, 16.7, q.x)) * (1.0 - smoothstep(7.6, 8.0, abs(q.y)));
    return vec3(0.09, 0.10, 0.12) + vec3(0.92, 0.96, 1.0) * ic * (1.0 - smoothstep(0.0, g * 2.0, k)) * 2.6 * 0.05 / g; }
  float s = cizgi(q, vec4(-11.6, -6.9, 3.3, 0.05), b) + cizgi(q, vec4(-11.6, -3.4, 3.3, 0.05), b) + cizgi(q, vec4(-11.6, 2.5, 3.3, 0.05), b) + cizgi(q, vec4(-11.6, 6.7, 3.3, 0.05), b) + cizgi(q, vec4(-6.9, 0.0, 0.05, 7.25), b);
  return vec3(0.42, 0.40, 0.37) + vec3(1.0, 0.94, 0.85) * s * 2.4; }
/* p'den r yönüne bakan ışın odada neye çarpar */
vec3 oda(vec3 p, vec3 r, float puruz) { vec3 t3 = vec3(((r.x > 0.0 ? 17.0 : -17.0) - p.x) / r.x, ((r.y > 0.0 ? ${OF.H} : 0.0) - p.y) / r.y, ((r.z > 0.0 ? 8.5 : -8.5) - p.z) / r.z); t3 = max(t3, 0.0); float td = min(t3.x, t3.z), t = min(td, t3.y); vec3 h = p + r * t;
  if (r.y < 0.0 && t3.y <= t) return vec3(0.12); float yu = 0.05 + t * puruz * 6.0, kt = r.y > 0.0 ? smoothstep(-yu, yu, td - t3.y) : 0.0; vec3 tv = kt > 0.0 ? tavanIsik((p + r * t3.y).xz, 0.015 + t3.y * puruz) : vec3(0.0); if (kt >= 1.0) return tv; /* tavanla duvarın sınırı yansımada yumuşak */
  float pb = 0.05 + t * puruz * 2.5, pw = r.x < 0.0 ? smoothstep(-pb, pb, h.y - 0.32) * (1.0 - smoothstep(-pb, pb, h.y - 3.55)) * smoothstep(-pb, pb, t3.y - t3.x) * smoothstep(-pb, pb, t3.z - t3.x) : 0.0;
  vec3 g = mix(vec3(0.3, 0.27, 0.23), mix(vec3(0.07, 0.075, 0.08), vec3(0.16, 0.168, 0.176), smoothstep(2.45 - yu, 2.45 + yu, h.y)), smoothstep(-yu, yu, h.x - ${OF.CAM.toFixed(2)})); if (h.x > ${OF.CAM.toFixed(2)} && t3.z <= t) g += vec3(1.3, 0.2, 0.14) * exp(-pow(abs(h.y - 1.08) / (0.03 + t * puruz), 2.0)) * 0.6; return mix(mix(g, mix(vec3(0.42, 0.5, 0.6), vec3(0.03, 0.035, 0.05), uGece), pw), tv, kt); }`;
const SON = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const VERT = (ek = '', g = '') => `varying vec3 vP; varying vec3 vN; ${ek}\nvoid main() { vP = position; vN = normal; ${g} gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export function ofisKur({ PHONE, renderer, v }) {
  const g = new THREE.Group(), U = { uKam: { value: new THREE.Vector3() }, uGece: { value: 0 }, uGuc: { value: 1 }, uTavan: { value: 12 }, uIsik: { value: null }, uM: { value: null }, uMg: { value: null }, uYer: { value: Array.from({ length: OF.KAP }, () => new THREE.Vector2()) } }, dok = (ad, srgb = true) => new Promise((r, x) => new THREE.TextureLoader().load(`assets/ofis/${ad}.webp?v=${v}`, t => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; r(t); }, undefined, x));
  g.visible = false; let tv;
  const ana = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT('attribute vec4 color; varying vec4 vC; varying vec2 vU;', 'vC = color; vU = uv;'),
    fragmentShader: ORT + `varying vec4 vC; varying vec2 vU; uniform sampler2D uIsik; uniform float uTavan; uniform vec2 uYer[${OF.KAP}];
void main() { vec3 c = vC.rgb * vC.rgb; if (vC.a > 0.95) { gl_FragColor = vec4(c * 2.2 * uGuc, 1.0); ${SON} return; }
  vec3 L = texture2D(uIsik, vU).rgb * uTavan; vec3 n = normalize(vN), b = normalize(vP - uKam); float golge = 1.0;
  if (n.y > 0.9 && vP.y < 0.02 && vP.x > ${OF.BX.toFixed(1)}) { float q = (vP.x - ${OF.BX.toFixed(1)}) / ${OF.BW.toFixed(1)}, k = floor(q); if (k < 6.0) { vec2 a = uYer[int(k) + (vP.z > 0.0 ? 6 : 0)]; if (a.x > 0.0) { vec2 d = abs(vec2((q - k - 0.5) * ${OF.BW.toFixed(1)}, abs(vP.z) - ${(OF.D / 2 - OF.BD / 2 - .12).toFixed(2)})) - a + 0.55; float m = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.4; golge = 1.0 - 0.85 * (1.0 - smoothstep(-0.12, 0.62, m)); } } }
  vec3 o = c * L * golge; float par = vC.a / 0.8; if (par > 0.02) { vec3 r = reflect(b, n); float f = 0.04 + 0.96 * pow(1.0 - clamp(-dot(b, n), 0.0, 1.0), 5.0); o += oda(vP + n * 0.01, r, mix(0.12, 0.014, par)) * f * par * mix(0.35, 1.0, golge) * 1.5; }
  gl_FragColor = vec4(o * uGuc, 1.0); ${SON} }` });
  /* döşemenin altı: tahta aralarındaki kıl çatlaktan siyah görünmesin */
  for (const [x0, x1, r] of [[-17, OF.CAM, 0x9a7a52], [OF.CAM, 17, 0x73787e]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, OF.D), new THREE.MeshBasicMaterial({ color: r })); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, -.03, 0); g.add(m); }
  /* cam bölme: kapı boşluğunun iki yanı */
  const cam = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: VERT(), fragmentShader: ORT + `void main() { vec3 b = normalize(vP - uKam), n = vec3(b.x > 0.0 ? -1.0 : 1.0, 0.0, 0.0); float f = 0.05 + 0.95 * pow(1.0 - abs(b.x), 5.0); vec3 y = oda(vP + n * 0.02, reflect(b, n), 0.02); gl_FragColor = vec4((y * f + vec3(0.004, 0.006, 0.006)) * uGuc, 0.05 + f * 0.6); ${SON} }` });
  { const G = [], C = OF.CAM; for (const s of [-1, 1]) { const a = s * 1.15, b = s * 8.5; G.push(C, .08, a, C, .08, b, C, 3.8, b, C, .08, a, C, 3.8, b, C, 3.8, a); } G.push(C, 2.63, -1.15, C, 2.63, 1.15, C, 3.8, 1.15, C, 2.63, -1.15, C, 3.8, 1.15, C, 3.8, -1.15); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(G, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(G.map((_, i) => i % 3 ? 0 : 1), 3)); const m = new THREE.Mesh(q, cam); m.renderOrder = 5; g.add(m); }
  /* pencere: oyundan çekilmiş manzara, bakılan yöne göre (yakında durunca kayar, uzak görünür) */
  const pen = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT(), fragmentShader: ORT + `uniform sampler2D uM, uMg;
void main() { vec3 b = vP - uKam; float yat = length(b.xz); vec2 u = vec2(atan(-b.z, -b.x) / ${PAN.yatay.toFixed(4)} * 0.5 + 0.5, 0.5 - (b.y / yat - ${PAN.orta.toFixed(3)}) / ${PAN.dik.toFixed(3)} * 0.5); vec3 c = mix(texture2D(uM, u).rgb, texture2D(uMg, u).rgb, uGece);
  vec3 bn = normalize(b); float f = 0.04 + 0.5 * pow(1.0 - abs(bn.x), 5.0); c = c * (1.0 - f) + oda(vP + vec3(0.02, 0.0, 0.0), reflect(bn, vec3(1.0, 0.0, 0.0)), 0.02) * f; gl_FragColor = vec4(c * mix(1.15, 1.0, uGece) * uGuc, 1.0); ${SON} }` });
  { const q = new THREE.BufferGeometry(), x = -16.97; q.setAttribute('position', new THREE.Float32BufferAttribute([x, .3, 8.5, x, .3, -8.5, x, 3.6, -8.5, x, .3, 8.5, x, 3.6, -8.5, x, 3.6, 8.5], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0], 3)); g.add(new THREE.Mesh(q, pen)); }
  /* televizyonda şehrin gece görüntüsü */
  { const q = new THREE.PlaneGeometry(2.36, 1.32), u = q.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, .02 + u.getX(i) * .56, .98 - u.getY(i) * .95); tv = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: 0xbfc6cc })); tv.position.set(-11.9, 1.7, 8.352); tv.rotation.y = Math.PI; g.add(tv); }
  const hazir = (async () => { const [b, i, a, n] = await Promise.all([fetch('assets/ofis/ofis.bin?v=' + v).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))), dok(PHONE ? 'isik_m' : 'isik'), dok('gunduz'), dok('gece')]);
    const hl = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl))); let o = 4 + hl; const al = (T, k) => { const r = new T(b, o, h.nv * k); o += r.byteLength; return r; };
    const P = al(Int16Array, 4), N = al(Int8Array, 4), C = al(Uint8Array, 4), T = al(Uint16Array, 2), I = new Uint32Array(b, o, h.ni), p = new Float32Array(h.nv * 3); for (let k = 0; k < h.nv; k++) for (let q = 0; q < 3; q++) p[k * 3 + q] = P[k * 4 + q] * h.olc;
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); G.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); G.setAttribute('uv', new THREE.BufferAttribute(T, 2, true)); G.setIndex(new THREE.BufferAttribute(I, 1));
    U.uTavan.value = h.tavan; U.uIsik.value = i; U.uM.value = a; U.uMg.value = n; tv.material.map = n; tv.material.needsUpdate = true; for (const t of [i, a, n]) renderer.initTexture(t); const m = new THREE.Mesh(G, ana); g.add(m); })();
  /* arabaların kaportasında gökyüzü değil bu oda yansısın (telefonda ortam yansıması yok) */
  const ortam = () => { const s = new THREE.Scene(), k = g.clone(); k.visible = true; k.position.set(-5.7, -1.2, 0); s.add(k); U.uKam.value.set(5.7, 1.2, 0); U.uGuc.value = 2; const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0, .1, 60).texture; p.dispose(); U.uGuc.value = 1; return t; };
  return { g, U, hazir, ortam };
}
/* manzara resmi: yatay ±yatay radyan, dikeyde tan(eğim) = orta ± dik. tools/ofis/manzara.js aynı sayılarla çeker */
export const PAN = { yatay: 1.45, orta: -.06, dik: .62 };
