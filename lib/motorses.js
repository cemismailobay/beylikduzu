// Araba sesleri: hiç ses dosyası yok, hepsi hesaplanır. Dalga üretimi saf (Float32Array, denetimi tools/surus/ses.mjs), çalan kısım en altta.
const rnd = () => Math.random() * 2 - 1
const olcekle = (x, hedef) => { let m = 0; for (const v of x) m += v * v; m = Math.sqrt(m / x.length) || 1; for (let i = 0; i < x.length; i++) x[i] = Math.max(-1, Math.min(1, x[i] * hedef / m)); return x }
/* çınlama süzgeci (egzoz borusu). Döngüde iki tur döner: ek yeri duyulmaz */
function cinla(gir, cik, sr, f, q, kaz, tur = 2) { const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0
  for (let t = 0; t < tur; t++) for (let i = 0; i < gir.length; i++) { const x = gir[i], y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; if (t === tur - 1) cik[i] += y * kaz } }

/* her motorun kendi karakteri: sil = silindir, guc ve zam = silindirlerin eşitsiz vuruşu ve boru boyu farkıyla kayan zamanı (V8 homurtusu buradan), boru = [frekans, darlık, kazanç], ust = kesici devir, hisir = patlamadaki gürültü payı (dizel takırtısı), sivri = darbe boyu çarpanı (küçük = keskin, tiz), brap = rölantide sesin saniyede ~6 kez kabarıp sönmesi (2500 devirde biter) */
export const MOTOR = {
  v8: { sil: 8, guc: [1, 0.5, 0.84, 0.42, 1.1, 0.6, 0.78, 0.38], zam: [0, 0.13, -0.05, 0.16, -0.03, 0.1, -0.09, 0.05], boru: [[88, 1.8, 0.5], [170, 1.8, 0.62], [310, 2.2, 0.8], [560, 2.6, 1], [980, 2.8, 1.05], [1650, 2.8, 0.95], [2700, 2.8, 0.7], [4300, 2.5, 0.42]], ciglik: 0.35, ust: 8300 },
  v12: { sil: 12, guc: [1, 0.55, 0.95, 0.6, 1.03, 0.53, 0.98, 0.58, 0.94, 0.62, 1.02, 0.54], zam: [0, 0.11, -0.02, 0.13, 0.01, 0.1, -0.03, 0.12, 0.02, 0.13, -0.01, 0.1], boru: [[120, 1.8, 0.6], [240, 1.8, 1], [420, 2, 1.5], [860, 2.8, 1.15], [1450, 3, 1.15], [2400, 3, 0.95], [3800, 2.8, 0.7], [5600, 2.5, 0.35]], ciglik: 0.7, ust: 8500, hisir: 0.22 }, // Lamborghini V12: 60°'de bir düzenli ateşleme (iki sıra altı silindir sırayla), yükseldikçe çığlık
  b6: { sil: 6, guc: [1, 0.74, 0.92, 0.66, 0.97, 0.8], zam: [0, 0.07, -0.04, 0.08, -0.05, 0.03], boru: [[115, 1.8, 0.45], [235, 2, 0.7], [440, 2.4, 0.95], [800, 2.8, 1.1], [1400, 3, 1.05], [2300, 3, 0.85], [3700, 2.8, 0.5]], ciglik: 0.5, ust: 7600 }, // boksör: metalik, tiz
  rot: { sil: 4, guc: [1, 0.86, 1, 0.86], zam: [0, 0, 0, 0], boru: [[95, 4, 1.3], [190, 2.4, 1.1], [430, 2.4, 0.9], [820, 3, 1.4], [1350, 3.4, 2], [2300, 3.2, 2.1], [3600, 3, 1.7], [5400, 2.6, 0.9]], ciglik: 0.6, ust: 8000, hisir: 0.2, sivri: 0.6, brap: 1.1 }, // iki rotorlu Wankel (Mazda 13B): milin her turunda eşit aralıklı iki ateşleme, yarım kat yok; egzoz deliği supapsız, birden açılır: darbe sivri, ses vızıltılı
  i4t: { sil: 4, guc: [1, 0.68, 0.9, 0.6], zam: [0, 0.06, -0.04, 0.07], boru: [[95, 1.8, 0.35], [195, 2, 0.65], [370, 2.3, 1.05], [680, 2.6, 1], [1200, 2.8, 0.85], [2100, 2.8, 0.6], [3500, 2.5, 0.35]], ciglik: 0.22, ust: 6900 }, // turbolu dört silindir
  i4: { sil: 4, guc: [1, 0.85, 0.95, 0.8], zam: [0, 0.03, -0.02, 0.035], boru: [[105, 1.8, 0.3], [215, 2, 0.6], [400, 2.2, 1.05], [720, 2.4, 0.85], [1250, 2.6, 0.62], [2100, 2.6, 0.4], [3400, 2.4, 0.22]], ciglik: 0.12, ust: 6300 }, // aile arabası
  v8t: { sil: 8, guc: [1, 0.42, 0.88, 0.34, 1.12, 0.52, 0.8, 0.3], zam: [0, 0.16, -0.06, 0.19, -0.04, 0.13, -0.1, 0.07], boru: [[70, 1.7, 0.7], [140, 1.8, 0.85], [265, 2.1, 1], [480, 2.4, 0.9], [860, 2.6, 0.7], [1500, 2.6, 0.45], [2500, 2.5, 0.25]], ciglik: 0.05, ust: 5400 }, // Amerikan V8: kalın homurtu
  diz: { sil: 4, guc: [1, 0.9, 0.96, 0.86], zam: [0, 0.03, -0.03, 0.02], boru: [[82, 1.7, 0.35], [170, 1.9, 0.65], [330, 2.2, 1], [900, 3.4, 0.8], [1700, 3.6, 0.7], [2700, 3.2, 0.45]], ciglik: 0, ust: 4600, hisir: 0.85 }, // dizel: takırtılı
}
export const DEVIR = [900, 1400, 2100, 3000, 4200, 5700, 7500]

