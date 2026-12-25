# Kadın saçları: kafa derisinden çıkan saç şeritleri başa, omuza ve sırta çarparak düşer. Her model tek ağ, dokusu ortak (yeni_sac_doku.js)
# blender -b --factory-startup -P tools/karakter/yeni_sac.py -- <çalışma klasörü> <iskelet.glb> <çıktı ön adı: assets/chars/kadin_>
# Her model ayrı dosya (kadin_sac_uzun.glb...): telefon yalnız takılan saçı indirir. SAC=ad: yalnız o model (hepsi birden: yeni_sac.sh)
# Köşe rengi: içteki katlar koyu (gölge). uv: u şerit cinsi (4 cins), v kökten uca. Eksen oyunun ekseni: x sol, y yukarı, z ön
import bpy, sys, os, json, struct, math, time, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
IS, ISK, CIK = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:][:3]); T0 = time.time(); OLC = 2.; de = lambda *a: print('%5.1f sn' % (time.time() - T0), *a, flush=True)
bpy.ops.wm.open_mainfile(filepath=IS + '/govde.blend'); me = bpy.data.objects['kalip'].data; me.calc_loop_triangles(); V = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); V = np.c_[V[:, 0], V[:, 2], -V[:, 1]]; T = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3); T = T[V[T].mean(1)[:, 1] > 1.05]
AG = BVHTree.FromPolygons([Vector(v) for v in V], [tuple(map(int, t)) for t in T]); FN = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); FA = np.linalg.norm(FN, axis=1); de('gövde', len(T))
nrm = lambda v: v / max(np.linalg.norm(v), 1e-9); ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); mix = lambda a, b, t: a + (b - a) * t
def yuzey(p):  # en yakın nokta, dış yön, işaretli uzaklık
    q, n, f, d = AG.find_nearest(Vector(p)); q, n = np.array(q), np.array(n); s = (p - q) @ n; return q, n, (d if s >= 0 else -d)
def sacli(p):  # yeni_boya.py'deki alın çizgisiyle aynı kural
    ax, y, z = abs(p[0]), p[1], p[2]; alin = y - np.interp(ax, [0, .02, .04, .055, .068, .08], [1.766, 1.766, 1.761, 1.752, 1.736, 1.712]); yan = y - np.interp(z, [-.11, -.075, -.045, -.03, -.012, .012, .030, .045, .060], [1.585, 1.588, 1.612, 1.652, 1.70, 1.668, 1.690, 1.735, 1.762])
    if ax > .080 and y < 1.7045 and -.057 < z < .017: return -1
    return alin if z > .055 else min(alin, yan) if z > .03 else yan
rng = np.random.default_rng(11); C = V[T].mean(1); kok_ = np.array([sacli(c) if c[1] > 1.57 else -1 for c in C[:]]) if len(T) < 2e5 else None; m = (kok_ > .0015); KT, KA = T[m], FA[m]; de('saçlı deri üçgeni', len(KT))
def kokler(ara, n=60000, kural=None):  # eşit aralıklı kökler
    i = rng.choice(len(KT), n, p=KA / KA.sum()); a, b = rng.random(n), rng.random(n); k = a + b > 1; a[k], b[k] = 1 - a[k], 1 - b[k]; P = V[KT[i, 0]] * (1 - a - b)[:, None] + V[KT[i, 1]] * a[:, None] + V[KT[i, 2]] * b[:, None]; L = []; iz = {}
    for p in P:
        h = tuple((p / ara).astype(int)); 
        if any(np.linalg.norm(p - q) < ara for dx in (-1, 0, 1) for dy in (-1, 0, 1) for dz in (-1, 0, 1) for q in iz.get((h[0] + dx, h[1] + dy, h[2] + dz), ())): continue
        if kural and not kural(p): continue
        iz.setdefault(h, []).append(p); L.append(p)
    return L
