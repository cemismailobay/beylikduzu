/* YÜZLER: karakterin kafasına takılan yüz tipleri. Yeni model ve doku inmez: aynı kafa ağı birkaç yumuşak fırçayla yoğrulur (yuzAg), göz, dudak, kaş ve makyaj gölgelendiricide boyanır (YUZ_GLSL).
   Yoğurma ayrı köşe verisidir (yzD): position eski yerinde kalır, sakal, göz kırpma ve boya bölgeleri kaymaz. Saçlı deri ve kafa boyu oynamaz.
   Fırça: [merkez], [yarıçap], { d: kaydır (mm), s: büyüt (oran), k: z ekseninde döndür (radyan) }; ölçüler metre, +x tarafı yazılır, öteki yana aynası gider. */
const FIRCA = f => { const g = (e, k) => f ? k : e; return {
  goz: [g([.034, 1.692, .080], [.0355, 1.6885, .080]), [.026, .018, .040], { s: [1, .9, 0] }],
  gozEgim: [g([.034, 1.692, .080], [.0355, 1.6885, .080]), [.028, .022, .040], { k: 1 }],
  gozYer: [g([.034, 1.692, .080], [.0355, 1.6885, .080]), [.028, .026, .040], { d: [1, 0, 0] }],
  gozY: [g([.034, 1.692, .080], [.0355, 1.6885, .080]), [.034, .026, .045], { d: [0, 1, 0] }],
  kas: [g([.037, 1.712, .085], [.038, 1.712, .085]), [.036, .016, .045], { d: [0, 1, 0] }],
  kasDis: [g([.054, 1.713, .070], [.056, 1.713, .070]), [.022, .017, .045], { d: [0, 1, 0] }],
  kasIc: [[.018, 1.710, .090], [.018, .016, .040], { d: [0, 1, 0] }],
  kasKemik: [[.026, 1.714, .092], [.040, .018, .040], { d: [0, 0, 1] }],
  burunEn: [[0, 1.655, .108], [.036, .034, .042], { s: [1, 0, 0] }],
  burunSirt: [[0, 1.675, .108], [.014, .026, .030], { d: [0, 0, 1] }],
  burunIncel: [[.009, 1.673, .103], [.011, .026, .024], { d: [1, 0, 0] }],
  burunUc: [[0, 1.652, .118], [.026, .024, .034], { d: [0, 0, 1] }],
  burunKalk: [[0, 1.650, .112], [.032, .026, .036], { d: [0, 1, 0] }],
  dudak: [g([0, 1.620, .100], [0, 1.6155, .099]), [.040, .016, .034], { s: [0, 1, 0], d: [0, 0, 4] }],
  dudakEn: [g([.027, 1.620, .087], [.026, 1.6165, .086]), [.018, .014, .030], { d: [1, 0, 0] }],
  dudakKose: [g([.030, 1.620, .086], [.029, 1.6165, .083]), [.014, .012, .028], { d: [0, 1, 0] }],
  agizY: [g([0, 1.620, .100], [0, 1.6155, .099]), [.056, .030, .045], { d: [0, 1, 0] }],
  ceneUzun: [[0, 1.572, .080], [.060, .034, .070], { d: [0, 1, 0] }],
  ceneOn: [[0, 1.582, .095], [.034, .024, .045], { d: [0, 0, 1] }],
  ceneEn: [[.024, 1.578, .078], [.024, .026, .045], { d: [1, 0, 0] }],
  ceneYan: [[.050, 1.588, .045], [.034, .032, .055], { d: [1, 0, 0] }],
  ceneKose: [g([.066, 1.602, .010], [.062, 1.604, .010]), [.030, .032, .050], { d: [1, 0, 0] }],
  elmacik: [[.058, 1.668, .058], [.030, .024, .042], { d: [.8, .2, .6] }],
  yanak: [[.050, 1.634, .060], [.034, .034, .046], { d: [.7, 0, .7] }],
  yuzEn: [[.074, 1.640, .020], [.036, .060, .070], { d: [1, 0, 0] }]
}; };
/* b: fırçalar. iris / dudak / kas: [r, g, b, güç] (doğrusal renk; kas rengi saça da karışır). mak: [göz kalemi, far, allık, çil]. ten: [kirli sakal izini siler, göz altını açar, 0, kaş kalınlığı mm] */
export const YUZLER = [
  [ { ad: 'Klasik' },
    { ad: 'Keskin', b: { ceneKose: 4.5, ceneYan: -1.5, ceneEn: 1.5, ceneOn: 3.5, elmacik: 4, yanak: -4, goz: .04, gozEgim: .08, kas: -2.4, kasKemik: 2, burunEn: -.20, burunIncel: -1.2, dudak: .14 }, iris: [.070, .078, .032, .85], kas: [.018, .012, .008, .7], ten: [.45, .7, 0, 3.2], dudak: [.36, .19, .15, .35] },
    { ad: 'Yumuşak', b: { goz: .18, gozEgim: .03, kas: 1.4, burunEn: -.17, burunUc: -3, burunKalk: 2, dudak: .36, dudakKose: .8, ceneEn: -5, ceneYan: -4.5, ceneKose: -4.5, yuzEn: -1, yanak: 1.0 }, iris: [.085, .040, .016, .85], kas: [.018, .012, .008, .4], ten: [.92, .85, 0, 2.4], dudak: [.40, .19, .16, .5] },
    { ad: 'Karizmatik', b: { yuzEn: 2, ceneKose: 5, ceneYan: 3.4, ceneEn: 5.5, ceneUzun: -4, ceneOn: 4, elmacik: 1.5, yanak: -1.5, gozEgim: -.05, kas: -2.8, kasKemik: 3, burunSirt: 2.6, burunEn: -.06, dudakEn: 2, dudak: .05 }, iris: [.085, .125, .165, .9], kas: [.018, .012, .008, .8], ten: [0, .65, 0, 3.8], dudak: [.34, .19, .16, .3] },
    /* hikâye karakterleri (lib/hikaye.js): menüde seçilmez. Değerler fotoğraftaki 478 yüz noktasından çözüldü (docs/MOBIL-VE-PC.md Dev 86) */
    { ad: 'Maruf', gizli: 1, sac: '#0c0908', sk: [1, 1.2, 0], kap: .08, b: { goz: -.06, gozEgim: .03, gozYer: 1.2, gozY: -.9, kas: -3.6, kasDis: 1.2, kasIc: 1.4, burunEn: .04, burunSirt: -1, burunUc: -3.5, burunKalk: -2.6, dudak: .26, dudakEn: -2.6, agizY: -1.6, ceneUzun: -2.4, ceneOn: -.6, ceneEn: 2.2, ceneYan: 2.6, ceneKose: 1, elmacik: 3.2, yanak: 4.6, yuzEn: 4 }, iris: [.050, .024, .011, .85], kas: [.010, .008, .007, .92], mak: [0, 0, .55, 0], ten: [.95, .7, 0, 4.4], dudak: [.47, .20, .18, .5] },
    { ad: 'Emre', gizli: 1, sac: '#21160f', sk: [2, 1.15, .5], kap: .10, b: { goz: -.05, gozYer: .8, gozY: -.6, kas: -.5, kasDis: -1.8, kasIc: 1.6, burunEn: .13, burunSirt: 1.6, burunKalk: -.3, dudakEn: -1, dudakKose: 1.6, agizY: 3.2, ceneUzun: 1, ceneEn: .5, ceneYan: 1.9, elmacik: 2.1, yanak: 2.6, yuzEn: 3.4 }, iris: [.058, .028, .012, .85], kas: [.020, .013, .009, .82], ten: [.95, .8, 0, 3.4], dudak: [.38, .18, .15, .4] },
    { ad: 'Erdem', gizli: 1, sac: '#21160f', sk: [3, 1, 1], kap: .04, b: { goz: -.05, gozEgim: -.04, gozYer: -2, gozY: 2.4, kas: .6, kasIc: 3.2, burunEn: .05, burunSirt: 1.6, burunUc: -3, burunKalk: -2.4, dudak: -.25, dudakEn: -2.6, dudakKose: -1, agizY: -1.6, ceneUzun: -4, ceneOn: 1.6, ceneYan: 2.2, elmacik: -2, yanak: -2, yuzEn: 3 }, iris: [.055, .027, .012, .85], kas: [.018, .012, .008, .92], ten: [.95, .6, 0, 4.6], dudak: [.36, .17, .14, .4] },
    { ad: 'Mert', gizli: 1, sac: '#20150e', sk: [4, .55, 0], kap: .22, b: { goz: -.12, gozEgim: .03, gozYer: -1.4, gozY: 1.4, kas: -.4, kasDis: -1.2, kasIc: 1.0, kasKemik: 1.6, burunEn: .15, burunSirt: 1.6, burunUc: -.8, burunKalk: .5, dudak: .02, dudakEn: -1, dudakKose: .5, agizY: 1.4, ceneUzun: 1.4, ceneOn: -.6, elmacik: 1.8, yanak: .6, yuzEn: 2.8 }, iris: [.055, .028, .013, .85], kas: [.020, .013, .009, .90], ten: [.95, .7, 0, 4.2], dudak: [.36, .18, .15, .35] } ],
  [ { ad: 'Klasik' },
    { ad: 'Zarif', b: { goz: .24, gozEgim: .10, kas: 1.6, kasDis: .6, burunEn: -.30, burunIncel: -.8, burunUc: -4.5, burunKalk: 1.6, agizY: 2, dudak: .30, dudakKose: 1.2, ceneKose: -6, ceneYan: -7, ceneEn: -6, ceneUzun: 2.5, elmacik: 1.6 }, iris: [.062, .092, .040, .9], dudak: [.44, .16, .15, .6], mak: [.6, .3, 0, 0], ten: [0, .7, 0, 0] },
    { ad: 'Tatlı', b: { goz: .36, kas: 2.4, burunEn: -.32, burunUc: -5, burunSirt: -1.6, burunKalk: 3, agizY: 3.2, dudak: .34, dudakEn: -1, dudakKose: 2.4, ceneUzun: 7, ceneYan: -3, ceneKose: -4.5, ceneEn: -4, yanak: 2 }, iris: [.13, .066, .022, .9], dudak: [.48, .21, .18, .55], mak: [.3, .1, .1, .6], kas: [.05, .03, .02, .3], ten: [0, .85, 0, 1.6] },
    { ad: 'Çekici', b: { goz: .24, gozEgim: .19, kas: 1.4, kasDis: 2, elmacik: 3.5, yanak: -2, burunEn: -.32, burunIncel: -.8, burunUc: -3.5, burunKalk: 1.2, agizY: 1.6, dudak: .55, dudakKose: 1, ceneKose: -3.5, ceneYan: -7, ceneEn: -5.5, ceneUzun: 2, ceneOn: 1.5 }, iris: [.075, .125, .175, .9], dudak: [.25, .045, .052, .8], mak: [1, .7, 0, 0], kas: [.02, .012, .009, .45], ten: [0, .7, 0, 2.0] } ]
];
export const yuzSec = (kadin, no) => YUZLER[kadin ? 1 : 0][no] || YUZLER[kadin ? 1 : 0][0];
/* noktanın kayması (metre) */
function kayma(L, x, y, z, o) { o[0] = o[1] = o[2] = 0;
  for (const [c, r, e, m] of L) for (const g of c[0] ? [1, -1] : [1]) { const X = x * g - c[0], Y = y - c[1], Z = z - c[2], q = 1 - (X / r[0]) ** 2 - (Y / r[1]) ** 2 - (Z / r[2]) ** 2; if (q <= 0) continue; const w = q * q * q * m; /* kenarda türevleriyle birlikte söner: ışıkta iz kalmaz */
    if (e.d) { o[0] += e.d[0] * w * g * .001; o[1] += e.d[1] * w * .001; o[2] += e.d[2] * w * .001; } if (e.s) { o[0] += e.s[0] * X * w * g; o[1] += e.s[1] * Y * w; o[2] += e.s[2] * Z * w; } if (e.k) { o[0] -= e.k * Y * w * g; o[1] += e.k * X * w; } }
  return o; }
