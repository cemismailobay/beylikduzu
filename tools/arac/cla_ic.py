# Mercedes CLA (C118, AMG Line) ic mekani -> assets/cars/cla_ic.glb (sonra: py tools/karakter/paketle.py assets/cars/cla_ic.glb)
# Depo kokunden: "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P tools/arac/cla_ic.py -- [gorsel]
# Olculer oyunun araba ekseninde (metre): x sol (surucu +x), y yukari, z ileri. Kaynak: Wikimedia Commons C118 ic fotograflari.
# Parcalar: ic_sabit (koltuk, torpido, konsol, tavan), ic_kapi (4 kapi dosemesi, kapiyla doner), ic_direksiyon (yerel: gobek merkez, -z surucuye)
# Oyundaki yerler (CARG.cla): direksiyon M=(0.36, 0.748, 0.181) x ekseninde 0.45 rad, yaricap 0.17; gosterge dashP, harita navP; kapilar bp=-0.175
import bpy, bmesh, math, sys, os
from mathutils import Vector
KOK = '.'
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)
MT = {'deri': '#161617', 'deri2': '#202022', 'kirmizi': '#9c1119', 'dikis': '#d0242c', 'ust': '#1a1a1c', 'alt': '#121213', 'piyano': '#070708', 'gumus': '#8f949a', 'krom': '#c3c7cb',
      'alu': '#7f848a', 'ekran': '#05070a', 'tavan': '#2a2a2c', 'hali': '#111112', 'isik': '#ff2433', 'lastik': '#0a0a0a', 'pedal': '#9da3a9', 'izgara': '#0c0c0d', 'cam': '#0d1116'}
AD = list(MT)
for ad, h in MT.items():
    m = bpy.data.materials.get(ad) or bpy.data.materials.new(ad); r = lin(h); m.diffuse_color = (r[0], r[1], r[2], 1); m.use_nodes = True
    b = [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]; b.inputs['Base Color'].default_value = (r[0], r[1], r[2], 1); b.inputs['Roughness'].default_value = .5
def V(x, y, z): return Vector((x, -z, y))  # oyun ekseni -> blender
def lerp(a, b, t): return a + (b - a) * t
def ekle(bm, t, mat, bev=0, seg=2, aci=.55):
    bmesh.ops.recalc_face_normals(t, faces=t.faces)
    for f in t.faces: f.material_index = AD.index(mat)
    if bev:
        E = [e for e in t.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > aci]
        bmesh.ops.bevel(t, geom=E, offset=bev, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new('gecici'); t.to_mesh(me); t.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)
def loft(bm, KES, mat, bev=0, kapa=True, kapali=True):  # kesitler: ayni sayida nokta (blender Vector)
    t = bmesh.new(); R = [[t.verts.new(p) for p in K] for K in KES]; n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n if kapali else n - 1): t.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if kapa and kapali: t.faces.new(R[0]); t.faces.new(R[-1])
    ekle(bm, t, mat, bev)
def yuz(bm, IZ, mat):  # izgara yuzey: IZ[i][j] oyun noktasi (tek kat)
    t = bmesh.new(); R = [[t.verts.new(V(*p)) for p in s] for s in IZ]
    for a, b in zip(R, R[1:]):
        for i in range(len(a) - 1): t.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    ekle(bm, t, mat)
