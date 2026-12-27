// Harita motoru: büyük harita, yükleme haritası ve ışınlanma uçuşu aynı çizeri kullanır.
// Uzaktayken hazır resim (taban), yaklaşınca gerçek çizgiler: her yakınlıkta keskin. Koordinat: dünya metresi (x sağ, z aşağı), s = 1 metrenin css pikseli.
const DENIZ = '#0d2836', KARA = [27, 31, 36], KOMSU = [19, 23, 27] /* ilçe dışı: sönük */, BINA = '#30363f', GOLGE = '#101316', SINIR = '#f2b53a';
const ALAN = { park: '#1d3a2a', grass: '#1e3328', wood: '#1a3525', pitch: '#235039', stadium: '#235039', playground: '#3a3528', cemetery: '#253229', farmland: '#29301f', sand: '#4a4230', beach: '#4a4230', school: '#262a31', university: '#262a31', kindergarten: '#262a31', hospital: '#33272b', commercial: '#23272e', retail: '#23272e', industrial: '#22262b', railway: '#202328', bus_station: '#23272e', military: '#262b24' };
// yol sınıfı: [genişlik m, en az piksel, renk]; sıra = çizim sırası
const YOL = { foot: [1.6, 0, '#2c3239'], service: [4, .5, '#343a42'], minor: [6.5, .7, '#454c56'], tertiary: [9, 1.3, '#58606b'], secondary: [11, 1.7, '#687180'], busway: [7, 1, '#8a4440'], primary: [13, 2.2, '#8791a0'], trunk: [13.5, 2.6, '#d79c33'], motorway: [13.5, 2.6, '#d79c33'] };
const HUCRE = 600, ISCI = typeof document === 'undefined';

