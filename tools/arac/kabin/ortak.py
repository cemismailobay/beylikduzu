# Kabin takımı: bütün arabaların içi bu parçalardan kurulur (tarif docs/ARAC-ICI.md). Arabanın şekli tools/arac/kabin/<ad>.py'de.
# "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b --factory-startup -P tools/arac/kabin/yap.py -- golf [hizli] [bak]
# ÇİZİM UZAYI: şekiller göz (.36, 1.14, -.19) iken yazılır (x sol/sürücü, y yukarı, z ileri; metre). OF her arabanın gerçek gözüne taşır. Kapı, direk ve torpidonun cam kenarı arabanın kendi camından ölçülür.
import bpy, bmesh, sys, os, json, struct, math, time; import numpy as np; from mathutils import Vector, Matrix, Euler
KOK = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')); pi, sin, cos = math.pi, math.sin, math.cos; T00 = time.time()
def lin(h): h = h.lstrip('#'); return [((v / 255 + .055) / 1.055) ** 2.4 if v > 10 else v / 255 / 12.92 for v in (int(h[i:i + 2], 16) for i in (0, 2, 4))]
# ad: (renk, pürüz, metal)
MT = {'deri': ('#37373a', .52, 0), 'deri2': ('#37373a', .52, 0), 'koltuk': ('#37373a', .55, 0), 'koltuk2': ('#2e2e31', .8, 0), 'ust': ('#3c3c40', .74, 0), 'alt': ('#303033', .78, 0), 'plastik': ('#2b2b2e', .5, 0), 'piyano': ('#0c0c0e', .1, 0), 'alu': ('#b9bdc2', .36, 1), 'krom': ('#c9ccd0', .16, 1), 'mat': ('#1a1a1c', .8, 0), 'serit': ('#b9bdc2', .36, 1),
      'hali': ('#252528', .93, 0), 'cam': ('#050608', .08, 0), 'ayna': ('#c4ccd4', .04, 1), 'kumas': ('#5c5c61', .92, 0), 'pedal': ('#2a2a2c', .7, 0), 'ibre': ('#ff2a12', .4, 0), 'beyaz': ('#ffffff', .5, 0), 'kirmizi': ('#c4161c', .5, 0), 'gob': ('#242427', .35, 0), 'kapi1': ('#37373a', .55, 0), 'kapi2': ('#303033', .78, 0), 'eski': ('#323235', .7, 0), 'vurgu': ('#2f6fd0', .5, 0)}
A = None  # etkin araba (Kabin)
class Ag:
    def __init__(s, ad): s.ad = ad; s.v = []; s.f = []; s.m = []; s.uv = []
    def ekle(s, v, f, mat, uv=None, bak=None):
        o = len(s.v); s.v += [tuple(map(float, p)) for p in v]
        for i, q in enumerate(f):
            ters = False
            if bak is not None:
                P = [Vector(v[k]) for k in q]; n = (P[1] - P[0]).cross(P[2] - P[0]) if len(q) == 3 else (P[2] - P[0]).cross(P[3] - P[1])
                if n.dot(Vector(bak) - P[0]) < 0: q = q[::-1]; ters = True
            s.f.append([o + k for k in q]); s.m.append(mat if isinstance(mat, str) else mat[i]); u = None if uv is None else uv[i]; s.uv.append(u[::-1] if u and ters else u)
class Kabin:
    """ty: oyundaki araba tipi, mdl: model dosyası. Ölçüler tools/arac/is/m3ic/olcu.json (kabin_olcu.js), hazır kabin is/kabin/<ty>.json (kabin_eski.js)"""
    def __init__(s, ty, mdl, **ek):
        global A; A = s; s.ty, s.mdl = ty, mdl; O = json.load(open(os.path.join(KOK, 'tools/arac/is/m3ic/olcu.json')))[ty]; s.O = O; g = O['goz']; s.OF = Vector((g[0] - .36, g[1] - 1.14, g[2] + .19)); s.K, s.KP, s.D, s.I = Ag('kabin'), Ag('kapi'), Ag('dir'), Ag('ibre'); s.AT = {}; s.ax = s.ay = s.ah = 0; s.H = {'ibre': []}; s.R = .172; s.DM = yer(.36, .874, .270, .38); s.__dict__.update(ek)
        # kasa ve camlar
        b = open(os.path.join(KOK, f'assets/cars/{mdl}.bin'), 'rb').read(); hl = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4 + hl]); o = 4 + hl; al = lambda n: n + (4 - n % 4) % 4; s.P = {}
        for p in H['parts']:
            nv, ni = p['nv'], p['ni']; Q = np.frombuffer(b, '<i2', nv * 3, o).reshape(-1, 3); o += al(nv * 6) + nv * 4 + (nv * 4 if p['col'] else 0) + (nv * 4 if p.get('uv') else 0); J = np.frombuffer(b, '<u4' if p.get('i32') else '<u2', ni, o).reshape(-1, 3); o += al(ni * (4 if p.get('i32') else 2)); s.P[p['k']] = (np.array(H['lo']) + (Q + 32768.) / 65535 * np.array(H['span']), J)
        c = s.P['g0'][0]; s.cx = c; ax = np.abs(c[:, 0]); s.xc = ax.max(); xs = np.linspace(0, s.xc, 9); al_ = []
        for x in xs: q = c[np.abs(ax - x) < s.xc / 11]; q = q if len(q) else c[np.argsort(np.abs(ax - x))[:6]]; i = q[:, 1].argmin(); y, z = q[i, 1], q[i, 2]; al_.append((min(y, al_[-1][0] + .012), z) if al_ and y > al_[-1][0] + .012 else (y, z))  # köşede camın yanına tırmanmasın
        s.cam_alt = lambda x: (float(np.interp(abs(x), xs, [a[0] for a in al_])) - s.OF.y, float(np.interp(abs(x), xs, [a[1] for a in al_])) - s.OF.z)
        zF, bp = O['giris'][0], O['giris'][1]; y = s.P['g2'][0]; y = y[(y[:, 0] > 0) & (y[:, 2] > bp + .08) & (y[:, 2] < zF - .22)]; s.zF, s.bp = zF, bp; k = y[y[:, 1] < y[:, 1].min() + .03]; s.sil = float(np.median(k[:, 1])) + .004; s.iw = float(np.median(k[:, 0])) - .030; s.taban = O['y0'] + .06
        print(ty, 'kapı eşiği y %.3f iç en %.3f OF %s' % (s.sil, s.iw, tuple(round(v, 3) for v in s.OF)))
    # ---- atlas: raf raf yerleşir
    def at(s, ad_, en, boy, tip, **par):
        s.AT[ad_] = [None, None, en, boy, tip, par]; return ad_
    def yerles(s):  # boyu büyük olandan başlayıp en alçak yere koyar
        ust = [0] * 1025
        for ad in sorted(s.AT, key=lambda a: (-s.AT[a][3], -s.AT[a][2])):
            en, boy = s.AT[ad][2] + 2, s.AT[ad][3] + 2; x = min(range(0, 1025 - en + 1, 2), key=lambda x: (max(ust[x:x + en]), x)); y = max(ust[x:x + en]); assert y + boy <= 1026, 'atlas doldu: ' + ad; s.AT[ad][0], s.AT[ad][1] = x, y; ust[x:x + en] = [y + boy] * en
        s.ay = max(ust); s.ah = 0
    def iw_(s): return s.iw
