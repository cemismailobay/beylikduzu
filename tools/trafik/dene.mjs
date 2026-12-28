// Trafik arabasının insana freni (oyun açılmaz, ~1 sn): node tools/trafik/dene.mjs
import { insanaYol, yayaFren } from '../../lib/trafik.js'
let kotu = 0; const ol = (ad, x, a, b) => { const iyi = x >= a && x <= b; if (!iyi) kotu++; console.log(iyi ? 'ok  ' : 'HATA', ad, +x.toFixed(2), `(${a}..${b})`) }
/* araba +z'ye v0 ile gider; insan(t) → { x, z, hx, hz }; dönüş: duruş süresi, en sert fren, en küçük boşluk */
const sur = (fps, v0, insan, sn = 14, asfalt = true) => { const dt = 1 / fps, c = { x: 0, z: 0, v: v0 }; let fren = 0, bos = 99, ilk = -1, dur = -1, enAz = v0, artis = 0, ea = 0
  for (let t = 0; t < sn; t += dt) { const o = insan(t), d = insanaYol(c, 0, 1, o, 2.2, () => asfalt), e = c.v; c.v = Math.max(0, c.v + Math.min(3 * dt, Math.min(v0, yayaFren(c, d, dt)) - c.v)); c.z += c.v * dt
    const a = (e - c.v) / dt; if (t > 0.1 || a) { artis = Math.max(artis, a - ea); ea = a } fren = Math.max(fren, a); if (Math.abs(o.x) < 1.35) bos = Math.min(bos, o.z - c.z - 2.2); if (a > 0.5 && ilk < 0) ilk = t; if (c.v < 0.1 && dur < 0) dur = t; enAz = Math.min(enAz, c.v) }
  return { fren, bos, sure: dur - ilk, dur, enAz, son: c.v, artis } }
const dik = z => () => ({ x: 0, z, hx: 0, hz: 0 })
for (const fps of [20, 60]) { console.log('---', fps, 'FPS')
  for (const v of [10, 14]) { const r = sur(fps, v, dik(45)); ol(`${v} m/s, uzakta duran insan: fren`, r.fren, 1.8, 3.4); ol('   duruş süresi', r.sure, v / 3.2, 9); ol('   kalan boşluk', r.bos, 1.7, 2.4) }
  let r = sur(fps, 10, dik(2.2 + 12)); ol('12 m önüne birden çıkan: fren', r.fren, 4, 6.5); ol('   boşluk', r.bos, 1, 2.4); ol('   duruş süresi', r.sure, 1.6, 6)
  r = sur(fps, 10, dik(2.2 + 7)); ol('7 m önüne birden çıkan: fren', r.fren, 5, 9); ol('   çarpmaz', r.bos, 0.3, 2.4)
  r = sur(fps, 10, t => ({ x: -7 + 1.8 * t, z: 30, hx: 1.8, hz: 0 })); ol('karşıya geçen yaya: yavaşlar', r.enAz, 0, 7); ol('   boşluk', r.bos, 1.5, 40); ol('   geçince yine hızlanır', r.son, 9.9, 10)
  r = sur(fps, 10, t => ({ x: 3.5, z: 60 - 1.4 * t, hx: 0, hz: -1.4 }), 8, false); ol('kaldırımda yürüyen: yavaşlamaz', r.enAz, 10, 10)
  r = sur(fps, 10, t => ({ x: 3 + 1.4 * t, z: 25, hx: 1.4, hz: 0 }), 3); ol('yoldan çıkan: yavaşlamaz', r.enAz, 10, 10) }
console.log(kotu ? kotu + ' HATA' : 'hepsi tamam'); process.exit(kotu ? 1 : 0)
