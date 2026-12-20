# Silah modelleri -> assets/chars/guns.glb (sonra: py tools/karakter/paketle.py assets/chars/guns.glb)
# Depo kokunden: blender --python tools/silah/silah.py   (Blender MCP guvenli moduna uygun)
# Olculer oyun eksenindedir: x sol, y yukari, z namlu yonu (metre, oyunda 0.8-0.9 ile olceklenir). Parca adlari: <silah>_govde, _sarjor, _surgu
import bpy, bmesh, math
from mathutils import Vector
KOK = '.'
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
MT = {'celik': (.02, .021, .024), 'celik2': (.045, .047, .052), 'kenar': (.2, .21, .22), 'krom': (.48, .49, .51), 'krom2': (.3, .31, .33), 'ahsap': (.17, .05, .016), 'ahsapk': (.3, .12, .04), 'polimer': (.014, .015, .017), 'yesil': (.07, .095, .04), 'yesilk': (.12, .15, .075), 'lastik': (.008, .008, .008), 'cam': (.004, .012, .03), 'siyah': (.001, .001, .001)}
AD = list(MT); METAL = ('celik', 'celik2', 'kenar', 'krom', 'krom2')
for ad, r in MT.items():
    m = bpy.data.materials.get(ad) or bpy.data.materials.new(ad); m.use_nodes = True; b = [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]; b.inputs['Base Color'].default_value = (r[0], r[1], r[2], 1); b.inputs['Metallic'].default_value = .9 if ad in METAL else 0; b.inputs['Roughness'].default_value = .32 if ad in METAL else .05 if ad == 'cam' else .6
def V(x, y, z): return Vector((x, -z, y))  # oyun ekseni -> blender
def lerp(a, b, t): return a + (b - a) * t
def ekle(bm, t, mat, bev=0, kenar=None, seg=2, aci=.55):  # t: gecici parca; keskin kenarlari yumusat, ana parcaya kat
    bmesh.ops.recalc_face_normals(t, faces=t.faces)
    for f in t.faces: f.material_index = AD.index(mat)
    if bev:
        E = [e for e in t.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > aci]
        bmesh.ops.bevel(t, geom=E, offset=bev, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True, material=AD.index(kenar) if kenar else -1)
    me = bpy.data.meshes.new('gecici'); t.to_mesh(me); t.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)
def prof(bm, P, w, mat, bev=.0015, kenar=None, x=0, delik=(), seg=2):  # yandan gorunus cokgeni (z, y), x yonunde w kalinlik
    t = bmesh.new(); E = []
    for L in (P,) + tuple(delik):
        vs = [t.verts.new(V(x - w / 2, y, z)) for z, y in L]; E += [t.edges.new((vs[i], vs[(i + 1) % len(vs)])) for i in range(len(vs))]
    bmesh.ops.triangle_fill(t, use_beauty=True, use_dissolve=False, edges=E); r = bmesh.ops.extrude_face_region(t, geom=t.faces[:])
    bmesh.ops.translate(t, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=V(w, 0, 0)); ekle(bm, t, mat, bev, kenar, seg)
def loft(bm, KES, mat, bev=0, kenar=None, kapa=True):  # kesitler: ayni sayida V noktasi
    t = bmesh.new(); R = [[t.verts.new(p) for p in K] for K in KES]; n = len(R[0])
    for a, b in zip(R, R[1:]):
        for i in range(n): t.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if kapa: t.faces.new(R[0]); t.faces.new(R[-1])
    ekle(bm, t, mat, bev, kenar)
def torna(bm, Z, mat, y=0, x=0, seg=20, oluk=0, kenar=None, bev=0):  # [(z, yaricap)]: z ekseninde donel
    K = []
    for z, r, *o in Z: K.append([V(x + math.cos(i / seg * math.tau) * (r - (oluk if o and i % 4 < 2 else 0)), y + math.sin(i / seg * math.tau) * (r - (oluk if o and i % 4 < 2 else 0)), z) for i in range(seg)])
    loft(bm, K, mat, bev, kenar)