/* bir devirde ~0,5 sn'lik kusursuz dönen motor sesi: her ateşleme bir basınç darbesi + gürültü, borularda çınlar */
export function motorDongu(sr, rpm, M) {
  const cev = sr * 120 / rpm, C = Math.max(3, Math.round(0.5 * sr / cev)), n = Math.round(C * cev), e = new Float32Array(n), x = new Float32Array(n), ara = n / (C * M.sil), k = Math.min(1, rpm / 7500)
  let l = 0; const dal = (M.brap || 0) * Math.max(0, 1 - rpm / 2500)
  for (let i = 0; i < C * M.sil; i++) { const s = (i + M.zam[i % M.sil] * (1 - 0.3 * k) + rnd() * 0.03) * ara, a = (1 + (M.guc[i % M.sil] - 1) * (1 - 0.25 * k)) * (1 + rnd() * 0.1) * (1 - dal * (0.5 - 0.5 * Math.cos(6 * Math.PI * i / (C * M.sil)))), tau = Math.min(0.0011 * sr, ara * 0.13) * (M.sivri || 1), b = Math.ceil(tau * 9)
    for (let j = 0; j < b; j++) { const t = j / tau, d = t * Math.exp(1 - t), q = (Math.floor(s) + j + n * 2) % n; l += (rnd() - l) * 0.3; e[q] += a * (d - 0.42 * (t * 0.45) * Math.exp(1 - t * 0.45)) + l * d * (M.hisir ?? 0.3) * a } }
  let o = e[n - 1]; for (let i = 0; i < n; i++) { const v = e[i]; e[i] = v - 0.93 * o; o = v } // havaya çıkan ses basıncın değişimidir
  for (const [f, q, g] of M.boru) cinla(e, x, sr, f, q, g * (f > 900 ? 0.5 + 1.5 * k : 1.15 - 0.45 * k))
  const ates = C * M.sil // tam sayı kez döner: ek yeri tutar
  for (let i = 0; i < n; i++) { const p = i / n * 2 * Math.PI * ates; x[i] += e[i] * 0.06 + M.ciglik * k * k * (0.16 * Math.sin(p) + 0.1 * Math.sin(p * 1.5 + 1) + 0.09 * Math.sin(p * 2 + 2) + 0.05 * Math.sin(p * 3)) }
  olcekle(x, 0.3); for (let i = 0; i < n; i++) x[i] = Math.tanh(x[i] * 1.3)
  return olcekle(x, 0.26) }

