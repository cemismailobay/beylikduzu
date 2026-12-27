# kapı sacı, yan cam, kapı altındaki marşpiyel
from iskelet import n
N = n('''
b1 .733 .838 .050
b2 .738 .858 -.430
h1 .808 .742 .050
h2 .808 .765 -.420
i1 .852 .640 .040
i2 .856 .660 -.420
j1 .869 .475 .020
j2 .868 .530 -.400
k_m1 .862 .372 .030
k_m2 .863 .432 -.360
kg1 .854 .288 .040
kg2 .854 .338 -.310
sb1 .800 .165 .020
sb2 .792 .168 -.320
''')
F = {
 'govde:1': ['p0 d1 h1 b1 y0', 'b1 h1 h2 b2', 'b2 h2 e2 e1 q0', 'd1 d2 i1 h1', 'h1 i1 i2 h2', 'h2 i2 e3 e2', 'd2 d3 j1 i1', 'i1 j1 j2 i2', 'i2 j2 e4 e3', 'd3 d4 k_m1 j1', 'd4 d5 kg1 k_m1', 'j1 k_m1 k_m2 j2', 'k_m1 kg1 kg2 k_m2', 'j2 k_m2 e5 e4', 'k_m2 kg2 e6 e5'],
 'govde:0': ['d5 sb0 sb1 kg1', 'kg1 sb1 sb2 kg2', 'kg2 sb2 sb3 e6'],
 'yan_cam:0': ['y0 b1 y2 y1', 'b1 b2 y3b y3 y2', 'b2 q0 y5 y4 y3b']}
KESKIN = ['p0 y0', 'y0 b1 b2 q0']
YUM = ''
# ---- ekler: ayna (Sculta, ekler/ayna.sculta), cam çerçevesi, ön üçgen, arka üçgendeki kol, fitil, kapı ve gövde ağzının iç kenarı
AYNA = (.845, .872, .078)  # cam yüzünün ortası
def kes(T, u, v):  # üçgenlerin (z,y) düzleminde u->v çizgisinin solunda kalan kısmı
    import numpy as np; u, v = np.array(u), np.array(v); f = lambda p: (v - u)[0] * (p[1] - u[1]) - (v - u)[1] * (p[2] - u[0]); O = []
    for t in T:
        k = []
        for p, q in zip(t, np.roll(t, -1, 0)):
            a, b = f(p), f(q)
            if a >= 0: k.append(p)
            if a * b < 0: k.append(p + (q - p) * a / (a - b))
        O += [np.array([k[0], k[i], k[i + 1]]) for i in range(1, len(k) - 1)]
    return O