/* yüzü takılmış ağ: yalnız kayma ve yön yeni, gerisi ortak. Yön, kaymanın türeviyle döner (J^-T n): doku dikişinde iz kalmaz */
export function yuzAg(THREE, G, kadin, no) { const b = yuzSec(kadin, no).b; if (!b) return G; const F = FIRCA(kadin), L = Object.keys(b).map(k => [...F[k], b[k]]), P = G.attributes.position, N = G.attributes.normal, n = P.count, D = new Float32Array(n * 3), M = new Float32Array(n * 3), o = [0, 0, 0], p = [0, 0, 0], h = 2e-4, J = new THREE.Matrix3(), v = new THREE.Vector3(), a = Array(9);
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); kayma(L, x, y, z, o); D.set(o, i * 3); v.fromBufferAttribute(N, i);
    for (let e = 0; e < 3; e++) { kayma(L, x + (e === 0 ? h : 0), y + (e === 1 ? h : 0), z + (e === 2 ? h : 0), o); kayma(L, x - (e === 0 ? h : 0), y - (e === 1 ? h : 0), z - (e === 2 ? h : 0), p); for (let k = 0; k < 3; k++) a[k * 3 + e] = (o[k] - p[k]) / (2 * h) + (k === e ? 1 : 0); }
    J.set(...a).invert().transpose(); v.applyMatrix3(J).normalize(); M.set([v.x, v.y, v.z], i * 3); }
  const g = new THREE.BufferGeometry(); for (const k in G.attributes) g.setAttribute(k, G.attributes[k]); g.setIndex(G.index); g.setAttribute('normal', new THREE.BufferAttribute(M, 3)); g.setAttribute('yzD', new THREE.BufferAttribute(D, 3)); return g; }