// iki görünüş arasında en doğal uçuş (van Wijk): önce uzaklaşır, kayar, sonra iner. Görünüş [x, z, genişlik m]
export function ucusYolu(a, b) {
  const ro = 1.35, r2 = ro * ro, [x0, z0, w0] = a, [x1, z1, w1] = b, dx = x1 - x0, dz = z1 - z0, d2 = dx * dx + dz * dz;
  if (d2 < 1) { const S = Math.log(w1 / w0) / ro; return { S: Math.abs(S), i: t => [x0 + t * dx, z0 + t * dz, w0 * Math.exp(ro * t * S)] }; }
  const d1 = Math.sqrt(d2), b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d2) / (2 * w0 * r2 * d1), b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d2) / (2 * w1 * r2 * d1), r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0), r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1), S = (r1 - r0) / ro;
  return { S, i: t => { const s = t * S, c = Math.cosh(r0), u = w0 / (r2 * d1) * (c * Math.tanh(ro * s + r0) - Math.sinh(r0)); return [x0 + u * dx, z0 + u * dz, w0 * c / Math.cosh(ro * s + r0)]; } };
}
export const yumusak = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export class Harita {
  /** MAP: map.json, dec: çokgen çözücü, tel: telefon mu */
  constructor(MAP, dec, tel) {
    const M = MAP.mask; this.MAP = MAP; this.dec = dec; this.tel = tel; this.x0 = M.x0; this.z0 = M.z0; this.en = M.w * M.c; this.boy = M.h * M.c; this.cx = this.x0 + this.en / 2; this.cz = this.z0 + this.boy / 2; this.s = .08;
    this.kay = [0, 0]; /* görünür alanın ortası (panel kaydırır), css px */ this.ust = null; this.dokun = null; this.acik = false; this.hiz = 1; this.uc_ = null; this.hed = null; this.vx = this.vz = 0; this.kirli = true;
  }
  // --- veri: 600 m'lik hücreler; Path2D'ler yalnız görünen hücre için, ilk görüldüğünde kurulur
  dizin() {
    if (this.H) return; const H = this.H = new Map(), yer = (P, tur, i) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of P) { if (x < a) a = x; if (x > c) c = x; if (z < b) b = z; if (z > d) d = z; }
      const k = Math.floor((a + c) / 2 / HUCRE) + ',' + Math.floor((b + d) / 2 / HUCRE); let h = H.get(k); if (!h) H.set(k, h = { k: [a, b, c, d], L: {}, p: {} }); const q = h.k; if (a < q[0]) q[0] = a; if (b < q[1]) q[1] = b; if (c > q[2]) q[2] = c; if (d > q[3]) q[3] = d; (h.L[tur] ||= []).push(i); };
    const { MAP, dec } = this; MAP.b.forEach((b, i) => yer(dec(b[3]), 'b', i)); MAP.g.forEach((g, i) => yer([[g[0] / 4, g[1] / 4]], 'g', i)); MAP.a.forEach((a, i) => ALAN[a[0]] && yer(dec(a[1]), 'a:' + a[0], i)); MAP.w.forEach((w, i) => yer(dec(w[1]), 'w', i));
    for (const c in YOL) (MAP.r[c] || []).forEach((r, i) => yer(dec(r[1]), 'r:' + c, i));
  }
  yol(h, tur) { let p = h.p[tur]; if (p) return p; const L = h.L[tur]; if (!L) return null; const { MAP, dec } = this; p = h.p[tur] = new Path2D(); const ek = (R, kapat) => { R.forEach(([x, z], i) => i ? p.lineTo(x, z) : p.moveTo(x, z)); if (kapat) p.closePath(); };
    for (const i of L) { if (tur === 'b') ek(dec(MAP.b[i][3]), 1); else if (tur === 'g') { const g = MAP.g[i], r = Math.max(4, g[2] / 8); p.rect(g[0] / 4 - r, g[1] / 4 - r, 2 * r, 2 * r); } else if (tur === 'w') { ek(dec(MAP.w[i][1]), 1); for (const d of MAP.w[i][2] || []) ek(dec(d), 1); } else if (tur[0] === 'a') ek(dec(MAP.a[i][1]), 1); else ek(dec(MAP.r[tur.slice(2)][i][1])); }
    return p; }
  // kara: oyunun kendi maskesi (0 ilçe, 1 ilçe dışı kara, 2-3 deniz), kıyı oyundakiyle aynı
  kara() { if (this.kr) return this.kr; const M = this.MAP.mask, c = this.kr = ISCI ? new OffscreenCanvas(M.w, M.h) : document.createElement('canvas'); c.width = M.w; c.height = M.h; const g = c.getContext('2d', { willReadFrequently: ISCI }), I = g.createImageData(M.w, M.h), D = I.data; let p = 0; for (let i = 0; i < M.rle.length; i += 2) { const r = M.rle[i] === 0 ? KARA : M.rle[i] === 1 ? KOMSU : null, e = p + M.rle[i + 1]; if (r) for (let q = p; q < e; q++) { D[q * 4] = r[0]; D[q * 4 + 1] = r[1]; D[q * 4 + 2] = r[2]; D[q * 4 + 3] = 255; } p = e; } g.putImageData(I, 0, 0); this.kd = new Uint8Array(M.w * M.h); for (let i = 0; i < this.kd.length; i++) this.kd[i] = D[i * 4 + 3] ? 1 : 0; let z = 0; while (z < M.h && this.kd[z * M.w + M.w - 1]) z++; this.doguDeniz = this.z0 + z * M.c; return c; }
  karada(x, z) { const M = this.MAP.mask, i = Math.floor((x - M.x0) / M.c), j = Math.floor((z - M.z0) / M.c); return i >= 0 && j >= 0 && i < M.w && j < M.h && !!this.kd[j * M.w + i]; }
  // --- bir pencereyi çiz. k: piksel/metre; kat: 'zemin' | 'bina' | 'yol' (yoksa hepsi)
  sahne(g, cx, cz, k, W, H, kat, css = k) {
    this.dizin(); const ox = W / 2 - cx * k, oz = H / 2 - cz * k, a = cx - W / 2 / k, b = cz - H / 2 / k, c = cx + W / 2 / k, d = cz + H / 2 / k, V = []; for (const h of this.H.values()) if (h.k[0] < c && h.k[2] > a && h.k[1] < d && h.k[3] > b) V.push(h);
    const ciz = tur => { for (const h of V) { const p = this.yol(h, tur); if (p) tur === 'w' ? g.fill(p, 'evenodd') : g.fill(p); } }, dun = () => g.setTransform(k, 0, 0, k, ox, oz); g.lineCap = g.lineJoin = 'round';
    if (!kat || kat === 'zemin') { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = DENIZ; g.fillRect(0, 0, W, H); dun(); this.kara(); g.fillStyle = `rgb(${KOMSU})`; g.fillRect(this.x0 - 4000, this.z0 - 4000, this.en + 8000, 4000); g.fillRect(this.x0 + this.en, this.z0, 4000, this.doguDeniz - this.z0); if (!this.sin) { /* ilçe sınırı: yalnız karada */ const S = this.sin = new Path2D(), B = this.MAP.boundary; B.forEach(([x, z], i) => { const [u, v] = B[(i + 1) % B.length], n = Math.ceil(Math.hypot(u - x, v - z) / 40); let k = 0; for (let j = 0; j <= n; j++) { const a = x + (u - x) * j / n, b = z + (v - z) * j / n; if (this.karada(a, b)) k ? S.lineTo(a, b) : S.moveTo(a, b), k = 1; else k = 0; } }); }
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(this.kara(), this.x0, this.z0, this.en, this.boy); for (const t in ALAN) { g.fillStyle = ALAN[t]; ciz('a:' + t); } g.fillStyle = DENIZ; ciz('w'); }
    if (!kat || kat === 'bina') { if (css > .55) { g.setTransform(k, 0, 0, k, ox + 1.6 * k, oz + 2.2 * k); g.fillStyle = GOLGE; ciz('g'); ciz('b'); } dun(); g.fillStyle = BINA; ciz('g'); ciz('b'); }
    if (!kat || kat === 'yol') { dun(); const oran = k / css; for (const t in YOL) { const [m, px, r] = YOL[t]; if (css * m < .35 && !px) continue; const w = Math.max(m, px * oran / k); if (css > .3 && m > 3) { g.strokeStyle = GOLGE; g.lineWidth = w + 2 * oran / k; for (const h of V) { const p = this.yol(h, 'r:' + t); if (p) g.stroke(p); } } g.strokeStyle = r; g.lineWidth = w; for (const h of V) { const p = this.yol(h, 'r:' + t); if (p) g.stroke(p); } }
      g.strokeStyle = SINIR; g.globalAlpha = .55; g.lineWidth = 2 * oran / k; if (this.sin) g.stroke(this.sin); g.globalAlpha = 1; }
  }
  /** Kare resmi (n x n, ImageBitmap) ayrı iş parçacığında çizer; olmazsa null. Küçük harita sürerken oyunu bekletmesin */
  arkada(cx, cz, k, n, css) {
    if (this.is === undefined) try { const { b, g, a, w, r, mask, boundary } = this.MAP, W = this.is = new Worker(import.meta.url, { type: 'module' }); this.bek = []; W.onmessage = e => this.bek.shift()(e.data); W.onerror = () => { this.is = null; for (const f of this.bek.splice(0)) f(null); }; W.postMessage({ b, g, a, w, r, mask, boundary }); } catch { this.is = null; }
    return n && this.is ? new Promise(f => { this.bek.push(f); this.is.postMessage([cx, cz, k, n, css]); }) : Promise.resolve(null); }
  // --- hazır resim (bütün ilçe). katman: yükleme ekranı üç katı ayrı ister
  katman(kat) { const W = this.tel ? 1024 : 2048, k = W / this.en, c = document.createElement('canvas'); c.width = W; c.height = Math.ceil(this.boy * k); this.sahne(c.getContext('2d'), this.x0 + W / 2 / k, this.z0 + c.height / 2 / k, k, W, c.height, kat, k * .5); return c; }
  taban(L) { if (this.tb) return this.tb; const c = L ? L[0] : this.katman(); if (L) { const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(L[1], 0, 0); g.drawImage(L[2], 0, 0); for (const q of [L[1], L[2]]) q.width = q.height = 0; } this.temizle(); return this.tb = c; }
  temizle() { /* yollar (Path2D) kalır: küçükler, ikinci açılış takılmasın */ if (this.on) { this.on.c.width = this.on.c.height = 0; this.on = null; } }
  // --- ekran
  bagla(tuval) { this.c = tuval; this.g = tuval.getContext('2d', { alpha: false }); this.girdi(); return this; }
  boyut() { const r = this.c.getBoundingClientRect(), d = Math.min(this.tel ? 2 : 2, devicePixelRatio || 1), W = Math.round(r.width * d), H = Math.round(r.height * d); this.W = r.width || innerWidth; this.Hh = r.height || innerHeight; this.d = d; if (W && (this.c.width !== W || this.c.height !== H)) { this.c.width = W; this.c.height = H; } this.sMin = Math.min((this.W - Math.abs(this.kay[0]) * 2) / this.en, (this.Hh - Math.abs(this.kay[1]) * 2) / this.boy) * .96; this.sMax = 3.2; this.kirli = true; }
  P(x, z) { return [(x - this.cx) * this.s + this.W / 2 + this.kay[0], (z - this.cz) * this.s + this.Hh / 2 + this.kay[1]]; }
  D(px, py) { return [(px - this.W / 2 - this.kay[0]) / this.s + this.cx, (py - this.Hh / 2 - this.kay[1]) / this.s + this.cz]; }
  ac() { this.acik = true; this.taban(); this.boyut(); this.son = performance.now(); if (!this.raf) { const f = n => { if (!this.acik) { this.raf = 0; return; } this.raf = requestAnimationFrame(f); this.tik(n); }; this.raf = requestAnimationFrame(f); } }
  kapat() { this.acik = false; this.uc_?.bit(); this.uc_ = this.hed = null; this.vx = this.vz = 0; this.temizle(); }
  /** süzülerek git; ms verilmezse yola göre. Söz: varınca biter */
  uc(x, z, s, ms) { this.hed = null; this.vx = this.vz = 0; this.uc_?.bit(); const w = this.W, y = ucusYolu([this.cx, this.cz, w / this.s], [x, z, w / s]); ms ??= Math.max(420, Math.min(2100, 330 * y.S + 260)); return new Promise(bit => { this.uc_ = { y, t: 0, ms, bit, son: [x, z, s] }; }); }
  yakinlas(k, px = this.W / 2 + this.kay[0], py = this.Hh / 2 + this.kay[1]) { this.uc_?.bit(); this.uc_ = null; const s = Math.max(this.sMin, Math.min(this.sMax, (this.hed ? this.hed.s : this.s) * k)); this.hed = { s, px, py }; }
  sabitle(px, py, x, z) { const [a, b] = this.D(px, py); this.cx += x - a; this.cz += z - b; }
  tik(n) {
    const dt = Math.min(.05, (n - this.son) / 1000); this.son = n; let hareket = false;
    if (this.uc_) { const u = this.uc_; u.t = Math.min(1, u.t + dt * 1000 * this.hiz / u.ms); const [x, z, w] = u.y.i(yumusak(u.t)); this.cx = x; this.cz = z; this.s = this.W / w; hareket = true; if (u.t >= 1) { [this.cx, this.cz, this.s] = u.son; this.uc_ = null; u.bit(); } }
    else { if (this.hed) { const { s, px, py } = this.hed, [x, z] = this.D(px, py); this.s *= Math.exp(Math.log(s / this.s) * (1 - Math.exp(-dt * 11))); if (Math.abs(this.s / s - 1) < .002) { this.s = s; this.hed = null; } this.sabitle(px, py, x, z); hareket = true; }
      if (!this.par?.size && (this.vx || this.vz)) { this.cx -= this.vx * dt / this.s; this.cz -= this.vz * dt / this.s; const f = Math.exp(-dt * 4.2); this.vx *= f; this.vz *= f; if (Math.hypot(this.vx, this.vz) < 6) this.vx = this.vz = 0; hareket = true; }
      const hx = Math.min(this.en / 2, this.W / 2 / this.s * .8), hz = Math.min(this.boy / 2, this.Hh / 2 / this.s * .8); this.cx = Math.max(this.x0 + hx, Math.min(this.x0 + this.en - hx, this.cx)); this.cz = Math.max(this.z0 + hz, Math.min(this.z0 + this.boy - hz, this.cz)); }
    if (hareket) this.oyn = n; this.ciz(n, n - (this.oyn || 0) > 90 && !this.par?.size);
  }
  ciz(n, dur) {
    const { g, d, W, Hh, s } = this, k = s * d, T = this.taban(), tk = T.width / this.en; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = DENIZ; g.fillRect(0, 0, this.c.width, this.c.height);
    const [ax, az] = this.P(this.x0, this.z0), [bx, bz] = this.P(this.x0 + this.en, this.doguDeniz ?? this.z0); g.fillStyle = `rgb(${KOMSU})`; g.fillRect(0, 0, this.c.width, az * d + 1); g.fillRect(bx * d - 1, 0, this.c.width, bz * d); /* verinin bittiği yerde komşu ilçeler sürer */ g.imageSmoothingEnabled = true; g.drawImage(T, ax * d, az * d, T.width * k / tk, T.height * k / tk);
    if (k > tk * 1.2) { // yakın: çizgiden çizilmiş önbellek, kenarlarda pay var; hareket ederken aynı resim ölçeklenir, durunca keskin yenilenir
      const [mx, mz] = this.D(W / 2, Hh / 2); let o = this.on; const pay = this.tel ? 1.35 : 1.5, r = o ? k / o.k : 0, dis = !o || Math.abs(mx - o.x) > (o.c.width / o.k - W / s) / 2 + 2 || Math.abs(mz - o.z) > (o.c.height / o.k - Hh / s) / 2 + 2;
      if (!o || r > 1.9 || r < .6 || (dis && !(r < 1 && n - o.t < 110)) || (dur && r !== 1)) { const cw = Math.ceil(this.c.width * pay), ch = Math.ceil(this.c.height * pay); if (!o) o = this.on = { c: document.createElement('canvas') }; if (o.c.width !== cw || o.c.height !== ch) { o.c.width = cw; o.c.height = ch; } this.sahne(o.c.getContext('2d', { alpha: false }), mx, mz, k, cw, ch, null, s); o.x = mx; o.z = mz; o.k = k; o.t = n; }
      const q = k / o.k; g.drawImage(o.c, this.c.width / 2 + (o.x - mx) * k - o.c.width * q / 2, this.c.height / 2 + (o.z - mz) * k - o.c.height * q / 2, o.c.width * q, o.c.height * q); }
    g.setTransform(d, 0, 0, d, 0, 0); this.ust?.(g, n, s);
  }
  // --- parmak / fare: kaydır (savrulur), iki parmakla ya da tekerlekle yakınlaş, dokun
  girdi() { const c = this.c, P = this.par = new Map(); let bas = null, son = 0, ort = null;
    const yer = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, merkez = () => { const L = [...P.values()], a = L[0], b = L[1] || a; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, u: Math.hypot(a[0] - b[0], a[1] - b[1]) }; };
    c.addEventListener('pointerdown', e => { if (this.kilit) { this.hiz = 4; return; } c.setPointerCapture?.(e.pointerId); P.set(e.pointerId, yer(e)); this.uc_?.bit(); this.uc_ = this.hed = null; this.vx = this.vz = 0; ort = merkez(); bas = P.size === 1 ? { p: yer(e), t: performance.now(), oyna: false } : null; son = performance.now(); });
    c.addEventListener('pointermove', e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, yer(e)); const m = merkez(), n = performance.now(); if (bas && !bas.oyna) { if (Math.hypot(m.x - bas.p[0], m.y - bas.p[1]) < 7) return; bas.oyna = true; }
      const [x, z] = this.D(ort.x, ort.y); if (P.size > 1 && ort.u > 10) this.s = Math.max(this.sMin * .8, Math.min(this.sMax * 1.2, this.s * m.u / ort.u)); this.sabitle(m.x, m.y, x, z); const dt = Math.max(8, n - son) / 1000; this.vx = this.vx * .6 + (m.x - ort.x) / dt * .4; this.vz = this.vz * .6 + (m.y - ort.y) / dt * .4; son = n; ort = m; this.oyn = this.son; });
    const birak = e => { if (!P.delete(e.pointerId)) return; const n = performance.now(); if (P.size) { ort = merkez(); bas = null; return; } if (n - son > 70) this.vx = this.vz = 0; if (this.s < this.sMin || this.s > this.sMax) this.yakinlas(1, ort.x, ort.y);
      if (e.type === 'pointerup' && bas && !bas.oyna && n - bas.t < 500) { const [px, py] = bas.p; if (this.ikili && n - this.ikili.t < 300 && Math.hypot(px - this.ikili.p[0], py - this.ikili.p[1]) < 30) { this.ikili = null; this.yakinlas(2.4, px, py); } else { this.ikili = { t: n, p: bas.p }; this.dokun?.(px, py, ...this.D(px, py)); } } bas = null; };
    c.addEventListener('pointerup', birak); c.addEventListener('pointercancel', birak);
    c.addEventListener('wheel', e => { e.preventDefault(); if (!this.kilit) this.yakinlas(Math.exp(-Math.max(-240, Math.min(240, e.deltaY * (e.deltaMode ? 30 : 1))) * .0024), ...yer(e)); }, { passive: false }); }
}

