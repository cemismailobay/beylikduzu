# Ana karakterin kiyafetleri: assets/chars/male.glb govdesinden turetilir, ayni iskelete bagli kalir.
# Depo kokunden: blender --python tools/karakter/kiyafet.py, sonra py tools/karakter/paketle.py   (Blender MCP guvenli moduna uygun: lambda / geri cagirma yok)
# Govde T durusunda, on yuz -Y, kol ekseni X, boy 1.82 m.
# YAP = () hepsini kurar; YAP = ('palto', 'yon', 'kadin', 'aktar') gibi doldurulursa acik sahnede yalniz onlari yeniler
import bpy, bmesh, math
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
YAP = ()
def yap(ad): return not YAP or ad in YAP
KOK = '.'
def ss(a, b, x):
    t = max(0.0, min(1.0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t
def pr(T, x):  # yumusak tablo: [(x, deger), ...]
    for (a, p), (b, q) in zip(T, T[1:]):
        if x <= b: return lerp(p, q, ss(a, b, x))
    return T[-1][1]
def gs(x, m, s): return math.exp(-((x - m) / s) ** 2)
def gur(c, s): return noise.noise(Vector((c.x * s, c.y * s, c.z * s)))
def isaret(x): return 1 if x >= 0 else -1

if yap('govde'):
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    bpy.ops.import_scene.gltf(filepath=KOK + '/assets/chars/male.glb')
    for o in list(bpy.data.objects):
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
GOV = [o for o in bpy.data.objects if o.name.startswith('SuperHero_Male')][0]; ARM = GOV.parent
GB = bmesh.new(); GB.from_mesh(GOV.data); bmesh.ops.remove_doubles(GB, verts=GB.verts, dist=2e-4); bmesh.ops.recalc_face_normals(GB, faces=GB.faces); GB.normal_update(); GB.faces.ensure_lookup_table()
BVH = BVHTree.FromBMesh(GB); GDL = GB.verts.layers.deform.verify()

def mat(ad, renk, rough=.8, metal=0.0):
    m = bpy.data.materials.get(ad) or bpy.data.materials.new(ad); m.use_nodes = True; b = [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]
    b.inputs['Base Color'].default_value = (renk[0], renk[1], renk[2], 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal; return m
MAT = {'ust': mat('ust', (.012, .012, .014), .55), 'rib': mat('rib', (.01, .01, .012), .9), 'fermuar': mat('fermuar', (.78, .79, .82), .25, 1), 'tisort': mat('tisort', (.75, .75, .73), .9), 'dikis': mat('dikis', (.45, .25, .08), .8), 'kot': mat('kot', (.035, .06, .12), .9), 'ayakkabi': mat('ayakkabi', (.03, .03, .035), .6), 'taban': mat('taban', (.8, .8, .78), .7), 'dugme': mat('dugme', (.42, .28, .1), .35, .8), 'ip': mat('ip', (.8, .78, .74), .9), 'mendil': mat('mendil', (.9, .9, .88), .8), 'kravat': mat('kravat', (.1, .008, .02), .5), 'kemer': mat('kemer', (.01, .008, .006), .45), 'corap': mat('corap', (.8, .8, .78), .95)}

def nesne(bm, ad, mats):
    eski = bpy.data.objects.get(ad)
    if eski: bpy.data.objects.remove(eski)
    me = bpy.data.meshes.new(ad); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o)
    for g in GOV.vertex_groups: o.vertex_groups.new(name=g.name)
    for m in mats: me.materials.append(m)
    if mats[0] != GOV.data.materials[0] and not ad.startswith('k_'):  # govdeden kalan isik yonu (ozel normal): kumas duz olsa da kas varmis gibi gorunuyordu
        for n in ('custom_normal', 'sharp_edge', 'sharp_face'):
            if me.attributes.get(n): me.attributes.remove(me.attributes[n])
    for p in me.polygons: p.use_smooth = True
    o.parent = ARM; k = o.modifiers.new('Armature', 'ARMATURE'); k.object = ARM; return o
def kes(bm, co, no): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-5, plane_co=co, plane_no=no, clear_outer=True)
def kenar(bm):  # [(kenar, orta nokta)]
    return [(e, (e.verts[0].co + e.verts[1].co) / 2) for e in bm.edges if e.is_boundary]
def yumusat(bm, n, k=.5, orta_sabit=False):
    for _ in range(n):
        P = []
        for v in bm.verts:
            if orta_sabit and abs(v.co.x) < 1e-4: continue
            N = [e.other_vert(v).co for e in v.link_edges if not v.is_boundary or e.is_boundary]
            if N: P.append((v, v.co.lerp(sum(N, Vector()) / len(N), k)))
        for v, p in P: v.co = p
def disari(bm, off, tur=1):  # govdenin en az off kadar disinda kal
    for _ in range(tur):
        for v in bm.verts:
            c, n, i, d = BVH.find_nearest(v.co); s = (v.co - c).dot(n)
            if s < off: v.co += n * (off - s)
def boyun(bm, rx, ry, cy):  # boyun acikligi: elips silindir icindeki yuzler atilir, kenar elipse oturur
    z0 = 1.43; S = []
    for f in bm.faces:
        c = f.calc_center_median()
        if c.z > 1.57 or c.z > z0 and (c.x / rx) ** 2 + ((c.y - cy) / ry) ** 2 < 1: S.append(f)  # 1.57 ustu: cene ve yuz
    bmesh.ops.delete(bm, geom=S, context='FACES')
    yaka(bm, rx, ry, cy)
def yaka(bm, rx, ry, cy):  # kenar: elips uzerinde, onden arkaya duz egimli halka
    B = [v for v in bm.verts if v.is_boundary and v.co.z > 1.43 and abs(v.co.x) < rx * 2]; my = sum(v.co.y for v in B) / len(B); mz = sum(v.co.z for v in B) / len(B)
    eg = sum((v.co.y - my) * (v.co.z - mz) for v in B) / sum((v.co.y - my) ** 2 for v in B)
    for v in B:
        t = 1 / math.sqrt((v.co.x / rx) ** 2 + ((v.co.y - cy) / ry) ** 2); v.co.x *= t; v.co.y = cy + (v.co.y - cy) * t; v.co.z = mz + eg * (v.co.y - my)
def uzat(bm, E, c, s, d, mi=None):  # kenar halkasini uzat: c merkezine gore s olcek, d kaydirma
    g = bmesh.ops.extrude_edge_only(bm, edges=E)['geom']
    for v in g:
        if isinstance(v, bmesh.types.BMVert): v.co = Vector([c[i] + (v.co[i] - c[i]) * s[i] + d[i] for i in range(3)])
    if mi is not None:
        for f in g:
            if isinstance(f, bmesh.types.BMFace): f.material_index = mi
    K = {v for e in E for v in e.verts}
    return [e for e in g if isinstance(e, bmesh.types.BMEdge) and not (e.verts[0] in K or e.verts[1] in K)]
def temel():
    b = GB.copy()
    for f in b.faces: f.material_index = 0
    return b
def kirisik(bm, D):  # D: kose sirasiyla normal boyunca kayma
    bm.normal_update()
    for v, d in zip(bm.verts, D): v.co += v.normal * d
# govde cevresi (72 aci): kumas gogusten asagi dokulur, beldeki kaslari sarmaz
AY = .02
def halka72(V, z0, yari):
    R = [0.0] * 72
    for v in V:
        if abs(v.co.z - z0) < yari and abs(v.co.x) < .2:
            i = int((math.atan2(v.co.x, v.co.y - AY) + math.pi) / math.tau * 72) % 72; R[i] = max(R[i], math.hypot(v.co.x, v.co.y - AY))
    BOS = [i for i in range(72) if R[i] == 0]
    for _ in range(60):
        for i in BOS: R[i] = max(.1, .5 * (R[i - 1] + R[(i + 1) % 72]))
    for _ in range(12): R = [.5 * R[i] + .25 * (R[i - 1] + R[(i + 1) % 72]) for i in range(72)]
    return R
GOGUS = halka72(GB.verts, 1.32, .03)
def gogus(t, T=GOGUS):
    k = (t + math.pi) / math.tau * 72; return lerp(T[int(k) % 72], T[(int(k) + 1) % 72], k % 1)
def cevre(c, r_yeni, w):
    t = math.atan2(c.x, c.y - AY); rn = lerp(math.hypot(c.x, c.y - AY), r_yeni, w); c.x = math.sin(t) * rn; c.y = AY + math.cos(t) * rn
def dok(bm, carp):  # carp tablosu: z -> gogus cevresinin kac kati
    for v in bm.verts:
        c = v.co
        if abs(c.x) < .24 and c.z < 1.36: cevre(c, gogus(math.atan2(c.x, c.y - AY)) * pr(carp, c.z), 1 - ss(1.26, 1.36, c.z))
KY, KZ = .07, 1.445
def kolla(bm, prof, yuv=.75, ac=.2):  # kol: verilen yaricapa dogru yuvarlat
    for v in bm.verts:
        c = v.co; a = abs(c.x)
        if a < ac: continue
        dy, dz = c.y - KY, c.z - KZ; r = math.hypot(dy, dz) or 1e-6; k = lerp(r, pr(prof, a), ss(ac, ac + .1, a) * yuv) / r; c.y = KY + dy * k; c.z = KZ + dz * k

# ---------- TEN: kiyafetin ortmedigi govde ----------
def ten():
    for ad in ('ten', 'kol', 'el'):
        b = bmesh.new(); b.from_mesh(GOV.data); S = []
        for f in b.faces:
            c = f.calc_center_median(); a = abs(c.x); tut = {'ten': c.z > 1.57 or c.z > 1.455 and math.hypot(c.x, c.y - .03) < .096, 'kol': .36 < a <= .69, 'el': a > .67}[ad]
            if not tut: S.append(f)
        bmesh.ops.delete(b, geom=S, context='FACES'); nesne(b, ad, [GOV.data.materials[0]])

BZ0, VZ, GAP = .985, 1.27, .058  # bomber: rib ustu, fermuarin acildigi yer, yakadaki yari aciklik
def acik(z): return GAP * ss(VZ, 1.5, z) + .006

X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
# seritler, fermuar disleri, dugme: o an kurulan 'b' parcasina eklenir (BB: onun yuzeyi, dl: agirlik katmani)
SUS = {}  # o an suslenen parca: b (mesh), BB (yuzeyi), dl (agirlik katmani), KV/KT (kumas koseleri)
def basla(b):  # susleri eklemeye hazirla: yuzey, agirlik; kumasin kose sayisini dondurur
    b.normal_update(); KV = list(b.verts); KT = KDTree(len(KV))
    for i, v in enumerate(KV): KT.insert(v.co, i)
    KT.balance(); SUS.update(b=b, BB=BVHTree.FromBMesh(b), dl=b.verts.layers.deform.verify(), KV=KV, KT=KT); return len(KV)
def bagla(v, o=None):  # agirligi en yakin kumas koselerinden al (o: dis kutusunun ortasi, dis butun kalsin)
    dl, KV, KT = SUS['dl'], SUS['KV'], SUS['KT']
    W = {}; T = 0
    for c, i, m in KT.find_n(o or v.co, 3):
        m = 1 / max(m, 1e-4); T += m
        for k, w in KV[i][dl].items(): W[k] = W.get(k, 0) + w * m
    for k, w in W.items():
        if w / T > .01: v[dl][k] = w / T
def kutu(c, X, Y, Z, mi=2):
    b = SUS['b']
    P = [b.verts.new(c + X * i + Y * j + Z * k) for i in (-1, 1) for j in (-1, 1) for k in (-1, 1)]
    for v in P: bagla(v, c)
    for q in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)): b.faces.new([P[j] for j in q]).material_index = mi
