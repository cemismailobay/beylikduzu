/* Yeni karakterin koşusu: hazır klip değil, koşu mekaniğinden kurulur. Ayak yere bastığı sürece yerde sabit kalır (hız = klibin kendi hızı), bacak iki kemikli ters hesapla çözülür,
   havadaki bacağın kalça ve diz açıları gerçek koşucu eğrisinden, omuz kalçanın tersine döner. Eksen: x sol, y yukarı, z ileri. p: 0 sol ayak basar, 0,5 sağ ayak */
export const KOSU = {
  jog: { ad: 'YK_Jog', T: 0.72, v: 3.4, bas: 0.35, on: 0.40, cok: 0.045, zip: 0.036, kalcaYon: 7, kalcaYat: 4, one: 7, govde: 4, omuz: 9, x: 0.058, topuk: 48, konus: -9, kolO: -14, kolG: 27, dirsek: 88, dirsekG: 10, acik: 13, uc: [[0.14, -14, 38], [0.34, 8, 78], [0.52, 30, 92], [0.68, 46, 80], [0.84, 48, 46], [0.94, 40, 22]] },
  run: { ad: 'YK_Run', T: 0.54, v: 9.2, bas: 0.20, on: 0.42, cok: 0.070, zip: 0.044, yanal: 0.020, kalcaYon: 13, kalcaYat: 7, one: 17, govde: 25, omuz: 19, x: 0.040, topuk: 64, konus: 4, kolO: -8, kolG: 56, dirsek: 88, dirsekG: 26, acik: 22, uc: [[0.10, -26, 40], [0.26, -8, 98], [0.42, 30, 132], [0.58, 68, 122], [0.72, 84, 92], [0.87, 66, 40]] },
  dur: { ad: 'YK_Dur', T: 0.72, v: 0, dur: true, yanal: 0, kalcaYon: 9, kalcaYat: 0, omuz: 8, x: 0.085, kolO: 14, kolG: 0, dirsek: 60, dirsekG: 0, bas: 1 },
}
/* koşudan duruş: [an, ...] satırları. kalça [yükseklik, ileri], gövde açıları, ayak [ileri, yükseklik] bağ duruşundan fark (m), kol [dirsek, omuz] */
const DUR = { egil: [[0, 2, 0], [0.16, 6, 8], [0.36, 7, 13], [0.66, 2, 5], [1, 0, 0]], kalca: [[0, -0.075, -0.06], [0.2, -0.135, 0.01], [0.42, -0.10, 0.05], [0.72, -0.03, 0.02], [1, -0.008, 0]], kol: [[0, 78, 24], [0.25, 62, 34], [0.6, 34, 14], [1, 16, 2]],
  ayak_l: [[0, 0.26, 0], [0.5, 0.26, 0], [0.62, 0.17, 0.045], [0.78, 0.03, 0], [1, 0.03, 0]], topuk_l: [[0, -12, 0], [0.1, 0, 0], [0.5, 0, 0], [0.6, 14, 0], [0.76, 0, 0], [1, 0, 0]], ayak_r: [[0, -0.36, 0], [0.12, -0.36, 0.01], [0.28, -0.16, 0.07], [0.44, -0.03, 0], [1, -0.03, 0]], topuk_r: [[0, 42, 0], [0.12, 50, 0], [0.28, 26, 0], [0.44, 0, 0], [1, 0, 0]] }