def kesit(bm, P, z0, z1, mat, bev=.003): loft(bm, [[V(x, y, z) for x, y in P] for z in (z0, z1)], mat, bev)
def kutu(bm, x0, x1, y0, y1, z0, z1, mat, bev=.003): kesit(bm, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1, mat, bev)
def yan(bm, P, x0, x1, mat, bev=.003):  # yandan (z, y) cokgen, x0..x1 kalinlik
    t = bmesh.new(); vs = [t.verts.new(V(x0, y, z)) for z, y in P]; E = [t.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    bmesh.ops.triangle_fill(t, use_beauty=True, use_dissolve=False, edges=E); r = bmesh.ops.extrude_face_region(t, geom=t.faces[:])
    bmesh.ops.translate(t, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=Vector((x1 - x0, 0, 0))); ekle(bm, t, mat, bev)
def sil(bm, a, b, r, mat, r2=None, seg=12, kapa=True):
    A, B = V(*a), V(*b); d = (B - A).normalized(); u = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); v = d.cross(u); r2 = r if r2 is None else r2
    loft(bm, [[p + (u * math.cos(i / seg * math.tau) + v * math.sin(i / seg * math.tau)) * q for i in range(seg)] for p, q in ((A, r), (B, r2))], mat, 0, kapa)
def halka(bm, c, n, R, r, mat, seg=24, rs=6, duz=0):  # c merkez, n eksen (oyun), R buyuk r kesit yaricap; duz: alt duzluk (direksiyon)
    C = V(*c); N = V(*n) - V(0, 0, 0); N.normalize(); u = N.cross(Vector((0, 0, 1)) if abs(N.z) < .9 else Vector((1, 0, 0))).normalized(); w = N.cross(u)
    K = []
    for i in range(seg):
        a = i / seg * math.tau; d = u * math.cos(a) + w * math.sin(a); K.append([C + d * R + (d * math.cos(b) + N * math.sin(b)) * r for b in (k / rs * math.tau for k in range(rs))])
    t = bmesh.new(); RR = [[t.verts.new(p) for p in k] for k in K]
    for i in range(seg):
        a, b = RR[i], RR[(i + 1) % seg]
        for j in range(rs): t.faces.new((a[j], a[(j + 1) % rs], b[(j + 1) % rs], b[j]))
    ekle(bm, t, mat)
def disk(bm, c, n, r, d, mat, seg=20): sil(bm, c, tuple(c[i] + n[i] * d for i in range(3)), r, mat, None, seg)
def oval(hw, hh, cx, cy, n=16, us=3.0):  # yuvarlak kose dikdortgen (x, y)
    P = []
    for i in range(n):
        a = i / n * math.tau; c, s = math.cos(a), math.sin(a); P.append((cx + math.copysign(abs(c) ** (2 / us), c) * hw, cy + math.copysign(abs(s) ** (2 / us), s) * hh))
    return P
def yast(bm, x0, x1, y0, y1, z0, z1, mat, r=.03, rx=0, ry=0, rz=0, o=(0, 0, 0), n=16):  # yumusak yastik: z boyunca oval kesit, egik (o etrafinda donmus)
    hw, hh = (x1 - x0) / 2, (y1 - y0) / 2; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; us = 2 + 6 * (1 - min(1, r / min(hw, hh)))
    K = []
    for z, s in ((z0, .9), (z0 + r * .4, .97), (z0 + r, 1), (z1 - r, 1), (z1 - r * .4, .97), (z1, .9)):
        K.append([don(V(x, y, z), rx, ry, o) for x, y in oval(hw * s, hh * s, cx, cy, n, us)])
    loft(bm, K, mat)
def don(p, rx, ry, o):  # oyun ekseninde: once x ekseni (one egim), sonra y ekseni; o donme merkezi (oyun)
    O = V(*o); q = p - O
    if rx: q = Vector((q.x, q.y * math.cos(rx) - q.z * math.sin(rx), q.y * math.sin(rx) + q.z * math.cos(rx)))  # blender x ekseni
    if ry: q = Vector((q.x * math.cos(ry) - q.y * math.sin(ry), q.x * math.sin(ry) + q.y * math.cos(ry), q.z))
    return q + O
def bitir(bm, ad):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o)
    for a in AD: me.materials.append(bpy.data.materials[a])
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=.7); print(ad, sum(len(p.vertices) - 2 for p in me.polygons)); return o

