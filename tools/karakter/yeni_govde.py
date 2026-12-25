# Yeni gövde (Meshy kalıbı) -> oyunun 65 kemikli iskeleti: eklem yerleri, hafif ağ, ağırlıklar, doku (renk + kabartma)
# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/karakter/yeni_govde.py -- <kalıp.glb> <çalışma klasörü>
# KISI=kadin ortam değişkeni kadın kalıbının ölçülerini kullanır (eklem yerleri, inceltme, parmak arası kesimi)
# Birim oyunun iskeleti (boy 1,82, taban -0,01). Oyun ekseni G: x sol, y yukarı, z ön; Blender B: (x, -z, y). Çıktı: govde.blend + eklem.json (glb'yi yeni_paket.py yazar)
import bpy, bmesh, sys, os, json, math, time, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
KALIP, IS = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:][:2]); os.makedirs(IS, exist_ok=True); T0 = time.time(); KADIN = os.environ.get('KISI') == 'kadin'
def de(*a): print('%5.1f sn' % (time.time() - T0), *a, flush=True)
B = lambda g: Vector((g[0], -g[2], g[1])); G = lambda b: (b[0], b[2], -b[1])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
bpy.ops.import_scene.gltf(filepath=KALIP); HI = next(o for o in bpy.data.objects if o.type == 'MESH'); HI.name = 'kalip'; n = len(HI.data.vertices); W = np.empty(n * 3); HI.data.vertices.foreach_get('co', W)
W = W.reshape(-1, 3) @ np.array(HI.matrix_world.to_3x3()).T + np.array(HI.matrix_world.translation); s = 1.82 / np.ptp(W[:, 2]); k = W[W[:, 2] > W[:, 2].max() - .25]; W = (W - [(k[:, 0].min() + k[:, 0].max()) / 2, 0, W[:, 2].min()]) * s - [0, 0, .01]
HI.parent = None; HI.matrix_world.identity(); HI.data.vertices.foreach_set('co', W.ravel()); HI.data.update(); de('kalıp', n, 'ölçek', round(s, 4))

# ---- eklem yerleri (ızgaralı dik çizimden okundu), kesit ortasına çekilir
E0 = dict(pelvis=(0, .949, -.03), spine_01=(0, 1.072, -.012), spine_02=(0, 1.178, -.008), spine_03=(0, 1.305, -.018), neck_01=(0, 1.505, -.045), Head=(0, 1.605, -.022),
  clavicle=(.028, 1.478, .012), upperarm=(.176, 1.442, -.046), lowerarm=(.345, 1.222, -.05), hand=(.513, 1.028, -.004), thigh=(.092, .945, -.018), calf=(.110, .508, -.018), foot=(.134, .080, -.056), ball=(.152, .014, .066), ball_leaf=(.166, .012, .135))
PARMAK = dict(thumb=((.522, .997, .028), (.531, .975, .056), (.540, .951, .080), (.546, .927, .099)), index=((.574, .953, .046), None, None, (.601, .866, .066)), middle=((.578, .953, .024), None, None, (.605, .844, .044)), ring=((.574, .951, .002), None, None, (.592, .846, .017)), pinky=((.566, .946, -.018), None, None, (.575, .860, -.012)))
if KADIN:
    E0 = dict(pelvis=(0, .940, -.028), spine_01=(0, 1.062, -.004), spine_02=(0, 1.168, -.004), spine_03=(0, 1.295, -.022), neck_01=(0, 1.503, -.048), Head=(0, 1.600, -.026),
      clavicle=(.026, 1.472, .004), upperarm=(.163, 1.437, -.046), lowerarm=(.260, 1.172, -.045), hand=(.350, .925, -.010), thigh=(.090, .930, -.020), calf=(.108, .497, -.024), foot=(.120, .080, -.056), ball=(.146, .014, .064), ball_leaf=(.166, .012, .130))
    PARMAK = dict(thumb=((.362, .907, .020), (.392, .891, .036), (.414, .866, .053), (.433, .845, .067)), index=((.404, .852, .014), (.4270, .807, .0125), (.4360, .788, .0115), (.443, .770, .012)), middle=((.388, .846, .000), (.4095, .796, -.002), (.4165, .773, .001), (.419, .752, .006)), ring=((.372, .846, -.013), (.3870, .794, -.012), (.3915, .772, -.009), (.394, .754, -.004)), pinky=((.354, .852, -.024), (.3555, .803, -.021), (.3590, .786, -.019), (.361, .770, -.018)))