export function kosuKlipleri(THREE, sc) {
  const { Vector3: V, Quaternion: Q, Matrix4: M } = THREE, K = {}, der = Math.PI / 180, X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1); sc.updateMatrixWorld(true)
  sc.traverse(b => { if (b.isBone) K[b.name] = { b, r: b.getWorldQuaternion(new Q()), p: b.getWorldPosition(new V()), u: b.parent?.isBone ? b.parent.name : null } })
  const kok = K.pelvis.b.parent, kr = kok.getWorldQuaternion(new Q()), km = kok.matrixWorld.clone().invert(), SIRA = Object.keys(K), L1 = K.thigh_l.p.distanceTo(K.calf_l.p), L2 = K.calf_l.p.distanceTo(K.foot_l.p), top = K.foot_l.p.clone().sub(K.ball_l.p) /* bilek - tarak */, yer = K.ball_l.p.y
  const eks = (e, a) => new Q().setFromAxisAngle(e, a * der), taban = (a, b) => new Q().setFromRotationMatrix(new M().makeBasis(a, b, new V().crossVectors(a, b)))
  const egri = (N, u) => { let i = 0; while (i < N.length - 2 && u > N[i + 1][0]) i++; const P = k => N[Math.max(0, Math.min(N.length - 1, k))], [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], h = c[0] - b[0], t = (u - b[0]) / h, f = k => { const m0 = (c[k] - a[k]) / Math.max(1e-6, c[0] - a[0]) * h, m1 = (d[k] - b[k]) / Math.max(1e-6, d[0] - b[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m1 }; return [f(1), f(2)] }
  const sm = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t)), don = (v, a) => new V(v.x, v.y * Math.cos(a * der) - v.z * Math.sin(a * der), v.y * Math.sin(a * der) + v.z * Math.cos(a * der))
  /* bir kare: kemik adı -> dünya dönüşü (duruştan fark) */
  function kare(k, p) {
    let c1 = Math.cos(2 * Math.PI * p); const D = {}, orta = (k.bas + 0.5) / 2, pel = K.pelvis.p.clone(); pel.y += -k.cok + k.zip * Math.cos(4 * Math.PI * (p - orta)); pel.x += (k.yanal ?? 0.012) * Math.cos(2 * Math.PI * (p - k.bas / 2)); pel.z += 0.02 + 0.010 * Math.cos(4 * Math.PI * (p - k.bas * 0.9))
    if (k.dur) { const s = 1 - sm(p / 0.8); [k.one, k.govde] = egri(DUR.egil, p); pel.copy(K.pelvis.p); [pel.y, pel.z] = egri(DUR.kalca, p).map((v, i) => v + (i ? K.pelvis.p.z : K.pelvis.p.y)); c1 = s; [k.dirsek, k.kolO] = egri(DUR.kol, p); k.acik = 26 - 17 * sm(p / 0.7) }
    D.pelvis = eks(Y, -k.kalcaYon * c1).multiply(eks(X, k.one)).multiply(eks(Z, k.kalcaYat * Math.cos(2 * Math.PI * (p - k.bas / 2))))
    const gov = (w, yon, yat, egil) => eks(Y, yon * c1 * w).multiply(eks(X, egil)).multiply(eks(Z, yat * Math.cos(2 * Math.PI * (p - k.bas / 2))))
    const nef = 1.4 * Math.cos(4 * Math.PI * (p - k.bas * 0.55)); D.spine_01 = gov(-0.35, k.kalcaYon, k.kalcaYat * 0.4, k.one + k.govde * 0.35 + nef * 0.4); D.spine_02 = gov(0.35, k.omuz, -1, k.one + k.govde * 0.7 + nef * 0.8); D.spine_03 = gov(1, k.omuz, -1.6, k.one + k.govde + nef); D.neck_01 = gov(0.45, k.omuz, 0, (k.one + k.govde) * 0.55); D.Head = gov(0.12, k.omuz, 0, 3 - nef * 0.6)
    const yerel = (ust, n) => K[n].p.clone().sub(K[ust].p)
    for (const [y, sg, pp] of [['l', 1, p], ['r', -1, (p + 0.5) % 1]]) {
      const kalca = pel.clone().add(yerel('pelvis', 'thigh_' + y).applyQuaternion(D.pelvis)), S = k.v * k.T, ax = K['foot_' + y].p.x * 0 + sg * k.x
      const basta = q => { const u = q / k.bas, fi = u < 0.22 ? k.konus * (1 - sm(u / 0.22)) : u > 0.46 ? k.topuk * Math.pow((u - 0.46) / 0.54, 1.7) : 0, tarak = new V(ax, yer + (fi < 0 ? 0.13 * Math.sin(-fi * der) : 0), k.on - S * q); return { a: tarak.add(don(top, fi)), fi } }
      const acilar = a => { const d = a.clone().sub(kalca), l = Math.min(d.length(), L1 + L2 - 0.004), kn = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + L2 * L2 - l * l) / (2 * L1 * L2)))), al = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l)))), y0 = Math.atan2(d.z, -d.y); return [(y0 + al) / der, 180 - kn / der] }
      let bilek, fi
      if (k.dur) { const [z, h] = egri(DUR['ayak_' + y], p); fi = egri(DUR['topuk_' + y], p)[0]; bilek = new V(ax, yer + h, z + K.ball_l.p.z).add(don(top, fi)) }
      else if (pp <= k.bas) ({ a: bilek, fi } = basta(pp))
      else { const u = (pp - k.bas) / (1 - k.bas), s0 = basta(k.bas), s1 = basta(0), A0 = acilar(s0.a), A1 = acilar(s1.a), [h, d] = egri([[-0.2, A0[0] + 9, A0[1] - 14], [0, ...A0], ...k.uc, [1, ...A1], [1.15, A1[0] - 6, A1[1] + 6]], u), xx = ax + sg * 0.028 * Math.sin(Math.PI * u)
        bilek = kalca.clone().add(new V(0, -Math.cos(h * der) * L1 - Math.cos((h - d) * der) * L2, Math.sin(h * der) * L1 + Math.sin((h - d) * der) * L2)); bilek.x = xx; const st = h - d; /* baldırın eğimi */ fi = egri([[-0.1, s0.fi - 4, 0], [0, s0.fi, 0], [0.16, -st + 28, 0], [0.42, -st + 8, 0], [0.72, -st - 6, 0], [0.92, k.konus - 5, 0], [1, k.konus, 0], [1.1, k.konus + 3, 0]], u)[0] }
      /* bacak: kalça-bilek arası iki kemik, diz ileri ve hafif dışa */
      const d = bilek.clone().sub(kalca), l = Math.min(d.length(), L1 + L2 - 0.004), dn = d.clone().normalize(), al = Math.acos(Math.max(-1, Math.min(1, (L1 * L1 + l * l - L2 * L2) / (2 * L1 * l)))), ile = new V(sg * 0.06, 0, 1).applyQuaternion(eks(Y, -k.kalcaYon * c1 * 0.4)); ile.addScaledVector(dn, -ile.dot(dn)).normalize()
      const uy = dn.clone().multiplyScalar(Math.cos(al)).addScaledVector(ile, Math.sin(al)), diz = kalca.clone().addScaledVector(uy, L1), bal = bilek.clone().sub(diz).normalize(), yan = new V().crossVectors(uy, bal); if (yan.length() < 1e-4) yan.crossVectors(uy, ile).negate(); yan.normalize(); if (yan.x > 0) yan.negate()
      const as = K['calf_' + y].p.clone().sub(K['thigh_' + y].p).normalize(), bs = K['foot_' + y].p.clone().sub(K['calf_' + y].p).normalize(), yn = new V(-1, 0, 0), dik = (v, e) => v.clone().addScaledVector(e, -v.dot(e)).normalize()
      D['thigh_' + y] = taban(uy, dik(yan, uy)).multiply(taban(as, dik(yn, as)).invert()); D['calf_' + y] = taban(bal, dik(yan, bal)).multiply(taban(bs, dik(yn, bs)).invert())
      D['foot_' + y] = eks(Y, sg * 5).multiply(eks(X, fi)); const uu = pp / k.bas; D['ball_' + y] = eks(Y, sg * 5).multiply(eks(X, pp < k.bas && fi > 0 ? 0 : pp < k.bas + 0.1 ? fi * 0.45 : fi - 4)); D['_b' + y] = bilek
      /* kol: aynı yandaki bacağın tersi */
      const sal = k.dur ? 0 : -Math.cos(2 * Math.PI * (pp + 0.03)), a = k.kolO + k.kolG * (sal > 0 ? sal * 0.86 : sal), ic = 6 + 20 * Math.max(0, sal), dir = k.dirsek + k.dirsekG * sal, G3 = D.spine_03
      const du = new V(sg * Math.sin(k.acik * der), -Math.cos(k.acik * der) * Math.cos(a * der), Math.cos(k.acik * der) * Math.sin(a * der)).normalize(), f0 = new V(-sg * Math.sin(ic * der), 0, Math.cos(ic * der)); f0.addScaledVector(du, -f0.dot(du)); if (f0.lengthSq() < 0.05) f0.set(0, 1, 0); f0.normalize(); if (a > 60) f0.y = Math.abs(f0.y)
      const n = new V().crossVectors(du, f0).normalize(), f1 = new V().crossVectors(n, du), on = du.clone().multiplyScalar(Math.cos(dir * der)).addScaledVector(f1, Math.sin(dir * der)), a0 = new V(sg, 0, 0), n0 = new V(0, -sg, 0), T0 = taban(a0, n0).invert()
      D['clavicle_' + y] = G3.clone().multiply(eks(Y, -sg * 5 * sal)).multiply(eks(Z, sg * 2)); D['upperarm_' + y] = G3.clone().multiply(taban(du, n).multiply(T0)); D['lowerarm_' + y] = G3.clone().multiply(taban(on, n).multiply(T0)); D['hand_' + y] = G3.clone().multiply(taban(on.clone().addScaledVector(f1, 0.06 * sal).normalize(), n.clone()).multiply(T0))
      const kv = eks(new V(0, 0, -sg), 1); for (const P of ['index', 'middle', 'ring', 'pinky']) { let q = D['hand_' + y].clone(); const g = { index: 0.8, middle: 0.95, ring: 1.05, pinky: 1.1 }[P]; for (const [i, ac] of [[1, 42], [2, 52], [3, 30]]) { q = q.multiply(eks(new V(0, 0, -sg), ac * g)); D[`${P}_0${i}_${y}`] = q.clone() } }
      let q = D['hand_' + y].clone().multiply(eks(new V(0, 1, 0), sg * 14)).multiply(eks(new V(1, 0, 0), 12)); D['thumb_01_' + y] = q.clone(); q = q.multiply(eks(new V(0, 1, 0), sg * 18)); D['thumb_02_' + y] = q.clone(); D['thumb_03_' + y] = q.multiply(eks(new V(0, 1, 0), sg * 22)).clone()
    }
    return { D, pel }
  }
  const cik = {}
  for (const k of Object.values(KOSU)) { const N = 30, zam = [], iz = {}, pz = []; for (let i = 0; i <= N; i++) { const { D, pel } = kare(k, k.dur ? i / N : (i / N) % 1), W = {}; zam.push(i / N * k.T); pz.push(...pel.clone().applyMatrix4(km).toArray())
      for (const n of SIRA) { const q = K[n], u = q.u ? W[q.u] : n === 'pelvis' ? kr : q.b.parent.getWorldQuaternion(new Q()); if (!D[n]) { if (q.u && D[q.u] && !/^root/.test(n)) D[n] = D[q.u]; else { W[n] = q.r.clone(); continue } } W[n] = D[n].clone().multiply(q.r); const y = u.clone().invert().multiply(W[n]).normalize(), L = iz[n] ||= []; if (L.length) { const e = L.slice(-4); if (e[0] * y.x + e[1] * y.y + e[2] * y.z + e[3] * y.w < 0) y.set(-y.x, -y.y, -y.z, -y.w) } L.push(y.x, y.y, y.z, y.w) } }
    cik[k.ad] = new THREE.AnimationClip(k.ad, k.T, [new THREE.VectorKeyframeTrack('pelvis.position', zam, pz), ...Object.entries(iz).filter(([n]) => n !== 'root').map(([n, L]) => new THREE.QuaternionKeyframeTrack(n + '.quaternion', zam, L))]) }
  return cik
}