# ---------- olculer (oyundan: CAR_SPECS.cla + carMesh kutusu) ----------
FL = .19; BELT = .908; ZA = 1.007; CUSH = .488; DZ = -.319; BP = -.175; ZF = .89; ZRK = -1.22
WS = lambda z: .908 + (1.007 - z) * .40   # on cam ic yuzu yuksekligi
CAT = lambda z: 1.27 - max(0, z - .1) * .9 - max(0, -.75 - z) * .22  # tavan doseme alt yuzu (orta); modelin tavan ici 1.30: en az 1.5 cm aralik, yoksa titresir
IW = .775   # kapi dosemesi ic yuzu (bel cizgisi alti)
S = bmesh.new()   # sabit
K = bmesh.new()   # kapilar

# ---------- taban, on duvar, arka sira ayak alti ----------
kutu(S, -.74, .74, FL - .03, FL, -1.25, .95, 'hali', .01)
yan(S, [(.95, FL), (1.0, .55), (.92, .6), (.8, FL + .03)], -.74, .74, 'alt', .01)   # on duvar (torpido alti)
kutu(S, -.74, .74, FL, .36, -1.45, -1.25, 'hali', .02)   # arka koltuk alti
# ---------- torpido ----------
# ust kisim: on camdan ekrana, yumusak siyah; kesit x boyunca degismez, uclarda kapi dosemesine yaslanir
TOP = [(.97, .93), (.8, .975), (.62, 1.0), (.5, 1.0), (.44, .985), (.42, .955), (.43, .925)]
yan(S, TOP + [(.5, .9), (.95, .9)], -.72, .72, 'ust', .012)
# orta kanat: gumus/alu serit (havalandirmalarin oldugu bant), yolcu tarafinda genis
yan(S, [(.43, .925), (.418, .905), (.42, .86), (.45, .84), (.5, .86), (.5, .92)], -.72, .72, 'ust', .006)   # havalandirma bandi (siyah)
yan(S, [(.416, .9), (.414, .885), (.43, .884), (.43, .9)], -.72, -.24, 'alu', .002)   # yolcu tarafi ince alu serit
yan(S, [(.416, .9), (.414, .885), (.43, .884), (.43, .9)], .56, .72, 'alu', .002)     # surucu kapisi tarafi
yan(S, [(.425, .862), (.43, .855), (.47, .835), (.47, .845)], -.72, -.08, 'isik', .0)   # yolcu tarafi kirmizi ortam isigi
yan(S, [(.45, .84), (.47, .80), (.52, .62), (.6, .56), (.75, .5), (.75, .84)], -.72, .72, 'alt', .01)  # alt panel (diz)
kutu(S, -.62, -.18, .66, .78, .505, .52, 'alt', .006)   # torpido gozu kapagi cizgisi
kutu(S, -.44, -.36, .76, .77, .495, .505, 'gumus', .002)  # torpido gozu kolu
# gosterge + ekran: tek cam ust ust iki ekran (ekran govdesi ust kenari 1.07); oyun ustune hiz ve harita ciziyor
kutu(S, -.075, .515, .935, 1.075, .365, .40, 'piyano', .012)
kutu(S, -.068, .508, .942, 1.068, .359, .366, 'cam', .002)
kutu(S, .23, .235, .942, 1.068, .357, .36, 'izgara', 0)   # iki ekran arasi ince cizgi
kutu(S, .04, .36, .92, .94, .38, .44, 'ust', .006)  # ekran ayagi
# turbin havalandirmalar: ortada 3, uclarda 2 (gumus cerceve, kanatli icerik, ortada gobek)
for vx, vy, vz in ((-.165, .88, .418), (0, .88, .418), (.165, .88, .418), (.655, .9, .43), (-.655, .9, .43)):
    halka(S, (vx, vy, vz - .002), (0, 0, -1), .044, .009, 'krom', 22, 6)
    disk(S, (vx, vy, vz + .02), (0, 0, -1), .041, .03, 'izgara', 18)
    for k in range(8): a = k / 8 * math.tau; kutu(S, vx - .004, vx + .004, vy, vy + .036, vz - .006, vz - .002, 'gumus', 0) if False else sil(S, (vx, vy, vz - .004), (vx + math.cos(a) * .036, vy + math.sin(a) * .036, vz - .0), .004, 'alu', .003, 4)
    disk(S, (vx, vy, vz - .012), (0, 0, -1), .011, .008, 'krom', 12)