def ek(p, o, P, mz):
    import numpy as np, os, dikis; from yap import birim; from detay import cerceve, kenar, Parca; from ek import glb, isinla; a = np.array; B0 = os.path.dirname(os.path.abspath(__file__))
    cam = P[(mz == 'yan_cam') & (P.mean(1)[:, 0] > 0)]; UST = lambda m: m[1] > .885 or m[2] < -.80 or m[2] > .25
    def iki(m, T, h):  # hem dışarıdan hem içeriden görünen ince levha
        for t in a(T): n = birim(np.cross(t[1] - t[0], t[2] - t[0])); n = n * np.sign(n[0]); p.uc(m, *(t + n * h), n); p.uc(m, *(t - n * h), -n)
    iki('siyah:1', kes(cam, (.085, 1.05), (.150, .70)), .0015); iki('siyah:1', kes(cam, (-.690, .860), (-.735, 1.033)), .0015)  # ön üçgen; kolun oturduğu arka üçgen
    q = Parca(); en = lambda m: .024 if UST(m) else .009; cerceve(q, 'siyah:1', cam, en, .0035); iki('siyah:1', q.P, .0004)
    q = Parca(); cerceve(q, 'koyu:1', cam, .012, .003, .0225); iki('koyu:1', [t for t in a(q.P) if t[:, 1].mean() > .90], .0004)
    for u, v, n in kenar(cam):  # cam çevresinden içeri sarkan fitil: içeriden bakınca aralıktan dışarısı görünmesin
        k = birim(np.cross(n, v - u)); c = k * .012 - birim(n) * .003; d = a([.020, -.130, 0]) - birim(n) * .004 if k[1] > .5 else -k * .004 - birim(n) * .003; p.cok('siyah:1', [u + c, v + c, v + d, u + d], -n)
    # kol: siyah üçgenin içinde koyu yuva, altında çekme mandalı
    def X(z, y):  # yan camın (z, y) noktasındaki yeri ve yönü
        for t in cam:
            w = np.linalg.solve(np.vstack([t[:, 2], t[:, 1], [1, 1, 1]]), [z, y, 1])
            if w.min() > -1e-3: return w @ t, birim(np.cross(t[1] - t[0], t[2] - t[0]))
    oy = [X(-.780 + .030 * np.cos(t) - .010 * np.sin(t), .915 + .030 * np.sin(t)) for t in np.arange(12) * np.pi / 6]; n = birim(sum(n for _, n in oy)); p.cok('koyu:1', [x + n * .0065 for x, _ in oy], n)
    m = [X(*v)[0] for v in ((-.801, .897), (-.751, .894), (-.753, .908), (-.803, .911))]; u = [x + n * .0065 for x in m]; w = [x + n * .013 for x in m]; p.cok('metalK:1', w, n); c = sum(w) / 4 - n * .003; p.serit('metalK:1', a(u), a(w), lambda q: q - c)
    # ayna
    i0 = len(p.M)
    for m, T in glb(B0 + '/ekler/ayna.glb').items(): [p.uc(m + ':12', *(t + AYNA)) for t in T if m == 'ayna' or np.cross(t[1] - t[0], t[2] - t[0])[2] < -1e-9]
    y0, ny = isinla('F2', (1010, 522), P); T8 = np.arange(10) * np.pi / 5; hal = lambda c, bz, bx, ex: a([c + a([0, 0, bz]) * np.cos(t) + ex * bx * np.sin(t) for t in T8]); dik = birim(np.cross(ny, [0, 0, 1])); ust_ = a([AYNA[0] - .036, AYNA[1] - .036, AYNA[2] + .082])
    H = [hal(y0 - ny * .008, .058, .022, dik), hal(y0 + ny * .008, .050, .018, dik), hal((y0 + ny * .018) * .5 + ust_ * .5, .046, .022, birim(dik + a([1, 0, 0]))), hal(ust_, .046, .034, a([1, 0, 0]))]
    for g, h in zip(H, H[1:]): c = (g.mean(0) + h.mean(0)) / 2; p.serit('siyah:12', g, h, lambda q: q - c)
    KO = {}
    for i in range(i0, len(p.M)):
        for x in p.P[i]: KO.setdefault((p.M[i], *x.round(5)), []).append(p.N[i][0])
    for i in range(i0, len(p.M)): f = p.N[i][0]; p.N[i] = [birim(sum(n for n in KO[(p.M[i], *x.round(5))] if n @ f > .6)) for x in p.P[i]]
    # kapı ve gövde ağzının iç kenarı: açılınca sac kâğıt gibi durmasın, gövdenin içi görünmesin
    M, K, _, derz = dikis.kasa(); mer = a([.80, .60, -.20]); ND = {}
    for t, m in zip(K, M):  # köşe normali
        for x in t: ND.setdefault(tuple(x.round(4)), []).append(np.cross(t[1] - t[0], t[2] - t[0]))
    N_ = lambda x: birim(sum(ND[tuple(x.round(4))])); agiz = [(u, v, 'siyah' if min(u[1], v[1]) > .77 else 'ayna') for u, v, g, h in derz if 'govde:1' in (g, h) and u[0] > 0] + [(u, v, 'siyah') for u, v, _ in kenar(cam) if UST((u + v) / 2)]
    for u, v, r in agiz:
        for m, s, der in ((r + ':1', 1, .020 if r == 'ayna' else .045), (r + ':0', -1, .055)):
            ic = [x - N_(x) * der + birim((mer - x) * [0, 1, 1]) * .004 * s for x in (u, v)]; p.cok(m, [u, v, ic[1], ic[0]], ((u + v) / 2 - mer) * [0, 1, 1] * s)
