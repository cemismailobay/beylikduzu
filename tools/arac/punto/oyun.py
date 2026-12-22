# Oyun hali: az üçgenli kasa + doku. blender -b --factory-startup -P oyun.py -- <cikti klasoru>   (önce: node pano.js)
import sys, os, warnings; warnings.simplefilter('ignore'); B0 = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [B0, os.path.dirname(B0)]; sys.dont_write_bytecode = True; os.chdir(B0)
import alan as Y; from alan import *; from ag import ag, B, json, vdb, time; from doku_ortak import R, lin, hx, bin_yaz, doku_yaz, oku; import bpy, bmesh
from mathutils.geometry import delaunay_2d_cdt as cdt
CIK = sys.argv[sys.argv.index('--') + 1]; t0 = time.time(); DOKU = os.environ.get('DOKU', '1') == '1'  # DOKU=0: yalnız ağ (hızlı)
ORTA = .135; HEDEF = 3000; BOYA = '#f1f2f1'; bpy.ops.wm.read_factory_settings(use_empty=True)
sure = lambda *a: print(*a, round(time.time() - t0, 1))
F0 = lambda p: alan(np.abs(p[:, 0]), p[:, 1], p[:, 2], False); BR = lambda F, p, e=1e-3: np.stack([(F(p + d) - F(p - d)) / 2 / e for d in np.eye(3) * e], 1); birim = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1), 1e-9)[..., None]
yon = lambda p: birim(BR(F0, p)); Rk = lambda p: np.hypot(p[:, 1] - np.sign(p[:, 1]) * Y.kemer_L, p[:, 2] - Y.kemer_z)
# --- kasa: sık ağ, teker kemeri kenarı keskin, sonra azaltma
h = .0125; p, q, _ = ag(h, True, True); p[np.abs(p[:, 0]) < h * .3, 0] = 0
f = F0(p); r = Rk(p); kn = (np.abs(f) < h * .62) & (np.abs(r - Y.kemer_r) < h * .62) & (p[:, 0] > .56) & (p[:, 2] > .2)
for _ in range(5):
    k = p[kn]; g = BR(F0, k); c = np.stack([k[:, 0] * 0, k[:, 1] - np.sign(k[:, 1]) * Y.kemer_L, k[:, 2] - Y.kemer_z], 1); c /= Rk(k)[:, None]; e1, e2 = F0(k), Rk(k) - Y.kemer_r; a, b, d = (g * g).sum(1), (g * c).sum(1), 1.; D = np.maximum(a * d - b * b, .05); p[kn] = k - ((d * e1 - b * e2) / D)[:, None] * g - ((a * e2 - b * e1) / D)[:, None] * c
