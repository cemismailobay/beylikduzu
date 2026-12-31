// Araba takip kamerası: arabanın arkasından yumuşak gelir. Oyuncu fareye ya da ekrana dokununca karışmaz, bırakınca yumuşakça arkaya döner.
// Saf hesap (three.js yok): yerleştirme game.js updateCamera'da. Denetimi: node tools/kamera/sina.mjs
const PI = Math.PI, sar = a => a - 2 * PI * Math.round(a / (2 * PI)), kis = (x, a, b) => Math.max(a, Math.min(b, x)), gec = (x, a, b) => { x = kis((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) }

/** hedefe salınmadan oturan yay: konum ve hız sürekli, kare süresinden bağımsız. s = { x, v } */
export function yay(s, hedef, w, dt) { const d = s.x - hedef, t = (s.v + w * d) * dt, e = Math.exp(-w * dt); s.x = hedef + (d + t) * e; s.v = (s.v - w * t) * e; return s.x }

/* don: arkaya dönme çabukluğu · geride: virajda kameranın arabadan geri kaldığı süre (sn), kasanın yanı görünür · ileri: bakışın virajın içine girdiği süre (sn), gidilen yol görünür · egim: dinlenme bakışı (rad) */
export const AYAR = { don: 4.2, geride: 0.1, ileri: 0.22, enIleri: 0.2, bekle: 0.7, egim: -0.17, yokus: 0.7, yat: 0.0014 }
export const yeni = () => ({ c: null, yaw: { x: 0, v: 0 }, eg: { x: 0, v: 0 }, bak: { x: 0, v: 0 }, yok: { x: 0, v: 0 }, y: { x: 0, v: 0 }, g: { x: 0, v: 0 }, yat: { x: 0, v: 0 }, yr: { x: 0, v: 0 }, d: 9, y0: 0 })

/** bir kare. g: { c araba (değişince baştan başlar), yaw burun, v hız, kda kayma açısı, bakYaw + bakEg oyuncunun kamerası, elle son dokunuştan beri sn (parmak ekrandayken 0), ic birinci şahıs, y zemin yüksekliği, yok yokuş açısı (yukarı artı), geri istenen geri çekilme (m), ay yanal ivme, uzak istenen uzaklık, bos arkadaki boş yer, hava, tut (takla: dönmesin) }.
    Döner: K (yaw.x, eg.x kamera açıları; bak.x bakışın viraja kayması; yok.x, y.x, yat.x; d uzaklık) */
export function takip(K, g, dt, A = AYAR) {
  const bas = K.c !== g.c; if (bas) { Object.assign(K, yeni(), { c: g.c, y0: g.yaw, d: Math.min(g.uzak, g.bos) }); K.y.x = g.y; K.yok.x = g.yok; K.g.x = g.geri }
  if (!(dt > 0)) { K.yaw.x = g.bakYaw; K.eg.x = g.bakEg; return K }
  const yr = yay(K.yr, kis(sar(g.yaw - K.y0) / dt, -3, 3), 25, dt), hiz = Math.abs(g.v), pay = g.tut ? 0 : gec(hiz, 0.8, 6) * gec(g.elle, A.bekle, A.bekle + 0.7); K.y0 = g.yaw
  if (g.elle <= 0 || bas) K.yaw.v = K.eg.v = 0
  K.yaw.x = g.bakYaw; K.eg.x = g.bakEg
  /* gidilen yön: kayarken burnun değil hızın yönü. Sabit virajda yay 2/w sn geride kalır; istenenden fazlası hedefe eklenir */
  const w = A.don * (1 + 0.35 * Math.min(1, hiz / 40)), L = g.ic ? -0.11 : A.geride, hedef = g.yaw - kis(0.95 * (g.kda || 0), -0.7, 0.7) + yr * (2 / w - L) + PI
  yay(K.yaw, K.yaw.x + pay * sar(hedef - K.yaw.x), w, dt); if (!g.ic) yay(K.eg, K.eg.x + pay * (A.egim - K.eg.x), 2.5, dt)
  yay(K.bak, pay * kis(yr * A.ileri, -A.enIleri, A.enIleri), 4, dt)
  if (!g.hava && !g.tut) yay(K.yok, g.yok * A.yokus, 3.5, dt)
  const dy = Math.abs(g.y - K.y.x); if (dy > 3) { K.y.x = g.y; K.y.v = 0 } else yay(K.y, g.y, 9 + 40 * dy, dt) // kaldırım ve kasis kamerayı zıplatmaz, uzun rampada geride kalmaz
  yay(K.g, g.geri, 5, dt); yay(K.yat, kis(g.ay || 0, -20, 20) * A.yat, 5, dt)
  const d = Math.min(g.uzak + K.g.x, g.bos); K.d = d + (K.d - d) * Math.exp(-dt * (d < K.d ? 22 : 3.5)) // duvara yaklaşınca çabuk girer, açılınca ağır çıkar
  return K
}
