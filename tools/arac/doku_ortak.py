# Dokulu araba dönüştürücülerinin ortak parçaları (cla_doku.py): düşük poligonlu glb okuma, dokunun 3B yeri, görünürlük, .bin ve .webp yazma
import bpy, json, struct, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
R = 2048
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def oku(im): a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], -1).copy()
def yukle(f, boy):
    """oyun ekseninde (ileri +z, yukarı +y, sol +x; zemin 0, z ortada) üçgenler: konum, normal, uv, yüz normali, kabartma dokusu"""
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f); o = next(x for x in bpy.context.selected_objects if x.type == 'MESH'); m = o.data
    M = np.array(o.matrix_world)[:3, :3]; V = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M.T; T = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', T); T = T.reshape(-1, 3)
    UV = np.empty(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', UV); n = np.empty(len(m.loops) * 3); m.corner_normals.foreach_get('vector', n); n = (n.reshape(-1, 3) @ np.linalg.inv(M)).reshape(-1, 3, 3)
    K = boy / np.ptp(V[:, 0]); V[:, 0] -= (V[:, 0].min() + V[:, 0].max()) / 2; V[:, 2] -= V[:, 2].min(); cev = lambda a: np.stack([-a[..., 1], a[..., 2], -a[..., 0]], -1)
    P = cev(V[T]) * K; N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); N /= np.maximum(np.linalg.norm(N, axis=1), 1e-12)[:, None]
    return P, cev(n), UV.reshape(-1, 3, 2), N, oku(next(i for i in bpy.data.images if i.size[0] == R))[..., :3]
def konum(P, UV):
    """her pikselin 3B yeri ve üçgeni (-1 boş)"""
    KON = np.zeros((R, R, 3), np.float32); TID = np.full((R, R), -1, np.int32)
    for t in range(len(P)):
        q = UV[t] * R; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 3, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 3, R - 1); X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        a, b = q[1] - q[0], q[2] - q[0]; d = a[0] * b[1] - b[0] * a[1]
        if abs(d) < 1e-9: continue
        b1 = ((X - q[0, 0]) * b[1] - b[0] * (Y - q[0, 1])) / d; b2 = (a[0] * (Y - q[0, 1]) - (X - q[0, 0]) * a[1]) / d; e = 2 * max(np.linalg.norm(a), np.linalg.norm(b), np.linalg.norm(a - b)) / abs(d)  # 2 piksel taşma payı
        ic = np.minimum(np.minimum(b1, b2), 1 - b1 - b2); yy, xx = Y.astype(int), X.astype(int); s = (ic >= 0) | ((ic >= -e) & (TID[yy, xx] < 0)); yy, xx = yy[s], xx[s]
        KON[yy, xx] = (1 - b1 - b2)[s, None] * P[t, 0] + b1[s, None] * P[t, 1] + b2[s, None] * P[t, 2]; TID[yy, xx] = t
    return KON, TID
def gorunur(P, N, sec, alt=.35):
    """dışarıdan görünen üçgenler; gövde altı hep kalır"""
    bv = BVHTree.FromPolygons(P.reshape(-1, 3).tolist(), np.arange(len(P) * 3).reshape(-1, 3).tolist()); D = np.random.default_rng(1).normal(size=(90, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = D[D[:, 1] > -.35]; g = np.zeros(len(P), bool)
    for t in np.where(sec)[0]:
        if N[t, 1] < -.7 and P[t, :, 1].mean() < alt: g[t] = True; continue
        dd = [Vector(d) for d in D[D @ N[t] > .02]]; g[t] = any(bv.ray_cast(Vector(np.array(q) @ P[t] + N[t] * 3e-4), d)[0] is None for q in ((1/3, 1/3, 1/3), (.85, .1, .05), (.05, .85, .1), (.1, .05, .85)) for d in dd)
    return g
def ornek(a, UV): B = np.array([(i, j, 14 - i - j) for i in range(1, 13) for j in range(1, 14 - i)]) / 14; ij = np.clip((np.einsum('kb,tbc->tkc', B, UV) * R).astype(int), 0, R - 1); return a[ij[..., 1], ij[..., 0]]
def bin_yaz(yol, parca, S, pl):
    """parca: [(ad, konum, normal, uv | None, üçgen rengi (doğrusal) | None)]; düzen game.js decodeCarBin"""
    parca = [(k, p.reshape(-1, 3), n.reshape(-1, 3), None if u is None else u.reshape(-1, 2), None if c is None else np.repeat(c, 3, 0)) for k, p, n, u, c in parca]
    lo = np.min([p[1].min(0) for p in parca], 0) - .01; span = np.max([p[1].max(0) for p in parca], 0) + .01 - lo; H = dict(v=1, lo=lo.tolist(), span=span.tolist(), S=S, pl=pl, parts=[]); G = b''; pad = lambda b: b + b'\0' * (-len(b) % 4)
    for k, p, n, u, c in parca:
        n = n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; A = [np.round((p - lo) / span * 65535 - 32768), np.round(n * 127)] + ([] if c is None else [np.round(np.sqrt(np.clip(c, 0, 1)) * 255)]) + ([] if u is None else [np.round(np.stack([u[:, 0], 1 - u[:, 1]], 1).clip(0, 1) * 65535)])
        U, I = np.unique(np.hstack(A).astype(np.int64), axis=0, return_inverse=True); I = I.ravel(); z = np.zeros((len(U), 1), np.int64); assert len(U) < 65536
        G += pad(U[:, :3].astype('<i2').tobytes()) + np.hstack([U[:, 3:6], z]).astype('i1').tobytes(); j = 6
        if c is not None: G += np.hstack([U[:, 6:9], z]).astype('u1').tobytes(); j = 9
        if u is not None: G += U[:, j:j + 2].astype('<u2').tobytes()
        G += pad(I.astype('<u2').tobytes()); H['parts'].append(dict(k=k, nv=len(U), ni=len(I), col=c is not None, uv=u is not None, i32=False))
    hb = json.dumps(H, separators=(',', ':')).encode(); hb += b' ' * (-len(hb) % 4); open(yol, 'wb').write(struct.pack('<I', len(hb)) + hb + G)
def doku_yaz(yol, a, q):
    for n, ek in ((R, ''), (R // 2, '_m')):
        b = a if n == R else a.reshape(n, 2, n, 2, 4).mean((1, 3)); im = bpy.data.images.new('y' + ek, n, n, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(b.astype(np.float32).ravel()); im.filepath_raw = f'{yol}{ek}.webp'; im.file_format = 'WEBP'; im.save(quality=q)
def cokgen(p, X, Y):
    """(X, Y) çokgenin içinde mi"""
    r = np.zeros(X.shape, bool)
    for (x0, y0), (x1, y1) in zip(p, p[1:] + p[:1]):
        if y0 != y1: r ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
    return r
