// Araba modeli dönüştürücü: glb -> oyunun kullandığı küçük .bin (boya / detay / 4 cam) + ölçüler
// node conv.mjs <ad> <girdi.glb> <çıktı.bin>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier as MS } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'fs';
import { CFG } from './carcfg.mjs';
const [name, inp, out] = process.argv.slice(2); const cfg = { ...CFG[name], ...(process.env.CFGX ? JSON.parse(process.env.CFGX) : {}) }; // CFGX: denemeler için ayar üstüne yazma await MS.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(inp); const root = doc.getRoot();
const lin = v => v; // glTF baseColorFactor ve dokular: doku sRGB, faktör doğrusal
const s2l = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const texCache = new Map();
async function texOf(t) { if (!t) return null; if (texCache.has(t)) return texCache.get(t); const { data, info } = await sharp(Buffer.from(t.getImage())).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); const r = { data, w: info.width, h: info.height }; texCache.set(t, r); return r; }
const sample = (T, u, v) => { let x = Math.floor((u - Math.floor(u)) * T.w), y = Math.floor((v - Math.floor(v)) * T.h); x = Math.min(T.w - 1, Math.max(0, x)); y = Math.min(T.h - 1, Math.max(0, y)); const i = (y * T.w + x) * 4; return [s2l(T.data[i] / 255), s2l(T.data[i + 1] / 255), s2l(T.data[i + 2] / 255), T.data[i + 3] / 255]; };
// ---- 1) tüm üçgenleri oyun koordinatına al
const tris = []; // {p:[9], c:[9], cls, mat, node}
const mul = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
for (const node of root.listNodes()) { const mesh = node.getMesh(); if (!mesh) continue; const W = node.getWorldMatrix(), flip = (W[0] * (W[5] * W[10] - W[6] * W[9]) - W[4] * (W[1] * W[10] - W[2] * W[9]) + W[8] * (W[1] * W[6] - W[2] * W[5])) < 0; let chain = []; for (let p = node; p; p = p.getParentNode && p.getParentNode()) chain.push(p.getName()); chain = chain.join('/');
  for (const [pi, prim] of mesh.listPrimitives().entries()) { const mat = prim.getMaterial(), mn = mat ? mat.getName() : '', P = prim.getAttribute('POSITION'), UV = prim.getAttribute('TEXCOORD_0'), I = prim.getIndices();
    const ov = cfg.col && cfg.col[mn], base = ov ? [...ov, 1] : mat ? mat.getBaseColorFactor() : [1, 1, 1, 1], T = !ov && mat ? await texOf(mat.getBaseColorTexture()) : null, blend = mat && mat.getAlphaMode() === 'BLEND';
    let cls = cfg.cls(mn, chain, pi); if (cls === 'drop') continue; const ovc = cfg.colOf && cfg.colOf(mn, chain);
    const n = I ? I.getCount() : P.getCount(), idx = k => I ? I.getScalar(k) : k, a = [0, 0, 0], uv = [0, 0], NA = prim.getAttribute('NORMAL'), na = [0, 0, 0];
    for (let t = 0; t < n; t += 3) { const p = [], c = [], nn = [];
      for (let k = 0; k < 3; k++) { const v = idx(t + k); P.getElement(v, a); const w = mul(W, a[0], a[1], a[2]); p.push(...cfg.toGame(w[0], w[1], w[2]));
        if (NA) { NA.getElement(v, na); const o = mul(W, 0, 0, 0), q = mul(W, na[0], na[1], na[2]), g = cfg.toGame(q[0] - o[0], q[1] - o[1], q[2] - o[2]), l = Math.hypot(...g) || 1; nn.push(g[0] / l, g[1] / l, g[2] / l); }
        let col = ovc ? ovc.slice() : [base[0], base[1], base[2]]; if (!ovc && T && UV) { UV.getElement(v, uv); const s = sample(T, uv[0], uv[1]); col = [col[0] * s[0], col[1] * s[1], col[2] * s[2]]; } c.push(...col); }
      let fl = flip; if (NA && cfg.fixWind) { const ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2], gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx; if (gx * (nn[0] + nn[3] + nn[6]) + gy * (nn[1] + nn[4] + nn[7]) + gz * (nn[2] + nn[5] + nn[8]) < 0) fl = true; else fl = false; } // fixWind: sarımı modelin normaline göre düzelt
      if (fl) { for (const A of [p, c, nn]) for (let k = 0; k < 3 && A.length; k++) { const t = A[3 + k]; A[3 + k] = A[6 + k]; A[6 + k] = t; } } // aynalı düğüm (negatif ölçek): sarım ters
      tris.push({ p, c, n: NA ? nn : null, cls, mat: mn, blend, chain }); } } }
