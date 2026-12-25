# Yeni gövdeye kıyafet: gövdeden şişirilen kalıp, Blender kumaş benzetimiyle doğal kırışır, ayrıntısı dokuya işlenir.
# blender -b --factory-startup -P tools/karakter/yeni_kumas.py -- <çalışma klasörü> <tisort|kot>
import bpy, bmesh, sys, os, json, math, time, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; IS = os.path.abspath(A[0]); AD = A[1]; KADIN = os.environ.get('KISI') == 'kadin'; T0 = time.time(); de = lambda *a: print('%5.1f sn' % (time.time() - T0), *a, flush=True)
bpy.ops.wm.open_mainfile(filepath=IS + '/govde.blend'); sc = bpy.context.scene; B = lambda g: Vector((g[0], -g[2], g[1])); J = json.load(open(IS + '/eklem.json')); D = np.load(IS + '/agirlik.npz'); AW, WA, PL = D['AW'], [str(a) for a in D['AD']], D['P']; LO = bpy.data.objects['hafif']; HI = bpy.data.objects['kalip']; F = np.array([p.vertices for p in LO.data.polygons])
for o in bpy.data.objects: o.hide_render = True
def sec(o):
    for q in bpy.data.objects: q.select_set(q == o)
    bpy.context.view_layer.objects.active = o
def uygula(o, tur, **k):
    m = o.modifiers.new('m', tur)
    for a, v in k.items(): setattr(m, a, v)
    sec(o); bpy.ops.object.modifier_apply(modifier='m')
# ---- benzetim pozu: kollar yarı inik (en çok görülen duruş), sonra ağırlıkla bağ pozuna geri alınır
KOL = math.radians((-24 if os.environ.get('KISI') == 'kadin' else 9) if AD == 'tisort' else 0)  # kadının kolu bağ pozunda zaten inik: koltuk altı için biraz açılır
def poz():  # kemik adı -> 4x4 (bağdan benzetim pozuna)
    M = {a: np.eye(4) for a in WA}
    for y, sg in (('l', 1), ('r', -1)):
        p = np.array(B(J['upperarm_' + y])); R = np.array(Matrix.Rotation(-KOL * -sg, 4, Vector((0, 1, 0)))); T = np.eye(4); T[:3, 3] = p; Ti = np.eye(4); Ti[:3, 3] = -p; m = T @ R @ Ti
        for a in WA:
            if a.endswith('_' + y) and a.split('_')[0] in ('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'): M[a] = m
    return np.array([M[a] for a in WA])
PM = poz(); kar = lambda W: np.einsum('ij,jkl->ikl', W, PM); uyg = lambda M, P: np.einsum('ikl,il->ik', M, np.c_[P, np.ones(len(P))])[:, :3]
AG = BVHTree.FromPolygons([Vector(v) for v in PL], [tuple(int(q) for q in t) for t in F])
def agir(P, yay=0, kom=None):  # gövdeden ağırlık: en yakın üçgenin köşelerinden
    W = np.zeros((len(P), AW.shape[1]))
    for i, p in enumerate(P):
        c, n, f, d = AG.find_nearest(Vector(p)); t = F[f]; q = np.array([np.linalg.norm(PL[k] - np.array(c)) for k in t]); w = 1 / np.maximum(q, 1e-5); W[i] = (AW[t] * (w / w.sum())[:, None]).sum(0)
    if yay:
        K = np.array(kom); dg = np.maximum(np.bincount(np.r_[K[:, 0], K[:, 1]], minlength=len(P)), 1)[:, None]
        for _ in range(yay): S = np.zeros_like(W); np.add.at(S, K[:, 0], W[K[:, 1]]); np.add.at(S, K[:, 1], W[K[:, 0]]); W = (W + S / dg) / 2
    return W / np.maximum(W.sum(1), 1e-9)[:, None]
G = LO.copy(); G.data = LO.data.copy(); G.name = 'carpan'; sc.collection.objects.link(G); G.modifiers.clear(); G.parent = None; G.data.vertices.foreach_set('co', uyg(kar(AW), PL).ravel()); G.data.update()
# atlet kenarı, etek kıvrımı ve şort kabarıklığı kumaşa çıkmasın: gövde yumuşatılmış çarpışma kabuğu
KB = HI.copy(); KB.data = HI.data.copy(); KB.name = 'kabuk'; sc.collection.objects.link(KB); KB.data.materials.clear(); uygula(KB, 'DECIMATE', ratio=26000 / len(KB.data.polygons)); q = np.array([v.co for v in KB.data.vertices]); KB.data.vertices.foreach_set('co', uyg(kar(agir(q)), q).ravel()); KB.data.update()  # kabuk ayrıntılı kalıptan: hafif gövdenin iri üçgenleri göğüste çizgi bırakıyordu
uygula(KB, 'REMESH', mode='VOXEL', voxel_size=.008); uygula(KB, 'SMOOTH', factor=.6, iterations=34 if AD == 'tisort' else 18); uygula(KB, 'DISPLACE', strength=.004, mid_level=0)
if AD == 'tisort':  # belden aşağısı kotun üstünden iner
    q = np.array([v.co for v in KB.data.vertices]); nn = np.array([v.normal for v in KB.data.vertices]); t = np.clip((1.06 - q[:, 2]) / .07, 0, 1) * (np.abs(q[:, 0]) < .24); q += nn * (.013 * t * t * (3 - 2 * t))[:, None]; KB.data.vertices.foreach_set('co', q.ravel()); KB.data.update()
