# kasaya eklenen parçalar: ızgaralar, panjur, egzoz, ayna, arma, işaret lambaları. Üçgenler düz normalli.
import numpy as np; from kasa import *; from yap import birim; from cam import R as KR
C = dict(zip('FQPA', np.array(json.load(open(B0 + '/cam.json'))['C'])))
class Parca:
    def __init__(s): s.M, s.P, s.N = [], [], []
    def uc(s, m, a, b, c, n=None):
        a, b, c = (np.array(q, float) for q in (a, b, c)); k = np.cross(b - a, c - a)
        if np.linalg.norm(k) < 1e-10: return
        if n is not None and k @ np.asarray(n) < 0: b, c, k = c, b, -k
        s.M.append(m); s.P.append([a, b, c]); s.N.append([birim(k)] * 3)
    def cok(s, m, p, n=None):  # dışbükey çokgen
        for i in range(1, len(p) - 1): s.uc(m, p[0], p[i], p[i + 1], n)
    def serit(s, m, a, b, n=None, kapali=True):  # iki halka arası; n(orta) yön
        k = len(a)
        for i in range(k if kapali else k - 1):
            j = (i + 1) % k; o = (a[i] + a[j] + b[i] + b[j]) / 4; y = None if n is None else n(o); s.uc(m, a[i], a[j], b[j], y); s.uc(m, a[i], b[j], b[i], y)
    def ayna(s):
        for m, p, n in list(zip(s.M, s.P, s.N)): s.M.append(m); s.P.append([q * [-1, 1, 1] for q in (p[0], p[2], p[1])]); s.N.append([q * [-1, 1, 1] for q in n])
def isinla(k, px, P, sag=False):
    """fotoğraf pikseli -> ağın ilk kesişen noktası ve yüz normali"""
    c = C[k]; r, u, f = KR(*c[3:6]); Fp = np.exp(c[6]) * 1000; d = birim(f + (px[0] - 960) / Fp * r - (px[1] - 640) / Fp * u); o = c[:3]
    e1, e2 = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]; h = np.cross(d, e2); a = (e1 * h).sum(1); a = np.where(np.abs(a) < 1e-12, 1e-12, a); s_ = o - P[:, 0]; w = (s_ * h).sum(1) / a; q = np.cross(s_, e1); v = (q @ d) / a; t = (e2 * q).sum(1) / a; t[(w < -1e-4) | (v < -1e-4) | (w + v > 1.0001) | (t < 0)] = 1e9; i = int(t.argmin())
    assert t[i] < 1e8, ('ıska', k, px); n = birim(np.cross(e1[i], e2[i])); return o + d * t[i], n * (-1 if n @ d > 0 else 1)
def petek(p, m, q, n, en, boy, kal):  # çokgenin içini altıgen telle doldurur; q: düzlem noktaları (dışbükey, 3B)
    q = np.array(q); c = q.mean(0); n = birim(n); ux = birim(np.cross([0, 1, 0], n)); uy = np.cross(n, ux); D = np.stack([(q - c) @ ux, (q - c) @ uy], 1); al = sum(a[0] * b[1] - a[1] * b[0] for a, b in zip(D, np.roll(D, -1, 0)))
    if al < 0: D = D[::-1]
    dz = (q - c) @ n; D3 = np.stack([(q - c) @ ux, (q - c) @ uy], 1)
    def K(v):  # çokgen düz değil: derinlik yelpaze üçgenlerinden
        for i in range(1, len(q) - 1):
            M_ = np.array([D3[i] - D3[0], D3[i + 1] - D3[0]]).T; s, t = np.linalg.solve(M_, v - D3[0])
            if s > -.02 and t > -.02 and s + t < 1.02: return c + ux * v[0] + uy * v[1] + n * (dz[0] + s * (dz[i] - dz[0]) + t * (dz[i + 1] - dz[0]))
        return c + ux * v[0] + uy * v[1] + n * dz.mean()
    def kirp(a, b):  # parçayı çokgene kes
        t0, t1 = 0., 1.; d = b - a
        for s, e in zip(D, np.roll(D, -1, 0)):
            nn = np.array([-(e - s)[1], (e - s)[0]]); g, h = nn @ (a - s), nn @ d
            if abs(h) < 1e-12:
                if g < 0: return None
            elif h > 0: t0 = max(t0, -g / h)
            else: t1 = min(t1, -g / h)
        return (a + d * t0, a + d * t1) if t1 - t0 > .05 else None
    x0, y0 = D.min(0) - en; x1, y1 = D.max(0) + en; e = en / 2  # yassı altıgen: en genişlik, boy yükseklik
    for i in range(int((x1 - x0) / (1.5 * e)) + 2):
        for j in range(int((y1 - y0) / boy) + 2):
            o = np.array([x0 + i * 1.5 * e, y0 + (j + i % 2 / 2) * boy]); k = [o + [-e / 2, boy / 2], o + [e / 2, boy / 2], o + [e, 0], o + [e / 2, -boy / 2]]
            for a, b in zip(k, k[1:]):
                z = kirp(a, b)
                if z is None: continue
                a, b = z; w = np.array([-(b - a)[1], (b - a)[0]]); w = w / max(np.linalg.norm(w), 1e-9) * kal / 2; p.cok(m, [K(a - w), K(b - w), K(b + w), K(a + w)], n)
