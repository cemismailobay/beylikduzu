# Dokulu araba dönüştürücülerinin ortak parçaları (cla_doku.py, corolla_doku.py, xc90_doku.py, m3_doku.py, p911_doku.py, navi_doku.py, golf_doku.py): düşük poligonlu glb okuma, dokunun 3B yeri, görünürlük, .bin ve .webp yazma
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
def kesit(s, eks, yol, sec, kapali=True):
    """üçgenleri eks=(yatay, dikey) izdüşümünde yol çizgisinden böl: cam, kapı ve ızgara kenarı bıçak gibi olur. sec(noktalar): kesilecek bölge. Karar kenar başına verilir, komşular birlikte bölünür (delik kalmaz)"""
    yol = [np.array(p, float) for p in yol]; n0 = len(s.P)
    for a, b in zip(yol, yol[1:] + (yol[:1] if kapali else [])):
        L = b - a; l2 = L @ L
        if l2 < 1e-12: continue
        q = s.P[:, :, list(eks)] - a; d = (L[0] * q[..., 1] - L[1] * q[..., 0]) / np.sqrt(l2); d[np.abs(d) < 2e-4] = 0; e = np.roll(d, -1, 1); k = d * e < 0; t = np.where(k, d / np.where(k, d - e, 1), 0)
        X = s.P + (np.roll(s.P, -1, 1) - s.P) * t[..., None]; u = ((X[..., list(eks)] - a) @ L) / l2; k &= (u > -1e-6) & (u < 1 + 1e-6) & sec(X); n = k.sum(1)
        if not n.any(): continue
        F = np.concatenate([s.P, s.NL, s.UV], 2); G = np.roll(F, -1, 1); M = F + (G - F) * t[..., None]; O = [F[n == 0]]; I = [np.where(n == 0)[0]]
        for i in range(3):
            j, c = (i + 1) % 3, (i + 2) % 3; m = (n == 1) & k[:, i]; O += [np.stack([F[m, i], M[m, i], F[m, c]], 1), np.stack([M[m, i], F[m, j], F[m, c]], 1)]; I += [np.where(m)[0]] * 2
            m = (n == 2) & ~k[:, i]; O += [np.stack([M[m, c], M[m, j], F[m, c]], 1), np.stack([F[m, i], F[m, j], M[m, j]], 1), np.stack([F[m, i], M[m, j], M[m, c]], 1)]; I += [np.where(m)[0]] * 3
        F = np.concatenate(O); I = np.concatenate(I); s.P, s.NL, s.UV, s.N = F[..., :3], F[..., 3:6], F[..., 6:8], s.N[I]
    return len(s.P) - n0
def oy(s, eks, p, sec, esik=.03):
    """p çokgenini eks izdüşümünde üçgenlere işle: çizginin geçtiği her üçgen en az parçayla bölünür, çokgen tek üçgenin içinde kalsa da olur. Döner: çokgenin içinde kalan parçalar. sec(noktalar): hangi yüzeyler"""
    from mathutils.geometry import delaunay_2d_cdt
    p = np.array(p, float); m = len(p); u, v = p[:, 0], p[:, 1]
    if (u * np.roll(v, -1) - np.roll(u, -1) * v).sum() < 0: p = p[::-1]
    Q = s.P[:, :, list(eks)]; s.ata = np.arange(len(s.P)); aday = (getattr(s, 'tw', np.zeros(len(s.P))) == 0) & (Q.max(1) > p.min(0)).all(1) & (Q.min(1) < p.max(0)).all(1) & (np.abs(s.N[:, 3 - sum(eks)]) > esik); F = np.concatenate([s.P, s.NL, s.UV], 2); kal = np.ones(len(F), bool); yF, yI, yic = [], [], []
    for t in np.where(aday)[0]:
        q = Q[t]; e1, e2 = q[1] - q[0], q[2] - q[0]; D = e1[0] * e2[1] - e1[1] * e2[0]
        if abs(D) < 1e-10: continue
        sira = [0, 1, 2] if D > 0 else [0, 2, 1]; vo, _, fo, _, _, of = delaunay_2d_cdt([Vector(q[i]) for i in sira] + [Vector(w) for w in p], [], [[0, 1, 2], list(range(3, 3 + m))], 0, 1e-6); w = np.array([tuple(k) for k in vo]) - q[0]
        b1 = (w[:, 0] * e2[1] - w[:, 1] * e2[0]) / D; b2 = (e1[0] * w[:, 1] - e1[1] * w[:, 0]) / D; B = np.stack([1 - b1 - b2, b1, b2], 1); B = np.clip(B, 0, 1); B /= B.sum(1)[:, None]; G = B @ F[t]  # kırp: kıl gibi ince üçgende hesap taşıyor, araçtan metrelerce uzun parça çıkıyordu
        ic = [g for g, o in zip(fo, of) if 0 in o and 1 in o]
        if not ic or not sec(np.array([G[g, :3].mean(0) for g in ic])).any(): continue
        kal[t] = False
        for g, o in zip(fo, of):
            if 0 in o: yF.append(G[g if D > 0 else g[::-1]]); yI.append(t); yic.append(1 in o)
    kenar = lambda: (np.abs(s.N[:, 3 - sum(eks)]) <= .03) & (esik <= .03) & cokgen([tuple(q) for q in p], *s.P.mean(1)[:, list(eks)].T) & sec(s.P.mean(1))  # çizime dik duran yüzler kesilmez, ortası içerideyse alınır
    if not yF: return kenar()
    F = np.concatenate([F[kal], np.array(yF)]); I = s.ata = np.concatenate([np.where(kal)[0], yI]).astype(int); s.P, s.NL, s.UV, s.N = F[..., :3], F[..., 3:6], F[..., 6:8], s.N[I]; k = np.concatenate([np.zeros(kal.sum(), bool), yic]); k &= sec(s.P.mean(1)); return k | kenar()
