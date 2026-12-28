// Jolt Physics ile sürüş: motor, vites kutusu, diferansiyel, yaylar ve lastikler Jolt'ta; çarpışma, hasar, zıplama ve konum game.js'te kalır.
// joltSur, lib/surus.js'teki sur ile aynı girdiyi alır ve aynı alanları yazar; Jolt inmediyse ya da araba havadaysa sur çalışır. Denetimi: node tools/surus/dene.mjs jolt. Kapatma: ?kapat=jolt
// Jolt dünyasında yalnız sürülen araba ve düz bir zemin var: yokuş yerçekimini eğer, kaldırım ve kasis tekerin bağlantı yerini kaydırır.
import { sur, baslat, kis, k1, tork } from './surus.js?v=7'

const M = 1500, R = 0.34, KM = 0.32, KOL = 0.22 // kütle, teker yarıçapı, ağırlık merkezinin yerden yüksekliği, lastik kuvvetinin gövdeyi eğme kolu (gerçekte yalpa merkezi; kısa: araba 1,9 g virajda devrilmesin)
const YAY0 = 0.3 // duran arabada yayın boyu
let J, W, istek
export const joltHazir = () => !!W
/* ilk çağrı indirir (yaklaşık 0,9 MB); olmazsa oyun eski sürüşle sürer */
export const joltYukle = (yol = new URL('./jolt/', import.meta.url).href, ek) => istek ??= import(yol + 'jolt.js?v=1').then(m => m.default({ locateFile: f => yol + f + '?v=1', ...ek })).then(j => { J = j; kurDunya() }).catch(e => console.warn('Jolt yüklenemedi, eski sürüş sürüyor', e))

function kurDunya() {
  const s = new J.JoltSettings(), of = new J.ObjectLayerPairFilterTable(2), bp = new J.BroadPhaseLayerInterfaceTable(2, 1), b0 = new J.BroadPhaseLayer(0)
  bp.MapObjectToBroadPhaseLayer(0, b0); bp.MapObjectToBroadPhaseLayer(1, b0) // araba ile zemin kutusu çarpışmaz, tekerler ışınla basar
  of.EnableCollision(0, 1) // aşağıdaki tablo kurulurken okunur, önce gelmeli
  s.mMaxBodies = 8; s.mMaxBodyPairs = 32; s.mMaxContactConstraints = 32; s.mMaxWorkerThreads = 0
  s.mObjectLayerPairFilter = of; s.mBroadPhaseLayerInterface = bp; s.mObjectVsBroadPhaseLayerFilter = new J.ObjectVsBroadPhaseLayerFilterTable(bp, 1, of, 2)
  const ji = new J.JoltInterface(s), ps = ji.GetPhysicsSystem(), bi = ps.GetBodyInterface(); J.destroy(s)
  const zs = new J.BodyCreationSettings(new J.BoxShape(new J.Vec3(500, 1, 500), 0.05), new J.RVec3(0, -1, 0), new J.Quat(0, 0, 0, 1), J.EMotionType_Static, 0)
  bi.AddBody(bi.CreateBody(zs).GetID(), J.EActivation_DontActivate); J.destroy(zs)
  W = { ji, ps, bi, v: new J.Vec3(), w: new J.Vec3(), p: new J.RVec3(), q: new J.Quat(0, 0, 0, 1), g: new J.Vec3(), t: new J.Vec3(), A: null }
}