def orta(p, d, r, kutu=True, kal=.004):  # p'den geçen, d'ye dik ince dilimin ortası
    p, d = np.array(B(p)), np.array(B(d)); d = d / np.linalg.norm(d); q = W - p; u = q @ d; m = (np.abs(u) < kal) & (np.linalg.norm(q - u[:, None] * d, axis=1) < r); q = q[m]
    if len(q) < 8: de('! dilim boş', p.round(3)); return G(p)
    a = np.cross(d, [0, 1, 0]); a /= np.linalg.norm(a); b = np.cross(d, a); f = (lambda v: (v.min() + v.max()) / 2) if kutu else np.mean; return G(p + a * f(q @ a) + b * f(q @ b))
sub = lambda a, b: tuple(np.subtract(a, b)); J = {}
for ad in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'): J[ad] = E0[ad]
for y, sg in (('l', 1), ('r', -1)):
    M = lambda p: (p[0] * sg, p[1], p[2]); e = {k: M(v) for k, v in E0.items()}
    J['clavicle_' + y], J['upperarm_' + y], J['thigh_' + y] = e['clavicle'], e['upperarm'], e['thigh']
    J['lowerarm_' + y] = orta(e['lowerarm'], sub(e['hand'], e['upperarm']), .075); J['hand_' + y] = orta(e['hand'], sub(e['hand'], e['lowerarm']), .05); J['calf_' + y] = orta(e['calf'], (0, 1, 0), .09); f = orta(e['foot'], (0, 1, 0), .07); J['foot_' + y] = (f[0], f[1], f[2]); J['ball_' + y], J['ball_leaf_' + y] = e['ball'], e['ball_leaf']
    for ad, P in PARMAK.items():
        a, u = M(P[0]), M(P[3]); L = [a] + [M(p) if p else tuple(np.add(a, np.multiply(sub(u, a), t))) for p, t in ((P[1], .46), (P[2], .74))] + [u]
        for i in (1, 2): L[i] = orta(L[i], sub(L[i + 1], L[i - 1]), .017 if ad == 'thumb' else .0092 if KADIN else .0112, False, .003)
        for i, p in enumerate(L): J[f'{ad}_0{i + 1}_{y}' if i < 3 else f'{ad}_04_leaf_{y}'] = p
if KADIN:  # ucu ağdan bul: parmak yönünde en uzak nokta, 4 mm içeride
    for y in 'lr':
        for ad in PARMAK:
            a, u = (np.array(B(J[f'{ad}_{q}_{y}'])) for q in ('03', '04_leaf')); d = (u - a) / np.linalg.norm(u - a); q = W - a; t = q @ d; m = (np.linalg.norm(q - t[:, None] * d, axis=1) < .009) & (t > 0) & (t < .045); k = W[m][np.argsort(-t[m])[:40]].mean(0); J[f'{ad}_04_leaf_{y}'] = G(k - d * .004)
