/* E-5 sınavı (~10 sn): node tools/atolye/atolye.js --gizli --yer=1500,-2000,2700   sonra   node tools/atolye/de.js -f tools/atolye/e5_sina.js
   1) metrobüs ile E-5 arasındaki duvarda boşluk yok  2) bitişik iki metrobüs yönünün arasında duvar yok  3) trafikteki arabanın yolu hiçbir duvara değmiyor
   4) mermi alçak bariyerin üstünden geçer, bariyere sıkılınca durur */
const yer = (x, z) => Math.round(x) + ',' + Math.round(z), grup = L => { const o = []; for (const p of L) { const b = o.find(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 12); if (b) { b[0] = p[0]; b[1] = p[1]; b[3]++; } else o.push([p[0], p[1], yer(p[0], p[1]), 1]); } return o.map(q => q[2] + ' (' + q[3] + ')'); };
const kes = (a, b, y) => { COLY = y; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return rayDist(a[0], a[1], dx / L, dz / L, L) < L; };
const bosluk = [], orta = [], trafik = []; let nB = 0, nO = 0, nT = 0;
for (const E of RN.edges) { if (E.w.cls !== 'busway' || !E.YL) continue; const F = rnFrame(E); for (let s = 0; s <= E.L; s += 1) { const p = rnAt(E, s); let i = 0; while (i < F.S.length - 1 && F.S[i + 1] < s) i++; const l = E.YL[i], r = E.YR[i], y = E.w.y + p.e, at = o => [p.x + p.lx * o, p.z + p.lz * o];
    if (l && l.cls === 'trunk') { nB++; if (!kes([p.x, p.z], at(l.d), y)) bosluk.push([p.x, p.z]); }
    if (r && r.cls === 'busway' && r.d < 6.6) { nO++; if (kes([p.x, p.z], at(-r.d), y)) orta.push([p.x, p.z]); } } }
if (!TG) buildTrafficGraph(); const yakin = v => v[0] > -800 && v[0] < 3900 && RN.edges.some(E => E.YL && E.w.cls === 'trunk' && E.kb5 !== 0 && Math.hypot(E.R[E.R.length >> 1][0] - v[0], E.R[E.R.length >> 1][1] - v[1]) < E.L / 2 + 20);
TG.ways.forEach((w, wi) => { if (w.cls !== 'trunk' && w.cls !== 'primary') return; for (let j = 0; j + 1 < w.R.length; j++) { if (!yakin(w.R[j])) continue; const d = w.ow || 1; for (const dir of w.ow ? [d] : [1, -1]) for (let lane = 0; lane < 4; lane++) { const c = { w: wi, i: dir > 0 ? j : j + 1, dir, lane, s: 0 }; let P = null; tPos(c); for (let s = 0; ; s += 3) { c.s = Math.min(s, c.L); tPos(c); const p = [c.tx2, c.tz2], y = tSev(w, p[0], p[1]), ux = Math.sin(c.ty2), uz = Math.cos(c.ty2); nT++;
        for (const o of [-0.85, 0.85]) if (P && kes([P[0] - uz * o, P[1] + ux * o], [p[0] - uz * o, p[1] + ux * o], y)) { trafik.push([...p]); break; } P = p; if (s >= c.L) break; } } } });
/* mermi: metrobüs yolunda durup E-5'e bak */
const at0 = (x => { let b = null; for (const E of RN.edges) if (E.w.cls === 'busway' && E.YL) for (let s = 0; s < E.L; s += 5) { const p = rnAt(E, s), d = Math.hypot(p.x - x[0], p.z - x[1]); if (Math.abs(p.e) < 0.01 && (!b || d < b.d)) b = { d, p }; } return b.p; })([2300, -1390]); COLY = 0.17;
const V = (x, y, z) => new THREE.Vector3(x, y, z), sik = dy => { const d = V(at0.lx, dy, at0.lz).normalize(), h = traceShot(V(at0.x, 1.6, at0.z), d, 30); return [h.kind, +h.t.toFixed(1)]; };
return { olculen: { nB, nO, nT }, bosluk: grup(bosluk), orta: grup(orta), trafik: grup(trafik), mermi: { duz: sik(0), duvara: sik(-0.45) } };
