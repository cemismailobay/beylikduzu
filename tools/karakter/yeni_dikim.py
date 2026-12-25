# Benzetimden çıkan kumaşı oyuna hazırlar: bağ pozuna geri al, hafiflet, uv, kabartma + gölge + dikiş dokusu
# blender -b --factory-startup -P tools/karakter/yeni_dikim.py -- <çalışma klasörü> <tisort|kot>
import bpy, bmesh, sys, os, json, math, time, heapq, numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
A = sys.argv[sys.argv.index('--') + 1:]; IS = os.path.abspath(A[0]); AD = A[1]; HEDEF = {'tisort': 3400, 'kot': 3600}[AD]; BOY = 1024; T0 = time.time(); de = lambda *a: print('%5.1f sn' % (time.time() - T0), *a, flush=True)
bpy.ops.wm.open_mainfile(filepath=f'{IS}/{AD}1.blend'); sc = bpy.context.scene; B = lambda g: Vector((g[0], -g[2], g[1])); J = json.load(open(IS + '/eklem.json')); D = np.load(IS + '/agirlik.npz'); AW, WA, PL = D['AW'], [str(a) for a in D['AD']], D['P']; S = bpy.data.objects['s_' + AD]; G = bpy.data.objects['carpan']; F = np.array([p.vertices for p in G.data.polygons]); PG = np.array([v.co for v in G.data.vertices])
src = open('tools/karakter/yeni_kumas.py', encoding='utf8').read(); KOL = eval(src.split('KOL = ')[1].split('\n')[0]); exec('def poz():' + src.split('def poz():')[1].split('\nPM = ')[0]); PM = poz()
def sec(o, *d):
    for q in bpy.data.objects: q.select_set(q == o or q in d)
    bpy.context.view_layer.objects.active = o
def uygula(o, tur, **k):
    m = o.modifiers.new('m', tur)
    for a, v in k.items(): setattr(m, a, v)
    sec(o); bpy.ops.object.modifier_apply(modifier='m')
# ---- ağırlık (benzetim pozundaki gövdeden) ve bağ pozuna dönüş
AG = BVHTree.FromPolygons([Vector(v) for v in PG], [tuple(int(q) for q in t) for t in F]); me = S.data; P = np.array([v.co for v in me.vertices]); W = np.zeros((len(P), len(WA)))
for i, p in enumerate(P):
    c, n, f, d = AG.find_nearest(Vector(p)); t = F[f]; w = 1 / np.maximum([np.linalg.norm(PG[k] - np.array(c)) for k in t], 1e-5); W[i] = (AW[t] * (w / w.sum())[:, None]).sum(0)
K = np.array([e.vertices for e in me.edges]); dg = np.maximum(np.bincount(K.ravel(), minlength=len(P)), 1)[:, None]
for _ in range(26): Q = np.zeros_like(W); np.add.at(Q, K[:, 0], W[K[:, 1]]); np.add.at(Q, K[:, 1], W[K[:, 0]]); W = (W + Q / dg) / 2
W /= W.sum(1)[:, None]; M = np.einsum('ij,jkl->ikl', W, PM); Pb = np.einsum('ikl,il->ik', np.linalg.inv(M), np.c_[P, np.ones(len(P))])[:, :3]; me.vertices.foreach_set('co', Pb.ravel()); me.update(); de('bağ pozu')
if AD == 'kot':  # kasık ve üst baldırdaki keskin kırışıklar yumuşar
    Q = Pb.copy(); w = np.clip((Q[:, 2] - .66) / .06, 0, 1) * np.clip((.945 - Q[:, 2]) / .03, 0, 1) * np.where(Q[:, 1] < .02, 1, .45)
    for _ in range(36): S_ = np.zeros_like(Q); np.add.at(S_, K[:, 0], Q[K[:, 1]]); np.add.at(S_, K[:, 1], Q[K[:, 0]]); Q += (S_ / dg - Q) * (.5 * w)[:, None]
    Pb = Q; me.vertices.foreach_set('co', Pb.ravel()); me.update()