AYIRMA = lambda px: (np.array([px, 1.772, .072]), np.array([px * .4, 1.814, -.050]))
def tepeden(r, ay):  # ayırma çizgisinden uzaklaşan tarama yönü
    A, B = ay; t = np.clip((r - A) @ (B - A) / ((B - A) @ (B - A)), 0, 1); c = A + (B - A) * t; d = r - c; u = np.linalg.norm(d); return (d / u if u > .003 else np.array([1. if rng.random() < .5 else -1., 0, 0])), u, t
def tel(r, d0, uzun, h_, tar, yer, adim=.012, dal=None, son_y=None, ic=0, hed=None):  # tek şeridin orta çizgisi. hed: baştayken taranacağı nokta (şakak)
    q, n, s = yuzey(r); p = r + n * .001; v = nrm(d0 - n * (d0 @ n)); P, N = [p.copy()], [n.copy()]; yol = 0; Nn = n.copy(); faz = rng.random() * 6.28
    while yol < uzun:
        q, n, s = yuzey(p); bas = p[1] > 1.585; h = h_(yol, p); g = np.array([0, -1., 0]); tg = g - n * (g @ n) * (1 if s < h + .012 else 0); et = tar(p, yol) if bas else np.zeros(3)
        v = nrm(v * (.80 if bas else .72) + tg * (.17 if bas else .30) + et * .12); 
        if hed is not None and p[1] > hed[1] + .004 and bas: th = hed - p; th = th - n * (th @ n); v = nrm(v * .55 + nrm(th) * .45)
        if ic and p[1] < 1.625: v = nrm(v + np.array([-np.sign(p[0]) * .5, 0, -.35 * np.sign(p[2] + .02)]) * ic * ss(1.625, 1.565, p[1]))
        p = p + v * adim; yol += adim; q, n, s = yuzey(p); h = h_(yol, p)
        if s < h: p = p + n * (h - s); v = nrm(v - n * min(0, v @ n))
        p = yer(p)
        dis = n if s < .05 else nrm(np.array([p[0], 0, p[2] + .02])); Nn = nrm(Nn * .6 + dis * .4); P.append(p.copy()); N.append(Nn.copy())
        if son_y and p[1] < son_y: break
    P, N = np.array(P), np.array(N)
    for _ in range(5): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
    if dal is not None:  # dalga: genlik uca doğru büyür
        gen, boy, kiv = dal; t = np.arange(len(P)) * adim; F = np.gradient(P, axis=0); F /= np.linalg.norm(F, axis=1)[:, None] + 1e-9; Y = np.cross(F, N); a = gen * ss(.05, .24, t) * (.75 + .5 * rng.random()); f = 6.283 / boy; P = P + Y * (a * np.sin(f * t + faz))[:, None] + N * (a * kiv * (np.cos(f * t + faz) * .5 + .5))[:, None]
    return P, N
class Ag:
    def __init__(s): s.P, s.N, s.U, s.R, s.T, s.F, s.n = [], [], [], [], [], [], 0
    def serit(s, P, N, en, cins, ton, ns=9, bur=0., v0=0., v1=1.):
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, 1, ns) ** 1.0; al = lambda A: np.stack([np.interp(t * L[-1], L, A[:, i]) for i in range(3)], 1); P, N = al(P), al(N); N /= np.linalg.norm(N, axis=1)[:, None]; F = np.gradient(P, axis=0); F /= np.linalg.norm(F, axis=1)[:, None] + 1e-9; Y = np.cross(F, N); Y /= np.linalg.norm(Y, axis=1)[:, None] + 1e-9
        a = bur * (rng.random() - .5) * 2 * ss(0, .3, t); Y, N = Y * np.cos(a)[:, None] + N * np.sin(a)[:, None], N * np.cos(a)[:, None] - Y * np.sin(a)[:, None]
        g = en * np.interp(t, [0, .12, .55, 1], [.72, 1, 1, .62]) / 2; k = s.n; HN = np.stack([P[:, 0], np.clip(P[:, 1] - 1.70, -.03, .1), P[:, 2] + .025], 1); HN /= np.linalg.norm(HN, axis=1)[:, None]; N = N * .45 + HN * .55  # ışık tek tek şeritlerden değil saçın bütün hacminden
        for i in range(ns):
            for y in (-1, 1): s.P.append(P[i] + Y[i] * y * g[i]); s.N.append(nrm(N[i] + Y[i] * y * .16)); s.F.append(F[i]); s.U.append(((cins + .5 + y * .47) / 4, mix(v0, v1, t[i]))); s.R.append(ton[0] + (ton[1] - ton[0]) * min(1, t[i] * 3))
        for i in range(ns - 1): a_ = k + i * 2; s.T += [(a_, a_ + 1, a_ + 2), (a_ + 1, a_ + 3, a_ + 2)]
        s.n += ns * 2