def yuvar(p, r, n=2):
    """çokgenin köşelerini r (m, tek sayı ya da köşe başına liste) kadar kırp, n kez: yuvarlak köşe"""
    p = [np.array(q, float) for q in p]; r = list(r) if np.ndim(r) else [r] * len(p)
    for a in range(n):
        o, ro = [], []
        for i, q in enumerate(p):
            if r[i] <= 0: o.append(q); ro.append(0); continue
            for k in (i - 1, (i + 1) % len(p)): d = p[k] - q; L = np.linalg.norm(d); w = min(r[i], L * .45); o.append(q + d / L * w); ro.append(w * .42)
        p, r = o, ro
    return [tuple(q) for q in p]
class Araba:
    """tekeri gövdeye bitişik, renksiz model: boya() ile bölge boyanır, bitir() .bin ve dokuları yazar. aks: [(z, y)] ön, arka; tr: teker yarıçapı"""
    def __init__(s, glb, boy, aks, tr, govde, at=lambda P: np.zeros(len(P), bool), hazirla=None):
        s.P, s.NL, s.UV, s.N, s.kab = yukle(glb, boy); a = ~at(s.P); s.P, s.NL, s.UV, s.N = s.P[a], s.NL[a], s.UV[a], s.N[a]; s.aks, s.tr = aks, tr; s.tek = (1, 1); s.tx0 = .58  # tek: oyuna giden teker (aks sırası, yan); modelde ön tekerler dönükse arka seçilir. tx0: tekerin iç sınırı
        s.duzr = []; s.duzyer = None
        if hazirla: hazirla(s)  # dokuya işlenmeden önce: kesit(), yeni_uv()
        s.KON, s.TID = konum(s.P, s.UV); s.cen = s.P.mean(1); s.ka = s.TID >= 0; s.aks, s.tr = aks, tr
        s.x, s.y, s.z = np.moveaxis(s.KON, 2, 0); s.ax = np.abs(s.x); s.nx, s.ny, s.nz = np.moveaxis(s.N[s.TID], 2, 0); s.tw = np.zeros(len(s.P), int)
        for i, (az, ay) in enumerate(aks): s.tw[(np.hypot(s.P[..., 2] - az, s.P[..., 1] - ay).max(1) < tr * 1.04) & (np.abs(s.P[..., 0]).min(1) > s.tx0)] = i + 1
        s.kk = s.ka & (s.tw[s.TID] == 0); s.C = np.tile(hx(govde), (R, R, 1)); s.mask = s.kk.astype(float); s.cam = np.full(len(s.P), -1); s.renk = lin(hx(govde)); s.isik = []; s.ek = []; s.arma = []; s.jant = None; s.kes = np.zeros(len(s.P), bool)
        for k, r in enumerate(s.duzr): i, j = s.yer(k); assert (s.TID[j:j + 32, i:i + 32] < 0).all(), ('düz renk yeri dolu', k); b = np.s_[j:j + 32, i:i + 32]; s.C[b] = hx(r); s.mask[b] = 0; s.kab[b] = (.5, .5, 1); s.dolu = (s.dolu if k else s.TID >= 0); s.dolu[b] = True
        for az, ay in aks: r = np.hypot(s.z - az, s.y - ay); s.boya(s.kk & ((r < tr * 1.13) | (r < tr * 1.35) & ((s.z - az) * s.nz + (s.y - ay) * s.ny < -.4 * r) | (r < tr * 1.45) & (np.abs(s.nx) < .5) & (s.ax > .4) & ((s.z - az) * s.nz + (s.y - ay) * s.ny < -.6 * r)), '#0b0b0c')  # davlumbaz içi
    def tekerler(s): return [(np.hypot(s.P[..., 2] - az, s.P[..., 1] - ay).max(1) < s.tr * 1.04) & (np.abs(s.P[..., 0]).min(1) > s.tx0) for az, ay in s.aks]
    def yer(s, k): i, j, sut = s.duzyer; return i + k % sut * 32, j + k // sut * 32
    def duz(s, t, r):
        """t üçgenleri düz tek renk olur (dokunun boş yerindeki r karesini okur). Sınırı kesit() ile kesilmişse kenar her uzaklıkta bıçak gibi keskin. duzyer: (x, y, sütun) boş doku yeri. Yalnız hazirla içinde"""
        if r not in s.duzr: s.duzr.append(r)
        i, j = s.yer(s.duzr.index(r)); s.UV[t] = ((i + 16) / R, (j + 16) / R)
    def bolge(s, eks, p, sec, r=None, ayna=False):
        """p çokgenini kes; içini r ile düz boya (r yoksa yalnız kes). ayna: x ekseni varsa iki yana da"""
        for e in ((1, -1) if ayna else (1,)):
            t = oy(s, eks, [(u * e if eks[0] == 0 else u, v) for u, v in p], sec)
            if r: s.duz(t, r)
    def hat(s, eks, p, sec, r=None, cam=None, ayna=False, esik=.03):
        """bolge() gibi, ama Araba kurulduktan sonra: çizgiyi modele kes; r düz renk, cam 0 ön 1 arka 2 yan (sol ve sağ kendisi ayrılır), ikisi de yoksa yalnız keser (sonraki boya() kenarı düzgün olur). esik: eks düzlemine bakış alt sınırı"""
        for e in ((1, -1) if ayna else (1,)):
            n = len(s.P); t = oy(s, eks, [(u * e if eks[0] == 0 else u, v) for u, v in p], sec, esik); I = s.ata; s.tw, s.cam, s.kes = s.tw[I], s.cam[I], s.kes[I]; s.cen = s.P.mean(1); yeni = np.zeros(n + 1, int); yeni[I[::-1]] = np.arange(len(I))[::-1]; yeni[n] = -1; s.TID = yeni[np.where(s.TID < 0, n, s.TID)]; t &= s.tw == 0
            if r:
                s.hatyer = getattr(s, 'hatyer', {})
                if r not in s.hatyer: k, i, j = s.bosyer(24, 24); s.C[k] = hx(r); s.hatyer[r] = ((i + 12) / R, (j + 12) / R)
                s.UV[t] = s.hatyer[r]
            if cam is not None: s.cam[t] = np.where((cam == 2) & (s.cen[t, 0] < 0), 3, cam)
    def yeni_uv(s, t, xy, olcek, px, ayna=True, dondur=False):
        """t üçgenlerine önden/arkadan düz izdüşümle yeni, daha keskin doku yeri: xy sol alt köşe (m), px sol alt piksel, olcek piksel/m"""
        q = s.P[t][..., :2].copy(); q[..., 0] = np.abs(q[..., 0]) if ayna else q[..., 0]; q = q - np.array(xy); q = q[..., ::-1] if dondur else q; s.UV[t] = (q * olcek + np.array(px)) / R
    def boya(s, b, r): b = b & s.kk; s.C[b] = hx(r); s.mask[b] = 0; return b
    def bosyer(s, W, H):
        """dokuda W x H piksellik boş yer ayırır (6 piksel payla): (dilim, x, y)"""
        if not hasattr(s, 'dolu'): s.dolu = s.TID >= 0
        c = np.pad(np.cumsum(np.cumsum(s.dolu, 0, dtype=np.int64), 1), ((1, 0), (1, 0))); w, h = W + 12, H + 12; t = c[h:, w:] - c[:-h, w:] - c[h:, :-w] + c[:-h, :-w]; j, i = np.unravel_index(np.argmin(t[32:-32, 32:-32]), (R + 1 - h - 64, R + 1 - w - 64)); j += 32; i += 32; assert t[j, i] == 0, ('boş yer yok', W, H)
        j += 6; i += 6; k = np.s_[j:j + H, i:i + W]; s.dolu[k] = True; s.mask[k] = 0; s.kab[k] = (.5, .5, 1); return k, int(i), int(j)
    def duzelt(s, b, p, X, Y, w=.02, n=6):
        """p çizgisi çevresinde GLB'nin dalgalı oluğunu sil (kabartma komşudan dolar); üstüne derz() ile düz çizgi çekilir"""
        m = b & cizgi(p, X, Y, w); C, k = s.C.copy(), s.mask.copy(); s.doldur(b & ~m, m, n); s.C, s.mask = C, k
    def derz(s, b, p, X, Y, w=.0022, k=.22, px=1 / 326):
        """ince koyu derz: boya payı kalır, renk k'ya kadar koyulur (her araba renginde koyu çizgi). px: dokuda bir noktanın boyu, m"""
        d = np.full(X.shape, 9.)
        for (x0, y0), (x1, y1) in zip(p, p[1:]): c, e = x1 - x0, y1 - y0; t = np.clip(((X - x0) * c + (Y - y0) * e) / (c * c + e * e), 0, 1); d = np.minimum(d, np.hypot(X - x0 - t * c, Y - y0 - t * e))
        o = np.clip((w + px / 2 - d) / px, 0, 1); m = b & s.kk & (o > 0); s.C[m] *= 1 - (1 - k) * o[m][:, None]
    def yuz(s, b, e=.5): return ornek(b.astype(float), s.UV).mean(1) > e
    def camla(s, i, b): t = s.yuz(b); s.cam[t & (s.cen[:, 0] < 0) if i == 3 else t & (s.cen[:, 0] > 0) if i == 2 else t] = i
    def lamba(s, b, dogrusal): s.isik.append((b, lin(hx(dogrusal))))
    def parca(s, ucgen, r): s.ek.append((np.array(ucgen, float), r))  # modele eklenen düz renkli üçgenler (ör. düzgün ızgara); çıkarılacak üçgenler s.kes
    def doldur(s, dolu, hedef, n):
        """dolu noktaların boya, pay ve kabartmasını hedefe n piksel yay. Dokunun dört köşesi korunur: oyunun uv'si -1 olan parçaları köşeyi okur"""
        i = np.arange(R); i = np.minimum(i, R - 1 - i) >= 32; hedef = hedef & (i[:, None] | i[None])
        for _ in range(n):
            yeni = dolu.copy()
            for k, e in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
                m = hedef & ~yeni & np.roll(dolu, k, e)
                for d in (s.C, s.mask, s.kab): d[m] = np.roll(d, k, e)[m]
                yeni |= m
            dolu = yeni
        return dolu
    def bitir(s, yol, S, jk, jy, kol='#b9bdc2', cukur='#17181a', plaka=(.4, .6), derin=.062, cember=None):
        """jk: modelde jant kenarı, jy: gerçek orandaki kenar; plaka: ön ve arka plaka yüksekliği"""
        P, N, tw, cen = s.P, s.N, s.tw, s.cen
        for i, (az, ay) in enumerate(s.aks):
            b = s.ka & (tw[s.TID] == i + 1)
            if not b.any(): continue  # dokusu boşaltılmış teker
            d = np.hypot(s.z - az, s.y - ay); k = np.clip((s.ax - (np.percentile(s.ax[b], 99) - derin)) / .015, 0, 1)[..., None]; s.C[b] = (k * hx(kol) + (1 - k) * hx(cukur))[b]; s.C[b & (d >= jk)] = hx('#141415')
            if cember: s.C[b & (d < jk) & (d > jk - .032)] = hx(cember)
            s.C[b & (d < .028)] = hx('#6d7277')
            if s.jant: s.jant(b & (d < jk), d)  # arabaya özel jant boyası
        g = gorunur(P, N, tw == 0) | (tw == 0) & np.logical_or.reduce([(np.hypot(cen[:, 2] - a, cen[:, 1] - b) < s.tr * 1.23) & (np.abs(cen[:, 0]) > .55) for a, b in s.aks]); bo = ornek(s.mask, s.UV).mean(1); ort = lin(ornek(s.C, s.UV)).mean(1)
        g &= ~s.kes; gz = s.ka & (g | (tw > 0))[s.TID]; s.doldur(gz, ~gz, 8)  # GLB'de adalar 1-3 piksel arayla dizili: çizilmeyen komşunun koyusu ek yerlerine sızıyordu
        det = g & (tw == 0) & (s.cam < 0) & (bo < .02); boy = g & (tw == 0) & (s.cam < 0) & ~det
        for b, r in s.isik: ort[det & s.yuz(b, .6)] = r
        parca = [('paint', P[boy], s.NL[boy], s.UV[boy], None), ('detail', P[det], s.NL[det], s.UV[det], ort[det])]
        for q, u in s.arma:  # dokulu ek parça (ör. arka amblem)
            n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); n /= np.linalg.norm(n, axis=1)[:, None]; m = np.clip((u.mean(1) * R).astype(int), 0, R - 1); parca[1] = ('detail', *[np.concatenate([a, b]) for a, b in zip(parca[1][1:], (q, np.repeat(n[:, None], 3, 1), u, lin(s.C[m[:, 1], m[:, 0]])))])
        if s.ek:  # dokunun boş yerine renk kareleri
            bos = [(i, j) for j in range(0, R, 16) for i in range(0, R, 16) if (s.TID[j:j + 16, i:i + 16] < 0).all()]; E = []
            for k, r in enumerate(sorted({r for _, r in s.ek})):
                i, j = bos[k]; s.C[j:j + 16, i:i + 16] = hx(r); s.mask[j:j + 16, i:i + 16] = 0; s.kab[j:j + 16, i:i + 16] = (.5, .5, 1)
                q = np.vstack([t for t, c in s.ek if c == r]); n = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]); E.append((q, np.repeat(n[:, None], 3, 1), np.full((len(q), 3, 2), [(i + 8) / R, (j + 8) / R]), np.tile(lin(hx(r)), (len(q), 1))))
            parca[1] = ('detail', *[np.concatenate([a, *b]) for a, b in zip(parca[1][1:], zip(*E))])
        parca += [('g%d' % i, P[(s.cam == i) & g], s.NL[(s.cam == i) & g], None, None) for i in range(4)]
        ti, ty = s.tek; t = (tw == ti) & (cen[:, 0] * ty > 0); dn = np.array([-1, 1, -1]); q = P[t].copy(); mer = np.array([(q[..., 0].min() + q[..., 0].max()) / 2, s.aks[ti - 1][1], s.aks[ti - 1][0]]); q -= mer; tN, tNL = N[t], s.NL[t]
        if ty < 0: q, tN, tNL = q * dn, tN * dn, tNL * dn; mer = -mer
        rr = np.hypot(q[..., 1], q[..., 2]); q[..., 1:] *= np.where(rr < jk, jy / jk, (jy + (rr - jk) * (s.tr - jy) / (s.tr - jk)) / np.maximum(rr, 1e-6))[..., None]
        al = ~((q[..., 0].mean(1) < -.02) & (tN[:, 0] < -.5)); al &= ~(getattr(s, 'tekerIc', False) & (q[..., 0].mean(1) < -.02) & (np.abs(tN[:, 0]) > .5));  # tekerIc: iç yüz karşı yanda jantın önüne çıkıyorsa (Navigator) o da atılır
        k = al & ~((q[..., 0].mean(1) < -.02) & (np.abs(tN[:, 0]) > .5)); n, u, c = tNL, s.UV[t], ort[t]  # k: kopyada iç yarının yassı yüzleri öne geçip göbeği örtüyordu
        parca.append(('wheel', np.vstack([q[al], q[k] * dn]), np.vstack([n[al], n[k] * dn]), np.vstack([u[al], u[k]]), np.vstack([c[al], c[k]])))  # dönük kopya: jant iki yandan da dışa bakar
        print('teker', [int((tw == i).sum()) for i in (1, 2)], 'boya', boy.sum(), 'detay', det.sum(), 'cam', [int(((s.cam == i) & g).sum()) for i in range(4)], 'atilan', int((~g & (tw == 0)).sum()), 'dokuRenk', s.renk.round(5).tolist(), 'tekerX', mer[0].round(3), 'genislik', np.ptp(q[..., 0]).round(3))
        v = P[boy | det].reshape(-1, 3); uc = lambda h, k: [h, round(float(k(v[(np.abs(v[:, 0]) < .34) & (np.abs(v[:, 1] - h) < .09), 2])), 3)]
        # koyu parça kenarının iç 3 pikseli boya payı alır, rengi koyu kalır: pay sınırda yarıya inince renkli boyada ince beyaz çizgi çıkıyordu
        b = s.mask > .5; kn = ~b & (lin(s.C).max(-1) < .06); kb = b.copy()
        for _ in range(3): kb = kb | np.roll(kb, 1, 0) | np.roll(kb, -1, 0) | np.roll(kb, 1, 1) | np.roll(kb, -1, 1)
        s.mask[kn & kb] = 1; s.mask[[0, 0, -1, -1], [0, -1, 0, -1]] = b[[0, 0, -1, -1], [0, -1, 0, -1]]
        bin_yaz(yol + '.bin', parca, dict(S, wR=s.tr, wf=s.aks[0][0], wr=s.aks[1][0]), dict(f=uc(plaka[0], np.max), r=uc(plaka[1], np.min))); doku_yaz(yol + '_renk', np.dstack([s.C, 1 - .5 * s.mask]), 92); doku_yaz(yol + '_kabart', np.dstack([s.kab, np.ones((R, R))]), 90)