const dikis = (x, b) => { const n = x.length - b, y = x.slice(0, n); for (let i = 0; i < b; i++) { const k = i / b; y[i] = x[i] * Math.sqrt(k) + x[n + i] * Math.sqrt(1 - k) } return y } // gürültülü döngünün iki ucunu birbirine geçirir
export const TEK = {
  /* egzoz patlaması: keskin çatırtı + tok vuruş + boruda çınlama + sokaktan iki yankı */
  pat(sr) { const n = sr * 0.42 | 0, e = new Float32Array(n), x = new Float32Array(n), s = 0.8 + Math.random() * 0.5; let l = 0, ph = 0
    for (let i = 0; i < n; i++) { const t = i / sr; l += (rnd() - l) * (0.08 + 0.75 * Math.exp(-t / 0.004)); e[i] = l * Math.exp(-t / (0.013 * s)) * Math.min(1, t / 0.0003); ph += (70 + 150 * Math.exp(-t / 0.012)) / sr * 6.283; x[i] = Math.sin(ph) * 0.3 * Math.exp(-t / 0.028) + e[i] * 2.2 }
    for (const [f, q, g] of [[240, 3, 2], [470, 4, 3], [880, 4, 3], [1700, 3, 2.4]]) cinla(e, x, sr, f * s, q, g, 1)
    const k = x.slice(); for (const [g, a] of [[0.058, 0.2], [0.121, 0.13]]) { const o = g * sr | 0; l = 0; for (let i = o; i < n; i++) { l += (k[i - o] - l) * 0.2; x[i] += l * a } }
    let m = 0; for (let i = 0; i < n; i++) { x[i] = Math.tanh(x[i] * 1.6) * Math.min(1, (n - i) / (0.05 * sr)); m = Math.max(m, Math.abs(x[i])) } for (let i = 0; i < n; i++) x[i] /= m; return x },
  /* vites: kısa, tok metal tık */
  vites(sr) { const n = sr * 0.12 | 0, e = new Float32Array(n), x = new Float32Array(n); for (const [t, v] of [[0, 1], [0.028, 0.7]]) for (let i = 0; i < 0.004 * sr; i++) e[(t * sr | 0) + i] += rnd() * v * (1 - i / (0.004 * sr)); for (const [f, q, g] of [[190, 6, 1.6], [460, 9, 1.2], [1150, 12, 0.7], [2300, 12, 0.35]]) cinla(e, x, sr, f, q, g, 1); let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < n; i++) x[i] *= Math.min(1, (n - i) / (0.02 * sr)) / m; return x },
  /* lastik çığlığı: dar bantta titreyen üç ses + sürtünme hışırtısı (döngü) */
  lastik(sr) { const b = sr * 0.2 | 0, n = (sr * 1.1 | 0) + b, x = new Float32Array(n), h = new Float32Array(n), g = new Float32Array(n)
    for (const [f0, v, hz] of [[690, 1, 7], [845, 0.7, 5], [1060, 0.45, 9]]) { let ph = 0, w = 0, a = 0, wt = rnd(), at = Math.random(); const ad = sr / hz | 0; for (let i = 0; i < n; i++) { if (i % ad === 0) { wt = rnd(); at = 0.35 + 0.65 * Math.random() } w += (wt - w) * 0.0012; a += (at - a) * 0.0016; ph += f0 * (1 + 0.045 * w) / sr * 6.283; const s = Math.sin(ph); x[i] += v * a * (s + 0.42 * (1 - 2 * s * s) + 0.2 * s * (3 - 4 * s * s)) * 0.42 } } // 2. ve 3. kat, tek sinüsten
    for (let i = 0; i < n; i++) g[i] = rnd(); for (const [f, q, k] of [[820, 3, 1.5], [1700, 2, 0.5], [420, 1.5, 0.6]]) cinla(g, h, sr, f, q, k, 1); for (let i = 0; i < n; i++) x[i] += h[i]
    return olcekle(dikis(x, b), 0.24) },
  /* geri vites: düz dişlinin ince vınlaması (döngü, 400 Hz) */
  geri(sr) { const n = Math.round(sr * 0.4), x = new Float32Array(n); for (let i = 0; i < n; i++) { const p = i / n * 2 * Math.PI * 160; x[i] = (1 + 0.22 * Math.sin(p / 16)) * (Math.sin(p) + 0.45 * Math.sin(2 * p + 1) + 0.22 * Math.sin(3 * p) + 0.12 * Math.sin(5 * p)) } return olcekle(x, 0.22) },
  /* nitro: basınçlı gaz tıslaması + altında uğultu (döngü) */
  nitro(sr) { const b = sr * 0.15 | 0, n = (sr * 0.9 | 0) + b, g = new Float32Array(n), x = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = rnd(); for (const [f, q, k] of [[240, 1.2, 1.4], [900, 0.9, 0.5], [2600, 0.8, 0.6], [5200, 1, 0.45]]) cinla(g, x, sr, f, q, k, 1); return olcekle(dikis(x, b), 0.2) },
}

