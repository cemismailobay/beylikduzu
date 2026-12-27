# blender -b --factory-startup -P tools/arac/kabin/yap.py -- <ad> [hizli] [bak]: <ad>.py'yi kurar, ışığı pişirir, assets/cars/<ad>_ic.bin yazar
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import bpy; bpy.ops.wm.read_factory_settings(use_empty=True)
import ortak as o_; from ortak import *; ARG = sys.argv[sys.argv.index('--') + 1:]; AD = ARG[0]; ns = {k: v for k, v in vars(o_).items() if not k.startswith('__')}; exec(compile(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), AD + '.py'), encoding='utf8').read(), AD + '.py', 'exec'), ns); A = o_.A; K, KP, D, I, OF, DM = A.K, A.KP, A.D, A.I, A.OF, A.DM
if not I.f: I.ekle([(-.0021, -.010, -.0036), (.0021, -.010, -.0036), (.0007, .052, -.0028), (-.0007, .052, -.0028)], [(0, 1, 2, 3)], 'ibre', bak=(0, 0, -9))
# ---- çizim uzayından arabaya: kabin gözle taşınır, dışa bakan kenarlar kapıya uydurulur; kapı kendi ölçüsüne esner
K.v = [(x + OF.x, y + OF.y, z + OF.z) for x, y, z in K.v]
kz = lambda z: A.bp + .005 + (z + .495) / (1.255) * (A.zF - .005 - A.bp - .005); y0, y1 = A.O['y0'] + .085, A.sil
def ky(y):  # eşik ve taban arabadan; dirsek yüksekliği (0,65) göze göre kalır
    d = max(y0 + .22, min(y1 - .14, .652 + OF.y)); return d + (y - .652) / (.889 - .652) * (y1 - d) if y > .652 else y0 + (y - .235) / (.652 - .235) * (d - y0)
o = len(K.v); K.v += [(x - (.752 - A.iw) * (1 if x > 0 else -1), ky(y), kz(z)) for x, y, z in KP.v]; K.f += [[o + k for k in q] for q in KP.f]; K.m += KP.m; K.uv += KP.uv
if hasattr(A, 'kapi_son'): A.kapi_son(K.v, o)
# ---- hazır kabinden kalanlar
if getattr(A, 'hazir', True):  # False: araba tavanını ve arka duvarını kendi dosyasında kurar
    E = json.load(open(os.path.join(KOK, f'tools/arac/is/kabin/{A.ty}.json'))); P = np.array(E['p']).reshape(-1, 3, 3); m = P.mean(1); r = m - np.array(OF); ax = np.abs(m[:, 0]); X = P[:, :, :]; bz = A.O['camUst']; enb = np.max([np.linalg.norm(P[:, i] - P[:, i - 1], axis=1) for i in range(3)], 0)
    at = (r[:, 2] > .10) & (m[:, 1] < A.sil + .15) | (ax > A.iw - .10) & (m[:, 1] < A.sil + .03) & (m[:, 2] > A.bp - .02) | (r[:, 2] > -.62) & (r[:, 1] < 1.14) & (ax < max(.625, A.iw - .09)) | (m[:, 2] > bz[1] - .25) & (ax > .42) & (m[:, 1] < bz[0] - .035) | (ax < .16) & (m[:, 2] > bz[1] - .26) & (m[:, 1] < bz[0] - .035) | (enb < .2) & (ax < .25) & (m[:, 2] > bz[1] - .45) & (r[:, 1] > 1.14 - .06)  # sonuncusu: hazır kabinin ayna ve tavan lambası
    at |= ((P[:, :, 2] > bz[1] + .02) & (np.abs(P[:, :, 0]) > .42) & (P[:, :, 1] < bz[0] - .06)).any(1)  # hazır kabinin ön direği
    for t, i in zip(P[~at], m[~at]): K.ekle(t, [(0, 1, 2)], 'kumas' if i[1] > A.sil + .03 else 'eski')
    print('hazırdan kalan', int((~at).sum()), 'atılan', int(at.sum()))
# ---- ağ ve ışık
def V(p): return Vector((p[0], -p[2], p[1]))
ADL = list(MT); mats = []
for a in ADL: q = bpy.data.materials.new(a); q.use_nodes = True; b = next(n for n in q.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*lin(MT[a][0]), 1); b.inputs['Roughness'].default_value = MT[a][1]; b.inputs['Metallic'].default_value = MT[a][2]; mats.append(q)
TD = Matrix.Translation(OF) @ DM
def nesne(S, M=Matrix()):
    me = bpy.data.meshes.new(S.ad); me.from_pydata([V(M @ Vector(p)) for p in S.v], [], S.f); uv = me.uv_layers.new(name='uv')
    for q in mats: me.materials.append(q)
    for i, p in enumerate(me.polygons):
        p.material_index = ADL.index(S.m[i]); p.use_smooth = True
        for k, l in enumerate(p.loop_indices): uv.data[l].uv = S.uv[i][k] if S.uv[i] else (-1, -1)
    me.validate(clean_customdata=False); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00005); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); me.set_sharp_from_angle(angle=math.radians(38)); ob = bpy.data.objects.new(S.ad, me); bpy.context.collection.objects.link(ob); return ob
