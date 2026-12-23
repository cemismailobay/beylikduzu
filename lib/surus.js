// Oyuncunun sürdüğü arabanın motoru, vitesi, yol tutuşu ve drifti (Most Wanted havası).
// Saf hesap: çizim, ses ve çarpışma game.js'te. Hızlar m/s, açılar radyan, devir d/dk. Denetimi: node tools/surus/dene.mjs
const kis = (x, a, b) => Math.max(a, Math.min(b, x)), k1 = (hiz, h) => 1 - Math.exp(-hiz * h)
const tork = (P, d) => { const L = P.tork, q = kis((d - P.ros) / (P.dev * 1.12 - P.ros), 0, 0.9999) * (L.length - 1), i = q | 0; return L[i] + (L[i + 1] - L[i]) * (q - i) } // eğri: rölantiden kesicinin biraz üstüne eşit aralıklı noktalar, en güçlüsü 1

/* P (lib/araclar.js SURUS): vites = her vitesin kesicideki hızı, dev = kesici, ros = rölanti, guc = 1. vitesteki itiş, cekis = lastiğin aktarabildiği,
   tut = yanal tutuş, fren, tork = güç eğrisi, gecis = vites büyütme süresi, kesme = o sırada kalan güç payı, solla = 110 km/sa üstünde şerit değiştirme çabukluğu (1 = eksiz), kay = drift açısı çarpanı, dar = düşük hızda ek tutuş (dar sokakta köşe dönmek için). g: gaz (-1..1), dir (-1..1, sol artı), hb, nos, hava, vmax, vk (vites boyu çarpanı), guc, tut (çarpanlar), egim (m/s²), cek (patlak teker), wb.
   don = direksiyon çevikliği, yay = dört tekerin yayları (aşağıda yayla). g.tk = tekerlerin [x sol artı, z ön artı] yeri, g.yer = teker altındaki zeminin gövde düzlemine göre yüksekliği.
   c'ye yazar: v, kx, kz, yaw, yr, vt (vites, geri -1), dev, steer, kd (drift 0/1), kda (kayma açısı). Döner: { vites: +1/-1/0, ax, ay } */
export function sur(c, g, P, dt) {
  c.steer ??= 0; c.sav ??= 0; c.sp ??= 0; c.th ??= 0; c.sf ??= 0; c.sy ??= 1; c.vt ??= 1; c.dev ??= P.ros; c.yr ??= 0; c.stf ??= 0; c.kd ??= 0; c.kdy ??= 1; c.vs ??= 0; c.vy ??= 0; c.fb ??= 0; c.sl ??= 0; c.kda ??= 0; c.tg ??= 1; c.den ??= 1; c.yy ??= 0; c.yv ??= 0; c.pitch ??= 0; c.pv ??= 0; c.roll ??= 0; c.rv ??= 0; c.yol ??= 0; c.td ??= [0, 0, 0, 0]; c.tk ??= [0, 0, 0, 0]; c.yuk ??= [1, 1, 1, 1]
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, o = { vites: 0, ax: 0, ay: 0 }
  for (let i = 0; i < n; i++) adim(c, g, P, h, o, n)
  if (Math.hypot(c.kx, c.kz) < 0.03) c.kx = c.kz = 0
  return o
}

/* çarpma: rx, rz = arabanın ortasından darbe yerine, dVx, dVz = darbenin verdiği hız, sid = şiddet (m/s), en/boy = araba ölçüsü. Darbe ortadan uzaksa araba döner; lastikler şiddete göre ~0,5-2 sn tutuşunu kaybeder (c.sav), yana itilen araba o süre gerçekten kayar */
export function darbe(c, P, rx, rz, dVx, dVz, sid, boy, en) {
  if (sid < 5 || !P.savrul) return; const q = Math.min(2, 0.4 + (sid - 5) / 6.5) * P.savrul // 5 m/s altı sürtme savurmaz
  const w = (rz * dVx - rx * dVz) / ((boy * boy + en * en) / 12) * 0.5 * Math.min(1.5, P.savrul)
  c.yr = kis((c.yr || 0) + 3.4 * Math.tanh(w / 3.4), -4.2, 4.2); c.sav = Math.max(c.sav || 0, q); c.kd = 0; c.sp = 0
}

