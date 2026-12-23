// lib/ag.js sınavı (1 sn, oyunsuz): kıvrılan, frenleyen, 250 km/sa'ya çıkan yarış arabası; gecikmeli, sırası karışan, kayıplı ağda eski ve yeni hesap
import assert from 'node:assert/strict'
import { saat, ornek, tahmin } from '../../lib/ag.js'
import { track, lead } from '../../lib/simulation.js'
let tohum = 7; const rnd = () => (tohum = (tohum * 48271) % 2147483647) / 2147483647
// gerçek yol: hız 0-70 m/s dalgalanır, sert fren, dönüş hızı ±0,6
const YOL = []; { let x = 0, z = 0, yaw = 0, v = 0; for (let t = 0; t < 40000; t += 5) { const f = t % 13000, hed = f < 9000 ? 70 : 12, a = hed > v ? 9 : -14; v += Math.max(-14, Math.min(9, (hed - v) * 4)) * .005; const w = v > 3 ? .6 * Math.sin(t / 1700) * Math.min(1, 25 / v) : 0; yaw += w * .005; x += Math.sin(yaw) * v * .005; z += Math.cos(yaw) * v * .005; YOL.push({ x, z, yaw, v, w }) } }
// gönderen 5 sn'de bir 250 ms takılır: araba o sürede yalnız 50 ms ilerler
const TAKIL = process.argv[2] === 'takil'; if (TAKIL) { const Q = []; let i = 0; for (let t = 0; t < 40000; t += 5) { Q.push(YOL[i]); if (t % 5000 >= 250 || t % 5000 < 50) i++ } YOL.length = 0; YOL.push(...Q) }
const ger = t => YOL[Math.max(0, Math.min(YOL.length - 1, Math.round(t / 5)))]
function kos(ag, fps, yeniMi) {
  tohum = 7; const P = []; for (let t = 0; t < 39000; t += 80 + rnd() * 17) { if (TAKIL && t % 5000 >= 50 && t % 5000 < 250) continue; const s = ger(t); P.push({ g: t + ag.gec + rnd() * ag.oyn + (rnd() < ag.kayip ? ag.rto : 0), T: t + 5e6, s }) } P.sort((a, b) => a.g - b.g)
  const c = { x: 0, z: 0, yaw: 0 }, S = {}, r = { n: 0, geri: 0, donma: 0, sicrama: 0, tit: 0, sap: [] }; let i = 0, vo = null
  for (let now = 300, d = 1000 / fps; now < 38000; now += d) { const ox = c.x, oz = c.z
    for (; i < P.length && P[i].g <= now; i++) { const { T, s, g } = P[i]
      if (yeniMi) { if (T <= (S.son ?? 0)) continue; S.son = T; ornek(c, { x: s.x, z: s.z, yaw: s.yaw, t: saat(S, T, g), vx: Math.sin(s.yaw) * s.v, vz: Math.cos(s.yaw) * s.v, w: s.w }, now) }
      else { if (track(c, s.x, s.z, g)) { c.x = s.x; c.z = s.z; c.yaw = s.yaw } c.tx = s.x; c.tz = s.z; c.tyaw = s.yaw } }
    if (yeniMi) { if (c.ag) Object.assign(c, tahmin(c.ag, now)) } else if (c.tx !== undefined) { const k = 1 - Math.exp(-d / 1000 * 16), a = lead(c.motion, now); c.x += (c.tx + c.motion.vx * a - c.x) * k; c.z += (c.tz + c.motion.vz * a - c.z) * k; c.yaw += Math.atan2(Math.sin(c.tyaw - c.yaw), Math.cos(c.tyaw - c.yaw)) * k }
    const q = ger(now); if (now < 1500 || q.v < 10) { vo = null; continue } const fx = Math.sin(q.yaw), fz = Math.cos(q.yaw), v = ((c.x - ox) * fx + (c.z - oz) * fz) / d * 1000
    r.n++; if (v < -.5) r.geri++; else if (v < q.v * .2) r.donma++; if (v > q.v * 2) r.sicrama++; if (vo != null) r.tit += Math.abs(v - vo) / q.v; vo = v; r.sap.push(Math.hypot(q.x - c.x, q.z - c.z)) }
  r.sap.sort((a, b) => a - b); return { kare: r.n, geri: r.geri, donma: r.donma, sicrama: r.sicrama, titreme: +(r.tit / r.n).toFixed(3), 'sapma orta': +r.sap[r.sap.length >> 1].toFixed(1), 'sapma %98': +r.sap[Math.floor(r.sap.length * .98)].toFixed(1) } }
const AG = { 'iyi (wifi)': { gec: 20, oyn: 10, kayip: 0, rto: 0 }, 'orta (4.5G)': { gec: 40, oyn: 30, kayip: .02, rto: 180 }, 'kötü (4.5G)': { gec: 60, oyn: 90, kayip: .06, rto: 200 } }, T = {}
for (const ad in AG) for (const y of [0, 1]) { const r = T[ad + (y ? ' YENİ' : ' eski')] = kos(AG[ad], 60, y); if (y && !TAKIL) { assert.equal(r.geri, 0, ad); assert(r.donma <= 2, ad + ' donma'); assert(r.titreme < .06, ad + ' titreme') } } console.table(T)
// eski paket yenisini ezmez; 1,5 sn uykudan dönüş saati bozmaz; ışınlanma bildirilir; paket kesilince geri gitmez
{ const o = {}; assert.equal(ornek(o, { x: 0, z: 0, t: 0, vx: 0, vz: 50, w: 0 }, 50), 'yeni'); assert.equal(ornek(o, { x: 0, z: 4, t: 80, vx: 0, vz: 50, w: 0 }, 130), true); assert.equal(ornek(o, { x: 0, z: 4, t: 81, vx: 0, vz: 50, w: 0 }, 140), false); let z = -1; for (let n = 140; n < 5000; n += 16) { const q = tahmin(o.ag, n); assert(q.z >= z - 1e-9); z = q.z } assert(z < 40); assert.equal(ornek(o, { x: 500, z: 0, t: 160, vx: 0, vz: 0, w: 0 }, 5000), 'yeni')
  const S = {}; saat(S, 1000, 5000); assert.equal(saat(S, 2000, 6030), 6000); assert.equal(saat(S, 2100, 60000), 60000) }
console.log('TEMİZ')
