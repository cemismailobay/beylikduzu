# Ofis + 12 arabalık garaj: modeli kurar, ışığını pişirir → assets/ofis/ofis.bin, isik.webp, isik_m.webp (telefon)
# blender -b --factory-startup -P tools/ofis/ofis.py -- [hizli]      (tam ~10 dk, hızlı ~40 sn)
# Ölçüler oyunla ortak: W, D, H, CAM, BOL, KAPI lib/ofis.js içinde de var. Eksenler oyunun ekseni (y yukarı).
import bpy, bmesh, sys, os, math, json, struct, time, random
import numpy as np
from mathutils import Matrix
from PIL import Image
T0 = time.time(); ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; HIZLI = 'hizli' in ARG
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); OUT = os.path.join(KOK, 'assets/ofis'); random.seed(4)
for o in list(bpy.data.objects): bpy.data.objects.remove(o) # hazır küp ve ışık
W, D, H = 34, 17, 3.9; CAM = -5.4; X0, X1, Z0, Z1 = -W / 2, W / 2, -D / 2, D / 2; BX0, BW, BD = -4.7, 3.4, 5.7
lin = lambda c: tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in (int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)))
# ad: renk, parlaklık (0-1: tavandaki ışıkların yansıması), ışık gücü (pişirmede), dünyadaki parlaklık (ekranda)
M = {}
def m(ad, renk, par=0, guc=0): M[ad] = (lin(renk), par, guc); return ad
DUV = m('duvar', '#d9d6cf'); KOYU = m('koyu', '#2a2d31', .25); SIY = m('siyah', '#141619', .3); TAV = m('tavan', '#eeece7'); GTAV = m('gtavan', '#565b61'); GDUV = m('gduvar', '#9b9fa3'); GPAN = m('gpanel', '#3b4046', .15)
EPO = m('epoksi', '#666b70', .95); CIZ = m('cizgi', '#f1f1ec', .8); KIR = m('kirmizi', '#b3261e', .8); SARI = m('sari', '#e8b021', .3); HALI = m('hali', '#4d545c'); KIL = m('kilim', '#b9ad99'); CEV = m('ceviz', '#6b4630', .3); CEV2 = m('ceviz2', '#4c3122', .3)
PAR = [m('parke%d' % i, c, .45) for i, c in enumerate(['#ab8f70', '#a28567', '#b3987a', '#a78a6b', '#9d8265'])]; DERI = m('deri', '#20201f', .3); DERI2 = m('deri2', '#8a5a36', .25); KRE = m('krem', '#e4ded2'); KRE2 = m('krem2', '#cfc7b8'); KROM = m('krom', '#b9bec3', .7); PIR = m('pirinc', '#b08d4a', .6); MER = m('mermer', '#e9e7e3', .6)
YES = [m('yesil%d' % i, c) for i, c in enumerate(['#3f6b35', '#4d7d3e', '#35602f'])]; TOP = m('toprak', '#3b2c20'); LAS = m('lastik', '#17181a'); CEL = m('celik', '#7d8389', .5); BEYM = m('beyaz', '#f3f2ee', .3)
KIT = [m('kitap%d' % i, c) for i, c in enumerate(['#7c2f2a', '#2c4a66', '#d3c7ae', '#3f5a45', '#b98a3b', '#2b2b2e', '#8c8f92'])]
ISG = m('isikG', '#f4f8ff', 0, 15); ISO = m('isikO', '#fff0da', 0, 11); ISC = m('isikC', '#ffdca8', 0, 5); ISP = m('pencere', '#cfe2f5', 0, 1.6); EKR = m('ekran', '#16324a', .3, .4); EKR2 = m('ekran2', '#5fb4e8', 0, .8); KISI = m('kizil', '#ff3b2a', 0, 2.5)
V, F, FM, FN = [], [], [], [] # köşeler (oyun ekseni), yüzler, malzeme, pişirmede yok mu
def ekle(bm, mat, T=Matrix()):
    n = len(V); bm.verts.ensure_lookup_table(); bm.verts.index_update()
    for v in bm.verts: V.append(tuple(T @ v.co))
    for f in bm.faces: F.append([n + v.index for v in f.verts]); FM.append(mat)
    bm.free()