def yol_al(P, adim):
    cik = [P[0]]; k = 0.0
    for a, c in zip(P, P[1:]):
        L = (c - a).length; s = adim - k
        while s <= L: cik.append(a.lerp(c, s / L)); s += adim
        k = (k + L) % adim
    return cik
def serit(P, yan, g, kal=.0025, mi=1):
    b, BB = SUS['b'], SUS['BB']
    once = None
    for p in P:
        n = BB.find_nearest(p)[1]; n = n if n.y < 0 else -n; a = [b.verts.new(p + n * kal - yan * g), b.verts.new(p + n * (kal + .0015)), b.verts.new(p + n * kal + yan * g)]
        for v in a: bagla(v)
        if once:
            for j in (0, 1): b.faces.new((once[j], once[j + 1], a[j + 1], a[j])).material_index = mi
        once = a

def izdus(N, yon):  # noktalari (x, z) kumasin on/arka yuzune dusur
    BB = SUS['BB']
    Q = []
    for x, z in N:
        h = BB.ray_cast(Vector((x, -.5 * yon, z)), Y * yon)
        if h[0]: Q.append(h[0])
    return Q
def dikis(N, yon=1):
    b, BB = SUS['b'], SUS['BB']
    Q = izdus(N, yon)
    for a, c in zip(Q, Q[1:]):
        d = (c - a).normalized(); n = BB.find_nearest((a + c) / 2)[1]; n = n if n.y * yon < 0 else -n; y = d.cross(n).normalized() * .0011; P = [b.verts.new(q + n * .0016 + y * s) for q, s in ((a, -1), (a, 1), (c, 1), (c, -1))]
        for v in P: bagla(v)
        b.faces.new(P).material_index = 1
def on_y(x, z):  # kumasin on yuzu; on acikliga denk gelirse yanindan bak
    BB = SUS['BB']
    for d in (0, .01, -.01, .02, -.02, .035, -.035):
        h = BB.ray_cast(Vector((x + d, -.5, z)), Y)
        if h[0] and h[0].y < .02: return h[0].y
    return None
def yuz(P, mi):  # yuz, one bakar
    b = SUS['b']
    f = b.faces.new(P); f.normal_update(); f.material_index = mi; f.smooth = True
    if f.normal.y > 0: f.normal_flip()
def levha(KOSE, nx, nz, kalk, mi):  # 4 kosesi (x, z) verilen kumas parcasi: one yatar, kalk kadar kabarik
    b = SUS['b']
    G = []; son = -.1
    for j in range(nz + 1):
        s = []
        for i in range(nx + 1):
            u, w = i / nx, j / nz; x = lerp(lerp(KOSE[0][0], KOSE[1][0], u), lerp(KOSE[3][0], KOSE[2][0], u), w); z = lerp(lerp(KOSE[0][1], KOSE[1][1], u), lerp(KOSE[3][1], KOSE[2][1], u), w); y = on_y(x, z); son = son if y is None else y
            kn = min(u, 1 - u, w, 1 - w) < 1e-6; v = b.verts.new((x, son - (kalk * .45 if kn else kalk), z)); bagla(v); s.append(v)
        G.append(s)
    for j in range(nz):
        for i in range(nx): yuz((G[j][i], G[j][i + 1], G[j + 1][i + 1], G[j + 1][i]), mi)
def yaprak(A, B, mi):  # yaka yapragi: A ic kenar, B dis kenar (x, z) noktalari; kalin ve kenari belli durur
    b = SUS['b']; once = None; son = -.1
    for (x0, z0), (x1, z1) in zip(A, B):
        s = []
        for u, kal in ((0, .005), (.3, .015), (.72, .016), (.97, .014), (1, .001)):
            x, z = lerp(x0, x1, u), lerp(z0, z1, u); y = on_y(x, min(z, 1.53)); son = son if y is None else y; v = b.verts.new((x, son - kal, z)); bagla(v); s.append(v)
        if once:
            for j in range(4): yuz((once[j], once[j + 1], s[j + 1], s[j]), mi)
        once = s
def dugme(x, z, r, mi=2, kalk=.004):
    b = SUS['b']
    y = on_y(x, z) - kalk; H = []
    for rr, dy in ((r, .003), (r, -.0025), (r * .78, -.0035), (r * .66, -.001)):
        s = [b.verts.new((x + math.cos(i / 10 * math.tau) * rr, y + dy, z + math.sin(i / 10 * math.tau) * rr)) for i in range(10)]; H.append(s)
        for v in s: bagla(v, Vector((x, y, z)))
    for A, B in zip(H, H[1:]):
        for i in range(10): yuz((A[i], A[(i + 1) % 10], B[(i + 1) % 10], B[i]), mi)
    yuz(H[-1], mi)
