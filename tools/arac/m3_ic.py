# BMW M3 E92 kabini -> assets/cars/m3_ic.bin (yalniz bindigin arabada, birinci sahista gorunur; cizen lib/kokpit.js)
# "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/arac/m3_ic.py -- [bak] [hizli]
# Olculer oyunun araba ekseninde (metre): x sol (surucu +x), y yukari, z ileri. Goz (0.36, 1.14, -0.19).
# Kaynak: Wikimedia Commons "BMW E92 M3 Coupe Dashboard / Interior", "M-Double Clutch Transmission", "BMW 320d Coupe (E92) Interieur".
# Arka koltuk, tavan ve direkler oyunun kendi kabininden (is/m3ic/eski.json, atolyeden alinir). Isik, gercek kasanin camlarindan giren gokle koselere pisirilir.
import bpy, bmesh, sys, os, json, struct, math; import numpy as np; from mathutils import Vector, Matrix, Euler
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); IS = os.path.join(KOK, 'tools/arac/is/m3ic'); ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
bpy.ops.wm.read_factory_settings(use_empty=True)
pi = math.pi; sin, cos = math.sin, math.cos
def lin(h): h = h.lstrip('#'); return [((v / 255 + .055) / 1.055) ** 2.4 if v > 10 else v / 255 / 12.92 for v in (int(h[i:i + 2], 16) for i in (0, 2, 4))]
# ad: (renk, puruz, metal)
MT = {'deri': ('#37373a', .52, 0), 'ust': ('#3c3c40', .74, 0), 'alt': ('#303033', .78, 0), 'plastik': ('#2b2b2e', .5, 0), 'piyano': ('#0a0a0b', .12, 0), 'alu': ('#b9bdc2', .36, 1), 'krom': ('#c9ccd0', .16, 1), 'mat': ('#1a1a1c', .8, 0),
      'hali': ('#252528', .93, 0), 'dikis': ('#5a5b5f', .8, 0), 'cam': ('#050608', .08, 0), 'ayna': ('#c4ccd4', .04, 1), 'kumas': ('#5c5c61', .92, 0), 'pedal': ('#2a2a2c', .7, 0), 'ibre': ('#ff2a12', .4, 0), 'beyaz': ('#ffffff', .5, 0), 'kirmizi': ('#c4161c', .5, 0), 'gob': ('#242427', .35, 0)}
# doku yerleri (1024'luk tuval, lib/kokpit.js ayni tabloyu dosya basligindan okur): [x, y, en, boy]
AT = {'hiz': [0, 0, 384, 384], 'devir': [384, 0, 384, 384], 'uyari': [768, 0, 256, 160], 'logo': [768, 160, 128, 128], 'mrozet': [896, 160, 128, 64], 'start': [768, 288, 96, 96], 'vites': [864, 288, 96, 96], 'klima': [0, 384, 512, 128], 'radyo': [512, 384, 512, 152], 'sira': [0, 512, 512, 56],
      'solk': [0, 568, 128, 104], 'sagk': [128, 568, 128, 104], 'far': [256, 568, 144, 104], 'cam4': [400, 568, 112, 104], 'tehlike': [512, 536, 176, 120], 'knob': [688, 536, 112, 112], 'hoparlor': [800, 536, 224, 224], 'dikism': [0, 672, 512, 16], 'dikisk': [0, 688, 512, 16], 'yazi': [512, 656, 192, 48], 'izgara': [0, 704, 512, 64]}
PARCA = {}
def V(p): return Vector((p[0], -p[2], p[1]))  # oyun -> blender
class Ag:
    def __init__(s, ad): s.ad = ad; s.v = []; s.f = []; s.m = []; s.uv = []; PARCA[ad] = s
    def ekle(s, v, f, mat, uv=None, bak=None):
        """bak: yuzler bu noktaya baksin (acik yuzeyler)"""
        o = len(s.v); s.v += [tuple(map(float, p)) for p in v]
        for i, q in enumerate(f):
            if bak is not None:
                P = [Vector(v[k]) for k in q]; n = (P[1] - P[0]).cross(P[2] - P[0]) if len(q) == 3 else (P[2] - P[0]).cross(P[3] - P[1])
                if n.dot(Vector(bak) - P[0]) < 0: q = q[::-1]; ters = True
                else: ters = False
            else: ters = False
            s.f.append([o + k for k in q]); s.m.append(mat if isinstance(mat, str) else mat[i]); u = None if uv is None else uv[i]; s.uv.append(u[::-1] if u and ters else u)
def kapali(v, f, mat, S, bev=0, seg=2, M=None, aci=.6):
    """kapali govde: disa bakan normal, istege bagli pah"""
    bm = bmesh.new(); W = [bm.verts.new(p) for p in v]
    for q in f:
        try: bm.faces.new([W[k] for k in q])
        except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > aci], offset=bev, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    if M is not None: bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    bm.verts.index_update(); S.ekle([v.co[:] for v in bm.verts], [[v.index for v in q.verts] for q in bm.faces], mat); bm.free()
def yer(x, y, z, rx=0, ry=0, rz=0): return Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4()
def kutu(S, mat, o, b, rot=(0, 0, 0), bev=.003, seg=2, M=None, kis=None):
    """kis: ust yuzun (y+) kuculme orani [x, z]"""
    x, y, z = b[0] / 2, b[1] / 2, b[2] / 2; kx, kz = kis or (1, 1); v = [(sx * x * (kx if sy > 0 else 1), sy * y, sz * z * (kz if sy > 0 else 1)) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    N = yer(*o, *rot); kapali(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, S, min(bev, min(b) * .45), seg, M @ N if M is not None else N)
def torna(S, mat, pr, n=24, M=Matrix(), kapa=True):
    """pr: [(yaricap, z)] eksen z"""
    v = [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), h) for r, h in pr for i in range(n)]; f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(pr) - 1) for i in range(n)]
    if kapa: f += [tuple(range(n))[::-1], tuple(range((len(pr) - 1) * n, len(pr) * n))]
    kapali(v, f, mat, S, 0, 0, M)
