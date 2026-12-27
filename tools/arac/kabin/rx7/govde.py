# RX-7 kabininin gövdeye oturan parçaları: ölçüler kasanın kendi ağından ışınla alınır (rx7.py çağırır)
V_, F_ = [], []
for k in ('paint', 'detail'): Q, J = A.P[k]; F_ += (J + len(V_)).tolist(); V_ += [tuple(p) for p in Q.tolist()]
AG = BVHTree.FromPolygons(V_, F_); PT = BVHTree.FromPolygons([tuple(p) for p in A.P['paint'][0].tolist()], A.P['paint'][1].tolist())
def kapi_son(v, o):  # panel sacın 12 mm içinde kalır (yap.py kapıyı yerine oturtunca çağırır; noktalar araba uzayında)
    n, en = 0, 0
    for i in range(o, len(v)):
        x, y, z = v[i]; h = [q.x for e in (0, .02, .04) if (q := PT.ray_cast(Vector((.45, y - e, z)), Vector((1, 0, 0)), .7)[0])]
        if h and abs(x) > min(h) - .012: n += 1; en = max(en, abs(x) - min(h) + .012); v[i] = (math.copysign(min(h) - .012, x), y, z)
    print('PARCA kapı: sacın içine çekilen nokta', n, 'en çok', round(en, 3))
A.kapi_son = kapi_son
# tavan: kasanın iç yüzünü izler
bz = A.O['camUst']; gy = 1.14 + A.OF.y; za, zb = bz[1] + .005, A.OF.z - .62; TX = np.linspace(0, .58, 11); R = []
for z in np.linspace(za, zb, 14):
    L = []
    for x in TX: h = AG.ray_cast(Vector((x, gy - .06, z)), Vector((0, 1, 0)), .6); L.append(h[0].y if h[0] else None)
    y0_ = max([v for v in L if v] + [bz[0]]) if any(L) else bz[0]; son = y0_; Y = []
    for v in L: son = min(son + .004, v if v else son - .012); Y.append(son - .020)
    R.append([(x, y - A.OF.y, z - A.OF.z) for x, y in zip(TX, Y)])
R = [[(-x, y, z) for x, y, z in r[:0:-1]] + r for r in R]; yuzey(K, 'kumas', R, (0, .6, -.4)); TAV = R
ayna(); direkler()
# kapının arkası: yan duvar, arka direk ve bagaj üstü tek kabuk. Orta eksenden dışa ışın atılır, ilk çarptığı sacın 18 mm içine nokta konur; cama çarpan yer boş kalır
G_ = [[], []]
for k in ('g1', 'g2', 'g3'):
    if k in A.P: Q, J = A.P[k]; G_[1] += (J + len(G_[0])).tolist(); G_[0] += [tuple(p) for p in Q.tolist()]
GT = BVHTree.FromPolygons(*G_); arkaZ = min(p[2] for p in G_[0]) - .02; z0_ = A.bp + .03; zs_ = max(arkaZ, z0_ - 1.25); raf = f_ + .30  # raf: koltuk arkasındaki halı kaplı zemin
oy = max(.62, raf + A.OF.y + .05); TH = [math.radians(a) for a in np.linspace(-14, 90, 34)]; ZR = np.linspace(z0_, zs_, 30); P_ = []
for z in ZR:
    L = []
    for t in TH:
        o, d = Vector((0, oy, z)), Vector((cos(t), sin(t), 0)); h = AG.ray_cast(o, d, 1.2); g = GT.ray_cast(o, d, 1.2); cam = g[3] is not None and (h[3] is None or g[3] < h[3] + .004); u = (g[3] if cam else h[3]); L.append((None if u is None else o + d * (u - .018), cam))
    P_.append(L)
for s in (1, -1):
    v, f, m, no = [], [], [], {}
    for i in range(len(ZR) - 1):
        for j in range(len(TH) - 1):
            q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
            if any(P_[a][b][0] is None for a, b in q) or sum(P_[a][b][1] for a, b in q) > 1: continue
            for k in q:
                if k not in no: p = P_[k[0]][k[1]][0]; no[k] = len(v); v.append((s * p.x, p.y - A.OF.y, p.z - A.OF.z))
            f.append([no[k] for k in q]); m.append('kumas' if TH[j] > .62 else 'alt')
    if f: K.ekle(v, f, m, bak=(0, oy - A.OF.y, (z0_ + zs_) / 2 - A.OF.z))
za_ = A.bp - A.OF.z + .02; wr = min(.70, A.iw + .02); yuzey(K, 'hali', [[(x * wr, y, z) for x in (-1, -.5, 0, .5, 1)] for y, z in ((f_ - .01, -.600), (raf - .02, -.640), (raf, -.660), (raf + .015, (zs_ - A.OF.z) * .5 - .33), (raf + .03, zs_ - A.OF.z + .02), (raf + .20, zs_ - A.OF.z - .02))], (0, 1.2, -.2))