def cukur(p, ad, it, ic, duvar, taban, petek_en=0, kenar=.93):
    q = np.array([V[i] for i in ad]); o = q.mean(0); r = o + (q - o) * kenar + it; yon = -birim(np.array(it, float))
    p.serit(duvar, q, r, lambda m: (o + np.array(it) / 2) - m + yon * .02); p.cok(taban, r, yon)
    if petek_en: r2 = r - np.array(it) * .3; petek(p, ic, r2, yon, petek_en, petek_en * .5, .0055)
def kenar(T):  # üçgen bölgesinin dış kenarları: (uç, uç, üçgen normali)
    E = {}; ad = lambda v: tuple(np.round(v, 4))
    for t in T:
        for i in range(3): E.setdefault(frozenset((ad(t[i]), ad(t[(i + 1) % 3]))), []).append((t[i], t[(i + 1) % 3], np.cross(t[1] - t[0], t[2] - t[0])))
    return [e[0] for e in E.values() if len(e) == 1]
def cerceve(p, m, T, en, kalk=.0015, ic=0.):
    """üçgen bölgesinin dış kenarı boyunca içe doğru şerit (cam çerçevesi); en: genişlik ya da orta nokta -> genişlik; ic: kenardan başlangıç payı"""
    from collections import defaultdict
    ad = lambda v: tuple(np.round(v, 4)); B = kenar(T); IC = defaultdict(list); NN = defaultdict(list)
    for t in T:
        for v in t: NN[ad(v)].append(birim(np.cross(t[1] - t[0], t[2] - t[0])))
    for a, b, n in B:
        k = birim(np.cross(n, b - a))
        for v in (a, b): IC[ad(v)].append(k)
    def g(v, w):
        k = IC[ad(v)]; o = birim(sum(k)); return v + o * w / max(o @ k[0], .5) + birim(sum(NN[ad(v)])) * kalk
    for a, b, n in B: w = en(( a + b) / 2) if callable(en) else en; p.cok(m, [g(a, ic), g(b, ic), g(b, ic + w), g(a, ic + w)], n)