def ip(N, g, kalk, mi):  # (x, z) noktalari boyunca sarkan ip
    b = SUS['b']
    once = None
    for x, z in N:
        y = on_y(x, z) - kalk; s = [b.verts.new((x + a * g, y + c * g, z)) for a, c in ((-1, 0), (0, -1), (1, 0))]
        for v in s: bagla(v)
        if once:
            for j in (0, 1): yuz((once[j], once[j + 1], s[j + 1], s[j]), mi)
        once = s
def bitir(ad, MT, nk=0, dis=0):  # nk: kumasin kose sayisi (sonrasi sus), dis: 2. malzeme fermuar disi
    b = SUS['b']
    o = nesne(b, ad, MT); o['nk'] = nk or len(o.data.vertices); o['dis'] = dis; return o

# ---------- PANTOLONLAR ----------
def pantolon(ad):
    BAC = {'kot': [(.06, .083), (.2, .079), (.45, .084), (.62, .092), (.84, .1)], 'esofman': [(.06, .068), (.15, .07), (.24, .086), (.45, .09), (.62, .096), (.84, .1)], 'kumas': [(.06, .084), (.2, .082), (.45, .086), (.62, .094), (.84, .1)]}[ad]  # bacak yaricapi
    b = temel(); kes(b, (0, 0, .945), (0, 0, 1)); kes(b, (0, 0, .15 if ad == 'esofman' else .062), (0, 0, -1)); yumusat(b, 10)
    for v in b.verts:
        c = v.co; sx = isaret(c.x)
        if c.z > .84: continue
        cx = .114 * sx; cy = pr([(.06, .088), (.3, .086), (.55, .045), (.8, .03)], c.z); dx, dy = c.x - cx, c.y - cy; r = math.hypot(dx, dy) or 1e-6
        k = lerp(r, pr(BAC, c.z), (1 - ss(.66, .84, c.z)) * .8) / r; c.x = cx + dx * k; c.y = cy + dy * k
        if c.x * sx < .004 and c.z < .8: c.x = .004 * sx
    disari(b, .008, 2); yumusat(b, 2); disari(b, .008)
    for v in b.verts:  # ag: govdeninki cok yukarida, ince vucutta bacak arasi aciliyordu
        if abs(v.co.x) < .07 and .76 < v.co.z < .93: v.co.z -= .045 * (1 - abs(v.co.x) / .07) * ss(.93, .88, v.co.z) * ss(.76, .8, v.co.z)
    ON_Y = {}
    for v in b.verts:
        if .045 < abs(v.co.x) < .1 and .78 < v.co.z: h = round(v.co.z / .03); ON_Y[h] = min(ON_Y.get(h, 1), v.co.y)
    for v in b.verts:  # on orta: iki uyluk arasina cokmesin, on kapak duz dursun
        c = v.co; y = ON_Y.get(round(c.z / .03), 1)
        if abs(c.x) < .06 and c.y < .02 and y < c.y: c.y = lerp(c.y, y + .006 * (1 - abs(c.x) / .06), ss(.79, .86, c.z))
    yumusat(b, 3)
    for v in b.verts:
        if v.co.z < .78 and abs(v.co.x) < .004: v.co.x = .004 * isaret(v.co.x)
    if ad == 'kot': bmesh.ops.subdivide_edges(b, edges=[e for e in b.edges if max(v.co.z for v in e.verts) < .22 or .4 < (e.verts[0].co.z + e.verts[1].co.z) / 2 < .66], cuts=1, use_grid_fill=True)
    D = []
    for v in b.verts:
        c = v.co; on = c.y < .06
        D.append(.009 * gs(c.z, .11, .05) * math.sin(c.z * 150 + gur(c, 12) * 4) + .006 * gs(c.z, .53, .06) * math.sin(c.z * 95 + gur(c, 9) * 5) * (.5 if on else 1) + .004 * gur(c, 9) + .006 * gs(c.z, .84, .06) * math.sin(c.z * 70 + abs(c.x) * 60) * (1 if on else .4))
    if ad == 'kumas':  # utu cizgisi
        D = []
        for v in b.verts:
            c = v.co; t = math.atan2(c.x - .114 * isaret(c.x), c.y - pr([(.06, .088), (.3, .086), (.55, .045), (.8, .03)], c.z)); D.append(.009 * (gs(abs(t), math.pi, .28) + .6 * gs(t, 0, .28)) * (1 - ss(.7, .84, c.z)))
    elif ad == 'esofman': D = [d * .5 for d in D]
    kirisik(b, D); disari(b, .006)
    for v in b.verts:
        if v.co.z < .78 and abs(v.co.x) < .003: v.co.x = .003 * isaret(v.co.x)
        if v.is_boundary and v.co.z < .2: v.co.z = .146 if ad == 'esofman' else .058  # paca duz bitsin
    K = kenar(b)
    for s in (1, -1):
        m = (.114 * s, .088, 0); E = [e for e, c in K if c.z < .2 and c.x * s > 0]
        for k, dz_, mi in (((.8, -.003, 1), (.99, -.03, 1), (.96, -.003, 1), (.9, .01, 1)) if ad == 'esofman' else ((1, -.006, 0), (.97, -.003, 0), (.93, .012, 0))): E = uzat(b, E, m, (k, k, 1), (0, 0, dz_), mi)
    E = [e for e, c in K if c.z > .9]
    for v in {v for e in E for v in e.verts}: v.co.z = .945
    for k, dz_ in ((1.025, .001), (1.0, .006), (.99, .024), (.985, .004), (.96, -.004)): E = uzat(b, E, (0, AY, 0), (k, k, 1), (0, 0, dz_), 0 if ad == 'kot' else 1)  # kemer bandi
    if ad == 'esofman':  # corap: lastik ile ayakkabi arasinda bosluk kalmasin
        g = temel(); kes(g, (0, 0, .2), (0, 0, 1)); kes(g, (0, 0, .07), (0, 0, -1)); disari(g, .004)
        me = bpy.data.meshes.new('gecici'); g.to_mesh(me); g.free(); n = set(b.faces); b.from_mesh(me)
        for f in b.faces:
            if f not in n: f.material_index = 3
        bpy.data.meshes.remove(me)
    nk = basla(b)
    if ad == 'kot':
        dikis([(.004, .944 - .011 * i) for i in range(10)]); dikis([(.034, .944 - .01 * i) for i in range(8)] + [(.031, .862), (.022, .85), (.006, .842)])  # on kapak
        for s in (1, -1):
            for kay in (0, .006): dikis([(s * (.078 + .062 * math.sin(i / 10 * math.pi / 2) - kay), .944 - kay - .066 * (1 - math.cos(i / 10 * math.pi / 2))) for i in range(11)])  # on cepler
            dikis([(s * x, z) for x, z in ((.035, .9), (.135, .905), (.135, .83), (.085, .805), (.035, .825), (.035, .9))], -1); dikis([(s * .04, .893), (s * .13, .898)], -1)  # arka cepler
            q = izdus([(s * .085, .965)], 1)[0]; kutu(q - Y * .003, X * .005, Y * .0025, Z * .021, 0)  # kemer koprusu
        q = izdus([(0, .963)], 1)[0]; kutu(q - Y * .004, X * .008, Y * .002, Z * .008)
    elif ad == 'esofman':
        for s in (1, -1):
            dikis([(s * (.1 + .045 * (i / 9) ** .6), .94 - .012 * i) for i in range(10)]); ip([(s * (.012 + .004 * i / 8), .955 - .014 * i) for i in range(9)], .0032, .004, 2); kutu(Vector((s * .0165, on_y(s * .0165, .835) - .005, .835)), X * .004, Y * .003, Z * .009, 2)
    else:
        for s in (1, -1): dikis([(s * (.1 + .04 * i / 9), .94 - .013 * i) for i in range(10)])
        y = on_y(0, .963); kutu(Vector((0, y - .003, .963)), X * .021, Y * .002, Z * .015, 2); kutu(Vector((0, y - .0045, .963)), X * .014, Y * .002, Z * .008, 1)
    if ad != 'esofman': bmesh.ops.recalc_face_normals(b, faces=[f for f in b.faces if f.material_index == 2])
    bitir(ad, {'kot': [MAT['kot'], MAT['dikis'], MAT['fermuar']], 'esofman': [MAT['kot'], MAT['dikis'], MAT['ip'], MAT['corap']], 'kumas': [MAT['kot'], MAT['kemer'], MAT['fermuar']]}[ad], nk)