dik = lambda P: any(yuzey(p)[2] > .021 for p in P[2:9] if p[1] > 1.735)  # tepede havaya kalkan tel
yuz_ = lambda pay=0: (lambda p: np.array([math.copysign(max(abs(p[0]), np.interp(p[1], [1.45, 1.53, 1.60, 1.66, 1.70, 1.735, 1.755], [.0, .040, .062, .071, .070, .052, .0]) + pay), p[0] if p[0] else 1), p[1], p[2]]) if p[2] > .028 and p[1] < 1.755 else p)
XE = lambda y: np.interp(y, [1.25, 1.40, 1.50, 1.56, 1.62], [.112, .108, .100, .094, .110])  # saç omuzdan dışarı yayılmaz: öne ya da arkaya düşer
def omuz_(f):
    def g(p):
        p = f(p); e = XE(p[1])
        if p[1] < 1.62 and abs(p[0]) > e: p = np.array([math.copysign(mix(abs(p[0]), e, .45), p[0]), p[1], p[2]]) + np.array([0, 0, .0035 if p[2] > -.012 else -.0035]) * ss(1.60, 1.53, p[1])
        return p
    return g
def uzun(px, boy, dal=None, kat=((.0165, 0, .0195), (.0210, 1, .0180), (.0260, 2, .0170), (.036, 3, .015)), son=1.30, ic=0, hac=1., ns=12):
    G = Ag(); ay = AYIRMA(px)
    for j, (ara, cins, en) in enumerate(kat):
        for r in kokler(ara):
            d, u, t = tepeden(r, ay); on = ss(.01, .06, r[2]); sg = np.sign(r[0] - px) or 1.; hed = np.array([sg * .084, 1.700 + .012 * rng.random(), mix(-.030, .024, rng.random())]) if r[2] > -.012 else None; d0 = nrm(d + np.array([0, .10 * on, -.35 * on])); hm = (.0032 + .0042 * min(j, 2) + .0075 * (1 - min(1, u / .12))) * hac; govde = .010 + .0035 * j + rng.random() * .004
            h_ = lambda y, p, hm=hm, gv=govde: mix(min(hm, .0025 + .11 * y), gv, ss(1.575, 1.52, p[1])); tar = lambda p, y: np.zeros(3)
            sy = son + rng.normal(0, .010) + (.07 if r[2] > .045 and j else 0) * rng.random() + .018 * j * rng.random(); P, N = tel(r, d0, boy, h_, tar, omuz_(yuz_(.003 * j)), dal=dal, son_y=sy, ic=ic, hed=hed)
            if ((P[:, 2] > .078) & (P[:, 1] < 1.69) & (P[:, 1] > 1.50)).any() or dik(P): continue  # yüzün önünde sallanan tel
            G.serit(P, N, en * (.85 + .3 * rng.random()), cins, ((.58, .72), (.70, .88), (.82, 1.), (.90, 1.))[j], ns=ns, bur=.18)
    A_, B_ = ay  # ayırma sırası: iki yanda sık kökler, deri yalnız ince bir çizgi görünür
    for t in np.arange(-.02, 1.12, .036):
        for sg in (-1., 1.):
            for k, (ek, cins, en) in enumerate(((.0035, 0, .017), (.0075, 1, .015))):
                c = A_ + (B_ - A_) * (t + .018 * k + .01 * rng.random()); r, n, s = yuzey(c + np.array([sg * ek, .01, 0]))
                if sacli(r) < .001: continue
                on = ss(.01, .06, r[2]); hed = np.array([sg * .084, 1.700 + .012 * rng.random(), mix(-.030, .024, rng.random())]) if r[2] > -.012 else None; P, N = tel(r, nrm(np.array([sg, .05, -.30 * on])), boy, (lambda y, p, k=k, gv=.013 + .004 * rng.random(): mix(min((.0062 + .0035 * k) * hac, .0022 + .10 * y), gv, ss(1.575, 1.52, p[1]))), lambda p, y: np.zeros(3), omuz_(yuz_(.003 * k)), dal=dal, son_y=son + rng.normal(0, .010) + .01 * k, ic=ic, hed=hed)
                if ((P[:, 2] > .078) & (P[:, 1] < 1.69) & (P[:, 1] > 1.50)).any() or dik(P): continue
                G.serit(P, N, en * (.9 + .2 * rng.random()), cins, ((.72, .84), (.84, 1.))[k], ns=ns, bur=.08)
    kenar(G, None, px); return G
