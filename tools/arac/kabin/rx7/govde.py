# RX-7 kabininin gövdeye oturan parçaları: ölçüler kasanın kendi ağından ışınla alınır (rx7.py çağırır)
# kapı sacının ek yeri çizgisi, kasa betiğinden: y'ye göre arka ve ön kenar (z), en alt y
_B = os.path.join(KOK, 'tools/arac'); sys.path[:0] = [_B + '/rx7', _B + '/aventador']; import dikis
_M, _K, _, _E = dikis.kasa(); _z = np.array([dikis.MZ(m) for m in _M]); _ag = lambda T: BVHTree.FromPolygons([tuple(p) for p in T.reshape(-1, 3).tolist()], np.arange(len(T) * 3).reshape(-1, 3).tolist())
PT = _ag(_K[_z == 'govde']); AG = _ag(_K[~np.isin(_z, ['on_cam', 'yan_cam', 'arka_cam'])])  # yalnız dış yüz: kapı ağzının iç şeritleri ve fitiller ışını kesmesin
KE = np.array([(u[1:], v[1:]) for u, v, g, h in _E if 'govde:1' in (g, h) and u[0] > 0]); KM = np.array([.60, -.20]); KU = KE.max((0, 1))[0]
def kapi_ici(y, z, pay=.015):  # nokta kapı sacının kenarına 15 mm'den yakınsa ya da dışındaysa en yakın kenarın 15 mm içine taşınır; kapının üstünde yalnız z oynar
    p = np.array([min(y, KU), z]); a, d = KE[:, 0], KE[:, 1] - KE[:, 0]; t = np.clip(((p - a) * d).sum(1) / (d * d).sum(1), 0, 1)[:, None]; c = a + d * t; i = ((p - c) ** 2).sum(1).argmin(); n = np.array([-d[i][1], d[i][0]]) / np.hypot(*d[i]); n = n if n @ (KM - c[i]) > 0 else -n
    if (p - c[i]) @ n >= pay: return y, z
    q = c[i] + n * pay; return y if y > KU else float(q[0]), float(q[1])
def kapi_son(v, o):  # panel kapı sacının kenarından 15 mm, yüzünden 12 mm içeride kalır (yap.py kapıyı yerine oturtunca çağırır; noktalar araba uzayında)
    n, en, kes, YER = 0, 0, 0, None
    for i in range(o, len(v)): x, y, z = v[i]; v[i] = (x, *kapi_ici(y, z)); kes += v[i] != (x, y, z)
    print('PARCA kapı: kenardan içeri alınan nokta', kes)
    for i in range(o, len(v)):
        x, y, z = v[i]; h = [q.x for e in (0, .02, .04) if (q := PT.ray_cast(Vector((.45, y - e, z)), Vector((1, 0, 0)), .7)[0])]
        if h and abs(x) > min(h) - .012: n += 1; YER = [round(q, 3) for q in (x, y, z, min(h))] if abs(x) - min(h) + .012 > en else YER; en = max(en, abs(x) - min(h) + .012); v[i] = (math.copysign(min(h) - .012, x), y, z)
    print('PARCA kapı: sacın içine çekilen nokta', n, 'en çok', round(en, 3), YER)
A.kapi_son = kapi_son
# kapının üstü ve eni yan camın alt kenarını izler: camın z kesitindeki en alçak nokta (yap.py'deki kz ve ky'nin tersi)
def camkes(z):
    V, J = A.P['g2']; T = V[J]; P = []
    for a, b in ((0, 1), (1, 2), (2, 0)):
        p, q = T[:, a], T[:, b]; k = (p[:, 2] - z) * (q[:, 2] - z) < 0; t = ((z - p[k, 2]) / (q[k, 2] - p[k, 2]))[:, None]; P.append(p[k] + (q[k] - p[k]) * t)
    P = np.concatenate(P); i = P[:, 1].argmin(); return abs(P[i, 0]), P[i, 1]