def sil(bm, a, b, r, mat, r2=None, seg=12, bev=0, kenar=None):  # iki nokta arasi silindir (oyun ekseni)
    A, B = V(*a), V(*b); d = (B - A).normalized(); u = d.cross(Vector((0, 0, 1)) if abs(d.z) < .9 else Vector((1, 0, 0))).normalized(); v = d.cross(u); r2 = r if r2 is None else r2
    loft(bm, [[p + (u * math.cos(i / seg * math.tau) + v * math.sin(i / seg * math.tau)) * q for i in range(seg)] for p, q in ((A, r), (B, r2))], mat, bev, kenar)
def kure(bm, c, r, mat):
    t = bmesh.new(); bmesh.ops.create_icosphere(t, subdivisions=2, radius=r); bmesh.ops.translate(t, verts=t.verts, vec=V(*c)); ekle(bm, t, mat)
def oval(z, hw, y0, y1, n=20, us=3.2):  # yuvarlak kose kesit
    K = []
    for i in range(n):
        a = i / n * math.tau; c, s = math.cos(a), math.sin(a); K.append(V(math.copysign(abs(c) ** (2 / us), c) * hw, (y0 + y1) / 2 + math.copysign(abs(s) ** (2 / us), s) * (y1 - y0) / 2, z))
    return K
def kesit(bm, P, z0, z1, mat, bev=.0012, kenar=None): loft(bm, [[V(x, y, z) for x, y in P] for z in (z0, z1)], mat, bev, kenar)
def kutu(bm, x0, x1, y0, y1, z0, z1, mat, bev=.0012, kenar=None): kesit(bm, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1, mat, bev, kenar)
def cizgi(bm, P, kal, w, mat, x=0, bev=.001, kenar=None):  # (z, y) yolu boyunca serit (tetik korumasi gibi)
    A, B = [], []
    for i, (z, y) in enumerate(P):
        p, q = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; d = math.hypot(q[0] - p[0], q[1] - p[1]) or 1; n = (-(q[1] - p[1]) / d * kal / 2, (q[0] - p[0]) / d * kal / 2); A.append((z + n[0], y + n[1])); B.append((z - n[0], y - n[1]))
    prof(bm, A + B[::-1], w, mat, bev, kenar, x)
def bitir(bm, ad):
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); me = bpy.data.meshes.new(ad); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o)
    for a in AD: me.materials.append(bpy.data.materials[a])
    for p in me.polygons: p.use_smooth = True
    me.set_sharp_from_angle(angle=.6); print(ad, sum(len(p.vertices) - 2 for p in me.polygons)); return o
def kavis(pts, n=6):  # yumusak egri (Catmull-Rom)
    C = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = pts[max(0, i - 1)], pts[i], pts[i + 1], pts[min(len(pts) - 1, i + 2)]
        for k in range(n):
            t = k / n; C.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3) for a, b, c, d in zip(p0, p1, p2, p3)))
    return C + [pts[-1]]

# ---------- AK-47 ----------
b = bmesh.new()
prof(b, [(.045, .024), (.044, .078), (.056, .089), (.345, .089), (.356, .078), (.356, .034), (.338, .017), (.066, .017)], .044, 'celik', .0018, 'kenar')
for s in (1, -1):  # govde yan kabartmasi, percinler
    prof(b, [(.24, .022), (.24, .05), (.25, .056), (.32, .056), (.33, .05), (.33, .022)], .0015, 'celik', .0005, None, s * .0225)
    for z, y in ((.062, .034), (.062, .056), (.345, .042), (.345, .064), (.215, .026), (.1, .028)): sil(b, (s * .0215, y, z), (s * .0238, y, z), .0038, 'celik2', .003, 10)
YAY = [(math.cos(i / 12 * math.pi) * .0212, .088 + math.sin(i / 12 * math.pi) * .0225) for i in range(13)]
kesit(b, YAY, .052, .318, 'celik', .001, 'kenar')  # ust kapak
for z in (.085, .135, .185): kesit(b, [(x * 1.035, .088 + (y - .088) * 1.05) for x, y in YAY], z, z + .022, 'celik', .0012, 'kenar')
kutu(b, -.006, .006, .096, .106, .043, .055, 'celik2')
kutu(b, -.0195, .0195, .084, .119, .322, .385, 'celik', .003, 'kenar')  # gez yatagi
prof(b, [(.3, .117), (.302, .1215), (.375, .1265), (.383, .121), (.375, .117)], .013, 'celik2', .0006, 'kenar')
for s in (1, -1): kutu(b, s * .0045 - .002, s * .0045 + .002, .12, .1275, .298, .303, 'celik2', .0004)
loft(b, [oval(z, w, y0, y1) for z, w, y0, y1 in ((.357, .021, .036, .083), (.366, .0245, .028, .084), (.4, .0262, .0245, .084), (.45, .0282, .022, .084), (.52, .0262, .0255, .084), (.565, .0235, .031, .083), (.572, .021, .035, .082))], 'ahsap')  # alt el kundagi
for s in (1, -1):
    for y in (.047, .063): loft(b, [oval(z, .0018, y - .0035, y + .0035, 8) for z in (.41, .53)], 'siyah')
    for y in (.047, .063): loft(b, [[p + V(s * .0262, 0, 0) for p in oval(z, .0016, y - .0028, y + .0028, 8)] for z in (.42, .52)], 'siyah')
