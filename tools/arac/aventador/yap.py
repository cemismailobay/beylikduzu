# kasa.py köşe ağı -> yumuşatılmış, keskin kenarları korunmuş üçgen ağ -> assets/cars/aventador.bin
import sys, numpy as np; from collections import defaultdict; from kasa import *
birim = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
MZ = lambda m: m.split(':')[0]
def ayna(V, F):
    ad = list(V); no = {}; P = []
    for k in ad:
        no[k, 1] = len(P); P.append(V[k])
        if abs(V[k][0]) < 1e-9: no[k, -1] = no[k, 1]
        else: no[k, -1] = len(P); P.append(V[k] * [-1, 1, 1])
    Q = [(m, [no[i, 1] for i in q]) for m, q in F] + [(m, [no[i, -1] for i in q][::-1]) for m, q in F]
    return np.array(P), Q, no
def fnorm(P, q): p = P[q]; c = p.mean(0); return birim(np.cross(p - c, np.roll(p, -1, 0) - c).sum(0))
def kenarlar(Q):
    E = defaultdict(list)
    for f, (m, q) in enumerate(Q):
        for a, b in zip(q, q[1:] + q[:1]): E[min(a, b), max(a, b)].append(f)
    return E
def keskinler(P, Q, aci, ekle=(), sil=()):  # farklı malzemelerin sınırı da keskin: eğri yalnız sınır noktalarından geçer
    N = [fnorm(P, q) for _, q in Q]; S = set()
    for e, f in kenarlar(Q).items():
        if len(f) != 2 or MZ(Q[f[0]][0]) != MZ(Q[f[1]][0]) or N[f[0]] @ N[f[1]] < np.cos(np.radians(aci)): S.add(e)
    return (S | set(ekle)) - set(sil)
def kose(P, S, aci=14):  # keskin çizginin kırıldığı ya da üç çizginin buluştuğu nokta yerinde kalır
    K = defaultdict(list)
    for a, b in S: K[a].append(b); K[b].append(a)
    return {i for i, k in K.items() if len(k) != 2 or birim(P[k[0]] - P[i]) @ birim(P[i] - P[k[1]]) < np.cos(np.radians(aci))}
def bol(P, Q, S, C):  # Catmull-Clark, keskin kenarlı
    E = kenarlar(Q); fp = np.array([P[q].mean(0) for _, q in Q]); n = len(P); eno = {}; ep = []; komsu = defaultdict(list); vf = defaultdict(list); kk = defaultdict(list)
    for f, (_, q) in enumerate(Q):
        for i in q: vf[i].append(f)
    for e, f in E.items():
        a, b = e; eno[e] = len(ep); s = e in S; ep.append((P[a] + P[b]) / 2 if s else (P[a] + P[b] + fp[f].sum(0)) / 4); komsu[a].append(b); komsu[b].append(a)
        if s: kk[a].append(b); kk[b].append(a)
    Y = P.copy()
    for i in range(n):
        if i in C or not vf[i]: continue
        if len(kk[i]) == 2: Y[i] = P[i] * .75 + (P[kk[i][0]] + P[kk[i][1]]) * .125
        elif len(kk[i]) < 2: k = len(vf[i]); Y[i] = (fp[vf[i]].mean(0) + 2 * np.mean([(P[i] + P[j]) / 2 for j in komsu[i]], 0) + (k - 3) * P[i]) / k
    YP = np.concatenate([Y, ep, fp]); ne = len(ep); YQ = []; YS = set(); ek = lambda a, b: (min(a, b), max(a, b))
    for f, (m, q) in enumerate(Q):
        for j, i in enumerate(q): YQ.append((m, [i, n + eno[ek(i, q[(j + 1) % len(q)])], n + ne + f, n + eno[ek(q[j - 1], i)]]))
    for a, b in S: YS |= {ek(a, n + eno[a, b]), ek(b, n + eno[a, b])}
    return YP, YQ, YS, C
def yumusat(P, Q, S, kat=2, tur=16, yum=()):
    C = kose(P, S) - set(yum); H = P.copy(); K = P.copy()
    for t in range(tur + 1):  # yüzey ölçülen noktalardan geçsin
        A = (K, Q, S, C)
        for _ in range(kat): A = bol(*A)
        d = H - A[0][:len(H)]
        if t < tur: K = K + d * .9
    print('ölçülen noktadan sapma mm', round(float(np.linalg.norm(d, axis=1).max() * 1000), 2)); return A[:3]