console.log('ham üçgen', tris.length);
// ---- 2) hizala: x ortada, z gövde ortası 0, zemin 0 (teker altı) ya da gövde altı = cfg.y0
const bb = (list, f = () => true) => { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const t of list) if (f(t)) for (let i = 0; i < 9; i++) { const a = i % 3; if (t.p[i] < b[a]) b[a] = t.p[i]; if (t.p[i] > b[a + 3]) b[a + 3] = t.p[i]; } return b; };
if (cfg.len) { const b0 = bb(tris, t => t.cls !== 'wheel'), k = cfg.len / (b0[5] - b0[2]); for (const t of tris) for (let i = 0; i < 9; i++) t.p[i] *= k; console.log('ölçek', k.toFixed(4)); }
const body = bb(tris, t => t.cls !== 'wheel'); const all = bb(tris);
const off = [-(body[0] + body[3]) / 2, cfg.wheels ? -all[1] : cfg.y0 - body[1], -(body[2] + body[5]) / 2]; if (cfg.zOff) off[2] += cfg.zOff;
for (const t of tris) for (let i = 0; i < 9; i++) t.p[i] += off[i % 3];
const cen0 = t => [(t.p[0] + t.p[3] + t.p[6]) / 3, (t.p[1] + t.p[4] + t.p[7]) / 3, (t.p[2] + t.p[5] + t.p[8]) / 3];
if (cfg.refine) for (const t of tris) cfg.refine(t, cen0(t));
// pencere camı: ön/arka uçlardaki "cam" far/stop camıdır
{ const zf = body[5] + off[2] - 0.55, zr = body[2] + off[2] + 0.45; for (const t of tris) if (t.cls === 'glass') { const c = cen0(t); if ((c[2] > zf || c[2] < zr) && c[1] < (cfg.lensY ?? 9)) t.cls = 'lens'; } }
const cen =t => [(t.p[0] + t.p[3] + t.p[6]) / 3, (t.p[1] + t.p[4] + t.p[7]) / 3, (t.p[2] + t.p[5] + t.p[8]) / 3];
const fnorm = t => { const p = t.p, ux = p[3] - p[0], uy = p[4] - p[1], uz = p[5] - p[2], vx = p[6] - p[0], vy = p[7] - p[1], vz = p[8] - p[2]; const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l, l / 2]; };
// ---- 3) tekerler: modelde varsa yerinden ölç, yoksa cfg'den
let WH; if (cfg.wheels) { const wt = tris.filter(t => t.cls === 'wheel'), q = {}; for (const t of wt) { const c = cen(t), k = (c[2] > 0 ? 'f' : 'r'); (q[k] = q[k] || []).push(t); }
  const core = l => { const zs = l.map(t => cen(t)[2]).sort((a, b) => a - b), zm = zs[zs.length >> 1]; return l.filter(t => Math.abs(cen(t)[2] - zm) < 0.42 && cen(t)[1] < 0.8); };
  const wf = bb(core(q.f)), wr = bb(core(q.r)); WH ={ wf: (wf[2] + wf[5]) / 2, wr: (wr[2] + wr[5]) / 2, wR: ((wf[4] - wf[1]) + (wr[4] - wr[1])) / 4, wy: ((wf[1] + wf[4]) + (wr[1] + wr[4])) / 4 }; }