# bütün kasa simetrik azaltılır, sonra ortadan kesilir (yarım ağda orta hat sınır sayılıp düzleşiyordu)
o0 = p[:, 0] == 0; nm = len(p); ayn = np.where(o0, np.arange(nm), np.cumsum(~o0) - 1 + nm); p = np.concatenate([p, p[~o0] * [-1, 1, 1]]); q = np.concatenate([q, ayn[q][:, ::-1]])
me = bpy.data.meshes.new('k'); me.from_pydata(p.tolist(), [], q.tolist()); o = bpy.data.objects.new('k', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
m = o.modifiers.new('d', 'DECIMATE'); m.ratio = HEDEF / len(q); m.use_symmetry = True; m.symmetry_axis = 'X'; bpy.ops.object.modifier_apply(modifier='d'); me = o.data; me.calc_loop_triangles()
V = np.array([v.co for v in me.vertices]); T = np.array([t.vertices for t in me.loop_triangles]); V[np.abs(V[:, 0]) < .003, 0] = 0; ara = {}; O = []; V = list(V)
def orta(i, j):
    k = (min(i, j), max(i, j))
    if k not in ara: a, b = V[i], V[j]; t = a[0] / (a[0] - b[0]); ara[k] = len(V); V.append(a + (b - a) * t)
    return ara[k]
for t in T:
    x = [V[i][0] for i in t]
    if max(x) <= 0: continue
    if min(x) >= 0: O.append(list(t)); continue
    c_ = []
    for a in range(3):
        i, j = t[a], t[(a + 1) % 3]
        if V[i][0] >= 0: c_.append(i)
        if V[i][0] * V[j][0] < 0: c_.append(orta(i, j))
    O += [[c_[0], c_[k], c_[k + 1]] for k in range(1, len(c_) - 1)]
V = np.array(V); T = np.array(O); yn = np.unique(T); no = np.full(len(V), -1); no[yn] = np.arange(len(yn)); V, T = V[yn], no[T]; sn = V[:, 0] == 0; V[sn, 0] = 0
for _ in range(5): g = BR(F0, V[sn]); g[:, 0] = 0; V[sn] -= np.where(V[sn][:, 2] > .3, F0(V[sn]) / np.maximum((g * g).sum(1), .2), 0)[:, None] * g
sure('kasa yarim ucgen', len(T))
def coz(P, ek, n=6):  # yüzeye ek ekseni boyunca oturt
    P = P.copy(); d = np.eye(3)[ek] * 1e-3
    for _ in range(n): g = (F0(P + d) - F0(P - d)) / 2e-3; P[:, ek] -= np.clip(F0(P) / np.where(np.abs(g) < .25, np.where(g < 0, -.25, .25), g), -.05, .05)
    return P
def egri(p, n=5):  # pano.js yol() ile aynı yumuşak kapalı eğri
    p = np.array(p, float); o_ = []
    for i in range(len(p)):
        a, b, c, d = (p[(i + j) % len(p)] for j in (-1, 0, 1, 2)); k1, k2 = b + (c - a) / 6, c - (d - b) / 6
        for t in np.arange(n) / n: o_.append((1 - t) ** 3 * b + 3 * (1 - t) ** 2 * t * k1 + 3 * (1 - t) * t * t * k2 + t ** 3 * c)
    return np.array(o_)
def acik(*pp, n=4):  # pano.js: açık eğriler uç uca
    o_ = []
    for p_ in pp:
        P = [np.array(x, float) for x in p_]; G = lambda i: P[max(0, min(len(P) - 1, i))]
        for i in range(len(P) - 1):
            a, b, c, d = G(i - 1), G(i), G(i + 1), G(i + 2); k1, k2 = b + (c - a) / 6, c - (d - b) / 6
            for t in np.arange(n) / n: o_.append((1 - t) ** 3 * b + 3 * (1 - t) ** 2 * t * k1 + 3 * (1 - t) * t * t * k2 + t ** 3 * c)
        o_.append(P[-1])
    return np.array(o_)
def sade(p, e=.0016):  # düz giden noktaları at
    p = [x for i, x in enumerate(p) if np.linalg.norm(x - p[i - 1]) > 1e-4]; i = 0
    while i < len(p) and len(p) > 4:
        a, b, c = p[i - 1], p[i], p[(i + 1) % len(p)]; s = c - a; d = abs(s[0] * (b - a)[1] - s[1] * (b - a)[0]) / max(np.linalg.norm(s), 1e-9)
        if d < e and np.linalg.norm(s) < .32: p.pop(i)
        else: i += 1
    return np.array(p)
def icinde(P, x, y):
    s = np.zeros(len(x), bool)
    for (x0, y0), (x1, y1) in zip(P, np.roll(P, -1, 0)): 
        if y0 != y1: s ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
    return s
def kes(V, T, sec, ex, ek, cokgenler, cizgi=()):
    """seçili üçgenleri ex düzleminde çokgen kenarlarından böl; dönen etiket: hangi çokgenin içi (-1 yok)"""
    A = V[T][:, :, ex]; al = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); sg = np.sign(np.median(al[sec])); sec = sec & (al * sg > 1e-11); S_ = T[sec]; kul = np.unique(S_); yn = np.full(len(V), -1); yn[kul] = np.arange(len(kul)); pts = V[kul][:, ex].tolist(); ed = []
    for C in cokgenler: n = len(pts); pts += C.tolist(); ed += [(n + i, n + (i + 1) % len(C)) for i in range(len(C))]
    for C in cizgi: n = len(pts); pts += C.tolist(); ed += [(n + i, n + i + 1) for i in range(len(C) - 1)]
    fc = yn[S_]; fc = fc if sg > 0 else fc[:, ::-1]; vo, _, fo, ov, _, of = cdt(pts, ed, fc.tolist(), 1, 1e-6); vo = np.array([tuple(v) for v in vo]); fo = np.array([f_ for f_, k in zip(fo, of) if k]); assert fo.shape[1] == 3
    nid = np.empty(len(vo), int); yeni = []; nv = len(V)
    for i, k in enumerate(ov):
        e_ = [j for j in k if j < len(kul)]
        if e_: nid[i] = kul[e_[0]]
        else: nid[i] = nv + len(yeni); yeni.append(i)
    P = np.zeros((len(yeni), 3)); P[:, ex] = vo[yeni]; 
    from mathutils.kdtree import KDTree
    kd = KDTree(len(kul)); [kd.insert((*V[j][ex], 0), i) for i, j in enumerate(kul)]; kd.balance(); P[:, ek] = [V[kul[kd.find((*vo[i], 0))[1]], ek] for i in yeni]; P = coz(P, ek); V = np.vstack([V, P]); N_ = nid[fo if sg > 0 else fo[:, ::-1]]; c = V[N_].mean(1)[:, ex]; et = np.full(len(N_), -1)
    for i, C in enumerate(cokgenler): et[icinde(C, c[:, 0], c[:, 1])] = i
    return V, np.vstack([T[~sec], N_]), np.concatenate([np.full((~sec).sum(), -2), et])
def camkes(V, T, L_, sec, ex, ek, C, ad, cizgi=()):
    V, T2, et = kes(V, T, sec(V, T) & (L_ == 0), ex, ek, C, cizgi); # eski etiketler: bölünmeyenler aynı sırada
    k = ~SON[0]; return V, T2, np.concatenate([L_[k], np.where(et[k.sum():] >= 0, ad, 0)])
SON = [None]; _kes = kes
def kes(V, T, sec, ex, ek, C, cizgi=()): A = V[T][:, :, ex]; al = np.cross(A[:, 1] - A[:, 0], A[:, 2] - A[:, 0]); SON[0] = sec & (al * np.sign(np.median(al[sec])) > 1e-11); return _kes(V, T, sec, ex, ek, C, cizgi)
yn_ = lambda V, T: birim(np.cross(V[T][:, 1] - V[T][:, 0], V[T][:, 2] - V[T][:, 0]))
nn_ = yn_(V, T); 
if np.median((nn_ * yon(V[T].mean(1))).sum(1)) < 0: T = T[:, ::-1]
# cam çizgileri (pano.js ile aynı noktalar)
YC = [acik([[-1.198, 1.075], [-1.175, 1.16], [-1.147, 1.236], [-1.114, 1.293], [-1.05, 1.325], [-.9, 1.353], [-.7, 1.369], [-.445, 1.377]], [[-.436, 1.37], [-.42, 1.28], [-.388, 1.12], [-.366, 1.012], [-.6, 1.031], [-.792, 1.043]]),
      acik([[-.268, 1.379], [-.1, 1.368], [.1, 1.341], [.33, 1.285], [.53, 1.203], [.625, 1.143]], [[.636, 1.125], [.665, 1.05], [.7, .93], [.68, .914], [.34, .95], [-.05, .985], [-.155, .994], [-.17, 1.01]]), np.array([[.678, 1.108], [.8, 1.008], [.925, .903], [.92, .889], [.737, .908], [.708, .99]])]
