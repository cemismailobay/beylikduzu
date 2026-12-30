/* ARABA ÇARPIŞMASI: iki arabanın kutusu nerede değdi (kutuDeg), hızları nasıl değişti (coz) ve çarpılan arabanın üç boyutlu savrulması (Govde): döner, kayar, havalanır, takla atar, yaylarının ya da tavanının üstünde durur.
   three.js gerektirmez, hızlar m/s, açılar radyan, kütle 1 = binek araba. Sınavı: node tools/carpma/araba.mjs (~1 sn). Oyundaki bağı: carBump, gvd* (game.js). Kapatma: ?kapat=takla */
const kis = (x, a, b) => Math.max(a, Math.min(b, x));
const G = 15, SAG = 0.09, YAY = G / 4 / SAG, AMO = 2.4, ADIM = 1 / 120; /* yer çekimi oyundaki CAR_G; SAG = yayın durağan çökmesi m; YAY, AMO teker başına, 1 kg gövdeye göre */
const YAN = 0.72, SURT = 0.38, SEK = 0.16; /* lastiğin yan tutuşu, sacın yere sürtünmesi, sekme */

/** arabanın çarpışma ölçüleri: k = eylemsizlik (jirasyon yarıçapının karesi) [yunus, dönme, yatma], hc = ağırlık merkezinin yerden yüksekliği */
export function olcu(S) {
  if (S._olcu) return S._olcu; const L = S.f - S.r, W = S.W, h = S.h, hc = 0.37 * h, x = W / 2, z = (S.wf - S.wr) / 2, zo = (S.wf + S.wr) / 2, r = W * 0.36;
  return S._olcu = { hw: x, hl: L / 2, zo: (S.f + S.r) / 2, hc, k: [(L * L + h * h) / 12, (L * L + W * W) / 12, (W * W + h * h) / 11],
    teker: [[x * 0.85, -hc - SAG, zo + z], [-x * 0.85, -hc - SAG, zo + z], [x * 0.85, -hc - SAG, zo - z], [-x * 0.85, -hc - SAG, zo - z]],
    kose: [[x, S.y0 + 0.08, S.f - 0.15], [x, S.y0 + 0.08, S.r + 0.15], [x * 0.94, S.hood, S.f - 0.3], [x * 0.94, S.tail, S.r + 0.2], [r, h, S.zB], [r, h, S.zC]].flatMap(([a, b, c]) => [[a, b - hc, c], [-a, b - hc, c]]) }; }

/** iki kutu değiyor mu. a, b: { x, z, yaw, hw, hl, zo }. n a'dan b'ye bakar */
export function kutuDeg(a, b) {
  const E = q => { const s = Math.sin(q.yaw), c = Math.cos(q.yaw); return { x: q.x + s * q.zo, z: q.z + c * q.zo, f: [s, c], l: [c, -s], hw: q.hw, hl: q.hl }; }, A = E(a), B = E(b), dx = B.x - A.x, dz = B.z - A.z; let pen = 9, n = null, yuz = 0;
  for (const [x, z] of [A.f, A.l, B.f, B.l]) { const y = q => Math.abs(q.f[0] * x + q.f[1] * z) * q.hl + Math.abs(q.l[0] * x + q.l[1] * z) * q.hw, d = dx * x + dz * z, yb = y(B), p = y(A) + yb - Math.abs(d); if (p <= 0) return null; if (p < pen - 1e-6) { pen = p; n = d < 0 ? [-x, -z] : [x, z]; yuz = yb; } }
  /* değme noktası: birbirinin içine giren köşelerin ortası */ let px = 0, pz = 0, k = 0;
  for (const [P, Q] of [[A, B], [B, A]]) for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = P.x + P.f[0] * P.hl * s + P.l[0] * P.hw * t, z = P.z + P.f[1] * P.hl * s + P.l[1] * P.hw * t, ex = x - Q.x, ez = z - Q.z; if (Math.abs(ex * Q.f[0] + ez * Q.f[1]) <= Q.hl + 0.02 && Math.abs(ex * Q.l[0] + ez * Q.l[1]) <= Q.hw + 0.02) { px += x; pz += z; k++; } }
  if (!k) { px = (A.x + B.x) / 2; pz = (A.z + B.z) / 2; k = 1; } px /= k; pz /= k; /* derine girmiş olsa da nokta b'nin yüzünde: yoksa düşük FPS'de kol kısalıyor, araba dönüp devrilmiyordu */ const e = (B.x - px) * n[0] + (B.z - pz) * n[1] - yuz; return { nx: n[0], nz: n[1], pen, px: px + n[0] * e, pz: pz + n[1] * e }; }