def kutu(x, y, z, w, h, d, mat, pah=0, ry=0, alt=True, seg=2):
    """x, z orta; y ALT kenar"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, h, d), verts=bm.verts)
    if pah: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(pah, w * .48, h * .48, d * .48), segments=seg, profile=.6, affect='EDGES')
    if not alt: bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.y < -.9], context='FACES')
    ekle(bm, mat, Matrix.Translation((x, y + h / 2, z)) @ Matrix.Rotation(ry, 4, 'Y'))
def sil(x, y, z, r, h, mat, n=20, r2=None, eks='y', pah=0):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h)
    if pah: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) < 1e-5], offset=pah, segments=2, profile=.6, affect='EDGES')
    R = {'y': Matrix.Rotation(-math.pi / 2, 4, 'X'), 'z': Matrix(), 'x': Matrix.Rotation(math.pi / 2, 4, 'Y')}[eks]; ekle(bm, mat, Matrix.Translation((x, y + (h / 2 if eks == 'y' else 0), z)) @ R)
def yuz(P, mat):
    n = len(V); V.extend(P); F.append(list(range(n, n + len(P)))); FM.append(mat)
def yer(x0, z0, x1, z1, y, mat, yuk=True):
    P = [(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)]; yuz(P if yuk else P[::-1], mat)
def yazi(t, x, y, z, boy, mat, ry=0, yat=False, kal=.03):
    """ry 0: +z'ye bakar; yat: yerde, okuma yönü ry"""
    c = bpy.data.curves.new('y', 'FONT'); c.body = t; c.size = boy; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.extrude = 0 if yat else kal / 2; c.resolution_u = 3; c.font = YF
    o = bpy.data.objects.new('y', c); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = o.evaluated_get(dg).to_mesh(); bm = bmesh.new(); bm.from_mesh(me); bpy.data.objects.remove(o)
    ekle(bm, mat, Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ (Matrix.Rotation(-math.pi / 2, 4, 'X') if yat else Matrix()))
YF = bpy.data.fonts.load('/usr/share/fonts/truetype/freefont/FreeSansBoldOblique.ttf')

# ---------- kabuk ----------
yer(CAM, Z0, X1, Z1, 0, EPO); yer(X0, Z0, CAM, Z1, -.002, m('derz', '#120d0a')) # derz yalnız pişerken var; oyunda altına düz renk serilir (lib/ofis.js), yoksa ince aralık siyah nokta nokta görünür
z = Z0 # parke: 22 cm tahtalar, şaşırtmalı
while z < Z1 - .01:
    e = min(.24, Z1 - z); x = X0 - random.random() * 1.6
    while x < CAM:
        a, b = max(X0, x), min(CAM, x + 1.8)
        if b > a: yer(a + .002, z + .002, b - .002, z + e - .002, .001, random.choice(PAR))
        x += 1.8
    z += e
def duvar(a, b, mat, y0=0, y1=H): yuz([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], mat)
duvar((X0, Z0), (CAM, Z0), DUV); duvar((CAM, Z0), (X1, Z0), GDUV); duvar((X1, Z0), (X1, Z1), GDUV); duvar((X1, Z1), (CAM, Z1), GDUV); duvar((CAM, Z1), (X0, Z1), DUV); duvar((X0, Z1), (X0, Z0), ISP, .32, H - .35); duvar((X0, Z1), (X0, Z0), KOYU, 0, .32); duvar((X0, Z1), (X0, Z0), KOYU, H - .35, H)
yer(X0, Z0, CAM, Z1, H, TAV, False); yer(CAM, Z0, X1, Z1, H, GTAV, False)
# pencere kayıtları ve denizlik
for i in range(8): kutu(X0 + .06, .3, Z0 + .04 + i * (D - .08) / 7, .12, H - .62, .07, SIY, .01)
kutu(X0 + .14, .28, 0, .28, .05, D, MER, .012); kutu(X0 + .07, 2.75, 0, .1, .05, D, SIY, .01)
# süpürgelik
for x0, x1, mt in ((X0, CAM, BEYM), (CAM, X1, SIY)):
    for s in (-1, 1): kutu((x0 + x1) / 2, 0, s * (Z1 - .012), x1 - x0, .1, .024, mt)
# ---------- cam bölme (camın kendisi oyunda çizilir) ----------
for z in (Z0 + .04, -5.7, -3.4, -1.15, 1.15, 3.4, 5.7, Z1 - .04): kutu(CAM, 0, z, .09, H, .07, SIY, .008)
for y in (0, 2.55, H - .1):
    for s in (-1, 1): kutu(CAM, y, s * (1.15 + Z1) / 2, .09, .08 if y else .1, Z1 - 1.15, SIY, .008)