sc = bpy.context.scene; OB = {'kabin': nesne(K), 'dir': nesne(D, TD), 'ibre': nesne(I)}; OB['ibre'].hide_render = True; KV, KF, n = [], [], 0
for k in ('paint', 'detail'): Q, J = A.P[k]; KV.append(np.stack([Q[:, 0], -Q[:, 2], Q[:, 1]], 1)); KF.append(J + n); n += len(Q)
ka = bpy.data.meshes.new('kasa'); ka.from_pydata(np.concatenate(KV).tolist(), [], np.concatenate(KF).tolist()); kasa = bpy.data.objects.new('kasa', ka); bpy.context.collection.objects.link(kasa); bpy.ops.mesh.primitive_plane_add(size=60)
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24 if 'hizli' in ARG else 400; sc.cycles.max_bounces = 5; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs['Color'].default_value = (1, 1, 1, 1); ISIK = {}; bs = [next(n for n in q.node_tree.nodes if n.type == 'BSDF_PRINCIPLED') for q in mats]; sak = [(tuple(n.inputs['Base Color'].default_value), n.inputs['Metallic'].default_value) for n in bs]
for n in bs: n.inputs['Base Color'].default_value = (.22, .22, .22, 1); n.inputs['Metallic'].default_value = 0
for ad in ('kabin', 'dir'): ob = OB[ad]; a = ob.data.color_attributes.new('isik', 'FLOAT_COLOR', 'CORNER'); ob.data.color_attributes.active_color = a; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, target='VERTEX_COLORS'); q = np.empty(len(ob.data.loops) * 4, np.float32); a.data.foreach_get('color', q); ISIK[ad] = q.reshape(-1, 4)[:, :3].mean(1)
for n, (c, me_) in zip(bs, sak): n.inputs['Base Color'].default_value = c; n.inputs['Metallic'].default_value = me_
# ---- yaz (m3_ic.bin düzeni + arabaya özel başlık)
PRC = []
for ad, ob in OB.items():
    me = ob.data; n = len(me.loops); vi = np.empty(n, np.int32); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[vi]; no = np.empty(n * 3, np.float32); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3); uv = np.empty(n * 2, np.float32); me.uv_layers['uv'].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); mi = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('material_index', mi); mi = np.repeat(mi, 3)
    co = np.stack([co[:, 0], co[:, 2], -co[:, 1]], 1).astype(float); no = np.stack([no[:, 0], no[:, 2], -no[:, 1]], 1)
    if ad == 'dir': T = np.array(TD.inverted()); co = co @ T[:3, :3].T + T[:3, 3]; no = no @ T[:3, :3].T
    isk = ISIK.get(ad, np.ones(n))
    if ad in ISIK:
        _, g = np.unique(np.concatenate([vi[:, None], np.round(no * 3).astype(int)], 1), axis=0, return_inverse=True); g = g.ravel(); isk = (np.bincount(g, isk) / np.bincount(g))[g]
        for _ in range(2): t = isk.reshape(-1, 3); isk = (np.bincount(g, isk * .5 + np.repeat(t.mean(1), 3) * .5) / np.bincount(g))[g]
    isk = np.clip(.20 + 1.5 * isk ** .62, 0, 1); renk = np.array([lin(MT[a][0]) for a in ADL])[mi]; PUR = np.array([MT[a][1] for a in ADL])[mi]; MET = np.array([MT[a][2] for a in ADL])[mi]; dk = uv[:, 0] >= 0; PRC.append((ad, co, no, renk, isk, np.clip(np.where(dk[:, None], uv, np.stack([np.full(n, 1.), PUR * .48 + MET * .5], 1)), 0, 1)))
lo = np.min([p[1].min(0) for p in PRC], 0); sp = np.max([p[1].max(0) for p in PRC], 0) - lo; G = b''; mx = lambda M: [round(M[r][c], 5) for c in range(4) for r in range(4)]; KY = Matrix.Translation(OF)
H = {'lo': [round(float(q), 5) for q in lo], 'span': [round(float(q) + 1e-5, 5) for q in sp], 'at': A.AT, 'dir': mx(TD), 'R': A.R, 'of': [round(v, 4) for v in OF], **{k: mx(KY @ v) if isinstance(v, Matrix) else v for k, v in A.H.items()}, 'parts': []}; lo, sp = np.array(H['lo']), np.array(H['span'])
for ad, p, n, c, i, u in PRC:
    q = np.concatenate([np.clip(np.round((p - lo) / sp * 65535 - 32768), -32768, 32767), np.round(n * 127), np.round(np.sqrt(c) * 255), np.round(i * 255)[:, None], np.round(u * 65535)], 1).astype(np.int64); t, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.ravel(); i32 = len(t) > 65535; H['parts'].append({'k': ad, 'nv': len(t), 'ni': len(inv), **({'i32': 1} if i32 else {})}); dol = lambda s: s + b'\0' * (-len(s) % 4)
    G += dol(t[:, :3].astype('<i2').tobytes()) + np.concatenate([t[:, 3:6], np.zeros((len(t), 1), int)], 1).astype('i1').tobytes() + t[:, 6:10].astype('u1').tobytes() + t[:, 10:12].astype('<u2').tobytes() + dol(inv.astype('<u4' if i32 else '<u2').tobytes()); print('PARCA', ad, len(inv) // 3, 'üçgen', len(t), 'köşe')
hb = json.dumps(H, separators=(',', ':'), ensure_ascii=False).encode(); hb += b' ' * (-len(hb) % 4); y = os.path.join(KOK, f'assets/cars/{AD if AD != "cla" else "cla_kabin"}_ic.bin'); open(y, 'wb').write(struct.pack('<I', len(hb)) + hb + G); print('YAZILDI', (len(G) + len(hb)) // 1024, 'KB %.0f sn' % (time.time() - T00), 'atlas', A.ay + A.ah)