/** çarpışma itmesi (momentum korunur, hızlı çarpan daha az seker). a, b: { x, z, vx, vz, w, m, k: dönme eylemsizliği }; duvarda b yok. Döner: { vn, j, jx, jz } itme b'ye uygulanır, a'ya tersi */
export function coz(a, b, D, mu = 0.3) {
  const { nx, nz } = D, q = o => o ? { rx: D.px - o.x, rz: D.pz - o.z, i: 1 / o.m, w: 1 / (o.m * o.k), o } : { rx: 0, rz: 0, i: 0, w: 0, o: { vx: 0, vz: 0, w: 0 } }, A = q(a), B = q(b);
  const hiz = (x, z) => (B.o.vx + B.o.w * B.rz - A.o.vx - A.o.w * A.rz) * x + (B.o.vz - B.o.w * B.rx - A.o.vz + A.o.w * A.rx) * z, K = (x, z) => A.i + B.i + A.w * (A.rz * x - A.rx * z) ** 2 + B.w * (B.rz * x - B.rx * z) ** 2;
  const vn = -hiz(nx, nz); if (vn <= 0) return { vn: 0, j: 0, jx: 0, jz: 0 }; const j = (1 + Math.max(0.1, 0.38 - vn * 0.008)) * vn / K(nx, nz), tx = -nz, tz = nx, t = kis(-hiz(tx, tz) / K(tx, tz), -mu * j, mu * j);
  return { vn, j, jx: nx * j + tx * t, jz: nz * j + tz * t }; }