function adim(c, g, P, h, o, n) {
  let { v } = c, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), u = (c.kx || 0) * fz - (c.kz || 0) * fx // u: sola doğru yan hız
  const S = Math.hypot(v, u), { gaz } = g, sol = 1 + (P.solla - 1) * kis((S - 28) / 10, 0, 1), G = P.tut * (0.7 + 0.3 * sol) * g.tut * c.tg /* dört tekere binen yük */ * (1 + P.dar * kis((30 - S) / 16, 0, 1)) * (1 + 0.55 * Math.min(1.4, S / P.hiz) ** 2) * (gaz < 0 ? 0.95 : 1)

  // ---- vites ve devir ----
  const boy = i => (i < 0 ? P.vites[0] * 0.8 : P.vites[i - 1]) * g.vk, oran = i => S / boy(i)
  if (c.vs > 0) c.vs -= h
  else if (gaz < 0 && v < 0.4) { if (c.vt !== -1) { c.vt = -1; c.vs = 0.16; c.vy = 0; o.vites = -2 } }
  else if (c.vt < 1) { if (gaz > 0 || v > 0.4) { c.vt = 1; c.vs = 0.16; c.vy = 0 } }
  else if (S < 3) c.vt = 1
  else if (gaz > 0.1 && c.vt < P.vites.length && oran(c.vt) > (c.kd ? 0.99 : 0.6 + 0.35 * gaz)) { c.vt++; c.vs = P.gecis; c.vy = 1; o.vites = 1 }
  else if (c.vt > 1 && !g.hava && oran(c.vt - 1) < (gaz > 0.5 ? 0.8 : 0.5)) { c.vt--; c.vs = 0.09; c.vy = -1; o.vites = -1 }
  const patinaj = g.hb && gaz > 0 && S < 5, r = oran(c.vt)
  let hd = Math.max(r * P.dev, P.ros + Math.abs(gaz) * (c.vt === 1 || c.vt < 0 ? 0.34 : 0.05) * P.dev)
  if (patinaj) hd = 0.82 * P.dev; else if (g.hava && gaz > 0) hd = P.dev; else if (c.kd && gaz > 0) hd += 0.1 * P.dev * gaz
  if (hd >= P.dev) hd = P.dev * (0.965 + 0.035 * Math.sin((c.kes = (c.kes || 0) + h * 95))) // kesici: devir sınırda titrer
  c.dev += (hd - c.dev) * k1(hd > c.dev ? 15 : 11, h)

  // ---- kaza savrulması ve gazda sarpma ----
  const m = kis(c.sav / 0.5, 0, 1); c.sav = Math.max(0, c.sav - h) // m: lastiğin kaybettiği pay, son yarım saniyede geri gelir
  if (S < 4) c.kal = true; else if (S > 22 || gaz < 0.5) c.kal = false // yalnız duruştan kalkarken (ve nitroda): köşe çıkışında gaz arabayı duvara atmasın
  const sh = P.sarp && (c.kal || g.nos) && !g.hava && !g.hb && !c.kd && !m && v > -0.3 && c.vt > 0 && (c.vt <= 2 || g.nos) ? (1 - 0.6 * Math.abs(c.stf)) * kis((gaz - 0.7) / 0.3, 0, 1) * kis((22 - S) / 9, 0, 1) * (g.nos ? 1.2 : 1) * P.sarp : 0 // 80 km/sa'te biter
  if (sh > 0.05 && c.sp < 0.02) { c.sy = Math.random() < 0.5 ? -1 : 1; c.sf = 0 }
  c.sp += (sh - c.sp) * k1(sh > c.sp ? 7 : 4, h); if (c.sp < 0.001) c.sp = 0; c.sf += 5.4 * h
  const th = c.sp * (0.085 * c.sy * Math.sin(c.sf) + 0.06 * c.stf), dth = th - c.th; c.th = th // th: arka tekerler boşa dönünce kıçın yana kaçma açısı
  if (c.sp) hd = Math.min(P.dev, hd + 0.1 * Math.min(1, c.sp) * P.dev)

  // ---- boyuna: itiş, fren, sürtünme ----
  const v0 = v, ay0 = o.ay, dur = d => { v = Math.abs(v) <= d ? 0 : v - Math.sign(v) * d }, rv = kis(v / g.vmax, 0, 1)
  c.fb = gaz < 0 && v > 0.4 ? Math.min(1, c.fb + h / 0.12) : 0
  if (g.hava) dur(0.0006 * v * v * h)
  else if (gaz > 0 && v < -0.3) v += P.fren * gaz * h
  else if (gaz > 0 && !patinaj) {
    v += (c.vs <= 0 ? 1 : c.vy > 0 ? P.kesme : 0) * Math.min(P.guc * tork(P, c.dev) * ((P.vites[0] / P.vites[c.vt - 1]) ** 0.8 || 1) * g.guc * (g.nos ? 1.45 : 1) * (c.kd ? 0.78 : 1) + (g.nos ? 2.6 : 0), P.cekis * (0.5 + 0.5 * g.guc) * (1 + 0.3 * rv) + (g.nos ? 3 : 0)) * gaz * (1 - rv ** 8) * (1 - 0.75 * m) * (1 - 0.05 * Math.min(1, c.sp)) * h }
  else if (gaz < 0 && v > 0.4) v = Math.max(0, v - P.fren * (1 + 0.25 * rv * rv) * c.fb * -gaz * (1 - 0.5 * m) * h)
  else if (gaz < 0) { if (c.vs <= 0) v = Math.max(-9.5, v - 6.5 * -gaz * h) }
  else dur((0.4 + 0.0009 * v * v + 1.3 * Math.min(1, r)) * h) // motor freni + hava
  if (g.hb && !g.hava) dur((S < 5 ? 9 : c.kd && gaz > 0 ? 1.5 : 5) * h) // gazla birlikte tutunca drift sönmez
  if (!g.hava) v += g.egim * h
  if (v > g.vmax) v = Math.max(g.vmax, v - 4 * h)
  o.ax += (v - v0) / h / n; const v1 = v

  // ---- direksiyon: hızlandıkça ağırlaşır, bırakınca çabuk döner ----
  const icer = Math.abs(g.dir) > Math.abs(c.stf) && g.dir * c.stf >= 0
  c.stf += (g.dir - c.stf) * k1((icer ? 10 : 12) * P.don * sol / (1 + S * (icer ? 0.03 : 0.015)), h)

  // ---- yanal ----
  let Vx = fx * v + fz * u, Vz = fz * v - fx * u // dünya hızı
  if (g.hava) { c.yr *= 1 - 0.5 * h; c.kd = 0 }
  else {
    if (g.hb && !m && v > 3 && S > 7 && Math.abs(g.dir) > 0.25 && (!c.kd || g.dir * c.kdy < -0.6 && c.kda * c.kdy < 0.08)) { c.kd = 1; c.kdy = Math.sign(g.dir) } // drift yalnız tuşla başlar; tuş basılıyken ters kırınca öbür yana geçer
    c.sl = g.hb ? 1 : Math.max(0, c.sl - h / 1.1) // tuşu bırakınca gaz ve direksiyonla en çok ~1 sn daha sürer, sonra yola oturur
    if (c.kd && (S < 4 || v < 0.5)) c.kd = 0
    if (c.kd) { // drift: burun yolun içine döner; direksiyon ve gaz açıyı tutar, bırakınca toparlar
      const y = c.kdy, s = c.stf * y, a = Math.atan2(-u * y, Math.max(v, 0.1)), hf = kis((S - 4) / 6, 0, 1) * (1 - 0.4 * kis((S - 22) / 30, 0, 1))
      const aT = hf * P.kay * (g.hb ? 0.24 + 0.42 * s : gaz > 0 ? (0.05 + (s > 0 ? 0.55 : 0.25) * s) * (0.45 + 0.55 * gaz) * c.sl : 0)
      const F = G * (g.hb ? 0.72 : 0.64 + 0.32 * s) * kis(a / 0.2, -1, 1), w = F / Math.max(S, 4), S1 = Math.max(0, Math.hypot(Vx, Vz) - 0.75 * Math.abs(F * Math.sin(a)) * h), t = Math.atan2(Vx, Vz) + w * y * h
      Vx = Math.sin(t) * S1; Vz = Math.cos(t) * S1
      c.yr += (kis(w * y + (aT - a) * y * (g.hb ? 6 : 5) / (1 + 0.012 * S), -2.7, 2.7) - c.yr) * k1(13, h)
      c.kda = a * y; o.ay += F * y / n
      if (!g.hb && a < 0.1 && aT < 0.16) c.kd = 0
    } else {
      const b = v > 3 ? Math.atan2(u, v) : 0, kay = Math.abs(u) > 3, Gk = G * (g.hb ? 0.7 : kay ? 0.85 : 1) * (1 - 0.76 * m)
      const w = Math.sign(v) * Math.sign(c.stf) * Math.min(Math.abs(v) / g.wb * Math.tan(0.62 * Math.abs(c.stf)), Gk * 0.97 * Math.abs(c.stf) / Math.max(Math.abs(v), 1)) + (g.cek || 0) * Math.min(1, S / 8) * v / g.wb
      c.yr += (1 - m) * (w * kis(1 + 0.1 * (c.den - 1), 0.97, 1.05) /* yük öndeyse (fren, gaz kesme) burun içeri girer, arkadaysa açılır */ + (kay ? kis(b, -0.7, 0.7) * 2.6 : 0) - c.yr) * k1(12 * P.don * sol / (1 + S * 0.02), h) - m * c.yr * k1(1.5, h); c.yaw += dth // savrulunca burun gidilen yöne toparlanır
      const F = kis(-(u + th * S) * 36, -Gk, Gk), Q = F + th * G * 2.4; Vx += fz * Q * h; Vz -= fx * Q * h; v = Math.max(0, Math.abs(v) - 0.05 * Math.abs(F) * h) * Math.sign(v)
      { const e = v - (Vx * fx + Vz * fz); Vx += fx * e; Vz += fz * e }
      c.kda = -b; o.ay += F / n
    } }
  c.yaw += c.yr * h; fx = Math.sin(c.yaw); fz = Math.cos(c.yaw)
  c.v = Vx * fx + Vz * fz; c.kx = Vx - fx * c.v; c.kz = Vz - fz * c.v
  const td = c.kd ? kis(-c.kda * 0.9 + c.stf * 0.12, -0.6, 0.6) : c.stf * 0.58 / (1 + S * 0.03) - c.th * 1.5 // görünen teker: driftte kendiliğinden ters direksiyon
  c.steer += (td - c.steer) * k1(14, h)
  c.yol += S * h; yayla(c, g, P.yay, h, (v1 - v0) / h, (o.ay - ay0) * n, S)
}