def gergin(R, n):  # girintileri doldur: kumas cukura girmez, iki tepe arasinda duz durur
    for _ in range(n): R = [max(R[i], .5 * (R[i - 1] + R[(i + 1) % 72]) + .0003) for i in range(72)]
    return [.5 * R[i] + .25 * (R[i - 1] + R[(i + 1) % 72]) for i in range(72)]

# ---------- IC GIYIM ----------
YK = (0, .025, 0)
def ic_giyim(ad):  # tisort, kazak (balikci), gomlek + ceket altinda gorunen on parcalari (ic_*)
    KOL = .4 if ad == 'tisort' else .655; balikci = ad == 'kazak'
    def yk(bm):
        if not balikci: yaka(bm, .082, .085, .025)
    b = temel(); kes(b, (0, 0, .96), (0, 0, -1)); kes(b, (KOL, 0, 0), (1, 0, 0)); kes(b, (-KOL, 0, 0), (-1, 0, 0))
    if balikci: kes(b, (0, 0, 1.578), (0, -.25, 1))
    else: boyun(b, .082, .085, .025)
    yumusat(b, 14); dok(b, [(.88, .98), (1.1, .95), (1.3, 1.0)]); kolla(b, [(.24, .088), (.4, .088)] if KOL < .5 else [(.24, .084), (.4, .076), (.55, .068), (.66, .052)]); yumusat(b, 3); disari(b, .007, 2); yumusat(b, 1); disari(b, .006)
    kirisik(b, [.010 * (1 - ss(.95, 1.3, v.co.z)) * math.sin(v.co.z * 34 + gur(v.co, 5) * 5) * gur(v.co, 7) + .006 * ss(.2, .3, abs(v.co.x)) * gur(v.co, 14) for v in b.verts]); disari(b, .006); yk(b)
    for v in b.verts:
        if v.is_boundary and v.co.z < 1: v.co.z = .924
    yumusat(b, 6); disari(b, .006)  # sekil verme en sonda: sonra itilen koseler kuyruk sokumunda cukur birakiyordu
    DIL = [gergin(halka72(b.verts, .94 + .03 * i, .022), 25) for i in range(15)]  # govde dilim dilim gerilir: sirt cukuru ve karin kasi kumasa cikmaz
    for v in b.verts:
        c = v.co
        if abs(c.x) < .2 and c.z < 1.36:
            t = math.atan2(c.x, c.y - AY); q = max(0, min(13.99, (c.z - .94) / .03)); i = int(q); cevre(c, lerp(gogus(t, DIL[i]), gogus(t, DIL[i + 1]), q - i), 1 - ss(1.24, 1.35, c.z))
    for v in b.verts:  # etek: kalcanin (pantolonun) disinda duz cember
        if v.co.z < 1.1: t = math.atan2(v.co.x, v.co.y - AY); cevre(v.co, gogus(t, KALCA) + .015 + .004 * math.sin(t * 7), 1 - ss(.98, 1.1, v.co.z))
        if v.is_boundary and v.co.z < 1: v.co.z = .924 + .016 * math.sin(math.atan2(v.co.x, v.co.y - AY)) ** 2  # kisa etek, yanlari hafif yukari kavisli
    for _ in range(4):  # govdenin kivrimindan (kuyruk sokumu) kalan koseler ust uste binip cukur yapiyordu: yuzey boyunca dagit, cakisanlari birlestir
        Q = [(v, sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges)) for v in b.verts if v.co.z < 1.12 and abs(v.co.x) < .2 and not v.is_boundary]
        for v, q in Q: r = math.hypot(v.co.x, v.co.y - AY); m = v.co.lerp(q, .6); t = math.atan2(m.x, m.y - AY); w = 1 - ss(1.04, 1.12, v.co.z); r = max(r, math.hypot(m.x, m.y - AY)); v.co = v.co.lerp(Vector((math.sin(t) * r, AY + math.cos(t) * r, m.z)), w)
    bmesh.ops.remove_doubles(b, verts=[v for v in b.verts if v.co.z < 1.12 and abs(v.co.x) < .2], dist=.006); bmesh.ops.dissolve_degenerate(b, edges=b.edges[:], dist=1e-4)
    yk(b)
    K = kenar(b); E = [e for e, c in K if c.z > 1.44 and abs(c.x) < .2]
    if ad == 'tisort': AD = ((1.015, .002), (.925, .014), (.96, -.006))  # yaka bandi
    elif balikci: AD = ((1.04, .006), (1.09, 0), (1.07, -.02), (1.05, -.022), (.97, -.003))  # katlanmis bogazli yaka
    else: AD = ((.97, .012), (.97, .012), (1.05, .002), (1.07, -.016), (.985, .001))  # gomlek yakasi ayagi (yapraklar asagida)
    for i, (k, dz_) in enumerate(AD):
        E = uzat(b, E, YK, (k, k, 1), (0, 0, dz_))
    E = uzat(b, [e for e, c in K if c.z < .95], (0, AY, 0), (1.012, 1.012, 1), (0, 0, -.001))
    for k, dz_ in ((1, -.02), (.985, -.003), (.96, .014)): E = uzat(b, E, (0, AY, 0), (k, k, 1), (0, 0, dz_))  # once dar bant: golge yalniz kivrimda kalsin
    for s in (1, -1):
        E = [e for e, c in K if c.x * s > KOL - .02]
        for k, dx in (((1.03, .001), (1, .016), (.98, .003), (.95, -.014)) if KOL < .5 else ((1.04, .001), (1, .034), (.97, .003), (.9, -.014))): E = uzat(b, E, (0, KY, KZ), (1, k, k), (s * dx, 0, 0))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); nk = basla(b)
    if ad == 'gomlek':
        levha(((-.014, .93), (.014, .93), (.014, 1.46), (-.014, 1.46)), 2, 14, .003, 0)
        for i in range(6): dugme(0, 1.43 - .088 * i, .0055, 1, .003)
        for s in (1, -1): levha(((s * .006, 1.532), (s * .054, 1.43), (s * .094, 1.495), (s * .076, 1.55)), 4, 4, .012, 0)  # yaka yapragi
    o = bitir(ad, [MAT['tisort'], MAT['ip']], nk)
    q = bmesh.new(); q.from_mesh(o.data); S = []
    for f in q.faces:
        c = f.calc_center_median(); boy = c.z > 1.475 and math.hypot(c.x, c.y - .025) < .125
        if c.z < 1.1 or not boy and (c.y > .03 or abs(c.x) > .16): S.append(f)
    bmesh.ops.delete(q, geom=S, context='FACES')
    for s in (1, -1): kes(q, (.055 * s, 0, 1.3), (.96 * s, 0, -.2 if ad == 'gomlek' else -.27 if ad == 'tisort' else -.33))
    q.normal_update()
    for v in q.verts:  # altinda ten cizilmez: geri cek ki ceketten uc vermesin
        if v.co.z < 1.46: v.co.y += .008 * (1 - ss(1.4, 1.45, v.co.z)) + .014 * (1 - ss(1.2, 1.34, v.co.z))
    i = nesne(q, 'ic_' + ad, [MAT['tisort'], MAT['ip']]); i['nk'] = len(i.data.vertices); i['dis'] = 0
def kravat():
    b = bmesh.new(); b.from_mesh(bpy.data.objects['ic_gomlek'].data); basla(b); n = list(b.faces); once = None
    for z, w, kal in ((1.535, .018, .01), (1.527, .021, .016), (1.495, .0135, .015), (1.49, .012, .011), (1.43, .017, .011), (1.33, .024, .009), (1.25, .028, .003), (1.18, .03, -.004), (1.15, .004, -.008)):
        y0 = on_y(0, min(z, 1.52)); y = (y if y0 is None else y0 - kal); s = [b.verts.new((a * w, y + abs(a) * .004, z)) for a in (-1, 0, 1)]
        for v in s: bagla(v)
        if once:
            for j in (0, 1): yuz((once[j], once[j + 1], s[j + 1], s[j]), 0)
        once = s
    bmesh.ops.delete(b, geom=n, context='FACES'); bitir('kravat', [MAT['kravat']])