OC = acik([[0, .43], [.2, .423], [.41, .378], [.49, .35]], [[.515, .355], [.55, .47], [.592, .63], [.632, .84], [.658, 1.03]], [[.655, 1.09], [.55, 1.215], [.362, 1.315], [.125, 1.355], [0, 1.36]])
AC = acik([[0, 1.335], [.25, 1.333], [.445, 1.325]], [[.452, 1.31], [.48, 1.2], [.508, 1.075]], [[.49, 1.06], [.3, 1.058], [0, 1.058]])
et = np.zeros(len(T), int); mrk = lambda V, T: V[T].mean(1)
sY = lambda V, T: (yn_(V, T)[:, 0] > .3) & (mrk(V, T)[:, 2] > .8) & (mrk(V, T)[:, 1] > -1.45) & (mrk(V, T)[:, 1] < 1.2); sO = lambda V, T: (yn_(V, T)[:, 2] > .3) & (mrk(V, T)[:, 1] > .2) & (mrk(V, T)[:, 1] < 1.6) & (mrk(V, T)[:, 2] > .85); sA = lambda V, T: (yn_(V, T)[:, 1] < -.3) & (mrk(V, T)[:, 2] > .9)
V, T, et = camkes(V, T, et, sY, [1, 2], 0, [sade(c) for c in YC], 2); V, T, et = camkes(V, T, et, sO, [0, 1], 2, [sade(OC)], 1); V, T, et = camkes(V, T, et, sA, [0, 2], 1, [sade(AC)], 4); sure('cam kesildi', len(T), [int((et == i).sum()) for i in (1, 2, 4)])
# kapı kenarları game.js CAR_SPECS.punto.kapi ile aynı eğriden kesilir: oyun üçgeni ağırlık merkezine göre kapıya veriyor, kenar testere dişi oluyordu
oyn_ = open(B0 + '/../../../game.js', encoding='utf8').read(); KP = __import__('re').search(r"  punto: [\s\S]*?kapi: (\{.*?\}) \}", oyn_)[1]; al_ = lambda k: json.loads(__import__('re').search(k + r': (\[\[.*?\]\])', KP)[1])
def kenar(C, tepe=1.03):  # partify egri() ile aynı
    y = sorted({tepe, .305, *[c[0] for c in C[1:] if .305 < c[0] < tepe]}, reverse=True); z = []
    for v in y:
        i = next((i for i in range(1, len(C)) if v >= C[i][0]), None); z.append(C[-1][1] if i is None else C[i][1] + (C[i - 1][1] - C[i][1]) * min(1, (v - C[i][0]) / (C[i - 1][0] - C[i][0])))
    return np.stack([np.array(z) + ORTA, y], 1)
c = mrk(V, T); ks = (yn_(V, T)[:, 0] > .45) & (c[:, 2] > .235) & (c[:, 2] < 1.3) & (c[:, 1] > -1.6) & (c[:, 1] < 1.3) & (et == 0) & ~((Rk(c) < Y.kemer_r + .001) & (c[:, 2] < .7))
V, T, et = camkes(V, T, et, lambda V, T: ks, [1, 2], 0, [], 0, [kenar(al_('egri')), kenar(al_('onEgri'), .872)])
def incelt(V, T, et, tol):
    """orta noktası yüzeyden tol'dan çok sapan kenarları böl (komşular birlikte bölünür, delik kalmaz)"""
    e = np.concatenate([T[:, [i, (i + 1) % 3]] for i in range(3)]); es = np.sort(e, 1); u, inv = np.unique(es, axis=0, return_inverse=True); inv = inv.ravel().reshape(3, -1).T; m = V[u].mean(1); kem = ((Rk(V[u].reshape(-1, 3)) < Y.kemer_r + .004) & (V[u].reshape(-1, 3)[:, 2] < .7)).reshape(-1, 2).any(1); b = (np.abs(F0(m)) > tol) & ~kem & (m[:, 2] > .3); g = birim(BR(F0, m[b])); y = m[b].copy()
    for _ in range(5): y -= g * F0(y)[:, None]
    y[np.abs(m[b][:, 0]) < 1e-9, 0] = 0; no = np.full(len(u), -1); no[b] = len(V) + np.arange(b.sum()); V = np.vstack([V, y]); O, E = [], []
    for t, k, l in zip(T, no[inv], et):
        n = (k >= 0).sum(); i = int(np.argmax(k >= 0)) if n == 1 else int(np.argmax(k < 0)) if n == 2 else 0; a, b_, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]; ab, bc, ca = k[i], k[(i + 1) % 3], k[(i + 2) % 3]
        yeni = [t] if n == 0 else [(a, ab, c), (ab, b_, c)] if n == 1 else [(a, b_, bc), (a, bc, ca), (ca, bc, c)] if n == 2 else [(a, ab, ca), (ab, b_, bc), (ca, bc, c), (ab, bc, ca)]; O += yeni; E += [l] * len(yeni)
    return V, np.array(O), np.array(E)
for tol in (.0035, .0035, .003): V, T, et = incelt(V, T, et, tol)
def yama(V, T, et):  # kesimden kalan kıl boşlukları doldur
    var = {(a, b) for t in T for a, b in ((t[0], t[1]), (t[1], t[2]), (t[2], t[0]))}; acik_ = {}
    for a, b in var:
        if (b, a) not in var and max(abs(V[a][0]), abs(V[b][0])) > 1e-6: acik_.setdefault(b, []).append(a)
    O = []
    while acik_:
        b = next(iter(acik_)); z = [b]
        while z[-1] in acik_ and len(z) < 40:
            k = z[-1]; n = acik_[k].pop(); 
            if not acik_[k]: del acik_[k]
            if n == b: break
            z.append(n)
        O += [(z[0], z[i], z[i + 1]) for i in range(1, len(z) - 1)]
    boy = max([np.linalg.norm(V[a] - V[b]) for t in O for a, b in ((t[0], t[1]), (t[1], t[2]))] + [0]); print('yama ucgen', len(O), 'en uzun kenar', round(float(boy), 3)); return (V, np.vstack([T, O]), np.concatenate([et, np.zeros(len(O), int)])) if O else (V, T, et)