def topla(G, hedef, kat=((.0145, 0, .020), (.018, 1, .017), (.024, 2, .015)), son=.012):  # bütün saç hedefte toplanır
    for j, (ara, cins, en) in enumerate(kat):
        for r in kokler(ara):
            p = r.copy(); q, n, s = yuzey(p); P, N = [p + n * .001], [n]; v = None; yol = 0; hm = .0025 + .0030 * j + rng.random() * .001
            for _ in range(60):
                d = hedef - p; u = np.linalg.norm(d)
                if u < son + .012: break
                d = d / u; d = d + np.array([0, .25 * ss(.02, .07, p[2]), 0]); d = d - n * (d @ n); v = nrm(d) if v is None else nrm(v * .6 + nrm(d) * .4); p = p + v * .010; yol += .01; q, n, s = yuzey(p); hh = min(hm, .001 + .05 * yol) + .010 * ss(.05, .02, u)
                p = p + n * (hh - s); P.append(p.copy()); N.append(n.copy())
            P.append(hedef + rng.normal(0, .004, 3)); N.append(N[-1]); P, N = np.array(P), np.array(N)
            for _ in range(2): P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4
            G.serit(P, N, en * (.85 + .3 * rng.random()), cins, ((.55, .66), (.70, .84), (.84, 1.))[j], ns=8, bur=.1, v1=.62)
def kenar(G, hedef=None, px=0.):  # alın ve şakak çizgisinde ince tüyler: saç kask gibi başlamasın
    for r in kokler(.0085, kural=lambda p: sacli(p) < .0095 and p[2] > -.03):
        q, n, s = yuzey(r); d = (hedef - r) if hedef is not None else np.array([np.sign(r[0] - px) * .085, 1.705, -.005]) - r; P, N = tel(q, nrm(nrm(d) + np.array([0, .45 * ss(.03, .07, r[2]), 0])), (.035 if hedef is not None else .055) + .03 * rng.random(), lambda y, p: .0012 + .03 * min(y, .06), lambda p, y: np.zeros(3), lambda p: p, adim=.006, hed=hedef); G.serit(P, N, .0075, 3 if rng.random() < .6 else 2, (.80, .95), ns=5, bur=.3)