/* tek araba: tür değişince söküp yenisi kurulur */
function kurAraba(P, g) {
  if (W.A) { const { cons, dinle, govde } = W.A; W.ps.RemoveStepListener(dinle); W.ps.RemoveConstraint(cons); W.bi.RemoveBody(govde.GetID()); W.bi.DestroyBody(govde.GetID()); J.destroy(dinle); J.destroy(W.A.cb); W.A = null }
  const Y = P.yay, zf = g.tk[0][1], zr = g.tk[2][1], lz = zr + (zf - zr) * Y.onde // ağırlık merkezi: öne binen pay kadar önde
  const bs = new J.BodyCreationSettings(new J.BoxShape(new J.Vec3(0.85, 0.25, 2.1), 0.05), new J.RVec3(0, KM, 0), new J.Quat(0, 0, 0, 1), J.EMotionType_Dynamic, 1)
  bs.mOverrideMassProperties = J.EOverrideMassProperties_MassAndInertiaProvided
  const I = new J.Vec3(1.56 * M, 1.5 * M, 0.45 * M), mm = J.Mat44.prototype.sScaleVec3(I); bs.mMassPropertiesOverride.mMass = M; bs.mMassPropertiesOverride.mInertia = mm; J.destroy(I)
  bs.mLinearDamping = bs.mAngularDamping = 0; bs.mAllowSleeping = false
  const govde = W.bi.CreateBody(bs); J.destroy(bs); W.bi.AddBody(govde.GetID(), J.EActivation_Activate)
  const vs = new J.VehicleConstraintSettings(), tek = []; vs.mMaxPitchRollAngle = 0.35
  for (let i = 0; i < 4; i++) {
    const on = i < 2, ws = new J.WheelSettingsWV(), yuk = M * 9.81 * (on ? Y.onde : 1 - Y.onde) / 2, k = (on ? Y.on : Y.ark) * M, S = ws.mSuspensionSpring
    ws.mPosition = new J.Vec3(g.tk[i][0], R + YAY0 - KM, g.tk[i][1] - lz); ws.mEnableSuspensionForcePoint = true; ws.mSuspensionForcePoint = new J.Vec3(g.tk[i][0], -KOL, g.tk[i][1] - lz); /* lastik kuvveti gövdeye buradan girer */ ws.mRadius = R; ws.mWidth = 0.25
    S.mMode = J.ESpringMode_StiffnessAndDamping; S.mStiffness = k; S.mDamping = (Y.sik + Y.ac) / 2 * M
    ws.mSuspensionMinLength = YAY0 - 0.12; ws.mSuspensionMaxLength = YAY0 + 0.1; ws.mSuspensionPreloadLength = yuk / k - 0.1 // düz yolda yay tam YAY0 boyunda durur
    ws.mMaxSteerAngle = on ? 0.62 : 0; ws.mInertia = 0.9; ws.mAngularDamping = 0
    /* tut ve cekis çarpan olarak OnTire'da girer; eğriler yalnız biçim: kayma arttıkça tutuş düşer. İleri yönde sıfır kaymada da 1: 0 olsaydı teker bir adım boşa döner, bir adım tutardı (0-100 3,7 sn) */
    const L = ws.mLongitudinalFriction, T = ws.mLateralFriction; L.Clear(); L.AddPoint(0, 1); L.AddPoint(0.06, 1); L.AddPoint(0.2, 0.92); L.AddPoint(1, 0.85); T.Clear(); T.AddPoint(0, 0); T.AddPoint(4, 1); T.AddPoint(14, 0.92); T.AddPoint(90, 0.85)
    ws.mMaxBrakeTorque = P.fren * M * R * 1.25 * (on ? 0.37 : 0.13); ws.mMaxHandBrakeTorque = on ? 0 : P.fren * M * R; vs.mWheels.push_back(ws); tek.push(ws)
  }
  Y.demir.forEach((d, i) => { const b = new J.VehicleAntiRollBar(); b.mLeftWheel = i * 2; b.mRightWheel = i * 2 + 1; b.mStiffness = d * M / 60; vs.mAntiRollBars.push_back(b); J.destroy(b) })
  const cs = new J.WheeledVehicleControllerSettings(), E = cs.mEngine, T = cs.mTransmission, D = new J.VehicleDifferentialSettings(), N = E.mNormalizedTorque
  const ods = v => P.dev * 2 * Math.PI / 60 * R / v // kesicide v hızını veren toplam oran
  E.mMaxTorque = P.guc * M * R / ods(P.vites[0]); E.mMinRPM = P.ros; E.mMaxRPM = P.dev; E.mInertia = 0.12; E.mAngularDamping = 0.15
  N.Clear(); for (let i = 0; i <= 8; i++) { const d = P.ros + (P.dev - P.ros) * i / 8; N.AddPoint(d / P.dev, tork(P, d)) }
  T.mMode = J.ETransmissionMode_Auto; T.mGearRatios.clear(); for (const v of P.vites) T.mGearRatios.push_back(ods(v)); T.mReverseGearRatios.clear(); T.mReverseGearRatios.push_back(-ods(P.vites[0] * 0.8)); T.mSwitchTime = P.gecis * 0.6; T.mClutchReleaseTime = 0.06; T.mSwitchLatency = 0.1; T.mClutchStrength = 40
  D.mLeftWheel = 2; D.mRightWheel = 3; D.mDifferentialRatio = 1; D.mLimitedSlipRatio = 1.4; cs.mDifferentials.push_back(D); J.destroy(D); vs.mController = cs
  const cons = new J.VehicleConstraint(govde, vs); J.destroy(vs)
  const ts = new J.VehicleCollisionTesterRay(1); cons.SetVehicleCollisionTester(ts)
  const kon = J.castObject(cons.GetController(), J.WheeledVehicleController), dinle = new J.VehicleConstraintStepListener(cons); W.ps.AddConstraint(cons); W.ps.AddStepListener(dinle)
  const A = { P, govde, id: govde.GetID(), cons, kon, dinle, tek, lz, tk: g.tk.map(t => [...t]), E: kon.GetEngine(), T: kon.GetTransmission(), maxT: P.guc * M * R / ods(P.vites[0]), boyu: [1, 1, 1, 1], yani: [1, 1, 1, 1], son: {} }
  /* lastiğin aktardığı en büyük itme = yük × tutuş; ileri ve yan paylar ayrı çarpanla */
  A.cb = new J.VehicleConstraintCallbacksJS(); A.cb.GetCombinedFriction = (i, yon, f) => f * (yon === J.ETireFrictionDirection_Longitudinal ? A.boyu[i] : A.yani[i]); A.cb.OnPreStepCallback = A.cb.OnPostCollideCallback = A.cb.OnPostStepCallback = () => {}; A.cb.SetVehicleConstraint(cons)
  return W.A = A
}

