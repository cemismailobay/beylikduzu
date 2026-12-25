# Yeni gövdeyi oyunun iskelet düzeniyle GLB'ye yazar: blender -b -P tools/karakter/yeni_paket.py -- <çalışma klasörü> <çıktı.glb>
# Düğüm adları, sırası ve dönüşleri assets/chars/male.glb ile aynı (hareket klipleri aynen çalışır); uzunluklar yeni gövdeden. Ağ kendi A pozunda bağlanır: ters bağ matrisi o pozdan.
# Sayılar paketle.py düzeninde (konum ve uv 16 bit, aralık ±2; game.js kiyAc açar). Doku GLB'ye girmez.
import bpy, sys, os, json, struct, numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; IS, CIK = map(os.path.abspath, A[:2]); PARCA = ['kafa', 'uzuv', 'sac'] + [a for a in ('tisort', 'kot') if os.path.exists(f'{IS}/{a}2.blend')]; OLC = 2.
def glb(y): d = open(y, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; return json.loads(d[20:20 + n]), d[28 + n:]
E, _ = glb('assets/chars/male.glb'); ND = E['nodes']; AD = [n.get('name', str(i)) for i, n in enumerate(ND)]; EB = [None] * len(ND)
for i, n in enumerate(ND):
    for c in n.get('children', []): EB[c] = i
def qm(q): x, y, z, w = q; return np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
R0, T0 = {}, {}
def dun(i):
    if i in R0: return R0[i], T0[i]
    n = ND[i]; r, t = qm(n.get('rotation', [0, 0, 0, 1])), np.array(n.get('translation', [0, 0, 0]), float); assert max(abs(np.array(n.get('scale', [1, 1, 1])) - 1)) < 1e-3, (AD[i], n.get('scale'))
    if EB[i] is not None: R, T = dun(EB[i]); r, t = R @ r, R @ t + T
    R0[i], T0[i] = r, t; return r, t
JN = E['skins'][0]['joints']; [dun(i) for i in JN]; no = {AD[i]: i for i in JN}; J = {k: np.array(v) for k, v in json.load(open(IS + '/eklem.json')).items()}
def hiza(a, b):  # a yönünü b'ye en kısa yoldan çeviren dönüş
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); v, c = np.cross(a, b), a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)
COC = dict(upperarm='lowerarm', lowerarm='hand', hand='middle_01', thigh='calf', calf='foot', foot='ball', ball='ball_leaf'); RY, TY = {}, {}
for k, i in no.items():
    TY[i] = J.get(k, T0[i]); y = k[-2:] if k[-2:] in ('_l', '_r') else ''; b = k[:-2] if y else k; c = COC.get(b) or (b[:-1] + str(int(b[-1]) + 1) if b[-3:] in ('_01', '_02') and b[:-3] in ('thumb', 'index', 'middle', 'ring', 'pinky') else b[:-3] + '_04_leaf' if b[-3:] == '_03' and b[:5] != 'spine' else None); RY[i] = R0[i]
    if y and c and c + y in no:
        D = hiza(T0[no[c + y]] - T0[i], J[c + y] - J[k]); RY[i] = D @ R0[i]
        if b == 'hand':  # bileğin kendi ekseninde dönüşü: el tarağı (işaret-serçe çizgisi) tutsun; yarısı ön kola paylaştırılır, bilekte burkulma olmasın
            ek = J[c + y] - J[k]; ek /= np.linalg.norm(ek); p = lambda v: (lambda w: w / np.linalg.norm(w))(v - ek * (v @ ek)); a, h = p(D @ (T0[no['pinky_01' + y]] - T0[no['index_01' + y]])), p(J['pinky_01' + y] - J['index_01' + y]); ac = np.arctan2(np.cross(a, h) @ ek, a @ h); dn = lambda e, a: (lambda K: np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K)(np.array([[0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]])); RY[i] = dn(ek, ac) @ RY[i]; q = no['lowerarm' + y]; e2 = J[k] - J['lowerarm' + y]; RY[q] = dn(e2 / np.linalg.norm(e2), ac * .5) @ RY[q]; print('bilek dönüşü', k, round(np.degrees(ac), 1))
nodes = []; yn = {i: q for q, i in enumerate(sorted(no.values()))}
for i in sorted(no.values()):
    u = EB[i]; n = {'name': AD[i], 'rotation': ND[i].get('rotation', [0, 0, 0, 1])}; n['translation'] = [float(v) for v in (RY[u].T @ (TY[i] - TY[u]) if u in yn else TY[i])]
    if ND[i].get('children'): n['children'] = [yn[c] for c in ND[i]['children'] if c in yn]
    nodes.append(n)