if True:  # şort paçasının kabarığı kumaşa çıkmasın
    v_ = KB.vertex_groups.new(name='duz')
    for i, v in enumerate(KB.data.vertices):
        w = float(np.clip(min((v.co.z - .70) / .04, (.88 - v.co.z) / .04), 0, 1))
        if w > 0: v_.add([i], w, 'REPLACE')
    uygula(KB, 'SMOOTH', factor=.6, iterations=40, vertex_group='duz')
P = np.array([v.co for v in KB.data.vertices])
if AD == 'kot':  # ön düz insin (gövdedeki şort kabarıklığı kumaşa çıkmasın)
    m = (np.abs(P[:, 0]) < .13) & (P[:, 2] > .76) & (P[:, 2] < .99) & (P[:, 1] < -.05); sn = np.interp(P[:, 2], [.76, .80, .86, .92, .99], [-.078, -.088, -.098, -.106, -.116] if KADIN else [-.070, -.082, -.094, -.101, -.108]) + 1.2 * P[:, 0] ** 2; P[m, 1] = np.maximum(P[m, 1], sn[m]); KB.data.vertices.foreach_set('co', P.ravel()); KB.data.update(); uygula(KB, 'SMOOTH', factor=.6, iterations=26); P = np.array([v.co for v in KB.data.vertices])
de('kabuk', len(P))
# ---- kalıp
K = KB.copy(); K.data = KB.data.copy(); K.name = 'k_' + AD; sc.collection.objects.link(K); b = bmesh.new(); b.from_mesh(K.data)
yaka = lambda p: p[2] - (1.474 if KADIN else 1.488) - .47 * (p[1] + .06) - 4.5 * p[0] ** 2
def kes(co, no, sec=None):
    f = [q for q in b.faces if sec is None or sec(q.calc_center_median())]; bmesh.ops.bisect_plane(b, geom=list({v for q in f for v in q.verts}) + list({e for q in f for e in q.edges}) + f, dist=1e-5, plane_co=co, plane_no=no, clear_outer=True)
if AD == 'tisort':
    n0 = B(J['neck_01']); kes((0, 0, .942 if KADIN else .905), (0, 0, -1)); 
    # yaka: tek yumuşak eğri (iki düzlem köşe ve ince üçgen bırakıyordu)
    b.verts.ensure_lookup_table(); al = {v: yaka(v.co) for v in b.verts}; ye = []
    for e in [e for e in b.edges if al[e.verts[0]] * al[e.verts[1]] < 0 and abs(e.verts[0].co.x) < .16 and e.verts[0].co.z > 1.4]: u, v = e.verts; ye.append(bmesh.utils.edge_split(e, u, al[u] / (al[u] - al[v]))[1])
    bmesh.ops.connect_verts(b, verts=ye); ys = set(ye); bmesh.ops.delete(b, geom=[v for v in b.verts if v not in ys and al.get(v, 0) > 0 and abs(v.co.x) < .16 and v.co.z > 1.4], context='VERTS')
    for y, sg in (('l', 1), ('r', -1)):
        o_ = Vector(uyg(PM[WA.index('upperarm_' + y)][None], np.array([B(J['upperarm_' + y])]))[0]); d_ = Vector(uyg(PM[WA.index('upperarm_' + y)][None], np.array([B(J['lowerarm_' + y])]))[0]); d = (d_ - o_).normalized(); kes(o_ + d * (.150 if KADIN else .19), d, lambda c, sg=sg, o_=o_, d=d: c.x * sg > .10 and (c - o_).dot(d) > .08 and ((c - o_) - d * (c - o_).dot(d)).length < .078)  # yalnız kol: gövdenin yanı kesilince koltuk altı deliniyordu
else:
    kes((0, 0, 1.015 if KADIN else 1.005), (0, 0, 1)); kes((0, 0, .062), (0, 0, -1))
par = set(); en = []
for v in b.verts:  # en büyük bağlı parça kalsın (düzlemler kafayı, eli ayrı parça bırakabilir)
    if v in par: continue
    y, q = [v], []; par.add(v)
    while y:
        w = y.pop(); q.append(w)
        for e in w.link_edges:
            u = e.other_vert(w)
            if u not in par: par.add(u); y.append(u)
    en.append(q)