def ucgenle(P, Q, S):
    """üçgenler + keskin kenarda ayrılan köşe normalleri"""
    N = np.array([np.cross(P[q[2]] - P[q[0]], P[q[3]] - P[q[1]]) if len(q) == 4 else fnorm(P, q) for _, q in Q]); vf = defaultdict(list)
    for f, (_, q) in enumerate(Q):
        for i in q: vf[i].append(f)
    E = kenarlar(Q); KN = {}
    for i, fs in vf.items():
        gr = {f: f for f in fs}
        def bul(x):
            while gr[x] != x: x = gr[x]
            return x
        for f in fs:
            q = Q[f][1]; j = q.index(i)
            for o in (q[j - 1], q[(j + 1) % len(q)]):
                e = (min(i, o), max(i, o))
                if e not in S:
                    for g in E[e]: gr[bul(f)] = bul(g)
        T = defaultdict(lambda: np.zeros(3))
        for f in fs: T[bul(f)] += N[f]
        for f in fs: KN[f, i] = birim(T[bul(f)])
    M, TP, TN = [], [], []
    for f, (m, q) in enumerate(Q):
        d = len(q) == 4 and np.linalg.norm(P[q[0]] - P[q[2]]) > np.linalg.norm(P[q[1]] - P[q[3]]); q2 = q[1:] + q[:1] if d else q
        for k in range(1, len(q) - 1):
            t = [q2[0], q2[k], q2[k + 1]]
            if np.linalg.norm(np.cross(P[t[1]] - P[t[0]], P[t[2]] - P[t[0]])) < 1e-9: continue
            M.append(m); TP.append(P[t]); TN.append([KN[f, i] for i in t])
    return np.array(M), np.array(TP), np.array(TN)
def kasa():
    P, Q, no = ayna(V, [f for f in F if MZ(f[0]) != 'motor']); ek = [(no[a, s], no[b, s]) for z in KESKIN for a, b in zip(z.split(), z.split()[1:]) for s in (1, -1)]; S = keskinler(P, Q, 24, [(min(e), max(e)) for e in ek], [(min(e), max(e)) for z in globals().get('DUZ', ()) for a, b in zip(z.split(), z.split()[1:]) for s in (1, -1) for e in [(no[a, s], no[b, s])]])
    P, Q, S = yumusat(P, Q, S, yum=[no[k, s] for ad, *_ in KEMER.values() for k in ad[1:-1] for s in (1, -1)] + [no[k, s] for k in globals().get('YUM', ()) for s in (1, -1)])
    sinir = sorted({i for e, f in kenarlar(Q).items() if len(f) == 1 for i in e})
    for on, (_, z, y, r) in KEMER.items():  # çamurluk ağzı tam daire
        k = [i for i in sinir if P[i][2] * on > 0 and abs(P[i][0]) > .8 and P[i][1] > .13 and abs(np.hypot(P[i][2] - z, P[i][1] - y) - r) < .045]; d = P[k][:, [2, 1]] - [z, y]; P[np.ix_(k, [2, 1])] = [z, y] + birim(d) * r
    derz = [(P[a], P[b], Q[f[0]][0], Q[f[1]][0]) for (a, b), f in ((e, [i for i, _ in sorted(((i, Q[i][0]) for i in f), key=lambda t: t[1])]) for e, f in kenarlar(Q).items() if len(f) == 2) if Q[f[0]][0] != Q[f[1]][0] and MZ(Q[f[0]][0]) == MZ(Q[f[1]][0]) == 'govde']
    return (*ucgenle(P, Q, S), derz)
