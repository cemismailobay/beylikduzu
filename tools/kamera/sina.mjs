// Takip kamerasının sınavı (oyun açılmaz, ~1 sn): node tools/kamera/sina.mjs
import { sur } from '../../lib/surus.js'
import { SURUS } from '../../lib/araclar.js'
import { takip, yeni, AYAR } from '../../lib/kamera.js'
const D = 180 / Math.PI, TK = [[0.8, 1.51], [-0.8, 1.51], [0.8, -1.55], [-0.8, -1.55]], sar = a => Math.atan2(Math.sin(a), Math.cos(a))
let kotu = 0; const ol = (ad, x, a, b, br = '') => { const iyi = x >= a && x <= b; if (!iyi) kotu++; console.log(iyi ? 'ok  ' : 'HATA', ad, +x.toFixed(3) + br, `(${a}..${b})`) }
/* sn boyunca sürer; g(t) girdileri: gaz, dir, hb, elle (son dokunuş), don (oyuncunun çevirdiği açı), bos, y, yok */
function kos(sn, g, { fps = 60, v = 0, P = SURUS.m3, yaw0 = Math.PI } = {}) { const dt = 1 / fps, c = { v, vt: 2, kx: 0, kz: 0, yaw: 0 }, K = yeni(), L = []; let yaw = yaw0, eg = -0.15
  for (let i = 0; i < sn * fps; i++) { const t = i * dt, q = { gaz: 0, dir: 0, hb: false, elle: 99, bos: 9, y: 0, yok: 0, ...g(t) }, o = sur(c, { ...q, nos: false, hava: false, vk: 1, guc: 1, tut: 1, egim: 0, wb: 2.8, tk: TK, yer: [0, 0, 0, 0], vmax: P.hiz, arka: P.arka }, P, dt); yaw += q.don || 0
    takip(K, { c, yaw: c.yaw, v: c.v, kda: c.kda, bakYaw: yaw, bakEg: eg, elle: q.elle, ic: !!q.ic, y: q.y, yok: q.yok, ay: o.ay, geri: 0.02 * o.ax, uzak: 5.2, bos: q.bos, hava: false, tut: false }, dt); yaw = K.yaw.x; eg = K.eg.x
    L.push({ t, yaw, eg, bak: K.bak.x, d: K.d, y: K.y.x, yok: K.yok.x, yat: K.yat.x, sap: sar(c.yaw + Math.PI - yaw) * D, ben: sar(c.yaw + Math.PI - yaw - K.bak.x) * D, yr: c.yr, cy: c.yaw, kd: c.kd }) } return L }
const enb = (L, f) => L.reduce((m, q) => Math.max(m, Math.abs(f(q))), 0), ivme = (L, fps) => enb(L.slice(2).map((q, i) => (q.yaw + q.bak - 2 * (L[i + 1].yaw + L[i + 1].bak) + L[i].yaw + L[i].bak) * fps * fps * D), x => x)
for (const fps of [30, 60]) { console.log('---', fps, 'FPS'); const O = { fps, v: 20 }
  let L = kos(6, t => ({ gaz: 0.3, dir: t > 1 && t < 2.5 ? 1 : 0 }), O)
  ol('virajda kasanın yanı görünür', enb(L, q => q.sap), 5, 25, '°'); ol('   sonra arkaya oturur', Math.abs(L.at(-1).sap), 0, 0.5, '°'); ol('   dönüş ivmesi yumuşak', ivme(L, fps), 50, 600, ' °/sn²')
  L = kos(5, () => ({ gaz: 0.35, dir: 0.5 }), O); ol('uzun virajda bakış içeriye', -L.at(-1).ben * Math.sign(L.at(-1).yr), 1, 12, '°')
  L = kos(4, t => ({ gaz: 1, dir: 1, hb: t > 0.5 && t < 2 }), O); ol('drift: kamera savrulmaz', enb(L, q => q.sap), 10, 60, '°'); ol('   ivme', ivme(L, fps), 50, 900, ' °/sn²')
  L = kos(5, t => ({ gaz: 0.3, elle: t < 1 ? 0 : t - 1, don: t < 1 ? 1.5 / fps : 0 }), O); const b = L.find(q => q.t >= 1).yaw; ol('bırakınca bekler', Math.abs(L.find(q => q.t >= 1 + AYAR.bekle - 0.05).yaw - b) * D, 0, 0.5, '°'); ol('   sonra arkaya döner', Math.abs(L.at(-1).sap), 0, 2, '°'); ol('   ani başlamaz', ivme(L.filter(q => q.t > 1.1), fps), 5, 900, ' °/sn²')
  L = kos(3, () => ({}), { fps, yaw0: 1 }); ol('duran arabada kamera oynamaz', enb(L, q => q.yaw - 1), 0, 1e-6)
  L = kos(4, t => ({ gaz: 0.3, bos: t > 1 && t < 1.5 ? 2.5 : 9 }), O); ol('duvar: 0,15 sn sonra içeride', L.find(q => q.t >= 1.15).d, 2.4, 2.75, ' m'); ol('   ağır açılır (0,2 sn sonra)', L.find(q => q.t >= 1.7).d, 3, 4.5, ' m'); ol('   geri gelir', L.at(-1).d, 5.1, 5.3, ' m')
  L = kos(3, t => ({ gaz: 0.3, y: t > 1 ? 0.12 : 0 }), O); ol('kaldırım: tek karede en çok', 100 * enb(L.slice(1).map((q, i) => q.y - L[i].y), x => x), 0, fps === 60 ? 1 : 2, ' cm'); L = kos(3, t => ({ gaz: 0.3, y: t * 2 }), O); ol('   rampada geride kalmaz', 6 - L.at(-1).y, 0, 0.25, ' m')
  L = kos(4, t => ({ gaz: 0.3, yok: t > 1 ? 0.12 : 0 }), O); ol('yokuş: ani dönmez', enb(L.slice(1).map((q, i) => (q.yok - L[i].yok) * fps * D), x => x), 1, 12, ' °/sn'); }
{ const S = t => ({ gaz: 0.5, dir: Math.sin(t * 1.5) }), a = kos(6, S, { fps: 30, v: 20 }), b = kos(6, S, { fps: 120, v: 20 }); let f = 0; for (const q of a) { const r = b[Math.min(b.length - 1, Math.round((q.t + 1 / 30) * 120) - 1)]; f = Math.max(f, Math.abs(q.sap - r.sap)) } ol('30 ile 120 FPS aynı his (açı farkı)', f, 0, 3, '°') }
{ let n = 0; const K = yeni(), c = {}; for (let i = 0; i < 20000; i++) { const r = Math.random; takip(K, { c: r() < 0.01 ? {} : c, yaw: r() * 99, v: r() * 90 - 20, kda: r() * 6 - 3, bakYaw: r() * 99, bakEg: r() - 0.5, elle: r() * 3, ic: r() < 0.5, y: r() * 20, yok: r() - 0.5, ay: r() * 60 - 30, geri: r(), uzak: 5, bos: r() * 9, hava: r() < 0.1, tut: r() < 0.1 }, r() < 0.05 ? 0 : r() * 0.05); if (![K.yaw.x, K.eg.x, K.bak.x, K.d, K.y.x, K.yok.x, K.yat.x].every(Number.isFinite) || K.d > 7) n++ } ol('rastgele: bozuk sayı', n, 0, 0) }
console.log(kotu ? kotu + ' HATA' : 'hepsi tamam'); process.exit(kotu ? 1 : 0)