/** oyuncunun arabasının sesi. Tamponlar her çağrıda bir tane hazırlanır (takılma yok); hepsi bitince hazir olur */
/** bir sesin dalgası; ad: 'tek' sesleri ya da motor türü + devir */
export const dalga = (sr, ad, tur, rpm) => tur ? motorDongu(sr, rpm, MOTOR[tur]) : TEK[ad.replace(/\d/, '')](sr)
/* dalgalar işçide (Worker) hesaplanır: oyunda her karede bir tanesi 5-20 ms sürüyordu, arabaya binince 14 kare üst üste uzuyordu. İşçi açılamazsa (eski tarayıcı) eski yol sürer */
let ISCI; const BEK = new Map()
function isci() { if (ISCI === undefined) try { const u = URL.createObjectURL(new Blob([`import { dalga } from ${JSON.stringify(import.meta.url)}; onmessage = e => { const d = dalga(...e.data); postMessage([e.data[1], d], [d.buffer]) }`], { type: 'text/javascript' })); ISCI = new Worker(u, { type: 'module' }); ISCI.onmessage = e => { BEK.set(...e.data) }; ISCI.onerror = () => { ISCI = null; BEK.clear() } } catch { ISCI = null } return ISCI }
const TAMPON = {} // her ses bir kez hesaplanır, araba değişince yeniden kullanılır (motor türü başına ~0,6 MB)
export class ArabaSes {
  constructor(ac, cikis, tur) { const M = MOTOR[tur], D = DEVIR.filter((r, i) => i < 2 || DEVIR[i - 1] < M.ust) /* kesicinin üstündeki devirler gereksiz */
    Object.assign(this, { ac, cikis, tur, D, ust: M.ust, b: {}, is: [...D.map(r => ['m' + r, tur + r, tur, r]), ...['pat0', 'pat1', 'pat2', 'vites', 'lastik', 'geri', 'nitro'].map(a => [a, a])], hazir: false, caliyor: false, pn: 0 }) }
  hazirla() { const sr = this.ac.sampleRate; for (;;) { const q = this.is[0]; if (!q) { if (ISCI && !BEK.size) { ISCI.terminate(); ISCI = undefined } return this.hazir = true } const [yer, ad, tur, rpm] = q, eski = TAMPON[ad]; if (eski) { this.b[yer] = eski; this.is.shift(); continue }
      let d = BEK.get(ad); if (!d) { const w = isci(); if (w) { for (const [, a, t, r] of this.is) if (!TAMPON[a] && !BEK.has(a)) { BEK.set(a, null); w.postMessage([sr, a, t, r]) } return false } d = dalga(sr, ad, tur, rpm) }
      BEK.delete(ad); const t = this.ac.createBuffer(1, d.length, sr); t.copyToChannel(d, 0); this.b[yer] = TAMPON[ad] = t; this.is.shift(); return false } }
  basla() { const ac = this.ac, G = v => { const g = ac.createGain(); g.gain.value = v; return g }, F = (t, f, q = 0.7, k = 0) => { const x = ac.createBiquadFilter(); x.type = t; x.frequency.value = f; x.Q.value = q; x.gain.value = k; return x }, don = (ad, cik) => { const n = ac.createBufferSource(), g = G(0); n.buffer = this.b[ad]; n.loop = true; n.connect(g).connect(cik); n.start(0, Math.random() * n.buffer.duration); this.kay.push(n); return { n, g } }
    this.kay = []; this.ana = G(0.78); this.ana.connect(this.cikis)
    const top = G(1); this.suz = F('lowpass', 1200, 0.8); this.mot = G(0); top.connect(this.suz).connect(this.mot).connect(this.ana) // motor
    const ws = ac.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * 3.2); ws.curve = c; this.egz = G(0); top.connect(F('lowpass', 520, 0.9)).connect(ws).connect(F('peaking', 170, 1, 5)).connect(this.egz); this.egz.connect(this.ana) // egzoz: arkadan gelen tok kısım
    this.d = this.D.map(r => don('m' + r, top)); this.las = don('lastik', this.ana); this.ger = don('geri', this.ana); this.nit = don('nitro', this.ana); this.caliyor = true }
  /* her karede: dev = devir, yuk = gaz 0..1, kes = vites arasında kalan güç payı ya da false, arka = kamera ne kadar arkada 0..1, ic = araç içi, k = ses düzeyi çarpanları (CAR_SPECS.x.mw.ses) */
  ayar({ dev, yuk, kes, arka, ic, kayma, hiz, geri, nos, k: K }) { if (!this.caliyor) this.basla(); const t = this.ac.currentTime; if (t - (this.son ?? -1) < 0.03) return; this.son = t // saniyede ~30 yeter
    /* yalnız değişen düğmeye dokunulur: her karede verilen komutlar ses motorunda birikip uzun oyunda telefonu yavaşlatıyordu */ const A = (p, v, s = 0.04) => { const e = p._v; if (e !== undefined && Math.abs(v - e) <= Math.max(1e-4, Math.abs(e) * 0.004)) return; p._v = v; p.setTargetAtTime(v, t, s) }, n = Math.min(1, dev / this.ust), D = this.D; let i = 0; while (i < D.length - 2 && dev > D[i + 1]) i++
    const k = Math.max(0, Math.min(1, (dev - D[i]) / (D[i + 1] - D[i]))); this.d.forEach((q, j) => { A(q.g.gain, j === i ? Math.cos(k * 1.571) : j === i + 1 ? Math.sin(k * 1.571) : 0, 0.03); if (Math.abs(j - i) < 3) A(q.n.playbackRate, dev / D[j], 0.025) })
    const y = kes ? yuk * kes : yuk; A(this.suz.frequency, (650 + 1500 * n + (900 + 4200 * n) * y) * K.tiz * (ic ? 0.55 : 1), 0.06); A(this.mot.gain, K.motor * (0.2 + 0.1 * n + 0.2 * y) * (ic ? 0.8 : 1), 0.05); A(this.egz.gain, K.egzoz * (0.035 + 0.13 * y + 0.03 * n) * (ic ? 0.45 : 0.6 + 0.4 * arka), 0.05)
    A(this.las.g.gain, K.lastik * kayma * 0.42 * (ic ? 0.7 : 1), 0.07); A(this.las.n.playbackRate, 0.86 + 0.2 * kayma + 0.12 * Math.min(1, hiz / 40), 0.1)
    A(this.ger.g.gain, geri ? K.geri * (0.05 + 0.13 * Math.min(1, hiz / 8)) : 0, 0.06); A(this.ger.n.playbackRate, 0.35 + hiz * 0.17, 0.05); A(this.nit.g.gain, nos ? K.nitro * 0.3 : 0, nos ? 0.08 : 0.16) }
  tek(ad, v, hiz = 0.92 + Math.random() * 0.16) { if (!this.caliyor || !v) return; const n = this.ac.createBufferSource(), g = this.ac.createGain(); n.buffer = this.b[ad === 'pat' ? 'pat' + (this.pn = (this.pn + 1 + (Math.random() * 2 | 0)) % 3) : ad]; n.playbackRate.value = hiz; g.gain.value = v; n.connect(g).connect(this.ana); n.start() }
  sus() { if (!this.caliyor) return; this.caliyor = false; const t = this.ac.currentTime, { kay, ana } = this; ana.gain.setTargetAtTime(0, t, 0.05); for (const n of kay) n.stop(t + 0.3); kay[0].onended = () => ana.disconnect() }
}