# ---------- AYAKKABI (kesitlerle) ----------
def ayakkabi():
    AYK = [v.co for v in GB.verts if v.co.z < .05 and v.co.x > 0]; y0, y1 = min(c.y for c in AYK) - .022, max(c.y for c in AYK) + .014; CX = []
    for k in range(9):
        y = lerp(y0 + .03, y1 - .03, k / 8); s = [c.x for c in AYK if abs(c.y - y) < .02]; CX.append((min(s) + max(s)) / 2 if s else .114)
    GEN = [(0, .004), (.06, .03), (.2, .049), (.36, .053), (.6, .042), (.85, .039), (.96, .028), (1, .006)]; YUK = [(0, .03), (.08, .048), (.25, .062), (.42, .088), (.58, .118), (.97, .112), (1, .1)]; TAB = [(0, .02), (.1, .014), (.5, .014), (1, .022)]
    b = bmesh.new(); dl = b.verts.layers.deform.verify(); gi = {g.name: g.index for g in GOV.vertex_groups}; N = 16; M = 12
    def ayk_kose(sx, t, u, x, y, z):
        q = max(0, min(1, u)) * 8; cx = lerp(CX[min(8, int(q))], CX[min(8, int(q) + 1)], q % 1); v = b.verts.new(((cx + x) * sx, y, z)); k = ss(.22, .42, u); v[dl][gi['ball_' + t]] = 1 - k; v[dl][gi['foot_' + t]] = k; return v
    for sx, t in ((1, 'l'), (-1, 'r')):
        for z0, gg, H, mi in ((.012, 0, YUK, 0), (-.016, .005, TAB, 1)):
            KS = []
            for a in range(N + 1):
                u = a / N; u -= math.sin(u * math.tau) / math.tau * .45; s = []
                for m in range(M + 1):
                    f = m / M * math.pi; c, d = math.cos(f), math.sin(f); s.append(ayk_kose(sx, t, u, math.copysign(abs(c) ** .62, c) * (pr(GEN, u) + gg), lerp(y0, y1, u), z0 + (max(d, 0) ** .7 if mi == 0 else min(1, d * 6)) * (pr(H, u) - z0)))
                KS.append(s)
            for a in range(N):
                for m in range(M): b.faces.new((KS[a][m], KS[a + 1][m], KS[a + 1][m + 1], KS[a][m + 1])).material_index = mi
            for s in (KS[0], KS[-1]): b.faces.new(s).material_index = mi
            if mi: b.faces.new([s[0] for s in KS] + [s[-1] for s in reversed(KS)]).material_index = mi
        for k in range(5):  # bagcik
            u = .3 + k * .055; y = lerp(y0, y1, u); z = pr(YUK, u) - .003; P = []
            for q in (-1, 1):
                for dy, dz in ((-.004, 0), (.004, .003), (.004, .007), (-.004, .004)): P.append(ayk_kose(sx, t, u, q * .02, y + dy, z + dz))
            for q in range(4): b.faces.new((P[q], P[(q + 1) % 4], P[4 + (q + 1) % 4], P[4 + q])).material_index = 1
            for s in (P[:4], P[4:]): b.faces.new(s).material_index = 1
    bmesh.ops.recalc_face_normals(b, faces=b.faces); SUS['b'] = b; bitir('ayakkabi', [MAT['ayakkabi'], MAT['taban']])

# ---------- BOMBER ----------
def bomber():
    b = temel(); kes(b, (0, 0, BZ0), (0, 0, -1)); kes(b, (.655, 0, 0), (1, 0, 0)); kes(b, (-.655, 0, 0), (-1, 0, 0)); boyun(b, .097, .1, .03)
    yumusat(b, 24); dok(b, [(.98, 1.06), (1.04, 1.15), (1.2, 1.1), (1.3, 1.08)]); kolla(b, [(.2, .1), (.3, .09), (.42, .078), (.56, .077), (.62, .074), (.655, .054)], .9); disari(b, .03, 2)  # once kabart, sonra uzun yumusat: kaslar cekete cikmasin, kumas gergin dursun
    for _ in range(3): yumusat(b, 10); disari(b, .016)
    yumusat(b, 8); disari(b, .009)
    bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], dist=1e-4, plane_co=(0, 0, 0), plane_no=(1, 0, 0))
    bmesh.ops.subdivide_edges(b, edges=b.edges[:], cuts=1, use_grid_fill=True); yumusat(b, 3, orta_sabit=True); D = []
    for v in b.verts:
        c = v.co; a = abs(c.x); f = math.atan2(c.z - KZ, c.y - KY); n = gur(c, 8); kol = ss(.24, .3, a)
        r = .0035 * gs(a, .46, .06) * math.sin(a * 135 + math.sin(f) * 1.6 + n * 4) + .004 * gs(a, .62, .03) * math.sin(a * 190 + n * 5)
        g = 0 * gs(c.z, 1.02, .03) * math.sin(math.atan2(c.x, c.y) * 17 + n * 3)
        D.append((r * kol + g * (1 - kol)) * ss(0, .035, a))
    ORTA = [v for v in b.verts if abs(v.co.x) < 1e-4]; kirisik(b, D); disari(b, .009); yaka(b, .097, .1, .03)
    for v in ORTA: v.co.x = 0  # kayan kose ayrilmiyor, fermuar acikliginda kumas kopru kaliyordu
    bmesh.ops.split_edges(b, edges=[e for e in b.edges if all(abs(v.co.x) < 1e-4 and v.co.y < 0 for v in e.verts)])  # orta dikis ayrilir, V acilir
    for v in b.verts:
        c = v.co
        if c.y < .02 and abs(c.x) < .13: c.x += isaret(sum(f.calc_center_median().x for f in v.link_faces)) * acik(c.z) * (1 - abs(c.x) / .13)
    disari(b, .009); K = kenar(b); ON = {v for e, c in K for v in e.verts if v.co.y < -.02 and v.co.z > BZ0 - .01 and abs(v.co.x) < acik(v.co.z) + .004}
    YOL = [Vector(p) for p in sorted([(v.co.z, v.co.y, v.co.x) for v in ON if v.co.x > 0])]
    for p in YOL: p.x, p.z = p.z, p.x
    E = [e for e, c in K if c.z < BZ0 + .003]
    for k, dz in ((.75, -.012), (.3, -.03), (0, -.03)):  # bel lastigi: gogus cevresine dogru toplanir
        E = uzat(b, E, (0, 0, 0), (1, 1, 1), (0, 0, dz), 1)
        for v in {v for e in E for v in e.verts}: cevre(v.co, gogus(math.atan2(v.co.x, v.co.y - AY)) * .97 + .004, k)
        for v in {v for e in E for v in e.verts}:  # kalcada pantolonun disinda kalsin
            c, n, i, m = BVH.find_nearest(v.co); s = (v.co - c).dot(n)
            if s < .03: v.co.x += n.x * (.03 - s); v.co.y += n.y * (.03 - s)
        K2 = {v for e in E for v in e.verts}
        for _ in range(8):  # lastik kenari dalgalanmasin
            Q = [(v, [e.other_vert(v).co for e in v.link_edges if e.is_boundary and e.other_vert(v) in K2]) for v in K2]; Q = [(v, v.co.lerp((N[0] + N[1]) / 2, .5)) for v, N in Q if len(N) == 2]
            for v, q in Q: v.co.x, v.co.y = q.x, q.y
    uzat(b, E, (0, AY, 0), (.95, .95, 1), (0, 0, .008), 1)
    for s in (1, -1):  # bilek lastigi
        E = [e for e, c in K if c.x * s > .645]
        for k, dx in ((.8, .012), (.97, .025), (1, .022), (.88, -.008)): E = uzat(b, E, (0, KY, KZ), (1, k, k), (s * dx, 0, 0), 1)
    E = [e for e, c in K if c.z > 1.45 and abs(c.x) < .16 and math.hypot(c.x / .097, (c.y - .03) / .1) < 1.25 and not (e.verts[0] in ON and e.verts[1] in ON)]
    for k, dz in ((.95, .014), (.97, .016), (.97, .01), (.93, -.006), (.97, -.03)): E = uzat(b, E, (0, .03, 0), (k, k, 1), (0, 0, dz), 1)  # dik yaka
    bmesh.ops.recalc_face_normals(b, faces=b.faces); o = nesne(b, 'bomber', [MAT['ust'], MAT['rib'], MAT['fermuar']])
    o.modifiers.remove(o.modifiers[0]); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = .42; bpy.context.view_layer.update()  # kirisiklar kalir, duz yerler seyrelir
    b = bmesh.new(); b.from_object(o, bpy.context.evaluated_depsgraph_get()); nk = basla(b); BB = SUS['BB']
    TAM = [Vector((YOL[0].x, YOL[0].y + .004, YOL[0].z - d)) for d in (.07, .04)] + YOL; 
    for s in (1, -1):
        Q = [Vector((p.x * s, p.y, p.z)) for p in TAM]; serit(yol_al(Q, .03), X, .009)
        for p in yol_al(Q, .0085): kutu(Vector((p.x - s * (.003 if p.z < VZ else .005), p.y - .0055, p.z + (.004 if s < 0 else 0))), X * .0042, Y * .0022, Z * .0026)
    py = min((abs(p.z - VZ), p.y) for p in YOL)[1]; kutu(Vector((0, py - .010, VZ + .004)), X * .0075, Y * .003, Z * .010); kutu(Vector((0, py - .0135, VZ - .024)), X * .0035, Y * .0012, Z * .018)
    for s in (1, -1):  # cep fermuarlari: ceket yuzeyine izdusum
        a, c = Vector((.085 * s, 0, 1.165)), Vector((.128 * s, 0, 1.045)); Q = []
        for j in range(16):
            h = BB.ray_cast(a.lerp(c, j / 15) - Y * .3, Y)
            if h[0]: Q.append(h[0])
        d = (c - a).normalized(); yan = Vector((d.z, 0, -d.x)); serit(Q[::4] + [Q[-1]], yan, .008, .002)
        for p in Q: kutu(p - Y * .0035, yan * .0042, Y * .002, d * .0026)
        kutu(Q[0] + Vector((0, -.008, -.012)), X * .003, Y * .0012, Z * .015)
    bitir('bomber', [MAT['ust'], MAT['rib'], MAT['fermuar']], nk, 1)