PK = {'far': (.3, .32, .35), 'siyah': (.012, .012, .013), 'koyu': (.004, .004, .0045), 'karbon': (.02, .02, .022), 'izgara': (.03, .03, .033), 'metal': (.35, .35, .37), 'metalK': (.05, .05, .05), 'altin': (.62, .4, .08), 'turuncu': (.85, .16, .02), 'kirmizi': (.5, .01, .015), 'cam': (.05, .07, .085), 'panjur': (.01, .016, .016), 'lastik': (.008, .008, .008), 'parlak': (.55, .56, .58), 'cizgi': (.09, .092, .097)}
R = 2048; OL = 414.  # doku: 414 nokta/m; iki yan aynı yeri kullanır
def uvw(P):
    """üçgen -> (ada, nokta cinsinden x, y): 0 yan (z,y), 1 üst (z,x), 2 ön, 3 arka (x,y)"""
    n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); n = np.abs(birim(n)) * [1, .9, 1]; k = n.argmax(1); z = P.mean(1)[:, 2]; k = np.where(k == 2, np.where(z > 0, 2, 3), k); X, Y, Z = np.abs(P[..., 0]), P[..., 1], P[..., 2]
    x = np.where(k[:, None] < 2, (Z + 2.42) * OL, X * OL + 6 + (k[:, None] == 3) * 460); y = np.select([k[:, None] == 0, k[:, None] == 1], [Y * OL + 6, X * OL + 520], Y * OL + 980); return np.stack([x, y], -1)