loft(b, [oval(z, w, y0, y1, 20, 2.4) for z, w, y0, y1 in ((.388, .019, .088, .117), (.396, .0215, .087, .1205), (.47, .0222, .087, .122), (.55, .0212, .087, .12), (.558, .019, .088, .117))], 'ahsap')  # ust el kundagi
loft(b, [oval(z, .0245, .03, .089, 20, 2.8) for z in (.5725, .586)], 'celik', .0015, 'kenar')
torna(b, [(.555, .0105), (.665, .0105)], 'celik', .101)  # gaz tupu
for z in (.6, .62, .64): torna(b, [(z, .0125), (z + .008, .0125)], 'celik', .101, 0, 16, 0, 'kenar', .001)
prof(b, [(.655, .054), (.65, .098), (.658, .114), (.672, .114), (.694, .082), (.698, .054)], .025, 'celik', .002, 'kenar')
torna(b, [(.35, .0125), (.59, .0115), (.6, .0098), (.87, .0092)], 'celik', .066)  # namlu
torna(b, [(.585, .0032), (.85, .0032)], 'celik2', .048, 0, 8); torna(b, [(.85, .0045), (.858, .0045)], 'celik2', .048, 0, 8)  # harbi
prof(b, [(.772, .052), (.768, .084), (.778, .095), (.802, .095), (.812, .084), (.808, .052)], .0235, 'celik', .002, 'kenar')  # arpacik
for s in (1, -1): prof(b, [(.779, .093), (.775, .118), (.78, .128), (.79, .128), (.796, .118), (.8, .093)], .0035, 'celik', .0008, 'kenar', s * .0092)
kutu(b, -.0011, .0011, .093, .1215, .786, .789, 'celik2', 0)
torna(b, [(.866, .0118), (.869, .0132), (.9, .0132), (.903, .012)], 'celik', .066, 0, 20, 0, 'kenar'); kesit(b, [(math.cos(a) * .0132, .066 + math.sin(a) * .0132) for a in [math.pi + i / 8 * math.pi for i in range(9)]], .9, .921, 'celik', .0008, 'kenar')
torna(b, [(.9032, .0062), (.9042, .0062)], 'siyah', .066, 0, 14)
cizgi(b, kavis([(.088, .018), (.09, -.018), (.1, -.029), (.16, -.029), (.192, -.016), (.2, .018)]), .0042, .017, 'celik', 0, .0008, 'kenar')  # tetik korumasi
cizgi(b, kavis([(.13, .02), (.139, .004), (.136, -.012), (.142, -.019)]), .0055, .0075, 'celik2', 0, .001, 'kenar')
prof(b, [(.208, .018), (.205, -.014), (.213, -.02), (.222, -.008), (.224, .018)], .014, 'celik2', .001, 'kenar')  # sarjor kilidi
prof(b, [(.1, .046), (.104, .058), (.24, .078), (.285, .08), (.285, .073), (.25, .07), (.13, .046)], .0028, 'celik2', .0007, 'kenar', -.0238)  # emniyet kolu (sag)
prof(b, [(.092, .02), (.134, .02), (.131, -.004), (.121, -.05), (.111, -.092), (.101, -.103), (.073, -.101), (.066, -.09), (.076, -.04), (.086, -.004)], .032, 'ahsap', .0095, 'ahsap', seg=3)  # kabza
prof(b, [(.052, .084), (.052, .031), (.02, .024), (-.08, -.008), (-.19, -.046), (-.262, -.067), (-.273, .066), (-.2, .07), (-.06, .077)], .041, 'ahsap', .0115, 'ahsap', seg=4)  # dipcik
prof(b, [(-.26, -.069), (-.268, -.07), (-.283, .062), (-.28, .07), (-.271, .069)], .0405, 'celik', .0018, 'kenar')
prof(b, [(.065, .09), (.065, .078), (-.03, .0745), (-.034, .079), (.03, .087)], .016, 'celik', .001, 'kenar')
for z, y in ((-.21, -.056), (.6, .03)): cizgi(b, [(z - .012, y + .004), (z - .01, y - .012), (z + .01, y - .012), (z + .012, y + .004)], .003, .005, 'celik2')  # kayis halkalari
bitir(b, 'ak_govde')
b = bmesh.new(); KES = []; NK = 12  # sarjor: kavisli, yanlari olukluk
for k in range(NK + 1):
    t = k / NK; a = .06 + .62 * t; z = .28 + .02 * t + .1 * t * t; y = .03 - .2 * t; dz, dy = math.cos(a), math.sin(a); der = .0335 + .004 * t
    KES.append([V(w, y + d * der * dy, z + d * der * dz) for d, w in ((-1, .009), (-.9, .0135), (-.55, .0142), (-.5, .0124), (-.28, .0124), (-.23, .0142), (.23, .0142), (.28, .0124), (.5, .0124), (.55, .0142), (.9, .0135), (1, .009), (1, -.009), (.9, -.0135), (.55, -.0142), (.5, -.0124), (.28, -.0124), (.23, -.0142), (-.23, -.0142), (-.28, -.0124), (-.5, -.0124), (-.55, -.0142), (-.9, -.0135), (-1, -.009))])