const _q = [0, 0, 0, 1], carp = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
const don = r => [0, Math.sin(r / 2), 0, Math.cos(r / 2)]
const TAKIP = ['v', 'kx', 'kz', 'yr', 'yv', 'pv', 'rv']

/* oyunun son adımdan beri değiştirdiği hız ve yönü (duvar, araba çarpması, rampa) Jolt'a geçirir; gövde hep ortada tutulur, konumu oyun ilerletir */
function esitle(c, A) {
  const { bi, v, w, p, q } = W, g = A.govde, s = A.son, d = c.yaw - s.yaw
  const r = g.GetRotation(), Q = A.yeni ? don(c.yaw) : d ? carp(don(d), [r.GetX(), r.GetY(), r.GetZ(), r.GetW()]) : null, y = A.yeni ? KM : g.GetPosition().GetY()
  if (Q) q.Set(...Q); else q.Set(r.GetX(), r.GetY(), r.GetZ(), r.GetW())
  p.Set(0, y, 0); bi.SetPositionAndRotation(A.id, p, q, J.EActivation_Activate)
  if (d || A.yeni || TAKIP.some(k => c[k] !== s[k])) {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw)
    v.Set(fx * c.v + c.kx, c.yv, fz * c.v + c.kz); g.SetLinearVelocity(v)
    w.Set(fz * c.pv + fx * c.rv, c.yr, -fx * c.pv + fz * c.rv); g.SetAngularVelocity(w)
    if (A.yeni || Math.abs(c.v - s.v) > 0.5) for (let i = 0; i < 4; i++) A.cons.GetWheel(i).SetAngularVelocity(c.v / R) // çarpınca tekerler de yavaşlar
  }
  A.yeni = 0
}