# ---- kenarlara uzaklık (dikiş için): her sınır halkası ayrı
b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); gor, HL = set(), []
for v in b.verts:
    if not v.is_boundary or v in gor: continue
    y, q = [v], []; gor.add(v)
    while y:
        w = y.pop(); q.append(w)
        for e in w.link_edges:
            u = e.other_vert(w)
            if e.is_boundary and u not in gor: gor.add(u); y.append(u)
    HL.append(q)
HL.sort(key=len, reverse=True); de('sınır halkası', [(len(q), [round(float(x), 2) for x in np.mean([v.co for v in q], 0)]) for q in HL])
# kenarı düzle: kesik kenar testere olmasın
for q in HL:
    s = set(q)
    for _ in range(30):
        Y = {v: sum((e.other_vert(v).co for e in v.link_edges if e.is_boundary), Vector()) / 2 for v in q if sum(e.is_boundary for e in v.link_edges) == 2}
        for v, c in Y.items(): v.co = v.co.lerp(c, .5)
if AD == 'tisort':  # etek ucu tek düzlemde: dalgalı uçta altındaki pantolonun kesiği görünüyordu
    q = min(HL, key=lambda q: np.mean([v.co.z for v in q])); hz = float(np.median([v.co.z for v in q])); mer = Vector(np.mean([v.co for v in q], 0)); aci = lambda c: math.atan2(c.x - mer.x, c.y - mer.y); L_ = sorted((aci(v.co), hz - v.co.z) for v in q); A_ = np.array([a for a, _ in L_]); D_ = np.array([d for _, d in L_]); A_, D_ = np.r_[A_ - 2 * math.pi, A_, A_ + 2 * math.pi], np.r_[D_, D_, D_]
    for v in b.verts:
        if v.co.z < hz + .09 and abs(v.co.x) < .26: d = float(np.interp(aci(v.co), A_, D_)); u = v.co.z - (hz - d); v.co.z += d * max(0., 1 - max(0., u) / .06)
    de('etek ucu düzlendi, en çok mm', round(float(np.abs(D_).max() * 1000), 1))
yk = {v for q in HL for v in q}; hal = set(yk)
for _ in range(4): hal |= {e.other_vert(v) for v in hal for e in v.link_edges}
for _ in range(12):  # kenar oynayınca içerideki sıralar da arkasından gelsin
    Y = {v: sum((e.other_vert(v).co for e in v.link_edges), Vector()) / len(v.link_edges) for v in hal - yk}
    for v, c in Y.items(): v.co = v.co.lerp(c, .5)
def uzak(bas, sin=.09):
    U = np.full(len(b.verts), 1.); H = [(0., v.index) for v in bas]
    for v in bas: U[v.index] = 0
    heapq.heapify(H)
    while H:
        d, i = heapq.heappop(H)
        if d > U[i] or d > sin: continue
        for e in b.verts[i].link_edges: j = e.other_vert(b.verts[i]).index; t = d + e.calc_length(); (U.__setitem__(j, t), heapq.heappush(H, (t, j))) if t < U[j] else None
    return U