# klima tuslari (ortada, havalandirmalarin alti): 7 kucuk tus + iki krom cubuk
kutu(S, -.2, .2, .785, .835, .445, .47, 'piyano', .006)
for i in range(7): kutu(S, -.165 + i * .055, -.125 + i * .055, .795, .825, .438, .446, 'gumus', .003)
# ---------- orta konsol ----------
yan(S, [(.47, FL), (.47, .78), (.42, .78), (.3, .6), (.05, .6), (-.1, .64), (-.2, .69), (-.62, .7), (-.66, .66), (-.66, FL)], -.105, .105, 'deri', .012)
kutu(S, -.095, .095, .6, .606, .1, .36, 'piyano', .004)    # bardaklik kapagi
kutu(S, -.06, .06, .606, .61, .14, .22, 'piyano', .002)
yast(S, -.05, .05, .6, .632, -.06, .06, 'piyano', .012)    # dokunmatik ped + el dayama
kutu(S, -.032, .032, .63, .635, -.04, .02, 'piyano', .003)
for sx in (-1, 1): kutu(S, sx * .108 - .003, sx * .108 + .003, .44, .62, -.18, .38, 'alu', .001)   # yan krom serit
yast(S, -.1, .1, .69, .74, -.64, -.18, 'deri2', .02)    # kolcak
kutu(S, -.101, .101, .712, .717, -.62, -.2, 'dikis', 0)
# ---------- pedallar ----------
for px, w, h in ((.29, .09, .07), (.44, .055, .12)):
    yast(S, px - w / 2, px + w / 2, FL + .1, FL + .1 + h, .64, .656, 'pedal', .006, -.5, 0, 0, (px, FL + .1, .65))
    sil(S, (px, FL + .1 + h * .8, .66), (px, .5, .74), .01, 'alt', None, 6)
# ---------- direksiyon kolonu (sabit) ----------
ca, cb = (.36, .748 - .05 * .435 * -1 + 0, .181 + .05), None
sil(S, (.36, .748 - .435 * .06, .181 + .9 * .06), (.36, .748 - .435 * .32, .181 + .9 * .32), .055, 'alt', .065, 14)
sil(S, (.36 + .06, .748 - .435 * .09, .181 + .9 * .09), (.36 + .17, .748 - .435 * .09 + .01, .181 + .9 * .09 - .02), .009, 'alt', None, 6)   # sinyal kolu
sil(S, (.36 - .06, .748 - .435 * .09, .181 + .9 * .09), (.36 - .17, .748 - .435 * .09 + .01, .181 + .9 * .09 - .02), .009, 'alt', None, 6)  # vites kolu (DIRECT SELECT)
# ---------- on koltuklar (AMG Line spor, kafalik govdeyle tek parca, kirmizi orta) ----------
def onkoltuk(x):
    t = .2; o = (x, CUSH, -.37)
    yast(S, x - .25, x + .25, CUSH - .12, CUSH - .02, -.36, .17, 'deri', .04, -.06, 0, 0, (x, CUSH, 0))     # oturak govde
    yast(S, x - .15, x + .15, CUSH - .04, CUSH + .005, -.33, .13, 'kirmizi', .02, -.06, 0, 0, (x, CUSH, 0))  # oturak orta
    for s in (-1, 1): yast(S, x + s * .2 - .05, x + s * .2 + .05, CUSH - .06, CUSH + .05, -.33, .12, 'deri', .035, -.06, 0, 0, (x, CUSH, 0))  # yan destekler
    yast(S, x - .26, x + .26, CUSH - .02, CUSH + .7, -.47, -.36, 'deri', .045, -t, 0, 0, o)   # sirtlik
    yast(S, x - .16, x + .16, CUSH + .05, CUSH + .5, -.375, -.35, 'kirmizi', .02, -t, 0, 0, o)
    for i in range(4): kutu(S, x - .15, x + .15, CUSH + .12 + i * .1, CUSH + .124 + i * .1, -.352, -.346, 'deri', 0) if False else None
    for s in (-1, 1): yast(S, x + s * .21 - .05, x + s * .21 + .05, CUSH + .02, CUSH + .48, -.4, -.33, 'deri', .04, -t, 0, 0, o)  # sirt yan destek
    yast(S, x - .14, x + .14, CUSH + .56, CUSH + .74, -.47, -.37, 'deri', .05, -t, 0, 0, o)    # kafalik (tek parca)
    yast(S, x - .06, x + .06, CUSH + .6, CUSH + .62, -.38, -.365, 'kirmizi', .006, -t, 0, 0, o)
    kutu(S, x - .2, x + .2, FL, CUSH - .12, -.32, .1, 'alt', .01)   # ayak / ray kapagi
    kutu(S, x - .265, x - .255, CUSH - .1, CUSH - .02, -.32, .1, 'alt', .004) if x > 0 else None