# ---------- HIRKA (kapusonlu, fermuarli), PALTO (kruvaze), TAKIM (ceket) ----------
CK = {  # VZ: onun acildigi yer, GAP: yakadaki yari aciklik, KOL: kol yaricapi, ETEK: (z, kalcadan uzaklik)
    'hirka': dict(VZ=1.36, GAP=.05, dok=[(.98, 1.04), (1.04, 1.1), (1.2, 1.08), (1.3, 1.07)], KOL=[(.2, .098), (.3, .088), (.42, .079), (.56, .074), (.62, .07), (.655, .054)], ETEK=()),
    'palto': dict(VZ=1.31, GAP=.06, dok=[(.98, 1.08), (1.1, 1.07), (1.3, 1.08)], KOL=[(.2, .1), (.3, .091), (.42, .082), (.56, .077), (.655, .072)], ETEK=((.93, .036), (.87, .04), (.81, .042), (.75, .043), (.69, .044), (.63, .045)), DUZ=1.0, BOL=.012),
    'takim': dict(VZ=1.16, GAP=.07, dok=[(.98, 1.03), (1.1, 1.0), (1.3, 1.05)], KOL=[(.2, .093), (.3, .084), (.42, .074), (.56, .068), (.655, .062)], ETEK=((.94, .024), (.89, .024), (.84, .025), (.79, .026)), DUZ=.89, BOL=0)}
def ceket(ad):
    A = CK[ad]; VZ, GAP = A['VZ'], A['GAP']; rib = ad == 'hirka'; TB = .006 if rib else .001
    def ac(z): return GAP * ss(VZ, 1.5, z) + TB
    b = temel(); kes(b, (0, 0, .985), (0, 0, -1)); kes(b, (.655, 0, 0), (1, 0, 0)); kes(b, (-.655, 0, 0), (-1, 0, 0)); boyun(b, .097, .1, .03)
    yumusat(b, 24); dok(b, A['dok']); kolla(b, A['KOL'], .9); disari(b, .03, 2)
    for _ in range(3): yumusat(b, 10); disari(b, .017)
    yumusat(b, 8); disari(b, .012)
    if not rib:  # dusuk bel olmasin: kumas gogusten kalcaya duz iner (DUZ < 1 hafif oturur)
        RG = gergin(halka72(b.verts, 1.3, .03), 40)
        for v in b.verts:
            c = v.co
            if abs(c.x) > .22 or c.z > 1.4: continue
            t = math.atan2(c.x, c.y - AY); u = max(0, min(1, (c.z - .95) / .33)); hedef = lerp(gogus(t, KALCA) + A['ETEK'][0][1], gogus(t, RG) + A['BOL'], u) * lerp(1, A['DUZ'], math.sin(u * math.pi)); r = math.hypot(c.x, c.y - AY)
            if hedef > r: cevre(c, hedef, 1 - ss(1.3, 1.4, c.z))
        yumusat(b, 3); disari(b, .012)
    bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], dist=1e-4, plane_co=(0, 0, 0), plane_no=(1, 0, 0)); D = []
    for v in b.verts:
        c = v.co; a = abs(c.x); f = math.atan2(c.z - KZ, c.y - KY); D.append((.0035 if rib else .0018) * gs(a, .46, .06) * math.sin(a * 135 + math.sin(f) * 1.6 + gur(c, 8) * 4))
    ORTA = [v for v in b.verts if abs(v.co.x) < 1e-4]; kirisik(b, D); disari(b, .012); yaka(b, .097, .1, .03)
    for v in ORTA: v.co.x = 0
    bmesh.ops.split_edges(b, edges=[e for e in b.edges if all(abs(v.co.x) < 1e-4 and v.co.y < 0 for v in e.verts)])
    for v in b.verts:
        c = v.co
        if c.y < .02 and abs(c.x) < .13: c.x += isaret(sum(f.calc_center_median().x for f in v.link_faces)) * ac(c.z) * (1 - abs(c.x) / .13)
    disari(b, .012)
    for v in b.verts:
        if v.is_boundary and .96 < v.co.z < 1.02 and abs(v.co.x) < .3: v.co.z = .985  # etek halkasi kopmasin
    K = kenar(b); ON = {v for e, c in K for v in e.verts if v.co.y < -.02 and v.co.z > .975 and abs(v.co.x) < ac(v.co.z) + .004}
    YOL = [Vector((p[2], p[1], p[0])) for p in sorted([(v.co.z, v.co.y, v.co.x) for v in ON if v.co.x > 0])]
    E = [e for e, c in K if c.z < .988]; gi = {g.name: g.index for g in GOV.vertex_groups}; agr = b.verts.layers.deform.verify()
    if rib:  # bel lastigi
        for k, dz_ in ((.75, -.012), (.3, -.03), (0, -.03)):
            E = uzat(b, E, (0, 0, 0), (1, 1, 1), (0, 0, dz_), 1)
            for v in {v for e in E for v in e.verts}: t = math.atan2(v.co.x, v.co.y - AY); cevre(v.co, max(gogus(t) * .97, gogus(t, KALCA) + .016), k if k else 1)
        uzat(b, E, (0, AY, 0), (.95, .95, 1), (0, 0, .008), 1)
    else:  # etek: uyluklarla birlikte sallanir
        for z, uz in A['ETEK']:
            E = uzat(b, E, (0, 0, 0), (1, 1, 1), (0, 0, 0), 0)
            for v in {v for e in E for v in e.verts}:
                x0 = v.co.x; t = math.atan2(v.co.x, v.co.y - AY); cevre(v.co, gogus(t, KALCA) + uz, 1); v.co.z = z
                if abs(x0) < .02 and v.co.y < 0: v.co.x = x0
                w = .97 * ss(1.0, .84, z); s = ss(-.07, .07, v.co.x); W = v[agr]; W.clear(); W[gi['pelvis']] = 1 - w; W[gi['thigh_l']] = w * s; W[gi['thigh_r']] = w * (1 - s)
        E = uzat(b, E, (0, AY, 0), (.985, .985, 1), (0, 0, -.003), 0); uzat(b, E, (0, AY, 0), (.95, .95, 1), (0, 0, .015), 0)
    for s in (1, -1):  # kol ucu
        E = [e for e, c in K if c.x * s > .645]
        for k, dx in (((.9, .012), (.97, .025), (1, .022), (.88, -.008)) if rib else ((1, .022), (.97, .003), (.9, -.02))): E = uzat(b, E, (0, KY, KZ), (1, k, k), (s * dx, 0, 0), 1 if rib else 0)
    E = [e for e, c in K if c.z > 1.45 and abs(c.x) < .16 and math.hypot(c.x / .097, (c.y - .03) / .1) < 1.25 and not (e.verts[0] in ON and e.verts[1] in ON)]
    if rib:  # kapuson: onde ince rulo, arkada sarkan torba. Profil (disari, yukari)
        AR = [(0, 0), (.004, .034), (.04, .052), (.085, .03), (.105, -.04), (.09, -.105), (.045, -.135), (.012, -.12)]; OP = [(0, 0), (0, .022), (.012, .027), (.02, .016), (.022, 0), (.018, -.014), (.008, -.02), (.001, -.016)]; BAS = {}
        for i in range(1, 8):
            E = uzat(b, E, (0, 0, 0), (1, 1, 1), (0, 0, 0), 0)
            for v in {v for e in E for v in e.verts}:
                p = BAS.get(tuple(round(x, 5) for x in v.co)) or v.co.copy(); t = math.atan2(p.x, p.y - .03); w = ss(.15, 1, (math.cos(t) + 1) / 2); r = lerp(OP[i][0], AR[i][0], w); z = lerp(OP[i][1], AR[i][1], w)
                v.co = Vector((p.x + math.sin(t) * r, p.y + math.cos(t) * r, p.z + z)); BAS[tuple(round(x, 5) for x in v.co)] = p
    else:  # devrik yaka
        for k, dz_ in ((.96, .018), (.98, .016), (1.09, .005), (1.18, -.012), (1.15, -.036), (.97, -.002)): E = uzat(b, E, (0, .03, 0), (k, k, 1), (0, 0, dz_), 1)
    bmesh.ops.recalc_face_normals(b, faces=b.faces); nk = basla(b)
    if rib:
        TAM = [Vector((YOL[0].x, YOL[0].y + .002, YOL[0].z - d)) for d in (.07, .04)] + YOL
        for s in (1, -1):
            Q = [Vector((p.x * s, p.y, p.z)) for p in TAM]; serit(yol_al(Q, .03), X, .009)
            for p in yol_al(Q, .01): kutu(Vector((p.x - s * (.003 if p.z < VZ else .005), p.y - .0055, p.z + (.005 if s < 0 else 0))), X * .0042, Y * .0022, Z * .003)
            levha(((s * .022, 1.0), (s * .15, 1.0), (s * .118, 1.135), (s * .022, 1.135)), 6, 6, .011, 0)  # kanguru cep
            x = s * (ac(1.46) + .012); ip([(x + s * .003 * math.sin(i), 1.46 - .017 * i) for i in range(10)], .0034, .006, 3); kutu(Vector((x, on_y(x, 1.3) - .008, 1.297)), X * .004, Y * .003, Z * .01, 3)
        py = min((abs(p.z - VZ), p.y) for p in YOL)[1]; kutu(Vector((0, py - .010, VZ + .004)), X * .0075, Y * .003, Z * .010); kutu(Vector((0, py - .0135, VZ - .024)), X * .0035, Y * .0012, Z * .018)
        return bitir(ad, [MAT['ust'], MAT['rib'], MAT['fermuar'], MAT['ip']], nk, 1)
    palto = ad == 'palto'; alt = A['ETEK'][-1][0]; u = .074 if palto else .02
    levha(((-.02, alt), (u, alt), (u, VZ + (.03 if palto else .012)), (-.02, VZ)), 5 if palto else 3, 12, .005, 0)  # on kapama: bir yan ustte
    tip, en = (1.462, .105) if palto else (1.402, .084)  # klapa ucu: paltoda yukari sivri, takimda centikli
    for s in (1, -1):
        A0, A1 = [], []
        for n in range(11):
            t = n / 10; z = lerp(VZ - .012, 1.438, t); x = ac(z) - .004; A0.append((s * x, z)); A1.append((s * (x + .003 + en * t ** .85), lerp(VZ - .012, tip, t)))
        yaprak(A0, A1, 1); x = ac(1.45)
        yaprak([(s * lerp(x - .004, .092, n / 4), lerp(1.446, 1.538, n / 4)) for n in range(5)], [(s * lerp(x + (.05 if palto else .058), .148, n / 4), lerp(1.452 if palto else 1.44, 1.512, n / 4)) for n in range(5)], 1)  # ust yaka
        if palto: levha(((s * .1, .99), (s * .118, .985), (s * .152, 1.095), (s * .134, 1.1)), 2, 6, .006, 0)  # egik cep
        else: levha(((s * .07, .955), (s * .138, .96), (s * .138, .992), (s * .07, .987)), 5, 2, .006, 0)  # kapakli cep
    if palto:
        for z in (1.255, 1.135, 1.015):
            for s in (1, -1): dugme(s * .052, z, .0135, 2, .008)
    else:
        for z in (1.125, 1.03): dugme(.004, z, .009, 2, .008)
        levha(((.085, 1.318), (.135, 1.326), (.135, 1.338), (.085, 1.33)), 4, 1, .005, 0); levha(((.09, 1.332), (.13, 1.339), (.122, 1.357), (.1, 1.351)), 3, 2, .004, 3)  # gogus cebi ve mendil
    bitir(ad, [MAT['ust'], MAT['rib'], MAT['dugme'], MAT['mendil']], nk)

