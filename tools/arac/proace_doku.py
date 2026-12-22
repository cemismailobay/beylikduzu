# Proace City: kullanıcının düşük poligonlu GLB'si (geometri AYNEN) + aynı arabanın renkli modelinden pişirilen renk -> assets/cars/proace.bin + proace_renk/kabart(.webp, telefon _m)
# 1) blender -b --factory-startup -P tools/arac/proace_doku.py -- pisir <dusuk.glb> <renkli.glb> <gecici klasor>
# 2) blender -b --factory-startup -P tools/arac/proace_doku.py -- paket <dusuk.glb> <gecici klasor> <assets/cars>
import bpy, os, sys, json, struct, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
arg = sys.argv[sys.argv.index('--') + 1:]; is_, dusuk = arg[:2]; R = 2048
bpy.ops.wm.read_factory_settings(use_empty=True)
def yukle(f): bpy.ops.import_scene.gltf(filepath=f); return next(x for x in bpy.context.selected_objects if x.type == 'MESH')
o = yukle(dusuk); m = o.data

if is_ == 'pisir':
    hi = yukle(arg[2]); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.render.bake.margin = 6
    nt = hi.data.materials[0].node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL')
    em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(bs.inputs['Base Color'].links[0].from_socket, em.inputs[0]); nt.links.new(em.outputs[0], out.inputs[0])
    im = bpy.data.images.new('b', R, R); lt = m.materials[0].node_tree; t = lt.nodes.new('ShaderNodeTexImage'); t.image = im; lt.nodes.active = t
    bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='EMIT', use_selected_to_active=True, cage_extrusion=.05, max_ray_distance=.1)
    im.filepath_raw = arg[3] + '/bake.png'; im.file_format = 'PNG'; im.save(); sys.exit()

gec, cikti = map(os.path.abspath, arg[2:4]); K = 4.405 / 1.9033  # gerçek boy 4.405 m
M = np.array(o.matrix_world); V = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', V); V = V.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
T = np.empty(len(m.loops), int); m.loops.foreach_get('vertex_index', T); T = T.reshape(-1, 3)
UV = np.empty(len(m.loops) * 2); m.uv_layers[0].data.foreach_get('uv', UV); UV = UV.reshape(-1, 3, 2)
NL = np.empty(len(m.loops) * 3); m.corner_normals.foreach_get('vector', NL); NL = (NL.reshape(-1, 3) @ np.linalg.inv(M[:3, :3])).reshape(-1, 3, 3)
def oku(im): a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], -1).copy()
C = oku(bpy.data.images.load(gec + '/bake.png'))[..., :3]
P = V[T]; N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); A = np.linalg.norm(N, axis=1) / 2; N /= np.maximum(2 * A, 1e-12)[:, None]; cen = P.mean(1); nt = len(T)

# --- kaynaklı komşuluk, kopuk parçalar (0 kasa, tekerler, koltuklar)
W = np.unique(np.round(V * 2e4).astype(int), axis=0, return_inverse=True)[1].ravel()[T]; E = {}
for t in range(nt):
    for k in range(3): a, b = W[t, k], W[t, (k + 1) % 3]; E.setdefault((min(a, b), max(a, b)), []).append(t)
def grupla(uygun):
    par = list(range(nt))
    def f(x):
        while par[x] != x: par[x] = par[par[x]]; x = par[x]
        return x
    for ts in E.values():
        for b in ts[1:]:
            if uygun(ts[0], b): par[f(ts[0])] = f(b)
    return np.array([f(t) for t in range(nt)])
par = grupla(lambda a, b: True); ids, say = np.unique(par, return_counts=True); kasa = par == ids[say.argmax()]
teker = [par == i for i in ids if 500 < (par == i).sum() < 700]; assert len(teker) == 4, 'dört teker bekleniyordu'
tekerH = np.logical_or.reduce(teker)

# --- dokunun her pikselinin 3B yeri (sızıntı temizliği konuma göre)
KON = np.full((R, R, 3), np.nan, np.float32); TID = np.full((R, R), -1, np.int32)
for t in range(nt):
    q = UV[t] * R; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 1, R - 1)
    X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); d = (q[1] - q[0])[0] * (q[2] - q[0])[1] - (q[2] - q[0])[0] * (q[1] - q[0])[1]
    if abs(d) < 1e-9: continue
    b1 = ((X - q[0, 0]) * (q[2, 1] - q[0, 1]) - (q[2, 0] - q[0, 0]) * (Y - q[0, 1])) / d; b2 = ((q[1, 0] - q[0, 0]) * (Y - q[0, 1]) - (X - q[0, 0]) * (q[1, 1] - q[0, 1])) / d
    ic = (b1 >= -.02) & (b2 >= -.02) & (b1 + b2 <= 1.02); yy, xx = Y[ic].astype(int), X[ic].astype(int)
    KON[yy, xx] = (1 - b1 - b2)[ic, None] * P[t, 0] + b1[ic, None] * P[t, 1] + b2[ic, None] * P[t, 2]; TID[yy, xx] = t