for x in (.36, -.36): onkoltuk(x)
# ---------- arka koltuk ----------
RC = .37
yast(S, -.68, .68, RC - .11, RC, -1.28, -.74, 'deri', .05, -.05, 0, 0, (0, RC, -1))
for x in (.36, -.36):
    yast(S, x - .17, x + .17, RC - .03, RC + .012, -1.24, -.79, 'kirmizi', .02, -.05, 0, 0, (0, RC, -1))
    yast(S, x - .28, x + .28, RC, RC + .58, -1.42, -1.27, 'deri', .05, -.3, 0, 0, (x, RC, -1.3))
    yast(S, x - .17, x + .17, RC + .06, RC + .5, -1.29, -1.265, 'kirmizi', .02, -.3, 0, 0, (x, RC, -1.3))
    yast(S, x - .11, x + .11, RC + .52, RC + .66, -1.46, -1.37, 'deri', .04, -.12, 0, 0, (x, RC, -1.3))   # arka kafalik: dik ve alcak, yoksa arka cami deliyor (cam -1.5'te 1.13)
yast(S, -.12, .12, RC + .02, RC + .5, -1.4, -1.3, 'deri', .04, -.3, 0, 0, (0, RC, -1.3))  # orta sirt
kutu(S, -.7, .7, .93, .955, -1.84, -1.45, 'tavan', .01)    # arka raf
for sx in (-1, 1): yast(S, sx * .44 - .07, sx * .44 + .07, .955, .965, -1.7, -1.55, 'izgara', .004)   # raf hoparlor
# ---------- tavan dosemesi, gunes siperlikleri, dikiz aynasi, tavan lambasi ----------
TZ = [.1, .02, -.1, -.3, -.6, -.84]   # -.84: tavan sacı orada biter, daha geriye giden doseme arka cami siyah levha gibi kapatiyordu. on kenar on cama degiyor (z .1'de cam ici 1.27): geride kalinca arada bosluk, ileride kalinca gorusu kapatiyor
TX = [-.6, -.45, -.25, 0, .25, .45, .6]
yuz(S, [[(x, CAT(z) - .05 * (x / .6) ** 2, z) for x in TX] for z in TZ], 'tavan')   # kenar yan camin ust kenarina deger (fazla inince arada isik sizar)
for sx in (-1, 1): yast(S, sx * .36 - .17, sx * .36 + .17, CAT(.06) - .025, CAT(.06) - .008, -.04, .08, 'tavan', .008)   # gunes siperlikleri (katli, camin ust kenarinda)
yast(S, -.12, .12, 1.205, 1.255, .03, .055, 'piyano', .015)   # cercevesiz ayna
kutu(S, -.11, .11, 1.21, 1.25, .028, .03, 'cam', 0)
sil(S, (0, 1.25, .045), (0, CAT(.05), .05), .012, 'alt', None, 6)
yast(S, -.1, .1, CAT(-.1) - .03, CAT(-.1), -.2, -.05, 'alt', .01)   # tavan konsolu
# ---------- direk kaplamalari (A, B, C) ----------
for sx in (-1, 1):
    yuz(S, [[(sx * .73, .92, .98), (sx * .73, .92, .9)], [(sx * .6, 1.24, .2), (sx * .6, 1.24, .1)]], 'tavan')
    yuz(S, [[(sx * .755, .92, BP + .06), (sx * .755, .92, BP - .06)], [(sx * .6, 1.25, BP + .045), (sx * .6, 1.25, BP - .045)]], 'tavan')
    yuz(S, [[(sx * .72, .94, -1.45), (sx * .6, .95, -1.75)], [(sx * .58, 1.15, -1.3), (sx * .5, 1.03, -1.6)]], 'tavan')   # C diregi: govde burada daraliyor, disari tasmasin
    kutu(S, sx * .76 - .01, sx * .76 + .01, .4, .92, BP - .055, BP + .055, 'tavan', .006) if False else yuz(S, [[(sx * .79, .4, BP + .055), (sx * .79, .4, BP - .055)], [(sx * .76, .92, BP + .06), (sx * .76, .92, BP - .06)]], 'tavan')
    kutu(S, sx * .74 - .015, sx * .74 + .015, FL, .34, -1.25, ZF, 'alt', .01)    # esik kaplamasi
    sil(S, (sx * .7, 1.2, BP - .03), (sx * .38, .55, -.42), .012, 'deri', None, 6) if sx > 0 else None   # surucu emniyet kemeri