# ---------- YON + DISA AKTAR ----------
def alan(p, T, NN):  # yakin 6 kosenin ortalamasi
    n = Vector(); t = 0
    for c, i, m in T.find_n(p, 6): n += NN[i] / max(m, 1e-3); t += 1 / max(m, 1e-3)
    return n / t
def agac(P):
    T = KDTree(len(P))
    for i, p in enumerate(P): T.insert(p, i)
    T.balance(); return T
def komsu(o):
    KOM = [[] for v in o.data.vertices]
    for e in o.data.edges: x, y = e.vertices; KOM[x].append(y); KOM[y].append(x)
    return KOM
def disler(o):  # fermuar disleri: 6 yuz = 1 dis
    D = [p.vertices for p in o.data.polygons if p.material_index == 2]; return [sorted({j for q in D[i:i + 6] for j in q}) for i in range(0, len(D), 6)]
CEKET = ('bomber', 'hirka', 'palto', 'takim'); ICLER = ('tisort', 'kazak', 'gomlek')
# Kumas duz renk: uv'de doku yerine alttaki govdenin yonu durur (oyunda vucut tipi sekli bu yonde kaydirir, etek/yaka kivrimi ve fermuar dagilmaz)
def yon(KUMAS, gb, bvh):  # bomber basta: ic tisort onun yonunu kullanir
    for o in KUMAS:
        while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
        kad = o.name.startswith('k_'); ad = o.name[2:] if kad else o.name; o.data.uv_layers.new(name='yon'); V = o.data.vertices; NN = []; KOM = komsu(o); nk = o['nk']; dis = ad in CEKET
        for v in V:
            n = Vector()
            for w in gb.faces[bvh.find_nearest(v.co)[2]].verts: n += w.normal / max((w.co - v.co).length, 1e-4)
            if v.co.z < 1.05: n.z = 0  # yukari cekme
            NN.append(n.normalized())
        for _ in range(40 if dis else 24 if ad in ICLER else 8):  # yon komsularla ortalanir: kas girintileri iri vucutta kumasi burusturuyordu
            NN = [((NN[i] + sum((NN[j] for j in KOM[i]), Vector()) / max(len(KOM[i]), 1)) / 2).normalized() if KOM[i] and i < nk else NN[i] for i in range(len(V))]
        if dis:
            for i in range(nk):  # on ortada iki yari birbirinden ayrilmasin
                if V[i].co.y < 0: NN[i].x *= ss(0, .07, abs(V[i].co.x)); NN[i].normalize()
        if nk < len(V):
            BN = NN[:nk]; T = agac([V[i].co for i in range(nk)])
            for i in range(nk, len(V)): NN[i] = alan(V[i].co, T, BN).normalized()
            for K in disler(o) if o['dis'] else []:
                n = alan(sum((V[j].co for j in K), Vector()) / len(K), T, BN).normalized()
                for j in K: NN[j] = n
        if ad == 'bomber':  # ceket altindaki on parcalar bunun yonunu kullanir
            for a in [a for a in o.data.attributes if a.name == 'nn']: o.data.attributes.remove(a)
            o.data.attributes.new('nn', 'FLOAT_VECTOR', 'POINT')
            for a, n in zip(o.data.attributes['nn'].data, NN): a.vector = n
        if ad.startswith('ic_') or ad == 'kravat':
            q = bpy.data.objects['k_bomber' if kad else 'bomber']; T = agac([v.co for v in q.data.vertices]); BN = [Vector(a.vector) for a in q.data.attributes['nn'].data]; NN = [alan(v.co, T, BN).normalized() for v in o.data.vertices]
        Y0 = [(math.atan2(n.x, -n.y) / math.pi, 1 - n.z) for n in NN]  # gltf: x, z=-y, y=z; aktarici v'yi 1-v yapar
        uv = o.data.uv_layers['yon'].data
        for l in o.data.loops: uv[l.index].uv = Y0[l.vertex_index]