loft(b, KES, 'celik'); a = .68; ucz, ucy = .28 + .12, .03 - .2; KES = []
for n, g in ((-.001, 1), (.007, 1)): KES.append([V(w * .0165, ucy + d * .041 * math.sin(a) - n * math.cos(a), ucz + d * .041 * math.cos(a) + n * math.sin(a)) for d, w in ((-1, 1), (1, 1), (1, -1), (-1, -1))])
loft(b, KES, 'celik2', .002, 'kenar'); bitir(b, 'ak_sarjor')
b = bmesh.new()  # surgu ve kurma kolu (sagda)
kutu(b, -.0232, -.019, .0745, .0905, .2, .312, 'krom2', .0012, 'kenar'); sil(b, (-.02, .084, .298), (-.05, .087, .303), .0052, 'celik2', .0045, 12, .001, 'kenar'); kure(b, (-.052, .087, .303), .0068, 'celik2'); bitir(b, 'ak_surgu')

# ---------- AWP ----------
b = bmesh.new()
KUN = kavis([(.565, .052), (.57, .03), (.54, .014), (.42, .003), (.27, -.004)], 4) + [(.262, -.008), (.14, -.008), (.13, -.004), (.02, -.004)] + kavis([(.005, -.02), (-.012, -.07), (-.026, -.1), (-.05, -.108), (-.085, -.1), (-.16, -.078), (-.3, -.07), (-.4, -.078), (-.412, -.07)], 3) + kavis([(-.414, .075), (-.4, .088), (-.22, .092), (-.17, .088), (-.11, .074), (-.06, .058), (0, .054), (.2, .054)], 3)
DEL = kavis([(-.052, .022), (-.062, -.02), (-.072, -.062), (-.1, -.066), (-.165, -.044), (-.185, -.005), (-.165, .04), (-.11, .046), (-.07, .038), (-.052, .022)], 3)[:-1]
prof(b, KUN, .05, 'yesil', .007, 'yesil', 0, (DEL,), 3)
loft(b, [oval(z, w, y0, y1, 18, 2.6) for z, w, y0, y1 in ((-.36, .015, .085, .098), (-.35, .02, .08, .108), (-.19, .02, .08, .11), (-.175, .014, .085, .1))], 'yesilk')  # yanak destegi
prof(b, [(-.412, -.08), (-.43, -.079), (-.436, 0), (-.432, .086), (-.413, .088)], .0505, 'lastik', .004)
for z in (-.42, -.427): prof(b, [(z, -.079), (z - .002, -.079), (z - .004, .085), (z - .002, .085)], .0515, 'siyah', 0)
torna(b, [(-.045, .017), (-.04, .0215), (.335, .0215), (.342, .018)], 'celik', .071, 0, 24, 0, 'kenar')  # mekanizma
kutu(b, -.0125, -.0222, .071, .085, .13, .225, 'siyah', 0)
kutu(b, -.0105, .0105, .088, .0995, .0, .29, 'celik', .001, 'kenar')
for i in range(14): kutu(b, -.0112, .0112, .0965, .1012, .008 + i * .02, .018 + i * .02, 'celik', .0008, 'kenar')
torna(b, [(.335, .0165), (.46, .0155)] + [(z, .0142, 1) for z in (.47, .6, .8, .97)] + [(.98, .0132), (1.035, .0128)], 'celik', .071, 0, 24, .0022)  # yivli namlu
torna(b, [(1.032, .0165), (1.036, .0185), (1.135, .0185), (1.14, .0165)], 'celik', .071, 0, 24, 0, 'kenar')  # namlu agzi freni
for z in (1.052, 1.078, 1.104):
    for s in (1, -1): kutu(b, s * .0165, s * .0189, .063, .079, z, z + .014, 'siyah', 0)