ort = lambda q: np.mean([v.co for v in q], 0); ust = max(HL, key=lambda q: ort(q)[2]); U1 = uzak(ust); U2 = uzak([v for q in HL if q is not ust for v in q]); b.to_mesh(me); b.free()
# ---- hafif ağ
L = S.copy(); L.data = me.copy(); L.name = 'l_' + AD; sc.collection.objects.link(L); uygula(L, 'DECIMATE', ratio=HEDEF / (len(me.polygons) * 2), use_collapse_triangulate=True, use_symmetry=False)
uygula(S, 'SMOOTH', factor=.5, iterations=2 if AD == 'tisort' else 5); at = me.color_attributes.new('kenar', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.c_[np.minimum(U1, 1), np.minimum(U2, 1), np.zeros(len(U1)), np.ones(len(U1))].astype(np.float32).ravel()); uygula(S, 'SUBSURF', levels=1)
# içe kıvrım: kenarda kalınlık görünsün
b = bmesh.new(); b.from_mesh(L.data); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.normal_update(); YON0 = [v.normal.copy() for v in b.verts]; kn = [e for e in b.edges if e.is_boundary]; r = bmesh.ops.extrude_edge_only(b, edges=kn); nv = [v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]; b.normal_update(); ic = {}
for v in nv:
    q = next(e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in set(nv)) if 0 else None
    esk = [e.other_vert(v) for e in v.link_edges if not e.is_boundary and e.other_vert(v) not in nv] if len(nv) < 0 else []
    ic[v] = v.normal.copy()
S_nv = set(nv)
for v in nv:
    k = [e.other_vert(v) for e in v.link_edges if e.other_vert(v) not in S_nv]; o_ = min(k, key=lambda u: (u.co - v.co).length); yon = Vector((0, 0, 0))
    for e in o_.link_edges:
        u = e.other_vert(o_)
        if u not in S_nv and not any(f.calc_center_median() is None for f in e.link_faces): yon += (u.co - o_.co)
    n = o_.normal; v.co = o_.co - n * .007 + yon.normalized() * .004; ic[v] = o_
b.verts.index_update(); CIFT = {v.index: ic[v].index for v in nv}
bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(L.data); b.free()
for p in L.data.polygons: p.use_smooth = True
L.data.normals_split_custom_set_from_vertices([tuple(YON0[i]) if i < len(YON0) else tuple(-YON0[CIFT[i]]) for i in range(len(L.data.vertices))])  # uçta yön kıvrıma dönünce etek ve kol ağzında koyu testere bandı çıkıyordu
for p in S.data.polygons: p.use_smooth = True
sec(L); L.data.uv_layers.new(name='uv') if not L.data.uv_layers else None; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(75), island_margin=.006, area_weight=.3); bpy.ops.object.mode_set(mode='OBJECT'); u_ = L.data.uv_layers.active.data; disuv = {}
for p in L.data.polygons:  # iç kıvrım dokusunu kenardan alır: kendisi pişince içeriyi görüp kararıyordu
    if not any(v in CIFT for v in p.vertices): disuv.update({L.data.loops[i].vertex_index: u_[i].uv.copy() for i in p.loop_indices})
for p in L.data.polygons:
    if any(v in CIFT for v in p.vertices):
        for i in p.loop_indices: k_ = L.data.loops[i].vertex_index; u_[i].uv = disuv.get(CIFT.get(k_, k_), u_[i].uv)