def yapkoy(P, M):
    """P: kasanın üçgenleri (iki yan). Dönen: tek liste (iki yan)"""
    p = Parca(); o = Parca(); a = np.array
    # ızgaralar
    cukur(p, IZGARA['on'], (0, .01, -.13), 'izgara', 'siyah', 'koyu', .046); cukur(p, IZGARA['arka'], (0, 0, .11), 'izgara', 'siyah', 'koyu', .046)
    for ad, k in (('on', .012), ('arka', .012)): q = a([V[i] for i in IZGARA[ad]]); u = a([0, .15, 1 if ad == 'on' else -1]) * .003; p.serit('cizgi', q + u, q + (q.mean(0) - q) * .05 + u, lambda m: u)
    # cam çerçeveleri, ön üçgen cam çıtası, silecekler
    MM = np.array([m.split(':')[0] for m in M]); on = P[MM == 'on_cam']; yan = [P[(MM == 'yan_cam') & (P.mean(1)[:, 0] * s > 0)] for s in (1, -1)]
    cerceve(o, 'siyah', on, .034, ic=.004); cerceve(o, 'cizgi', on, .005, .002); [cerceve(o, 'siyah', y, .02, ic=.003) for y in yan]; [cerceve(o, 'cizgi', y, .004, .002) for y in yan]
    for s, y in zip((1, -1), yan):  # cam altından içeri sarkan fitil: kapı döşemesi ile cam arasından dışarısı görünmesin
        for q, r, n in kenar(y):
            k = birim(np.cross(n, r - q)); c = k * .016 - birim(n) * .003; d = a([0, -.024, 0]) - birim(n) * .003 if k[1] > .5 else -k * .004 - birim(n) * .003; o.cok('siyah', [q + c, r + c, r + d, q + d], -n)
    # koltuk arkası duvarı: dışarıdan bakınca camdan arka lambaların içi görünmesin (öne bakar, sacın 2 cm içinde)
    def tavan(x, z): t, u, v = P[:, 0], P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]; k = u[:, 0] * v[:, 2] - u[:, 2] * v[:, 0]; k = np.where(np.abs(k) < 1e-9, 1e9, k); dx, dz = x - t[:, 0], z - t[:, 2]; f = (dx * v[:, 2] - dz * v[:, 0]) / k; g = (u[:, 0] * dz - u[:, 2] * dx) / k; i = (f >= -1e-6) & (g >= -1e-6) & (f + g <= 1.000001) & (k < 1e8); return (t[:, 1] + f * u[:, 1] + g * v[:, 1])[i].max() - .02
    X = np.linspace(-.70, .70, 9); [o.cok('siyah', [a([x, .3, -.80]), a([w, .3, -.80]), a([w, tavan(w, -.80), -.80]), a([x, tavan(x, -.80), -.80])], a([0, 0, 1])) for x, w in zip(X, X[1:])]; print('duvar', [round(float(tavan(x, -.80)), 2) for x in X])
    for i in range(len(o.M)):  # yan cam altındaki fitil kapıyla kalkar
        m = sum(o.P[i]) / 3
        if abs(m[0]) > .7 and -.168 < m[2] < .8 and m[1] < .88: o.M[i] += ':1'
    def cubuk(m, k, pl, w, h, tepe=.004):  # fotoğraftaki çizgiyi izleyen ince çubuk
        q = [isinla(k, v, P) for v in pl]; X = [x + n * tepe for x, n in q]
        for (x, y), n in zip(zip(X, X[1:]), [q_[1] for q_ in q]):
            t = birim(np.cross(n, y - x)) * w / 2; u = n * h; o.cok(m, [x - t + u, y - t + u, y + t + u, x + t + u], n); o.cok(m, [x - t, y - t, y - t + u, x - t + u], -t); o.cok(m, [x + t, y + t, y + t + u, x + t + u], t)
    cubuk('siyah', 'F', [(420, 575), (500, 592), (580, 615), (655, 636)], .024, .012); cubuk('siyah', 'F', [(648, 618), (740, 622), (850, 624), (940, 632)], .022, .012); cubuk('lastik', 'F', [(436, 573), (540, 594), (610, 616)], .009, .022); cubuk('lastik', 'F', [(655, 612), (760, 616), (900, 621)], .009, .022)
    # motor panjuru: kapak düzleminin altında karanlık çukur, üstünde beş kanat
    q = a([V[i] for i in 'rwi rwo rww rwl'.split()]); alt = [v * [.94, 1, 1] + [0, -.075, 0] for v in q]
    for i in range(3): p.cok('siyah', [q[i], q[i + 1], alt[i + 1], alt[i]], a([0, .3, 0]) - q[i] * [1, 0, 0])
    for u, w, y in (('rw0', 'rwi', (0, .2, -1)), ('rb0', 'rwl', (0, .2, 1))): i = 0 if w == 'rwi' else 3; o.cok('siyah', [V[u], q[i], alt[i], V[u] + [0, -.075, 0]], y); o.cok('siyah', [V[u], q[i] * [-1, 1, 1], alt[i] * [-1, 1, 1], V[u] + [0, -.075, 0]], y)
    p.cok('koyu', [V['rw0'] + [0, -.075, 0], *alt, V['rb0'] + [0, -.075, 0]], (0, 1, 0))
    zz = np.linspace(-1.06, -1.62, 5); hz = lambda z: np.interp(-z, [1.05, 1.664, 1.767], [.385, .455, .292]); hy = lambda z, x: np.interp(-z, [1.0, 1.664, 1.79], [1.088, .952, .880]) - .012 - .016 * (1 - min(abs(x) / .27, 1))
    for z in zz:
        for s in (1, -1):
            w = hz(z) - .012; K = lambda x, d, h: a([s * x, hy(z + d, x) + h, z + d]); ust = [K(0, .055, -.030), K(.27, .055, -.030), K(w - .03, .035, -.030), K(w, -.01, -.006), K(.27, -.055, 0), K(0, -.055, 0)]
            o.cok('panjur', ust, (0, 1, 0)); o.cok('siyah', [ust[5], ust[4], ust[4] - [0, .012, 0], ust[5] - [0, .012, 0]], (0, 0, -1)); o.cok('siyah', [ust[4], ust[3], ust[3] - [0, .012, 0], ust[4] - [0, .012, 0]], (0, 0, -1))
    # egzoz: altıgen çerçeve, içinde üç boru
    h0 = a([(.195, .332), (.150, .381), (-.150, .381), (-.195, .332), (-.160, .284), (.160, .284)]); m0 = h0.mean(0); H = lambda k, z: np.array([[*(m0 + (v - m0) * k), z] for v in h0]); og = a([0, .333, -2.2])
    dis = lambda m: (m - og) * [1, 1, 0]; ic_ = lambda m: (og - m) * [1, 1, 0]; o.serit('siyah', H(1.02, -2.08), H(1.02, -2.268), dis); o.serit('metal', H(1.02, -2.268), H(.98, -2.278), lambda m: a([0, 0, -1])); o.serit('metal', H(.98, -2.278), H(.9, -2.27), lambda m: a([0, 0, -1])); o.serit('koyu', H(.9, -2.27), H(.88, -2.12), ic_); o.cok('koyu', H(.88, -2.12), (0, 0, -1))
    for x in (-.058, .058): o.cok('metalK', [a([x - .006, .292, -2.235]), a([x + .006, .292, -2.235]), a([x + .006, .374, -2.235]), a([x - .006, .374, -2.235])], (0, 0, -1))
    # difüzör dikmeleri
    for x in (.36, .52, .68):
        t = [a([x, .30, -2.16]), a([x, .205, -2.06]), a([x, .205, -1.86]), a([x, .27, -1.84])]
        for s in (.006, -.006): p.cok('siyah', [v + [s, 0, 0] for v in t], (s, 0, 0))
        p.cok('siyah', [t[0] + [.006, 0, 0], t[1] + [.006, 0, 0], t[1] - [.006, 0, 0], t[0] - [.006, 0, 0]], (0, 0, -1))
    # alt taban
    for s in (1, -1): o.cok('koyu', [a([0, .125, 2.33]), a([s * .74, .122, 2.18]), a([s * .74, .122, 1.75]), a([s * .70, .118, -1.75]), a([0, .16, -2.0])], (0, -1, 0)); o.cok('koyu', [a([s * .70, .12, 1.0]), a([s * .95, .12, 1.0]), a([s * .97, .118, -1.0]), a([s * .70, .118, -1.0])], (0, -1, 0))
    # ayna
    hx = a([(1.156, .870), (1.115, .921), (.950, .925), (.900, .874), (.935, .824), (1.110, .830)]); m0 = hx.mean(0); A = lambda k, z, y=0: np.array([[*(m0 + (v - m0) * k), z + y * (v[0] - m0[0])] for v in hx]); L = [A(.93, .705), A(1, .725), A(.97, .79, -.10), A(.78, .845, -.18), A(.45, .872, -.2)]; mo_ = a([*m0, .78]); say = len(p.M)
    for u, w in zip(L, L[1:]): p.serit('ayna', u, w, lambda m: m - mo_)
    p.cok('ayna', L[-1], (0, 0, 1)); p.cok('siyah', L[0], (0, 0, -1)); p.cok('cam', A(.84, .7035), (0, 0, -1)); KO = {}
    for i in range(say, len(p.M)):
        if p.M[i] == 'ayna':
            for j in range(3): KO.setdefault(tuple(p.P[i][j].round(5)), []).append(p.N[i][j])
    for i in range(say, len(p.M)):  # ayna kabuğu yumuşak, belirgin kırıklar keskin
        if p.M[i] == 'ayna': p.N[i] = [birim(sum(n for n in KO[tuple(q.round(5))] if n @ p.N[i][0] > .8)) for q in p.P[i]]
    t0, t1 = a([.945, .848, .775]), a([.893, .728, .835]); bx = [a(v) for v in ((.022, 0, .028), (-.022, 0, .028), (-.022, 0, -.028), (.022, 0, -.028))]; p.serit('siyah', np.array([t0 + v for v in bx]), np.array([t1 + v * 1.25 for v in bx]), lambda m: m - (t0 + t1) / 2); p.M[say:] = [m + ':12' for m in p.M[say:]]
    # yüzeye oturan parçalar: fotoğraftaki yerinden kasaya izdüşer
    def yama(m, k, px, kalk=.0025, hedef=p, sol=True):
        q = [isinla(k, v, P) for v in px]; hedef.cok(m, [x + n * kalk for x, n in q], sum(n for _, n in q)); return q
    yama('turuncu', 'F', [(1189, 884), (1203, 878), (1234, 863), (1233, 877), (1196, 893)])
    yama('kirmizi', 'Q', [(960.8, 812), (964, 809), (999, 801.5), (999.6, 808), (966, 821)])
    yama('koyu', 'Q', [(838, 846), (812.5, 899), (836, 953), (832, 900)]); yama('siyah', 'Q', [(841.5, 845), (838, 846), (832, 900), (836, 953), (841, 955), (836, 900)])
    yama('koyu', 'Q', [(574, 898), (606, 918), (640, 929), (600, 922)]); yama('koyu:1', 'Q', [(707, 772), (712, 767.5), (737, 766), (738, 773), (712, 777)]); 
    for x, y in ((1051, 934),): yama('koyu', 'F', [(x + 7 * np.cos(t), y + 9 * np.sin(t)) for t in np.arange(8) * np.pi / 4])
    yama('karbon', 'F', [(359, 588), (402, 589), (445, 606), (410, 613)]); yama('koyu', 'A', [(879, 789.5), (946, 789.5), (944, 793), (882, 793.5)])
    # ön üçgen camın çıtası: camın üstünde, kapı kesiminin hemen önünde
    for s, y in zip((1, -1), yan):
        z = [t for t in y if t[:, 2].min() < .835 < t[:, 2].max()]; K = [q0 + (q1 - q0) * (.835 - q0[2]) / (q1[2] - q0[2]) for t in z for q0, q1 in zip(t, np.roll(t, -1, 0)) if (q0[2] - .835) * (q1[2] - .835) < 0]; K = sorted(K, key=lambda v: v[1]); L = [K[0], K[len(K) // 2], K[-1]]; n = a([s, .35, 0])
        for u, v in zip(L, L[1:]): o.cok('siyah', [u + n * .003 + [0, 0, -.012], v + n * .003 + [0, 0, -.012], v + n * .003 + [0, 0, .012], u + n * .003 + [0, 0, .012]], n)
    # arma: altın kalkan, siyah içi, boğa
    c_, n_ = isinla('F', (502.7, 880), P); n_ = birim(n_ * [0, 1, 1]); c_[0] = 0; yu = birim(np.cross(n_, [1, 0, 0])); yu = yu * np.sign(yu[1]); S = lambda x, y, h: c_ + a([x, 0, 0]) + yu * y + n_ * h
    kal = [(0, -.042), (.018, -.029), (.031, -.008), (.036, .020), (.034, .031), (.018, .036), (0, .038), (-.018, .036), (-.034, .031), (-.036, .020), (-.031, -.008), (-.018, -.029)]
    o.cok('altin', [S(*v, .006) for v in kal], n_); o.serit('altin', np.array([S(*v, .006) for v in kal]), np.array([S(v[0] * 1.05, v[1] * 1.05, -.004) for v in kal]), lambda m: m - c_); o.cok('siyah', [S(v[0] * .86, v[1] * .86, .0068) for v in kal], n_)
    for b in ([(-.019, .004), (-.010, .012), (.006, .010), (.016, .002), (.013, -.008), (-.002, -.006), (-.014, -.006)], [(.013, .003), (.021, -.004), (.019, -.012), (.012, -.007)], [(-.012, -.004), (-.005, -.005), (-.008, -.019), (-.013, -.019)], [(.003, -.004), (.010, -.006), (.004, -.022), (0, -.021)], [(-.018, .003), (-.014, .010), (-.021, .018), (-.024, .012)], [(-.026, .024), (.026, .024), (.026, .028), (-.026, .028)]): o.cok('altin', [S(*v, .0075) for v in b], n_)
    p.ayna(); M = p.M + o.M; Z = np.array(p.P + o.P); M = [m if ':' in m else m + (':6' if z > 2 else ':7' if z < -2.02 else ':0') for i, (m, z) in enumerate(zip(M, Z.mean(1)[:, 2]))]; return np.array(M), Z, np.array(p.N + o.N)
