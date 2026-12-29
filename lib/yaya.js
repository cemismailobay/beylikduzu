/* YAYA AKLI: yayalar gerçek yol bularak yürür. Yol bulma Recast/Detour, ayrı işçide (lib/recast/isci.js) çalışır: oyun karesi beklemez. İşçi açılamazsa game.js'teki eski düz yürüyüş sürer.
   Kapatma: ?kapat=yaya. Yalnız odayı kuran (ya da tek oyuncu) çalıştırır; ötekiler yayayı ağdan alır. Ayrıntı docs/MOBIL-VE-PC.md Dev 68 */
const KARO = 48, PAY = 2, UZAK = 240, YOL = 3, ZEBRA = 4, OTOYOL = 5, GECIT = 6;
const yolMu = a => a === YOL || a === ZEBRA || a === OTOYOL || a === GECIT;

/** ort: { colGrid, CG, bGrid, BG, roadGrid, RG, mask(): MK, blocked, inHole, zebra: [[x, z, yolun solu x, z, sol, sağ yarı en]], bolge(): [parçalar, ızgara], isin(x, z, dx, dz, en), araclar(): dizi } */
export function yayaAkil(ort) {
  let W = null, hazir = false, no = 0, oyuncu = []; const bek = new Map(), karolar = new Map(), kuyruk = [], Y = { ok: true, ms: 0, enMs: 0, karo: 0, yol: 0, hata: 0 };
  const kapat = e => { console.warn('yaya işçisi kapandı', e?.message || e); W?.terminate(); W = null; Y.ok = hazir = false; bek.clear(); kuyruk.length = 0; };
  try { W = new Worker(new URL('./recast/isci.js?v=1', import.meta.url), { type: 'module' }); W.onerror = kapat;
    W.onmessage = e => { const m = e.data; if (m.hazir) { hazir = true; return; } if (m.oldu) return kapat(m.oldu); if (m.hata) { Y.hata++; Y.son = m.hata; } if (m.karo) { Y.karo++; Y.ms += m.ms; Y.enMs = Math.max(Y.enMs, m.ms); } if (m.bel) Y.bel = m.bel;
      if (m.no) { Y.yol++; const q = bek.get(m.no); bek.delete(m.no); if (q?.is === m.no) { q.is = 0; q.yol = m.y; q.yi = 1; q.yokT = m.y ? 0 : 2; } } }; } catch (e) { kapat(e); }

  /* bir karonun engelleri ve zemin türleri: [alan, köşe sayısı, x, z, ...]; alan 0 = girilmez */
  function topla(i, j) { const x0 = i * KARO - PAY, z0 = j * KARO - PAY, x1 = x0 + KARO + 2 * PAY, z1 = z0 + KARO + 2 * PAY, P = [], S = new Set();
    const goz = (G, c, f) => { S.clear(); for (let a = Math.floor(x0 / c); a <= Math.floor(x1 / c); a++) for (let b = Math.floor(z0 / c); b <= Math.floor(z1 / c); b++) for (const s of G.get(a * 100000 + b) || []) if (!S.has(s)) { S.add(s); f(s); } };
    const serit = (alan, s, hw) => { if (Math.min(s[0], s[2]) - hw > x1 || Math.max(s[0], s[2]) + hw < x0 || Math.min(s[1], s[3]) - hw > z1 || Math.max(s[1], s[3]) + hw < z0) return; const L = Math.hypot(s[2] - s[0], s[3] - s[1]) || 1, u = (s[2] - s[0]) / L * hw, v = (s[3] - s[1]) / L * hw; P.push(alan, 4, s[0] - u - v, s[1] - v + u, s[2] + u - v, s[3] + v + u, s[2] + u + v, s[3] + v - u, s[0] - u + v, s[1] - v - u); };
    goz(ort.colGrid, ort.CG, s => { if (s.hy === undefined || (s.hy >= -1 && s.hy <= 2.2)) serit(0, s, 0.18); });
    goz(ort.bGrid, ort.BG, o => { if (o.x0 < x1 && o.x1 > x0 && o.z0 < z1 && o.z1 > z0 && o.R.length > 2 && o.R.length < 1000) { P.push(0, o.R.length); for (const v of o.R) P.push(v[0], v[1]); } });
    const kare = (c, dolu) => { for (let z = Math.floor(z0 / c) * c; z < z1; z += c) for (let x = Math.floor(x0 / c) * c, b = null; ; x += c) { const d = x < x1 && dolu(x + c / 2, z + c / 2); if (d && b === null) b = x; if (!d && b !== null) { P.push(0, 4, b, z, x, z, x, z + c, b, z + c); b = null; } if (x >= x1) break; } };
    kare(4, ort.blocked); if (ort.delik()) kare(2, ort.inHole);
    goz(ort.roadGrid, ort.RG, s => { if (s[4] > s[5]) serit(2, s, s[4]); serit(s[6] ? OTOYOL : YOL, s, s[5] + 0.35); }); /* 35 cm pay: bordürün tam üstünden yürümesin */
    /* zebrası olmayan yolda ~20 m'de bir dik geçiş şeridi: yoksa yolun ortasından çapraz yürüyorlardı */ goz(ort.roadGrid, ort.RG, s => { if (s[6]) return; const L = Math.hypot(s[2] - s[0], s[3] - s[1]); if (L < 5) return; const u = (s[2] - s[0]) / L, v = (s[3] - s[1]) / L, n = Math.max(1, Math.round(L / 20)), e = s[5] - 0.8; for (let k = 0; k < n; k++) { const x = s[0] + (s[2] - s[0]) * (k + 0.5) / n, z = s[1] + (s[3] - s[1]) * (k + 0.5) / n; if (x > x0 - 9 && x < x1 + 9 && z > z0 - 9 && z < z1 + 9) serit(GECIT, [x - v * e, z + u * e, x + v * e, z - u * e], 1.4); } });
    for (const g of ort.zebra) if (g[0] > x0 - 12 && g[0] < x1 + 12 && g[1] > z0 - 12 && g[1] < z1 + 12) serit(ZEBRA, [g[0] + g[2] * g[4], g[1] + g[3] * g[4], g[0] - g[2] * g[5], g[1] - g[3] * g[5]], 1.7);
    return new Float32Array(P); }

  /* yol iste: gereken karolar sırayla (karede en çok bir tane) hazırlanır, sonra soru gider */
  function sor(q, tur, bx, bz) { if (q.is || !hazir || bek.size > 40) return; const n = q.is = ++no, r = tur === 'kac' ? 48 : 16; q.yt = tur; q.yol = null; bek.set(n, q);
    const x0 = tur === 'kac' ? q.x : Math.min(q.x, bx), x1 = tur === 'kac' ? q.x : Math.max(q.x, bx), z0 = tur === 'kac' ? q.z : Math.min(q.z, bz), z1 = tur === 'kac' ? q.z : Math.max(q.z, bz), K = [];
    for (let i = Math.floor((x0 - r) / KARO); i <= Math.floor((x1 + r) / KARO); i++) for (let j = Math.floor((z0 - r) / KARO); j <= Math.floor((z1 + r) / KARO); j++) K.push([i, j]);
    const is = { K, m: { no: n, tur, a: [q.x, q.z], b: [bx, bz] } }; tur === 'gez' ? kuyruk.push(is) : kuyruk.unshift(is); }
  /** her karede bir kez (oyuncuların yerleriyle) */
  Y.adim = P => { oyuncu = P; if (!hazir) return; const s = kuyruk[0]; if (s) { const k = s.K.find(k => { const v = karolar.get(k[0] + ',' + k[1]); return !v || v.kirli; }); if (k) { const t = performance.now(), p = topla(k[0], k[1]); Y.enTop = Math.max(Y.enTop || 0, performance.now() - t); karolar.set(k[0] + ',' + k[1], k); W.postMessage({ karo: k, P: p }, [p.buffer]); } else { kuyruk.shift(); W.postMessage(s.m); } }
    else if (karolar.size > 24) for (const [a, k] of karolar) if (P.every(p => Math.hypot(p[0] - (k[0] + 0.5) * KARO, p[1] - (k[1] + 0.5) * KARO) > UZAK)) { karolar.delete(a); W.postMessage({ sil: k }); break; } };
  /** duvar ya da bina değişti: o karolar bir daha gerekince yeniden kurulur */
  Y.kirli = (x0, z0, x1, z1) => { for (const k of karolar.values()) if (k[0] * KARO < x1 + PAY && (k[0] + 1) * KARO > x0 - PAY && k[1] * KARO < z1 + PAY && (k[1] + 1) * KARO > z0 - PAY) k.kirli = 1; };
  Y.zebrada = (x, z) => ort.zebra.some(g => { const dx = x - g[0], dz = z - g[1], o = dx * g[2] + dz * g[3]; return Math.abs(dx * g[3] - dz * g[2]) < 2.2 && o < g[4] + 0.5 && o > -g[5] - 0.5; });
  Y.bellek = () => W?.postMessage({ no: 0, a: [0, 0], b: [0, 0], bel: 1 });

  /* gezinti hedefi: 35-110 m ötede bir kaldırım noktası */
  function hedef(q) { const [S, G] = ort.bolge(), ci = Math.floor(q.x / 100), cj = Math.floor(q.z / 100); for (let k = 0; k < 24; k++) { const a = G.get((ci + Math.floor(Math.random() * 3) - 1) * 1000 + cj + Math.floor(Math.random() * 3) - 1); if (!a) continue;
      const [A, B, hw, L] = S[a[Math.floor(Math.random() * a.length)]], t = Math.random(), sd = Math.random() < 0.5 ? 1 : -1, x = A[0] + (B[0] - A[0]) * t - (B[1] - A[1]) / L * hw * sd, z = A[1] + (B[1] - A[1]) * t + (B[0] - A[0]) / L * hw * sd, d = Math.hypot(x - q.x, z - q.z); if (d > 35 && d < 110 && !ort.blocked(x, z)) return [x, z]; } return null; }
  /* (x, z) → (u, v) geçişi süresince o çizgiye araba geliyor mu */
  function gelen(x, z, u, v, hiz) { const mx = (x + u) / 2, mz = (z + v) / 2, yari = Math.hypot(u - x, v - z) / 2, sure = Math.min(6, yari * 2 / hiz + 0.8); for (const c of ort.araclar()) { if (Math.abs(c.v) < 0.8) continue; const s = Math.sign(c.v), fx = Math.sin(c.yaw) * s, fz = Math.cos(c.yaw) * s, dx = mx - c.x, dz = mz - c.z, on = dx * fx + dz * fz; if (on > -2 && on < Math.abs(c.v) * sure + 4 && Math.abs(dx * fz - dz * fx) < yari + 2) return true; } return false; }

  /** yürüyen, kaçan ya da kovalayan yaya q'nun yönünü (q.dx, q.dz) yazar; dönen: hız (0 = duruyor), null = yol yok, eski yürüyüş */
  Y.yon = (q, dt, tur, bx, bz, hiz, peds) => { if (!Y.ok) return null;
    if (q.yt !== tur || (tur === 'kac' && (q.ybx !== bx || q.ybz !== bz))) { if (q.is) { bek.delete(q.is); q.is = 0; } q.yol = null; q.yt = tur; q.dur = 0; q.yokT = 0; q.ybx = bx; q.ybz = bz; q.tak = 0; }
    if (q.yokT > 0) { q.yokT -= dt; return null; }
    if (tur === 'kov' && (q.yen = (q.yen || 0) - dt) < 0 && !q.is) { const y = q.yol, i = q.yi; sor(q, tur, bx, bz); q.yol = y; q.yi = i; q.yen = 0.8; } /* rakip kımıldıyor: eski yolda yürürken yenisi gelir */
    if (!q.yol) { if (!q.is) { const h = tur === 'gez' ? hedef(q) : [bx, bz]; if (!h) return null; sor(q, tur, h[0], h[1]); } if (tur !== 'gez') return null; q.bekT = (q.bekT || 0) + dt; return q.bekT > 4 ? null : 0; }
    q.bekT = 0; if (q.dur > 0) { q.dur -= dt; return 0; }
    const A = q.yol, n = A.length / 3; let i = q.yi; const vardi = () => { const dx = q.x - A[i * 3], dz = q.z - A[i * 3 + 1], d = Math.hypot(dx, dz); return d < (tur === 'gez' ? 0.45 : 0.8) || (d < 3 && i < n - 1 && dx * (A[i * 3 + 3] - A[i * 3]) + dz * (A[i * 3 + 4] - A[i * 3 + 1]) > 0); }; /* yanından geçtiyse geri dönmesin */ while (i < n && vardi()) { i++; if (tur === 'gez' && i < n && yolMu(A[(i - 1) * 3 + 2]) && !yolMu(A[(i - 2) * 3 + 2])) { q.gec = i - 1; break; } } q.yi = i;
    if (i >= n) { q.yol = null; if (tur === 'gez' && Math.random() < 0.6) { q.dur = 1.5 + Math.random() * 4; return 0; } return tur === 'gez' ? 0 : null; }
    if (q.gec) { /* kaldırımın kenarında: karşıya kadar boş mu */ let s = i; while (s < n - 1 && yolMu(A[s * 3 + 2])) s++; const u = A[s * 3], v = A[s * 3 + 1]; q.dx = u - q.x; q.dz = v - q.z; if (gelen(q.x, q.z, u, v, hiz * 1.3)) { q.dur = 0.25; q.gecT = (q.gecT || 0) + 0.25; if (q.gecT > 14) { q.gec = q.gecT = 0; q.yol = null; } return 0; } q.gec = q.gecT = 0; }
    let ax = A[i * 3] - q.x, az = A[i * 3 + 1] - q.z; const al = Math.hypot(ax, az) || 1; ax /= al; az /= al;
    /* önündeki yayaya ve oyuncuya çarpmadan sağından geç */ const sav = (x, z) => { const dx = x - q.x, dz = z - q.z, d2 = dx * dx + dz * dz; if (d2 < 2.6 && d2 > 1e-4 && dx * ax + dz * az > 0) { const k = 0.9 * (1.6 - Math.sqrt(d2)); ax -= az * k; az += ax * k; } }; for (const o of peds) if (o !== q && o.st !== 'dead') sav(o.x, o.z); if (tur !== 'kov') for (const o of oyuncu) sav(o[0], o[1]);
    /* takıldıysa (park etmiş araba, sonradan konan eşya) önce yana, sonra yeni yol */ const git = Math.hypot(q.x - (q.sx ?? q.x), q.z - (q.sz ?? q.z)); q.sx = q.x; q.sz = q.z; q.tak = Math.max(0, (q.tak || 0) + (git < hiz * dt * 0.35 ? dt : -dt * 0.5)); if (q.tak > 0.5 && !(q.yanT > 0)) { q.yanT = 0.9; q.yan = -(q.yan || 1); q.tak = 0; if ((q.kez = (q.kez || 0) + 1) > 2) { q.kez = 0; q.yol = null; } }
    if (q.yanT > 0) { q.yanT -= dt; const t = ax; ax = ax * 0.25 - az * q.yan; az = az * 0.25 + t * q.yan; }
    const l = Math.hypot(q.dx, q.dz) || 1, k = Math.min(1, dt * (tur === 'gez' ? 7 : 11)); q.dx = q.dx / l + (ax - q.dx / l) * k; q.dz = q.dz / l + (az - q.dz / l) * k;
    return tur === 'gez' && yolMu(A[(i - 1) * 3 + 2]) ? hiz * 1.3 : hiz; };
  return Y; }