def cizgi(p, X, Y, w):
    """(X, Y) kırık çizgiye w'den yakın mı"""
    d = np.full(X.shape, 9.)
    for (x0, y0), (x1, y1) in zip(p, p[1:]): a, b = x1 - x0, y1 - y0; t = np.clip(((X - x0) * a + (Y - y0) * b) / (a * a + b * b), 0, 1); d = np.minimum(d, np.hypot(X - x0 - t * a, Y - y0 - t * b))
    return d < w
def serit(p, q, w0, w1, z0, z1):
    """p'den q'ya, tabanı w0 (z0), önü w1 (z1) genişliğinde çubuk"""
    p, q = np.array(p, float), np.array(q, float); d = (q - p) / np.linalg.norm(q - p); n = np.array([-d[1], d[0]]); v = lambda c, k, w, z: (*(c + n * k * w / 2), z); A = [[v(c, k, w, z) for k, w, z in ((-1, w0, z0), (-1, w1, z1), (1, w1, z1), (1, w0, z0))] for c in (p, q)]
    return [t for i in range(3) for t in ((A[0][i], A[1][i], A[1][i + 1]), (A[0][i], A[1][i + 1], A[0][i + 1]))]
def halka(cx, cy, r0, r1, z, n=28):
    """(cx, cy) çevresinde öne bakan halka"""
    c = [(np.cos(t), np.sin(t)) for t in np.linspace(0, 2 * np.pi, n + 1)]; k = lambda t, r: (cx + t[0] * r, cy + t[1] * r, z); return [t for p, q in zip(c, c[1:]) for t in ((k(p, r0), k(p, r1), k(q, r1)), (k(p, r0), k(q, r1), k(q, r0)))]
HARF = dict(P='1111010001111101000010000', O='0111010001100011000101110', R='1111010001111101001010001', S='0111110000011100000111110', C='0111110000100001000001111', H='1000110001111111000110001', E='1111110000111101000011111', L='1000010000100001000011111', I='0010000100001000010000100', N='1000111001101011001110001', A='0111010001111111000110001', V='1000110001100010101000100', G='0111110000100111000101111', T='1111100100001000010000100')
def yazi(metin, u, v, h, ara):
    """(u, v) düzleminde ortalanmış 5x5 blok harfli yazı; h harf yüksekliği, ara harf adımı"""
    b = np.zeros(u.shape, bool)
    for i, c in enumerate(metin):
        U, V = (u - (i - (len(metin) - 1) / 2) * ara) / h + .5, .5 - v / h; ic = (U >= 0) & (U < 1) & (V >= 0) & (V < 1); g = np.array([int(k) for k in HARF[c]], bool).reshape(5, 5); b[ic] |= g[(V[ic] * 5).astype(int), (U[ic] * 5).astype(int)]
    return b