def boru(S, mat, yol, r, n=12, kapali_=False, bas=None, uc=True):
    """yol boyunca boru; r sayi ya da fonksiyon(i) -> (en, boy). bas: kesit yukarisi"""
    P = [Vector(p) for p in yol]; m = len(P); v = []; ust = Vector(bas or (0, 1, 0))
    for i, p in enumerate(P):
        t = ((P[(i + 1) % m] - P[i - 1]) if kapali_ or 0 < i < m - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2])).normalized(); a = t.cross(ust).normalized(); b = a.cross(t).normalized(); q = r(i) if callable(r) else (r, r)
        v += [tuple(p + a * (q[0] * cos(2 * pi * k / n)) + b * (q[1] * sin(2 * pi * k / n))) for k in range(n)]
    f = [(i * n + k, i * n + (k + 1) % n, ((i + 1) % m) * n + (k + 1) % n, ((i + 1) % m) * n + k) for i in range(m if kapali_ else m - 1) for k in range(n)]
    if not kapali_ and uc: f += [tuple(range(n)), tuple(range((m - 1) * n, m * n))[::-1]]
    kapali(v, f, mat, S)
def yuzey(S, mat, R, bak, dongu=False):
    """R: satirlar (ayni sayida nokta). Acik yuzey, bak noktasina doner. mat: yazi ya da f(i, j)"""
    n = len(R[0]); v = [p for r in R for p in r]; f, m = [], []
    for i in range(len(R) - 1):
        for j in range(n if dongu else n - 1): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)); m.append(mat if isinstance(mat, str) else mat(i, j))
    S.ekle(v, f, m, bak=bak)
def uvk(ad, u, w): x, y, a, b = AT[ad]; return (min(.9985, (x + u * a) / 1024), (y + w * b) / 1024)
def etiket(S, ad, o, en, boy, rot=(0, 0, 0), M=None, mat='beyaz', nx=1, kose=0):
    """atlas parcasi: -z'ye (surucuye) bakan dortgen; u soldan saga (+x -> -x), w yukaridan asagi. kose > 0: yuvarlak (disk)"""
    N = yer(*o, *rot); N = M @ N if M is not None else N
    if kose: P = [(0, 0)] + [(cos(2 * pi * i / kose) / 2, sin(2 * pi * i / kose) / 2) for i in range(kose)]; F = [(0, i + 1, (i + 1) % kose + 1) for i in range(kose)]
    else: P = [(i / nx - .5, j - .5) for j in (0, 1) for i in range(nx + 1)]; F = [(i, i + 1, i + nx + 2, i + nx + 1) for i in range(nx)]
    v = [tuple(N @ Vector((-a * en, b * boy, 0))) for a, b in P]; uv = [[uvk(ad, P[k][0] + .5, .5 - P[k][1]) for k in q] for q in F]; goz = N @ Vector((0, 0, -1)); S.ekle(v, F, mat, uv, bak=tuple(N.translation + (goz - N.translation) * 50))