else WH = Object.assign({}, cfg.wheelsAt);
const halfW = (() => { let m = 0; for (const t of tris) if (t.cls === 'paint') { const c = cen(t); if (c[1] > 0.45 && c[1] < 0.8 && c[2] < WH.wf - WH.wR - 0.1 && c[2] > WH.wr + WH.wR + 0.1) m = Math.max(m, Math.abs(c[0])); } return m; })();
console.log('teker', JSON.stringify(WH), 'yarı genişlik', halfW.toFixed(3));
// ---- 4) ayıkla: teker bölgesi, kabin içi, plaka, alt lensler
const plates = { f: null, r: null }; const keep = [];
const cab = cfg.cabin; // [x iç, y alt, y üst, z ön, z arka]
for (const t of tris) { const c = cen(t), ax = Math.abs(c[0]);
  if (t.cls === 'wheel') continue;
  if (ax > halfW - 0.45 && Math.hypot(c[1] - WH.wy, c[2] - (c[2] > 0 ? WH.wf : WH.wr)) < WH.wR + 0.025) continue;
  if (t.cls === 'plate') { const k = c[2] > 0 ? 'f' : 'r'; const b = plates[k] || (plates[k] = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); for (let i = 0; i < 9; i++) { const a = i % 3; b[a] = Math.min(b[a], t.p[i]); b[a + 3] = Math.max(b[a + 3], t.p[i]); } continue; }
  if (t.cls === 'glass' && c[1] < cfg.belt0) { if (cfg.lens === 'drop') continue; t.cls = 'det'; }
  if (t.cls === 'lens') continue;
  if (t.cls !== 'paint' && t.cls !== 'glass' && cab && ax < cab[0] && c[1] > cab[1] && c[1] < cab[2] && c[2] < cab[3] && c[2] > cab[4]) { if (cfg.inside) t.cls = 'in'; else continue; }
  if (cfg.post) cfg.post(t, c); if (t.cls === 'drop') continue;
  if (cfg.cullIn && t.cls === 'paint') { const n = fnorm(t), d = [c[0], c[1] - 0.6, c[2] * 0.35], l = Math.hypot(...d) || 1; if ((n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l < -cfg.cullIn) continue; }
  keep.push(t); }
// ---- 5) cam 4 parçaya: 0 ön, 1 arka, 2 sol (+x), 3 sağ (-x)
for (const t of keep) if (t.cls === 'glass') { const n = fnorm(t), c = cen(t); t.q = Math.abs(n[0]) > 0.55 && Math.abs(c[0]) > 0.35 ? (c[0] > 0 ? 2 : 3) : (c[2] > (cfg.glassMid ?? 0) ? 0 : 1); }
// ---- 6) ölçüler (oyunun parça/iç mekân/plaka hesapları için)
const sel = f => keep.filter(f), bbx = l => bb(l);
const pb = bbx(sel(t => t.cls === 'paint')), ab = bbx(keep), lowG = t => cen(t)[1] < pb[4] - 0.07;
const g0 = sel(t => t.q === 0 && Math.abs(fnorm(t)[2]) > 0.3 && lowG(t)), g1 = sel(t => t.q === 1 && Math.abs(fnorm(t)[2]) > 0.3 && lowG(t)), gs = sel(t => t.q >= 2);
const B0 = bbx(g0), B1 = bbx(g1), BS = bbx(gs);
const topAt = (z0, z1) => { let m = -1e9; for (const t of keep) if (t.cls === 'paint') { const c = cen(t); if (c[2] > z0 && c[2] < z1 && Math.abs(c[0]) < 0.4) m = Math.max(m, c[1]); } return m; };
const S = { f: +ab[5].toFixed(3), r: +ab[2].toFixed(3), y0: +(cfg.y0 ?? Math.max(0.2, pb[1] + 0.02)).toFixed(3), h: +pb[4].toFixed(3), W: +(halfW * 2).toFixed(3), wR: +WH.wR.toFixed(3), wf: +WH.wf.toFixed(3), wr: +WH.wr.toFixed(3),
  zA: +B0[5].toFixed(3), zB: +B0[2].toFixed(3), zC: +B1[5].toFixed(3), zD: +B1[2].toFixed(3), belt: +BS[1].toFixed(3) };
// iç tavan yüksekliği: tavan bölgesini ızgaraya böl, her hücrenin en üst boya noktası; bunların en alçağı (iç tavan bunun altında kalmalı)
{ const xr = S.W / 2 * 0.62, z0 = Math.max(S.zC, S.r + 0.3) + 0.12, z1 = S.zB - 0.12, cell = new Map();
  for (const t of keep) if (t.cls === 'paint') { const c = cen(t); if (Math.abs(c[0]) > xr || c[2] < z0 || c[2] > z1 || c[1] < S.belt) continue; const k = Math.floor((c[0] + xr) / (xr / 3)) + ',' + Math.floor((c[2] - z0) / ((z1 - z0) / 6)); cell.set(k, Math.max(cell.get(k) ?? -9, c[1])); }
  S.hIn = +(Math.min(...cell.values()) - 0.05).toFixed(3); }
S.hood = +topAt(S.zA + 0.15, S.f - 0.35).toFixed(3); S.tail = +topAt(S.r + 0.12, S.zD - 0.08).toFixed(3); if (cfg.Sfix) Object.assign(S, cfg.Sfix);
// kabin içi (koltuk, torpido, direksiyon...): cfg.inside ise ayrı 'inside' parçası olur (oyun kendi kutu iç mekânı yerine bunu kullanır), değilse atılır
{ const cb = cfg.cabin || [S.W / 2 - 0.13, S.y0 + 0.1, S.h - 0.03, S.zA + 0.08, S.zD + 0.04]; let n0 = keep.length;
  for (let i = keep.length - 1; i >= 0; i--) { const t = keep[i]; if (t.cls !== 'det') continue; const c = cen(t); if (Math.abs(c[0]) < cb[0] && c[1] > cb[1] && c[1] < cb[2] && c[2] < cb[3] && c[2] > cb[4]) { if (cfg.inside) t.cls = 'in'; else keep.splice(i, 1); } }
  /* iç mekân renk haritası: cfg.inCol(merkez) parça rengini verir (modelde renk yoksa koltuk/torpido/direksiyon ayrı boyanır) */
  if (cfg.inCol) for (const t of keep) if (t.cls === 'in') { const v = cfg.inCol(cen(t), t); if (v) for (let k = 0; k < 9; k++) t.c[k] = v[k % 3]; }
  if (process.env.INMAP) { const g = new Map(); let n = 0; for (const t of keep) if (t.cls === 'in') { const c = cen(t); const k = Math.round(c[0] / 0.08) + ',' + Math.round(c[2] / 0.08); g.set(k, Math.max(g.get(k) ?? -9, c[1])); } const ch = ' .:-=+*#%@'; for (let z = 30; z >= -30; z--) { let row = String((z * 0.08).toFixed(2)).padStart(6) + ' '; for (let x = -12; x <= 12; x++) { const y = g.get(x + ',' + z); row += y == null ? ' ' : ch[Math.max(1, Math.min(9, Math.round((y - 0.3) / 0.12)))]; } console.log(row); } }
  console.log(cfg.inside ? 'kabin içi ayrıldı' : 'kabin içi atıldı', cfg.inside ? keep.filter(t => t.cls === 'in').length : n0 - keep.length); }
const pl = {}; for (const k of ['f', 'r']) if (plates[k]) { const b = plates[k]; pl[k] = [+((b[1] + b[4]) / 2).toFixed(3), +(k === 'f' ? b[5] : b[2]).toFixed(3)]; }
if (cfg.pl) Object.assign(pl, cfg.pl); console.log('S', JSON.stringify(S), 'plaka', JSON.stringify(pl));
// ---- 7) sınıf başına kaynak, sadeleştir, kırık-açılı normal, yaz
// modelin kendi normalleri varsa: konum+normal(+renk) ile kaynak, normal ağırlıklı sadeleştir, normalleri koru
function buildN(list, target, withCol) { const key = new Map(), pos = [], att = [], idx = [], q = v => Math.round(v * 2000), stride = withCol ? 6 : 3;
  for (const t of list) for (let k = 0; k < 3; k++) { const x = t.p[k * 3], y = t.p[k * 3 + 1], z = t.p[k * 3 + 2], nx = t.n[k * 3], ny = t.n[k * 3 + 1], nz = t.n[k * 3 + 2];
    let kk = q(x) + ',' + q(y) + ',' + q(z) + '|' + Math.round(nx * 30) + ',' + Math.round(ny * 30) + ',' + Math.round(nz * 30); if (withCol) kk += '|' + Math.round(t.c[k * 3] * 40) + ',' + Math.round(t.c[k * 3 + 1] * 40) + ',' + Math.round(t.c[k * 3 + 2] * 40);
    let i = key.get(kk); if (i === undefined) { i = pos.length / 3; key.set(kk, i); pos.push(x, y, z); att.push(nx, ny, nz); if (withCol) att.push(t.c[k * 3], t.c[k * 3 + 1], t.c[k * 3 + 2]); } idx.push(i); }
  let I = new Uint32Array(idx); const P = new Float32Array(pos), A = new Float32Array(att);
  if (I.length / 3 > target) { const tgt = Math.floor(target) * 3, er = cfg.err ?? 0.02, w = withCol ? [0.5, 0.5, 0.5, 0.6, 0.6, 0.6] : [0.5, 0.5, 0.5];
    [I] = MS.simplifyWithAttributes(I, P, 3, A, stride, w, null, tgt, er, cfg.flags ?? ['Prune']); if (I.length / 3 > target * 1.3) [I] = MS.simplifySloppy(I, P, 3, null, tgt, 0.05); }
  const used = new Map(), oP = [], oN = [], oC = [], oI = [];
  for (const v of I) { let o = used.get(v); if (o === undefined) { o = oP.length / 3; used.set(v, o); oP.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); const nx = A[v * stride], ny = A[v * stride + 1], nz = A[v * stride + 2], l = Math.hypot(nx, ny, nz) || 1; oN.push(nx / l, ny / l, nz / l); if (withCol) oC.push(A[v * stride + 3], A[v * stride + 4], A[v * stride + 5]); else oC.push(1, 1, 1); } oI.push(o); }
  return { P: oP, N: oN, C: oC, I: oI }; }