/* gölgelendirici değeri: [iris, dudak, kaş, makyaj, ten] */
export const yuzU = (THREE, kadin, no) => { const Y = yuzSec(kadin, no); return ['iris', 'dudak', 'kas', 'mak', 'ten'].map(k => new THREE.Vector4(...(Y[k] || [0, 0, 0, 0]))); };
/* c: dokunun rengi (ten rengiyle çarpılmadan önce), v: kabartma alfası (göz aralığı), p: yoğrulmamış yer */
export const YUZ_GLSL = `uniform vec4 uYz[5];
float yzh(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.55); }
float yzc(vec2 p, vec2 a, vec2 b, out float t) { vec2 d = b - a; t = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); return length(p - a - d * t); }
vec3 yuzBoya(vec3 c, float v, vec3 p, float f, vec3 sac, float iz) { if (p.z < -0.02 || p.y < 1.53) return c; vec2 q = vec2(abs(p.x), p.y); float l = dot(c, vec3(0.3, 0.59, 0.11)), goz = smoothstep(0.24, 0.27, v) * (1.0 - smoothstep(0.590, 0.606, v)), t;
  vec3 tn = mix(vec3(0.385, 0.233, 0.148), vec3(0.43, 0.258, 0.170), f);
  c = mix(c, tn * (0.90 + 0.12 * yzh(floor(p.xy * 2600.0))), iz * uYz[4].x);
  { vec2 a = (q - mix(vec2(0.031, 1.6835), vec2(0.033, 1.6765), f)) / vec2(0.019, 0.0095); float k = exp(-dot(a, a)) * uYz[4].y * (1.0 - goz); c = mix(c, tn * max(l / 0.27, 0.86), k * 0.8); }
  if (uYz[2].w > 0.0) { float t2, y0 = mix(0.0, 0.0012, f), d1 = yzc(q, vec2(mix(0.0165, 0.0140, f), 1.7090 + y0), vec2(0.046, 1.7145 + y0), t), d2 = yzc(q, vec2(0.046, 1.7145 + y0), vec2(0.0615, 1.7055 + y0), t2), en = uYz[4].w * 0.001, d = min(d1 / (en * (0.75 + 0.25 * t)), d2 / (en * (1.0 - 0.78 * t2)));
    float tel = yzh(floor(vec2((q.x + (q.y - 1.71) * (0.9 - 1.6 * step(0.046, q.x))) * 2600.0, q.y * 260.0))); c = mix(c, mix(uYz[2].rgb, sac * 0.35, 0.4), uYz[2].w * smoothstep(1.15, 0.55, d + 0.45 * tel) * smoothstep(0.0115, 0.0185, q.x)); }
  if (uYz[1].w > 0.0) { float s = q.x / 0.031, yk = mix(1.6195, 1.6167, f), us = yk + mix(0.0108, 0.0082, f) * (1.0 - pow(s, 2.2)) - 0.0022 * exp(-pow(q.x / 0.004, 2.0)), al = yk - mix(0.0092, 0.0121, f) * (1.0 - s * s), m = smoothstep(-0.0010, 0.0012, us - q.y) * smoothstep(-0.0012, 0.0014, q.y - al) * step(s, 1.0) * step(0.07, p.z); c = mix(c, uYz[1].rgb * clamp(l / 0.22, 0.25, 1.35), m * uYz[1].w); }
  float lid = mix(1.6988, 1.6954, f) - (q.x - mix(0.033, 0.036, f)) * (q.x - mix(0.033, 0.036, f)) * (q.x > 0.036 ? 33.0 : 23.5);
  if (uYz[3].y > 0.0) { vec2 a = (q - vec2(0.040, 1.6985)) / vec2(0.0155, 0.0048); c = mix(c, c * vec3(0.52, 0.36, 0.34), exp(-dot(a, a)) * uYz[3].y * (1.0 - goz)); }
  { vec2 a = (q - vec2(0.054, 1.656 + (q.x - 0.054) * 0.5)) / vec2(0.019, 0.012); c = mix(c, c * vec3(1.10, 0.74, 0.74), exp(-dot(a, a)) * uYz[3].z); }
  if (uYz[3].w > 0.0) { vec2 g = p.xy * 420.0, h = floor(g); float r = yzh(h), cil = smoothstep(0.30 * r + 0.10, 0.02, length(fract(g) - 0.5 - (vec2(yzh(h + 3.0), yzh(h + 7.0)) - 0.5) * 0.5)) * step(0.45, r), yer = exp(-pow((q.y - 1.664) / 0.013, 2.0)) * smoothstep(0.066, 0.045, q.x); c = mix(c, c * vec3(0.72, 0.55, 0.45), cil * yer * uYz[3].w); }
  if (uYz[3].x > 0.0) { float w = yzc(q, vec2(0.0485, 1.6902), vec2(0.0565, 1.6945), t), kl = smoothstep(0.0012 * (1.0 - t) + 0.0003, 0.0, w) * step(0.0485, q.x), ust = exp(-pow((q.y - lid - 0.0006) / (0.0005 + 0.0007 * smoothstep(0.024, 0.048, q.x)), 2.0)) * smoothstep(0.020, 0.026, q.x) * smoothstep(0.0515, 0.0490, q.x); c = mix(c, vec3(0.012, 0.009, 0.009), max(kl, ust) * uYz[3].x * 0.92); }
  if (uYz[0].w > 0.0 && goz > 0.0) { vec2 m = f > 0.5 ? vec2(p.x > 0.0 ? 0.0352 : -0.0363, 1.6890) : vec2(p.x > 0.0 ? 0.0342 : -0.0336, 1.6925), e = p.xy - m; float r = length(e) / mix(0.0064, 0.0071, f), isin = 0.72 + 0.56 * yzh(vec2(floor(atan(e.y, e.x) * 9.0), 3.0)), hal = smoothstep(1.06, 0.80, r) * smoothstep(0.36, 0.50, r) * (1.0 - smoothstep(0.30, 0.55, l)); c = mix(c, uYz[0].rgb * isin * (1.0 - 0.45 * smoothstep(0.62, 1.0, r)) * (0.75 + 0.5 * smoothstep(0.004, -0.004, e.y)), hal * uYz[0].w * goz); }
  return c; }
`;
/* HİKÂYE KARAKTERLERİNİN SAKALI: sk = [tip, sıklık, alındaki açılma]. tip 1 Maruf (ince bıyık, alt dudak altı, çene altında seyrek), 2 Emre (kısa ve yumuşak), 3 Erdem (sık ve dolgun), 4 Mert (kirli).
   hkSakal: 0-1 kıl sıklığı; hkKil: tek tek kısa kıl çizer (uzakta ortalamasına döner); hkAlin: şakaktaki açılma */