def serit(S, ad, yol, en, yon, adim=.055, ofs=.0008):
    """yol boyunca dikis seridi; yon(i) serit yuzunun normali"""
    P = [Vector(p) for p in yol]; L = [0]
    for i in range(1, len(P)): L.append(L[-1] + (P[i] - P[i - 1]).length)
    v, f, uv = [], [], []
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); n = Vector(yon(i)).normalized(); a = t.cross(n).normalized() * en / 2; v += [tuple(p + n * ofs - a), tuple(p + n * ofs + a)]
    for i in range(len(P) - 1): u0 = (L[i] / adim) % 1; u1 = u0 + (L[i + 1] - L[i]) / adim; u0, u1 = (u0, u1) if u1 <= 1 else (0, min(1, u1 - u0)); f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)); uv.append([uvk(ad, u0, 0), uvk(ad, u0, 1), uvk(ad, u1, 1), uvk(ad, u1, 0)])
    n = Vector(yon(len(P) // 2)); S.ekle(v, f, 'beyaz', uv, bak=tuple(P[len(P) // 2] + n * 20))
def ara(T, x):
    """T: [(x, a, b..)] arasinda yumusak gecis"""
    for i in range(len(T) - 1):
        if x <= T[i + 1][0] or i == len(T) - 2: t = max(0, min(1, (x - T[i][0]) / (T[i + 1][0] - T[i][0]))); t = t * t * (3 - 2 * t); return [a + (b - a) * t for a, b in zip(T[i][1:], T[i + 1][1:])]
def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)

GOZ = (.36, 1.14, -.19); K = Ag('kabin'); D = Ag('dir'); I = Ag('ibre'); GX, SX = .36, -.012
# ---------- TORPIDO: iki siperli tek yuzey (gosterge ve ekran), alti serit ----------
def tepe(x, c, w, p=3.4): return max(0, 1 - (abs(x - c) / w) ** p) ** .62
def torpido():
    X = sorted(set([round(-.742 + i * .02, 4) for i in range(75)] + [round(c + s * w * k, 4) for c, w in ((GX, .2), (SX, .172)) for s in (-1, 1) for k in (.8, .9, .95, .98, 1)])); X = [x for x in X if abs(x) <= .742]; R = []; IC = []
    for x in X:
        g, e = tepe(x, GX, .2), tepe(x, SX, .172); h = max(g, e); yl = .872 + .128 * g + (.108 * e if e > g else 0) if h else .872; yl = .872 + max(.128 * g, .108 * e); ken = 1 - .5 * max(0, (abs(x) - .5) / .25) ** 2 * .08; zl = .402 + .02 * (abs(x) / .74) ** 2 - .012 * h; de = .006 + .108 * min(1, h * 1.7); yb = .838 - .012 * g
        z0 = .80 + (.0 if abs(x) < .6 else -.10 * ((abs(x) - .6) / .142) ** 2); L = [(z0 + .022, .914 * ken), (z0, .889 * ken)]
        for t in (.12, .28, .44, .58, .7, .8, .88, .94): z = z0 + (zl + .012 - z0) * t; L.append((z, .889 * ken + (yl - .889 * ken) * sm(.12, .82, t) + .006 * sin(pi * t)))
        for a in range(0, 181, 30): L.append((zl + .012 - .012 * sin(a * pi / 180), yl - .012 + .012 * cos(a * pi / 180)))
        yi = yl - .024; ub = L[-1][0]
        L += [(ub + de * .35, yi - .001), (ub + de * .75, yi - .003), (ub + de, yi - .006)]; n0 = len(L)
        ya = L[-1][1]; z2 = ub + de
        for t in (.25, .5, .75, 1): L.append((z2 - .046 * t * min(1, h * 1.7), ya + (yb - ya) * t))
        L.append((.398, yb - .003)); L.append((.396, yb - .008)); R.append([(x, y, z) for z, y in L])
    def mat(i, j): return 'ust' if j < 16 else 'mat'
    yuzey(K, mat, R, (0, 1.35, -.3)); return X, R
torpido()
# siper dudagi dikisi
for c, w in ((GX, .196), (SX, .168)): Y = [(c - w + 2 * w * i / 28) for i in range(29)]; serit(K, 'dikisk', [(x, .872 + (.128 if c == GX else .108) * tepe(x, c, w / .98) + .0012, .428 + .02 * (abs(x) / .74) ** 2) for x in Y], .007, lambda i: (0, 1, -.15))
# ---------- GOSTERGE ----------
EG = .33; Mg = yer(GX, .902, .466, EG)  # yuz: yerel -z surucuye; ust geriye yatik
kutu(K, 'piyano', (0, .034, .012), (.13, .07, .006), M=Mg, bev=.002); etiket(K, 'uyari', (0, .034, .0085), .096, .06, M=Mg); kutu(K, 'plastik', (0, -.004, .018), (.31, .13, .006), M=Mg, bev=.004)
for s, ad in ((1, 'hiz'), (-1, 'devir')):
    N = Mg @ Matrix.Translation((s * .0865, 0, 0)); etiket(K, ad, (0, 0, .002), .138, .138, M=N, kose=48)
    torna(K, 'alu', [(.0668, .004), (.0665, -.006), (.0685, -.0105), (.0715, -.0095), (.0735, -.004), (.0742, .006)], 56, N, kapa=False)
    torna(K, 'gob', [(.0105, .001), (.0103, -.0062), (.0088, -.0078), (.0001, -.0082)], 24, N @ Matrix.Translation((0, 0, 0)), kapa=False); torna(K, 'gob', [(.0078, .001), (.0076, -.0045), (.0062, -.0057), (.0001, -.006)], 20, N @ Matrix.Translation((0, -.0262, 0)), kapa=False)
kutu(K, 'cam', (0, -.022, .003), (.039, .029, .003), M=Mg, bev=.001); kutu(K, 'cam', (0, -.053, .003), (.058, .028, .003), M=Mg, bev=.001)
# ibreler (yerel: +y ucu, donme merkezi baslangicta)
def ibre(L, w, kuy): return [(-w, -kuy, -.0036), (w, -kuy, -.0036), (w * .35, L, -.0028), (-w * .35, L, -.0028)]
I.ekle(ibre(.052, .0021, .010), [(0, 1, 2, 3)], 'ibre', bak=(0, 0, -9))
# ---------- ORTA EKRAN ----------
EE = .22; Me = yer(SX, .890, .466, EE); kutu(K, 'alu', (0, 0, .006), (.242, .094, .006), M=Me, bev=.002); kutu(K, 'cam', (0, 0, .002), (.232, .086, .004), M=Me, bev=.002)
# ---------- SERIT: aluminyum, orta izgaralar, start ----------
def serit_govde(x0, x1, mat, n):
    R = []
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; e = .02 * (abs(x) / .74) ** 2; R.append([(x, .832, .41 + e), (x, .829, .399 + e), (x, .823, .3925 + e), (x, .79, .387 + e), (x, .75, .388 + e), (x, .7445, .392 + e), (x, .742, .402 + e)])
    yuzey(K, mat, R, (0, 1.0, -.6))
serit_govde(-.742, .182, 'alu', 40); serit_govde(.182, .538, 'plastik', 14); serit_govde(.538, .742, 'alu', 10)
def izgara(o, en, boy, rot, n=5, dik=0):
    M = yer(*o, *rot); kutu(K, 'plastik', (0, 0, .008), (en, boy, .012), M=M, bev=.004); kutu(K, 'mat', (0, 0, .0015), (en - .012, boy - .01, .002), M=M, bev=0)
    for i in range(n): kutu(K, 'plastik', (0, (i / (n - 1) - .5) * (boy - .02), -.003), (en - .012, .0032, .012), (.35, 0, 0), M=M, bev=.0008, seg=1)
    kutu(K, 'krom', (0, 0, -.0105), (.026, .0032, .003), M=M, bev=.001); kutu(K, 'plastik', (0, 0, -.008), (.03, .009, .006), M=M, bev=.002)
    for k in range(1, 4): kutu(K, 'mat', ((k / 4 - .5) * (en - .012), 0, .001), (.0016, boy - .012, .008), M=M, bev=0)
kutu(K, 'plastik', (SX, .789, .388), (.342, .072, .012), (-.02, 0, 0), bev=.005)
for s in (-1, 1): izgara((SX + s * .099, .789, .383), .118, .06, (-.02, 0, 0)); kutu(K, 'plastik', (SX + s * .1655, .789, .381), (.009, .04, .01), bev=.003)
etiket(K, 'tehlike', (SX, .789, .3812), .068, .058, (-.02, 0, 0))
torna(K, 'krom', [(.0205, .012), (.0205, -.001), (.0188, -.003), (.0172, -.001)], 32, yer(.186, .792, .3835), kapa=False); kutu(K, 'plastik', (.19, .789, .394), (.05, .084, .012), bev=.006); etiket(K, 'start', (.186, .792, .3818), .035, .035, kose=32)
izgara((.655, .789, .3945), .135, .058, (-.02, -.09, 0)); izgara((-.655, .789, .3945), .135, .058, (-.02, .09, 0))
# ---------- ALT TORPIDO ----------
def alt(x0, x1, n, mat='alt', cik=0):
    R = []
    for i in range(n + 1): x = x0 + (x1 - x0) * i / n; e = .02 * (abs(x) / .74) ** 2; R.append([(x, .744, .404 + e), (x, .737, .396 + e - cik), (x, .69, .394 + e - cik), (x, .62, .404 + e - cik), (x, .56, .424 + e - cik), (x, .50, .462 + e - cik), (x, .455, .54 + e), (x, .43, .66)])
    yuzey(K, mat, R, (0, .9, -.8))
alt(-.742, -.205, 16); alt(.185, .742, 16); kutu(K, 'plastik', (-.46, .706, .392), (.45, .05, .01), (-.02, .012, 0), bev=.004); kutu(K, 'krom', (-.46, .707, .3855), (.05, .0045, .003), bev=.0015)
kutu(K, 'alt', (-.47, .60, .405), (.49, .12, .025), (.18, .012, 0), bev=.012, seg=3); kutu(K, 'plastik', (-.33, .632, .388), (.09, .02, .01), (.18, 0, 0), bev=.004)
kutu(K, 'plastik', (.65, .694, .398), (.15, .078, .014), (-.02, -.06, 0), bev=.006); etiket(K, 'far', (.65, .694, .3905), .104, .075, (-.02, -.06, 0)); torna(K, 'plastik', [(.0165, 0), (.016, -.012), (.013, -.0145), (.0001, -.0145)], 24, yer(.662, .694, .391), kapa=False)
kutu(K, 'alt', (.36, .655, .40), (.30, .14, .05), (.25, 0, 0), bev=.02, seg=3)  # diz yastigi
# ---------- ORTA YIGIN + KONSOL ----------
def yigin():
    R = []
    for y, z, w in ((.744, .392, .196), (.738, .384, .195), (.70, .3825, .192), (.60, .385, .184), (.54, .388, .176), (.518, .384, .17), (.508, .36, .165), (.503, .30, .152)): R.append([(-w - .012, y, z + .05), (-w - .004, y, z + .01), (-w, y, z + .002), (-w + .006, y, z), (w - .018, y, z), (w - .012, y, z + .002), (w - .008, y, z + .01), (w, y, z + .05)])
    yuzey(K, 'plastik', R, (0, 1.0, -1.0))
yigin()
kutu(K, 'plastik', (SX, .693, .3795), (.33, .083, .006), (-.03, 0, 0), bev=.003); etiket(K, 'klima', (SX, .693, .3757), .322, .078, (-.03, 0, 0))
for s in (-1, 1): N = yer(SX + s * .0875, .697, .3755, -.03); torna(K, 'alu', [(.0275, .002), (.027, -.004), (.0245, -.0075), (.0228, -.0075)], 36, N, kapa=False); torna(K, 'plastik', [(.0228, -.0055), (.022, -.0165), (.0195, -.0185), (.0001, -.0185)], 30, N, kapa=False)
kutu(K, 'plastik', (SX, .605, .381), (.322, .084, .006), (.0, 0, 0), bev=.003); etiket(K, 'radyo', (SX, .605, .3772), .314, .082); etiket(K, 'sira', (SX, .546, .3825), .22, .026, (.1, 0, 0))
def konsol():
    # ust plaka (aluminyum cerceve), yanlar deri
    T = [(.375, .506, .158), (.30, .500, .146), (.20, .492, .132), (.10, .486, .122), (.0, .482, .115), (-.10, .480, .112), (-.22, .478, .110)]; R = []
    for z, y, w in T: R.append([(-w - .02, .20, z), (-w - .014, y - .07, z), (-w - .006, y - .012, z), (-w, y - .002, z), (-w + .006, y, z), (-w + .03, y, z), (0, y + .0015, z), (w - .03, y, z), (w - .006, y, z), (w, y - .002, z), (w + .006, y - .012, z), (w + .014, y - .07, z), (w + .02, .20, z)])
    yuzey(K, lambda i, j: 'alu' if 3 <= j <= 8 else 'alt', R, (0, 1.3, .1))
    serit(K, 'dikisk', [(w + .0085, y - .024, z) for z, y, w in T], .007, lambda i: (1, .35, 0)); serit(K, 'dikisk', [(-w - .0085, y - .024, z) for z, y, w in T], .007, lambda i: (-1, .35, 0))
konsol()
kutu(K, 'plastik', (0, .5035, .335), (.2, .012, .066), (-.075, 0, 0), bev=.005); kutu(K, 'krom', (0, .5105, .335), (.055, .003, .005), (-.075, 0, 0), bev=.001)  # kul tablasi kapagi
# vites: cerceve, koruk, M-DCT topuzu
Z0, Y0 = .195, .492
def halka(a, b, y, z, n=28, p=2.6): return [(math.copysign(abs(cos(t)) ** (2 / p), cos(t)) * a, y, z + math.copysign(abs(sin(t)) ** (2 / p), sin(t)) * b) for t in (2 * pi * i / n for i in range(n))]
yuzey(K, lambda i, j: 'krom' if i == 0 else 'deri', [halka(.072, .074, Y0 + .001, Z0), halka(.069, .071, Y0 + .005, Z0)] + [[(x * (1 + .05 * sin(5 * i + k)), y, z) for i, (x, y, z) in enumerate(halka(.066 - .046 * t ** .8, .068 - .047 * t ** .8, Y0 + .005 + .052 * t, Z0 - .006 * t))] for k, t in ((0, .0), (1, .25), (2, .5), (3, .75), (4, 1.0))], (0, 1.3, .1), dongu=True)
Mv = yer(0, .548, .188, -.16)
def topuz():
    H = [(-.010, .012, .013), (0, .0155, .0165), (.02, .0195, .021), (.045, .0245, .0265), (.066, .0262, .0285), (.080, .0245, .0265), (.0895, .0185, .020), (.0935, .009, .010), (.0945, .0001, .0001)]; R = [[tuple(Mv @ Vector(p)) for p in halka(a, b, y, -.004 * max(0, y / .09), 26, 2.3)] for y, a, b in H]
    yuzey(K, lambda i, j: 'alu' if sin(2 * pi * (j + .5) / 26) < .55 else 'deri', R, tuple(Mv @ Vector((0, 5, -5))), dongu=True)
    for i in range(len(K.f) - 26 * 8, len(K.f)):  # disari baksin
        P = [Vector(K.v[k]) for k in K.f[i]]; c = sum(P, Vector()) / len(P); e = Mv @ Vector((0, .05, 0)); n = (P[2] - P[0]).cross(P[-1] - P[1])
        if n.dot(c - e) < 0: K.f[i] = K.f[i][::-1]
topuz(); etiket(K, 'vites', (0, .066, -.0315), .036, .042, (.42, 0, 0), M=Mv, kose=28)
# iDrive topuzu, dugmeler, el freni, kolcak
torna(K, 'krom', [(.030, .0), (.030, -.004), (.0275, -.006)], 36, yer(-.035, .483, .045, pi / 2), kapa=False); torna(K, 'alu', [(.0262, 0), (.0262, -.016), (.0245, -.0205), (.0215, -.0225)], 36, yer(-.035, .483, .045, pi / 2), kapa=False); etiket(K, 'knob', (-.035, .5058, .045), .0435, .0435, (pi / 2, 0, 0), kose=30)
kutu(K, 'plastik', (-.035, .485, .088), (.036, .006, .014), bev=.002); kutu(K, 'plastik', (.035, .486, .085), (.05, .007, .032), bev=.002); etiket(K, 'yazi', (.035, .4902, .085), .046, .024, (pi / 2, 0, 0))
boru(K, 'deri', [(.052, .485, .035), (.052, .502, .0), (.052, .512, -.05), (.052, .518, -.12), (.052, .52, -.155)], lambda i: ((.021, .016), (.017, .015), (.0145, .0155), (.0155, .0165), (.013, .0135))[i], 14); torna(K, 'krom', [(.008, .0), (.008, -.012), (.0001, -.013)], 16, yer(.052, .52, -.152), kapa=False)
kutu(K, 'deri', (0, .555, -.36), (.2, .05, .30), (.02, 0, 0), bev=.02, seg=4); kutu(K, 'alt', (0, .49, -.37), (.215, .09, .32), bev=.012); serit(K, 'dikisk', [(-.082, .5802, -.24 - .24 * i / 8) for i in range(9)], .007, lambda i: (0, 1, 0)); serit(K, 'dikisk', [(.082, .5802, -.24 - .24 * i / 8) for i in range(9)], .007, lambda i: (0, 1, 0))
# ---------- KAPILAR ----------
def kapi(s):
    Z = [.76, .72, .66, .58, .48, .36, .22, .08, -.08, -.24, -.36, -.44, -.495]; R = []
    for z in Z:
        on = sm(.40, .76, z); ko = sm(-.50, -.30, z) * (1 - sm(.18, .46, z)); xu = .752 - .012 * on; kol = .078 * ko
        L = [(.80, .884), (xu + .012, .8895), (xu - .002, .884), (xu - .008, .872), (xu + .002, .845), (xu + .006, .815), (xu + .004, .812), (xu + .002, .768), (xu + .006, .764), (xu + .012, .72), (xu + .012 - kol * .12, .662), (xu + .006 - kol * .8, .656), (xu + .004 - kol, .643), (xu + .004 - kol, .612), (xu + .010 - kol * .7, .598), (xu + .022, .575), (xu + .024, .46), (xu + .012, .40), (xu + .010, .30), (xu + .03, .235)]
        R.append([(s * x, y, z) for x, y in L])
    def mat(i, j): return 'ust' if j < 5 else 'alu' if 6 <= j < 8 else 'deri' if j < 14 else 'alt'
    yuzey(K, mat, R, (0, .75, .1))
    serit(K, 'dikisk', [(s * (.7435 - .012 * sm(.4, .76, z)), .879, z) for z in Z[1:]], .007, lambda i: (-s, .8, 0))
    # tutamak kolu, kapi acma, cam dugmeleri, hoparlor
    boru(K, 'deri', [(s * .748, .80, .30), (s * .715, .775, .315), (s * .700, .735, .30), (s * .694, .69, .262), (s * .690, .655, .22)], lambda i: ((.012, .016), (.0135, .018), (.0135, .018), (.0135, .018), (.012, .016))[i], 12, bas=(0, 0, 1))
    kutu(K, 'plastik', (s * .7535, .79, .42), (.008, .034, .115), bev=.003); boru(K, 'krom', [(s * .748, .792, .465), (s * .737, .792, .455), (s * .735, .791, .42), (s * .739, .789, .385)], lambda i: ((.003, .007),) * 4 and (.003, .007), 10)
    kutu(K, 'plastik', (s * .715, .6585, .06), (.056, .010, .125), (0, 0, s * .05), bev=.003)
    if s > 0: etiket(K, 'cam4', (0, 0, 0), .110, .050, M=yer(s * .714, .6652, .06, pi / 2) @ Matrix.Rotation(pi / 2, 4, 'Z'))
    N = yer(s * .7615, .70, .575, 0, s * pi / 2); torna(K, 'alu', [(.056, .004), (.0555, -.004), (.052, -.006), (.0495, -.003)], 36, N, kapa=False); etiket(K, 'hoparlor', (0, 0, -.002), .1, .1, M=N, kose=36)
    N = yer(s * .7615, .37, .56, 0, s * pi / 2); torna(K, 'plastik', [(.088, .004), (.087, -.006), (.082, -.008), (.079, -.004)], 36, N, kapa=False); etiket(K, 'hoparlor', (0, 0, -.003), .158, .158, M=N, kose=36)
    # kolon ici: on cam direginin dibi, ayna ucgeni
    K.ekle([(s * .752, .888, .76), (s * .748, .889, .50), (s * .742, 1.0, .50), (s * .752, .92, .74)], [(0, 1, 2, 3)], 'plastik', bak=(0, .95, .2))
for s in (1, -1): kapi(s)
# ---------- KOLTUKLAR ----------
def koltuk(cx):
    R = []; U = [-1, -.97, -.86, -.72, -.6, -.5, -.42, -.25, 0, .25, .42, .5, .6, .72, .86, .97, 1]
    for z, y, w, yan in ((.285, .385, .235, .0), (.292, .425, .24, .01), (.27, .452, .245, .022), (.20, .458, .25, .034), (.08, .450, .255, .046), (-.05, .438, .26, .056), (-.16, .432, .26, .06), (-.24, .44, .255, .06)):
        R.append([(cx + u * w, y + (yan * sm(.42, .74, abs(u)) * (1 - .9 * sm(.84, 1, abs(u))) - (.09 if abs(u) == 1 else .02 if abs(u) == .97 else 0) - .004 * (1 if abs(abs(u) - .42) < .01 else 0)), z) for u in U])
    yuzey(K, lambda i, j: 'deri', R, (cx, 2, .1))
    R = []
    for y, z, w, yan in ((.42, -.235, .235, .05), (.50, -.262, .25, .072), (.62, -.292, .262, .078), (.74, -.325, .258, .072), (.85, -.358, .235, .055), (.93, -.385, .20, .03), (.975, -.408, .165, .008), (.985, -.44, .15, 0)):
        R.append([(cx + u * w, y, z + yan * sm(.42, .74, abs(u)) * (1 - .8 * sm(.84, 1, abs(u))) - (.09 if abs(u) == 1 else .02 if abs(u) == .97 else 0) - .004 * (1 if abs(abs(u) - .42) < .01 else 0)) for u in U])
    yuzey(K, 'deri', R, (cx, .8, 2)); R = [[(p[0], p[1], p[2] - .0) for p in (r[0], r[-1])] for r in R]; yuzey(K, 'alt', [[a, (a[0], a[1], a[2] - .05), (b[0], b[1], b[2] - .05), b] for a, b in R], (cx, .8, -3))
    for u in (-.42, .42): serit(K, 'dikisk', [(cx + u * .245, y + .0005, z) for z, y in ((.262, .452), (.20, .455), (.08, .447), (-.05, .435), (-.16, .43))], .008, lambda i: (0, 1, .05)); serit(K, 'dikisk', [(cx + u * w, y, z + .001) for y, z, w in ((.50, -.262, .25), (.62, -.292, .262), (.74, -.325, .258), (.85, -.358, .235), (.93, -.385, .20))], .008, lambda i: (0, .25, 1))
    kutu(K, 'deri', (cx, 1.075, -.425), (.25, .16, .085), (-.12, 0, 0), bev=.035, seg=4)
    for s in (-1, 1): boru(K, 'krom', [(cx + s * .06, .97, -.43), (cx + s * .06, 1.02, -.43)], .006, 8)
    kutu(K, 'alt', (cx, .33, .02), (.46, .14, .50), bev=.03); kutu(K, 'plastik', (cx - math.copysign(.262, cx), .455, -.17), (.03, .07, .045), bev=.006); kutu(K, 'kirmizi', (cx - math.copysign(.262, cx), .492, -.17), (.02, .006, .03), bev=.002)
for c in (.36, -.36): koltuk(c)
# ---------- PEDAL, ZEMIN, AYNA ----------
for x, w, h, z in ((.255, .055, .17, .66), (.375, .085, .062, .645)): kutu(K, 'pedal', (x, .31, z), (w, h, .014), (.55, 0, 0), bev=.005); [kutu(K, 'krom', (x, .31 + (i - 1.5) * h * .2, z - .008 - (i - 1.5) * h * .2 * -.55), (w * .7, .004, .003), (.55, 0, 0), bev=.001) for i in range(4)]
kutu(K, 'pedal', (.62, .32, .66), (.07, .2, .014), (.6, 0, 0), bev=.005); boru(K, 'plastik', [(.375, .33, .66), (.375, .45, .72)], .008, 8)
yuzey(K, 'hali', [[(x, .215, z) for x in (-.79, -.45, -.15, .15, .45, .79)] for z in (-.5, -.1, .2, .4, .55)] + [[(x, .23, .64) for x in (-.79, -.45, -.15, .15, .45, .79)], [(x, .32, .73) for x in (-.79, -.45, -.15, .15, .45, .79)], [(x, .5, .76) for x in (-.79, -.45, -.15, .15, .45, .79)]], (0, 3, -.5))
# A diregi kaplamasi: on cam ile yan cam arasinda, iceri hafif bombeli
for s in (1, -1):
    R = []
    for i in range(9):
        t = i / 8; a = Vector((.668 - .118 * t, .893 + .345 * t, .715 - .54 * t)); b = Vector((.748 - .158 * t, .893 + .345 * t, .43 - .345 * t)); o = Vector((-.55, -.1, -.5)).normalized() * .018; R.append([(s * p.x, p.y, p.z) for p in (a.lerp(b, k) + o * sin(pi * k) ** .6 for k in (0, .06, .2, .4, .6, .8, .94, 1))])
    yuzey(K, 'kumas', R, (0, 1.0, -.2))
Ma = yer(0, 1.168, .13, -.06, .34)
def ayna():
    v = lambda k, z: [tuple(Ma @ Vector((math.copysign(abs(cos(t)) ** .55, cos(t)) * .122 * k, math.copysign(abs(sin(t)) ** .55, sin(t)) * .034 * (k if k > .9 else k) + .004 * cos(t) ** 2, z))) for t in (2 * pi * i / 40 for i in range(40))]
    yuzey(K, lambda i, j: 'plastik', [v(.93, -.004), v(1, -.006), v(1.03, 0), v(1.0, .016), v(.7, .028)], tuple(Ma @ Vector((0, 0, -9))), dongu=True); w = v(.935, -.0045); K.ekle(w, [tuple(range(40))], 'ayna', bak=tuple(Ma @ Vector((0, 0, -9)))); boru(K, 'plastik', [tuple(Ma @ Vector((0, 0, .02))), (0, 1.205, .165), (0, 1.232, .175)], .009, 10)
ayna()
# sinyal ve silecek kollari, direksiyon mili (sabit)
DM = yer(GX, .866, .262, .40)  # direksiyon: yerel -z surucuye, +y halkanin ustu
for s in (1, -1): boru(K, 'plastik', [tuple(DM @ Vector((s * .03, .005, .075))), tuple(DM @ Vector((s * .10, .012, .07))), tuple(DM @ Vector((s * .155, .018, .062))), tuple(DM @ Vector((s * .185, .02, .058)))], lambda i: ((.009, .009), (.008, .007), (.0105, .008), (.007, .006))[i], 12)
boru(K, 'plastik', [tuple(DM @ Vector((0, 0, .035))), tuple(DM @ Vector((0, 0, .1))), tuple(DM @ Vector((0, 0, .2)))], lambda i: ((.056, .05), (.062, .055), (.066, .06))[i], 24)
# ---------- DIREKSIYON (yerel eksen: merkez gobek, -z surucu, +y ust, +x surucunun solu) ----------
RW = .172
def simit():
    n, m = 96, 16; v = []
    for i in range(n):
        a = 2 * pi * i / n; d = math.degrees(a) % 360; bas = max(math.exp(-((d - q + 180) % 360 - 180) ** 2 / 160) for q in (30, 150)); r = .0178 + .0022 * bas; e = 1.0 + .10 * (1 if 200 < d < 340 else 0) * 0
        for k in range(m): b = 2 * pi * k / m; q = RW + cos(b) * r * 1.0; v.append((q * cos(a), q * sin(a), sin(b) * r * 1.12))
    f = [(i * m + k, i * m + (k + 1) % m, ((i + 1) % n) * m + (k + 1) % m, ((i + 1) % n) * m + k) for i in range(n) for k in range(m)]; kapali(v, f, 'deri', D)
simit()
for a0 in (12, 100, 192, 235): pass
a = [radians for radians in np.linspace(0, 2 * pi, 85)]; serit(D, 'dikism', [((RW - .0172) * cos(t), (RW - .0172) * sin(t), -.0048) for t in a], .0085, lambda i: (-cos(a[i]), -sin(a[i]), -.75))
for t in (35, 145, 212, 328):  # deri birlesme cizgileri
    t = math.radians(t); boru(D, 'mat', [(cos(t) * (RW + .0186 * cos(b)), sin(t) * (RW + .0186 * cos(b)), .0208 * sin(b)) for b in np.linspace(0, 2 * pi, 20)[:-1]], .0011, 5, kapali_=True, bas=(-sin(t), cos(t), 0))
# govde: yan kollardan asagi V gibi daralan tek parca (E92 fotografindan olculdu), kenarini gumus cita izler
VA = [(0, -.166), (.036, -.166), (.043, -.146), (.054, -.121), (.069, -.099), (.086, -.081), (.106, -.066), (.127, -.054), (.145, -.046), (.168, -.040)]; VU = [(0, .052), (.05, .052), (.085, .046), (.115, .041), (.168, .036)]
def cizgi(T, x): x = abs(x); return float(np.interp(x, [p[0] for p in T], [p[1] for p in T]))
def govde():
    X = sorted({s * x for s in (-1, 1) for x in [0, .012, .024, .032, .036, .0385, .041, .045, .05, .055, .061, .068, .076, .085, .095, .106, .118, .13, .142, .155, .168]}); R = []
    for x in X:
        a, u = cizgi(VA, x), cizgi(VU, x); z = lambda k: -.0075 - .0045 * (1 - (abs(x) / .168) ** 2) * sin(pi * min(1, max(0, k)))
        R.append([(x, a, .012), (x, a, -.0035), (x, a + .0022, z(0))] + [(x, a + .0022 + (u - a - .0044) * k, z(k)) for k in (.12, .25, .4, .55, .7, .85)] + [(x, u - .0022, z(1)), (x, u, -.0035), (x, u, .012)])
    yuzey(D, 'plastik', R, (0, -.03, -9)); yuzey(D, 'plastik', [[r[0], r[-1]] for r in R], (0, 0, 9))
govde()
for s in (1, -1):
    X = np.linspace(.138, .0375, 22); Y = []
    for i, x in enumerate(X): k = sin(pi * i / 21) ** .6; w = .0008 + .0052 * k; y = cizgi(VA, x) if x > .037 else -.15; e = 1e-3; t = Vector((e, cizgi(VA, x + e) - y)).normalized(); n = Vector((-t.y, t.x)); Y.append([(s * (x + n.x * q), y + n.y * q, z) for q, z in ((.0030, -.0072), (.0036, -.0122), (.0036 + w, -.0128), (.0042 + w, -.0088))])
    yuzey(D, 'alu', Y, (0, -.03, -9))
def gobek():
    # hava yastigi kapagi: ustte genis, alta dogru daralan kalkan bicimli yumusak kabuk
    n = 48
    def H(k, z):
        L = []
        for i in range(n): t = 2 * pi * i / n; c, q = cos(t), sin(t); y = .064 * abs(q) ** .85 if q > 0 else -.088 * abs(q) ** .95; L.append((math.copysign(abs(c) ** .78, c) * .086 * (1 - .42 * max(0, -y / .088) ** 1.6) * k, (y + .008) * k - .008, z))
        return L
    yuzey(D, 'ust', [H(1.0, -.006), H(1.0, -.0145), H(.975, -.0185), H(.92, -.022), H(.78, -.027), H(.55, -.0312), H(.25, -.0335), H(.001, -.034)], (0, 0, -9), dongu=True); yuzey(D, 'plastik', [H(.95, .01), H(.7, .03), H(.001, .034)], (0, 0, 9), dongu=True)
gobek()
for s in (1, -1):
    etiket(D, 'solk' if s > 0 else 'sagk', (s * .1135, .006, -.0128), .048, .040, (0, 0, s * .03))
    boru(D, 'alu', [(s * .085, .040, .024), (s * .108, .050, .028), (s * .132, .056, .028), (s * .147, .055, .026)], lambda i: ((.002, .006), (.002, .011), (.002, .0115), (.0018, .007))[i], 10, bas=(0, 1, 0))
etiket(D, 'mrozet', (0, -.132, -.0135), .032, .014)
torna(D, 'krom', [(.0232, .004), (.0232, -.002), (.0218, -.0032), (.0208, -.0025)], 40, Matrix.Translation((0, 0, -.0338)), kapa=False); etiket(D, 'logo', (0, 0, -.0365), .0425, .0425, kose=36)

# ---------- eski kabinden kalanlar (arka, tavan, direkler) ----------
E = json.load(open(os.path.join(IS, 'eski.json'))); P = np.array(E['p']).reshape(-1, 3, 3); C = np.array(E['c']).reshape(-1, 3, 3)[:, 0]; m = P.mean(1); ESKI = []
at = (m[:, 2] > .12) & (m[:, 1] < 1.02) | (np.abs(m[:, 0]) > .68) & (m[:, 1] < 1.0) & (m[:, 2] > -.52) | (m[:, 2] > -.62) & (m[:, 1] < 1.2) & (np.abs(m[:, 0]) < .615) | (m[:, 2] > .0) & (np.abs(m[:, 0]) > .45) & (m[:, 1] < 1.2) | (np.abs(m[:, 0]) < .14) & (m[:, 2] > .0) & (m[:, 1] > 1.09) & (m[:, 1] < 1.215)
for t, c, i in zip(P[~at], C[~at], m[~at]): K.ekle(t, [(0, 1, 2)], 'kumas' if i[1] > 1.0 else 'eski'); ESKI.append(c)
MT['eski'] = ('#323235', .7, 0); print('eski kalan', int((~at).sum()), 'atilan', int(at.sum()))

# ---------- blender agi, isik pisirme ----------
AD = list(MT); mats = []
for a in AD: q = bpy.data.materials.new(a); q.use_nodes = True; b = next(n for n in q.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); r = lin(MT[a][0]); b.inputs['Base Color'].default_value = (*r, 1); b.inputs['Roughness'].default_value = MT[a][1]; b.inputs['Metallic'].default_value = MT[a][2]; mats.append(q)
def nesne(S, M=Matrix()):
    me = bpy.data.meshes.new(S.ad); me.from_pydata([V(M @ Vector(p)) for p in S.v], [], S.f); uv = me.uv_layers.new(name='uv')
    for q in mats: me.materials.append(q)
    for i, p in enumerate(me.polygons):
        p.material_index = AD.index(S.m[i]); p.use_smooth = True
        for k, l in enumerate(p.loop_indices): uv.data[l].uv = S.uv[i][k] if S.uv[i] else (-1, -1)
    me.validate(clean_customdata=False); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00005); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(38)); o = bpy.data.objects.new(S.ad, me); bpy.context.collection.objects.link(o); return o