kx, ky, kz = np.moveaxis(KON, 2, 0); ka = TID >= 0; kk = ka & kasa[TID]; ay = np.abs(ky)
# pişirmenin boş bıraktığı kenar pikselleri ve ada dışı: en yakın dolu pikselden doldur (UV dikişi boyada kesik koyu çizgi yapıyordu)
def doldur(dolu, n):
    dolu = dolu.copy()
    for _ in range(n):
        for ax, d in ((0, 1), (0, -1), (1, 1), (1, -1)):
            y = ~dolu & np.roll(dolu, d, ax); C[y] = np.roll(C, d, ax)[y]; dolu |= y
ic = ka.copy()
for ax in (0, 1):
    for d in (1, -1): ic &= np.roll(ka, d, ax)
doldur(ic & (C.max(2) > .004), 12)
parlak = C.max(2) > .45
ray = kk & (kx > .3) & (kx < .8) & (kz > .0) & (kz < .09) & (ay > .3) & parlak                       # sürgülü kapı rayındaki beyaz sızıntı
tm = [cen[t].mean(0) for t in teker]; kemer = np.zeros_like(ka)
for c in tm: kemer |= kk & (np.hypot(kx - c[0], kz - c[2]) < .195) & parlak & (kz < -.06)           # davlumbaz içindeki beyaz
C[ray | kemer] = (.07, .07, .075)
petrol = ka & (C[..., 2] > C[..., 0] * 1.12) & (C.max(2) < .35); C[petrol] = C[petrol].mean(1, keepdims=True) * .7  # cam direğindeki petrol yeşili -> siyah parlak

# --- teker: pişen gümüş lastiğin yanağına taşıyordu. Renk modelin kendi biçiminden: jant kenarı (JK) dışı lastik, öne çıkan kollar gümüş, çukurlar koyu; göbekteki logo dokudan kalır
JK = .236
for t in teker:
    q = P[t].reshape(-1, 3); c = (q.min(0) + q.max(0)) / 2; s = ka & t[TID]; r = np.hypot(kx - c[0], kz - c[2]) * K; d = (ay - abs(c[1])) * K
    k = np.clip((d - .045) / .012, 0, 1)[..., None] * (d > 0)[..., None]; jant = k * np.array([.66, .67, .69]) + (1 - k) * .07
    C[s & (r >= .045) & (r < JK)] = jant[s & (r >= .045) & (r < JK)]; C[s & (r >= JK)] = (.075, .075, .078)

# --- boya maskesi: zeytin renk (g, b'den belirgin büyük; kırmızı değil)
g = np.maximum(C[..., 1], .02); mask = np.clip(((C[..., 1] - C[..., 2]) / g - .07) / .06, 0, 1) * np.clip((1.2 - C[..., 0] / g) / .08, 0, 1) * np.clip((C[..., 1] - .13) / .07, 0, 1); mask[ka & ~kk] = 0
# boyanın ortasındaki küçük koyu lekeler (iki modelin yüzeyi tam örtüşmeyen yerler): 12 pikselden ince olan koyu boyasız yer boyaya katılır; açık renkli yazı/logo kalır
koyu = (mask < .5) & (C.max(2) < .27)
def yay(a, n, ters):
    for _ in range(n):
        b = a.copy()
        for ax in (0, 1):
            for d in (1, -1): b = (b & np.roll(a, d, ax)) if ters else (b | np.roll(a, d, ax))
        a = b
    return a