function build(list, target, withCol) { if (!cfg.noSrcN && list.length && list.every(t => t.n)) return buildN(list, target, withCol); const key = new Map(), pos = [], col = [], idx = []; const q = v => Math.round(v * 2000);
  for (const t of list) for (let k = 0; k < 3; k++) { const x = t.p[k * 3], y = t.p[k * 3 + 1], z = t.p[k * 3 + 2], r = t.c[k * 3], g = t.c[k * 3 + 1], b = t.c[k * 3 + 2];
    const kk = q(x) + ',' + q(y) + ',' + q(z) + (withCol ? ',' + Math.round(r * 40) + ',' + Math.round(g * 40) + ',' + Math.round(b * 40) : ''); let i = key.get(kk); if (i === undefined) { i = pos.length / 3; key.set(kk, i); pos.push(x, y, z); col.push(r, g, b); } idx.push(i); }
  let I = new Uint32Array(idx); const P = new Float32Array(pos);
  if (I.length / 3 > target) { const tgt = Math.floor(target) * 3; const er = cfg.err ?? 0.02; [I] = withCol ? MS.simplifyWithAttributes(I, P, 3, new Float32Array(col), 3, [0.6, 0.6, 0.6], null, tgt, er, cfg.flags ?? ['Prune']) : MS.simplify(I, P, 3, tgt, er, cfg.flags ?? ['Prune']);
    if (I.length / 3 > target * 1.3) [I] = MS.simplifySloppy(I, P, 3, null, tgt, 0.05); }
  // kırık açılı normaller: köşedeki yüzlerden açısı 40°'den küçük olanların ortalaması
  const nt = I.length / 3, FN = new Float32Array(nt * 3); for (let f = 0; f < nt; f++) { const a = I[f * 3] * 3, b = I[f * 3 + 1] * 3, c = I[f * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; FN[f * 3] = uy * vz - uz * vy; FN[f * 3 + 1] = uz * vx - ux * vz; FN[f * 3 + 2] = ux * vy - uy * vx; }
  const inc = new Map(); for (let f = 0; f < nt; f++) for (let k = 0; k < 3; k++) { const v = I[f * 3 + k]; let l = inc.get(v); if (!l) inc.set(v, l = []); l.push(f); }
  const unit = f => { const x = FN[f * 3], y = FN[f * 3 + 1], z = FN[f * 3 + 2], l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }, cos = Math.cos((cfg.crease ?? 40) * Math.PI / 180);
  const oP = [], oN = [], oC = [], oI = [], vmap = new Map();
  for (let f = 0; f < nt; f++) { const nf = unit(f); for (let k = 0; k < 3; k++) { const v = I[f * 3 + k]; let n = [0, 0, 0]; for (const g of inc.get(v)) { const ng = unit(g); if (ng[0] * nf[0] + ng[1] * nf[1] + ng[2] * nf[2] > cos) { n[0] += FN[g * 3]; n[1] += FN[g * 3 + 1]; n[2] += FN[g * 3 + 2]; } }
      const l = Math.hypot(...n) || 1; n = n.map(x => x / l); const kk = v + ':' + Math.round(n[0] * 20) + ',' + Math.round(n[1] * 20) + ',' + Math.round(n[2] * 20); let o = vmap.get(kk);
      if (o === undefined) { o = oP.length / 3; vmap.set(kk, o); oP.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); oN.push(...n); oC.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]); } oI.push(o); } }
  return { P: oP, N: oN, C: oC, I: oI }; }