sc = bpy.context.scene; OB = {'kabin': nesne(K), 'dir': nesne(D, DM), 'ibre': nesne(I)}; OB['ibre'].hide_render = True
b = open(os.path.join(KOK, 'assets/cars/m3.bin'), 'rb').read(); hl = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4 + hl]); o = 4 + hl; al = lambda n: n + (4 - n % 4) % 4; KV, KF = [], []
for p in H['parts']:
    nv, ni = p['nv'], p['ni']; Q = np.frombuffer(b, '<i2', nv * 3, o).reshape(-1, 3); o += al(nv * 6) + nv * 4 + (nv * 4 if p['col'] else 0) + (nv * 4 if p.get('uv') else 0); J = np.frombuffer(b, '<u4' if p.get('i32') else '<u2', ni, o).reshape(-1, 3); o += al(ni * (4 if p.get('i32') else 2))
    if p['k'] in ('paint', 'detail'): Q = np.array(H['lo']) + (Q + 32768.) / 65535 * np.array(H['span']); KF.append(J + sum(map(len, KV))); KV.append(np.stack([Q[:, 0], -Q[:, 2], Q[:, 1]], 1))
ka = bpy.data.meshes.new('kasa'); ka.from_pydata(np.concatenate(KV).tolist(), [], np.concatenate(KF).tolist()); kasa = bpy.data.objects.new('kasa', ka); bpy.context.collection.objects.link(kasa); km = bpy.data.materials.new('kasa'); km.diffuse_color = (.02, .02, .02, 1); ka.materials.append(km)
bpy.ops.mesh.primitive_plane_add(size=60); yerd = bpy.context.object
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24 if 'hizli' in ARG else 400; sc.cycles.max_bounces = 5; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs['Color'].default_value = (1, 1, 1, 1); bg.inputs['Strength'].default_value = 1
ISIK = {}
for ad in ('kabin', 'dir'):
    o = OB[ad]; a = o.data.color_attributes.new('isik', 'FLOAT_COLOR', 'CORNER'); o.data.color_attributes.active_color = a; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    # renk karismasin: pisirirken orta gri
    eski = [(q, next(n for n in q.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')) for q in mats]; sakla = [(tuple(n.inputs['Base Color'].default_value), n.inputs['Metallic'].default_value) for _, n in eski]
    for _, n in eski: n.inputs['Base Color'].default_value = (.22, .22, .22, 1); n.inputs['Metallic'].default_value = 0
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS')
    for (_, n), (c, me_) in zip(eski, sakla): n.inputs['Base Color'].default_value = c; n.inputs['Metallic'].default_value = me_
    q = np.empty(len(o.data.loops) * 4, np.float32); a.data.foreach_get('color', q); q = q.reshape(-1, 4)[:, :3].mean(1); ISIK[ad] = q; print('isik', ad, 'orta %.3f' % q.mean(), 'yuzde 5/50/95', np.percentile(q, [5, 50, 95]).round(3))

# ---------- yaz ----------
PRC = []
for ad, o in OB.items():
    S = {'kabin': K, 'dir': D, 'ibre': I}[ad]; me = o.data; n = len(me.loops); vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]; no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3)
    uv = np.empty(n * 2, np.float32); me.uv_layers['uv'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi); mi = np.repeat(mi, 3)
    co = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1).astype(float); no = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1)
    if ad == 'dir': T = np.array(DM.inverted()); co = co @ T[:3, :3].T + T[:3, 3]; no = no @ T[:3, :3].T
    renk = np.array([lin(MT[a][0]) for a in AD])[mi]; isk = ISIK.get(ad, np.ones(n))
    if ad in ISIK:  # ayni kosede ayni yone bakan yuzlerin isigi ortalanir: leke kalmaz
        _, g = np.unique(np.concatenate([vi[:, None], np.round(no * 3).astype(int)], 1), axis=0, return_inverse=True); g = g.ravel(); isk = (np.bincount(g, isk) / np.bincount(g))[g]
        for _ in range(2):  # komsu koselerle bir tur yumusatma
            t = isk.reshape(-1, 3); ort = np.repeat(t.mean(1), 3); isk = (np.bincount(g, isk * .5 + ort * .5) / np.bincount(g))[g]
    isk = np.clip(.20 + 1.5 * isk ** .62, 0, 1)  # taban: tam karanlik kose kalmasin
    PUR = np.array([MT[a][1] for a in AD])[mi]; MET = np.array([MT[a][2] for a in AD])[mi]; dk = uv[:, 0] >= 0; u2 = np.where(dk[:, None], uv, np.stack([np.full(n, 1.), PUR * .48 + MET * .5], 1)); PRC.append((ad, co, no, renk, isk, np.clip(u2, 0, 1)))