de('hafif', len(L.data.polygons), 'ağır', len(S.data.polygons))
# ---- hafif ağın ağırlığı
LP = np.array([v.co for v in L.data.vertices]); kd = BVHTree.FromPolygons([Vector(v) for v in Pb], [tuple(p.vertices) for p in bpy.data.meshes[me.name].polygons]) if 0 else None
from mathutils.kdtree import KDTree
kt = KDTree(len(Pb)); [kt.insert(Vector(p), i) for i, p in enumerate(Pb)]; kt.balance(); LW = np.zeros((len(LP), len(WA)))
for i, p in enumerate(LP): q = kt.find_n(Vector(p), 4); w = np.array([1 / max(d, 1e-5) for _, _, d in q]); LW[i] = (W[[k for _, k, _ in q]] * (w / w.sum())[:, None]).sum(0)
LW[LW < .02] = 0; s4 = np.sort(LW, 1)[:, -4][:, None]; LW = np.where(LW >= s4, LW, 0); LW /= LW.sum(1)[:, None]; np.save(f'{IS}/{AD}_agirlik.npy', LW)
# ---- pişir: kabartma, gölge (kıvrım), kenar uzaklığı
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.render.bake.use_selected_to_active = True; sc.render.bake.cage_extrusion = .012; sc.render.bake.max_ray_distance = .03; sc.render.bake.margin = 10
mh = bpy.data.materials.new('mh'); mh.use_nodes = True; S.data.materials.clear(); S.data.materials.append(mh); NT = mh.node_tree; out = next(n for n in NT.nodes if n.type == 'OUTPUT_MATERIAL'); bs = next(n for n in NT.nodes if n.type == 'BSDF_PRINCIPLED'); vc = NT.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'kenar'; em = NT.nodes.new('ShaderNodeEmission'); NT.links.new(vc.outputs[0], em.inputs[0])
ge = NT.nodes.new('ShaderNodeNewGeometry'); yr = NT.nodes.new('ShaderNodeVectorMath'); yr.operation = 'ADD'; yr.inputs[1].default_value = (2, 2, 2); NT.links.new(ge.outputs['Position'], yr.inputs[0]); ml = bpy.data.materials.new('ml'); ml.use_nodes = True; L.data.materials.clear(); L.data.materials.append(ml); t = ml.node_tree.nodes.new('ShaderNodeTexImage'); ml.node_tree.nodes.active = t; R = {}
for o in bpy.data.objects: o.hide_render = o not in (S, L)
for tur, tip, orn in (('normal', 'NORMAL', 1), ('golge', 'AO', 24), ('kenar', 'EMIT', 1), ('yer', 'EMIT', 1)):
    im = bpy.data.images.new(tur, BOY, BOY, alpha=False, float_buffer=True); im.colorspace_settings.name = 'Non-Color'; t.image = im; NT.links.new((bs if tip != 'EMIT' else em).outputs[0], out.inputs[0]); NT.links.new((yr if tur == 'yer' else vc).outputs[0], em.inputs[0]); sc.cycles.samples = orn; sec(L, S); bpy.ops.object.bake(type=tip); a = np.empty(BOY * BOY * 4, np.float32); im.pixels.foreach_get(a); R[tur] = a.reshape(BOY, BOY, 4)[..., :3]; de('pişti', tur)
N, O, U = R['normal'], R['golge'][..., 0], R['kenar']; u1, u2 = U[..., 0] * 1000, U[..., 1] * 1000; rng = np.random.default_rng(3); gur = rng.random((BOY, BOY)).astype(np.float32)
def bul(a, n):
    for _ in range(n): a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a
cz = lambda v, m, g: np.exp(-((v - m) / g) ** 2); O = np.clip(O, 0, 1) ** 1.2
X, Y, Z = (R['yer'] - 2).transpose(2, 0, 1); ax = np.abs(X); bas = lambda v, m, g: 1 / (1 + np.exp(-np.clip((v - m) / g, -30, 30)))  # dikiş, bant ve cep: yükseklik haritası (mm), kabartmaya eklenir
if AD == 'tisort':
    dik = np.maximum.reduce([cz(u2, 20, 1.3), cz(u1, 21, 1.3) * .8]); H = 1.5 * (1 - bas(u1, 18, .9)) + .9 * (1 - bas(u2, 21, .9)) - .5 * dik; ton = 1 - .13 * dik - .10 * cz(u1, 19, 1.5) + .03 * (bul(gur, 1) - .5); bant = 1 - bas(u1, 18, .6)