def kuyruk():
    G = Ag(); T_ = np.array([0, 1.752, -.121]); topla(G, T_); kenar(G, T_)
    for j, (say, r0, en, cins) in enumerate(((22, .006, .024, 0), (26, .013, .022, 1), (20, .018, .018, 2))):
        for i in range(say):
            a = 6.283 * (i + rng.random() * .6) / say; dv = np.array([math.cos(a), math.sin(a), 0]); p = T_ + np.array([dv[0] * r0 * .5, dv[1] * r0 * .5 + .002, -.004]); v = nrm(np.array([dv[0] * .22, .34 + dv[1] * .18, -1.])); P, N = [p], [nrm(np.array([dv[0], dv[1] + .4, -.3]))]; son = 1.40 + rng.normal(0, .022) + .02 * j; yol = 0
            while p[1] > son and yol < .6:
                v = nrm(v * .80 + np.array([0, -1., 0]) * .20); mr = np.array([0, p[1], P[0][2] - .034 - .010 * ss(.0, .12, yol)]); p = p + v * .012; yol += .012; ek = np.array([dv[0] * r0, 0, dv[1] * r0 * -1.]) * np.interp(yol, [0, .10, .24, .4], [.5, 1.35, 1.1, .45]); hd = np.array([mr[0], p[1], mr[2]]) + ek; w = ss(.05, .14, yol) * .35; p = mix(p, hd, np.array([w, 0, w])); q, n, s = yuzey(p)
                if s < .022: p = p + n * (.022 - s)
                P.append(p.copy()); N.append(nrm(np.array([dv[0], .1, -dv[1]]) + np.array([0, 0, -.25])))
            P, N = np.array(P), np.array(N); t = np.arange(len(P)) * .012; P[:, 0] += .006 * np.sin(t * 17 + .6) * ss(.08, .3, t); P[:, 2] += .004 * np.sin(t * 15 + 2) * ss(.08, .3, t)
            G.serit(P, N, en * (.85 + .3 * rng.random()), cins, ((.55, .70), (.70, .88), (.82, 1.))[j], ns=11, bur=.35)
    halka(G, T_ + np.array([0, .003, -.006]), nrm(np.array([0, .30, -1.])), .0135, .0050); return G
def halka(G, m, e, R, r, ton=-1.):  # toka: ton < 0 → saç rengiyle boyanmaz (oyunda koyu)
    a = nrm(np.cross(e, [1, 0, 0])); b = np.cross(e, a); k = G.n
    for i in range(12):
        c = a * math.cos(i * 6.2832 / 12) + b * math.sin(i * 6.2832 / 12)
        for j in range(5): f = j * 6.2832 / 5; n = c * math.cos(f) + e * math.sin(f); G.P.append(m + c * R + n * r); G.N.append(n); G.U.append((.125, .12)); G.R.append(0.); G.F.append(e)
    for i in range(12):
        for j in range(5): p, q = k + i * 5 + j, k + i * 5 + (j + 1) % 5; u, w = k + (i + 1) % 12 * 5 + j, k + (i + 1) % 12 * 5 + (j + 1) % 5; G.T += [(p, u, q), (q, u, w)]
    G.n += 60