# ---------- kapi dosemeleri (kapiyla doner) ----------
def dosem(s, z0, z1, on):
    x = s * IW; xi = s * (IW - .07)
    yan(K, [(z0, FL + .06), (z0, BELT - .04), (z1, BELT - .04), (z1, FL + .06)], x, x + s * .025, 'alt', .01)          # pano (govde icinde kalir)
    yan(K, [(z0, BELT - .065), (z0, BELT - .008), (z1, BELT - .008), (z1, BELT - .065)], s * (IW - .05), s * IW, 'deri', .015)  # ust rulo: camin icinde, bel cizgisinin altinda
    yan(K, [(z0 + .03, BELT - .2), (z0 + .03, BELT - .06), (z1 - .03, BELT - .06), (z1 - .03, BELT - .2)], s * (IW - .012), s * IW, 'kirmizi', .006)  # kirmizi orta
    yan(K, [(z0 + .02, BELT - .062), (z0 + .02, BELT - .055), (z1 - .02, BELT - .055), (z1 - .02, BELT - .062)], s * (IW - .016), s * (IW - .006), 'isik', 0)  # ortam isigi
    zk = lerp(z0, z1, .62); yan(K, [(z0 + .08, CUSH + .16), (z0 + .1, CUSH + .21), (z1 - .04, CUSH + .23), (z1 - .02, CUSH + .19)], xi, x, 'deri2', .02)   # kolcak
    yan(K, [(zk - .07, CUSH + .23), (zk - .06, CUSH + .244), (z1 - .07, CUSH + .25), (z1 - .06, CUSH + .232)], s * (IW - .065), s * (IW - .02), 'piyano', .004)  # cam dugmeleri yuvasi
    for i in range(2 if not on else 4): kutu(K, s * (IW - .055) - .01, s * (IW - .055) + .01, CUSH + .245, CUSH + .255, zk + i * .04 - .015, zk + i * .04 + .005, 'gumus', .002) if False else None
    for i in range(2 if not on else 4): yast(K, s * (IW - .05) - .012, s * (IW - .05) + .012, CUSH + .246, CUSH + .256, zk - .03 + i * .035 + (.03 if not on else 0), zk - .01 + i * .035 + (.03 if not on else 0), 'gumus', .004)
    zh = z1 - .2; sil(K, (s * (IW - .005), BELT - .1, zh - .07), (s * (IW - .045), BELT - .1, zh - .02), .009, 'krom', None, 8)  # acma kolu
    sil(K, (s * (IW - .045), BELT - .1, zh - .02), (s * (IW - .045), BELT - .1, zh + .06), .009, 'krom', None, 8)
    if on: yast(K, s * (IW - .02) - .015, s * (IW - .02) + .015, BELT - .14, BELT - .08, z1 - .13, z1 - .04, 'gumus', .01)  # koltuk ayar dugmesi
    zc = z1 - .2 if on else lerp(z0, z1, .45)
    disk(K, (s * (IW + .0), FL + .2, zc), (-s, 0, 0), .075, .012, 'izgara', 20); halka(K, (s * (IW - .006), FL + .2, zc), (-s, 0, 0), .075, .005, 'krom', 22, 4)
    yan(K, [(z0 + .03, FL + .07), (z0 + .03, FL + .1), (z1 - .03, FL + .1), (z1 - .03, FL + .07)], s * (IW - .02), x, 'alt', .006)   # cep
