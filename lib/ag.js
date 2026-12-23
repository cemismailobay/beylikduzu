// Uzaktaki oyuncu ve arabanın akıcı hareketi. Zaman ms (gönderenin saati), hız m/s, açı radyan.
// Kaynağın saati bizimkine en hızlı gelen paketle bağlanır; paket gecikse de hangi ana ait olduğu bilinir.
export function saat(S, T, now) {
  const f = now - T
  if (S.f === undefined || f - S.f > 1500 || S.f - f > 1500) { S.f = S.g = f; S.t = now } // ilk paket ya da telefon uykudan döndü
  if (now - S.t > 4000) { S.f = S.g; S.g = f; S.t = now } // en iyi değer 4-8 sn'de bir tazelenir: bağlantı yavaşlarsa uyum sağlar
  S.g = Math.min(S.g, f); S.f = Math.min(S.f, f)
  return T + S.f
}
// m: { x, z, yaw, t (bizim saatimizle ait olduğu an), vx, vz, w }. Eski paketi çağıran T ile eler. Dönüş: false = aynı örnek yeniden geldi, 'yeni' = ilk örnek ya da ışınlanma
export function ornek(o, m, now) {
  const a = o.ag
  if (a && m.t <= a.t + 5 && m.x === a.x && m.z === a.z) return false // odayı kuran, yenisi gelmeyen oyuncuyu aynen tekrarlar
  const dt = a ? Math.max(0, m.t - a.t) / 1000 : 0
  let { vx, vz, w } = m
  if (vx === undefined) { if (a && dt <= .02) { vx = a.vx; vz = a.vz } else { const k = a && dt < .5 ? 1 / dt : 0; vx = k && (m.x - a.x) * k; vz = k && (m.z - a.z) * k } w = 0 } // hız gönderilmediyse iki örnekten
  const p = a && tahmin(a, now), n = { x: m.x, z: m.z, yaw: m.yaw ?? 0, t: m.t, vx, vz, w: w || 0, ex: 0, ez: 0, ey: 0, er: 99, son: now }
  o.ag = n
  if (!a || dt > 2 || (m.x - a.x) ** 2 + (m.z - a.z) ** 2 > (8 + 95 * dt) ** 2) return 'yeni'
  const v = Math.hypot(vx, vz), q = tahmin(n, now) // ekrandaki yerle yeni tahmin arasındaki fark bir anda değil, eriyerek kapanır
  n.ex = p.x - q.x; n.ez = p.z - q.z; n.ey = Math.atan2(Math.sin(p.yaw - q.yaw), Math.cos(p.yaw - q.yaw))
  if (n.ex * n.ex + n.ez * n.ez > 400) return n.ex = n.ez = n.ey = 0, 'yeni'
  n.er = v > 5 ? Math.max(1.2, .5 * v / Math.hypot(n.ex, n.ez, .01)) : 7 // gönderen takılıp geride kaldıysa araba geri çekilmez, yavaşlayarak yerini bulur
  return true
}
// Şu anki yer: son örnekten hız ve dönüşle ileri. Paket kesilirse 0,3 sn sonra yavaşlayarak durur, geri gitmez
export function tahmin(a, now, er = 7) {
  let s = Math.max(-.05, (now - a.t) / 1000)
  if (s > .3) s = .3 + .3 * (1 - Math.exp((.3 - s) / .3))
  const h = a.w * s / 2, c = Math.cos(h), n = Math.sin(h), k = Math.exp(-Math.min(er, a.er) * Math.max(0, now - a.son) / 1000)
  return { x: a.x + (a.vx * c + a.vz * n) * s + a.ex * k, z: a.z + (a.vz * c - a.vx * n) * s + a.ez * k, yaw: a.yaw + a.w * s + a.ey * k }
}
