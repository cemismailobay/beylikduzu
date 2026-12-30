/* SAVRULMA: arabanın çarptığı insanın gövdesi 15 noktalı bir bez bebek olarak hesaplanır (konum tabanlı dinamik): bacağa vurulur, kaputa yatar, camdan ya da tavandan aşar, yerde sürünüp durur.
   three.js gerektirmez. Sınavı: node tools/carpma/sina.mjs (~1 sn). Oyundaki bağı: carpPed, savPoz (game.js). Kapatma: ?kapat=savrul */
export const NOKTA = ['pelvis', 'neck_01', 'Head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r'];
const YARI = [0.1, 0.09, 0.1, 0.08, 0.08, 0.05, 0.05, 0.04, 0.04, 0.09, 0.09, 0.06, 0.06, 0.06, 0.06]; /* noktanın kalınlığı m */
const HAFIF = [0.45, 0.5, 0.8, 0.6, 0.6, 1.1, 1.1, 1.6, 1.6, 0.5, 0.5, 0.8, 0.8, 1.2, 1.2]; /* 1 / kütle (oran) */
/* [a, b, en az, en çok]: başlangıçtaki uzaklığın oranı */
const BAG = [[0, 9, 1, 1], [0, 10, 1, 1], [9, 10, 1, 1], [1, 3, 1, 1], [1, 4, 1, 1], [3, 4, 1, 1], [0, 1, 0.9, 1], [1, 2, 1, 1], [3, 5, 1, 1], [4, 6, 1, 1], [5, 7, 1, 1], [6, 8, 1, 1], [9, 11, 1, 1], [10, 12, 1, 1], [11, 13, 1, 1], [12, 14, 1, 1],
  [3, 9, 0.8, 1.05], [4, 10, 0.8, 1.05], [3, 10, 0.86, 1.05], [4, 9, 0.86, 1.05], [2, 3, 0.8, 1.2], [2, 4, 0.8, 1.2]];
/* [a, b, en az m, en çok m]: eklem sınırı ve gövdenin içinden geçmeme */
const SINIR = [[3, 7, 0.2, 9], [4, 8, 0.2, 9], [9, 13, 0.32, 9], [10, 14, 0.32, 9], [11, 12, 0.14, 0.62], [13, 14, 0.12, 9], [1, 11, 0.42, 9], [1, 12, 0.42, 9], [1, 13, 0.7, 9], [1, 14, 0.7, 9], [2, 13, 0.6, 9], [2, 14, 0.6, 9] /* ayak yüze değmez */, [0, 7, 0.17, 9], [0, 8, 0.17, 9], [7, 8, 0.1, 9], [1, 7, 0.16, 9], [1, 8, 0.16, 9], [5, 9, 0.12, 9], [6, 10, 0.12, 9]];
const G = 15, ADIM = 1 / 120, TUR = 6, KAY_YER = 0.75, KAY_ARABA = 0.35;

/** arabanın yandan profili: u (ileri) noktasında gövdenin üst yüksekliği. S: CAR_SPECS kaydı */
export function ustY(S, u) { const P = [[S.f, S.hood * 0.8], [Math.min(S.f - 0.25, S.zA + 0.6), S.hood * 0.97], [S.zA, S.hood], [S.zB, S.h], [S.zC, S.h], [S.zD, S.tail], [S.r, S.tail * 0.9]]; if (u >= S.f) return P[0][1]; for (let i = 1; i < P.length; i++) if (u >= P[i][0]) { const [a, A] = P[i - 1], [b, B] = P[i]; return B + (A - B) * (u - b) / (a - b || 1); } return P[6][1]; }

/** yayaya bu karede değiyor mu: arabanın kutusu, bir karede aldığı yol dahil */
export function degdi(c, S, x, z, dt, pay = 0.2) { const dx = x - c.x, dz = z - c.z, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), u = dx * fx + dz * fz, y = c.v * dt; return Math.abs(dx * fz - dz * fx) < S.W / 2 + pay * 0.6 && u < S.f + pay + Math.max(0, -y) && u > S.r - pay - Math.max(0, y); }

/** km/sa ile artan zarar: 50 km/sa ve üstü öldürür */
export const carpmaZarar = v => v * 7.2;

/** P: 15 noktanın dünya konumu [[x, y, z], ...] (NOKTA sırası; araba düzlemi, y yukarı). ort: { zemin(x, z, y), duvar({x, z}, r): bool, isin(x, z, dx, dz, uzaklık) }.
    Araba verilirse ({ x, z, yaw, v, S, y() }) teması her adımda hesaplanır; verilmezse (ağdan gelen) hiz: { x, z, v } ile itilir */