for s in (-1, 1):
    dosem(s, BP + .02, ZF - .03, True)
    dosem(s, ZRK + .06, BP - .02, False)
OS = bitir(S, 'ic_sabit'); OK = bitir(K, 'ic_kapi')

# ---------- direksiyon (yerel: gobek 0, simit XY duzleminde, -z surucuye) ----------
D = bmesh.new(); R = .17
def dyer(x, y, z): return (x, y, z)
# simit: alt duz (AMG), ust ve yanlarda kalin deri
K2 = []
seg = 40
for i in range(seg):
    a = i / seg * math.tau; c, s_ = math.cos(a), math.sin(a); rr = R
    y = s_ * rr; x = c * rr
    if y < -R * .8: y = -R * .8 + (y + R * .8) * .25
    K2.append((x, y))
t = bmesh.new(); RS = 8; RR = []
for i, (x, y) in enumerate(K2):
    p0 = K2[i - 1]; p1 = K2[(i + 1) % seg]; dx, dy = p1[0] - p0[0], p1[1] - p0[1]; L = math.hypot(dx, dy); nx, ny = dy / L, -dx / L
    rr = .02 if y > -R * .7 else .017
    RR.append([t.verts.new(V(x + nx * math.cos(b) * rr, y + ny * math.cos(b) * rr, math.sin(b) * rr * 1.15)) for b in (k / RS * math.tau for k in range(RS))])
for i in range(seg):
    a, b = RR[i], RR[(i + 1) % seg]
    for j in range(RS): t.faces.new((a[j], a[(j + 1) % RS], b[(j + 1) % RS], b[j]))
ekle(D, t, 'deri')
for a0, a1 in ((math.radians(60), math.radians(120)),):
    pass
for sx in (-1, 1):   # yan kollar: dokunmatik tus paneli (siyah, gumus cerceve)
    yast(D, min(sx * .055, sx * .155), max(sx * .055, sx * .155), -.035, .03, -.012, .012, 'deri', .012)
    yast(D, min(sx * .07, sx * .14), max(sx * .07, sx * .14), -.022, .02, -.016, -.011, 'piyano', .006)
    yast(D, min(sx * .072, sx * .138), max(sx * .072, sx * .138), .016, .024, -.017, -.012, 'gumus', .003)
    yast(D, min(sx * .085, sx * .11), max(sx * .085, sx * .11), -.012, .01, -.019, -.015, 'gumus', .004)