/* ---- dört teker, dört yay: gövde kendi ağırlığıyla yayların üstünde yüzer (yükseklik yy, burun pitch, yatma roll). Hepsi 1 kg gövdeye göre.
   Y: on/ark = yay sertliği, sik/ac = amortisör (sıkışırken/açılırken), demir = viraj demiri [ön, arka], dal/yat = gaz-frenin ve virajın gövdeyi eğme kolu, onde = öne binen ağırlık payı.
   Tekere binen yük (yuk) tutuşa döner: iç teker boşalınca, kasiste zıplayınca tutuş azalır; frende yük öne, gazda arkaya gider ---- */
const _F = [0, 0, 0, 0], _C = [0, 0, 0, 0], _st = [0, 0, 0, 0]
function yayla(c, g, Y, h, ax, ay, S) {
  const pr = 0.0022 * Math.min(1, S / 25)
  for (let i = 0; i < 4; i++) { const [x, z] = g.tk[i], d0 = c.td[i], hedef = g.hava ? -0.08 : g.yer[i] + pr * Math.sin(c.yol * 1.9 + i * 2.1) * Math.sin(c.yol * 0.43 + i * 1.3) // yolun pürüzü
    c.td[i] += (hedef - d0) * k1(26, h) /* lastik sivri kenarı yumuşatır */; const s = c.td[i] - (c.yy - c.pitch * z + c.roll * x), sv = (c.td[i] - d0) / h - (c.yv - c.pv * z + c.rv * x)
    _st[i] = 9.81 * (i < 2 ? Y.onde : 1 - Y.onde) / 2; _C[i] = s
    _F[i] = g.hava ? 0 : (i < 2 ? Y.on : Y.ark) * s + (sv > 0 ? Y.sik : Y.ac) * sv + (s > 0.075 ? 200 * (s - 0.075) : 0) }
  if (!g.hava) for (const a of [0, 2]) { const t = Y.demir[a / 2] * (_C[a] - _C[a + 1]); _F[a] += t; _F[a + 1] -= t }
  let Fy = 0, Fp = 0, Fr = 0, top = 0
  for (let i = 0; i < 4; i++) { const f = Math.max(_F[i], -_st[i]), [x, z] = g.tk[i]; Fy += f; Fp += f * z; Fr += f * x // teker yere çekemez, yalnız iter
    c.yuk[i] += (Math.max(0, 1 + 0.5 * f / _st[i]) - c.yuk[i]) * k1(30, h); top += c.yuk[i] * (1 - 0.12 * (c.yuk[i] - 1)) * _st[i] }
  c.tg = kis(top / 9.81, 0.75, 1.04); c.den = kis((c.yuk[0] + c.yuk[1]) / Math.max(0.2, c.yuk[2] + c.yuk[3]), 0.4, 2.2)
  if (g.hava) { Fy = -40 * c.yy - 8 * c.yv; Fp = 30 * c.pitch + 8 * c.pv; Fr = -30 * c.roll - 8 * c.rv; ax = ay = 0 }
  c.yv += Fy * h; c.pv += (-Fp - Y.dal * kis(ax, -22, 20)) / 1.56 * h; c.rv += (Fr + Y.yat * kis(ay, -24, 24)) / 0.35 * h
  c.yy = kis(c.yy + c.yv * h, -0.1, 0.07); c.pitch = kis(c.pitch + c.pv * h, -0.075, 0.075); c.roll = kis(c.roll + c.rv * h, -0.085, 0.085)
  for (let i = 0; i < 4; i++) c.tk[i] = kis(c.td[i] - (c.yy - c.pitch * g.tk[i][1] + c.roll * g.tk[i][0]), -0.09, 0.085)
}