kutu(CAM, 2.55, 0, .09, .08, 2.3, SIY, .008); kutu(CAM, H - .1, 0, .09, .1, 2.3, SIY, .008); kutu(CAM, 0, 0, .16, .012, 2.24, CEL)

# ---------- GARAJ ----------
for i in range(7): # bölme çizgileri
    x = BX0 + i * BW
    for s in (-1, 1): yer(x - .05, min(s * Z1, s * (Z1 - BD)) + (.03 if s < 0 else 0), x + .05, max(s * Z1, s * (Z1 - BD)) - (.03 if s > 0 else 0), .003, CIZ)
for s in (-1, 1):
    yer(BX0 - .05, s * (Z1 - BD) - .05, BX0 + 6 * BW + .05, s * (Z1 - BD) + .05, .0045, KIR)
    for i in range(6):
        x = BX0 + BW * (i + .5); no = i + 1 if s < 0 else i + 7
        yazi('%02d' % no, x, .0045, s * (Z1 - BD - .42), .5, CIZ, 0 if s < 0 else math.pi, True)
        # duvar: koyu pano, ışık çizgisi, numara, takoz
        kutu(x, .1, s * (Z1 - .03), BW - .16, 2.35, .06, GPAN, .012); yazi('%02d' % no, x, 1.72, s * (Z1 - .075), .72, BEYM, 0 if s < 0 else math.pi)
        kutu(x, 1.06, s * (Z1 - .075), BW - .5, .035, .03, KISI); kutu(x, .003, s * (Z1 - .32), 1.7, .1, .14, SARI, .03)
    kutu(BX0 + 3 * BW, 2.52, s * (Z1 - .05), 6 * BW, .05, .1, CEL, .01)
def altigen(cx, cz, r): return [(cx + r * math.cos(math.pi / 3 * k), cz + r * math.sin(math.pi / 3 * k)) for k in range(6)]
R6 = 1.36; kenar = set() # tavanda altıgen ışık ağı (lib/ofis.js aynı ağı yerde yansıtır)
for a in range(-2, 12):
    for b in range(-6, 7):
        cx, cz = CAM + 2.25 + a * 1.5 * R6, (b + (a % 2) * .5) * math.sqrt(3) * R6; P = altigen(cx, cz, R6)
        for k in range(6):
            p, q = P[k], P[(k + 1) % 6]
            if all(CAM + .3 < v[0] < X1 - .3 and abs(v[1]) < Z1 - .5 for v in (p, q)): kenar.add(tuple(sorted((tuple(round(c, 2) for c in p), tuple(round(c, 2) for c in q)))))
for p, q in sorted(kenar):
    L = math.dist(p, q); a = -math.atan2(q[1] - p[1], q[0] - p[0]); kutu((p[0] + q[0]) / 2, H - .1, (p[1] + q[1]) / 2, L - .05, .045, .055, ISG, 0, a); kutu((p[0] + q[0]) / 2, H - .055, (p[1] + q[1]) / 2, L + .02, .055, .09, KOYU, 0, a)