lo = np.min([p[1].min(0) for p in PRC], 0); sp = np.max([p[1].max(0) for p in PRC], 0) - lo; G = b''; H = {'lo': [round(float(q), 5) for q in lo], 'span': [round(float(q) + 1e-5, 5) for q in sp], 'at': AT, 'dir': [round(DM[r][c], 5) for c in range(4) for r in range(4)], 'gos': [round(Mg[r][c], 5) for c in range(4) for r in range(4)], 'ekran': [round(Me[r][c], 5) for c in range(4) for r in range(4)], 'R': RW, 'parts': []}; lo, sp = np.array(H['lo']), np.array(H['span'])
for ad, p, n, c, i, u in PRC:  # renk: sRGB koku, alfa: pisen isik; u = 65535: dokusuz, w = puruz * .48 + metal * .5
    q = np.concatenate([np.clip(np.round((p - lo) / sp * 65535 - 32768), -32768, 32767), np.round(n * 127), np.round(np.sqrt(c) * 255), np.round(i * 255)[:, None], np.round(u * 65535)], 1).astype(np.int64); t, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.ravel(); i32 = len(t) > 65535; H['parts'].append({'k': ad, 'nv': len(t), 'ni': len(inv), **({'i32': 1} if i32 else {})}); dol = lambda s: s + b'\0' * (-len(s) % 4)
    G += dol(t[:, :3].astype('<i2').tobytes()) + np.concatenate([t[:, 3:6], np.zeros((len(t), 1), int)], 1).astype('i1').tobytes() + t[:, 6:10].astype('u1').tobytes() + t[:, 10:12].astype('<u2').tobytes() + dol(inv.astype('<u4' if i32 else '<u2').tobytes()); print('PARCA', ad, len(inv) // 3, 'ucgen', len(t), 'kose')
hb = json.dumps(H, separators=(',', ':')).encode(); hb += b' ' * (-len(hb) % 4); open(os.path.join(KOK, 'assets/cars/m3_ic.bin'), 'wb').write(struct.pack('<I', len(hb)) + hb + G); print('YAZILDI', (len(G) + len(hb)) // 1024, 'KB')
if 'bak' in ARG:
    for nm, q in zip(AD, mats): pass
    cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); bpy.context.collection.objects.link(co); sc.camera = co; cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(70); cam.clip_start = .02; sc.render.resolution_x, sc.render.resolution_y = 1280, 720; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.view_settings.exposure = 2.2; sc.render.image_settings.file_format = 'JPEG'
    for ad, g, hedef in (('surucu', GOZ, (.36, .95, .81)), ('sag', GOZ, (-.35, .80, .35)), ('sol', GOZ, (.75, .75, .3)), ('gosterge', (.36, 1.06, .1), (.36, .91, .46)), ('ust', (0, 1.2, -.45), (0, .75, .35))):
        co.location = V(g); d = V(hedef) - V(g); co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(IS, 'b_' + ad + '.jpg'); bpy.ops.render.render(write_still=True)
print('BITTI')