const T = cfg.tri, parts = { paint: build(sel(t => t.cls === 'paint'), T.paint, false), detail: build(sel(t => t.cls === 'det'), T.detail, true) }; if (cfg.inside) parts.inside = build(sel(t => t.cls === 'in'), T.inside ?? 14000, true);
for (let q = 0; q < 4; q++) parts['g' + q] = build(sel(t => t.q === q), T.glass, false);
// ---- 8) ikili dosya: [u32 başlık boyu][JSON][parçalar: konum i16x3, normal i8x3(+1 dolgu), renk u8x3(+1) (sadece detay), indeks u16/u32]
const lo = [ab[0] - 0.05, Math.min(ab[1], 0) - 0.05, ab[2] - 0.05], span = [ab[3] - ab[0] + 0.1, Math.max(ab[4], 2) - Math.min(ab[1], 0) + 0.1, ab[5] - ab[2] + 0.1];
const bufs = [], head = { v: 1, lo, span, S, pl, parts: [] }; let size = 0; const push = b => { const pad = (4 - (b.byteLength % 4)) % 4; bufs.push(Buffer.from(b.buffer, b.byteOffset, b.byteLength)); if (pad) bufs.push(Buffer.alloc(pad)); size += b.byteLength + pad; };
for (const [k, g] of Object.entries(parts)) { const nv = g.P.length / 3, ni = g.I.length; const P = new Int16Array(nv * 3), N = new Int8Array(nv * 4), C = new Uint8Array(nv * 4);
  for (let i = 0; i < nv; i++) for (let a = 0; a < 3; a++) { P[i * 3 + a] = Math.round(((g.P[i * 3 + a] - lo[a]) / span[a]) * 65535 - 32768); N[i * 4 + a] = Math.round(g.N[i * 3 + a] * 127); C[i * 4 + a] = Math.round(Math.sqrt(Math.min(1, Math.max(0, g.C[i * 3 + a]))) * 255); }
  const I = nv < 65536 ? new Uint16Array(g.I) : new Uint32Array(g.I); const wc = k === 'detail' || k === 'inside'; head.parts.push({ k, nv, ni, col: wc, i32: nv >= 65536 });
  push(P); push(N); if (wc) push(C); push(I); console.log(k, 'üçgen', ni / 3, 'köşe', nv); }
const hj = Buffer.from(JSON.stringify(head)); const hp = Buffer.alloc((4 - (hj.length % 4)) % 4, 32); const hl = Buffer.alloc(4); hl.writeUInt32LE(hj.length + hp.length);
fs.writeFileSync(out, Buffer.concat([hl, hj, hp, ...bufs])); console.log('yazıldı', out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