leke = koyu & ~yay(yay(koyu, 6, True), 8, False) & kk & (kz < .05) & (((kx > -.68) & (kx < .8)) | ((kx <= -.68) & (kz > .01)))  # far, stop, ızgara hariç
leke |= koyu & kk & (kz > .06) & (np.abs(ky) < .3) & (kx > -.2) & (kx < .8) & ~yay(yay(koyu, 6, True), 8, False)
C[leke] = np.median(C[kk & (mask > .95)], 0); mask[leke] = 1
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
renk = np.median(lin(C[kk & (mask > .95)]), 0)
# --- pişen dokuda okunmayan yazı ve amblemler silinip yeniden çizilir (gx sol +, gy yer 0, metre)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from doku_ortak import yazi
gx, gy = -ky * K, (kz - P[tekerH][..., 2].min()) * K; arka_, on_ = kk & (kx > .8), kk & (kx < -.72); govdeC = np.median(C[kk & (mask > .95)], 0)
sil = arka_ & (gy > .83) & (gy < 1.075) & (np.abs(gx) < .70) | on_ & (gy > .85) & (gy < 1.07) & (np.abs(gx) < .12) | kk & (np.abs(gx) > .8) & (np.abs(kx) < .45) & (gy > .36) & (gy < .56); C[sil] = govdeC; mask[sil] = 1
halka_ = lambda u, v, p, q, w: np.abs(np.hypot(u / p, v / q) - 1 + w) < w; toy = lambda u, v, r: halka_(u, v, r, r * .72, .09) | halka_(u, v - r * .2, r * .62, r * .26, .17) | halka_(u, v + r * .02, r * .27, r * .62, .17)
yz = arka_ & (toy(gx, gy - .955, .068) | yazi('PROACE', -gx - .47, gy - .955, .055, .068)) | on_ & toy(gx, gy - .93, .068); C[yz] = (.42, .44, .46); mask[yz] = 0
pl_ = (np.abs(gx) < .28) & (arka_ & (gy > .598) & (gy < .735) | on_ & (gy > .472) & (gy < .628)); C[pl_] = (.075, .08, .09); mask[pl_] = 0
# boya dokuda açık renk durur: koyu kasa rengi oyunda beyaza çevrilince dokudaki gürültü büyüyordu
ACIK = np.array([.87962, .88792, .87962]); C = C * (1 - mask[..., None]) + srgb(np.clip(lin(C) / renk * ACIK, 0, 1)) * mask[..., None]; renk = ACIK

# --- üçgen sınıfları
B = np.array([(a, b, 14 - a - b) for a in range(1, 13) for b in range(1, 14 - a)]) / 14; ij = np.clip((np.einsum('kb,tbc->tkc', B, UV) * R).astype(int), 0, R - 1)
tc = C[ij[..., 1], ij[..., 0]]; boyaOr = mask[ij[..., 1], ij[..., 0]].mean(1); ort = lin(tc).mean(1)
aday = (boyaOr < .3) & kasa & (cen[:, 2] > .05) & (cen[:, 2] < .37); gr = grupla(lambda a, b: aday[a] and aday[b] and N[a] @ N[b] > .97)
cam = np.full(nt, -1); icCam = np.zeros(nt, bool)
for i in np.unique(gr[aday]):
    s = (gr == i) & aday; al = A[s].sum(); n = (N[s] * A[s][:, None]).sum(0) / max(al, 1e-9); c = cen[s].mean(0)
    if al < .008: continue
    if al > .15 and n[0] < 0 and n[2] > 0: cam[s] = 0
    elif al > .1 and abs(n[1]) < .1 and abs(n[0]) > .8 and c[0] > .8: cam[s & (n[0] > 0)] = 1; icCam |= s & (n[0] < 0)
    elif abs(n[1]) > .8 and (al > .04 or (al > .008 and c[0] < -.25)):
        if n[1] * c[1] > 0: cam[s] = 2 if c[1] < 0 else 3
        else: icCam |= s
    elif al > .15: icCam |= s