def doku(P, M, derz):
    """ek yeri çizgilerine uzaklık alanı (alfa: 128 + mm/.16), RG düz"""
    from scipy.spatial import cKDTree
    from PIL import Image
    A = np.array([d[0] for d in derz]); B = np.array([d[1] for d in derz]); T = np.linspace(0, 1, 60); S = (A[:, None] + (B - A)[:, None] * T[None, :, None]).reshape(-1, 3); ait = np.repeat(np.arange(len(A)), 60); tr = cKDTree(S)
    al = np.full((R, R), 255.); en = np.full((R, R), 9.); sol = P.mean(1)[:, 0] >= -1e-6
    for p, u, m_ in zip(P[sol], uvw(P[sol]), M[sol]):
        x0, y0 = np.floor(u.min(0) - 2).astype(int); x1, y1 = np.ceil(u.max(0) + 2).astype(int); X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); M = np.array([u[1] - u[0], u[2] - u[0]]).T
        if abs(np.linalg.det(M)) < 1e-6: continue
        w = np.linalg.inv(M) @ np.stack([X.ravel() - u[0, 0], Y.ravel() - u[0, 1]]); w = np.stack([1 - w[0] - w[1], w[0], w[1]], 1); dis = np.maximum(-w.min(1), 0); k = dis < np.maximum(3 / np.maximum(np.abs(np.linalg.det(M)) ** .5, 1), .02); w, dis = w[k], dis[k]; ix, iy = X.ravel()[k].astype(int), Y.ravel()[k].astype(int); q = w @ p; d, j = tr.query(q); e = ait[j]; ab = birim(B[e] - A[e]); r = q - A[e]; bo = (r * ab).sum(1); ic = (bo > 0) & (bo < np.linalg.norm(B[e] - A[e], axis=1)); r = r - ab * bo[:, None]; dd = np.linalg.norm(r, axis=1); s = np.array([1 if m_ == max(derz[i][2:]) or m_ not in derz[i][2:] else -1 for i in e]); d = np.where(ic, dd, d) * s; v = np.clip(128 + d * 1000 / .16, 1, 255); iy = R - 1 - iy; m = dis < en[iy, ix]; al[iy[m], ix[m]] = v[m]; en[iy[m], ix[m]] = dis[m]
    a = np.full((R, R, 4), 128, np.uint8); a[..., 2] = 0; a[..., 3] = np.round(al); yol = B0 + f'/../../../assets/cars/{os.path.basename(B0)}_kabart'; Image.fromarray(a).save(yol + '.webp', lossless=True, exact=True); b = a.astype(float).reshape(R // 2, 2, R // 2, 2, 4).mean((1, 3)); Image.fromarray(np.round(b).astype(np.uint8)).save(yol + '_m.webp', lossless=True, exact=True); return a
def bin_yaz(yol, parca, S, pl):
    """parca: [(ad, konum, normal, uv | None, renk | None, parça no | None)]; düzen game.js decodeCarBin, parça no normalin 4. baytında"""
    import struct
    lo = np.min([p[1].reshape(-1, 3).min(0) for p in parca], 0) - .01; span = np.max([p[1].reshape(-1, 3).max(0) for p in parca], 0) + .01 - lo; H = dict(v=1, lo=lo.tolist(), span=span.tolist(), S=S, pl=pl, parts=[]); G = b''; pad = lambda b: b + b'\0' * (-len(b) % 4)
    for k, p, n, u, c, no in parca:
        p, n = p.reshape(-1, 3), birim(n.reshape(-1, 3)); no = np.zeros(len(p)) if no is None else np.repeat(no, 3); A = [np.round((p - lo) / span * 65535 - 32768), np.round(n * 127), no[:, None]] + ([] if c is None else [np.round(np.sqrt(np.repeat(c, 3, 0)) * 255)]) + ([] if u is None else [np.where(u.reshape(-1, 2)[:, :1] < 0, 65535, np.round(np.stack([u.reshape(-1, 2)[:, 0], 1 - u.reshape(-1, 2)[:, 1]], 1).clip(0, 1) * 65534))])
        U, I = np.unique(np.hstack(A).astype(np.int64), axis=0, return_inverse=True); I = I.reshape(-1, 3); I = I[(I[:, 0] != I[:, 1]) & (I[:, 1] != I[:, 2]) & (I[:, 0] != I[:, 2])].ravel(); assert len(U) < 65536
        G += pad(U[:, :3].astype('<i2').tobytes()) + U[:, 3:7].astype('i1').tobytes(); j = 7
        if c is not None: G += np.hstack([U[:, 7:10], np.zeros((len(U), 1), int)]).astype('u1').tobytes(); j = 10
        if u is not None: G += U[:, j:j + 2].astype('<u2').tobytes()
        G += pad(I.astype('<u2').tobytes()); H['parts'].append(dict(k=k, nv=len(U), ni=len(I), col=c is not None, uv=u is not None, i32=False))
    import json; hb = json.dumps(H, separators=(',', ':')).encode(); hb += b' ' * (-len(hb) % 4); open(yol, 'wb').write(struct.pack('<I', len(hb)) + hb + G); return {q['k']: q['ni'] // 3 for q in H['parts']}, len(G) // 1024
def oyun(M, P, N, derz):
    mz = np.array([MZ(m) for m in M]); no = np.array([int(m.split(':')[1]) if ':' in m else 0 for m in M]); no[no >= 20] = 0; x = P.mean(1)[:, 0]; no = np.where((no == 1) & (x < 0), 2, np.where((no == 12) & (x < 0), 13, no)); boya = np.isin(mz, ['govde', 'far', 'stop', 'ayna']); cam = np.isin(mz, ['on_cam', 'yan_cam']); d = ~boya & ~cam
    U = uvw(P[boya]) / R; U[mz[boya] == 'ayna'] = -1
    MO = np.array([V[k] * [s, 1, 1] + [0, -.035, 0] for s, k in ((1, 'rwi'), (-1, 'rwi'), (-1, 'rwl'), (1, 'rwl'))]); g1 = MO[[0, 1, 2, 0, 2, 3]].reshape(2, 3, 3); g1n = np.repeat(birim(np.cross(g1[:, 1] - g1[:, 0], g1[:, 2] - g1[:, 0]))[:, None], 3, 1); g1n *= np.sign(g1n[:, :1, 1:2])
    par = [('paint', P[boya], N[boya], U, None, no[boya]), ('detail', P[d], N[d], None, np.array([PK[m] for m in mz[d]]), no[d]), ('g0', P[mz == 'on_cam'], N[mz == 'on_cam'], None, None, None), ('g1', g1, g1n, None, None, None)] + [(g, P[(mz == 'yan_cam') & (x * s > 0)], N[(mz == 'yan_cam') & (x * s > 0)], None, None, None) for g, s in (('g2', 1), ('g3', -1))]
    S = dict(f=2.39, r=-2.39, y0=.13, h=1.136, W=2.03, zA=1.05, zB=.02, zC=-.5, zD=-.95, belt=.79, hIn=1.06, hood=.8, tail=.92, wR=.33, wf=1.35, wr=-1.35)
    doku(P[boya & (mz != 'ayna')], M[boya & (mz != 'ayna')], derz); print(bin_yaz(B0 + '/../../../assets/cars/aventador.bin', par, S, dict(f=[.335, 2.462, .74], r=[.61, -2.178, -.155])))
if __name__ == '__main__':
    from detay import yapkoy
    M, P, N, derz = kasa(); print('kasa', len(M), 'derz', len(derz)); M2, P2, N2 = yapkoy(P, M); M, P, N = np.concatenate([M, M2]), np.concatenate([P, P2]), np.concatenate([N, N2]); print('toplam', len(M)); oyun(M, P, N, derz); np.savez('/tmp/w/ag.npz', M=np.array([MZ(m) for m in M]), P=P, N=N)