torna(b, [(1.1402, .0075), (1.1412, .0075)], 'siyah', .071, 0, 16)
DUR = .156  # durbun
torna(b, [(-.1, .0195), (-.096, .0222), (-.035, .0222), (-.018, .016), (.255, .016), (.29, .0285), (.297, .0295), (.378, .0295), (.382, .0275)], 'celik', DUR, 0, 28)
for z in (-.085, -.075, -.065, -.055): torna(b, [(z, .0232), (z + .005, .0232)], 'lastik', DUR, 0, 28)
for z, r in ((-.1006, .0175), (.3826, .0255)): torna(b, [(z - .0004, r), (z + .0004, r)], 'cam', DUR, 0, 24)
sil(b, (0, DUR + .01, .115), (0, DUR + .04, .115), .0135, 'celik', .0135, 18, .0015, 'kenar'); sil(b, (-.01, DUR, .115), (-.04, DUR, .115), .0135, 'celik', .0135, 18, .0015, 'kenar'); sil(b, (.01, DUR, .115), (.032, DUR, .115), .012, 'celik', .012, 18, .0015, 'kenar')
for z in (.045, .205):  # durbun halkalari
    torna(b, [(z - .009, .0205), (z + .009, .0205)], 'celik', DUR, 0, 24, 0, 'kenar', .001); prof(b, [(z - .009, .1), (z - .009, .142), (z + .009, .142), (z + .009, .1)], .024, 'celik', .0012, 'kenar')
    for s in (1, -1): kutu(b, s * .019, s * .026, DUR - .005, DUR + .005, z - .007, z + .007, 'celik2', .0008)
cizgi(b, kavis([(.125, -.006), (.122, -.034), (.1, -.041), (.045, -.041), (.02, -.034), (.008, -.018)]), .0045, .018, 'yesil', 0, .001)
cizgi(b, kavis([(.06, .0), (.067, -.012), (.063, -.026), (.07, -.032)]), .005, .007, 'celik2', 0, .001, 'kenar')
for s in (1, -1): sil(b, (s * .015, .012, .535), (s * .02, .004, .33), .0068, 'celik', .0068, 12); sil(b, (s * .02, .004, .33), (s * .0205, .0035, .315), .0085, 'lastik', .0085, 12)  # kapali catal ayak
kutu(b, -.02, .02, .002, .022, .53, .556, 'celik', .002, 'kenar')
bitir(b, 'awp_govde')
b = bmesh.new(); prof(b, [(.152, .02), (.25, .02), (.248, -.05), (.24, -.056), (.16, -.05), (.154, -.044)], .032, 'celik', .003, 'kenar')
for s in (1, -1): prof(b, [(.175, -.002), (.23, -.002), (.229, -.042), (.18, -.038)], .0015, 'celik2', .0006, None, s * .016)
bitir(b, 'awp_sarjor')
b = bmesh.new(); torna(b, [(-.098, .009), (-.094, .0125), (-.07, .0125), (-.066, .0138), (.14, .0138)], 'krom2', .071, 0, 20); kutu(b, -.0216, -.0165, .0725, .083, .132, .223, 'krom2', .0008)
sil(b, (-.01, .069, .012), (-.05, .048, .004), .0058, 'celik2', .005, 12); kure(b, (-.057, .044, .002), .0125, 'polimer'); bitir(b, 'awp_surgu')