uz = lambda a, b: round(float(np.linalg.norm(sub(J[a], J[b]))), 3); de('eklem', len(J), 'üst kol', uz('upperarm_l', 'lowerarm_l'), 'ön kol', uz('lowerarm_l', 'hand_l'), 'uyluk', uz('thigh_l', 'calf_l'), 'baldır', uz('calf_l', 'foot_l'), 'dirsek', np.round(J['lowerarm_l'], 3), 'bilek', np.round(J['hand_l'], 3), 'diz', np.round(J['calf_l'], 3), 'ayak bileği', np.round(J['foot_l'], 3))
json.dump({k: [float(x) for x in v] for k, v in J.items()}, open(IS + '/eklem.json', 'w'))
if KADIN:
    yumus = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); tepe_ = lambda v, a, m0, m1, b: yumus(a, m0, v) * (1 - yumus(m1, b, v)); X, Y, Z = W[:, 0].copy(), -W[:, 1], W[:, 2]
    kolu = yumus(.0, .05, np.abs(X) - np.interp(Z, [.75, 1.0, 1.2, 1.35, 1.40, 1.44], [.21, .20, .165, .150, .150, .155])) * (Z > .70) * (Z < 1.52)
    def seg(a, b, oran, w):  # iki eklem arasını kendi ekseninde incelt
        a, b = np.array(B(a)), np.array(B(b)); d = b - a; L = np.linalg.norm(d); d /= L; q = W - a; t = q @ d; r = q - t[:, None] * d; return r * (oran * w * yumus(-.03, .05, t) * (1 - yumus(L - .02, L + .04, t)))[:, None]
    D = np.zeros_like(W)
    for y, sg in (('l', 1), ('r', -1)):
        yan = X * sg > 0; D -= seg(J['upperarm_' + y], J['lowerarm_' + y], .10, kolu * yan) + seg(J['lowerarm_' + y], J['hand_' + y], .06, kolu * yan) + seg(J['thigh_' + y], J['calf_' + y], .085, yan * (Z < .90) * (1 - yumus(.80, .90, Z)) * (kolu < .01)) + seg(J['calf_' + y], J['foot_' + y], .06, yan * (kolu < .01))
    gv = 1 - kolu; bel = tepe_(Z, .96, 1.09, 1.13, 1.30); D[:, 0] -= X * .115 * bel * gv; D[:, 1] -= (W[:, 1] + .02) * .10 * bel * gv; kalca = tepe_(Z, .80, .88, .95, 1.03); D[:, 0] -= X * .035 * kalca * gv; D[:, 1] -= np.clip(W[:, 1] + .02, None, 0) * .10 * tepe_(Z, .86, .95, 1.10, 1.22) * gv
    boyun = tepe_(Z, 1.50, 1.53, 1.555, 1.60) * (np.hypot(X, Y + .035) < .10); D[:, 0] -= X * .05 * boyun
    # yüz: çene ve burun azıcık dar, kulak başa yakın
    cene = tepe_(Z, 1.545, 1.585, 1.610, 1.665) * yumus(-.03, .03, Y); D[:, 0] -= X * .055 * cene; burun = tepe_(Z, 1.632, 1.645, 1.655, 1.675) * yumus(.085, .10, Y) * (np.abs(X) < .032); D[:, 0] -= X * .10 * burun
    lk = lambda cx, cy, rx, ry: np.exp(-((np.abs(X) - cx) / rx) ** 2 - ((Z - cy) / ry) ** 2) * (Y > .045); D[:, 2] += .0014 * lk(.019, 1.7085, .013, .0075) - .0006 * lk(.060, 1.710, .009, .008) + .0019 * lk(.0285, 1.6155, .009, .008); D[:, 1] += .0008 * lk(.0285, 1.6155, .009, .008)  # yumuşak bakış: kaşın iç ucu ve dudak kenarı azıcık yukarı
    ku = (Z > 1.618) & (Z < 1.706) & (Y > -.056) & (Y < .022); fz = np.clip(np.abs(X) - .0825, 0, 1) * ku; D[:, 0] -= np.sign(X) * fz * .42
    W += D; de('inceltme mm', round(float(np.linalg.norm(D, axis=1).max() * 1000), 1), 'bel', np.ptp(W[(np.abs(W[:, 2] - 1.11) < .004) & (kolu < .01)][:, 0]).round(3), 'kalça', np.ptp(W[(np.abs(W[:, 2] - .90) < .004) & (kolu < .01)][:, 0]).round(3))
    HI.data.vertices.foreach_set('co', W.ravel()); HI.data.update(); bm = bmesh.new(); bm.from_mesh(HI.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bm.to_mesh(HI.data); bm.free(); W = np.array([v.co for v in HI.data.vertices])  # kaynak ağ doku adalarında ayrık: birleşmeden kesilemiyor
    for at in ('custom_normal', 'sharp_edge', 'sharp_face'):
        if HI.data.attributes.get(at): HI.data.attributes.remove(HI.data.attributes[at])
    HI.data.polygons.foreach_set('use_smooth', [True] * len(HI.data.polygons)); HI.data.update()
    # parmak arası: Meshy yan yana parmakları ince perdeyle yapıştırmış; aradan ince bir levha çıkarılır
    uvh = HI.data.uv_layers.active.data; LV_ = np.empty(len(HI.data.loops), int); HI.data.loops.foreach_get('vertex_index', LV_); TEN = {y: uvh[int(np.nonzero(LV_ == np.linalg.norm(W - np.array(B(J['middle_01_' + y])) - [0, -.02, .02], axis=1).argmin())[0][0])].uv.copy() for y in 'lr'}  # kesik yüzey avuç rengini alır
    for y, sg in (('l', 1), ('r', -1)):
        ort_uv = TEN[y]
        for a, c in (('index', 'middle'), ('middle', 'ring'), ('ring', 'pinky')):
            eg = lambda p: [np.array(B(J[f'{p}_0{i}_{y}'])) for i in (1, 2, 3)] + [np.array(B(J[f'{p}_04_leaf_{y}']))]; A_, C_ = eg(a), eg(c); bas = .030; Q = []
            def yer(E, s):
                for p, q in zip(E, E[1:]):
                    L = np.linalg.norm(q - p)
                    if s <= L: return p + (q - p) * s / L
                    s -= L
                return E[-1] + (E[-1] - E[-2]) / np.linalg.norm(E[-1] - E[-2]) * s
            for s in np.linspace(bas, .125, 9):
                p, q = yer(A_, s), yer(C_, s); n_ = (q - p) / np.linalg.norm(q - p); yn = yer(A_, s + .01) - p; g_ = np.cross(n_, yn / np.linalg.norm(yn)); m_ = (p + q) / 2; Q.append([m_ + n_ * h * .0010 + g_ * k * .020 for h, k in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
            me = bpy.data.meshes.new('lv'); vs = [tuple(v) for r in Q for v in r]; fs = [(3, 2, 1, 0), tuple(len(vs) - 4 + i for i in range(4))] + [(4 * i + j, 4 * i + (j + 1) % 4, 4 * i + 4 + (j + 1) % 4, 4 * i + 4 + j) for i in range(len(Q) - 1) for j in range(4)]; me.from_pydata(vs, [], fs); me.update(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); lu = me.uv_layers.new(name=HI.data.uv_layers.active.name)
            for l in lu.data: l.uv = ort_uv
            me.materials.append(HI.data.materials[0]); lv = bpy.data.objects.new('lv', me); bpy.context.scene.collection.objects.link(lv); md = HI.modifiers.new('b', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.object = lv; md.solver = 'MANIFOLD'; bpy.context.view_layer.objects.active = HI; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(lv)
    n = len(HI.data.vertices); W = np.empty(n * 3); HI.data.vertices.foreach_get('co', W); W = W.reshape(-1, 3); de('parmak arası kesildi, köşe', n)

# ---- hafif ağ: yüz ve eller sık, gerisi seyrek
def yogun(p):  # 0 seyrek .. 1 sık (Blender konumu dizisi)
    x, z, y = np.abs(p[:, 0]), p[:, 2], -p[:, 1]; yumus = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1); kafa = yumus(1.50, 1.56, z); yuz = kafa * yumus(-.02, .03, y); el = np.zeros(len(p))
    for sg, k in ((1, 'l'), (-1, 'r')): b = np.array(B(J['hand_' + k])); d = np.array(B(J['middle_01_' + k])) - b; d /= np.linalg.norm(d); el = np.maximum(el, yumus(-.03, .01, (p - b) @ d) * (p[:, 0] * sg > b[0] * sg - .03))
    kol = yumus(.19, .22, x) * (z > .8); return np.maximum.reduce([.03 + 0 * x, kol * .22, kafa * .3, yuz * .75, el * .5])
KAT = float(os.environ.get('KAT', 2))
def indir(o, hedef, grup=None):
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = hedef / len(o.data.polygons); m.use_collapse_triangulate = True
    if grup: m.vertex_group = grup; m.vertex_group_factor = KAT; m.invert_vertex_group = True
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')
LO = HI.copy(); LO.data = HI.data.copy(); LO.name = 'hafif'; bpy.context.scene.collection.objects.link(LO); LO.data.materials.clear()
for u in list(LO.data.uv_layers): LO.data.uv_layers.remove(u)
b = bmesh.new(); b.from_mesh(LO.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=2e-5); b.to_mesh(LO.data); b.free()
for at in ('custom_normal', 'sharp_edge', 'sharp_face'):
    if LO.data.attributes.get(at): LO.data.attributes.remove(LO.data.attributes[at])
indir(LO, 110000); de('ara ağ', len(LO.data.polygons))
P = np.array([v.co for v in LO.data.vertices]); g = LO.vertex_groups.new(name='yogun')
for i, w in enumerate(yogun(P)): g.add([i], float(w), 'REPLACE')
indir(LO, 17000, 'yogun'); P = np.array([p.center for p in LO.data.polygons]); y_ = P[:, 2]; de('hafif ağ', len(P), 'kafa', int((y_ > 1.53).sum()), 'yüz', int(((y_ > 1.53) & (P[:, 1] < 0)).sum()), 'eller', int((np.abs(P[:, 0]) > .5).sum()), 'kollar', int(((np.abs(P[:, 0]) > .2) & (np.abs(P[:, 0]) <= .5)).sum()), 'gövde bacak', int((y_ < 1.3).sum() - ((np.abs(P[:, 0]) > .2) & (y_ < 1.3)).sum()))

# ---- iskelet (yalnız ağırlık için; oyundaki düğümleri yeni_paket.py eski iskeletten üretir) ve ısı ağırlıkları
ARM = bpy.data.objects.new('isk', bpy.data.armatures.new('isk')); bpy.context.scene.collection.objects.link(ARM); bpy.context.view_layer.objects.active = ARM; bpy.ops.object.mode_set(mode='EDIT'); EB = ARM.data.edit_bones
def kemik(ad, a, c): b = EB.new(ad); b.head = B(a); b.tail = B(c)
tepe = (0, 1.80, -.01); Z = [('pelvis', 'pelvis', 'spine_01'), ('spine_01', 'spine_01', 'spine_02'), ('spine_02', 'spine_02', 'spine_03'), ('spine_03', 'spine_03', 'neck_01'), ('neck_01', 'neck_01', 'Head')]
for ad, a, c in Z: kemik(ad, J[a], J[c])
kemik('Head', J['Head'], tepe)
for y in 'lr':
    for ad, c in (('clavicle', 'upperarm'), ('upperarm', 'lowerarm'), ('lowerarm', 'hand'), ('hand', 'middle_01'), ('thigh', 'calf'), ('calf', 'foot'), ('foot', 'ball'), ('ball', 'ball_leaf')): kemik(f'{ad}_{y}', J[f'{ad}_{y}'], J[f'{c}_{y}'])
    for p in PARMAK:
        for i in (1, 2, 3): kemik(f'{p}_0{i}_{y}', J[f'{p}_0{i}_{y}'], J[f'{p}_0{i + 1}_{y}' if i < 3 else f'{p}_04_leaf_{y}'])
UST = dict(spine_01='pelvis', spine_02='spine_01', spine_03='spine_02', neck_01='spine_03', Head='neck_01', clavicle='spine_03', upperarm='clavicle', lowerarm='upperarm', hand='lowerarm', thigh='pelvis', calf='thigh', foot='calf', ball='foot')
for b_ in EB:
    t = b_.name.split('_'); y = '_' + t[-1] if t[-1] in 'lr' else ''; k = b_.name[:-2] if y else b_.name; u = UST.get(k) or ('hand' if k.endswith('_01') else k[:-1] + str(int(k[-1]) - 1) if k[:-3] in PARMAK else None)
    if u: b_.parent = EB[u] if u in EB else EB[u + y]
bpy.ops.object.mode_set(mode='OBJECT'); LO.vertex_groups.clear()
for o in bpy.data.objects: o.select_set(o in (LO, ARM))
bpy.context.view_layer.objects.active = ARM; bpy.ops.object.parent_set(type='ARMATURE_AUTO'); GA = {g.index: g.name for g in LO.vertex_groups}; AD = [g.name for g in LO.vertex_groups]; nv = len(LO.data.vertices); AW = np.zeros((nv, len(AD)))
for v in LO.data.vertices:
    for g in v.groups: AW[v.index, g.group] = g.weight
bos = int((AW.sum(1) < .01).sum()); de('ağırlık', AW.shape, 'boş köşe', bos)
P = np.array([v.co for v in LO.data.vertices]); KOM = [[] for _ in range(nv)]
for e in LO.data.edges: a, c = e.vertices; KOM[a].append(c); KOM[c].append(a)
KI = np.array([(i, j) for i in range(nv) for j in KOM[i]]); DEG = np.maximum(np.bincount(KI[:, 0], minlength=nv), 1)[:, None]
def yay(A, n, k=.5):
    for _ in range(n): S = np.zeros_like(A); np.add.at(S, KI[:, 0], A[KI[:, 1]]); A = A * (1 - k) + S / DEG * k
    return A
el = np.isin([a[:5] for a in AD], ['index', 'middl', 'ring_', 'pinky', 'thumb', 'hand_']); parm = AW[:, el].sum(1) > .5
AW2 = yay(AW, 4); AW = np.where(parm[:, None], yay(AW, 1), AW2)  # eklemlerde yumuşak geçiş, parmakta az (komşu parmağa bulaşmasın)
AW[AW < .02] = 0; sr = np.sort(AW, 1)[:, -4][:, None]; AW = np.where(AW >= sr, AW, 0); AW /= np.maximum(AW.sum(1), 1e-9)[:, None]
np.savez(IS + '/agirlik.npz', AW=AW, P=P, AD=np.array(AD)); 
for g in LO.vertex_groups: g.remove(range(nv))
for j, ad in enumerate(AD):
    for i in np.nonzero(AW[:, j])[0]: LO.vertex_groups[ad].add([int(i)], float(AW[i, j]), 'REPLACE')

# ---- görünen ten: kafa (boyun ve göğüs üstüyle, sonradan başka kafa takılabilsin diye ayrı) ve uzuvlar (kol, el). Gövdenin kalanı kıyafetin altında, oyuna girmez
grup = lambda *b: AW[:, [i for i, a in enumerate(AD) if a.startswith(b)]].sum(1); kol = grup('upperarm', 'lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'); elw = grup('hand', 'thumb', 'index', 'middle', 'ring', 'pinky')
F = np.array([p.vertices for p in LO.data.polygons]); FC = P[F].mean(1); fk = kol[F].mean(1); uz_ = (fk > .35) & (FC[:, 2] < 1.52) & (np.abs(FC[:, 0]) > (.14 if KADIN else .15)); ka_ = ~uz_ & (FC[:, 2] > 1.40)
N0 = np.array([v.normal for v in LO.data.vertices])
def parca(ad, m):
    ix = np.unique(F[m]); yer = -np.ones(nv, int); yer[ix] = range(len(ix)); me = bpy.data.meshes.new(ad); me.from_pydata([tuple(p) for p in P[ix]], [], [tuple(int(q) for q in t) for t in yer[F[m]]]); me.update(); o = bpy.data.objects.new(ad, me); bpy.context.scene.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    me.normals_split_custom_set_from_vertices([tuple(q) for q in N0[ix]]); o['kose'] = [int(i) for i in ix]; return o
KAFA, UZUV = parca('kafa', ka_), parca('uzuv', uz_); de('kafa', len(KAFA.data.polygons), 'uzuv', len(UZUV.data.polygons))

# ---- uv: kafada arkadan tek yarık; kolda alttan yarık, bilekte halka, elde avuç içi / üstü ayrı
import heapq
def yol(b, a, z, bedel):
    U = {a: 0.}; G_ = {}; H = [(0., a.index, a)]
    while H:
        d, _, v = heapq.heappop(H)
        if v == z: break
        if d > U[v]: continue
        for e in v.link_edges:
            w = e.other_vert(v); t = d + e.calc_length() * bedel((v.co + w.co) / 2)
            if t < U.get(w, 1e9): U[w] = t; G_[w] = (v, e); heapq.heappush(H, (t, w.index, w))
    while z in G_: z, e = G_[z]; e.seam = True
def ac(o, is_):
    b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); is_(b); b.to_mesh(o.data); b.free(); o.data.uv_layers.new(name='uv')
    for q in bpy.data.objects: q.select_set(q == o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.002); bpy.ops.object.mode_set(mode='OBJECT')
en = lambda V, f: min(V, key=f)
def yuzde(c):  # yüz adası: kulağın arkasından öne, çene altına kadar (dikiş kulak arkasında, tepede ve çene altında kalır)
    z = -c.y; return z > -.052 + max(0, c.z - 1.70) * .35 and c.z > (1.582 if KADIN else 1.588) - max(0, z - .02) * .30 + max(0, .02 - z) * .42
def kafa_dikis(b):
    S = {f: yuzde(f.calc_center_median()) for f in b.faces}
    for _ in range(4): S = {f: (sum(S[g] for e in f.edges for g in e.link_faces) + S[f]) >= len(f.edges) for f in b.faces}
    for e in b.edges:
        if len(e.link_faces) == 2 and S[e.link_faces[0]] != S[e.link_faces[1]]: e.seam = True
        elif len(e.link_faces) == 2 and not S[e.link_faces[0]] and abs((e.verts[0].co.z + e.verts[1].co.z) / 2 - 1.60) < .5:  # ense: saçlı deri ile boyun ayrı
            z = [g.calc_center_median().z > 1.60 for g in e.link_faces]
            if z[0] != z[1]: e.seam = True
    kn = [v for v in b.verts if v.is_boundary]; dk = [v for v in b.verts if any(e.seam for e in v.link_edges) and abs(v.co.z - 1.60) < .02]; yol(b, en(dk, lambda v: abs(v.co.x) * 3 - v.co.y), en(kn, lambda v: abs(v.co.x) * 3 - v.co.y), lambda c: 1 + 60 * abs(c.x) + (20 if c.y < 0 else 0))
def uzuv_dikis(b):
    for sg, y in ((1, 'l'), (-1, 'r')):
        bi, di, or_ = B(J['hand_' + y]), B(J['lowerarm_' + y]), B(J['middle_01_' + y]); d = (bi - di).normalized(); eld = (or_ - bi).normalized(); V = [v for v in b.verts if v.co.x * sg > 0]
        ust = Vector((sg, 0, 0)); ust = (ust - eld * ust.dot(eld)).normalized(); FE = [f for f in b.faces if f.calc_center_median().x * sg > 0]; elde = {f for f in FE if (f.calc_center_median() - bi).dot(eld) > .004}
        sn = {f: f.normal.dot(ust) for f in elde}
        for _ in range(3): sn = {f: (sn[f] * 2 + sum(sn[g] for e in f.edges for g in e.link_faces if g in sn and g != f)) / 4 for f in sn}
        for e in b.edges:
            L = e.link_faces
            if len(L) == 2 and L[0].calc_center_median().x * sg > 0:
                a, c = L[0] in elde, L[1] in elde
                if a != c or (a and (sn[L[0]] > .0) != (sn[L[1]] > .0)): e.seam = True
        ic = Vector((-sg * .75, .25, -.65)).normalized(); kn = [v for v in V if v.is_boundary]; halka = [v for v in V if any(e.seam for e in v.link_edges) and abs((v.co - bi).dot(eld)) < .02]
        om = B(J['upperarm_' + y]); yol(b, en(kn, lambda v: -(v.co - om).dot(ic)), en(halka, lambda v: -(v.co - bi).dot(ic)), lambda c: 1 + 12 * max(0, .9 - ((c - (om + d * (c - om).dot(d))).normalized().dot(ic))))
ac(KAFA, kafa_dikis); ac(UZUV, uzuv_dikis)
def paketle(o, kat, buy=1.7):  # adaları gerçek boyuna getir, seçilenleri büyüt, yerleştir
    for q in bpy.data.objects: q.select_set(q == o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    if kat:
        uv = o.data.uv_layers['uv'].data
        if kat == 'ada':  # ada içindeki yüz payı çoğunluksa bütün ada büyür
            ata = {}
            def bul(a):
                while ata.setdefault(a, a) != a: a = ata[a]
                return a
            kk = {}
            for p in o.data.polygons:
                q = [(o.data.loops[l].vertex_index, round(uv[l].uv.x, 5), round(uv[l].uv.y, 5)) for l in p.loop_indices]; kk[p.index] = q[0]
                for a in q[1:]: ata[bul(a)] = bul(q[0])
            oy = {}
            for p in o.data.polygons: oy.setdefault(bul(kk[p.index]), []).append(yuzde(p.center))
            sec_ = {p.index: np.mean(oy[bul(kk[p.index])]) > .5 for p in o.data.polygons}; de('kafa adaları', [(len(v), round(float(np.mean(v)), 2)) for v in oy.values()])
        for p in o.data.polygons:
            if (sec_[p.index] if kat == 'ada' else kat(p.center)):
                for l in p.loop_indices: uv[l].uv *= buy
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.006, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
bl = {k: (B(J['hand_' + k]), (B(J['middle_01_' + k]) - B(J['hand_' + k])).normalized()) for k in 'lr'}
YUZ = {tuple(np.round(p.center, 5)) for p in KAFA.data.polygons if yuzde(p.center)}
paketle(KAFA, 'ada', 1.9); paketle(UZUV, lambda c: (c - bl['l' if c.x > 0 else 'r'][0]).dot(bl['l' if c.x > 0 else 'r'][1]) > .004)
bpy.ops.wm.save_as_mainfile(filepath=IS + '/govde.blend', compress=True); de('BITTI')
