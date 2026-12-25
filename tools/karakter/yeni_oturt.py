# Eski karaktere (T duruşu, kaslı gövde) dikilmiş kıyafetleri yeni gövdeye (A duruşu) oturtur: assets/chars/kiyafet.glb -> erkek_kiyafet.glb
# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/karakter/yeni_oturt.py -- tools/arac/is/karakter/cik assets/chars/erkek_kiyafet.glb
# 1) kemik kemik taşı (dönüş + boy oranı, yumuşak ağırlık) 2) aynı taşımayı eski gövdeye yapıp yeni gövdeye çek, farkı kumaşa ver 3) gövdeye gireni it, yumuşat 4) ağırlık yeni gövdeden
import bpy, sys, os, json, struct, numpy as np; from mathutils import Vector; from mathutils.bvhtree import BVHTree
IS, CIK = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:][:2]); OLC = 2.; BOL = {}
PARCA = {'bomber': .010, 'hirka': .011, 'palto': .013, 'takim': .011, 'kazak': .007, 'gomlek': .006, 'ic_tisort': .003, 'ic_kazak': .004, 'ic_gomlek': .003, 'kravat': .016, 'esofman': .008, 'kumas': .006}  # en az boşluk (m)
ENCOK = {'bomber': .016, 'hirka': .018, 'palto': .022, 'takim': .018, 'kazak': .012, 'gomlek': .012, 'esofman': .010, 'kumas': .008, 'ic_tisort': .004, 'ic_kazak': .005, 'ic_gomlek': .004, 'kravat': .017}  # gövde ve kolda iç katın en çok boşluğu: eski kaslı gövdenin bolluğu belde armut gibi duruyordu
def glb(y): d = open(y, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; return json.loads(d[20:20 + n]), d[28 + n:]
KOD = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; BOY = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def al(J, b, i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(KOD[a['componentType']]); n = BOY[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); s = v.get('byteStride') or n * t.itemsize
    q = np.ndarray((a['count'], n), t, b, o, (s, t.itemsize)).copy(); return q / np.iinfo(t).max if a.get('normalized') else q
def iskelet(J, b): s = J['skins'][0]; M = np.linalg.inv(al(J, b, s['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(float)); return [J['nodes'][j]['name'] for j in s['joints']], M
EJ, EB = glb('assets/chars/kiyafet.glb'); YJ, YB = glb('assets/chars/erkek.glb'); MJ, MB = glb('assets/chars/male.glb'); EA, EM = iskelet(EJ, EB); YA, YM = iskelet(YJ, YB); MA, MM = iskelet(MJ, MB); PAK = EJ['asset']['extras']['paket']; YM = YM[[YA.index(a) for a in EA]]; nb = len(EA); no = {a: i for i, a in enumerate(EA)}
# ---- kemik dönüşümü: eski bağ -> yeni bağ
COC = dict(pelvis='spine_01', spine_01='spine_02', spine_02='spine_03', spine_03='neck_01', neck_01='Head'); COC.update({f'{a}_{y}': f'{b}_{y}' for y in 'lr' for a, b in dict(clavicle='upperarm', upperarm='lowerarm', lowerarm='hand', hand='middle_01', thigh='calf', calf='foot', foot='ball').items()}); AF = []
for a, i in no.items():
    R0, t0, R1, t1 = EM[i][:3, :3], EM[i][:3, 3], YM[i][:3, :3], YM[i][:3, 3]; S = np.eye(3); c = COC.get(a)
    if c in no: d = EM[no[c]][:3, 3] - t0; k = np.linalg.norm(YM[no[c]][:3, 3] - t1) / np.linalg.norm(d); d /= np.linalg.norm(d); S += (k - 1) * np.outer(d, d)
    D = R1 @ R0.T
    if a in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'): D = np.eye(3)
    A = D @ S; AF.append(np.c_[A, t1 - A @ t0])
AF = np.array(AF); uyg = lambda W, P: np.einsum('ij,jkl,il->ik', W, AF, np.c_[P, np.ones(len(P))])
def tam(J, W4, I4, ad):  # 4'lü ağırlık -> kemik sırası EA
    W = np.zeros((len(W4), nb)); m = np.array([no[a] for a in ad]); [np.add.at(W, (np.arange(len(W4)), m[I4[:, q].astype(int)]), W4[:, q]) for q in range(4)]; return W / np.maximum(W.sum(1)[:, None], 1e-9)
def kaynak(P, d=2e-5): _, ix, t = np.unique(np.round(P / d).astype(int), axis=0, return_index=True, return_inverse=True); return ix, t.ravel()
def kom(T, n): K = np.unique(np.sort(np.r_[T[:, :2], T[:, 1:], T[:, [2, 0]]], 1), axis=0); K = K[K[:, 0] != K[:, 1]]; return K, np.maximum(np.bincount(K.ravel(), minlength=n), 1)[:, None]
def yum(X, K, dg, n, g=.5):
    for _ in range(n): Q = np.zeros_like(X); np.add.at(Q, K[:, 0], X[K[:, 1]]); np.add.at(Q, K[:, 1], X[K[:, 0]]); X = X + (Q / dg - X) * g
    return X
def yon(P, T): n = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N = np.zeros_like(P); [np.add.at(N, T[:, q], n) for q in range(3)]; return N / np.maximum(np.linalg.norm(N, axis=1)[:, None], 1e-12)
agac = lambda P, T: BVHTree.FromPolygons([Vector(p) for p in P], [tuple(map(int, t)) for t in T])
def yakin(A, P): r = [A.find_nearest(Vector(p)) for p in P]; return np.array([q[0] for q in r]), np.array([q[2] for q in r])
# ---- gövdeler
bpy.ops.wm.open_mainfile(filepath=IS + '/govde.blend'); me = bpy.data.objects['hafif'].data; me.calc_loop_triangles(); V = np.array([v.co for v in me.vertices]); YP = np.c_[V[:, 0], V[:, 2], -V[:, 1]]; YT = np.array([t.vertices for t in me.loop_triangles]); YN = yon(YP, YT); D = np.load(IS + '/agirlik.npz'); YW = np.zeros((len(YP), nb))
for q, a in enumerate(D['AD']):
    a = str(a); y = a[-2:]; h = 'neck_01' if a == 'Head' else 'hand' + y if a[:-5] in ('thumb', 'index', 'middle', 'ring', 'pinky') else a; YW[:, no[h]] += D['AW'][:, q]  # kumaş parmağa ve kafaya bağlanmaz
YA_ = agac(YP, YT); merk = YP[YT].mean(1)
if (np.einsum('ij,ij->i', YN, YP - [0, 0, 0])[YP[:, 0] > .1].mean()) < 0: YN = -YN; YT = YT[:, ::-1]
G = [m for m in MJ['meshes'] if max(MJ['accessors'][p['attributes']['POSITION']]['count'] for p in m['primitives']) > 2500 and 'Face' not in m['name']][0]; print('eski gövde', G['name']); P, T, W, k = [], [], [], 0
for p in G['primitives']: a = p['attributes']; q = al(MJ, MB, a['POSITION']); P.append(q); T.append(al(MJ, MB, p['indices']).reshape(-1, 3).astype(int) + k); W.append(tam(MJ, al(MJ, MB, a['WEIGHTS_0']).astype(float), al(MJ, MB, a['JOINTS_0']), MA)); k += len(q)
P, T, W = map(np.concatenate, (P, T, W)); ix, t = kaynak(P); GP, GT, GW = P[ix].astype(float), t[T], W[ix]; K, dg = kom(GT, len(GP)); GQ = uyg(yum(GW, K, dg, 8), GP); print('eski gövde köşe', len(GP), 'boy', np.ptp(GP, 0).round(2))
for tur in range(4):  # taşınan eski gövdeyi yeni gövdenin yüzeyine çek
    N = yon(GQ, GT); r, f = yakin(YA_, GQ); uy = np.einsum('ij,ij->i', N, YN[YT[f]].mean(1)); ok = (uy > .2) & (np.linalg.norm(r - GQ, axis=1) < .09); E = np.where(ok[:, None], r - GQ, 0); w = ok[:, None].astype(float); GQ = GQ + yum(E, K, dg, 14) / np.maximum(yum(w, K, dg, 14), .15)
r, _ = yakin(YA_, GQ); print('gövde oturdu, kalan mm', (np.percentile(np.linalg.norm(r - GQ, axis=1), [50, 90]) * 1000).round(1)); GF = GQ - uyg(yum(GW, K, dg, 8), GP)
from mathutils.kdtree import KDTree; KD = KDTree(len(GP)); [KD.insert(Vector(p), i) for i, p in enumerate(GP)]; KD.balance(); YK = KDTree(len(YP)); [YK.insert(Vector(p), i) for i, p in enumerate(YP)]; YK.balance()
def ornek(kd, X, Q, n, s): o = np.zeros((len(Q), X.shape[1])); [o.__setitem__(i, (lambda L: np.average(X[[l[1] for l in L]], axis=0, weights=[np.exp(-((l[2] - L[0][2]) / s) ** 2) + 1e-6 for l in L]))(kd.find_n(Vector(p), n))) for i, p in enumerate(Q)]; return o
# ---- kıyafetler
CZ = []; dug = {n.get('mesh'): n['name'] for n in EJ['nodes'] if 'mesh' in n}
for mi, m in enumerate(EJ['meshes']):
    ad = dug.get(mi, m['name']); kok = ad.split('.')[0]
    if kok not in PARCA: continue
    PR, k = [], 0; X = []
    for p in m['primitives']: a = p['attributes']; q = al(EJ, EB, a['POSITION'])[:, :3] * PAK; PR.append((len(q), al(EJ, EB, p['indices']).reshape(-1, 3).astype(int), EJ['materials'][p['material']]['name'])); X.append((q, al(EJ, EB, a['NORMAL'])[:, :3], tam(EJ, al(EJ, EB, a['WEIGHTS_0']).astype(float), al(EJ, EB, a['JOINTS_0']), EA)))
    P0, N0, W0 = (np.concatenate([x[q] for x in X]).astype(float) for q in range(3)); of = np.cumsum([0] + [p[0] for p in PR]); T0 = np.concatenate([p[1] + of[i] for i, p in enumerate(PR)]); ix, t = kaynak(P0); P, W, T = P0[ix], W0[ix], t[T0]; n = len(P); T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; K, dg = kom(T, n)
    et = np.arange(n)
    while True:  # bağlı parçalar
        y = et.copy(); np.minimum.at(y, K[:, 0], et[K[:, 1]]); np.minimum.at(y, K[:, 1], et[K[:, 0]]); y = y[y]
        if (y == et).all(): break
        et = y
    _, et = np.unique(et, return_inverse=True); ne = et.max() + 1; say = np.bincount(et); KU = [np.ptp(P[et == e], 0).max() if say[e] < 400 else 9 for e in range(ne)]; kati = np.array([k_ < .05 for k_ in KU])[et]  # düğme, fermuar dişi: bükülmeden taşınır
    def topla(X): s = np.zeros((ne, X.shape[1])); np.add.at(s, et, X); s /= say[:, None]; return np.where(kati[:, None], s[et], X)
    # yumuşatma ağa göre değil yere göre: iç ve dış kat, dikişin iki yanı hep aynı kayar (yoksa etek ucunda katlar birbirine giriyor, dikiş açılıyordu)
    kare = lambda A: np.maximum((A * A).sum(1)[:, None] + (A * A).sum(1)[None] - 2 * A @ A.T, 0).astype(np.float32); ayri = (P[:, 0][:, None] * P[:, 0][None] < 0) & (P[:, 1][:, None] < .87) & (kok in ('esofman', 'kumas'))
    def yakinlik(A, s): M = np.exp(-kare(A) / (2 * s * s)); M[ayri] = 0; return M / M.sum(1)[:, None]
    S0 = yakinlik(P.astype(np.float32), .020); Ws = W.astype(np.float32)
    for _ in range(3): Ws = S0 @ Ws
    fk = ornek(KD, GF, P, 10, .03)
    for _ in range(2): fk = S0 @ fk
    Q = uyg(topla(Ws), P) + topla(fk); bos, enc = PARCA[kok], ENCOK.get(kok, 9); S1 = yakinlik(Q.astype(np.float32), .018); kom_ = kare(Q.astype(np.float32)) < .028 ** 2; kom_[ayri] = False
    etek = np.clip((Q[:, 1] - .84) / .07, 0, 1) if kok in ('palto', 'takim') else np.ones(n); etek = etek * (1 if kok[:3] == 'ic_' else np.clip((1.42 - Q[:, 1]) / .08, 0, 1))
    for tur in range(8):  # en içteki kat en az boşlukta, bütün katlar aynı kadar kayar
        r, f = yakin(YA_, Q); nn = YN[YT[f]].mean(1); nn = S1 @ (nn / np.linalg.norm(nn, axis=1)[:, None]); nn /= np.maximum(np.linalg.norm(nn, axis=1)[:, None], 1e-6); fr = Q - r; uz = np.linalg.norm(fr, axis=1); d = np.where(np.einsum('ij,ij->i', fr, YN[YT[f]].mean(1)) < 0, -uz, uz)
        m_ = np.where(kom_, d[None], 9).min(1); it = np.clip(bos - m_, 0, .05) - np.clip(m_ - enc, 0, .04) * .7 * etek; it = np.where(m_ > .09, 0, it); Q = Q + topla((S1 @ (S1 @ it))[:, None] * nn * (1.15 if tur < 6 else 1))
    if kok in ('palto', 'takim'):  # etek kalçadan düz iner: her yönde kalçadaki dış yarıçaptan az açılır
        mz = Q[(Q[:, 1] > .9) & (Q[:, 1] < 1)][:, 2].mean(); th = np.arctan2(Q[:, 0], Q[:, 2] - mz); R = np.hypot(Q[:, 0], Q[:, 2] - mz); kz = (np.abs(Q[:, 0]) < .30) & (W[:, [no[a] for a in no if a[:4] in ('hand', 'lowe', 'uppe')]].sum(1) < .3)
        def dis(y0, y1, t): c = np.where(kz & (Q[:, 1] > y0) & (Q[:, 1] < y1))[0]; g = np.abs(np.angle(np.exp(1j * (th[c] - t)))) < .22; return R[c][g].max() if g.any() else 0
        ac = np.linspace(-np.pi, np.pi, 49); kal = np.array([dis(.92, .99, tt) for tt in ac]); ys = np.arange(.99, Q[:, 1].min() - .04, -.03); ol = np.ones((len(ys), 49))
        for i, y in enumerate(ys):
            for j_, tt in enumerate(ac): q = dis(y - .03, y + .03, tt); ol[i, j_] = min(1, (kal[j_] + max(0, .95 - y) * (.07 if kok == 'palto' else .04)) / q) if q > 0 else 1
        for _ in range(4): ol[:, 1:-1] = (ol[:, 2:] + ol[:, :-2] + 2 * ol[:, 1:-1]) / 4; ol[1:-1] = (ol[2:] + ol[:-2] + 2 * ol[1:-1]) / 4
        for i in np.where(kz & (Q[:, 1] < .99))[0]: fy = np.clip((.99 - Q[i, 1]) / .03, 0, len(ys) - 1.001); ft = np.clip((th[i] + np.pi) / (2 * np.pi) * 48, 0, 47.999); a, c_ = int(fy), int(ft); u, w_ = fy - a, ft - c_; k_ = (ol[a, c_] * (1 - w_) + ol[a, c_ + 1] * w_) * (1 - u) + (ol[a + 1, c_] * (1 - w_) + ol[a + 1, c_ + 1] * w_) * u; Q[i, 0] *= k_; Q[i, 2] = mz + (Q[i, 2] - mz) * k_
    if kok in ('bomber', 'hirka'):  # lastik kumaşın üstünde: altındaki kumaş arasından çıkıp testere gibi duruyordu
        lt = np.zeros(n, bool); [lt.__setitem__(t[of[i]:of[i + 1]], True) for i, p in enumerate(PR) if p[2] == 'rib']; gb = (Q[:, 1] < 1.1) & (W[:, [no[a] for a in no if a[:4] in ('hand', 'lowe', 'uppe')]].sum(1) < .3); yr = Q[lt & gb][:, 1].max(); alti = ~lt & ~kati & gb; ic_ = alti * np.clip((yr + .004 - Q[:, 1]) / .012, 0, 1); Q = Q + nn * (lt * np.where(gb, .007, .0045) - ic_ * .014)[:, None]; print('lastik üstü', round(float(yr), 3), 'içeri', int((ic_ > 0).sum()))
    # ağırlık: gövdeye yakın kumaş yeni gövdeden, uzak (etek, kapüşon) eskisinden
    r, f = yakin(YA_, Q); d = np.linalg.norm(Q - r, axis=1); kk = 1 - np.clip((d - .035) / .05, 0, 1); kk = S1 @ kk[:, None]; Wy = ornek(YK, YW, Q, 8, .02); We = W.copy(); We[:, no['neck_01']] += We[:, no['Head']]; We[:, no['Head']] = 0; Wn = Wy * kk + We * (1 - kk)
    for y in 'lr':  # koltuk altı: en yakın gövde noktası kol çıkabiliyor, kumaş kola bağlanıp kol kalkınca ters dönüyordu. Kol payı eski dikimdekinden uzaklaşmaz
        kb = [no[a + '_' + y] for a in ('upperarm', 'lowerarm', 'hand')]; eo = S0 @ (S0 @ We[:, kb].sum(1)); yo = Wn[:, kb].sum(1); hd = np.clip(yo, eo - .10, eo + .10); o_ = np.where(yo > 1e-4, hd / np.maximum(yo, 1e-4), 1)[:, None]; gk = [i for i in range(nb) if i not in kb]; gt = Wn[:, gk].sum(1); Wn[:, kb] *= o_; ek_ = (hd > 0) & (yo <= 1e-4); Wn[ek_, kb[0]] = hd[ek_]; Wn[:, gk] *= ((1 - Wn[:, kb].sum(1)) / np.maximum(gt, 1e-4))[:, None]
    Wn = np.maximum(Wn, 0); Wn /= np.maximum(Wn.sum(1)[:, None], 1e-9); Wn = topla(S0 @ yum(Wn, K, dg, 24)); s = np.argsort(-Wn, 1)[:, :4]; w4 = np.take_along_axis(Wn, s, 1); w4 /= w4.sum(1)[:, None]
    # yön: eski yönün yüzeye göre farkı korunur
    A_, B_ = yon(P, T), yon(Q, T); v = np.cross(A_, B_); c = np.einsum('ij,ij->i', A_, B_)[:, None]; don = lambda x, i: x * c[i] + np.cross(v[i], x) + v[i] * np.einsum('ij,ij->i', v[i], x)[:, None] / np.maximum(1 + c[i], .05); N1 = don(N0, t); N1 /= np.maximum(np.linalg.norm(N1, axis=1)[:, None], 1e-9); bz = (np.einsum('ij,ij->i', N1, B_[t]) < .45) & (np.einsum('ij,ij->i', N0, A_[t]) > .3); N1[bz] = B_[t][bz]; gn = YN[YT[f]].mean(1); gn /= np.linalg.norm(gn, axis=1)[:, None]; gn = topla(S1 @ gn); gn /= np.linalg.norm(gn, axis=1)[:, None]; uv = np.c_[np.arctan2(gn[:, 0], gn[:, 2]) / np.pi, gn[:, 1]]
    r, f = yakin(YA_, Q); nn = YN[YT[f]].mean(1); d = np.einsum('ij,ij->i', Q - r, nn / np.linalg.norm(nn, axis=1)[:, None]); print(f'{ad:12s} köşe {n:5d} parça {ne:4d}  içeride %{(d < 0).mean() * 100:.1f}  boşluk mm {(np.percentile(d, [5, 50, 95]) * 1000).round(0)}  kol ucu x {np.abs(Q[:, 0]).max():.3f}')
    CZ.append((ad, [(ma, Q[t[of[i]:of[i + 1]]], N1[of[i]:of[i + 1]], uv[t[of[i]:of[i + 1]]], w4[t[of[i]:of[i + 1]]], s[t[of[i]:of[i + 1]]], tr) for i, (_, tr, ma) in enumerate(PR)]))
# ---- yaz: iskelet erkek.glb'den aynen, sayılar paketle.py düzeninde
kutu = bytearray(); BV, AC, ME, MT = [], [], [], []; js = [YJ['nodes'][j]['name'] for j in YJ['skins'][0]['joints']]; sir = np.array([js.index(a) for a in EA])
def ekle(a, tur, kod, norm=False, adim=None, sinir=None):
    while len(kutu) % 4: kutu.append(0)
    BV.append(dict(buffer=0, byteOffset=len(kutu), byteLength=a.nbytes, **({'byteStride': adim} if adim else {}))); q = dict(bufferView=len(BV) - 1, componentType=kod, count=len(a), type=tur, **({'normalized': True} if norm else {}))
    if sinir: q['min'], q['max'] = sinir
    kutu.extend(a.tobytes()); AC.append(q); return len(AC) - 1
for ad, L in CZ:
    pr = []
    for ma, Q, N, U, w, s, tr in L:
        if ma not in MT: MT.append(ma)
        pq = np.c_[np.round(Q / OLC * 32767), np.zeros(len(Q))].astype('<i2'); wq = np.round(w * 255).astype(int); wq[:, 0] += 255 - wq.sum(1)
        pr.append({'attributes': dict(POSITION=ekle(pq, 'VEC3', 5122, True, 8, (pq[:, :3].min(0).tolist(), pq[:, :3].max(0).tolist())), NORMAL=ekle(np.c_[np.round(N * 127), np.zeros(len(N))].astype('i1'), 'VEC3', 5120, True, 4), TEXCOORD_0=ekle(np.round(U / OLC * 32767).astype('<i2'), 'VEC2', 5122, True), JOINTS_0=ekle(sir[s].astype('u1'), 'VEC4', 5121), WEIGHTS_0=ekle(wq.astype('u1'), 'VEC4', 5121, True)), 'indices': ekle(tr.astype('<u2').ravel(), 'SCALAR', 5123), 'material': MT.index(ma)})
    ME.append({'name': ad, 'primitives': pr})
nd = [n for n in YJ['nodes'] if 'mesh' not in n]; assert YJ['nodes'][:len(nd)] == nd; ib = ekle(al(YJ, YB, YJ['skins'][0]['inverseBindMatrices']).astype('<f4'), 'MAT4', 5126); sk = {**YJ['skins'][0], 'inverseBindMatrices': ib}; kok = [i for i in YJ['scenes'][0]['nodes'] if i < len(nd)]
j = dict(asset={'version': '2.0', 'generator': 'yeni_oturt.py', 'extras': {'paket': OLC}}, scene=0, scenes=[{'nodes': kok + list(range(len(nd), len(nd) + len(ME)))}], nodes=nd + [{'name': m['name'].split('.')[0], 'mesh': i, 'skin': 0} for i, m in enumerate(ME)], meshes=ME, materials=[{'name': a} for a in MT], skins=[sk], accessors=AC, bufferViews=BV, buffers=[{'byteLength': len(kutu) + (-len(kutu) % 4)}])
kutu.extend(b'\0' * (-len(kutu) % 4)); s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); open(CIK, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(kutu)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(kutu), b'BIN\0') + bytes(kutu)); print('YAZILDI', os.path.getsize(CIK) // 1024, 'KB')