def aktar(P, arm, dosya):
    for o in bpy.data.objects: o.select_set(False)
    arm.hide_set(False)
    for o in P: o.hide_set(False)  # gizli nesne secilemez, dosyaya girmez
    for o in P + [arm]: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=KOK + '/assets/chars/' + dosya, export_format='GLB', use_selection=True, export_animations=False, export_image_format='NONE', export_vertex_color='NONE', export_yup=True)
    arm.hide_set(True)
def dz(T, x):  # dogrusal tablo
    for (a, p), (b, q) in zip(T, T[1:]):
        if x <= b: return p + (q - p) * (x - a) / (b - a)
    return T[-1][1]
ZT = [(-.1, -.1), (0, 0), (.086, .071), (.542, .535), (.971, .944), (1.072, 1.055), (1.311, 1.291), (1.456, 1.418), (1.52, 1.485), (1.6, 1.55), (1.9, 1.85)]; XT = [(0, 0), (.212, .152), (.463, .392), (.706, .641), (.95, .852)]
GX = [(.06, .97), (.5, .97), (.8, 1.0), (.9, 1.08), (1.0, 1.06), (1.1, .9), (1.2, .86), (1.3, .86), (1.42, .8), (1.5, .84)]
def kadin(c, duz=0):  # erkek durusundaki nokta -> kadin durusundaki nokta (eklem yerleri birebir)
    a = abs(c.x); w = ss(.15, .23, a) * ss(1.26, 1.34, c.z); govde = Vector((c.x * lerp(pr(GX, c.z), .95, duz * (1 - ss(1.25, 1.4, c.z))), AY + (c.y - AY) * .97, dz(ZT, c.z)))
    return govde.lerp(Vector((math.copysign(dz(XT, a), c.x), .056 + (c.y - .07) * .86, 1.418 + (c.z - 1.456) * .86)), w)
# ---------- KADIN: ayni kiyafet, female.glb iskeletine ve govdesine uyarlanir ----------
def bagla_kadin(ad, arm):
    o = bpy.data.objects[ad]; o.parent = arm
    for m in o.modifiers: m.object = arm
def kadin_govde():
    VAR = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=KOK + '/assets/chars/female.glb')
    for o in [o for o in bpy.data.objects if o not in VAR]:
        if o.name.startswith('Icosphere'): bpy.data.objects.remove(o)
        else: o.hide_set(True); o.hide_render = True
    g = [o for o in bpy.data.objects if o.name.startswith('Superhero_Female')][0]
    for ad in ('ten', 'kol', 'el'):
        b = bmesh.new(); b.from_mesh(g.data); S = []
        for f in b.faces:
            c = f.calc_center_median(); a = abs(c.x); tut = {'ten': c.z > 1.53 or c.z > 1.41 and math.hypot(c.x, c.y - .03) < .088, 'kol': .293 < a <= .625, 'el': a > .605}[ad]
            if not tut: S.append(f)
        bmesh.ops.delete(b, geom=S, context='FACES'); nesne(b, 'k_' + ad, [g.data.materials[0]]); bagla_kadin('k_' + ad, g.parent)
KOFF = {'bomber': .015, 'hirka': .017, 'palto': .018, 'takim': .016, 'ic_tisort': -.003, 'ic_kazak': -.003, 'ic_gomlek': -.003, 'kravat': .011, 'tisort': .008, 'kazak': .008, 'gomlek': .009, 'ayakkabi': -1}
def kadina(o, KBVH, arm):
    eski = bpy.data.objects.get('k_' + o.name)
    if eski: bpy.data.objects.remove(eski)
    q = o.copy(); q.data = o.data.copy(); q.name = 'k_' + o.name; bpy.context.scene.collection.objects.link(q); V = q.data.vertices; nk = o['nk']; KOM = komsu(q)
    duz = {'palto': .85, 'takim': .4}.get(o.name, 0); P = [kadin(v.co, duz) for v in V]; OFF = KOFF.get(o.name, .008); E = [Vector() for v in V]; ustu = o.name in CEKET or o.name in ICLER; yay = 20 if o.name in ICLER else 8
    if OFF > -.5:
        for tur in range(7):  # govdenin disina it, itmeyi komsulara yay: kumas gergin kalsin
            for i in range(nk):
                p = P[i] + E[i]; c, n, f, m = KBVH.find_nearest(p); s = (p - c).dot(n)
                of = max(OFF, .034) if ustu and p.z < 1.0 else OFF  # etek kotun kemer bandinin disinda
                if s < of and abs(p.x) < .57: E[i] += n * (of - s)
            if tur < 6:
                for _ in range(yay): E = [(E[i] + sum((E[j] for j in KOM[i]), Vector()) / len(KOM[i])) / 2 if KOM[i] and i < nk else E[i] for i in range(len(V))]
    if nk < len(V):
        T = agac(P[:nk]); EN = E[:nk]
        for i in range(nk, len(V)): E[i] = alan(P[i], T, EN)
        for K in disler(q) if o['dis'] else []:
            e = alan(sum((P[j] for j in K), Vector()) / len(K), T, EN)
            for j in K: E[j] = e
    for v, p, e in zip(V, P, E): v.co = p + e
    bagla_kadin(q.name, arm); return q

# ---------- KUR ----------
KIYAFET = ('bomber', 'hirka', 'palto', 'takim', 'ic_tisort', 'ic_kazak', 'ic_gomlek', 'kravat', 'tisort', 'kazak', 'gomlek', 'kot', 'esofman', 'kumas', 'ayakkabi')  # bomber basta: ic parcalar onun yonunu kullanir
if yap('govde'): ten(); ayakkabi()
for ad in ('kot', 'esofman', 'kumas'):
    if yap(ad): pantolon(ad)
KALCA = gergin(halka72(bpy.data.objects['kot'].data.vertices, .92, .07), 60)  # etek pantolonun disinda dursun
for ad in ('tisort', 'kazak', 'gomlek'):
    if yap(ad): ic_giyim(ad)
if yap('gomlek'): kravat()
if yap('bomber'): bomber()
for ad in ('hirka', 'palto', 'takim'):
    if yap(ad): ceket(ad)
YENI = [a for a in KIYAFET if yap(a) or a.startswith('ic_') and yap(a[3:]) or a == 'kravat' and yap('gomlek') or a == 'ayakkabi' and (yap('govde') or yap('kumas'))]
for o in (GOV, ARM): o.hide_set(True); o.hide_render = True
if yap('kadin_govde'): kadin_govde()
if yap('yon'): yon([bpy.data.objects[a] for a in YENI], GB, BVH)
if yap('kadin'):
    KGOV = [o for o in bpy.data.objects if o.name.startswith('Superhero_Female')][0]; KB = bmesh.new(); KB.from_mesh(KGOV.data); bmesh.ops.remove_doubles(KB, verts=KB.verts, dist=2e-4); bmesh.ops.recalc_face_normals(KB, faces=KB.faces); KB.normal_update(); KB.faces.ensure_lookup_table(); KBVH = BVHTree.FromBMesh(KB)
    yon([kadina(bpy.data.objects[a], KBVH, KGOV.parent) for a in YENI], KB, KBVH)
if yap('aktar'):
    aktar([bpy.data.objects[a] for a in ('ten', 'kol', 'el') + KIYAFET], ARM, 'kiyafet.glb')
    aktar([bpy.data.objects['k_' + a] for a in ('ten', 'kol', 'el') + KIYAFET], bpy.data.objects['k_ten'].parent, 'kiyafet_k.glb')
print({a: sum(len(p.vertices) - 2 for p in bpy.data.objects[a].data.polygons) for a in KIYAFET if bpy.data.objects.get(a)})
