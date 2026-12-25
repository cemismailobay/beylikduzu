# Palto ve takımın yakası (yeni_oturt.py çağırır): eski yaka parçaları atılır, yenisi ceketin kendi kenarından kurulur.
# Kenar = önde V açıklığı + boyun halkası. Klapa V kenarından, devrik yaka boyun kenarından dışa katlanır ve kumaşın üstünde yürüyerek yatar; ikisi çentik dikişinde buluşur.
from mathutils import Vector as V3_; from mathutils.bvhtree import BVHTree as BV_
YK_KES = {'takim': dict(klapa=.074, arka=.050, on=.050, uc=.036, kalin=.0042, bas=.0045), 'palto': dict(klapa=.086, arka=.064, on=.062, uc=.045, kalin=.0055, bas=.006)}  # klapa eni, yakanın arka/ön eni, çentikteki eni, kumaş kalınlığı, yere yatma payı
def yaka_yap(kok, Q, Tu, uvv, w4, s, boy):
    """Q: ceketin köşeleri, Tu: yalnız ana kumaşın üçgenleri. Döner: (konum, yön, uv, ağırlık, kemik, üçgen)"""
    K_ = YK_KES[kok]; nm = lambda v: v / max(np.linalg.norm(v), 1e-9); rg = np.random.default_rng(4); A, B, C = (Q[Tu[:, i]] for i in range(3)); fn = np.cross(B - A, C - A); al = np.linalg.norm(fn, axis=1); fn /= np.maximum(al, 1e-12)[:, None]; m = (A + B + C) / 3
    ax_ = np.c_[np.zeros(len(m)), m[:, 1], np.full(len(m), -.035)]; dis = nm_ = m - ax_; dis = dis / np.maximum(np.linalg.norm(dis, axis=1), 1e-9)[:, None] + np.c_[np.zeros(len(m)), np.clip((m[:, 1] - 1.42) / .08, 0, 1) * .9, np.zeros(len(m))]; dv = np.einsum('ij,ij->i', fn, dis)
    ust = (dv > .05) & (m[:, 1] > .95) & (np.abs(m[:, 0]) < .30); TO = Tu[ust]; agac_ = BV_.FromPolygons([V3_(p) for p in Q], [tuple(map(int, q)) for q in TO]); n = 90000; i = rg.choice(len(TO), n, p=al[ust] / al[ust].sum()); a, b = rg.random(n), rg.random(n); k = a + b > 1; a[k], b[k] = 1 - a[k], 1 - b[k]; S = Q[TO[i, 0]] * (1 - a - b)[:, None] + Q[TO[i, 1]] * a[:, None] + Q[TO[i, 2]] * b[:, None]
    def yakin_(p): q, n_, f, d = agac_.find_nearest(V3_(p)); return np.array(q), np.array(n_)
    # --- kenar: önde her yükseklikte açıklığın iç kıyısı, boyunda her açıda kumaşın tepesi
    on = S[S[:, 2] > .0]; ys = np.arange(1.02, 1.50, .008); ie = []
    for y in ys:
        q = on[np.abs(on[:, 1] - y) < .006]; ie.append([np.percentile(q[q[:, 0] * sg > -.004][:, 0] * sg, .4) if (q[:, 0] * sg > -.004).sum() > 20 else np.nan for sg in (1, -1)])
    ie = np.array(ie).mean(1); ac = np.nan_to_num(ie) > .010; alt = ys[np.nonzero(ac)[0][0]] if ac.any() else 1.15
    for j in range(len(ys) - 6):
        if ac[j:j + 6].all(): alt = ys[j]; break
    yu = 1.455 if boy == 'k' else 1.462; mV = ac & (ys > alt) & (ys < yu); kt = np.polyfit(ys[mV] - alt, ie[mV], 2); eV = lambda y: max(.002, float(np.polyval(kt, y - alt)))  # V kıyısı tek yumuşak eğri
    bo = S[S[:, 1] > 1.40]; fi = np.arctan2(bo[:, 0], bo[:, 2] + .035); fb = np.radians(np.arange(38, 181, 7.)); tp = []
    for f in fb:
        q = bo[np.minimum(np.abs(np.abs(fi) - f), 9) < .07]; u = q[q[:, 1] > np.percentile(q[:, 1], 98.5)]; tp.append([np.hypot(u[:, 0], u[:, 2] + .035).mean(), u[:, 1].max()])
    tp = np.array(tp)
    for _ in range(3): tp[1:-1] = (tp[:-2] + 2 * tp[1:-1] + tp[2:]) / 4
    def onz(x, y): h = agac_.ray_cast(V3_((x, y, .6)), V3_((0, 0, -1))); return h[0][2] if h[0] else yakin_((x, y, .12))[0][2]
    boyun = [np.array([r * math.sin(f), y, -.035 + r * math.cos(f)]) for f, (r, y) in zip(fb, tp)]; J = np.array([eV(yu), yu, onz(eV(yu) + .012, yu)])  # J: klapa ile yakanın buluştuğu yer
    L_ = [J] + [p for p in boyun if p[1] > yu + .018]; L_ = np.array(L_); L_[-1][0] = 0; uz = np.r_[0, np.cumsum(np.linalg.norm(np.diff(L_, axis=0), axis=1))]; ns = 19; tt = np.linspace(0, 1, ns); KB = np.stack([np.interp(tt * uz[-1], uz, L_[:, q]) for q in range(3)], 1)
    for _ in range(8): KB[1:-1] = (KB[:-2] + 2 * KB[1:-1] + KB[2:]) / 4
    # boyun önünde açıklığın içine sarkan astar parçaları kenarın gerisine alınır, yakanın altında kalır
    o_ = KB[KB[:, 2] > -.045]; sr = np.argsort(o_[:, 1]); ie_ = np.unique(np.concatenate([p.ravel() for p in Tu])); q = Q[ie_]; iy = (q[:, 1] > yu - .03) & (q[:, 2] > -.045) & (np.abs(q[:, 0]) < .16); ex = np.interp(q[:, 1], np.r_[yu - .03, o_[sr][:, 1]], np.r_[eV(yu - .03), o_[sr][:, 0]]); gir = iy & (np.abs(q[:, 0]) < ex + .003); q[gir, 0] = (np.sign(q[gir, 0]) + (q[gir, 0] == 0)) * (ex[gir] + .003); q[iy, 1] = np.minimum(q[iy, 1], KB[:, 1].max() - .004); Q[ie_] = q
    # --- şerit: kenardan dışa katlanır, kumaşın üstünde adım adım yürür
    def satir(E, d, en, kalin, bas, kabar):
        q, n0 = yakin_(E + d * .006); p, yo = q.copy(), nm(d - n0 * (d @ n0)); R = []; na = 9; adim = en / na; ns_ = n0
        ic = E - n0 * .010 + d * .012; R += [ic, E - n0 * .004 - d * .0035, E + n0 * (bas + kalin * .4) - d * .0050, E + n0 * (bas + kalin + kabar * .5) + d * .001]
        for j_ in range(1, na + 1):
            p = p + yo * adim; q, n1 = yakin_(p); ns_ = nm(ns_ * .55 + n1 * .45); yo = nm(yo - ns_ * (yo @ ns_)); p = q; u = j_ / na; R.append(q + ns_ * (bas + kalin + kabar * math.sin(math.pi * min(1, u * .9 + .1)) * (1 - u) ** .5))
        R += [R[-1] - ns_ * kalin * .55 + yo * .0016, R[-1] - ns_ * (kalin + bas * .5)]; return np.array(R)
    P, T_ = [], []
    def ut_(SR, n_, ense=False):  # ütü: komşu satırlar ortalanır, sonra kumaşa gömülen nokta dışarı alınır
        X = np.array(SR)
        for _ in range(n_):
            X[1:-1] = (X[:-2] + 2 * X[1:-1] + X[2:]) / 4
            if ense: X[-1][:, 1:] = (X[-1][:, 1:] + X[-2][:, 1:]) / 2; X[-1][:, 0] = 0  # ense ortası: öbür yarısı aynası, sivrilmesin
        for r_ in range(len(X)):
            for c_ in range(3, X.shape[1] - 2): q, n1 = yakin_(X[r_, c_]); h = (X[r_, c_] - q) @ n1; X[r_, c_] += n1 * max(0, K_['bas'] * .6 + K_['kalin'] * .8 - h) * (1 if h > -.03 else 0)
        for _ in range(2): X[1:-1] = (X[:-2] + 4 * X[1:-1] + X[2:]) / 6
        return list(X)
    def orgu(SR, ters):
        k0 = sum(len(p) for p in P); r, c = len(SR), len(SR[0]); P.append(np.concatenate(SR))
        for i_ in range(r - 1):
            for j_ in range(c - 1): a_ = k0 + i_ * c + j_; q = [(a_, a_ + 1, a_ + c), (a_ + 1, a_ + c + 1, a_ + c)]; T_.extend([t[::-1] for t in q] if ters else q)
    der = lambda g: np.array([math.cos(math.radians(g)), math.sin(math.radians(g)), 0.])
    for sg in (1, -1):
        ay = np.array([sg, 1, 1]); SR = []
        for u in np.linspace(0, 1, 17):  # klapa: düğmeden çentiğe
            y = mix_(alt - .022, yu + .0035, u); x = eV(max(y, alt)) * min(1, .35 + u * 9); E = np.array([x, y, onz(x + .010, y)]) * ay; en = K_['klapa'] * (1 - (1 - u) ** 1.75) * (1 - .10 * u ** 6) + .004; SR.append(satir(E, der(mix_(4, -27, u ** 1.6)) * ay, en, K_['kalin'], K_['bas'] * min(1, .25 + u * 2), .0035 * min(1, u * 3)))
        orgu(ut_(SR, 3), sg > 0); SR = []
        for i_, E in enumerate(KB):  # yaka: çentikten enseye; klapanın üstüne 4 mm biner, aradan gömlek görünmez
            E = E - np.array([0, .0035, 0]) if i_ == 0 else E
            t = i_ / (ns - 1); f = math.atan2(E[0], E[2] + .035); ra = np.array([math.sin(f), 0, math.cos(f)]); don = min(1, t / .30); d = nm(der(-27) * (1 - don) + nm(ra + np.array([0, -.75, 0])) * don); en = mix_(K_['on'], K_['arka'], min(1, t / .55)); en = mix_(K_['uc'], en, min(1, t / .075)) if t < .075 else en; kal = np.array([0, .006 * min(1, t / .25), 0]); SR.append(satir((E + kal) * ay, d * ay, en, K_['kalin'] * 1.05, K_['bas'] + .0012, .006 * min(1, t / .2) + .001))
        SR = ut_(SR, 12, True); SR[-1][:, 0] = 0; orgu(SR, sg < 0)
    P = np.concatenate(P); T_ = np.array(T_); N = np.zeros_like(P); fn = np.cross(P[T_[:, 1]] - P[T_[:, 0]], P[T_[:, 2]] - P[T_[:, 0]]); [np.add.at(N, T_[:, q], fn) for q in range(3)]; orta_ = np.abs(P[:, 0]) < 1e-4; N[orta_, 0] = 0  # iki yarının birleştiği yer
    ayn = {}
    for i_ in np.nonzero(orta_)[0]: ayn.setdefault(tuple(np.round(P[i_], 5)), []).append(i_)
    for g_ in ayn.values(): N[g_] = N[g_].sum(0)
    N /= np.maximum(np.linalg.norm(N, axis=1)[:, None], 1e-9)
    KDq = KDTree(len(Q)); [KDq.insert(V3_(p), i) for i, p in enumerate(Q)]; KDq.balance(); W = np.zeros((len(Q), nb)); [np.add.at(W, (np.arange(len(Q)), s[:, q]), w4[:, q]) for q in range(4)]; Wp = ornek(KDq, W, P, 14, .03); Up = uvv[[KDq.find(V3_(p))[1] for p in P]]; s2 = np.argsort(-Wp, 1)[:, :4]; w2 = np.take_along_axis(Wp, s2, 1); w2 /= w2.sum(1)[:, None]
    print('  yaka', kok, 'açıklık altı', round(float(alt), 3), 'çentik', np.round(J, 3), 'köşe', len(P), 'üçgen', len(T_)); return P, N, Up, w2, s2, T_
mix_ = lambda a, b, t: a + (b - a) * t