// 24x24 çizgi ikonlar: hem haritada (Path2D) hem listede (svg)
export const IKON = {
  araba: 'M4 17v-4l1.8-5A2 2 0 0 1 7.7 6.6h8.6a2 2 0 0 1 1.900 1.4L20 13v4M4 13h16M3.500 17h17M6.500 17v2M17.500 17v2', tamir: 'M14.700 6.300a4 4 0 0 0-5.400 5.100L4 16.700V20h3.300l5.300-5.300a4 4 0 0 0 5.100-5.400l-2.500 2.500-2.500-.5-.5-2.500z', nisan: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 12a6 6 0 1 0 12 0 6 6 0 1 0-12 0', kutu: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
  moto: 'M3 16.500a3 3 0 1 0 6 0 3 3 0 1 0-6 0M15 16.500a3 3 0 1 0 6 0 3 3 0 1 0-6 0M9 16.500h3l3-6H9l-2 3M15 7h2.500l1 6.500', canta: 'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1', catal: 'M7 3v6a2 2 0 0 0 4 0V3M9 11v10M16 13V3c-1.700 1-2.700 3-2.700 5.500S14.500 13 16 13v8', kahve: 'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h1.500a2.500 2.500 0 0 1 0 5H16M8 3v2M12 3v2',
  arti: 'M12 5v14M5 12h14', okul: 'M3 9l9-4 9 4-9 4zM7 11v4.500c0 1 2.200 2.500 5 2.500s5-1.500 5-2.500V11', agac: 'M12 21v-6M12 3l5 7h-2.500l3 5h-11l3-5H7z', sahne: 'M4 5h16v7a8 8 0 0 1-16 0zM9 9.500h.01M15 9.500h.01M9 13.500a4 4 0 0 0 6 0', dalga: 'M3 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M3 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
  bina: 'M6 21V4h12v17M4 21h16M10 8h.01M14 8h.01M10 12h.01M14 12h.01M10.500 21v-4h3v4', yol: 'M8 3L5 21M16 3l3 18M12 4v3M12 11v3M12 18v3', ev: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', benzin: 'M5 21V5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v16M4 21h11M7.500 8h4M14 11h2a2 2 0 0 1 2 2v3a1.500 1.500 0 0 0 3 0V9l-3-3', dukkan: 'M4 9l1.500-5h13L20 9M5 11v9h14v-9M4 9a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0A2.700 2.700 0 0 0 20 9M10 20v-5h4v5', fabrika: 'M4 20V10l5 3v-3l5 3V5h4l1 15zM8 17h.01M12 17h.01M16 17h.01', traktor: 'M4 15a4 4 0 1 0 8 0 4 4 0 1 0-8 0M16 17a2.500 2.500 0 1 0 5 0 2.500 2.500 0 1 0-5 0M12 16h4M7 11V5h6l1.500 5H19a1 1 0 0 1 1 1v3.500', bayrak: 'M6 21V4M6 5h11l-2.500 3.500L17 12H6', kisi: 'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M5 21a7 7 0 0 1 14 0', igne: 'M12 21c4-5 6.500-8 6.500-11a6.500 6.500 0 1 0-13 0c0 3 2.500 6 6.500 11zM9.500 10a2.500 2.500 0 1 0 5 0 2.500 2.500 0 1 0-5 0',
  ekmek: 'M5 10a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4c0 1-.4 1.700-1 2.200V18H6v-5.800c-.6-.5-1-1.200-1-2.200zM10 10v3M14 10v3', bardak: 'M7 8h10l-1.200 13H8.200zM5.500 8h13M12 8l1.500-5H16', pasta: 'M4 12l13-6a5 5 0 0 1 3 6zM4 12v7h16v-7M4 15.500h16', meyve: 'M12 8c-2-1.500-6.500-1-6.500 4.500S9 20.500 12 19.500c3 1 6.500-1.500 6.500-7S14 6.500 12 8zM12 8c0-2.500 1-4 3-4.500', corba: 'M4 12h16a8 8 0 0 1-16 0zM9 8.500c0-1.500 1.500-1.500 1.500-3.500M13.500 8.500c0-1.500 1.500-1.500 1.500-3.500', hap: 'M5.600 12.600l7-7a4.100 4.100 0 0 1 5.800 5.800l-7 7a4.100 4.100 0 0 1-5.800-5.800zM9.100 9.100l5.800 5.800', kalp: 'M12 20C6 15.500 3.500 12.500 3.500 9A4.300 4.300 0 0 1 12 7.500 4.300 4.300 0 0 1 20.500 9c0 3.500-2.500 6.500-8.500 11z', yatak: 'M3 19V6M3 16h18v3M21 16v-2a4 4 0 0 0-4-4h-7v6M5.200 12a1.500 1.500 0 1 0 3 0 1.500 1.500 0 1 0-3 0', madalya: 'M7 15.500a5 5 0 1 0 10 0 5 5 0 1 0-10 0M9.500 11L6 3h4l2 5 2-5h4l-3.500 8', ampul: 'M9 17.500h6M10 21h4M9 17.500c0-2.500-3-3.500-3-7.500a6 6 0 0 1 12 0c0 4-3 5-3 7.500', para: 'M4 7.500A1.500 1.500 0 0 1 5.500 6H18v3M4 7.500V18a1.500 1.500 0 0 0 1.500 1.500H20V9H5.500A1.500 1.500 0 0 1 4 7.500zM16 14.200h.01', isik: 'M8 3h8v18H8zM12 7h.01M12 12h.01M12 17h.01', etiket: 'M4 4h8l8.500 8.500-8 8L4 12zM8 8h.01', yildiz: 'M12 3.500l2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z', tac: 'M4 18.500h16M4.500 15L3 7l5 3.500L12 5l4 5.500L21 7l-1.500 8z', kamera: 'M3 8.500h4l2-3h6l2 3h4V19H3zM8.500 13.500a3.500 3.500 0 1 0 7 0 3.500 3.500 0 1 0-7 0', saat: 'M3.500 12a8.500 8.500 0 1 0 17 0 8.500 8.500 0 1 0-17 0M12 7v5l3.500 2', kapat: 'M7 7l10 10M17 7L7 17',
};
const _p2 = {}; export const ikonYol = a => _p2[a] ||= new Path2D(IKON[a]);
export const ikonSvg = a => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[a]}"/></svg>`;

// ayrı iş parçacığı olarak açılınca (arkada): önce harita verisi, sonra çizim istekleri gelir
if (ISCI) { let H; onmessage = ({ data: d }) => { if (!Array.isArray(d)) { H = new Harita(d, a => { const o = []; let x = 0, z = 0; for (let i = 0; i < a.length; i += 2) o.push([(x += a[i]) / 4, (z += a[i + 1]) / 4]); return o; }); return; }
  let o = null; try { const [x, z, k, n, css] = d, c = new OffscreenCanvas(n, n); H.sahne(c.getContext('2d', { alpha: false, willReadFrequently: true }), x, z, k, n, n, null, css); o = c.transferToImageBitmap(); } catch { /* null: oyun kendisi çizer */ } postMessage(o, o ? [o] : []); }; }