export function savrul(P, ort, { araba, hiz, dt = 1 / 60 } = {}) {
  const N = P.length, p = P.map(q => q.slice()), v = P.map(() => [0, 0, 0]), o = P.map(() => [0, 0, 0]), uz = (a, b) => Math.hypot(p[a][0] - p[b][0], p[a][1] - p[b][1], p[a][2] - p[b][2]);
  const bag = BAG.map(([a, b, e, c]) => { const L = uz(a, b); return [a, b, L * e, L * c]; }).concat(SINIR), yer = new Float64Array(N), hx = [0, 0, 0], ust = [0, 0, 0], on = [0, 0, 0], K = { p, v, t: 0, yerT: 0, ustT: 0 /* arabanın üstünde geçen süre */, durT: 0, bitti: false, hava: 0, temas: false, enHiz: 0, x: p[0][0], z: p[0][2] };
  let A = null, ara = araba ? [araba.x - Math.sin(araba.yaw) * araba.v * dt, araba.z - Math.cos(araba.yaw) * araba.v * dt, araba.yaw] : null; const vc = Math.abs(araba ? araba.v : hiz ? hiz.v : 0), enCok = 6 + 1.35 * vc, enYuk = 3 + 0.12 * vc;
  if (hiz) { const L = Math.hypot(hiz.x, hiz.z) || 1, dx = hiz.x / L * hiz.v, dz = hiz.z / L * hiz.v, y0 = Math.min(p[13][1], p[14][1]), k = 1.05; for (let i = 0; i < N; i++) { const h = Math.min(1, (p[i][1] - y0) / 1.6), c = k - 0.6 * h; v[i][0] = dx * c; v[i][2] = dz * c; v[i][1] = Math.min(6, 1 + hiz.v * 0.2) * (1.1 - 0.4 * h); } }
  else if (araba) { /* denge bozulur: yavaş çarpmada çubuk adam gibi ayakta kalmasın */ const s = Math.sign(araba.v || 1) * (1 + Math.min(1, Math.abs(araba.v) * 0.1)), y = (P[0][0] * 7.3 + P[0][2] * 3.1) % 1 * 0.8; for (const i of [1, 2, 3, 4]) { v[i][0] = -Math.sin(araba.yaw) * s * 0.6 + Math.cos(araba.yaw) * y; v[i][2] = -Math.cos(araba.yaw) * s * 0.6 - Math.sin(araba.yaw) * y; } }
  const eksen = (a, b, c, d) => { /* hx: sol, ust: yukarı, on: ileri */ let s = 0; for (let i = 0; i < 3; i++) { hx[i] = p[a][i] - p[b][i]; ust[i] = p[c][i] - p[d][i]; s += hx[i] * hx[i]; } s = Math.sqrt(s) || 1; for (let i = 0; i < 3; i++) hx[i] /= s; on[0] = hx[1] * ust[2] - hx[2] * ust[1]; on[1] = hx[2] * ust[0] - hx[0] * ust[2]; on[2] = hx[0] * ust[1] - hx[1] * ust[0]; s = Math.hypot(...on) || 1; for (let i = 0; i < 3; i++) on[i] /= s; };
  /* diz yalnız geriye, dirsek yalnız öne kırılır */ const mente = (a, b, c, yon) => { const D = [p[c][0] - p[a][0], p[c][1] - p[a][1], p[c][2] - p[a][2]], n = [(D[1] * hx[2] - D[2] * hx[1]) * yon, (D[2] * hx[0] - D[0] * hx[2]) * yon, (D[0] * hx[1] - D[1] * hx[0]) * yon], L = Math.hypot(...n); if (L < 0.05) return; let d = 0; for (let i = 0; i < 3; i++) { n[i] /= L; d += (p[b][i] - (p[a][i] + p[c][i]) / 2) * n[i]; } if (d < 0.01) { d = Math.min(0.05, 0.01 - d) * 0.5; for (let i = 0; i < 3; i++) { p[b][i] += n[i] * d; p[a][i] -= n[i] * d * 0.5; p[c][i] -= n[i] * d * 0.5; } } };
  /* uyluk geriye en çok ~25° açılır */ const kalca = (a, b) => { let d = 0, L = 0; for (let i = 0; i < 3; i++) { const q = p[b][i] - p[a][i]; d += q * on[i]; L += q * q; } const e = -0.42 * Math.sqrt(L) - d; if (e > 0) for (let i = 0; i < 3; i++) { p[b][i] += on[i] * e * 0.6; p[a][i] -= on[i] * e * 0.25; } };
  /* baş göğse gömülmez */ const boyun = () => { let d = 0, U = Math.hypot(...ust) || 1; for (let i = 0; i < 3; i++) d += (p[2][i] - p[1][i]) * ust[i] / U; const e = 0.1 - d; if (e > 0) for (let i = 0; i < 3; i++) p[2][i] += ust[i] / U * e * 0.7; };

  function coz(h) { for (let k = 0; k < bag.length; k++) { const [a, b, en, ec] = bag[k], q = p[a], r = p[b], x = r[0] - q[0], y = r[1] - q[1], z = r[2] - q[2], d = Math.sqrt(x * x + y * y + z * z) || 1e-6, L = d < en ? en : d > ec ? ec : d; if (L === d) continue; const w = HAFIF[a] + HAFIF[b], e = (d - L) / d / w, i = e * HAFIF[a], j = e * HAFIF[b]; q[0] += x * i; q[1] += y * i; q[2] += z * i; r[0] -= x * j; r[1] -= y * j; r[2] -= z * j; }
    eksen(9, 10, 1, 0); mente(9, 11, 13, 1); mente(10, 12, 14, 1); kalca(9, 11); kalca(10, 12); eksen(3, 4, 1, 0); mente(3, 5, 7, -1); mente(4, 6, 8, -1); boyun(); }

  /* noktayı arabanın dışına çıkar; k: arabanın bu adımdaki yeri ve yolu */
  function arabaya(i, k, h) { const q = p[i], R = YARI[i], S = k.S, dx = q[0] - k.x, dz = q[2] - k.z, u = dx * k.fx + dz * k.fz, w = dx * k.fz - dz * k.fx, y = q[1] - k.y, en = S.W / 2 + R; if (Math.abs(w) >= en || u >= S.f + R || u <= S.r - R || (y < S.y0 && u < S.f - 0.35 && u > S.r + 0.35) /* altından geçer */) return;
    const H = ustY(S, u) + R, eg = (ustY(S, u + 0.1) - ustY(S, u - 0.1)) / 0.2, n = Math.hypot(1, eg), tepe = (H - y) / n; if (tepe <= 0) return; K.temas = true;
    const onu = S.f + R - u, ar = u - S.r + R, yan = en - Math.abs(w); let nu = 0, ny = 0, nw = 0, d = tepe; if (tepe <= onu * 1.2 && tepe <= ar && tepe <= yan) { nu = -eg / n; ny = 1 / n; } else if (onu <= ar && onu <= yan) { nu = 1; d = onu; } else if (ar <= yan) { nu = -1; d = ar; } else { nw = Math.sign(w) || 1; d = yan; }
    d = Math.min(d, 0.06 + k.yol); const X = nu * k.fx + nw * k.fz, Z = nu * k.fz - nw * k.fx; q[0] += X * d; q[1] += ny * d; q[2] += Z * d;
    /* sürtünme: arabaya göre teğet yol, basıncın payı kadar azalır */ let tx = q[0] - o[i][0] - k.dx, ty = q[1] - o[i][1], tz = q[2] - o[i][2] - k.dz; const nn = tx * X + ty * ny + tz * Z; tx -= X * nn; ty -= ny * nn; tz -= Z * nn; const T = Math.hypot(tx, ty, tz), f = T > 1e-6 ? Math.min(1, KAY_ARABA * Math.max(0, 1 - K.ustT) * d / T) : 0; if (K.ustT > 0.8) { const s = (Math.sign((p[0][0] - k.x) * k.fz - (p[0][2] - k.z) * k.fx) || 1) * 1.2 * h * h; q[0] += k.fz * s; q[2] -= k.fx * s; } /* arabanın üstünde ya da önüne dayanıp kaldıysa yandan kayıp düşer */ q[0] -= tx * f; q[1] -= ty * f; q[2] -= tz * f; }

  function yere(i) { const q = p[i], d = yer[i] + YARI[i] - q[1]; if (d <= 0) return d > -0.005 ? 1 : 0; q[1] += d; const tx = q[0] - o[i][0], tz = q[2] - o[i][2], T = Math.hypot(tx, tz), f = T > 1e-7 ? Math.min(1, (i > 10 && K.yerT > 0.3 && p[0][1] > yer[0] + 0.28 ? 0.05 /* kalçası havada takılan gövdenin ayağı kayar, yere serilir */ : KAY_YER) * d / T) : 0; q[0] -= tx * f; q[2] -= tz * f; return 1; }

  /** bir kare ilerlet. c: araba (varsa, o karedeki yeri) */
  let bek = 0; K.adim = (dt, c) => { bek += dt; if (bek < 0.002) return; /* çok kısa karede hız = yol / süre patlar */ dt = bek; bek = 0; K.t += dt; const n = Math.max(1, Math.min(12, Math.ceil(dt / ADIM - 1e-6))), h = dt / n; for (let i = 0; i < N; i++) yer[i] = ort.zemin(p[i][0], p[i][2], p[i][1]);
    A = null; if (c) { ara ||= [c.x, c.z, c.yaw]; const Dx = c.x - ara[0], Dz = c.z - ara[1]; let dy = c.yaw - ara[2]; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); const uz2 = (c.x - p[0][0]) ** 2 + (c.z - p[0][2]) ** 2; if (Dx * Dx + Dz * Dz < 36 && uz2 < 81) A = { S: c.S, y: c.y, dx: Dx / n, dz: Dz / n, x0: ara[0], z0: ara[1], a0: ara[2], da: dy / n, yol: Math.hypot(Dx, Dz) / n, x: 0, z: 0, fx: 0, fz: 0 }; ara[0] = c.x; ara[1] = c.z; ara[2] = c.yaw; } else ara = null;
    const x0 = p[0][0], z0 = p[0][2]; let deg = 0; K.temas = false;
    for (let s = 1; s <= n; s++) { for (let i = 0; i < N; i++) { v[i][1] -= G * h; for (let j = 0; j < 3; j++) { o[i][j] = p[i][j]; p[i][j] += v[i][j] * h; } }
      if (A) { A.x = A.x0 + A.dx * s; A.z = A.z0 + A.dz * s; const a = A.a0 + A.da * s; A.fx = Math.sin(a); A.fz = Math.cos(a); }
      deg = 0; for (let t = 0; t < TUR; t++) { coz(h); if (A) for (let i = 0; i < N; i++) arabaya(i, A, h); for (let i = 0; i < N; i++) if (yere(i) && t === TUR - 1) deg++; }
      const sn = Math.exp(-h * (deg > 2 ? 2 + 7 * Math.min(2, Math.max(0, K.yerT - 0.3)) : 0.15)); let en = 0; for (let i = 0; i < N; i++) { const V = v[i]; for (let j = 0; j < 3; j++) V[j] = (p[i][j] - o[i][j]) / h * sn; const L = Math.hypot(V[0], V[1], V[2]); if (L > enCok) { const k = enCok / L; V[0] *= k; V[1] *= k; V[2] *= k; } if (V[1] > enYuk) V[1] = enYuk; if (L > en) en = L; } K.enHiz = en; }
    /* duvar: gövdenin yolu duvarı kesiyorsa bütün beden geri alınıp geri teper; baş, el ve ayak duvardan dışarı itilir */ const Dx = p[0][0] - x0, Dz = p[0][2] - z0, D = Math.hypot(Dx, Dz);
    if (D > 1e-4 && ort.isin) { const L = ort.isin(x0, z0, Dx / D, Dz / D, D + 0.15); if (L < D + 0.14) { const g = D + 0.15 - L, ux = Dx / D, uz = Dz / D; for (let i = 0; i < N; i++) { p[i][0] -= ux * g; p[i][2] -= uz * g; const a = v[i][0] * ux + v[i][2] * uz; if (a > 0) { v[i][0] -= ux * a * 1.2; v[i][2] -= uz * a * 1.2; } } } }
    if (ort.duvar) for (const i of [0, 2, 7, 8, 13, 14]) { const q = { x: p[i][0], z: p[i][2] }; if (ort.duvar(q, YARI[i], p[i][1])) { p[i][0] = q.x; p[i][2] = q.z; v[i][0] *= -0.1; v[i][2] *= -0.1; } }
    K.x = p[0][0]; K.z = p[0][2]; K.hava = Math.max(0, p[0][1] - yer[0] - 0.35); if (deg > 3) K.yerT += dt; else K.yerT = 0; const yuk = p[0][1] > yer[0] + 0.32; K.ustT = K.temas && (deg < 4 || yuk) ? K.ustT + dt : Math.max(0, K.ustT - dt); K.durT = K.enHiz < 0.35 && K.yerT > 0.2 && !(yuk && K.temas && K.t < 5) ? K.durT + dt : 0; K.bitti = K.durT > 0.25 || K.t > 7 && K.yerT > 0.5 || K.t > 15; };
  /** bütün gövdeyi yatayda kaydır (arkadaşın bildirdiği yere) */ K.kaydir = (dx, dz) => { for (const q of p) { q[0] += dx; q[2] += dz; } K.x += dx; K.z += dz; };
  /** yatan gövdeye araba yaklaştı */ K.uyan = () => { K.bitti = false; K.t = K.durT = 0; };
  /** kemik takımlarının yönü: [kalça, göğüs] eksenleri (sol, yukarı, ileri) */
  K.eksen = g => { if (g) eksen(3, 4, 1, 0); else eksen(9, 10, 1, 0); return [hx, on]; };
  return K; }