export const HK_GLSL = `uniform vec3 uHk; float hkh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.55); } float hkg(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hkh(i), hkh(i + vec2(1, 0)), f.x), mix(hkh(i + vec2(0, 1)), hkh(i + vec2(1, 1)), f.x), f.y); }
float hkSakal(vec3 p) { float ax = abs(p.x), y = p.y, z = p.z, T = uHk.x; if (z < -0.02 || y > 1.72 || y < 1.535) return 0.0; float on = smoothstep(0.050, 0.072, z), ben = hkg(p.xy * 260.0 + p.z * 90.0) - 0.5;
  float ust = 1.619 + 0.074 * pow(clamp((0.085 - z) / 0.085, 0.0, 1.0), 1.8) - (T > 3.5 ? 0.004 : T > 2.5 ? -0.003 : 0.001) + ben * 0.008, arka = -0.004 + 0.050 * pow(clamp((1.625 - y) / 0.06, 0.0, 1.0), 1.5);
  float yan = smoothstep(ust + 0.003, ust - (T > 2.5 && T < 3.5 ? 0.012 : 0.022), y) * smoothstep(arka - 0.004, arka + 0.012, z) * smoothstep(1.550, 1.574, y + ben * 0.006);
  float dud = length(vec2(ax / 0.0320, (y - 1.6190) / (y > 1.6190 ? 0.0125 : 0.0140))), agiz = smoothstep(0.96, 1.16, dud), alt = smoothstep(0.98, 1.30, dud);
  float by0 = 1.6315 - 0.0065 * smoothstep(0.016, 0.034, ax), by1 = 1.6415 - 0.0040 * smoothstep(0.012, 0.036, ax), biyik = smoothstep(by0 - 0.0015, by0 + 0.0012, y) * smoothstep(by1 + 0.0030, by1 - 0.0025, y) * smoothstep(0.043, 0.034, ax) * on * agiz;
  float bag = smoothstep(0.030, 0.035, ax) * smoothstep(0.047, 0.040, ax) * smoothstep(1.596, 1.604, y) * smoothstep(1.636, 1.628, y) * on; /* bıyığı çeneye bağlayan */
  float sul = smoothstep(0.0085, 0.0045, ax) * smoothstep(1.5955, 1.5990, y) * smoothstep(1.6085, 1.6055, y) * on; /* alt dudağın altı */
  float cene = mix(1.0, alt * mix(0.45, 1.0, max(smoothstep(1.603, 1.596, y), smoothstep(0.020, 0.034, ax))), on);
  if (T < 1.5) return max(max(biyik * mix(0.35, 1.0, smoothstep(0.003, 0.010, ax)) * 0.95, sul), max(yan * cene * (0.16 + 0.50 * smoothstep(1.590, 1.572, y) * smoothstep(0.062, 0.030, ax)), bag * 0.22));
  if (T < 2.5) return max(max(yan * cene * 0.86, biyik * 0.80), max(bag * 0.62, sul * 0.8)) * (0.86 + 0.5 * ben);
  if (T < 3.5) return max(max(yan * cene, biyik * 1.05), max(bag, sul));
  return max(max(yan * cene * 0.62, biyik * 0.66), max(bag * 0.4, sul * 0.5)); }
float hkKil(vec3 p, float d) { if (d < 0.01) return 0.0; float a = atan(p.x, p.z + 0.03) * 0.10, ort = d * 0.62, k = 0.0; vec2 s = vec2(a, p.y); float yk = max(length(fwidth(s)) / 0.00042, 0.001); if (yk < 2.2) { for (int i = 0; i < 4; i++) { float f = float(i), e = (f - 1.5) * 0.28 + sign(p.x) * 0.25; vec2 q = vec2((s.x + (s.y - 1.6) * e) / 0.00105 + f * 0.37, s.y / 0.0046 + f * 0.41); float r0 = hkh(vec2(floor(q.x), f)); q.y += r0; vec2 h = floor(q), g = fract(q); float r = hkh(h + f * 17.0), x = abs(g.x - 0.5 - (hkh(h + 5.0) - 0.5) * 0.45); k = max(k, step(r, d) * smoothstep(0.24, 0.10, x) * smoothstep(0.0, 0.25, g.y) * smoothstep(1.0, 0.70, g.y)); } } return mix(k * 0.95, ort, smoothstep(0.7, 2.0, yk)); }
float hkAlin(vec3 p) { vec2 q = (vec2(abs(p.x), p.y) - vec2(0.046, 1.752)) / vec2(0.021, 0.020); return 1.0 - uHk.z * smoothstep(1.15, 0.60, length(q)) * step(0.030, p.z); }
`;
