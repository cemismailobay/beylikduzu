/* YAYA YOLU işçisi: Recast (yürünebilir ağ) + Detour (yol bulma). Kaynak budur; oyunun yüklediği lib/recast/isci.js bundan üretilir: node tools/yaya/kur.mjs
   Dünya düz kabul edilir (fizik gibi, y = 0). Gelen iş: { karo: [i, j], P: Float32Array [alan, köşe sayısı, x, z, ...] } ya da { sil: [i, j] } ya da { no, a: [x, z], b: [x, z], tur } */
import factory from '@recast-navigation/wasm/wasm';
import * as R from '@recast-navigation/core';
const KARO = 48, CS = 0.25, N = KARO / CS, YARI = 1, KENAR = YARI + 3, W = N + KENAR * 2; /* YARI: duvardan 1 hücre pay (çizgiler zaten 18 cm kalın gelir) */
const ZEMIN = 1, KALDIRIM = 2, YOL = 3, ZEBRA = 4, OTOYOL = 5, GECIT = 6, KAC = 45;
let nav, sorgu, yuru, kos, ctx; const KAR = new Set();
const hazir = (async () => { await R.init(() => factory({ locateFile: () => new URL('./recast.wasm', import.meta.url).href })); ctx = new R.RecastBuildContext();
  nav = new R.NavMesh(); nav.initTiled(R.NavMeshParams.create({ orig: { x: 0, y: 0, z: 0 }, tileWidth: KARO, tileHeight: KARO, maxTiles: 256, maxPolys: 1 << 14 }));
  sorgu = new R.NavMeshQuery(nav, { maxNodes: 2048 }); const f = M => { const q = new R.QueryFilter(); q.includeFlags = 0xffff; q.excludeFlags = 0; M.forEach((m, i) => q.setAreaCost(i + 1, m)); return q; };
  yuru = f([1.6, 1, 30, 1.1, 90, 4]); kos = f([1, 1, 1.5, 1, 12, 1.2]); })();

function karo(i, j, P) { sil(i, j); const x0 = i * KARO - KENAR * CS, z0 = j * KARO - KENAR * CS, x1 = x0 + W * CS, z1 = z0 + W * CS, a = [x0, 0, z0], b = [x1, 4, z1], sonra = []; const at = f => { sonra.push(f); };
  try { const hf = R.allocHeightfield(); at(() => R.freeHeightfield(hf)); if (!R.createHeightfield(ctx, hf, W, W, a, b, CS, 0.2)) throw Error('alan');
    const V = new R.VerticesArray(), I = new R.TrianglesArray(), T = new R.TriangleAreasArray(); for (const q of [V, I, T]) at(() => q.destroy());
    V.copy([x0, 0.1, z0, x1, 0.1, z0, x1, 0.1, z1, x0, 0.1, z1]); I.copy([0, 2, 1, 0, 3, 2]); T.resize(2); R.markWalkableTriangles(ctx, 45, V, 4, I, 2, T); R.rasterizeTriangles(ctx, V, 4, I, T, 2, hf, 2);
    const c = R.allocCompactHeightfield(); at(() => R.freeCompactHeightfield(c)); if (!R.buildCompactHeightfield(ctx, 8, 2, hf, c)) throw Error('sıkı alan');
    const isaret = alan => { for (let k = 0; k < P.length;) { const al = P[k], n = P[k + 1]; if (al === alan) { const v = new Float32Array(n * 3); for (let q = 0; q < n; q++) { v[q * 3] = P[k + 2 + q * 2]; v[q * 3 + 2] = P[k + 3 + q * 2]; } const A = new R.VerticesArray(); A.copy(v); R.markConvexPolyArea(ctx, A, n, -1, 4, al, c); A.destroy(); } k += 2 + n * 2; } };
    R.markBoxArea(ctx, a, b, ZEMIN, c); isaret(0); R.erodeWalkableArea(ctx, YARI, c); for (const al of [KALDIRIM, YOL, GECIT, OTOYOL, ZEBRA]) isaret(al);
    R.buildDistanceField(ctx, c); if (!R.buildRegions(ctx, c, KENAR, 16, 100)) throw Error('bölge');
    const k = R.allocContourSet(); at(() => R.freeContourSet(k)); if (!R.buildContours(ctx, c, 1.1, 48, k, R.Recast.RC_CONTOUR_TESS_WALL_EDGES)) throw Error('kontur');
    const m = R.allocPolyMesh(); at(() => R.freePolyMesh(m)); if (!R.buildPolyMesh(ctx, k, 6, m)) throw Error('ağ'); if (!m.npolys()) return;
    for (let q = 0; q < m.npolys(); q++) m.setFlags(q, 1);
    const p = new R.NavMeshCreateParams(); at(() => p.destroy()); p.setPolyMeshCreateParams(m); p.raw.set_detailVertsCount(0); p.raw.set_detailTriCount(0); /* yükseklik ayrıntısı yok: dünya düz */ p.setWalkableHeight(1.6); p.setWalkableRadius(YARI * CS); p.setWalkableClimb(0.4); p.setCellSize(CS); p.setCellHeight(0.2); p.setBuildBvTree(true); p.setTileX(i); p.setTileY(j);
    const s = R.createNavMeshData(p); if (!s.success) throw Error('veri'); const e = nav.addTile(s.navMeshData, R.Detour.DT_TILE_FREE_DATA, 0); if (R.statusFailed(e.status)) { s.navMeshData.destroy(); throw Error('karo eklenmedi'); } KAR.add(i + ',' + j);
  } finally { for (const f of sonra.reverse()) f(); } }