else:
    e = {k: B(J[k + '_l']) for k in ('thigh', 'calf', 'foot')}; zz = [e['foot'][2], e['calf'][2], e['thigh'][2]]; xc = np.interp(Z, zz, [e[k][0] for k in ('foot', 'calf', 'thigh')]); yc = np.interp(Z, zz, [e[k][1] for k in ('foot', 'calf', 'thigh')]); dy = (Y - yc) * 1000; yan = ax > xc; ic = (~yan) & (Z < e['thigh'][2] - .10)
    dkm = np.where(yan | ic, dy, 99); on = Y < yc; kutu = lambda cx, w, z0, z1: np.maximum(np.abs(ax - cx) * 1000 - w, np.maximum(z0 - Z, Z - z1) * 1000)  # + dışarı, - içeri
    ucg = np.clip((.845 - Z) / .03, 0, 1) * 0; ark = np.where(on, 99, np.maximum(kutu(.088, 66, .80, .945), ((.812 - Z) * 1000 + np.abs(ax - .088) * 0) + -np.clip(66 - np.abs(ax - .088) * 1000, 0, 66) * .22 + 4))
    cep = np.where(on, (np.hypot((ax - .172) / .092, (Z - .99) / .088) - 1) * 90, 99); pat = np.where(on, np.where(Z > .855, np.abs(X * 1000 - 34), np.abs(np.hypot(X * 1000 - 2, (Z - .855) * 1000) - 32) + 60 * (X < .002)), 99)
    dik = np.maximum.reduce([cz(u2, 13, 1.3), cz(u1, 38, 1.4), cz(dkm, 5, 1.2) * yan, cz(ark, -3, 1.2), cz(ark, -9, 1.1), cz(cep, 4, 1.2), cz(cep, 10, 1.1), cz(pat, 0, 1.2)])
    H = 1.1 * (1 - bas(u2, 14, .9)) + 1.3 * (1 - bas(u1, 38, .9)) + 1.0 * (bas(dkm, 0, .9) * (1 - bas(dkm, 9, 1.5))) + 1.2 * (1 - bas(ark, 0, .9)) + .9 * bas(cep, 0, .9) * (cep < 40) - .5 * dik
    sol = .22 * np.exp(-((ax - .10) / .055) ** 2 - ((Z - .66) / .15) ** 2) * on + .14 * np.exp(-((ax - .10) / .05) ** 2 - ((Z - .47) / .06) ** 2) * on + .16 * np.exp(-((ax - .09) / .06) ** 2 - ((Z - .84) / .08) ** 2) * (~on)
    ton = (.80 + sol) * (1 - .10 * cz(dkm, 0, 2.2) - .10 * cz(ark, 0, 1.6) * (ark < 90) + .10 * cz(u2, 7, 5)) + .16 * (bul(gur, 1) - .5) + .10 * (bul(gur, 14) - .5) * 6; bant = (u1 < 38) * 1.
uvl = L.data.uv_layers.active.data; au = 0.; a3 = 0.
for p in L.data.polygons:
    t3 = [uvl[i].uv for i in p.loop_indices]; a3 += p.area; au += abs((t3[1] - t3[0]).cross(t3[2] - t3[0])) / 2
mm = math.sqrt(a3 / au) * 1000 / BOY; de('doku noktası mm', round(mm, 2)); gy, gx = np.gradient(np.clip(H, -3, 3), mm); n3 = N * 2 - 1; n3[..., 0] -= np.clip(gx, -.7, .7); n3[..., 1] -= np.clip(gy, -.7, .7); N = n3 / np.linalg.norm(n3, axis=2, keepdims=True) * .5 + .5
veri = np.clip(np.dstack([N[..., 0], N[..., 1], np.clip(O * ton, 0, 1), .25 + .75 * np.clip(np.maximum(dik * .5, bant), 0, 1)]), 0, 1).astype(np.float32); im = bpy.data.images.new('c', BOY, BOY, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'
for b_, ek in ((BOY, ''), (BOY // 2, '_m')):
    k = BOY // b_; a = veri.reshape(b_, k, b_, k, 4).mean((1, 3)); im = bpy.data.images.new('c', b_, b_, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(a.ravel()); im.filepath_raw = f'{IS}/{AD}{ek}.webp'; im.file_format = 'WEBP'; im.save(quality=84); de('doku', b_, os.path.getsize(f'{IS}/{AD}{ek}.webp') // 1024, 'KB')
L.name = AD; bpy.ops.wm.save_as_mainfile(filepath=f'{IS}/{AD}2.blend', compress=True); de('BITTI')