_c = np.abs(A.P['g2'][0]); CZ = np.linspace(A.P['g2'][0][:, 2].min() + .06, A.P['g2'][0][:, 2].max() - .04, 12); CK = [camkes(z) for z in CZ]; camx = lambda z: float(np.interp(z, CZ, [q[0] for q in CK])); camy = lambda z: float(np.interp(z, CZ, [q[1] for q in CK]))
print('cam alt kenarı', [(round(float(z), 2), round(float(x), 3), round(float(y), 3)) for z, (x, y) in zip(CZ, CK)][::3])
d_ = max(A.O['y0'] + .305, min(A.sil - .14, .652 + A.OF.y))
for i, (x, y, z) in enumerate(A.KP.v): zc = A.bp + .005 + (z + .495) / 1.255 * (A.zF - A.bp - .010); f = (camy(zc) + .006 - d_) / (A.sil - d_); A.KP.v[i] = (x + math.copysign(camx(zc) - .022 - A.iw, x), .652 + (y - .652) * f if y > .652 else y, z)
# ayak boşluğunun yanı: kapının önünden ön duvara kadar, tabandan torpidoya
zk_ = A.zF - A.OF.z; yuzey_ = lambda s: [[(s * (w_ + e), y, z) for y, e in ((f_ - .02, .03), (.45, .02), (.62, .0), (.86, -.02))] for z in (zk_ - .10, zk_ + .05, zk_ + .20, .92)]
for s in (1, -1): yuzey(K, 'alt', yuzey_(s), (0, .6, .3))
# tavan: kasanın iç yüzünü izler
bz = A.O['camUst']; gy = 1.14 + A.OF.y; zb = A.OF.z - .62; TX = np.linspace(0, .58, 13); R = []
def camust(x):  # ön camın üst kenarı ortadan yana geriye kıvrılır: x kesitindeki en yüksek noktanın z'si
    V, J = A.P['g0']; T = V[J]; P = []
    for a, b in ((0, 1), (1, 2), (2, 0)):
        p, q = T[:, a], T[:, b]; k = (p[:, 0] - x) * (q[:, 0] - x) < 0; t = ((x - p[k, 0]) / (q[k, 0] - p[k, 0]))[:, None]; P.append(p[k] + (q[k] - p[k]) * t)
    P = np.concatenate(P); return P[P[:, 1].argmax(), 2]
ZF = [camust(max(.004, min(x, .50))) + .004 for x in TX]; print('ön cam üst kenarı z', [round(float(z), 3) for z in ZF])
CT = BVHTree.FromPolygons([tuple(p) for p in A.P['g0'][0].tolist()], A.P['g0'][1].tolist()); G2Z = A.P['g2'][0][:, 2]
def yancam(z):  # yan camın üst kenarının x'i: tavan orada biter, camı örtmez
    z = max(G2Z.min() + .03, min(G2Z.max() - .03, z)); V, J = A.P['g2']; T = V[J]; P = []
    for a, b in ((0, 1), (1, 2), (2, 0)):
        p, q = T[:, a], T[:, b]; k = (p[:, 2] - z) * (q[:, 2] - z) < 0; t = ((z - p[k, 2]) / (q[k, 2] - p[k, 2]))[:, None]; P.append(p[k] + (q[k] - p[k]) * t)
    P = np.concatenate(P); i = P[:, 1].argmax(); return abs(P[i, 0]), P[i, 1]
for u in np.linspace(0, 1, 14):
    L = []; zk = ZF[-1] + (zb - ZF[-1]) * u; xm, ym = yancam(zk)
    for x, zf in zip(TX / TX[-1] * (min(xm, .60) - .003), ZF): z = zf + (zb - zf) * u; h = AG.ray_cast(Vector((x, gy - .06, z)), Vector((0, 1, 0)), .6); h = h if h[0] else CT.ray_cast(Vector((x, gy - .06, z)), Vector((0, 1, 0)), .6); L.append((x, h[0].y if h[0] else None, z))  # kenarda sac yoksa camın kendisi
    y0_ = max([v for _, v, _ in L if v] + [0]) or bz[0]; son = y0_; Y = []
    for k, (_, v, _) in enumerate(L): son = min(son + .004, v if v else ym + .012 if k > 9 else son - .004); Y.append(son - .014)
    R.append([(x, y - A.OF.y, z - A.OF.z) for (x, _, z), y in zip(L, Y)])
R = [[(-x, y, z) for x, y, z in r[:0:-1]] + r for r in R]; yuzey(K, 'kumas', R, (0, .6, -.4)); TAV = R
ayna(); direkler()
# kapının arkası: yan duvar, arka direk ve bagaj üstü tek kabuk. Orta eksenden dışa ışın atılır, ilk çarptığı sacın 18 mm içine nokta konur; cama çarpan yer boş kalır
G_ = [[], []]
for k in ('g1', 'g2', 'g3'):
    if k in A.P: Q, J = A.P[k]; G_[1] += (J + len(G_[0])).tolist(); G_[0] += [tuple(p) for p in Q.tolist()]