export class Govde {
  /** S: CAR_SPECS kaydı. p ağırlık merkezi, q dönüş (x, y, z, w), v hız, w açısal hız (dünya) */
  constructor(S, x, y, z, yaw, pitch = 0, roll = 0) { const O = this.O = olcu(S); this.p = [x, y + O.hc, z]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.R = new Float64Array(9); this.art = this.sak = this.dik = 0; this.bitti = false; this.fren = 0.28; /* boyuna yavaşlama payı: şoför frende. Boş yuvarlanan arabada az */
    const [a, b, c] = [pitch / 2, yaw / 2, roll / 2], c1 = Math.cos(a), c2 = Math.cos(b), c3 = Math.cos(c), s1 = Math.sin(a), s2 = Math.sin(b), s3 = Math.sin(c); this.q = [s1 * c2 * c3 + c1 * s2 * s3, c1 * s2 * c3 - s1 * c2 * s3, c1 * c2 * s3 - s1 * s2 * c3, c1 * c2 * c3 + s1 * s2 * s3]; this.mat(); }
  mat() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y - w * z); R[2] = 2 * (x * z + w * y); R[3] = 2 * (x * y + w * z); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z - w * x); R[6] = 2 * (x * z - w * y); R[7] = 2 * (y * z + w * x); R[8] = 1 - 2 * (x * x + y * y); }
  /** gövdedeki noktanın dünya yeri, ağırlık merkezine göre */
  kol(l) { const R = this.R; return [R[0] * l[0] + R[1] * l[1] + R[2] * l[2], R[3] * l[0] + R[4] * l[1] + R[5] * l[2], R[6] * l[0] + R[7] * l[1] + R[8] * l[2]]; }
  yaw() { return Math.atan2(this.R[2], this.R[8]); } pitch() { return -Math.asin(kis(this.R[5], -1, 1)); } roll() { return Math.atan2(this.R[3], this.R[4]); }
  /** tork → açısal hız farkı (gövde eksenlerinde böl, geri çevir) */
  ters(x, y, z) { const R = this.R, k = this.O.k, a = (R[0] * x + R[3] * y + R[6] * z) / k[0], b = (R[1] * x + R[4] * y + R[7] * z) / k[1], c = (R[2] * x + R[5] * y + R[8] * z) / k[2]; return [R[0] * a + R[1] * b + R[2] * c, R[3] * a + R[4] * b + R[5] * c, R[6] * a + R[7] * b + R[8] * c]; }
  /** r kolundan hız farkı kadar it (kütleye bölünmüş) */
  it(r, x, y, z) { const v = this.v, w = this.w, d = this.ters(r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x); v[0] += x; v[1] += y; v[2] += z; w[0] += d[0]; w[1] += d[1]; w[2] += d[2]; }
  /** dışarıdan darbe: dünya noktası */
  vur(px, py, pz, x, y, z) { this.it([px - this.p[0], py - this.p[1], pz - this.p[2]], x, y, z); this.uyan(); }
  uyan() { this.bitti = false; this.sak = this.dik = 0; }
  hizi(r) { const v = this.v, w = this.w; return [v[0] + w[1] * r[2] - w[2] * r[1], v[1] + w[2] * r[0] - w[0] * r[2], v[2] + w[0] * r[1] - w[1] * r[0]]; }
  /** bir kare. yer: { h, ax, az } arabanın altındaki zemin düzlemi (h = ağırlık merkezinin altında). Döner: { vur: en sert sac darbesi m/s, yer: [x, y, z], surt: sacın yerde kayma hızı, kay: lastiğin yana kayma hızı } */
  adim(dt, yer) { const o = { vur: 0, yer: null, surt: 0, kay: 0 }; if (this.bitti) return o; const x0 = this.p[0], z0 = this.p[2], zem = (x, z) => yer.h + yer.ax * (x - x0) + yer.az * (z - z0); this.art = Math.min(this.art + dt, 0.1);
    while (this.art >= ADIM) { this.art -= ADIM; this.alt(ADIM, zem, o); if (this.bitti) break; } return o; }
  alt(h, zem, o) { const { p, v, w, O, R } = this; v[1] -= G * h; let basan = 0, gomuk = 0, sac = 0;
    /* tekerler: yay ve amortisör iter; lastik yana tutar, boyuna yuvarlanır. Yan yatınca basmaz */
    if (R[4] > 0.35) { const fl = Math.hypot(R[2], R[8]) || 1, fx = R[2] / fl, fz = R[8] / fl; for (const l of O.teker) { const r = this.kol(l), d = zem(p[0] + r[0], p[2] + r[2]) - p[1] - r[1]; if (d <= 0) continue; basan++; r[1] += d; const u = this.hizi(r), F = Math.min(4 * G, Math.max(0, YAY * d - AMO * u[1])) * h, boy = u[0] * fx + u[2] * fz, en = u[0] * fz - u[2] * fx; o.kay = Math.max(o.kay, Math.abs(en));
        const a = kis(-boy * 0.2, -this.fren * F, this.fren * F), b = kis(-en * 0.12, -YAN * F, YAN * F); this.it(r, fx * a + fz * b, F, fz * a - fx * b); } }
    /* sac: tampon, kaput, tavan köşeleri yere değince seker ve sürtünür */
    for (const l of O.kose) { const r = this.kol(l), d = zem(p[0] + r[0], p[2] + r[2]) - p[1] - r[1]; if (d <= 0) continue; sac++; gomuk = Math.max(gomuk, d); const u = this.hizi(r); if (u[1] >= 0) continue; const K = (x, y, z) => { const t = this.ters(r[1] * z - r[2] * y, r[2] * x - r[0] * z, r[0] * y - r[1] * x); return 1 + x * (t[1] * r[2] - t[2] * r[1]) + y * (t[2] * r[0] - t[0] * r[2]) + z * (t[0] * r[1] - t[1] * r[0]); };
      const j = -(1 + (u[1] < -1 ? SEK : 0)) * u[1] / K(0, 1, 0), s = Math.hypot(u[0], u[2]); if (-u[1] > o.vur) { o.vur = -u[1]; o.yer = [p[0] + r[0], p[1] + r[1], p[2] + r[2]]; } o.surt = Math.max(o.surt, s); let tx = 0, tz = 0; if (s > 1e-4) { const t = Math.min(SURT * j, s / K(u[0] / s, 0, u[2] / s)); tx = -u[0] / s * t; tz = -u[2] / s * t; } this.it(r, tx, j, tz); }
    if (gomuk > 0.004) p[1] += (gomuk - 0.004) * 0.3; const son = 1 - (basan || sac ? 0.9 : 0.15) * h; w[0] *= son; w[1] *= son; w[2] *= son; const wl = Math.hypot(...w); if (wl > 8.5) for (let i = 0; i < 3; i++) w[i] *= 8.5 / wl; /* sn'de en çok 1,3 tur: daha hızlısı göze topaç gibi geliyor */
    for (let i = 0; i < 3; i++) p[i] += v[i] * h; const q = this.q, [a, b, c, d] = q, k = h / 2; q[0] += k * (w[0] * d + w[1] * c - w[2] * b); q[1] += k * (w[1] * d + w[2] * a - w[0] * c); q[2] += k * (w[2] * d + w[0] * b - w[1] * a); q[3] -= k * (w[0] * a + w[1] * b + w[2] * c); const n = 1 / Math.hypot(...q); for (let i = 0; i < 4; i++) q[i] *= n; this.mat();
    /* dik: dört tekerin üstünde ve sallantısı geçti (oyuncu direksiyonu geri alır). bitti: durdu */
    this.hava = !basan && !sac; this.dik = basan === 4 && this.R[4] > 0.97 && Math.hypot(w[0], w[2]) < 0.7 ? this.dik + h : 0; this.sak = !this.hava && Math.hypot(...v) < 0.3 && Math.hypot(...w) < 0.25 ? this.sak + h : 0; if (this.sak > 0.35) { this.bitti = true; v.fill(0); w.fill(0); } }
}
/** çarpan burun alttan kaldırır: itmenin yukarı payı. Yandan vurunca çok (takla), önden arkadan az */
export const kaldir = (vn, D, yaw) => kis((vn - 9) / 45, 0, 0.3) * (0.45 + 0.55 * Math.abs(D.nx * Math.cos(yaw) - D.nz * Math.sin(yaw)));