# ---------- DESERT EAGLE ----------
DE = []  # yukseklik 0.8 ile basilir: cizim rahat olsun diye uzun yapildi
b = bmesh.new(); KZ = [(-.0168, .048), (-.0176, .08), (-.0128, .1), (-.0068, .1085), (.0068, .1085), (.0128, .1), (.0176, .08), (.0168, .048)]
kesit(b, KZ, .052, .2135, 'krom', .0014, 'krom'); kutu(b, -.0055, .0055, .106, .1118, .06, .205, 'krom2', .0008, 'krom')
for i in range(8): kutu(b, -.0062, .0062, .1112, .1126, .066 + i * .017, .074 + i * .017, 'krom2', 0)
torna(b, [(.2137, .0062), (.2147, .0062)], 'siyah', .083, 0, 16); torna(b, [(.212, .0088), (.2152, .0086)], 'krom2', .083, 0, 18)
prof(b, [(.205, .049), (.206, .03), (.196, .021), (.1, .019), (.03, .017), (.02, .0), (.004, -.07), (-.004, -.104), (-.01, -.112), (-.056, -.112), (-.059, -.102), (-.045, -.06), (-.036, -.02), (-.04, .01), (-.058, .026), (-.074, .034), (-.07, .05)], .0315, 'krom', .0024, 'krom')
for s in (1, -1):  # kabza yanaklari
    prof(b, [(.014, .004), (-.002, -.06), (-.012, -.1), (-.05, -.1), (-.039, -.058), (-.03, -.02), (-.032, .006), (-.02, .012), (.008, .012)], .0055, 'polimer', .0022, None, s * .0168, (), 3)
    for i in range(7): prof(b, [(-.004 - i * .0035, -.012 - i * .012), (-.004 - i * .0035, -.015 - i * .012), (-.031 - i * .0028, -.02 - i * .012), (-.031 - i * .0028, -.017 - i * .012)], .0012, 'siyah', 0, None, s * .0196)
    sil(b, (s * .018, .03, -.034), (s * .021, .03, -.034), .0055, 'krom2', .0045, 12); prof(b, [(-.036, .028), (-.034, .034), (-.015, .04), (-.013, .035)], .0035, 'krom2', .0008, None, s * .0185)
    kutu(b, s * .0158, s * .0178, .028, .035, .035, .075, 'krom2', .0008)
cizgi(b, kavis([(.094, .02), (.098, -.004), (.09, -.02), (.06, -.023), (.034, -.019), (.016, -.012)]), .0048, .0125, 'krom', 0, .001)
cizgi(b, kavis([(.05, .018), (.055, .006), (.051, -.006), (.056, -.013)]), .0055, .008, 'krom2', 0, .0012)
prof(b, [(.197, .11), (.2, .1215), (.206, .1215), (.209, .108)], .004, 'celik', .0006)
DE.append(bitir(b, 'deagle_govde'))
b = bmesh.new(); prof(b, [(-.006, -.02), (-.012, -.1), (-.048, -.1), (-.032, -.02)], .022, 'krom2', .001); prof(b, [(.0, -.11), (-.001, -.121), (-.062, -.121), (-.06, -.11)], .031, 'polimer', .0025); DE.append(bitir(b, 'deagle_sarjor'))
b = bmesh.new(); kesit(b, KZ, -.067, .0515, 'krom', .0014, 'krom')  # surgu (arka)
for i in range(7):
    for s in (1, -1): kesit(b, [(s * .0172, .056), (s * .0181, .08), (s * .0165, .087), (s * .016, .056)], -.06 + i * .0065, -.0572 + i * .0065, 'siyah', 0)
kutu(b, -.0178, -.0105, .085, .1005, .012, .05, 'siyah', 0); kutu(b, -.008, .008, .107, .1175, -.058, -.047, 'celik', .0012)
prof(b, [(-.066, .06), (-.07, .084), (-.086, .1), (-.092, .096), (-.083, .078), (-.078, .058)], .009, 'krom2', .0015); DE.append(bitir(b, 'deagle_surgu'))
for o in DE:
    for v in o.data.vertices: v.co.z *= .8
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=KOK + '/assets/chars/guns.glb', export_format='GLB', use_selection=True, export_animations=False, export_image_format='NONE', export_texcoords=False, export_yup=True)