for sx in (-1, 1): sil(D, (sx * .02, -.06, -.006), (sx * .03, -R * .78, -.002), .009, 'gumus', None, 6)   # alt cift gumus kol
yast(D, -.075, .075, -.065, .055, -.03, .025, 'deri', .035)   # gobek (hava yastigi)
halka(D, (0, -.005, -.032), (0, 0, -1), .026, .0035, 'krom', 18, 4)   # yildiz cercevesi
for k in range(3): a = math.pi / 2 + k * math.tau / 3; sil(D, (0, -.005, -.034), (math.cos(a) * .024, -.005 + math.sin(a) * .024, -.034), .003, 'krom', .0015, 4)
OD = bitir(D, 'ic_direksiyon')
# direksiyonu oyundaki yerinde gostermek icin (gorsel); disa aktarimda yerel kalir
def dmat():
    from mathutils import Matrix
    return Matrix.Translation(V(.36, .748, .181)) @ Matrix.Rotation(-.45, 4, 'X')

if 'gorsel' in ARG:
    import json
    J = json.load(open(os.path.join(ARG[ARG.index('gorsel') + 1]), encoding='utf-8'))
    def al(g, ad, renk):
        p = g['p']; I = g['i'] or list(range(len(p) // 3)); me = bpy.data.meshes.new(ad)
        me.from_pydata([V(p[i], p[i + 1], p[i + 2]) for i in range(0, len(p), 3)], [], [I[i:i + 3] for i in range(0, len(I), 3)]); o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o)
        m = bpy.data.materials.new(ad); m.diffuse_color = renk; me.materials.append(m); return o
    kab = al(J['paint'], 'kasa', (.03, .05, .12, 1))
    dk = OD.copy(); dk.data = OD.data; bpy.context.scene.collection.objects.link(dk); dk.matrix_world = dmat()
    OD.hide_render = True
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'
    sc.display.shading.show_cavity = True; sc.display.shading.show_shadows = False; sc.render.resolution_x, sc.render.resolution_y = 1280, 720
    sc.world = sc.world or bpy.data.worlds.new('w'); sc.display.shading.background_type = 'WORLD'
    cam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam')); sc.collection.objects.link(cam); sc.camera = cam
    for m in bpy.data.materials:  # onizleme: koyu renkler okunur olsun (oyundaki renkler degismez)
        c = m.diffuse_color; m.diffuse_color = (c[0] ** .55, c[1] ** .55, c[2] ** .55, 1)
    def cek(ad, p, h, fov=70, kes=.01):
        cam.location = V(*p); d = (V(*h) - V(*p)); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(fov); cam.data.clip_start = kes
        sc.render.filepath = os.path.join(ARG[ARG.index('gorsel') + 2], ad + '.png'); bpy.ops.render.render(write_still=True)
    cek('g1_surucu', (.36, 1.1, -.32), (.3, .95, .6), 75)
    cek('g2_yolcu', (-.36, 1.1, -.32), (.2, .9, .6), 80)
    cek('g3_kesit', (3.0, 1.0, -.35), (0, .75, -.35), 55, 2.25)   # sol (surucu) yan kesik
    cek('g4_ust', (0, 3.4, -.35), (0, 0, -.34), 60, 2.2)          # tavan kesik
    cek('g5_arka', (0, 1.05, -1.45), (0, .8, .6), 85)
    cek('g6_kapi', (-.1, 1.0, -.2), (.8, .65, -.3), 85)           # surucu kapisi doseme
else:
    for o in (OS, OK, OD): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=KOK + '/assets/cars/cla_ic.glb', export_format='GLB', use_selection=True, export_animations=False, export_image_format='NONE', export_texcoords=False, export_yup=True, export_apply=True)