function sil(i, j) { const r = nav.getTileRefAt(i, j, 0); if (r) nav.removeTile(r); KAR.delete(i + ',' + j); }

const GEN = { x: 3, y: 4, z: 3 }, YAK = { x: 8, y: 4, z: 8 };
/** a'dan b'ye köşe noktaları [x, z, alan, ...]; alan: o noktadan sonra basılacak zemin. Varamazsa en yakın yere kadar */
function bul(a, b, f) { const s = sorgu.findNearestPoly({ x: a[0], y: 0, z: a[1] }, { filter: f, halfExtents: GEN }), e = sorgu.findNearestPoly({ x: b[0], y: 0, z: b[1] }, { filter: f, halfExtents: YAK }); if (!s.nearestRef || !e.nearestRef) return null;
  const y = sorgu.findPath(s.nearestRef, e.nearestRef, s.nearestPoint, e.nearestPoint, { filter: f, maxPathPolys: 256 }), n = y.success ? y.polys.size : 0; let o = null;
  if (n) { const son = y.polys.get(n - 1), q = son === e.nearestRef ? e.nearestPoint : sorgu.closestPointOnPoly(son, e.nearestPoint).closestPoint, d = sorgu.findStraightPath(s.nearestPoint, q, y.polys, { maxStraightPathPoints: 128, straightPathOptions: 1 });
    if (d.success && d.straightPathCount > 1) { o = new Float32Array(d.straightPathCount * 3); for (let i = 0; i < d.straightPathCount; i++) { const r = d.straightPathRefs.get(i); o[i * 3] = d.straightPath.get(i * 3); o[i * 3 + 1] = d.straightPath.get(i * 3 + 2); o[i * 3 + 2] = r ? nav.getPolyArea(r).area : i ? o[i * 3 - 1] : 0; } }
    d.straightPath.destroy(); d.straightPathFlags.destroy(); d.straightPathRefs.destroy(); }
  y.polys?.destroy(); return o; }
/** tehlikeden (b) uzağa: sekiz yönün en çok uzaklaştıran ve tehlikenin yanından geçmeyeni */
function kac(a, b) { const ac = Math.atan2(a[0] - b[0], a[1] - b[1]); let iyi = null, en = -1e9; for (const s of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9]) { const y = bul(a, [a[0] + Math.sin(ac + s) * KAC, a[1] + Math.cos(ac + s) * KAC], kos); if (!y) continue;
    const n = y.length; let boy = 0, yakin = 1e9; for (let i = 3; i < n; i += 3) { boy += Math.hypot(y[i] - y[i - 3], y[i + 1] - y[i - 2]); yakin = Math.min(yakin, Math.hypot(y[i] - b[0], y[i + 1] - b[1])); }
    const uz = Math.hypot(y[n - 3] - b[0], y[n - 2] - b[1]), ilk = Math.hypot(a[0] - b[0], a[1] - b[1]), p = uz - Math.max(0, boy - 60) * 0.5 - Math.max(0, ilk - yakin) * 3; if (p > en) { en = p; iyi = y; } if (s === 0 && uz > ilk + 36 && boy < 55) break; } return iyi; }

let sira = hazir; /* işler geldiği sırayla */
self.onmessage = e => { const m = e.data; sira = sira.then(() => { const t = performance.now(); let y = null, hata; try { if (m.karo) karo(m.karo[0], m.karo[1], m.P); else if (m.sil) sil(m.sil[0], m.sil[1]); else y = m.tur === 'kac' ? kac(m.a, m.b) : bul(m.a, m.b, m.tur === 'gez' ? yuru : kos); } catch (h) { hata = String(h?.message || h); globalThis.__iz?.(h); }
    self.postMessage({ no: m.no, karo: m.karo, y, hata, ms: performance.now() - t, bel: m.bel ? R.Raw.Module.HEAPU8?.length : 0 }, y ? [y.buffer] : []); }); };
hazir.then(() => self.postMessage({ hazir: 1 }), h => self.postMessage({ oldu: String(h?.message || h) }));