en.sort(key=len, reverse=True); de('parçalar', [len(q) for q in en[:5]]); bmesh.ops.delete(b, geom=[v for q in en[1:] for v in q], context='VERTS')
kn = {v for e in b.edges if e.is_boundary for v in e.verts}; bmesh.ops.remove_doubles(b, verts=list(kn | {e.other_vert(v) for v in kn for e in v.link_edges}), dist=.0035); b.to_mesh(K.data); b.free()  # kesikteki ince üçgenler gitsin
P = np.array([v.co for v in K.data.vertices]); N = np.array([v.normal for v in K.data.vertices]); z = P[:, 2]; ss = lambda a, b_, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b_ - a), 0, 1))
if AD == 'tisort':  # bolluk: göğüs altından eteğe doğru açılır, kolda bol
    ax = np.abs(P[:, 0]); kol = ss(.17, .24, ax) * (z > 1.15); bol = .005 + .010 * ss(1.40, 1.10, z) * (1 - kol) + .012 * kol * ss(.18, .30, ax); bol = np.where(z > 1.44, np.minimum(bol, .006), bol)
    bol = np.minimum(bol, .005 + .004 * ss(1.02, .94, z) + .005 * kol) if KADIN else np.minimum(bol, .006 + .003 * ss(1.15, .95, z) + .005 * kol)  # bol kesim göğüsten eteğe büzgü yapıyordu
    P2 = P + N * bol[:, None]
else:
    bol = .004 + .007 * ss(.78, .50, z) + .004 * ss(.42, .12, z); bol[z > .93] = .003; bol = .003 + (bol - .003) * (.55 if KADIN else .75); P2 = P + N * bol[:, None]
K.data.vertices.foreach_set('co', P2.ravel()); K.data.update(); uygula(K, 'REMESH', mode='VOXEL', voxel_size=.02) if 0 else None
de('kalıp', len(P)); bpy.ops.wm.save_as_mainfile(filepath=f'{IS}/{AD}0.blend', compress=False)
# ---- benzetim
m = KB.modifiers.new('c', 'COLLISION'); KB.collision.thickness_outer = .003; KB.collision.cloth_friction = 12; KB.collision.damping = .6
vg = K.vertex_groups.new(name='igne'); kn = {v for e in K.data.edges if 0 for v in e.vertices}; z2 = P2[:, 2]
W = np.zeros(len(P2))
if AD == 'tisort': W = ss(-.050, -.020, yaka(P2.T)) * (np.abs(P2[:, 0]) < .12)
else: W = ss(.955, .985, z2)
for i in np.nonzero(W > .01)[0]: vg.add([int(i)], float(W[i]), 'REPLACE')
c = K.modifiers.new('k', 'CLOTH'); s = c.settings; s.quality = 7; s.mass = .22 if AD == 'tisort' else .45; s.tension_stiffness = 18 if AD == 'tisort' else 35; s.compression_stiffness = 12 if AD == 'tisort' else 25; s.shear_stiffness = 6 if AD == 'tisort' else 14; s.bending_stiffness = 3.5 if AD == 'tisort' else 9; s.tension_damping = s.compression_damping = 10; s.bending_damping = .8; s.air_damping = 1.5; s.vertex_group_mass = 'igne'; s.shrink_min = 0 if AD == 'tisort' else -.03
c.collision_settings.distance_min = .003; c.collision_settings.collision_quality = 3; c.collision_settings.use_self_collision = False; KARE = 45; sc.frame_start = 1; sc.frame_end = KARE; c.point_cache.frame_end = KARE
for k in range(1, KARE + 1):
    sc.frame_set(k)
    if k % 15 == 0: de('kare', k)
dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(K.evaluated_get(dg)); S = bpy.data.objects.new('s_' + AD, me); sc.collection.objects.link(S); Q = np.array([v.co for v in me.vertices]); de('benzetim', len(Q), 'en çok oynama mm', round(float(np.linalg.norm(Q - P2, axis=1).max() * 1000)))
for o in (K,): bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=f'{IS}/{AD}1.blend', compress=False)
# bakış
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.show_cavity = True; sc.display.shading.color_type = 'OBJECT'; sc.view_settings.view_transform = 'Standard'; S.color = (.8, .8, .82, 1); G.color = (.75, .5, .38, 1); S.hide_render = G.hide_render = False; sc.render.resolution_x = sc.render.resolution_y = 800
for p in S.data.polygons: p.use_smooth = True
ca = bpy.data.objects.new('ca', bpy.data.cameras.new('ca')); sc.collection.objects.link(ca); sc.camera = ca; hd = Vector((0, 0, 1.22 if AD == 'tisort' else .52)); os.makedirs(f'{IS}/{AD}', exist_ok=True)
for ad, y in (('on', (0, -1, .1)), ('capraz', (.8, -.8, .15)), ('arka', (.2, 1, .1))): d = Vector(y).normalized(); ca.location = hd + d * (1.55 if AD == 'tisort' else 2.1); ca.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{IS}/{AD}/{ad}.png'; bpy.ops.render.render(write_still=True)
de('BITTI')