export function joltSur(c, g, P, dt) {
  if (!W || g.hava || dt <= 0) { if (W?.A) W.A.c = null; c.kayT = undefined; return sur(c, g, P, dt) }
  baslat(c, P)
  let A = W.A
  if (!A || A.P !== P || A.tk.some((t, i) => t[0] !== g.tk[i][0] || t[1] !== g.tk[i][1])) A = kurAraba(P, g)
  if (A.c !== c) { A.c = c; A.yeni = 1; A.son.yaw = c.yaw; A.T.Set(c.vt || 1, 1); A.E.SetCurrentRPM(c.dev = Math.max(c.dev, Math.min(1, Math.abs(c.v) / P.vites[Math.max(0, c.vt - 1)]) * P.dev)) }
  esitle(c, A)
  const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, o = { vites: 0, ax: 0, ay: 0 }
  for (let i = 0; i < n; i++) adim(c, g, P, A, h, o, n)
  if (Math.hypot(c.kx, c.kz) < 0.03) c.kx = c.kz = 0
  const s = A.son; for (const k of TAKIP) s[k] = c[k]; s.yaw = c.yaw
  return o
}

function adim(c, g, P, A, h, o, n) {
  const Y = P.yay, { gaz } = g, v0 = c.v, fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), u = c.kx * fz - c.kz * fx, S = Math.hypot(v0, u), G = A.govde, { t } = W
  const sol = 1 + (P.solla - 1) * kis((S - 28) / 10, 0, 1), tut = P.tut * (0.7 + 0.3 * sol) * g.tut * (1 + P.dar * kis((30 - S) / 16, 0, 1)) * (1 + 0.55 * Math.min(1.4, S / P.hiz) ** 2)
  const rv = kis(v0 / g.vmax, 0, 1), kuv = (x, z) => { t.Set(x * M, 0, z * M); G.AddForce(t) }

  // ---- pedallar ----
  const patinaj = g.hb && gaz > 0 && S < 5, icer = Math.abs(g.dir) > Math.abs(c.stf) && g.dir * c.stf >= 0
  c.stf += (g.dir - c.stf) * k1((icer ? 10 : 12) * P.don * sol / (1 + S * (icer ? 0.03 : 0.015)), h)
  c.fb = gaz < 0 && v0 > 0.4 ? Math.min(1, c.fb + h / 0.12) : 0
  let ileri = 0, fren = 0
  if (gaz > 0) { if (v0 < -0.3) fren = 0.8 * gaz; else ileri = gaz * (1 - rv ** 8) }
  else if (gaz < 0) { if (v0 > 0.4) fren = 0.8 * (1 + 0.25 * rv * rv) * c.fb * -gaz; else ileri = 0.5 * gaz * kis(9.5 + v0, 0, 1) }
  const vi = Math.max(0, A.T.GetCurrentGear() - 1), cek = P.cekis * (0.5 + 0.5 * g.guc) * (1 + 0.3 * rv), boyOran = (P.vites[0] / P.vites[vi]) ** 0.8, guc = g.guc * (g.nos ? 1.45 : 1) * (c.kd ? 0.78 : 1)
  A.E.mMaxTorque = A.maxT * guc * (P.vites[vi] / P.vites[0]) ** 0.2 / g.vk
  if (ileri > 0 && !patinaj && !c.kd) ileri *= Math.min(1, 1.1 * cek / (P.guc * guc * tork(P, A.E.GetCurrentRPM()) * boyOran)) // çekiş denetimi: tekerler boşa dönmesin
  A.E.mAngularDamping = gaz ? 0.15 : 2.5 // gaz kesilince devir düşer
  A.T.mClutchStrength = gaz || S > 3 ? 40 : 0 // dururken debriyaj basılı: rölanti arabayı yürütmesin
  if (patinaj) { fren = 1; if (A.E.GetCurrentRPM() > 0.85 * P.dev) ileri = 0 }
  for (let i = 2; i < 4; i++) { const b = P.fren * M * R * 1.25 * (patinaj ? 0 : 0.13); A.tek[i].mMaxBrakeTorque = b } // yerinde patinaj: yalnız ön frenler tutar
  { const T = A.T, vt = T.GetCurrentGear(), boy = i => P.vites[i - 1]; T.mShiftUpRPM = P.dev * (c.kd ? 0.99 : 0.6 + 0.37 * Math.max(0, gaz)); T.mShiftDownRPM = vt > 1 ? P.dev * (gaz > 0.5 ? 0.8 : 0.5) * boy(vt - 1) / boy(vt) : P.ros * 0.5 }
  if (g.nos && gaz > 0) kuv(fx * 2.6 * gaz * (1 - rv ** 8), fz * 2.6 * gaz * (1 - rv ** 8))
  if (!gaz || v0 > g.vmax) { const d = kis(v0 / h, -1, 1) * (0.4 + 0.0009 * v0 * v0 + 1.3 * Math.min(1, c.dev / P.dev) * Math.min(1, S / 3) + (v0 > g.vmax ? 4 : 0)); kuv(-fx * d, -fz * d) } // yuvarlanma, hava, motor freni
  t.Set(fx * g.egim, -9.81, fz * g.egim); W.ps.SetGravity(t)

  // ---- direksiyon, drift, lastik ----
  if (g.hb && v0 > 3 && S > 7 && Math.abs(g.dir) > 0.25 && (!c.kd || g.dir * c.kdy < -0.6 && c.kda * c.kdy < 0.08)) { c.kd = 1; c.kdy = Math.sign(g.dir) }
  c.sl = g.hb ? 1 : Math.max(0, c.sl - h / 1.1)
  if (c.kd && (S < 4 || v0 < 0.5)) c.kd = 0
  let teker, yan = tut / 9.81, itA = 1.25 * cek / (9.81 * (1 - Y.onde + P.cekis * KOL / 30))
  if (c.kd) { // sürüş yardımı: açıyı sur'daki hedefte tutan dönme momenti; yolu lastikler çizer
    const y = c.kdy, s = c.stf * y, a = Math.atan2(-u * y, Math.max(v0, 0.1)), hf = kis((S - 4) / 6, 0, 1) * (1 - 0.4 * kis((S - 22) / 30, 0, 1))
    const aT = hf * P.kay * (g.hb ? 0.24 + 0.42 * s : gaz > 0 ? (0.05 + (s > 0 ? 0.55 : 0.25) * s) * (0.45 + 0.55 * gaz) * c.sl : 0)
    const pay = g.hb ? 0.72 : 0.64 + 0.32 * s, w = tut * pay * kis(a / 0.2, -1, 1) / Math.max(S, 4)
    yan *= pay; itA *= g.hb ? 0.85 : 0.6; teker = kis(-a * y * 0.55 + c.stf * 0.1, -0.6, 0.6)
    t.Set(0, (kis(w * y + (aT - a) * y * (g.hb ? 6 : 5) / (1 + 0.012 * S), -2.7, 2.7) - c.yr) * 13 * 1.5 * M, 0); G.AddTorque(t)
    if (!g.hb && a < 0.1 && aT < 0.16) c.kd = 0
  } else {
    const w = Math.min(Math.tan(0.62 * Math.abs(c.stf)), g.wb * tut * 0.97 * Math.abs(c.stf) / Math.max(v0 * v0, 1))
    teker = Math.sign(c.stf) * Math.atan(w) + (g.cek || 0) * Math.min(1, S / 8)
  }
  const frT = P.fren * 1.5 / 9.81; A.boyu[0] = A.boyu[1] = frT; A.boyu[2] = A.boyu[3] = patinaj ? 0.25 : fren ? frT : itA; A.yani.fill(yan)
  A.kon.SetDriverInput(ileri, -kis(teker / 0.62, -1, 1), kis(fren, 0, 1), g.hb && !patinaj && !(c.kd && gaz > 0) ? 0.35 : 0) // Jolt'ta sağ artı

  // ---- tekerin altındaki kaldırım ve yolun pürüzü ----
  const pr = 0.0022 * Math.min(1, S / 25)
  for (let i = 0; i < 4; i++) { const hedef = g.yer[i] + pr * Math.sin(c.yol * 1.9 + i * 2.1) * Math.sin(c.yol * 0.43 + i * 1.3); c.td[i] += (hedef - c.td[i]) * k1(26, h); t.Set(A.tk[i][0], R + YAY0 - KM - c.td[i], A.tk[i][1] - A.lz); A.tek[i].mPosition = t }

  W.ji.Step(h, 1)

  // ---- sonuç ----
  const q = G.GetRotation(), x = q.GetX(), y = q.GetY(), z = q.GetZ(), w = q.GetW(), m13 = 2 * (x * z + w * y), m33 = 1 - 2 * (x * x + y * y), m23 = 2 * (y * z - w * x), m21 = 2 * (x * y + w * z), m22 = 1 - 2 * (x * x + z * z)
  const yaw = Math.atan2(m13, m33); c.yaw += Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw))
  const Fx = Math.sin(c.yaw), Fz = Math.cos(c.yaw), V = G.GetLinearVelocity(), Vx = V.GetX(), Vy = V.GetY(), Vz = V.GetZ(), O = G.GetAngularVelocity(), ox = O.GetX(), oy = O.GetY(), oz = O.GetZ()
  c.v = Vx * Fx + Vz * Fz; c.kx = Vx - Fx * c.v; c.kz = Vz - Fz * c.v; c.yr = oy; c.yv = Vy; c.pv = ox * Fz - oz * Fx; c.rv = ox * Fx + oz * Fz
  const u1 = c.kx * Fz - c.kz * Fx; c.kda = c.kd ? Math.atan2(-u1 * c.kdy, Math.max(c.v, 0.1)) * c.kdy : c.v > 3 ? -Math.atan2(u1 - c.yr * (A.lz - A.tk[2][1]), c.v) : 0
  c.kayT = Math.abs(u1 - c.yr * (A.lz - A.tk[2][1])) // arka tekerin yan hızı: ağırlık merkezi virajda kaymadan da yana gider
  c.pitch = kis(Math.asin(kis(-m23, -1, 1)), -0.075, 0.075); c.roll = kis(Math.atan2(m21, m22), -0.085, 0.085); c.yy = kis(G.GetPosition().GetY() - KM, -0.1, 0.07)
  o.ax += (c.v - v0) / h / n; o.ay += c.yr * c.v / n
  c.yol += S * h; const td = c.kd ? kis(-c.kda * 0.9 + c.stf * 0.12, -0.6, 0.6) : c.stf * 0.58 / (1 + S * 0.03); c.steer += (td - c.steer) * k1(14, h) // görünen teker
  for (let i = 0; i < 4; i++) { const T = A.cons.GetWheel(i); c.yuk[i] += (T.GetSuspensionLambda() / h / (M * 9.81 * (i < 2 ? Y.onde : 1 - Y.onde) / 2) - c.yuk[i]) * k1(30, h); c.tk[i] = kis(c.td[i] - (c.yy - c.pitch * g.tk[i][1] + c.roll * g.tk[i][0]), -0.09, 0.085) }
  c.tg = kis((c.yuk[0] + c.yuk[1]) * Y.onde / 2 + (c.yuk[2] + c.yuk[3]) * (1 - Y.onde) / 2, 0.75, 1.04); c.den = kis((c.yuk[0] + c.yuk[1]) / Math.max(0.2, c.yuk[2] + c.yuk[3]), 0.4, 2.2)
  const vt = A.T.GetCurrentGear() || c.vt; c.dev = Math.max(A.E.GetCurrentRPM(), vt < 2 ? P.ros + Math.abs(gaz) * 0.34 * P.dev : 0) /* kalkışta debriyaj kaçırır: motor bağırır */; c.vs = A.T.IsSwitchingGear() || A.T.GetClutchFriction() < 0.99 && gaz ? 0.05 : 0; if (vt !== c.vt) { c.vy = Math.sign(vt - c.vt); o.vites = vt < 0 ? -2 : Math.sign(vt - c.vt); c.vt = vt }
}