print('altıgen', len(kenar))
# araç asansörü (doğu duvarı)
for i in range(22): kutu(X1 - .05, .02 + i * .138, 0, .07, .132, 4.4, CEL, .02, 0, True, 1)
for s in (-1, 1): kutu(X1 - .12, 0, s * 2.35, .24, 3.25, .3, SIY, .015)
kutu(X1 - .12, 3.06, 0, .24, .36, 5, SIY, .015); yazi('ARAÇ ASANSÖRÜ', X1 - .25, 3.24, 0, .24, SARI, -math.pi / 2)
# köşe eşyası: takım dolabı / lastikler
kutu(X1 - .4, .08, -3.6, .6, .92, 1.3, KIR, .02); kutu(X1 - .4, 1, -3.6, .64, .05, 1.34, SIY, .012)
for k in range(5): kutu(X1 - .715, .16 + k * .165, -3.6, .03, .145, 1.2, KIR, .01); kutu(X1 - .745, .26 + k * .165, -3.6, .03, .02, .9, KROM)
kutu(X1 - .4, 1.05, -3.35, .28, .2, .5, SIY, .03); kutu(X1 - .38, 1.05, -3.95, .3, .12, .3, SARI, .03)
for x, z, n in ((X1 - .42, 3.15, 4), (X1 - .42, 3.95, 3)):
    for k in range(n):
        bm = bmesh.new(); P = [(.2, -.105), (.3, -.115), (.34, -.09), (.35, 0), (.34, .09), (.3, .115), (.2, .105)]; g = 24; vs = [[bm.verts.new((r * math.cos(2 * math.pi * j / g), y, r * math.sin(2 * math.pi * j / g))) for r, y in P] for j in range(g)]
        for j in range(g):
            for q in range(len(P)): a, b = vs[j], vs[(j + 1) % g]; bm.faces.new((a[q], a[(q + 1) % 7], b[(q + 1) % 7], b[q]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); ekle(bm, LAS, Matrix.Translation((x, .12 + k * .235, z)))
sil(X1 - .3, 0, -4.75, .09, .5, KIR, 14, pah=.02); sil(X1 - .3, .5, -4.75, .03, .09, SIY, 8) # yangın tüpü

# ---------- OFİS ----------
# kuzey duvar: ceviz çıta, arkasından sızan sıcak ışık, raf
yer0 = -11.6
kutu(yer0, .1, Z0 + .03, 6.4, H - .5, .05, CEV2)
for i in range(58): kutu(yer0 - 3.15 + i * .1105, .1, Z0 + .075, .06, H - .5, .05, CEV)
kutu(yer0, H - .36, Z0 + .07, 6.4, .03, .05, ISC)
for s in (-1, 1): # iki yanda ışıklı kitaplık
    x = yer0 + s * 4.35; w = 2.1
    for q in (-1, 1): kutu(x + q * (w / 2), .02, Z0 + .22, .05, 2.75, .4, CEV2, .006)
    kutu(x, .05, Z0 + .04, w, 2.7, .03, KOYU)
    for k in range(6):
        y = .1 + k * .53; kutu(x, y, Z0 + .22, w, .035, .4, CEV2, .005)
        if 0 < k: kutu(x, y - .014, Z0 + .3, w - .1, .012, .025, ISC)
        if k == 5: break
        q = -w / 2 + .1
        while q < w / 2 - .16:
            t = random.random()
            if t < .72:
                for _ in range(random.randint(3, 7)):
                    b = random.uniform(.028, .05); h = random.uniform(.24, .37)
                    if q + b > w / 2 - .06: break
                    kutu(x + q + b / 2, y + .036, Z0 + .22, b - .003, h, .24, random.choice(KIT)); q += b
                q += random.uniform(.05, .2)
            elif t < .85: sil(x + q + .1, y + .036, Z0 + .22, .07, .2, random.choice((KRE, PIR, KOYU)), 14, .045, pah=.01); q += .3
            else: kutu(x + q + .13, y + .036, Z0 + .22, .24, .3, .03, random.choice((PIR, SIY)), .005); kutu(x + q + .13, y + .06, Z0 + .238, .19, .25, .004, KRE); q += .36
# patron masası (sırtı pencereye değil duvara: oturan cam bölmeden arabaları görür)
MX, MZ = -11.6, -5.2
kutu(MX, .7, MZ, 2.7, .06, 1.05, CEV, .012); kutu(MX, .69, MZ, 2.72, .02, 1.07, SIY, .004)
for s in (-1, 1): kutu(MX + s * 1.18, 0, MZ, .08, .7, .95, SIY, .01)
kutu(MX, .12, MZ + .36, 2.3, .55, .035, CEV2, .008); kutu(MX - .82, .1, MZ - .08, .5, .58, .7, CEV2, .01)
for k in range(3): kutu(MX - .82, .13 + k * .185, MZ - .44, .47, .17, .02, CEV, .005); kutu(MX - .82, .2 + k * .185, MZ - .455, .16, .014, .014, PIR)
kutu(MX, .762, MZ - .12, .95, .006, .5, DERI, .003); kutu(MX + .12, .768, MZ - .16, .42, .014, .14, SIY, .005); kutu(MX + .5, .768, MZ - .14, .065, .03, .11, SIY, .014)
kutu(MX - .1, .76, MZ + .22, .26, .012, .2, SIY, .005); kutu(MX - .1, .77, MZ + .27, .05, .2, .03, SIY, .008); kutu(MX - .1, .9, MZ + .24, .82, .48, .025, SIY, .008); kutu(MX - .1, .915, MZ + .2265, .785, .445, .003, EKR2)
sil(MX - 1.05, .76, MZ + .2, .085, .02, PIR, 20); sil(MX - 1.05, .78, MZ + .2, .012, .34, PIR, 8); sil(MX - 1.05, 1.1, MZ + .2, .15, .17, ISC, 24, .1)
kutu(MX + .95, .762, MZ - .05, .24, .03, .32, KRE, .004, .2); kutu(MX + .97, .79, MZ - .03, .22, .02, .3, KIT[1], .004, -.1); sil(MX + .72, .762, MZ + .2, .04, .1, SIY, 14, pah=.005)
sil(MX + 1.15, .762, MZ + .3, .05, .02, SIY, 16); kutu(MX + .5, .762, MZ + .38, .34, .06, .05, PIR, .008)
def koltuk(x, z, ry, mat, yuks=1, kol=True):
    n = len(V); sil(0, .1, 0, .03, .33, KROM, 12)
    for k in range(5): a = k * 2 * math.pi / 5; kutu(math.sin(a) * .16, .07, math.cos(a) * .16, .045, .035, .32, KROM, .01, a); sil(math.sin(a) * .31, 0, math.cos(a) * .31, .03, .07, SIY, 10)
    kutu(0, .43, 0, .54, .12, .54, mat, .05); kutu(0, .56, .01, .5, .05, .48, mat, .024); kutu(0, .56, -.27, .5, .72 * yuks, .1, mat, .045); kutu(0, .75, -.21, .42, .2 * yuks, .06, mat, .03); kutu(0, 1.0, -.21, .42, .2 * yuks, .06, mat, .03)
    if kol:
        for s in (-1, 1): kutu(s * .31, .62, .02, .06, .035, .38, SIY, .014); kutu(s * .31, .46, -.06, .035, .17, .05, KROM, .008)
    T = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(ry, 4, 'Y')
    from mathutils import Vector
    for i in range(n, len(V)): V[i] = tuple(T @ Vector(V[i]))
koltuk(MX - .05, MZ - .95, .15, DERI, 1.1)
for s in (-1, 1): koltuk(MX + s * .75, MZ + 1.35, math.pi + s * .22, DERI2, .75)
kutu(MX, .004, MZ + .5, 4.4, .012, 3.6, HALI, .004)
# oturma köşesi (güney): kilim, L kanepe, iki koltuk, sehpa, televizyon
KX, KZ = -11.9, 4.6
kutu(KX, .004, KZ, 5.2, .014, 4.2, KIL, .005); kutu(KX, .019, KZ, 4.9, .002, 3.9, KRE2)
def minder(x, z, w, d, yon, mat, uc=(1, 1)): # yon: sırtın olduğu taraf (0 kuzey -z, 1 batı -x)
    g = (w, d) if not yon else (d, w); kutu(x, .1, z, g[0], .2, g[1], mat, .04)
    n = max(1, round(w / .85)); p = w / n
    for i in range(n):
        o = -w / 2 + p * (i + .5); ox, oz = (o, .08) if not yon else (.08, o); sx, sz = (p - .015, d - .2) if not yon else (d - .2, p - .015); kutu(x + ox, .3, z + oz, sx, .16, sz, mat, .05, 0, True, 3)
        bx, bz = (o, -d / 2 + .2) if not yon else (-d / 2 + .2, o); kutu(x + bx, .42, z + bz, (p - .03) if not yon else .2, .4, .2 if not yon else (p - .03), mat, .07, 0, True, 3)
    bx, bz = (0, -d / 2 + .06) if not yon else (-d / 2 + .06, 0); kutu(x + bx, .1, z + bz, w if not yon else .14, .62, .14 if not yon else w, mat, .04)
    for s, v in ((-1, uc[0]), (1, uc[1])):
        if v: kutu(x + (s * (w / 2 + .08) if not yon else 0), .1, z + (0 if not yon else s * (w / 2 + .08)), .17 if not yon else d, .5, d if not yon else .17, mat, .05, 0, True, 3)
    for a in (-1, 1):
        for b in (-1, 1): sil(x + a * (g[0] / 2 - .08), 0, z + b * (g[1] / 2 - .08), .02, .1, SIY, 8)
minder(KX - .3, KZ - 1.6, 2.7, .95, 0, KRE); minder(KX - 2.1, KZ + .25, 2.5, .95, 1, KRE)
for x, z, c, r in ((KX - 1.2, KZ - 1.62, DERI2, .3), (KX + .7, KZ - 1.6, KOYU, -.25), (KX - 2.02, KZ + 1.05, KOYU, 1.3)): kutu(x, .46, z, .42, .4, .13, c, .06, r, True, 3)
sil(KX - .1, .3, KZ + .15, .62, .035, MER, 40, pah=.008); sil(KX - .1, .02, KZ + .15, .05, .28, PIR, 12); sil(KX - .1, .015, KZ + .15, .34, .02, PIR, 30); sil(KX + .75, .42, KZ + .55, .34, .03, SIY, 30, pah=.006); sil(KX + .75, .02, KZ + .55, .035, .4, SIY, 10); sil(KX + .75, .015, KZ + .55, .22, .02, SIY, 24)
kutu(KX - .25, .336, KZ + .25, .3, .02, .22, KIT[1], .004, .3); kutu(KX - .24, .356, KZ + .26, .26, .02, .2, KIT[4], .004, .12); sil(KX + .15, .336, KZ - .02, .09, .06, KROM, 18, .13); sil(KX + .75, .45, KZ + .55, .035, .08, BEYM, 14)
# tv duvarı
kutu(KX, .1, Z1 - .04, 5, 3.1, .08, KOYU, .01); kutu(KX, .28, Z1 - .28, 3.6, .34, .42, CEV, .012); kutu(KX, .26, Z1 - .26, 3.4, .012, .3, ISC)
kutu(KX, 1.0, Z1 - .115, 2.45, 1.4, .05, SIY, .008); kutu(KX, 1.03, Z1 - .1425, 2.38, 1.34, .004, EKR)
kutu(KX, .62, Z1 - .24, 1.1, .08, .1, SIY, .02); kutu(KX - 1.4, .62, Z1 - .28, .3, .03, .22, KIT[0], .004); sil(KX + 1.4, .62, Z1 - .28, .07, .22, KRE, 16, .04, pah=.01)
# ikram dolabı ve kahve makinesi (doğu, cam bölmenin önü)
IX, IZ = CAM - .42, -6.9
kutu(IX, .06, IZ, .6, .84, 2, CEV, .01); kutu(IX, .9, IZ, .64, .04, 2.06, MER, .008); kutu(IX - .31, .5, IZ, .012, .012, 1.9, PIR); kutu(IX - .31, .1, IZ, .01, .76, .012, SIY)
kutu(IX + .05, .94, IZ - .5, .4, .4, .36, KROM, .03); kutu(IX - .1, 1.0, IZ - .5, .2, .22, .3, SIY, .015); kutu(IX - .1, 1.24, IZ - .5, .12, .06, .3, KIR, .01); sil(IX - .1, .955, IZ - .5, .03, .06, BEYM, 12)
for i in range(4): sil(IX - .05 + (i % 2) * .1, .94, IZ + .05 + (i // 2) * .11, .035, .08, BEYM, 12)
for i, c in enumerate((YES[0], DERI2, KRE)): sil(IX + .08, .94, IZ + .5 + i * .13, .038, .24, c, 14, pah=.01); sil(IX + .08, 1.18, IZ + .5 + i * .13, .015, .09, c, 10)
# bitkiler
def bitki(x, z, boy=1.0):
    sil(x, 0, z, .17, .42, KRE, 22, .22, pah=.012); sil(x, .40, z, .2, .015, TOP, 20)
    for i in range(int(16 * boy)):
        a = i * 2.4 + random.random() * .5; eg = random.uniform(.25, .95); L = random.uniform(.75, 1.15) * boy; g = random.uniform(.07, .11); mt = random.choice(YES); pr = []
        for k in range(6): t = k / 5; r = .04 + math.sin(eg) * L * t ** 1.25; y = .4 + math.cos(eg * t) * L * t; gn = g * math.sin(math.pi * min(.97, .12 + t * .88)) ; pr.append((x + math.cos(a) * r, y, z + math.sin(a) * r, -math.sin(a) * gn, math.cos(a) * gn))
        for k in range(5):
            p, q = pr[k], pr[k + 1]; A = [(p[0] - p[3], p[1], p[2] - p[4]), (p[0] + p[3], p[1], p[2] + p[4]), (q[0] + q[3], q[1], q[2] + q[4]), (q[0] - q[3], q[1], q[2] - q[4])]; yuz(A, mt); yuz(A[::-1], mt)
bitki(X0 + .75, Z0 + .8, 1.25); bitki(X0 + .75, Z1 - .8, 1.2); bitki(CAM - .5, -1.75, 1.0); bitki(CAM - .5, 1.75, 1.0)
# kişi asansörü (güney duvarı): çıkış
AX = -7.1
kutu(AX, 0, Z1 - .03, 1.9, 2.55, .06, SIY, .01)
for s in (-1, 1): kutu(AX + s * .4, .02, Z1 - .07, .78, 2.3, .04, KROM, .008)
kutu(AX, 2.38, Z1 - .075, .3, .09, .02, KISI); kutu(AX + 1.12, 1.1, Z1 - .02, .1, .22, .03, KROM, .008); sil(AX + 1.12, 1.24, Z1 - .04, .02, .01, ISO, 12, eks='z')
kutu(AX, .003, Z1 - .75, 1.7, .014, 1.0, KOYU, .004)
# tavan: çizgi ışıklar, ceviz çıta ada, sarkıt
for z in (-6.9, -3.4): kutu(-11.6, H - .05, z, 6.6, .04, .1, ISO)
for z in (2.5, 6.7): kutu(-11.6, H - .05, z, 6.6, .04, .1, ISO)
kutu(-6.9, H - .05, 0, .1, .04, 14.5, ISO)
for i in range(26): kutu(-14.7 + i * .25, H - .16, .0 - .45, .05, .14, 3.4, CEV)
for x in (KX - .9, KX, KX + .9): sil(x, H - 1.05, KZ + .1, .004, 1.05, SIY, 6); sil(x, H - 1.3, KZ + .1, .14, .25, PIR, 24, .05); sil(x, H - 1.306, KZ + .1, .12, .008, ISO, 20)

# ---------- pişirme ışıkları: ince tüpler gürültü yapar, yerlerine aynı yerde alan ışıkları (tüpler oyunda parlak görünür) ----------
def alan(x, y, z, w, d, guc, renk, yon=(0, -1, 0)):
    L = bpy.data.lights.new('a', 'AREA'); L.shape = 'RECTANGLE'; L.size, L.size_y = w, d; L.energy = guc; L.color = lin(renk); o = bpy.data.objects.new('a', L); o.location = (x, -z, y); from mathutils import Vector; o.rotation_euler = Vector((yon[0], -yon[2], yon[1])).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o)
alan(5.8, H - .2, 0, 21, 15, 1750, '#f4f8ff'); alan(5.8, 1.6, 0, 20, 14, 260, '#e9eefc', (0, 1, 0))
for z in (-6.9, -3.4, 2.5, 6.7): alan(-11.6, H - .08, z, 6.6, .3, 115, '#fff0da')
alan(-6.9, H - .08, 0, .3, 14.5, 200, '#fff0da'); alan(X0 + .3, 1.95, 0, 3.2, 16, 420, '#dbe8f8', (1, 0, 0)); alan(-11.6, H - .4, Z0 + .22, 6.4, .06, 45, '#ffd9a0', (0, -1, -.25)); alan(-11.9, .27, Z1 - .5, 3.4, .1, 12, '#ffd9a0', (0, -1, .1))
for x in (KX - .9, KX, KX + .9): alan(x, H - 1.32, KZ + .1, .24, .24, 22, '#ffe2b8')
for s in (-1, 1):
    for k in range(1, 6): alan(yer0 + s * 4.35, .1 + k * .53 - .02, Z0 + .3, 2, .03, 5, '#ffd9a0', (0, -1, -.3))
alan(MX - 1.05, 1.09, MZ + .2, .2, .2, 9, '#ffd9a0')

# ---------- ağ ----------
ADL = list(M); me = bpy.data.meshes.new('ofis'); me.from_pydata([(x, -z, y) for x, y, z in V], [], F); mats = []
for ad in ADL:
    q = bpy.data.materials.new(ad); q.use_nodes = True; N = q.node_tree.nodes; b = next(n for n in N if n.type == 'BSDF_PRINCIPLED'); c, _, g = M[ad]
    b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    me.materials.append(q); mats.append(q)
for i, p in enumerate(me.polygons): p.material_index = ADL.index(FM[i]); p.use_smooth = True
bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(35)); print('üçgen', len(me.polygons))
ob = bpy.data.objects.new('ofis', me); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True); uv = me.uv_layers.new(name='isik'); me.uv_layers.active = uv
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=0, correct_aspect=False, scale_to_bounds=False)
bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
# tavanlar ve düz ışıklar az çözünürlükle yetinsin diye pişmeden küçültme yok; paketleme tek seferde
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='ADD', margin=.0012); bpy.ops.object.mode_set(mode='OBJECT'); print('uv %.0f sn' % (time.time() - T0))
N = 1024 if HIZLI else 2048; im = bpy.data.images.new('isik', N, N, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'
for q in mats: t = q.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; q.node_tree.nodes.active = t
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24 if HIZLI else 96; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (0, 0, 0, 1)
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=6); A = np.empty(N * N * 4, np.float32); im.pixels.foreach_get(A); A = A.reshape(N, N, 4)[::-1, :, :3]; print('piş %.0f sn' % (time.time() - T0))
np.save('/tmp/ofis_isik.npy', A)
# gürültü: kenarı koruyan küçük süzgeç (log uzayında)
g = np.log(A + .02); s = np.zeros_like(g); k = np.zeros(g.shape[:2] + (1,), np.float32); R = 2 if HIZLI else 4
for dy in range(-R, R + 1):
    for dx in range(-R, R + 1): q = np.roll(g, (dy, dx), (0, 1)); f = np.exp(-(dx * dx + dy * dy) / (4 if HIZLI else 14) - ((q - g).mean(2, keepdims=True) / .35) ** 2); s += q * f; k += f