def yer(x, y, z, rx=0, ry=0, rz=0): return Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'YXZ').to_matrix().to_4x4()
def kapali(v, f, mat, S, bev=0, seg=2, M=None, aci=.6):
    bm = bmesh.new(); W = [bm.verts.new(p) for p in v]
    for q in f:
        try: bm.faces.new([W[k] for k in q])
        except ValueError: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > aci], offset=bev, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    if M is not None: bmesh.ops.transform(bm, matrix=M, verts=bm.verts)
    bm.verts.index_update(); S.ekle([v.co[:] for v in bm.verts], [[v.index for v in q.verts] for q in bm.faces], mat); bm.free()
def kutu(S, mat, o, b, rot=(0, 0, 0), bev=.003, seg=2, M=None, kis=None):
    x, y, z = b[0] / 2, b[1] / 2, b[2] / 2; kx, kz = kis or (1, 1); v = [(sx * x * (kx if sy > 0 else 1), sy * y, sz * z * (kz if sy > 0 else 1)) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]; N = yer(*o, *rot)
    kapali(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], mat, S, min(bev, min(b) * .45), seg, M @ N if M is not None else N)
def torna(S, mat, pr, n=24, M=Matrix(), kapa=True):
    v = [(r * cos(2 * pi * i / n), r * sin(2 * pi * i / n), h) for r, h in pr for i in range(n)]; f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(pr) - 1) for i in range(n)]
    if kapa: f += [tuple(range(n))[::-1], tuple(range((len(pr) - 1) * n, len(pr) * n))]
    kapali(v, f, mat, S, 0, 0, M)
def boru(S, mat, yol, r, n=12, kapali_=False, bas=None, uc=True):
    P = [Vector(p) for p in yol]; m = len(P); v = []; ust = Vector(bas or (0, 1, 0))
    for i, p in enumerate(P):
        t = ((P[(i + 1) % m] - P[i - 1]) if kapali_ or 0 < i < m - 1 else (P[1] - P[0] if i == 0 else P[-1] - P[-2])).normalized(); a = t.cross(ust).normalized(); b = a.cross(t).normalized(); q = r(i) if callable(r) else (r if isinstance(r, tuple) else (r, r)); v += [tuple(p + a * (q[0] * cos(2 * pi * k / n)) + b * (q[1] * sin(2 * pi * k / n))) for k in range(n)]
    f = [(i * n + k, i * n + (k + 1) % n, ((i + 1) % m) * n + (k + 1) % n, ((i + 1) % m) * n + k) for i in range(m if kapali_ else m - 1) for k in range(n)]
    if not kapali_ and uc: f += [tuple(range(n)), tuple(range((m - 1) * n, m * n))[::-1]]
    kapali(v, f, mat, S)
def yuzey(S, mat, R, bak, dongu=False):
    n = len(R[0]); v = [p for r in R for p in r]; f, m = [], []
    for i in range(len(R) - 1):
        for j in range(n if dongu else n - 1): f.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j)); m.append(mat if isinstance(mat, str) else mat(i, j))
    S.ekle(v, f, m, bak=bak)
def uvk(ad, u, w):
    if A.AT[ad][0] is None: A.yerles()
    x, y, a, b = A.AT[ad][:4]; return (min(.9985, (x + .5 + u * (a - 1)) / 1024), (y + .5 + w * (b - 1)) / 1024)
def etiket(S, ad, o, en, boy, rot=(0, 0, 0), M=None, mat='beyaz', kose=0, r=0):
    """atlas parçası: yerel -z'ye (sürücüye) bakar. kose: disk; r: yuvarlak köşe yarıçapı (m)"""
    N = yer(*o, *rot); N = M @ N if M is not None else N
    if kose: P = [(0, 0)] + [(cos(2 * pi * i / kose) / 2, sin(2 * pi * i / kose) / 2) for i in range(kose)]
    elif r: P = [(0, 0)] + [(sx * (.5 - r / en) + r / en * cos(a), sy * (.5 - r / boy) + r / boy * sin(a)) for sx, sy, b in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for a in (b * pi / 2 + k * pi / 8 for k in range(5))]
    else: P = [(-.5, -.5), (.5, -.5), (.5, .5), (-.5, .5)]
    F = [(0, i + 1, (i + 1) % (len(P) - 1) + 1) for i in range(len(P) - 1)] if kose or r else [(0, 1, 2, 3)]; v = [tuple(N @ Vector((-a * en, b * boy, 0))) for a, b in P]; uv = [[uvk(ad, P[k][0] + .5, .5 - P[k][1]) for k in q] for q in F]; goz = N @ Vector((0, 0, -1)); S.ekle(v, F, mat, uv, bak=tuple(N.translation + (goz - N.translation) * 50))