GT = BVHTree.FromPolygons(*G_); arkaZ = min(p[2] for p in G_[0]) - .02; z0_ = A.bp + .25; zs_ = arkaZ; raf = f_ + .30  # raf: koltuk arkasındaki halı kaplı zemin
oy = max(.62, raf + A.OF.y + .05); T0, T9 = math.radians(-34), pi / 2
def isin(z, t):  # (nokta, hangi cam: 0 sac, 1 yan, 2 arka)
    o, d = Vector((0, oy, z)), Vector((cos(t), sin(t), 0)); h = AG.ray_cast(o, d, 1.2)[3]; g = GT.ray_cast(o, d, 1.2)[3]; cam = g is not None and (h is None or g < h + .004); u = g if cam else h
    p = o + d * (u - .018) if u else Vector((A.iw + .02, oy + math.tan(t) * (A.iw + .02), z)); y1 = f_ + A.OF.y - .02
    if p.y < y1: p = Vector((p.x * min(1, (oy - y1) / max(.01, oy - p.y)) if t < 0 else p.x, y1, z))
    return p, (1 if abs((o + d * u).x) > .45 and t < 1.1 and z > yanZ else 2) if cam else 0
yanZ = A.P['g2'][0][:, 2].min() - .005; TT_ = np.linspace(T0, T9, 60)
def sinir(z, a, b, k):  # a ile b arasında k camının başladığı açı
    ic = isin(z, b)[1] == k
    for _ in range(9): m = (a + b) / 2; a, b = (a, m) if (isin(z, m)[1] == k) == ic else (m, b)
    return (a + b) / 2
ortaZ = next(z for z in np.linspace(z0_, zs_, 400) if isin(z, T9 - .002)[1] == 2)  # arka camın ortadaki üst kenarı
satir = []
for z in sorted(set([*np.linspace(z0_, zs_, 34), yanZ + .012, yanZ - .006, ortaZ + .004, ortaZ - .002]), reverse=True):
    q = [isin(z, t)[1] for t in TT_]; y = [i for i, k in enumerate(q) if k == 1]; a = [i for i, k in enumerate(q) if k == 2]
    satir.append([z, (sinir(z, TT_[y[0] - 1], TT_[y[0]], 1), sinir(z, TT_[y[-1]], TT_[y[-1] + 1], 0)) if y else None, sinir(z, TT_[a[0] - 1], TT_[a[0]], 2) if a else T9])
son = next((r[1] for r in reversed(satir) if r[1]), (.4, .4)); kap = sum(son) / 2
for r in satir: r[1] = r[1] or (min(kap, r[2]),) * 2
for s in (1, -1):
    for kol_, n, mt in (((lambda r: (T0, r[1][0])), 12, 'alt'), ((lambda r: (r[1][1], max(r[1][1], r[2]))), 14, 'kumas')):
        R = []
        for r in satir: a, b = kol_(r); a += .006 * (a > T0); b -= .006 * (b < T9); L = [isin(r[0], a + (b - a) * i / n)[0] for i in range(n + 1)]; R.append([(s * p.x, p.y - A.OF.y, p.z - A.OF.z) for p in L])
        yuzey(K, mt, R, (0, oy - A.OF.y, (z0_ + zs_) / 2 - A.OF.z)); yuzey(K, 'alt', [R[-1], [(0, y, z) for x, y, z in R[-1]]], (0, .8, 3))  # en arkada kapak: camın altından gövdenin içi görünmesin
za_ = A.bp - A.OF.z + .02; wr = min(.70, A.iw + .02); yuzey(K, 'hali', [[(x * wr, y, z) for x in (-1, -.5, 0, .5, 1)] for y, z in ((f_ - .01, -.600), (raf - .02, -.640), (raf, -.660), (raf + .015, (zs_ - A.OF.z) * .5 - .33), (raf + .03, zs_ - A.OF.z + .02))], (0, 1.2, -.2))
# ön direğin dibi ile kapı ucu arasındaki köşe (iskelet.py: y0, p0, wsb)
for s in (1, -1): yuzey(K, 'ust', [[(s * x, y - A.OF.y, z - A.OF.z) for x, y, z in ((a + .004, b + .002, c), (a - .010, b + .007, c), (a - .030, b - .004, c), (a - .040, b - .035, c), (a - .012, b - .09, c))] for a, b, c in ((.716, .800, .22), (.718, .802, .30), (.720, .798, .42), (.712, .798, .48), (.690, .800, .52))], (0, .9, .1))