V, T, et = yama(V, T, et)
def sina(ad):  # yarık: tek üçgene ait kenar orta hatta değilse; ters: yüzeye bakmayan
    e = np.sort(np.concatenate([T[:, [i, (i + 1) % 3]] for i in range(3)]), 1); u, n_ = np.unique(e, axis=0, return_counts=True); a = u[n_ != 2]; a = a[np.abs(V[a][:, :, 0]).max(1) > 1e-6]; c = mrk(V, T); dt = (yn_(V, T) * yon(c)).sum(1); w = (Rk(c) < Y.kemer_r + .01) & (c[:, 2] < .75); t = (dt < .6) & ~w & (c[:, 2] > .3); fv = (np.abs(F0(V)) > .003) & (Rk(V) > Y.kemer_r + .01) & (V[:, 2] > .3)
    print('SINA', ad, 'yarik', len(a), V[a].mean(1)[:5].round(3).tolist(), '| ters', t.sum(), c[t][:6].round(3).tolist(), '| kopuk', fv.sum(), V[fv][:4].round(3).tolist()); print('ters yerleri', np.unique(c[t].round(1), axis=0).tolist()[:14]); print('yarik yerleri', np.unique(V[a].mean(1).round(2), axis=0).tolist()[:12]); return len(a) + t.sum() + fv.sum()
assert sina('son') <= 2, 'ağ bozuk'; sure('inceltildi', len(T)); c = mrk(V, T); nf = yn_(V, T); koyu = (Rk(c) < Y.kemer_r + .003) & (c[:, 2] < .75) & (alan(np.abs(c[:, 0]), c[:, 1], c[:, 2], False) < -.006) | (nf[:, 2] < -.72) & (c[:, 2] < .4)
# --- doku yerleşimi: panel -> (piksel köşesi, piksel/m, u ekseni, v ekseni, başlangıç, boy). u,v sağa ve yukarı; 0,0 sol alt
PN = dict(yan=((8, 8), 484, 1, 2, (-1.965, .17), (4.19, 1.32), 0), ust=((8, 656), 484, 1, 0, (-1.6, -.005), (3.8, .85), 2), on=((8, 1084), 860, 0, 2, (-.005, .15), (.86, .80), 1), arka=((764, 1084), 742, 0, 2, (-.005, .18), (.84, 1.28), 1), teker=((1408, 1084), 1000, 1, 2, (-.31, -.31), (.62, .62), 0),
          kapak=((8, 1800), 1000, 1, 2, (-1.516 - .085, .873 - .085), (.17, .17), 0), halka=((190, 1800), 1400, 0, 2, (.467 - .04, .471 - .04), (.08, .08), 1), arma=((320, 1790), 2200, 0, 2, (-.052, -.052), (.104, .104), 1))
RENKK = {'siyah': '#121315', 'koyu': '#08090a', 'cam': '#aab4ba', 'metal': '#5d6165', 'lastik': '#151516', 'govde': BOYA}; KARE = {k: (1416 + i * 40, 1760) for i, k in enumerate(RENKK)}
im = lambda k: [oku(bpy.data.images.load(f'{B0}/p_{k}_{e}.png')) for e in 'ro']; PAN = {k: im(k) for k in ('yan', 'ust', 'on', 'arka', 'far', 'stop')}; CAMS = json.load(open('cam.json')); sure('panolar')
def piksel(k, wh, X, L, Z):
    c = CAMS[k]; y, pt, rl = c[3:6]; C, S = np.cos, np.sin; f = np.array([C(pt) * C(y), C(pt) * S(y), S(pt)]); r = np.array([S(y), -C(y), 0]); u = np.cross(r, f); r2 = r * C(rl) + u * S(rl); u2 = u * C(rl) - r * S(rl); F = np.exp(c[6]) * 1000; w = np.stack([L, X, Z], -1) - c[:3]; d = w @ f; return wh[0] / 2 + F * (w @ r2) / d, wh[1] / 2 - F * (w @ u2) / d