def yatik(S, ad, o, en, boy, egim=0): etiket(S, ad, (0, 0, 0), en, boy, M=yer(*o, pi / 2 - egim) @ Matrix.Rotation(pi / 2, 4, 'Z'))  # yukarı bakan, boyu ileri uzanan parça
def serit(S, ad, yol, en, yon, adim=.055, ofs=.0008):
    P = [Vector(p) for p in yol]; L = [0]; v, f, uv = [], [], []
    for i in range(1, len(P)): L.append(L[-1] + (P[i] - P[i - 1]).length)
    for i, p in enumerate(P): t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); n = Vector(yon(i)).normalized(); a = t.cross(n).normalized() * en / 2; v += [tuple(p + n * ofs - a), tuple(p + n * ofs + a)]
    for i in range(len(P) - 1): u0 = (L[i] / adim) % 1; u1 = u0 + (L[i + 1] - L[i]) / adim; u0, u1 = (u0, u1) if u1 <= 1 else (0, min(1, u1 - u0)); f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)); uv.append([uvk(ad, u0, 0), uvk(ad, u0, 1), uvk(ad, u1, 1), uvk(ad, u1, 0)])
    S.ekle(v, f, 'beyaz', uv, bak=tuple(P[len(P) // 2] + Vector(yon(len(P) // 2)) * 20))
def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def tepe(x, c, w, p=3.4): return max(0, 1 - (abs(x - c) / w) ** p) ** .62
def egri(x): return .02 * (abs(x) / .74) ** 2
def yon_x(): return min(.80, A.iw - .008)
# ================= TORPİDO =================
def torpido(siper, yt=.872, zl=.402, yb=.838, derin=.108, dikis=None, ust='ust', ic='mat', dudak=.012, duz=None):
    """siper: [(orta, yarı en, yükseklik, köşelilik)]. duz(x): ek yükseklik. Üst yüzey ön camın dibine kadar gider"""
    XM = yon_x(); X = sorted(set([round(-XM + i * 2 * XM / 76, 4) for i in range(77)] + [round(c + s * w * k, 4) for c, w, *_ in siper for s in (-1, 1) for k in (.6, .8, .9, .95, .98, 1)])); X = [x for x in X if abs(x) <= XM + 1e-6]; R = []
    for x in X:
        hs = [h * tepe(x, c, w, p) for c, w, h, p in siper]; h = max(hs + [0]); hn = min(1, h / .1); y0, z0 = A.cam_alt(x); z0 -= .015; y0 -= .023; ek = duz(x) if duz else 0; yl = yt + h + ek; z = zl + egri(x) - .012 * hn; de = .006 + derin * min(1, hn * 1.7); L = [(z0 + .022, y0 + .025), (z0, y0)]; r = dudak
        for t in (.12, .28, .44, .58, .7, .8, .88, .94): L.append((z0 + (z + r - z0) * t, y0 + (yl - y0) * sm(.05, .82, t) + .006 * sin(pi * t)))
        for a in range(0, 181, 30): L.append((z + r - r * sin(a * pi / 180), yl - r + r * cos(a * pi / 180)))
        yi = yl - 2 * r; ub = L[-1][0]; b_ = min(yb, yi - .004); L += [(ub + de * .35, yi - .001), (ub + de * .75, yi - .003), (ub + de, yi - .006)]
        for t in (.25, .5, .75, 1): L.append((ub + de - .046 * t * min(1, hn * 1.7), yi - .006 + (b_ - yi + .006) * t))
        L += [(z - .004, b_ - .003), (z - .006, b_ - .008)]; R.append([(x, y, q) for q, y in L])
    yuzey(A.K, lambda i, j: ust if j < 16 else ic, R, (0, 1.35, -.3))
    if dikis:
        for c, w, h, p in siper: Y = [(c - w * .97 + 1.94 * w * i / 28) for i in range(29)]; serit(A.K, dikis, [(x, yt + h * tepe(x, c, w, p) + (duz(x) if duz else 0) + .0012, zl + .026 + egri(x) - .012) for x in Y if abs(x) < XM], .007, lambda i: (0, 1, -.15))
def yuz(x0, x1, prof, mat, n=0, kap=None):
    """torpido önü: x0..x1 arası, profil [(y, z)] yukarıdan aşağı; mat yazı ya da liste (profil aralığı başına)"""
    x0, x1 = [math.copysign(min(abs(x), yon_x()), x) for x in (x0, x1)]; n = n or max(2, int(abs(x1 - x0) / .035)); R = [[(x, y, z + egri(x)) for y, z in prof] for x in (x0 + (x1 - x0) * i / n for i in range(n + 1))]; yuzey(A.K, mat if isinstance(mat, str) else lambda i, j: mat[j], R, (0, 1.0, -.7))
def bant(x0, x1, y, h, z, mat, kab=.010):  # hafif bombeli süs şeridi
    yuz(x0, x1, [(y + h / 2 + .002, z + .012), (y + h / 2, z + .002), (y + h * .36, z - kab * .5), (y, z - kab), (y - h * .36, z - kab * .6), (y - h / 2, z + .002), (y - h / 2 - .002, z + .012)], mat)
def alt_govde(x0, x1, y=.744, z=.404, dip=.43, mat='alt'): yuz(x0, x1, [(y, z), (y - .007, z - .008), (y - .054, z - .010), (y - .12, z), (y - .18, z + .02), (y - .24, z + .058), (y - .285, z + .136), (dip, .66)], mat)
def izgara(o, en, boy, rot=(0, 0, 0), n=5, cer='plastik', dik=3, kose=.006):
    M = yer(*o, *rot); K = A.K; kutu(K, cer, (0, 0, .008), (en, boy, .012), M=M, bev=kose, seg=3); kutu(K, 'mat', (0, 0, .0015), (en - .012, boy - .01, .002), M=M, bev=0)
    for i in range(n): kutu(K, 'plastik', (0, (i / (n - 1) - .5) * (boy - .02), -.003), (en - .013, .0032, .012), (.35, 0, 0), M=M, bev=.0008, seg=1)
    kutu(K, 'krom', (0, 0, -.0105), (.024, .003, .003), M=M, bev=.001); kutu(K, 'plastik', (0, 0, -.008), (.03, .009, .006), M=M, bev=.002)
    for k in range(1, dik + 1): kutu(K, 'mat', ((k / (dik + 1) - .5) * (en - .012), 0, .001), (.0016, boy - .012, .008), M=M, bev=0)
def turbin(o, r, rot=(0, 0, 0), kanat=8, halka='krom', S=None, ic='mat', km='alu'):
    S = S or A.K; M = yer(*o, *rot); torna(S, halka, [(r * .90, .008), (r * .90, -.004), (r * .96, -.0075), (r * 1.03, -.004), (r * 1.05, .008)], 40, M, kapa=False); torna(S, ic, [(r * .92, .004), (.0001, .004)], 32, M, kapa=False); torna(S, 'plastik', [(r * .26, .004), (r * .25, -.006), (r * .16, -.009), (.0001, -.0095)], 24, M, kapa=False)
    for i in range(kanat): kutu(S, km, (r * .57, 0, 0), (r * .66, .0030, .010), (.5, 0, 0), bev=0, M=M @ Euler((0, 0, 2 * pi * i / kanat)).to_matrix().to_4x4())
def ekran(o, en, boy, rot=(0, 0, 0), cer='piyano', kal=.012, pay=.008, kose=.006, yaz=True):
    M = yer(*o, *rot); kutu(A.K, cer, (0, 0, kal / 2 + .0008), (en + pay * 2, boy + pay * 2, kal), M=M, bev=kose, seg=3); kutu(A.K, 'cam', (0, 0, .0012), (en, boy, .002), M=M, bev=0)
    if yaz: A.H['ekran'] = M; A.H['ekranB'] = [en * .985, boy * .97]
    return M
def panel(ad, o, en, boy, rot=(0, 0, 0), arka='plastik', kal=.006, pay=.006, r=.004):
    if arka: kutu(A.K, arka, (o[0], o[1], o[2]), (en + pay, boy + pay, kal), rot, bev=.003)
    N = yer(*o, *rot); etiket(A.K, ad, (0, 0, -kal / 2 - .0006), en, boy, M=N, r=r)
def dugme(o, r, boy=.016, rot=(0, 0, 0), dis='alu', ust='plastik', S=None): N = yer(*o, *rot); S = S or A.K; torna(S, dis, [(r, .002), (r * .98, -boy * .75), (r * .92, -boy)], 32, N, kapa=False); torna(S, ust, [(r * .92, -boy + .0008), (r * .5, -boy - .0004), (.0001, -boy - .0006)], 28, N, kapa=False)
def halka(a, b, y, z, n=28, p=2.6, x=0): return [(x + math.copysign(abs(cos(t)) ** (2 / p), cos(t)) * a, y, z + math.copysign(abs(sin(t)) ** (2 / p), sin(t)) * b) for t in (2 * pi * i / n for i in range(n))]
# ================= KONSOL, VİTES =================
def yigin(w0=.196, w1=.152, y0=.744, z0=.392, y1=.503, z1=.30, mat='plastik'):
    k = lambda t: (y0 + (y1 + .015 - y0) * t, z0 - .008 - .004 * t, w0 + (w1 + .018 - w0) * t); R = []
    for y, z, w in [(y0, z0, w0), k(.03), k(.2), k(.6), k(.88), (y1 + .013, z0 - .010, w1 + .015), (y1 + .005, z0 - .035, w1 + .012), (y1, z1, w1)]: R.append([(-w - .012, y, z + .05), (-w - .004, y, z + .01), (-w, y, z + .002), (-w + .006, y, z), (w - .018, y, z), (w - .012, y, z + .002), (w - .008, y, z + .01), (w, y, z + .05)])
    yuzey(A.K, mat, R, (0, 1.0, -1.0))
def kony(z): T = sorted(A.konT); return float(np.interp(z, [t[0] for t in T], [t[1] for t in T]))  # konsol üstünün yüksekliği
def konsol(T, ust='alu', yan='alt', dikis=None, dip=.20):  # T: [(z, y, yarı en)]
    A.konT = T; R = []
    for z, y, w in T: R.append([(-w - .02, dip, z), (-w - .014, y - .07, z), (-w - .006, y - .012, z), (-w, y - .002, z), (-w + .006, y, z), (-w + .03, y, z), (0, y + .0015, z), (w - .03, y, z), (w - .006, y, z), (w, y - .002, z), (w + .006, y - .012, z), (w + .014, y - .07, z), (w + .02, dip, z)])
    yuzey(A.K, lambda i, j: ust if 3 <= j <= 8 else yan, R, (0, 1.3, .1))
    if dikis: [serit(A.K, dikis, [(s * (w + .0085), y - .024, z) for z, y, w in T], .007, lambda i, s=s: (s, .35, 0)) for s in (1, -1)]
def koruk(y, z, a=.072, b=.074, h=.052, mat='deri', cer='krom', x=0): yuzey(A.K, lambda i, j: cer if i == 0 else mat, [halka(a, b, y + .001, z, x=x), halka(a - .003, b - .003, y + .005, z, x=x)] + [[(X * (1 + .05 * sin(5 * i + k)) if x == 0 else X, Y, Z) for i, (X, Y, Z) in enumerate(halka(a - .006 - (a - .026) * t ** .8, b - .006 - (b - .027) * t ** .8, y + .005 + h * t, z - .006 * t, x=x))] for k, t in ((0, .0), (1, .25), (2, .5), (3, .75), (4, 1.0))], (0, 1.3, .1), dongu=True)
def topuz(o, egim=-.16, kol=0, tip='oto', renk=('alu', 'deri'), etk=None):
    """tip oto: T biçimli tutamak; duz: yuvarlak vites topuzu"""
    M = yer(*o, egim); K = A.K; boru(K, 'krom' if tip == 'duz' else 'plastik', [tuple(M @ Vector((0, -.05 - kol, 0))), tuple(M @ Vector((0, .004, 0)))], .0075 if tip == 'duz' else .010, 12)
    H = [(-.004, .011, .011), (.006, .0165, .0165), (.022, .0225, .0225), (.036, .0235, .0235), (.046, .0205, .0205), (.052, .013, .013), (.0535, .0001, .0001)] if tip == 'duz' else [(-.010, .012, .013), (0, .0155, .0165), (.02, .0195, .021), (.045, .0245, .0265), (.066, .0262, .0285), (.080, .0245, .0265), (.0895, .0185, .020), (.0935, .009, .010), (.0945, .0001, .0001)]
    o0 = len(K.f); R = [[tuple(M @ Vector(p)) for p in halka(a, b, y, -.004 * max(0, y / .09), 26, 2.3)] for y, a, b in H]; yuzey(K, lambda i, j: renk[0] if sin(2 * pi * (j + .5) / 26) < .55 else renk[1], R, tuple(M @ Vector((0, 5, -5))), dongu=True); e = M @ Vector((0, .04, 0))
    for i in range(o0, len(K.f)):
        P = [Vector(K.v[k]) for k in K.f[i]]; c = sum(P, Vector()) / len(P)
        if (P[2] - P[0]).cross(P[-1] - P[1]).dot(c - e) < 0: K.f[i] = K.f[i][::-1]
    if etk: etiket(K, etk, (0, .0545, 0) if tip == 'duz' else (0, .066, -.0315), .030 if tip == 'duz' else .036, .030 if tip == 'duz' else .042, (pi / 2, 0, 0) if tip == 'duz' else (.42, 0, 0), M=M, kose=28)
def el_freni(x=.052, z0=.035, y=.485): boru(A.K, 'deri', [(x, y, z0), (x, y + .017, z0 - .035), (x, y + .027, z0 - .085), (x, y + .033, z0 - .155), (x, y + .035, z0 - .19)], lambda i: ((.021, .016), (.017, .015), (.0145, .0155), (.0155, .0165), (.013, .0135))[i], 14); torna(A.K, 'krom', [(.008, 0), (.008, -.012), (.0001, -.013)], 16, yer(x, y + .035, z0 - .187), kapa=False)
def bardaklik(x, z, r=.036): y = kony(z) + .0022; torna(A.K, 'krom', [(r + .003, .001), (r + .002, -.002), (r - .001, -.001)], 32, yer(x, y, z, pi / 2), kapa=False); torna(A.K, 'mat', [(r - .001, -.001), (r - .002, -.0004), (.0001, -.0003)], 28, yer(x, y, z, pi / 2), kapa=False)
def kolcak(y=.555, z=-.36, en=.2, boy=.30, mat='deri', dikis=None):
    kutu(A.K, mat, (0, y, z), (en, .05, boy), (.02, 0, 0), bev=.02, seg=4); kutu(A.K, 'alt', (0, y - .065, z - .01), (en + .015, .09, boy + .02), bev=.012)
    if dikis: [serit(A.K, dikis, [(s * (en / 2 - .018), y + .0252, z + boy * .4 - boy * .8 * i / 8) for i in range(9)], .007, lambda i: (0, 1, 0)) for s in (1, -1)]
# ================= KOLTUK, PEDAL, ZEMİN =================
def koltuk(cx, orta='koltuk2', yan='koltuk', dikis=None, bas=(.25, .16, .085), kab=1.0, ad=None, boy=.2, en=.42):
    """ad: orta bölümün atlas kumaşı (boy: dokunun kapladığı uzunluk)"""
    K = A.K; R = []; U = [-1, -.97, -.86, -.72, -.6, -.5, -.42, -.25, 0, .25, .42, .5, .6, .72, .86, .97, 1]; mt = lambda i, j: orta if 6 <= j <= 9 else yan; g = lambda u, w, n: n * kab * sm(.42, .74, abs(u))
    for z, y, w, yn in ((.285, .385, .235, .0), (.292, .425, .24, .01), (.27, .452, .245, .022), (.20, .458, .25, .034), (.08, .450, .255, .046), (-.05, .438, .26, .056), (-.16, .432, .26, .06), (-.24, .44, .255, .06)): R.append([(cx + u * w, y + (g(u, w, yn) * (1 - .9 * sm(.84, 1, abs(u))) - (.09 if abs(u) == 1 else .02 if abs(u) == .97 else 0) - .004 * (abs(abs(u) - .42) < .01)), z) for u in U])
    yuzey(K, mt, R, (cx, 2, .1)); R = []
    for y, z, w, yn in ((.42, -.235, .235, .05), (.50, -.262, .25, .072), (.62, -.292, .262, .078), (.74, -.325, .258, .072), (.85, -.358, .235, .055), (.93, -.385, .20, .03), (.975, -.408, .165, .008), (.985, -.44, .15, 0)): R.append([(cx + u * w, y, z + g(u, w, yn) * (1 - .8 * sm(.84, 1, abs(u))) - (.09 if abs(u) == 1 else .02 if abs(u) == .97 else 0) - .004 * (abs(abs(u) - .42) < .01)) for u in U])
    yuzey(K, mt, R, (cx, .8, 2)); yuzey(K, 'alt', [[a, (a[0], a[1], a[2] - .05), (b[0], b[1], b[2] - .05), b] for a, b in [(r[0], r[-1]) for r in R]], (cx, .8, -3))
    if dikis:
        for u in (-.42, .42): serit(K, dikis, [(cx + u * .245, y + .0005, z) for z, y in ((.262, .452), (.20, .455), (.08, .447), (-.05, .435), (-.16, .43))], .008, lambda i: (0, 1, .05)); serit(K, dikis, [(cx + u * w, y, z + .001) for y, z, w in ((.50, -.262, .25), (.62, -.292, .262), (.74, -.325, .258), (.85, -.358, .235), (.93, -.385, .20))], .008, lambda i: (0, .25, 1))
    if ad:  # kumaş, koltuğun kendi kesitlerini izler
        for L, w, ek in (([(z, y) for z, y in ((.284, .4263), (.27, .4485), (.235, .4560), (.20, .4545), (.14, .4508), (.08, .4465), (.015, .4410), (-.05, .4345), (-.105, .4312), (-.16, .4285), (-.20, .4320))], .25, 0), ([(z, y) for y, z in ((.47, -.2535), (.50, -.262), (.56, -.277), (.62, -.292), (.68, -.3085), (.74, -.325), (.795, -.3415), (.85, -.358), (.89, -.3715), (.93, -.385))], .24, 1)):
            t = 0
            for (z0, y0), (z1, y1) in zip(L, L[1:]):
                l = math.hypot(z1 - z0, y1 - y0) / boy; t0 = t if t + l <= 1.02 else 0; t = t0 + l; t1 = min(1, t); n = Vector((0, abs(z1 - z0), 0)) if not ek else Vector((0, 0, abs(y1 - y0))); o = (.0062 if not ek else .0010, .0062 if ek else 0); q = [(cx - en * w, y0 + o[0], z0 + o[1]), (cx + en * w, y0 + o[0], z0 + o[1]), (cx + en * w, y1 + o[0], z1 + o[1]), (cx - en * w, y1 + o[0], z1 + o[1])]; K.ekle(q, [(0, 1, 2, 3)], 'beyaz', [[uvk(ad, 0, t0), uvk(ad, 1, t0), uvk(ad, 1, t1), uvk(ad, 0, t1)]], bak=(cx, 2, .1) if not ek else (cx, .8, 2))
    kutu(K, yan, (cx, 1.075, -.425), bas, (-.12, 0, 0), bev=.035, seg=4); [boru(K, 'krom', [(cx + s * .06, .97, -.43), (cx + s * .06, 1.02, -.43)], .006, 8) for s in (-1, 1)]; kutu(K, 'alt', (cx, .33, .02), (.46, .14, .50), bev=.03); kutu(K, 'plastik', (cx - math.copysign(.262, cx), .455, -.17), (.03, .07, .045), bev=.006); kutu(K, 'kirmizi', (cx - math.copysign(.262, cx), .492, -.17), (.02, .006, .03), bev=.002)
def pedal(manuel=False, mat='pedal', ciz='krom'):
    K = A.K; L = [(.255, .055, .17, .66), (.375, .06 if manuel else .085, .062, .645)] + ([(.475, .06, .062, .645)] if manuel else [])
    for x, w, h, z in L: kutu(K, mat, (x, .31, z), (w, h, .014), (.55, 0, 0), bev=.005); [kutu(K, ciz, (x, .31 + (i - 1.5) * h * .2, z - .008 + (i - 1.5) * h * .11), (w * .7, .004, .003), (.55, 0, 0), bev=.001) for i in range(4)]
    kutu(K, mat, (.62, .32, .66), (.07, .2, .014), (.6, 0, 0), bev=.005); [boru(K, 'plastik', [(x, .33, .66), (x, .45, .72)], .008, 8) for x, *_ in L[1:]]
def zemin(mat='hali'):
    f = A.taban - A.OF.y + .015; X = (-1, -.57, -.19, .19, .57, 1); w = A.iw + .03; z9 = A.cam_alt(0)[1] - .06; yuzey(A.K, mat, [[(x * w, f, z) for x in X] for z in (-.5, -.1, .2, .4, .55)] + [[(x * w, f + a, z) for x in X] for a, z in ((.015, .64), (.105, .73), (.30, min(z9, .80)), (.42, min(z9, .84)))], (0, 3, -.5))
def kolon(kol=True, S=None):
    DM = A.DM; K = A.K
    if kol: [boru(K, 'plastik', [tuple(DM @ Vector(p)) for p in ((s * .03, .005, .075), (s * .10, .012, .07), (s * .155, .018, .062), (s * .185, .02, .058))], lambda i: ((.009, .009), (.008, .007), (.0105, .008), (.007, .006))[i], 12) for s in (1, -1)]
    boru(K, 'plastik', [tuple(DM @ Vector((0, 0, z))) for z in (.035, .1, .2)], lambda i: ((.056, .05), (.062, .055), (.066, .06))[i], 24)
def ayna(cer='plastik'):
    c = A.O['camUst']; M = yer(0, c[0] - .089 - A.OF.y, c[1] - .092 - A.OF.z, -.06, .34); K = A.K
    v = lambda k, z: [tuple(M @ Vector((math.copysign(abs(cos(t)) ** .55, cos(t)) * .122 * k, math.copysign(abs(sin(t)) ** .55, sin(t)) * .034 * k + .004 * cos(t) ** 2, z))) for t in (2 * pi * i / 40 for i in range(40))]; on = tuple(M @ Vector((0, 0, -9)))
    yuzey(K, cer, [v(.93, -.004), v(1, -.006), v(1.03, 0), v(1.0, .016), v(.7, .028)], on, dongu=True); K.ekle(v(.935, -.0045), [tuple(range(40))], 'ayna', bak=on); m = M.translation; boru(K, 'plastik', [tuple(M @ Vector((0, 0, .02))), (0, m.y + .037, m.z + .035), (0, m.y + .064, m.z + .045)], .009, 10)
def tavan_lambasi(): c = A.O['camUst']; kutu(A.K, 'kumas', (0, c[0] + .013 - A.OF.y, c[1] - .16 - A.OF.z), (.15, .05, .11), bev=.01); kutu(A.K, 'beyaz', (0, c[0] - .0125 - A.OF.y, c[1] - .16 - A.OF.z), (.07, .002, .05), bev=0)
def diz(x=.36, y=.655, z=.40, en=.30, mat='alt'): kutu(A.K, mat, (x, y, z), (en, .14, .05), (.25, 0, 0), bev=.02, seg=3)
def torpido_gozu(y=.60, z=.405, x=-.47, en=.49, mat='alt', kol='plastik'): kutu(A.K, mat, (x, y, z), (en, .12, .025), (.18, .012, 0), bev=.012, seg=3); kutu(A.K, kol, (x, y + .032, z - .016), (.09, .018, .008), (.18, 0, 0), bev=.003)
# ================= KAPI (M3 ölçüsünde yazılır, arabanın kapısına esnetilir) =================
def kapilar(mats=('ust', 'plastik', 'alu', 'kapi1', 'alt'), dikis=None, cam4=None, hop=None, kol='deri', acma='krom', tutamak=True, hop_ust=True):
    """mats: üst, geçiş, süs şeridi, orta, alt"""
    K = A.KP; Z = [.76, .72, .66, .58, .48, .36, .22, .08, -.08, -.24, -.36, -.44, -.495]
    for s in (1, -1):
        R = []
        for z in Z:
            on = sm(.40, .76, z); ko = sm(-.50, -.30, z) * (1 - sm(.18, .46, z)); xu = .752 - .012 * on; kl = .078 * ko
            R.append([(s * x, y, z) for x, y in ((.80, .884), (xu + .012, .8895), (xu - .002, .884), (xu - .008, .872), (xu + .002, .845), (xu + .006, .815), (xu + .004, .812), (xu + .002, .768), (xu + .006, .764), (xu + .012, .72), (xu + .012 - kl * .12, .662), (xu + .006 - kl * .8, .656), (xu + .004 - kl, .643), (xu + .004 - kl, .612), (xu + .010 - kl * .7, .598), (xu + .022, .575), (xu + .024, .46), (xu + .012, .40), (xu + .010, .30), (xu + .03, .235))])
        yuzey(K, lambda i, j: mats[0] if j < 5 else mats[2] if 6 <= j < 8 else mats[3] if j < 14 else mats[4], R, (0, .75, .1))
        if dikis: serit(K, dikis, [(s * (.7435 - .012 * sm(.4, .76, z)), .879, z) for z in Z[1:]], .007, lambda i: (-s, .8, 0))
        if tutamak: boru(K, kol, [(s * .748, .80, .30), (s * .715, .775, .315), (s * .700, .735, .30), (s * .694, .69, .262), (s * .690, .655, .22)], lambda i: ((.012, .016), (.0135, .018), (.0135, .018), (.0135, .018), (.012, .016))[i], 12, bas=(0, 0, 1))
        kutu(K, 'plastik', (s * .7535, .79, .42), (.008, .034, .115), bev=.003); boru(K, acma, [(s * .748, .792, .465), (s * .737, .792, .455), (s * .735, .791, .42), (s * .739, .789, .385)], (.003, .007), 10); kutu(K, 'plastik', (s * .715, .6585, .06), (.056, .010, .125), (0, 0, s * .05), bev=.003)
        if s > 0 and cam4: yatik(K, cam4, (s * .714, .6652, .06), .110, .050)
        if hop:
            if hop_ust: N = yer(s * .7615, .70, .575, 0, s * pi / 2); torna(K, 'alu', [(.056, .004), (.0555, -.004), (.052, -.006), (.0495, -.003)], 36, N, kapa=False); etiket(K, hop, (0, 0, -.002), .1, .1, M=N, kose=36)
            N = yer(s * .7615, .37, .56, 0, s * pi / 2); torna(K, 'plastik', [(.088, .004), (.087, -.006), (.082, -.008), (.079, -.004)], 36, N, kapa=False); etiket(K, hop, (0, 0, -.003), .158, .158, M=N, kose=36)
def direkler(mat='kumas'):  # ön cam ile yan cam arası, camların gerçek kenarından
    def kesit(ad, y):  # camın y yüksekliğindeki kesiti (yarısı): [(|x|, z)]
        V, J = A.P[ad]; T = V[J]; P = []
        for a, b in ((0, 1), (1, 2), (2, 0)):
            p, q = T[:, a], T[:, b]; k = (p[:, 1] - y) * (q[:, 1] - y) < 0; t = ((y - p[k, 1]) / (q[k, 1] - p[k, 1]))[:, None]; P.append(p[k] + (q[k] - p[k]) * t)
        P = np.concatenate(P); return [(abs(x), z) for x, _, z in P]
    g0, g2 = A.P['g0'][0], A.P['g2'][0]; y0, y1 = g0[:, 1].min() + .02, g0[:, 1].max() - .02; o = Vector((-.55, -.1, -.5)).normalized() * .034; a_, b_ = [], []; on = g2[(g2[:, 2] < A.zF - .02) & (g2[:, 2] > A.bp)]; alt = on[on[:, 2] > on[:, 2].max() - .25][:, 1].min() + .012; ust = on[:, 1].max() - .012
    for i in range(9):
        y = y0 + (y1 - y0) * i / 8; x, z = max(kesit('g0', y)); a_.append((x, y, z)); L = [(z, x) for x, z in kesit('g2', min(ust, max(alt, y))) if A.bp - .2 < z < A.zF - .02]; b_.append((L and max(L)[1] or x, y, L and max(L)[0] or z - .10))
    print('direk eni', [round(math.hypot(a[0] - b[0], a[2] - b[2]), 2) for a, b in zip(a_, b_)])
    def f(L):  # yumuşatılmış kenar, altta torpidonun içine 7 cm uzar, üstte tavana girer
        L = [Vector(p) for p in L]
        for _ in range(2): L = [L[0]] + [L[k - 1] * .25 + L[k] * .5 + L[k + 1] * .25 for k in range(1, len(L) - 1)] + [L[-1]]
        d, u = L[0] - L[2], L[-1] - L[-3]; return [L[0] + d * (.07 / max(.02, -d.y))] + L + [L[-1] + u * (.035 / max(.02, u.y))]
    a_, b_ = f(a_), f(b_)
    for s in (1, -1):
        R = [[(s * p.x, p.y - A.OF.y, p.z - A.OF.z) for p in (a.lerp(b, k) + o * (.72 + .28 * max(0, sin(pi * k)) ** .6) for k in (-.10, .06, .2, .4, .6, .8, .94, 1.10))] for a, b in zip(a_, b_)]; yuzey(A.K, mat, R, (0, 1.0, -.2))
# ================= DİREKSİYON (yerel: göbek merkez, -z sürücü, +y üst, +x sürücünün solu) =================
def simit(R=.172, r=.0178, duzalt=0, dikis=None, mat='deri', birles=(35, 145, 212, 328), mat2=None, duzust=0):
    """duzalt, duzust: altı, üstü düz direksiyon (m, kesilen); mat2: (malzeme, açı0, açı1) ahşap üst yarı gibi"""
    A.R = R; n, m = 96, 16; D = A.D; v = []; yr = lambda t: min(R, (R - (duzalt if sin(t) < 0 else duzust)) / max(.02, abs(sin(t))))
    ys = [yr(2 * pi * i / n) for i in range(n)]
    for _ in range(6): ys = [(ys[i - 1] + 2 * ys[i] + ys[(i + 1) % n]) / 4 for i in range(n)]
    f = lambda t: float(np.interp(t % (2 * pi), [2 * pi * i / n for i in range(n + 1)], ys + ys[:1]))
    for i in range(n):
        a = 2 * pi * i / n; d = math.degrees(a) % 360; b0 = max(math.exp(-((d - q + 180) % 360 - 180) ** 2 / 160) for q in (30, 150)); q = r + .0020 * b0
        for k in range(m): b = 2 * pi * k / m; w = ys[i] + cos(b) * q; v.append((w * cos(a), w * sin(a), sin(b) * q * 1.12))
    F = [(i * m + k, i * m + (k + 1) % m, ((i + 1) % n) * m + (k + 1) % m, ((i + 1) % n) * m + k) for i in range(n) for k in range(m)]; kapali(v, F, [mat2[0] if mat2[1] <= 360 * (i + .5) / n <= mat2[2] else mat for i in range(n) for k in range(m)] if mat2 else mat, D)
    if dikis: a = list(np.linspace(0, 2 * pi, 85)); serit(D, dikis, [((f(t) - r + .0006) * cos(t), (f(t) - r + .0006) * sin(t), -.0048) for t in a], .0085, lambda i: (-cos(a[i]), -sin(a[i]), -.75))
    for t in birles: t = math.radians(t); w = f(t); boru(D, 'mat', [(cos(t) * (w + (r + .0008) * cos(b)), sin(t) * (w + (r + .0008) * cos(b)), (r + .0030) * sin(b)) for b in np.linspace(0, 2 * pi, 20)[:-1]], .0011, 5, kapali_=True, bas=(-sin(t), cos(t), 0))
    A.simitR = f
def dir_yuzey(ust, alt, mat, z0=-.0075, kab=.0045, kal=.012, xs=None):
    """ust, alt: [(x, y)] x>=0 yarım kenar çizgileri (simetrik); düz plaka gövde"""
    g = lambda T, x: float(np.interp(abs(x), [p[0] for p in T], [p[1] for p in T])); xm = min(ust[-1][0], alt[-1][0]); X = sorted({s * x for s in (-1, 1) for x in (xs or [p[0] for p in ust + alt if p[0] <= xm] + [xm * k / 14 for k in range(15)])}); R = []
    for x in X:
        a, u = g(alt, x), g(ust, x); a = min(a, u - .006); z = lambda k: z0 - kab * (1 - (abs(x) / xm) ** 2) * sin(pi * min(1, max(0, k))); R.append([(x, a, kal), (x, a, z0 + .004), (x, a + .0022, z(0))] + [(x, a + .0022 + (u - a - .0044) * k, z(k)) for k in (.12, .25, .4, .55, .7, .85)] + [(x, u - .0022, z(1)), (x, u, z0 + .004), (x, u, kal)])
    c = (0, (g(alt, 0) + g(ust, 0)) / 2, -9); yuzey(A.D, mat, R, c); yuzey(A.D, mat, [[r[0], r[-1]] for r in R], (0, 0, 9))
def dir_cita(L, en, mat='alu', z=-.0125):  # L: [(x, y)] sağ-sol eşlenir
    for s in (1, -1): boru(A.D, mat, [(s * x, y, z) for x, y in L], lambda i: (en * (.35 + .65 * sin(pi * (i + .5) / len(L))), .0022), 8, bas=(0, 0, 1))
def dir_gobek(sek, mat='ust', z=-.014, kab=.020, n=48, dy=0):
    """sek(t): açıya göre (x, y) dış kenar"""
    H = lambda k, zz: [(sek(2 * pi * i / n)[0] * k, (sek(2 * pi * i / n)[1] - dy) * k + dy, zz) for i in range(n)]
    yuzey(A.D, mat, [H(1.0, -.004), H(1.0, z), H(.975, z - kab * .2), H(.92, z - kab * .38), H(.78, z - kab * .63), H(.55, z - kab * .86), H(.25, z - kab * .97), H(.001, z - kab)], (0, 0, -9), dongu=True); yuzey(A.D, 'plastik', [H(.95, .01), H(.7, .03), H(.001, .034)], (0, 0, 9), dongu=True); A.gz = z - kab
def oval(a, b, p=2.4, alt=None, dy=0):
    return lambda t: (math.copysign(abs(cos(t)) ** (2 / p), cos(t)) * a, math.copysign(abs(sin(t)) ** (2 / p), sin(t)) * (b if sin(t) > 0 or alt is None else alt) + dy)
def dir_logo(ad, r=.0215, y=0, cer='krom', en=None, boy=None, kose=36):  # kose 4: baklava, 0: yuvarlak köşeli
    if cer: torna(A.D, cer, [(r + .0018, .004), (r + .0018, -.002), (r + .0004, -.0032), (r - .0006, -.0025)], 40, Matrix.Translation((0, y, A.gz + .0002)), kapa=False)
    etiket(A.D, ad, (0, y, A.gz - .0026), en or r * 2 - .0005, boy or r * 2 - .0005, kose=kose, r=0 if kose else .008)
def dir_tus(sol, sag, x=.1135, y=.006, en=.048, boy=.040, z=-.0128, aci=.03): [etiket(A.D, a, (s * x, y, z), en, boy, (0, 0, s * aci), r=.006) for s, a in ((1, sol), (-1, sag))]
def dir_kol(g, mat='plastik', kab=.002):  # yan kollar: [(x, alt y, üst y)]
    for s in (1, -1): yuzey(A.D, mat, [[(s * x, a, .010), (s * x, a, -.006), (s * x, a + .003, -.0105), (s * x, (a + b) / 2, -.0105 - kab), (s * x, b - .003, -.0105), (s * x, b, -.006), (s * x, b, .010)] for x, a, b in g], (0, 0, -9))
def dir_alt(L, mat='alu', oyuk=0):  # alt kol: [(y, yarı en)]; oyuk: ortası koyu
    yuzey(A.D, mat, [[(-w, y, .006), (-w, y, -.007), (-w + .003, y, -.0108), (0, y, -.0122), (w - .003, y, -.0108), (w, y, -.007), (w, y, .006)] for y, w in L], (0, 0, -9))
    if oyuk: yuzey(A.D, 'mat', [[(-w * oyuk, y, -.0118), (0, y, -.0130), (w * oyuk, y, -.0118)] for y, w in L[:-1]], (0, 0, -9))
def atlas(marka, dz='#2b2b2d', dr='#85888e'):  # her arabada olan küçük parçalar
    A.at('logo', 128, 128, 'logo', marka=marka); A.at('dikis', 512, 16, 'dikis', zemin=dz, renk=[dr]); A.at('hop', 200, 200, 'izgara'); A.at('cam4', 130, 110, 'tus', zemin='#1b1c1e', sat=[['▲▼', '▲▼'], ['▲▼', '▲▼']], b=20)
def vites_kafa(ad='vkafa', n=6): A.at(ad, 90, 90, 'panel', zemin='#17181a', p=[['c', 45, 45, 43, '#202124'], ['l', 20, 45, 70, 45, '#e8eaec', 3], *[['l', x, 28, x, 62, '#e8eaec', 3] for x in (20, 45, 70)], *[['t', t, x, y, 17, '#e8eaec'] for t, x, y in (('1', 20, 17), ('2', 20, 74), ('3', 45, 17), ('4', 45, 74), ('5', 70, 17), ('6' if n > 5 else 'R', 70, 74))]])
def kulakcik(mat='alu', b=1.0): [boru(A.D, mat, [(s * .085, .040, .024), (s * .108, .050, .028), (s * .132, .056, .028), (s * .147, .055, .026)], lambda i: ((.002, .006 * b), (.002, .011 * b), (.002, .0115 * b), (.0018, .007 * b))[i], 10, bas=(0, 1, 0)) for s in (1, -1)]
# ================= GÖSTERGE =================
def kadran(M, ad, x, y, r, tablo, tip, cer='alu', gob='gob', boy=None, ibre=1, z=.002, renk=None, kalin=.0075):
    """tek ibreli yuvarlak kadran. tablo: [[değer, açı]] tepeden saat yönünde derece; tip: hiz|devir|yakit|isi. x sürücünün solu +"""
    N = M @ Matrix.Translation((x, y, 0)); 
    if ad: etiket(A.K, ad, (0, 0, z), 2 * r, 2 * r, M=N, kose=48)
    if cer: torna(A.K, cer, [(r * .955, z + .002), (r * .95, z - kalin), (r * .985, z - kalin - .004), (r * 1.03, z - kalin - .003), (r * 1.055, z - .004), (r * 1.06, z + .004)], 56, N, kapa=False)
    if gob: torna(A.K, gob, [(r * .15, z), (r * .147, z - .008), (r * .12, z - .0095), (.0001, z - .010)], 24, N, kapa=False)
    A.H['ibre'].append({'t': tip, 'x': round(x, 5), 'y': round(y, 5), 'k': round((boy or r * .76) / .052 * ibre, 4), 'a': tablo, **({'r': renk} if renk else {})})
def gosterge(M, arka=(.31, .13), piy=None):
    A.H['gos'] = M; kutu(A.K, 'plastik', (0, -.004, .018), (*arka, .006), M=M, bev=.004)
    if piy: kutu(A.K, 'piyano', (0, piy[2] if len(piy) > 2 else 0, .012), (piy[0], piy[1], .006), M=M, bev=.004)
def dijital(M, en, boy, stil, y=0, cer='piyano', pay=.008):
    """ekran gösterge: canlı tuval (lib/kokpit.js 'dijital')"""
    kutu(A.K, cer, (0, y, .010), (en + 2 * pay, boy + 2 * pay, .010), M=M, bev=.005, seg=3); A.H['gos'] = M; A.H['dij'] = {'en': en, 'boy': boy, 'y': y, 'stil': stil}
def lcd(x, y, en, boy, renk='#ff7a2a', zemin='#0b0705', z=.0011): A.H['lcd'] = {'x': x, 'y': y, 'en': en, 'boy': boy, 'renk': renk, 'zemin': zemin, 'z': z}; kutu(A.K, 'cam', (x, y, z + .002), (en + .004, boy + .004, .002), M=A.H['gos'], bev=0)
A0 = lambda a0, a1, v0, v1: [[v0, a0], [v1, a1]]