kok = [yn[i] for i in no.values() if EB[i] not in yn]; TB = []
for i in JN: m = np.eye(4); m[:3, :3] = RY[i].T; m[:3, 3] = -RY[i].T @ TY[i]; TB.append(m.T.ravel())
kutu = bytearray(); BV, AC = [], []
def ekle(a, tur, kod, norm=False, adim=None, sinir=None):
    while len(kutu) % 4: kutu.append(0)
    BV.append(dict(buffer=0, byteOffset=len(kutu), byteLength=a.nbytes, **({'byteStride': adim} if adim else {}))); q = dict(bufferView=len(BV) - 1, componentType=kod, count=len(a), type=tur, **({'normalized': True} if norm else {}))
    if sinir: q['min'], q['max'] = sinir
    kutu.extend(a.tobytes()); AC.append(q); return len(AC) - 1
D = np.load(IS + '/agirlik.npz'); AW, WA = D['AW'], [str(a) for a in D['AD']]; sira = {AD[i]: q for q, i in enumerate(JN)}; WJ = np.array([sira[a] for a in WA]); meshes, mats = [], []
for ad in PARCA:
    kiy = ad not in ('kafa', 'uzuv', 'sac'); bpy.ops.wm.open_mainfile(filepath=f'{IS}/{ad}2.blend' if kiy else IS + '/govde.blend'); o = bpy.data.objects['kafa' if ad == 'sac' else ad]; me = o.data; me.calc_loop_triangles(); T = np.array([t.loops for t in me.loop_triangles]); LV = np.array([l.vertex_index for l in me.loops]); UV = np.array([u.uv for u in me.uv_layers['uv'].data]); V = np.array([v.co for v in me.vertices]); N = np.zeros((len(V), 3)); CN = np.array([c.vector for c in me.corner_normals]); N[LV] = CN
    if ad == 'sac':  # saçlı deri: kabuk saç bu ağdan çoğaltılır (game.js ykSac)
        im = bpy.data.images.load(IS + '/kafa_veri.png'); im.colorspace_settings.name = 'Non-Color'; w_, h_ = im.size; px = np.empty(w_ * h_ * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(h_, w_, 4)[..., 0]; q = UV[T].mean(1); v = np.array([px[np.clip((UV[T][:, c, 1] * h_).astype(int), 0, h_ - 1), np.clip((UV[T][:, c, 0] * w_).astype(int), 0, w_ - 1)] for c in range(3)]).max(0); T = T[v > .665]; tut = np.unique(T); yer = -np.ones(len(LV), int); yer[tut] = range(len(tut)); T = yer[T]; LV, UV = LV[tut], UV[tut]
    an = np.c_[LV, np.round(UV * 32767).astype(int)]; tek, ix, ters = np.unique(an, axis=0, return_index=True, return_inverse=True); vi = LV[ix]; g = lambda a: np.c_[a[:, 0], a[:, 2], -a[:, 1]]; P, Q, U = g(V[vi]), g(N[vi]), UV[ix]; W = np.load(f'{IS}/{ad}_agirlik.npy')[vi] if kiy else AW[np.array(o['kose'])[vi]]; s4 = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, s4, 1); w4 /= w4.sum(1)[:, None]; w8 = np.round(w4 * 255).astype(int); w8[:, 0] += 255 - w8.sum(1)
    pq = np.c_[np.round(P / OLC * 32767), np.zeros(len(P))].astype('<i2'); at = dict(POSITION=ekle(pq, 'VEC3', 5122, True, 8, (pq[:, :3].min(0).tolist(), pq[:, :3].max(0).tolist())), NORMAL=ekle(np.c_[np.round(Q * 127), np.zeros(len(Q))].astype('i1'), 'VEC3', 5120, True, 4), TEXCOORD_0=ekle(np.round(np.c_[U[:, 0], 1 - U[:, 1]] / OLC * 32767).astype('<i2'), 'VEC2', 5122, True, 4), JOINTS_0=ekle(WJ[s4].astype('u1'), 'VEC4', 5121, False, 4), WEIGHTS_0=ekle(w8.astype('u1'), 'VEC4', 5121, True, 4))
    mats.append({'name': 'MI_' + ad}); meshes.append({'name': ad, 'primitives': [{'attributes': at, 'indices': ekle(ters.ravel()[T].astype('<u2').ravel(), 'SCALAR', 5123), 'material': len(mats) - 1}]}); print(ad, 'köşe', len(P), 'üçgen', len(T))
ib = ekle(np.array(TB, '<f4'), 'MAT4', 5126); ilk = len(nodes)
for q, m in enumerate(meshes): nodes.append({'name': m['name'], 'mesh': q, 'skin': 0})
j = dict(asset={'version': '2.0', 'generator': 'yeni_paket.py', 'extras': {'paket': OLC}}, scene=0, scenes=[{'nodes': kok + list(range(ilk, len(nodes)))}], nodes=nodes, meshes=meshes, materials=mats, skins=[{'joints': [yn[i] for i in JN], 'inverseBindMatrices': ib, 'skeleton': kok[0]}], accessors=AC, bufferViews=BV, buffers=[{'byteLength': len(kutu) + (-len(kutu) % 4)}])
kutu.extend(b'\0' * (-len(kutu) % 4)); s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); open(CIK, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(kutu)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(kutu), b'BIN\0') + bytes(kutu)); print('BITTI', os.path.getsize(CIK) // 1024, 'KB')