def topuz():
    G = Ag(); T_ = np.array([0, 1.772, -.112]); e = nrm(np.array([0, .45, -1.])); topla(G, T_); kenar(G, T_); a = nrm(np.cross(e, [1, 0, 0])); b = np.cross(e, a); M = T_ + e * .020; R = np.array([.041, .041, .030])
    kure = lambda te, fi: (lambda n: (M + (a * n[0] * R[0] + b * n[1] * R[1] + e * n[2] * R[2]), nrm(a * n[0] / R[0] + b * n[1] / R[1] + e * n[2] / R[2])))((math.sin(te) * math.cos(fi), math.sin(te) * math.sin(fi), math.cos(te)))
    for j, (say, en, sis) in enumerate(((16, .026, .93), (20, .021, 1.0), (14, .013, 1.04))):
        for i in range(say):  # burgu: dıştan tepeye sarılan tutamlar
            f0 = 6.283 * (i + rng.random() * .5) / say; tw = 1.9 + rng.random() * .5; P, N = [], []
            for t in np.linspace(0, 1, 14): te = mix(2.35, .03, t); p, n = kure(te, f0 + tw * t); p = M + (p - M) * sis * (1 + .035 * math.sin(t * 9 + i)); P.append(p); N.append(n)
            G.serit(np.array(P), np.array(N), en, [0, 1, 2][j], ((.45, .60), (.66, .86), (.82, 1.))[j], ns=11, bur=.12, v1=.70)
    for sg in (-1, 1):  # yüzün iki yanında ince perçem
        for k in range(4): r = np.array([sg * (.061 + .0012 * k), 1.741 - .002 * k, .056 - .0022 * k]); q, n, s = yuzey(r); P, N = tel(q, np.array([sg * .6, -.6, .25]), .17 + .02 * rng.random(), lambda y, p: .003 + .03 * min(y, .1), lambda p, y: np.zeros(3), yuz_(.004), dal=(.0055, .12, .9)); P = P + np.array([sg * .010, 0, -.012]) * ss(.0, 1., np.linspace(0, 1, len(P)))[:, None]; G.serit(P, N, .0085 - .0012 * k, 1 + k % 2, (.78, .98), ns=12, bur=.25)
    return G
def kakul(G):  # alna düşen kâkül: şakaktan şakağa, kaşın hemen üstünde biter
    for j, (say, cins, en) in enumerate(((17, 0, .017), (15, 1, .014), (12, 2, .011))):
        for i in range(say):
            x = mix(-.056, .056, (i + .5 * rng.random()) / (say - .5)); z0 = np.interp(abs(x), [0, .03, .056], [.052, .046, .030]) - .010 * j; q, n, s = yuzey(np.array([x * .72, 1.80, z0])); bit = 1.7215 - .10 * abs(x) ** 1.35 + rng.normal(0, .0022) + .002 * j
            P, N = tel(q, np.array([x * 3.5, .15, 1.]), .16, lambda y, p, j=j: min(.003 + .0030 * j + .10 * y, .0085 + .0028 * j), lambda p, y: np.array([0, 0, .9 if y < .035 else 0]), lambda p: p, adim=.008, son_y=bit); G.serit(P, N, en, cins, ((.55, .72), (.70, .90), (.82, 1.))[j], ns=8, bur=.1)
    return G
MODEL = {'sac_uzun': lambda: uzun(.004, .75, dal=(.0030, .22, .3)), 'sac_dalgali': lambda: uzun(.024, .75, dal=(.0105, .105, .75), son=1.33, hac=1.25, ns=15), 'sac_kut': lambda: uzun(.026, .40, dal=(.0015, .16, .2), son=1.570, ic=.55, hac=1.15, ns=10), 'sac_kakul': lambda: kakul(uzun(.0, .75, dal=(.0035, .20, .3), son=1.36)), 'sac_kuyruk': kuyruk, 'sac_topuz': topuz}
SEC = os.environ.get('SAC'); CIKAN = {}
for ad, f in MODEL.items():
    if SEC and ad not in SEC.split(','): continue
    rng = np.random.default_rng(11); G = f(); P, N, U, R, T, F = (np.array(a, float) for a in (G.P, G.N, G.U, G.R, G.T, G.F)); CIKAN[ad] = (P, N, U, R, T.astype(int), F); de(ad, 'köşe', len(P), 'üçgen', len(T), 'alt', P[:, 1].min().round(2), 'ön', P[:, 2].max().round(3))