def bak(a, u, v):  # doğrusal örnekleme, dışı boş
    H, W = a.shape[:2]; x, y = u * W - .5, v * H - .5; ic = (x > 0) & (x < W - 1) & (y > 0) & (y < H - 1); x, y = np.clip(x, 0, W - 1.001), np.clip(y, 0, H - 1.001); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[..., None].astype(np.float32), (y - j)[..., None].astype(np.float32)
    return ((a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy) * ic[..., None]
def renk(P, N, sag):
    """yüzey noktası -> renk, boya payı, yükseklik"""
    a, L, Z = np.moveaxis(P, -1, 0); X = -a if sag else a; nx, nl, nz = np.abs(N[..., 0]), N[..., 1], N[..., 2]; x1, y1 = piksel('c1', (1600, 1200), -a, L, Z); x2, y2 = piksel('c2', (1600, 1060), -a, L, Z)
    K = [('yan', (L + 2.3) / 4.6, 1 - ((1.6 - Z) + (0 if sag else 1.6)) / 3.2, ss(.25, .4, nx) * (Z < 1.46)), ('ust', (a * 1000 + 20) / 900, 1 - (2.4 - L) / 4, ss(.2, .32, nz) * (Z > .6)), ('on', (X + .9) / 1.8, Z, ss(.15, .3, nl) * (L > 1.6)), ('arka', (X + .9) / 1.8, Z / 1.5, ss(.1, .25, -nl) * (L < -1.3)),
         ('far', (x1 - 815) / 290, 1 - (y1 - 725) / 160, (L > 1.5) * (a > .38) * (Z > .6)), ('stop', (x2 - 545) / 170, 1 - (y2 - 280) / 210, (L < -1.3) * (a > .44) * (Z > .95))]
    C = np.tile(hx(BOYA).astype(np.float32), (*a.shape, 1)); M = np.ones(a.shape, np.float32); H = np.zeros(a.shape, np.float32)
    for k, u, v, g in K:
        r_, o_ = (bak(q_, u, v) for q_ in PAN[k]); al = r_[..., 3] * g; C = C * (1 - al[..., None]) + r_[..., :3] / np.maximum(r_[..., 3:], 1e-3) * al[..., None]; M = M * (1 - al); H = H * (1 - al) + (o_[..., 2] / np.maximum(o_[..., 3], 1e-3) - .5) * al
    return C, M, H
RENK = np.tile(hx(BOYA).astype(np.float32), (R, R, 1)); MASK = np.ones((R, R), np.float32)
def cizgi_boya():  # ince koyu çizgi: boya payı tam, renk karartma olur; başka renk boyada kenarı beyazlaşmıyor
    k = 9; P = np.pad(MASK, k // 2 + 1, mode='edge').cumsum(0).cumsum(1); n = R; o_ = (P[k:k + n, k:k + n] - P[:n, k:k + n] - P[k:k + n, :n] + P[:n, :n]) / k ** 2; g_ = lin(hx(BOYA)); X = lin(RENK); m = MASK[..., None]; Kr = np.where(m < .97, (X - m * g_) / np.maximum(1 - m, .03), 0); i = (MASK < .999) & (Kr.max(-1) < .13) & ((o_ > .55) | (MASK > .04)); MASK[i] = 1; print('cizgi pikseli', i.sum())
KAB = np.tile(np.array([.5, .5, 1], np.float32), (R, R, 1)); buyut = lambda a, n, m_: np.stack([bak(a, *np.meshgrid((np.arange(m_) + .5) / m_ * (1 - 2 / a.shape[1]) + 1 / a.shape[1], (np.arange(n) + .5) / n * (1 - 2 / a.shape[0]) + 1 / a.shape[0]))], 0)[0]
def kabart(H, s, ol): gy, gx = np.gradient(H * ol * s); n = birim(np.stack([-gx, -gy, np.ones_like(H)], -1)); return n * .5 + .5
def pisir(k, basla, sag=False):
    (x0, y0), s, eu, ev, (u0, v0), (w, h_), ek = PN[k]; W, H_ = int(w * s), int(h_ * s); kb = 4; gx, gy = np.meshgrid((np.arange(W // kb + 2) - .5) * kb / s + u0, (np.arange(H_ // kb + 2) - .5) * kb / s + v0); P = np.zeros((gx.size, 3)); P[:, eu] = gx.ravel(); P[:, ev] = gy.ravel(); P[:, ek] = basla(P); P = coz(P, ek, 7); N = yon(P); G6 = np.concatenate([P, N], 1).reshape(*gx.shape, 6)
    C = M = Hh = 0; SS = ((-.25, -.25), (.25, .25))
    for dx, dy in SS:
        X_, Y_ = np.meshgrid((np.arange(W) + .5 + dx) / kb + .5, (np.arange(H_) + .5 + dy) / kb + .5); A = bak(G6, (X_ + .5) / G6.shape[1], (Y_ + .5) / G6.shape[0]); Q = A[..., :3].copy(); Q[..., eu] = (np.arange(W) + .5 + dx) / s + u0; Q[..., ev] = ((np.arange(H_) + .5 + dy) / s + v0)[:, None]
        c_, m_, h2 = renk(Q, birim(A[..., 3:]), sag); C, M, Hh = C + c_ / 2, M + m_ / 2, Hh + h2 / 2
    sl = np.s_[y0:y0 + H_, x0:x0 + W]; RENK[sl], MASK[sl], KAB[sl] = C, M, kabart(Hh, s, .012); sure('pisti', k)
if not DOKU: pisir = lambda *a: None
from concurrent.futures import ThreadPoolExecutor as TP
with TP(6) as hv: list(hv.map(lambda a: pisir(*a), [('yan', lambda P: yan(P[:, 1], P[:, 2])),
    ('ust', lambda P: ust(P[:, 0], P[:, 1])),
    ('on', lambda P: on(P[:, 2]) - .22 * P[:, 0] ** 2 - .75 * P[:, 0] ** 4),
    ('arka', lambda P: arka(P[:, 2]) + .2 * P[:, 0] ** 2 + .28 * P[:, 0] ** 4),
    ('kapak', lambda P: yan(P[:, 1], P[:, 2]), True),
    ('halka', lambda P: on(P[:, 2]) - .22 * P[:, 0] ** 2 - .75 * P[:, 0] ** 4, True)]))
cizgi_boya()
for k, (x, y) in KARE.items(): RENK[y:y + 32, x:x + 32] = hx(RENKK[k]); MASK[y:y + 32, x:x + 32] = k == 'govde'; KAB[y:y + 32, x:x + 32] = (.5, .5, 1)
# --- jant: vitrin modelinin yüzeyi önden okunur
import re; src = open('kur.py', encoding='utf8').read(); exec(re.search(r'def jf\(Q\):[\s\S]*?return np\.minimum\(f,kasnak\)', src)[0])
(x0, y0), s, *_ = PN['teker']; n = 620; g = (np.arange(n) + .5) / s - .31; gy, gz = np.meshgrid(g, g); Q = np.stack([gy * 0 + .004, gy, gz], -1).reshape(-1, 3); rr = np.hypot(gy, gz)
for _ in range(26): Q[:, 0] -= np.clip(jf(Q), -.004, .02) * .75
d = np.maximum(Q[:, 0], -.075); vur = (np.abs(jf(Q)) < .002) & (d > -.07); e = 1e-3; N = birim(np.stack([jf(Q + v) - jf(Q - v) for v in np.eye(3) * e], 1)); yz = vur & (N[:, 0] > .25); golge = np.interp(d, [-.06, -.03, -.018, 0], [.18, .5, .95, 1.05])[:, None]; C = np.where(vur[:, None], hx('#b4b8bc') * golge * (.72 + .28 * np.clip(N[:, :1], 0, 1)), hx('#0d0e0f'))
N = np.where(yz[:, None], N, [1, 0, 0]); C = C.reshape(n, n, 3); N = N.reshape(n, n, 3); las = rr > .2005; C[las] = hx('#161617') * np.interp(rr[las], [.2, .203, .215, .25, .285, .306], [.5, .8, 1.1, 1.25, 1.1, .8])[:, None]; C[las & (np.abs(rr - .262) < .0012)] = hx('#1f1f20'); N[las] = (1, 0, 0)
gb = rr < .0215; C[gb] = hx('#e9e9e6'); C[rr < .0175] = hx('#a01222'); sl = np.s_[y0:y0 + n, x0:x0 + n]; RENK[sl] = np.clip(C, 0, 1); MASK[sl] = 0; KAB[sl] = birim(np.stack([N[..., 1], N[..., 2], np.maximum(N[..., 0], .35)], -1)) * .5 + .5
# arma: krom halka, kırmızı göbek, FIAT
(x0, y0), s, *_ = PN['arma']; n = int(.104 * s); g = (np.arange(n) + .5) / s - .052; u, v = np.meshgrid(g, g); r_ = np.hypot(u, v); C = np.where((r_ < .039)[..., None], hx('#a01222') * np.interp(v, [-.04, .04], [.75, 1.15])[..., None], hx('#d4d8db') * np.interp(v, [-.05, -.01, .02, .05], [.55, .95, .7, 1.05])[..., None])
HF = dict(F=[(0, 0, 0, 1), (0, 1, 1, 1), (0, .52, .8, .52)], I=[(.5, 0, .5, 1)], A=[(0, 0, .5, 1), (.5, 1, 1, 0), (.2, .36, .8, .36)], T=[(.5, 0, .5, 1), (0, 1, 1, 1)])
for i, hr in enumerate('FIAT'):
    for a0, b0, a1, b1 in HF[hr]: ux, vy = (lambda a_: (i - 1.5) * .0165 + (a_ - .5) * .0105), (lambda b_: (b_ - .5) * .036); A, B_ = np.array([ux(a0), vy(b0)]), np.array([ux(a1), vy(b1)]); w = B_ - A; t = np.clip(((u - A[0]) * w[0] + (v - A[1]) * w[1]) / (w @ w), 0, 1); C[np.hypot(u - A[0] - t * w[0], v - A[1] - t * w[1]) < .0018] = hx('#f0f0ee')
sl = np.s_[y0:y0 + n, x0:x0 + n]; RENK[sl] = np.clip(C, 0, 1); MASK[sl] = 0
# --- parçalar
uvp = lambda k, P: np.stack([(PN[k][0][0] + (P[..., PN[k][2]] - PN[k][4][0]) * PN[k][1]) / R, (PN[k][0][1] + (P[..., PN[k][3]] - PN[k][4][1]) * PN[k][1]) / R], -1); uvk = lambda k, n_: np.full((n_, 3, 2), [(KARE[k][0] + 16) / R, (KARE[k][1] + 16) / R])
oy = lambda P: np.stack([P[..., 0], P[..., 2], P[..., 1] - ORTA], -1); oyn = lambda N: np.stack([N[..., 0], N[..., 2], N[..., 1]], -1); PR = {k: [] for k in ('paint', 'detail', 'g0', 'g1', 'g2', 'g3', 'wheel')}
def ekle(k, P, N, U):  # P, N kasa ekseninde
    P, N = oy(P), oyn(N); n_ = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); t = (n_ * N.mean(1)).sum(1) < 0; P, N = P.copy(), N.copy(); P[t] = P[t][:, ::-1]; N[t] = N[t][:, ::-1]
    if U is not None: U = U.copy(); U[t] = U[t][:, ::-1]
    al = np.linalg.norm(n_, axis=1) > 1e-9; PR[k].append((P[al], N[al], None if U is None else U[al]))
AY = np.array([-1, 1, 1])
def duz(P): return np.repeat(birim(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]))[:, None], 3, 1)
for yan_ in (1, -1):
    V2, T2, e2, k2 = V, T, et, koyu
    if yan_ < 0:  # sağda depo kapağı ve çeki kapağı ayrı bölge
        cem = lambda x, y, r: np.array([(x + r * np.cos(t), y + r * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 16, False)]); g_ = lambda V, T: (e2 == 0) & ~k2
        c = mrk(V2, T2); s1 = g_(V2, T2) & (yn_(V2, T2)[:, 0] > .4) & (c[:, 1] < -.9); V2, T3, t1 = kes(V2, T2, s1, [1, 2], 0, [cem(-1.516, .873, .082)]); a_ = ~SON[0]; e2 = np.concatenate([e2[a_], np.where(t1[a_.sum():] >= 0, 10, 0)]); k2 = np.concatenate([k2[a_], np.zeros((t1 > -2).sum(), bool)]); T2 = T3
        c = mrk(V2, T2); s1 = (e2 == 0) & ~k2 & (yn_(V2, T2)[:, 1] > .4) & (c[:, 1] > 1.7); V2, T3, t1 = kes(V2, T2, s1, [0, 2], 1, [cem(.467, .471, .037)[::2]]); a_ = ~SON[0]; e2 = np.concatenate([e2[a_], np.where(t1[a_.sum():] >= 0, 11, 0)]); k2 = np.concatenate([k2[a_], np.zeros((t1 > -2).sum(), bool)]); T2 = T3
    Vn = yon(V2); P, N, nf = V2[T2], Vn[T2], yn_(V2, T2); c = P.mean(1); w = AY if yan_ < 0 else 1
    g = k2 & (e2 == 0); KP = P[g]; KN = np.stack([KP[..., 0] * 0, np.sign(KP[..., 1]) * Y.kemer_L - KP[..., 1], Y.kemer_z - KP[..., 2]], -1); dz_ = duz(KP); KN = np.where(((np.abs(dz_[..., 0]) > .6) | (KP[:, :, 0].mean(1) < .5)[:, None])[..., None], dz_, birim(KN)); ekle('detail', KP * w, KN * w, uvk('koyu', g.sum())); g = ~k2 & (e2 == 0)
    pay = np.stack([nf[:, 0] * np.where(c[:, 1] > -1.3, 1.15, 1), nf[:, 2] * ((c[:, 2] > .66) & ~((c[:, 1] < -1.33) & (nf[:, 1] < -.25))), nf[:, 1] * 1.2 * (c[:, 2] < .93), -nf[:, 1] * np.where(c[:, 1] < -1.6, 2.2, 1.25)], 1); sc_ = pay.argmax(1)  # eğik bakan panelde doku bozulur: yüzeye en dik panel
    for i, k in enumerate(('yan', 'ust', 'on', 'arka')): s_ = g & (sc_ == i); ekle('paint', P[s_] * w, N[s_] * w, uvp(k, P[s_]))
    for i, k in ((10, 'kapak'), (11, 'halka')): s_ = e2 == i; s_.any() and ekle('paint', P[s_] * w, N[s_] * w, uvp(k, P[s_]))
    for i, k in ((1, 'g0'), (4, 'g1'), (2, 'g2' if yan_ > 0 else 'g3')): s_ = e2 == i; ekle(k, P[s_] * w, N[s_] * w, None)
# ayna: vitrindeki şekil, azaltılmış
exec(re.search(r"    c=np\.array\(\[\.895[\s\S]*?return smin\(f,[^\n]*\n", src)[0].replace('\n    ', '\n').strip())
def az(fn, h_, n_, lo=(.72, .46, .78), hi=(1.06, .80, 1.1)):
    ax = [np.arange(l, u_ + h_, h_) for l, u_ in zip(lo, hi)]; Q = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3); g_ = vdb.FloatGrid(1.); g_.copyFromArray(np.clip(fn(Q), -.05, .05).reshape([len(x) for x in ax]).astype(np.float32)); pp, qq = g_.convertToQuads(isovalue=0); me = bpy.data.meshes.new('a'); me.from_pydata((pp * h_ + [x[0] for x in ax]).tolist(), [], qq.tolist()); o = bpy.data.objects.new('a', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n_ / (2 * len(qq)); bpy.context.view_layer.update(); e_ = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; e_.calc_loop_triangles(); P = np.array([[e_.vertices[i].co for i in t.vertices] for t in e_.loop_triangles]); N = birim(BR(fn, P.reshape(-1, 3))).reshape(P.shape); return P, N
for fn, n_, prc, kr in ((af, 190, 'paint', 'govde'), (alt_, 110, 'detail', 'siyah')):
    P, N = az(fn, .006, n_)
    for w in (1, AY): ekle(prc, P * w, N * w, uvk(kr, len(P)))
an = np.linspace(0, 2 * np.pi, 14, False); y_ = c[1] - .0425; pt = np.array([[c[0] + .104 * np.sign(np.cos(t)) * abs(np.cos(t)) ** .7, y_ - .003 + .12 * -.104 * np.cos(t) * 0, c[2] + .058 * np.sign(np.sin(t)) * abs(np.sin(t)) ** .7] for t in an]); P = np.array([[pt.mean(0), pt[i], pt[(i + 1) % 14]] for i in range(14)]); N = np.tile([0., -1, 0], (14, 3, 1))
for w in (1, AY): ekle('detail', P * w, N * w, uvk('cam', 14))
# arma diskleri, arka silecek, anten, egzoz
for onde, z_, r_ in ((1, .592, .047), (0, .902, .043)):
    m_ = coz(np.array([[0, 2.2 if onde else -1.83, z_]]), 1)[0]; nr = yon(m_[None] + [1e-3, 0, 0])[0]; nr = birim(nr * [0, 1, 1]); vv = np.array([0, -nr[2] * nr[1] / max(abs(nr[1]), 1e-6) if 0 else -nr[2] * np.sign(nr[1]), abs(nr[1])]); uu = np.array([1., 0, 0]); q_ = [(np.cos(t), np.sin(t)) for t in np.linspace(0, 2 * np.pi, 16, False)]; K = lambda a_, b_, d: m_ + uu * a_ * r_ + vv * b_ * r_ + nr * d; P, U = [], []
    for (a0, b0), (a1, b1) in zip(q_, q_[1:] + q_[:1]):
        P += [(K(0, 0, .011), K(a0, b0, .009), K(a1, b1, .009)), (K(a0, b0, .009), K(a0 * 1.04, b0 * 1.04, -.006), K(a1 * 1.04, b1 * 1.04, -.006)), (K(a0, b0, .009), K(a1 * 1.04, b1 * 1.04, -.006), K(a1, b1, .009))]; X_ = lambda a_, b_: np.array([a_ * (1 if onde else -1) * .047, b_ * .047]); D = lambda a_, b_: (np.array(PN['arma'][0]) + (X_(a_, b_) + .052) * PN['arma'][1]) / R; U += [(D(0, 0), D(a0, b0), D(a1, b1)), (D(a0, b0), D(a0 * 1.02, b0 * 1.02), D(a1 * 1.02, b1 * 1.02)), (D(a0, b0), D(a1 * 1.02, b1 * 1.02), D(a1, b1))]
    P, U = np.array(P), np.array(U); N = duz(P); N[(N[:, 0] * (P.mean(1) - m_)).sum(1) < 0] *= -1; ekle('detail', P, N, U)
def cubuk(A, B_, r0, r1, n_, kr):
    A, B_ = np.array(A, float), np.array(B_, float); d = birim(B_ - A); u_ = birim(np.cross(d, [1, .1, .2])); v_ = np.cross(d, u_); H = [(u_ * np.cos(t) + v_ * np.sin(t)) for t in np.linspace(0, 2 * np.pi, n_, False)]; P, N = [], []
    for i in range(n_): a_, b_ = H[i], H[(i + 1) % n_]; P += [(A + a_ * r0, B_ + a_ * r1, B_ + b_ * r1), (A + a_ * r0, B_ + b_ * r1, A + b_ * r0), (B_, B_ + a_ * r1, B_ + b_ * r1)]; N += [(a_, a_, b_), (a_, b_, b_), (d, d, d)]
    ekle('detail', np.array(P), np.array(N), uvk(kr, len(P)))
yz_ = lambda x, z, d: (lambda q_: q_ + yon(q_ + [1e-4, 0, 0]) * d)(coz(np.array([[abs(x), -1.75, z]]), 1))[0] * (np.sign(x) or 1, 1, 1)
z1 = float(ust(np.array([0.]), np.array([-1.18]))[0]); cubuk((0, -1.18, z1 - .005), (0, -1.20, z1 + .04), .014, .006, 5, 'siyah'); cubuk((0, -1.20, z1 + .04), (0, -1.42, z1 + .33), .004, .003, 3, 'siyah'); cubuk(yz_(-.01, 1.045, .0), yz_(-.01, 1.045, .035), .022, .018, 6, 'siyah'); cubuk(yz_(-.01, 1.05, .028), yz_(.36, 1.066, .02), .010, .006, 4, 'siyah'); 
for x_ in ((.62, 1.115), (.36, 1.30), (.06, 1.366)), ((-.02, 1.368), (-.30, 1.322), (-.56, 1.175)):  # ön silecekler
    s_ = [(lambda q_: (q_ + yon(q_ + [1e-4, 0, 0]) * .009)[0] * (np.sign(a_), 1, 1))(coz(np.array([[abs(a_), l_, 1.02]]), 2)) for a_, l_ in x_]; cubuk(s_[0], s_[1], .005, .008, 4, 'siyah'); cubuk(s_[1], s_[2], .008, .009, 4, 'siyah')
cubuk((-.46, -1.60, .225), (-.46, -1.84, .215), .025, .025, 8, 'metal')
# --- teker: iki yüzü de dışa bakar (dönük kopya)
SG = 26; an = np.linspace(0, 2 * np.pi, SG, False); prof = [(0, -.020), (.066, -.021), (.12, -.016), (.183, -.012), (.199, -.006), (.206, -.010), (.232, -.001), (.262, .001), (.288, -.006), (.301, -.022), (.306, -.045), (.306, -.0925)]; pn = birim(np.array([(prof[min(i + 1, 11)][0] - prof[max(i - 1, 0)][0], -(prof[min(i + 1, 11)][1] - prof[max(i - 1, 0)][1])) for i in range(12)])); pn = np.stack([pn[:, 0], pn[:, 1]], 1); P, N, U = [], [], []  # (dış yön, yarıçap yönü)
nok = lambda i, j: np.array([prof[i][1] + .0925, prof[i][0] * np.cos(an[j % SG]), prof[i][0] * np.sin(an[j % SG])]); nor = lambda i, j: np.array([pn[i][0], pn[i][1] * np.cos(an[j % SG]), pn[i][1] * np.sin(an[j % SG])]); uvt = lambda i, j: (np.array(PN['teker'][0]) + (np.array([np.cos(an[j % SG]), np.sin(an[j % SG])]) * min(prof[i][0], .304) + .31) * 1000) / R
for j in range(SG):
    for i in range(11):
        for t in (((i, j), (i + 1, j), (i + 1, j + 1)), ((i, j), (i + 1, j + 1), (i, j + 1)))[:1 if i == 0 else 2]: P.append([nok(*k) for k in t]); N.append([nor(*k) for k in t]); U.append([uvt(*k) for k in t])
P, N, U = map(np.array, (P, N, U)); dn = np.array([-1, -1, 1]); P = np.concatenate([P, P * dn]); N = np.concatenate([N, N * dn]); U = np.concatenate([U, U]); P[..., 1] += ORTA; ekle('wheel', P, N, U)
# --- yaz
ag_ = np.concatenate([x[0] for k in ('paint', 'detail', 'g0', 'g1', 'g2', 'g3') for x in PR[k]]); o_ = ag_[np.abs(ag_[..., 0]) < 1e-9]; assert len(o_) > 100, 'orta hat yok'
parca = []
for k in ('paint', 'detail', 'g0', 'g1', 'g2', 'g3', 'wheel'):
    P, N, U = (None if x[0] is None else np.concatenate(x) for x in zip(*PR[k])); C = None
    if k in ('detail', 'wheel'): m_ = np.clip((U.mean(1) * R).astype(int), 0, R - 1); C = lin(RENK[m_[:, 1], m_[:, 0]])
    parca.append((k, P, N, U, C)); print(k, len(P), end=' | ')
D = {k: len(P) for k, P, *_ in parca}; print('\nTOPLAM kasa', sum(D.values()) - D['wheel'], '+ teker', D['wheel'], 'x4 =', sum(D.values()) + 3 * D['wheel'])
v = parca[0][1].reshape(-1, 3); uc = lambda h_, k: [h_, round(float(k(v[(np.abs(v[:, 0]) < .27) & (np.abs(v[:, 1] - h_) < .06), 2])), 3)]; print('plaka', uc(.462, np.max), uc(.545, np.min), 'sinir', v.min(0).round(3), v.max(0).round(3), 'dokuRenk', lin(hx(BOYA)).round(5).tolist())
bin_yaz(CIK + '/punto5.bin', parca, dict(f=2.07, r=-2.07, y0=.22, h=1.49, W=1.69, zA=.98, zB=.24, zC=-1.36, zD=-1.72, belt=.96, hIn=1.365, hood=.98, tail=1.03, wR=.306, wf=1.255 - ORTA, wr=-1.255 - ORTA), dict(f=uc(.462, np.max), r=uc(.545, np.min)))
if DOKU: doku_yaz(CIK + '/punto5_renk', np.dstack([RENK, 1 - .5 * MASK]), 92); doku_yaz(CIK + '/punto5_kabart', np.dstack([KAB, np.ones((R, R))]), 90); sure('yazildi')