A = np.exp(s / k) - .02; TAVAN = float(np.percentile(A.max(2), 99.3)); A = np.clip(A / TAVAN, 0, 1); S = np.where(A <= .0031308, A * 12.92, 1.055 * np.maximum(A, 1e-9) ** (1 / 2.4) - .055); I = Image.fromarray((S * 255 + .5).astype('u1'))
os.makedirs(OUT, exist_ok=True); I.resize((2048, 2048)).save(OUT + '/isik.webp', quality=82, method=6); I.resize((1024, 1024), Image.LANCZOS).save(OUT + '/isik_m.webp', quality=84, method=6)
# ---------- yaz: konum i16, normal i8, renk+parlaklık u8 (255: ışık veren), uv u16 ----------
n = len(me.loops); vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]; no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); u = np.empty(n * 2, np.float32); me.uv_layers['isik'].data.foreach_get('uv', u); u = u.reshape(-1, 2); mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi); mi = np.repeat(mi, 3)
tut = (mi != ADL.index('pencere')) & (mi != ADL.index('derz')); co, no, u, mi = co[tut], no[tut], u[tut], mi[tut]; co = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1); no = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1); u[:, 1] = 1 - u[:, 1]
C = np.array([[*np.sqrt(M[a][0]), 1 if M[a][2] else M[a][1] * .8] for a in ADL])[mi]; OLC = 32767 / 18
q = np.concatenate([np.round(co * OLC), np.round(no * 127), np.round(C * 255), np.round(np.clip(u, 0, 1) * 65535)], 1).astype(np.int64); t, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.ravel(); dol = lambda b: b + b'\0' * (-len(b) % 4)
hb = json.dumps({'nv': len(t), 'ni': len(inv), 'olc': 1 / OLC, 'tavan': round(TAVAN, 4)}).encode(); hb += b' ' * (-len(hb) % 4)
open(OUT + '/ofis.bin', 'wb').write(struct.pack('<I', len(hb)) + hb + np.concatenate([t[:, :3], np.zeros((len(t), 1), int)], 1).astype('<i2').tobytes() + np.concatenate([t[:, 3:6], np.zeros((len(t), 1), int)], 1).astype('i1').tobytes() + t[:, 6:10].astype('u1').tobytes() + t[:, 10:12].astype('<u2').tobytes() + inv.astype('<u4').tobytes())
print('YAZILDI köşe', len(t), 'üçgen', len(inv) // 3, 'tavan', TAVAN, [(f, os.path.getsize(OUT + '/' + f) // 1024) for f in sorted(os.listdir(OUT))], '%.0f sn' % (time.time() - T0))
if 'bak' in ARG: # Blender'da göz atma
    im.pixels.foreach_set(np.zeros(N * N * 4, np.float32)); sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = 960, 540; cam = bpy.data.objects.new('k', bpy.data.cameras.new('k')); bpy.context.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 20
    from mathutils import Vector
    for i, (p, h) in enumerate([((-6.3, 2.2, 0), (-14, 1, -5)), ((-6.3, 2.2, 0), (-14, .8, 6)), ((-4.6, 2.3, 0), (12, .8, 0)), ((15.5, 2.3, 1), (-8, .8, 0))]):
        P = Vector((p[0], -p[2], p[1])); cam.location = P; cam.rotation_euler = (Vector((h[0], -h[2], h[1])) - P).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = '/tmp/ofis_%d.png' % i; bpy.ops.render.render(write_still=True)