# ---- GLB: iskelet kadin.glb'den, yalnız kafa, boyun ve göğüs kemiği
def glb(y): d = open(y, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; return json.loads(d[20:20 + n]), d[28 + n:]
YJ, YB = glb(ISK); JA = [YJ['nodes'][j]['name'] for j in YJ['skins'][0]['joints']]
def ekle(a, tur, kod, norm=False, adim=None, sinir=None):
    while len(kutu) % 4: kutu.append(0)
    BV.append(dict(buffer=0, byteOffset=len(kutu), byteLength=a.nbytes, **({'byteStride': adim} if adim else {}))); q = dict(bufferView=len(BV) - 1, componentType=kod, count=len(a), type=tur, **({'normalized': True} if norm else {}))
    if sinir: q['min'], q['max'] = sinir
    kutu.extend(a.tobytes()); AC.append(q); return len(AC) - 1
for ad, (P, N, U, R, T, F) in CIKAN.items():
    kutu = bytearray(); BV, AC, ME = [], [], []; w = ss(1.57, 1.40, P[:, 1]) * .85 * (0 if ad == 'sac_kuyruk' else 1); wb = ss(1.60, 1.53, P[:, 1]) * (1 - w) * .35 * (0 if ad in ('sac_kuyruk', 'sac_topuz') else 1); W = np.round(np.c_[1 - w - wb, wb, w, w * 0] * 255).astype(int); W[:, 0] += 255 - W.sum(1); J = np.tile([JA.index('Head'), JA.index('neck_01'), JA.index('spine_03'), 0], (len(P), 1)); pq = np.c_[np.round(P / OLC * 32767), np.zeros(len(P))].astype('<i2')
    ME.append({'name': ad, 'primitives': [{'attributes': dict(POSITION=ekle(pq, 'VEC3', 5122, True, 8, (pq[:, :3].min(0).tolist(), pq[:, :3].max(0).tolist())), NORMAL=ekle(np.c_[np.round(N * 127), np.zeros(len(N))].astype('i1'), 'VEC3', 5120, True, 4), _YON=ekle(np.c_[np.round(F / np.maximum(np.linalg.norm(F, axis=1), 1e-6)[:, None] * 127), np.zeros(len(F))].astype('i1'), 'VEC3', 5120, True, 4), TEXCOORD_0=ekle(np.round(U / OLC * 32767).astype('<i2'), 'VEC2', 5122, True, 4), COLOR_0=ekle(np.repeat(np.round(np.clip(R, 0, 1) * 255).astype('u1')[:, None], 4, 1), 'VEC4', 5121, True, 4), JOINTS_0=ekle(J.astype('u1'), 'VEC4', 5121, False, 4), WEIGHTS_0=ekle(W.astype('u1'), 'VEC4', 5121, True, 4)), 'indices': ekle(T.astype('<u2').ravel(), 'SCALAR', 5123), 'material': 0}]})
    nd = [n for n in YJ['nodes'] if 'mesh' not in n]; sk = YJ['skins'][0]; a = YJ['accessors'][sk['inverseBindMatrices']]; v = YJ['bufferViews'][a['bufferView']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); ib = ekle(np.frombuffer(YB, '<f4', a['count'] * 16, o).reshape(-1, 16), 'MAT4', 5126); kok = [i for i in YJ['scenes'][0]['nodes'] if i < len(nd)]
    j = dict(asset={'version': '2.0', 'generator': 'yeni_sac.py', 'extras': {'paket': OLC}}, scene=0, scenes=[{'nodes': kok + list(range(len(nd), len(nd) + len(ME)))}], nodes=nd + [{'name': m['name'], 'mesh': i, 'skin': 0} for i, m in enumerate(ME)], meshes=ME, materials=[{'name': 'sac'}], skins=[{**sk, 'inverseBindMatrices': ib}], accessors=AC, bufferViews=BV, buffers=[{'byteLength': len(kutu) + (-len(kutu) % 4)}])
    kutu.extend(b'\0' * (-len(kutu) % 4)); s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); open(f'{CIK}{ad}.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(kutu)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(kutu), b'BIN\0') + bytes(kutu)); de('YAZILDI', ad, os.path.getsize(f'{CIK}{ad}.glb') // 1024, 'KB')