cam[(cam >= 2) & (cen[:, 0] > .41) & (cen[:, 0] < .5)] = -1  # sürgülü cam ile arka cam arasındaki siyah direk
# modelde +y üçgen kelebek camı boş (delik): kasaya dokunmadan arkasına cam konur
yamaP = [np.array(q, float) for q in (((-.287, .322, .2), (-.36, .336, .118), (-.36, .34, .085)), ((-.287, .322, .2), (-.36, .34, .085), (-.287, .34, .085)))]
# --- dışarıdan görünmeyenler (modelin kendi iç yüzleri, koltukları): yerine oyunun iç mekânı
VV = np.vstack([V, *yamaP]); TT = np.vstack([T, [[len(V) + 3 * i + k for k in range(3)] for i in range(2)]]); bv = BVHTree.FromPolygons(VV.tolist(), TT.tolist())
rng = np.random.default_rng(1); D = rng.normal(size=(90, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; D = D[D[:, 2] > -.35]; gor = np.zeros(nt, bool)
for t in np.where(kasa)[0]:
    if N[t, 2] < -.7 and cen[t, 2] < -.2: gor[t] = True; continue
    dd = [Vector(d) for d in D[D @ N[t] > .02]]
    gor[t] = any(bv.ray_cast(Vector(np.array(q) @ P[t] + N[t] * 1e-4), d)[0] is None for q in ((1/3, 1/3, 1/3), (.85, .1, .05), (.05, .85, .1), (.1, .05, .85)) for d in dd)
dav = np.zeros(nt, bool)
for c in tm: dav |= kasa & (np.hypot(cen[:, 0] - c[0], cen[:, 2] - c[2]) < .19) & (np.abs(cen[:, 1]) > .2) & (cen[:, 1] * c[1] > 0)  # davlumbaz: tekerin arkasında ama aralıktan görünür
kal = kasa & (gor | dav) & ~icCam
cc = np.where(ka, cam[TID], -1); cer = kk & (cc < 0) & (kz > .05) & (kz < .31) & (ay > .27) & (ay < .36) & (kx < .85) & (C.max(2) > .22) & (mask < .5); C[cer] = (.06, .06, .065)  # cam çerçevesine pişen gri cam rengi
ort = lin(C[ij[..., 1], ij[..., 0]]).mean(1)
detay = kal & (cam < 0) & (boyaOr < .02); boya = kal & (cam < 0) & ~detay
far = detay & (cen[:, 0] < -.72) & (np.abs(cen[:, 1]) > .19) & (cen[:, 2] > -.1) & (cen[:, 2] < 0); stop = detay & (cen[:, 0] > .8) & (np.abs(cen[:, 1]) > .28) & (ort[:, 0] > 3 * ort[:, 1])
renkV = ort.copy(); renkV[far] = lin(np.array([.87, .9, .92])); renkV[stop] = lin(np.array([.7, .07, .11]))
print('zeytin', renk, '#' + ''.join('%02x' % round(v * 255) for v in srgb(renk)), 'kasa', kasa.sum(), 'boya', boya.sum(), 'detay', detay.sum(), 'cam', [(cam == i).sum() for i in range(4)], 'far', far.sum(), 'stop', stop.sum(), 'atilan', (kasa & ~kal).sum())

# --- oyun ekseni: ileri +z = -x, sol +x = -y, yukarı +y
alt = P[tekerH][..., 2].min(); orta = (P[kal][..., 0].min() + P[kal][..., 0].max()) / 2
# zA/zC/belt camın gerçek kenarından biraz içeride: torpido, tavan ve kapı denizliği camdan taşmasın
oy = lambda p: np.stack([-p[..., 1] * K, (p[..., 2] - alt) * K, -(p[..., 0] - orta) * K], -1); oyN = lambda n: np.stack([-n[..., 1], n[..., 2], -n[..., 0]], -1)
parca = []; bos = np.zeros((nt, 3))
def ekle(k, p, n, uv=None, col=None): parca.append((k, p.reshape(-1, 3), n.reshape(-1, 3), None if uv is None else uv.reshape(-1, 2), None if col is None else np.repeat(col, 3, 0)))
ekle('paint', oy(P[boya]), oyN(NL[boya]), UV[boya]); ekle('detail', oy(P[detay]), oyN(NL[detay]), UV[detay], renkV[detay])
for i in range(4):
    p, n = oy(P[cam == i]), oyN(NL[cam == i])
    if i == 3: y = oy(np.array(yamaP)); p = np.vstack([p, y]); n = np.vstack([n, np.tile([-1., .1, 0], (2, 3, 1))])
    ekle('g%d' % i, p, n)
# teker: modelin kendi tekeri. Dört yere tek geometri konduğu için iç yüz atılır, 180 derece dönük kopyası eklenir (jant iki yandan da dışa bakar)
t = max(teker, key=lambda q: q.sum()); q = oy(P[t]); n = oyN(NL[t]); lo, hi = q.reshape(-1, 3).min(0), q.reshape(-1, 3).max(0); mer = (lo + hi) / 2; q -= mer; rr = np.hypot(q[..., 1], q[..., 2]); JY = .218; q[..., 1:] *= np.where(rr < JK, JY / JK, (JY + (rr - JK) * (.331 - JY) / (.331 - JK)) / np.maximum(rr, 1e-6))[..., None]; yon = np.sign(mer[0]); wR = (hi[1] - lo[1] + hi[2] - lo[2]) / 4
al = ~((q[..., 0].mean(1) * yon < -.02) & (oyN(N[t])[:, 0] * yon < -.5)); q, n, u, c = q[al], n[al], UV[t][al], ort[t][al]; dn = np.array([-1, 1, -1])
ekle('wheel', np.vstack([q, q * dn]), np.vstack([n, n * dn]), np.vstack([u, u]), np.vstack([c, c]))
tz = sorted(oy(cen[t]).mean(0)[2] for t in teker); tx = np.mean([abs(oy(cen[t]).mean(0)[0]) for t in teker])
kp = oy(P[kal]).reshape(-1, 3); c0, c1 = oy(P[cam == 0]).reshape(-1, 3), oy(P[cam == 1]).reshape(-1, 3); yn = oy(P[cam >= 2]).reshape(-1, 3)
gov = kp[(np.abs(kp[:, 2]) < .3) & (kp[:, 1] < 1.0)]; tav = kp[(np.abs(kp[:, 0]) < .3) & (np.abs(kp[:, 2] + .3) < .6), 1].max(); f = lambda v: round(float(v), 3)
SP = dict(f=f(kp[:, 2].max()), r=f(kp[:, 2].min()), y0=.2, h=f(tav), W=f(2 * np.abs(gov[:, 0]).max()), wR=f(wR), wf=f(np.mean(tz[2:])), wr=f(np.mean(tz[:2])), zA=f(c0[:, 2].max() - .17), zB=f(c0[:, 2].min()), zC=f(c1[:, 2].max() + .05), zD=f(c1[:, 2].min()), belt=f(yn[:, 1].min() - .025), hIn=f(tav - .05), hood=f(c0[:, 1].min()), tail=1.14)
print(json.dumps(SP), 'tekerX', f(tx), 'teker genislik', f(hi[0] - lo[0]))
lo = np.min([p[1].min(0) for p in parca], 0) - .01; span = np.max([p[1].max(0) for p in parca], 0) + .01 - lo; plaka = lambda z, yx: (lambda q: [f((z - alt) * K), f(-(q - orta) * K)])((min if yx < 0 else max)(bv.ray_cast(Vector((yx * 3, y, z + d)), Vector((-yx, 0, 0)))[0][0] for y in (-.1, -.05, .05, .1) for d in (-.02, 0, .02)))  # plaka yuvasının en dış noktası [y, z]
H = dict(v=1, lo=lo.tolist(), span=span.tolist(), S=SP, pl=dict(f=plaka(-.1875, -1), r=plaka(-.1365, 1)), parts=[]); print(H['pl']); G = b''; pad = lambda b: b + b'\0' * (-len(b) % 4)
for k, p, n, uv, col in parca:
    n = n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; S = [np.round((p - lo) / span * 65535 - 32768).astype(np.int64), np.round(n * 127).astype(np.int64)]
    if col is not None: S.append(np.round(np.sqrt(np.clip(col, 0, 1)) * 255).astype(np.int64))
    if uv is not None: S.append(np.round(np.stack([uv[:, 0], 1 - uv[:, 1]], 1) * 65535).astype(np.int64))
    U, I = np.unique(np.hstack(S), axis=0, return_inverse=True); I = I.ravel(); nv = len(U); z = np.zeros((nv, 1), np.int64); assert nv < 65536
    G += pad(U[:, :3].astype('<i2').tobytes()) + np.hstack([U[:, 3:6], z]).astype('i1').tobytes(); j = 6
    if col is not None: G += np.hstack([U[:, j:j + 3], z]).astype('u1').tobytes(); j += 3
    if uv is not None: G += U[:, j:j + 2].astype('<u2').tobytes()
    G += pad(I.astype('<u2').tobytes()); H['parts'].append(dict(k=k, nv=nv, ni=len(I), col=col is not None, uv=uv is not None, i32=False))
hb = json.dumps(H, separators=(',', ':')).encode(); hb += b' ' * (-len(hb) % 4)
open(cikti + '/proace.bin', 'wb').write(struct.pack('<I', len(hb)) + hb + G)

def yaz(a, ad, q):
    for n, ek in ((R, ''), (R // 2, '_m')):
        b = a if n == R else a.reshape(n, 2, n, 2, 4).mean((1, 3)); im = bpy.data.images.new(ad + ek, n, n, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(b.astype(np.float32).ravel())
        im.filepath_raw = f'{cikti}/{ad}{ek}.webp'; im.file_format = 'WEBP'; im.save(quality=q)
yaz(np.dstack([C, 1 - .5 * mask]), 'proace_renk', 92)  # alfa 1 = sabit renk, .5 = boya (0 olmadığı için renk kaybolmaz)
kab = oku(next(i for i in bpy.data.images if i.size[0] == R and i.name not in ('bake.png',) and 'proace' not in i.name))[..., :3]; yaz(np.dstack([kab, np.ones((R, R))]), 'proace_kabart', 90)
