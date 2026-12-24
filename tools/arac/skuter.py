# Arora Cappucino S50: renksiz Meshy GLB'sinden oyuna. blender -b --factory-startup -P tools/arac/skuter.py -- <ham.glb> <yazı klasörü> <çıktı klasörü> [önizleme]
# Model ekseni: ön -x, sağ +y, yukarı z. Oyun: x sol, y yukarı, z ileri. Çıktı: arora.bin (govde, on: gidonla dönen takım, teker, lo) + arora_renk.webp (alfa: 1 boya, .5 sabit renk) + arora_kabart.webp (rg kabartma, b pürüz)
import bpy, sys, os, json, struct, math, random; import numpy as np; from mathutils import Vector; from mathutils.bvhtree import BVHTree
glb, yaz_k, cik = sys.argv[sys.argv.index('--') + 1:][:3]; ONIZ = 'onizleme' in sys.argv; N = 2048; S = 1.038; Z0 = -.637; XM = -.081; ON, AR = (-.723, -.412), (.5615, -.412)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(); bpy.ops.import_scene.gltf(filepath=glb); o = next(q for q in bpy.context.scene.objects if q.type == 'MESH'); m = o.data; m.calc_loop_triangles(); mw = o.matrix_world; M3 = np.array(mw.to_3x3().normalized())
W = np.array([mw @ v.co for v in m.vertices]); T = np.array([t.vertices[:] for t in m.loop_triangles]); LT = np.array([t.loops[:] for t in m.loop_triangles]); uvl = np.array([d.uv[:] for d in m.uv_layers[0].data]); V = W[T]; UV = uvl[LT]; CN = np.array([c.vector[:] for c in m.corner_normals])[LT] @ M3.T
FN = np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0]); FN /= np.maximum(np.linalg.norm(FN, axis=1, keepdims=True), 1e-9); C = V.mean(1); nrm_im = next(i for i in bpy.data.images if i.size[0] > 1000); assert nrm_im.size[0] == N
NM = np.array(nrm_im.pixels[:], np.float32).reshape(N, N, 4)[:, :, :3]
X = lambda p: (p - 650) / 650; Z = lambda p: (450 - p) / 650  # yan çizimin pikseli -> model
def ic(px, py, pol): # çokgenin içinde mi
    r = np.zeros(px.shape, bool); n = len(pol)
    for i in range(n):
        (x0, y0), (x1, y1) = pol[i], pol[i - 1]
        if y0 != y1: r ^= ((y0 > py) != (y1 > py)) & (px < (x1 - x0) * (py - y0) / (y1 - y0) + x0)
    return r
yan = lambda *p: [(X(a), Z(b)) for a, b in p]; arn = lambda *p: [((a - 650) / 684, (450 - b) / 684) for a, b in p]
# ---- parçalar ----
def teker_mi(P):
    r = np.zeros(len(P), bool)
    for ax, az in (ON, AR): r |= (np.hypot(P[:, 0] - ax, P[:, 2] - az) < .236) & (np.abs(P[:, 1]) < .062)
    return r
tek = teker_mi(C)
bas = C[:, 2] > np.interp(C[:, 0], [X(300), X(320), X(372), X(400), X(445), X(500)], [Z(256), Z(256), Z(262), Z(285), Z(314), Z(314)]); bas &= C[:, 0] < X(500)
kem = np.interp(-C[:, 2], [.045, .06, .1, .19, .4, .7], [.05, .10, .132, .15, .2, .2]); alt = (C[:, 0] < -.585) & (C[:, 2] < -.045) & (np.abs(C[:, 1]) < kem)
onT = (bas | alt) & ~tek; gov = ~tek & ~onT; print('UCGEN govde', gov.sum(), 'on', onT.sum(), 'teker', tek.sum())
# ---- gölge (köşede ışın) ----
bvh = BVHTree.FromPolygons([tuple(v) for v in W], [tuple(t) for t in T[~tek]]); rnd = random.Random(4); YON = []
for i in range(28): z = 1 - (i + .5) / 28; a = i * 2.39996; r = math.sqrt(1 - z * z); YON.append(Vector((r * math.cos(a), r * math.sin(a), z)))
VN = np.zeros_like(W); np.add.at(VN, T.ravel(), np.repeat(FN, 3, 0)); VN /= np.maximum(np.linalg.norm(VN, axis=1, keepdims=True), 1e-9); AO = np.ones(len(W))
for i in np.unique(T[~tek]):
    n = Vector(VN[i]); q = n.to_track_quat('Z', 'Y'); p = Vector(W[i]) + n * .004; AO[i] = 1 - sum(1 for d in YON if bvh.ray_cast(p, q @ d, .3)[0] is not None) / 28
# ---- doku uzayına yer, yön, gölge ----
PX = np.full((N, N, 3), np.nan, np.float32); NX = np.zeros((N, N, 3), np.float32); GX = np.ones((N, N), np.float32)
for t in np.nonzero(~tek)[0]:
    u = UV[t] * N - .5; lo = np.maximum(np.floor(u.min(0)).astype(int) - 1, 0); hi = np.minimum(np.ceil(u.max(0)).astype(int) + 1, N - 1); 
    if (hi < lo).any(): continue
    gx, gy = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); d = (u[1, 0] - u[0, 0]) * (u[2, 1] - u[0, 1]) - (u[2, 0] - u[0, 0]) * (u[1, 1] - u[0, 1])
    if abs(d) < 1e-9: continue
    b = ((gx - u[0, 0]) * (u[2, 1] - u[0, 1]) - (u[2, 0] - u[0, 0]) * (gy - u[0, 1])) / d; c = ((u[1, 0] - u[0, 0]) * (gy - u[0, 1]) - (gx - u[0, 0]) * (u[1, 1] - u[0, 1])) / d; a = 1 - b - c; e = .6 / max(1, math.sqrt(abs(d))) * 1.6; k = (a >= -e) & (b >= -e) & (c >= -e)
    if not k.any(): continue
    w = np.stack([a, b, c], -1)[k]; yy, xx = gy[k], gx[k]; PX[yy, xx] = w @ V[t]; NX[yy, xx] = FN[t]; GX[yy, xx] = w @ AO[T[t]]
dolu = ~np.isnan(PX[:, :, 0]); yx = np.nonzero(dolu); P = PX[yx]; NN = NX[yx]; x, y, z = P.T; ay = np.abs(y); nx, ny, nz = NN.T; K = len(x)
# ---- boya: renk (sRGB), mask, pürüz ----
R = np.ones((K, 3), np.float32); MK = np.ones(K, np.float32); PU = np.full(K, .24, np.float32); hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def b(s, renk, pu, mk=.5): R[s] = hx(renk); PU[s] = pu; MK[s] = mk
SI, KR, LA = '#17181a', '#c8ccd0', '#1b1b1d'
yg = lambda p, s=True: ic(x, z, yan(*p)) & s; ag = lambda p: ic(y, z, arn(*p)); og = lambda p: ic(ay, z, arn(*p))
# alt: siyah plastik ve motor
ust = np.interp(x, [X(q) for q in (325, 362, 410, 500, 560, 640, 700, 780, 862, 900, 960, 1040, 1110, 1175)], [Z(q) for q in (672, 712, 726, 729, 723, 701, 678, 641, 612, 606, 591, 570, 541, 507)]); alt_ = (x > X(325)) & (z < ust); b(alt_, SI, .62)
b(yg([(600, 606), (865, 609), (800, 628), (655, 641), (598, 641)]), SI, .6); b(yg([(662, 623), (672, 612), (760, 610), (758, 622), (668, 634)], ay > .2), KR, .16)
b(yg([(800, 648), (1050, 668), (1068, 700), (1045, 752), (900, 757), (800, 738)], y < -.07), '#26282b', .5)
b((x > .28) & alt_ & (y > .1) & ic(-x, z, [(X(a), Z(c)) for a, c in [(255, 654), (405, 667), (442, 712), (433, 746), (400, 752), (212, 737), (230, 690)]]) & (ny > .25), '#b4b8bc', .3)
for p in ([(262, 683), (378, 700), (378, 708), (260, 692)], [(250, 708), (372, 722), (372, 730), (250, 717)], [(300, 668), (395, 681), (395, 687), (300, 675)]): b((y > .13) & ic(-x, z, [(X(a), Z(c)) for a, c in p]), '#101112', .6)
# taban paspası ve iç ayaklık
b((x > X(405)) & (x < X(605)) & (z > -.36) & (z < -.27) & (nz > .5) & (ay < .222), LA, .88); b((x > X(318)) & (x < X(440)) & (nx > .12) & (z < -.25 + np.maximum(0, ay - .05) * .95) & (z > -.36) & (ay < .222), LA, .88)
b(yg([(588, 505), (616, 505), (616, 606), (588, 606)], ay < .1) & (nx < -.2) & (((z > Z(576)) & (z < Z(565))) | ((z > Z(592)) & (z < Z(582))) | ((z > Z(604)) & (z < Z(597)))), '#0c0d0e', .7)
# krom taşıyıcı, sele
b(yg([(918, 402), (1080, 350), (1216, 349), (1224, 364), (1095, 370), (1036, 418), (1024, 414), (1058, 374), (936, 422)], ay > .06) | ((x > X(1070)) & (x < X(1206)) & (z < Z(350)) & (z > Z(372))), KR, .14)
SELE = [(555, 440), (555, 400), (590, 372), (650, 335), (735, 330), (830, 312), (886, 312), (1034, 312), (1068, 336), (1069, 357), (1000, 384), (915, 404), (800, 411), (745, 420), (700, 432), (650, 456), (607, 491), (583, 490), (570, 470)]
sel = yg(SELE) & ~((ay > .105) & (x > X(925)) & yg([(918, 404), (1080, 352), (1080, 368), (936, 422)])); b(sel, '#48372e', .5)
# kutu
kut = (x > X(1036)) & (z > Z(352)); MK[kut] = 1; R[kut] = 1; PU[kut] = .24
b(kut & ((y + .028) ** 2 + (z - .31) ** 2 < .019 ** 2) & (nx > .3), '#141516', .4); b(kut & (nx < -.35) & (z > Z(214)) & (z < Z(178)) & (ay < .125), '#2b2321', .6); b(kut & (x < X(1056)) & (nx < .2) & (z > Z(292)) & (z < Z(236)) & (ay > .085) & (ay < .125), '#141516', .5)
b(kut & yg([(1196, 188), (1228, 196), (1262, 222), (1256, 227), (1200, 208)], ay > .035), '#b3121a', .12)
b((x > X(1207)) & (z < Z(357)) & (z > Z(388)), '#b3121a', .15)
# yan panel: ışık şeridi, sinyal, yazı
sd = [(783, 512), (985, 497), (996, 503), (992, 513), (795, 531), (781, 526)]; s = yg(sd, ay > .13); b(s, '#2b2d30', .35); t = (x - X(791)) / (X(988) - X(791)); orta = Z(521) + (Z(505) - Z(521)) * t; g = s & (t > .01) & (t < .99) & (np.abs(z - orta) < .0085) & ((t * 10) % 1 > .12); b(g, '#e2e6e9', .15)
b(yg([(1048, 489), (1118, 484), (1121, 497), (1092, 507), (1041, 509)], ay > .1), '#d5dade', .1)
def resim(ad):
    i = bpy.data.images.load(os.path.join(yaz_k, 'y_%s.png' % ad)); w, h = i.size; a = np.array(i.pixels[:], np.float32).reshape(h, w, 4); k = np.nonzero(a[:, :, 3].max(0) > .1)[0]; q = np.nonzero(a[:, :, 3].max(1) > .1)[0]; return a[q[0]:q[-1] + 1, k[0]:k[-1] + 1]
def damga(ad, s, u, v, renk=None, pu=.2): # u, v: 0..1 resim içi
    a = resim(ad); h, w = a.shape[:2]; k = s & (u >= 0) & (u < 1) & (v >= 0) & (v < 1); i = np.nonzero(k)[0]; q = a[(v[i] * h).astype(int), (u[i] * w).astype(int)]; al = q[:, 3] > .45; i = i[al]; R[i] = hx(renk) if renk else q[al, :3]; MK[i] = .5; PU[i] = pu
for sg in (-1, 1): # yazı iki yanda da soldan sağa okunur
    u = (x - .315) / .215 if sg < 0 else (.53 - x) / .215; damga('cap', (y * sg > .15) & (ny * sg > .2), u, (z + .172) / .040, '#d4d7da'); u = (x - .305) / .105 if sg < 0 else (.41 - x) / .105; damga('arora', sel & (y * sg > .1), u, (z - .098) / .026)
# arka: kırmızı stop, reflektörler, plaka
b((x > X(1010)) & (x < X(1180)) & (z > ust) & (z < Z(441)) & (nx > -.2) & (((ay < .098) & (z < Z(446)) & (nx > .25)) | yg([(1108, 446), (1178, 505), (1120, 536), (1050, 562), (1085, 512), (1122, 497), (1118, 484), (1078, 484)])), '#b0101a', .1)
b(ag([(630, 543), (673, 543), (673, 574), (630, 574)]) & (x > .78), '#b0101a', .15); b((x > .6) & (y > .09) & (y < .14) & (z < Z(578) + .01) & (z > -.25) & (nx > .3), '#d8861c', .15)
pl = ag([(585, 573), (720, 575), (714, 641), (585, 636)]) & (x > .78) & (nx > .3); b(pl, '#eceeef', .4)
# ön: göğüs şeridi, bayrak, amblem, sinyaller, yazı
on = (x < -.36) & (nx < .1); s = on & (ay < .026) & (z > .056) & (z < .243); b(s, '#8d9297', .2); b(s & (ay < .019) & (z > .066) & (z < .234), '#17181a', .2); b(s & (ay < .012) & (z > .074) & (z < .226), '#e4e8eb', .12)
s = on & (ay < .0215) & (z > .004) & (z < .046); b(s, '#f2f2f0', .3); b(s & (y > .0072), '#d3222a', .3); b(s & (y < -.0072), '#1f8a4a', .3)
s = on & (y ** 2 + (z - .2635) ** 2 < .0165 ** 2); b(s, '#c9cdd1', .15); b(s & (y ** 2 + (z - .2635) ** 2 < .0135 ** 2), '#c21f26', .2); b(s & (y ** 2 + (z - .2635) ** 2 < .0125 ** 2) & ((ay < .0022) | (np.abs(z - .2635) < .0022)), '#f4f4f4', .2)
b(on & (z < .06) & (z > -.05) & ic(-ay, z, arn((503, 427), (560, 432), (575, 471), (513, 450), (504, 443))), '#dbe0e4', .08); damga('kapak', on & (y < -.03), (-y - .036) / .098, (z - .186) / .027, '#d4d7da')
# baş: far, elcik, düğme, ayna, gösterge, kontak
rf = np.hypot(y, z - .38); s = (x < -.46) & (nx < .3); b(s & (rf < .066), '#1a1c1f', .3); b(s & (rf < .0605), '#f3f6f8', .1); b(s & (rf < .0475), '#23272c', .08); b(s & (rf < .046) & ((np.abs(z - .38) < .005) | (ay < .005)), '#aab0b6', .12); b(s & (np.hypot(y, z - .38 - .022) < .015), '#cfd6dc', .05); b(s & (np.hypot(y, z - .38 + .022) < .015), '#cfd6dc', .05)
bs = (x < X(500)) & (z > .3); b(bs & (ay > .172) & (ay < .206) & (z < .44), '#17181a', .55); b(bs & (ay > .206) & (z < .44), '#3a2b26', .75); b(bs & (ay > .206) & (z < .44) & (x < -.318), KR, .15); b(bs & (ay > .292) & (z < .44) & (x > -.318), KR, .18)
b(bs & (z > .425) & (ay > .135) & (ay < .235) & (z < .53 + .0), KR, .14); b(bs & (z > .418) & (z < .458) & (ay > .135) & (ay < .175), '#17181a', .6)
ay_ = bs & (z > .515) & (ay > .213); MK[ay_] = 1; R[ay_] = 1; PU[ay_] = .22; b(ay_ & (nx > .35), '#7f93a6', .03)
s = bs & (nz > .35) & (z > .39); rg = np.hypot((x + .332) / .05, y / .066); b(s & (rg < 1), '#2a2c2f', .3); b(s & (rg < .88), '#dfe4e8', .1); b(s & (rg < .8) & (rg > .72) & (x < -.31), '#c8322f', .1); b(s & (np.abs(y - (x + .332) * .5) < .0022) & (rg < .62) & (x < -.32), '#20242a', .1)
b((x > X(405)) & (x < X(446)) & (z < .222) & (z > .02) & (ay < .075) & (nx > -.95) & (np.hypot(x + .335, z - .195) < .026) , '#17181a', .4); b((x > -.352) & (x < -.3) & (z < .17) & (z > .02) & (ay < .05), '#17181a', .35)
# çatal
s = (x < -.575) & (z < -.185) & (ay > .06) & (ay < .135) & ~((x > X(245)) & (z > Z(655))); b(s, '#a6abb0', .28); b(s & (x > X(212)) & (z < Z(665)) & (y < 0), '#5b6065', .35)
R *= (.42 + .58 * np.clip(GX[yx], 0, 1) ** .8)[:, None]
# ---- teker (yeni): dokunun boşalan yerinde renk kareleri ----
bos = ~dolu
def yer_bul(w, h):
    I = np.cumsum(np.cumsum(np.pad(dolu.astype(np.int32), ((1, 0), (1, 0))), 0), 1); H = I[h:, w:] - I[:-h, w:] - I[h:, :-w] + I[:-h, :-w]; q = np.argwhere(H == 0); assert len(q), 'dokuda boş yer yok'; y0, x0 = q[0]; dolu[y0:y0 + h, x0:x0 + w] = True; return x0, y0
RK = np.ones((N, N, 3), np.float32); MM = np.full((N, N), .5, np.float32); PP = np.full((N, N), .5, np.float32); KB = NM.copy(); RK[yx] = R; MM[yx] = MK; PP[yx] = PU; KARE = {}
for ad, rk, mk, pu in (('lastik', '#1c1d1f', .5, .9), ('beyaz', '#e9e8e4', .5, .6), ('boya', '#ffffff', 1, .3), ('koyu', '#101113', .5, .6), ('disk', '#9ea3a8', .5, .25), ('gumus', '#b0b4b8', .5, .28), ('boyaK', '#8a8a8a', 1, .4)):
    x0, y0 = yer_bul(24, 24); RK[y0:y0 + 24, x0:x0 + 24] = hx(rk); MM[y0:y0 + 24, x0:x0 + 24] = mk; PP[y0:y0 + 24, x0:x0 + 24] = pu; KB[y0:y0 + 24, x0:x0 + 24] = (.5, .5, 1); KARE[ad] = ((x0 + 12) / N, (y0 + 12) / N)
sw, sh = 96, 128; x0, y0 = yer_bul(sw + 8, sh); qx, qy = np.meshgrid(np.arange(sw + 8) / (sw + 7), np.arange(sh) / sh); e = np.abs(qx - .5) * 2; kan = ((qy * 2 + e * .9) % 1 < .16) & (e > .16) | (np.abs(e - .5) < .03) & ((qy * 2) % 1 < .6); y1 = slice(y0, y0 + sh), slice(x0, x0 + sw + 8); RK[y1] = np.where(kan[..., None], hx('#0a0a0b'), hx('#232426')); PP[y1] = .92; KB[y1] = (.5, .5, 1); SIRT = (x0 / N, y0 / N, (sw + 8) / N, sh / N)
YAMA = {}
for ad, w, h in (('plaka', 192, 96), ('getir', 192, 96)): # hazır resimler: plaka ve Getir kutusunun yazısı
    a = resim(ad) if ad == 'plaka' else None; x0, y0 = yer_bul(w + 8, h + 8); g = np.zeros((h + 8, w + 8, 3), np.float32)
    if a is None: # yazı ortada, zemin kutunun moru
        q = resim(ad); g[:] = 1; kh = int(h * .72); kw = int(kh * q.shape[1] / q.shape[0]); kw = min(kw, int(w * .86)); kh = int(kw * q.shape[0] / q.shape[1]); iy = (np.arange(kh) * q.shape[0] / kh).astype(int); ix = (np.arange(kw) * q.shape[1] / kw).astype(int); p = q[iy][:, ix]; oy, ox = 4 + (h - kh) // 2, 4 + (w - kw) // 2; al = p[:, :, 3:]; g[oy:oy + kh, ox:ox + kw] = g[oy:oy + kh, ox:ox + kw] * (1 - al) + p[:, :, :3] * al
    else: iy = ((np.arange(h + 8) - 4).clip(0, h - 1) * a.shape[0] / h).astype(int); ix = ((np.arange(w + 8) - 4).clip(0, w - 1) * a.shape[1] / w).astype(int); g = a[iy][:, ix, :3]
    k = slice(y0, y0 + h + 8), slice(x0, x0 + w + 8); RK[k] = g; MM[k] = .5 if a is not None else np.where(g.sum(2) > 2.97, 1, .5); PP[k] = .45 if a is not None else np.where(g.sum(2) > 2.97, .24, .4); KB[k] = (.5, .5, 1); YAMA[ad] = [round(q, 5) for q in ((x0 + 4) / N, 1 - (y0 + 4) / N, (x0 + 4 + w) / N, 1 - (y0 + 4 + h) / N)]
def tekerlek(kaba=False): # aks x boyunca (oyun ekseni), dış yüz +x sol yan: disk solda
    P_, N_, U_ = [], [], []; R_, D = .2335, .058; ns = 20 if kaba else 40
    def torna(pr, uvf, ters=False):
        for i in range(ns):
            a0, a1 = [2 * math.pi * k / ns for k in (i, i + 1)]
            for (xa, ra), (xb, rb), j in [(pr[j], pr[j + 1], j) for j in range(len(pr) - 1)]:
                q = [(xa, ra, a0), (xb, rb, a0), (xb, rb, a1), (xa, ra, a1)]; nn = (rb - ra, -(xb - xa)); l = math.hypot(*nn) or 1; nn = (-nn[0] / l, -nn[1] / l)
                if ters: nn = (-nn[0], -nn[1])
                v = [(X_, r * math.cos(a), r * math.sin(a)) for X_, r, a in q]; n = [(nn[0], nn[1] * math.cos(a), nn[1] * math.sin(a)) for _, _, a in q]; u = uvf(i, j, len(pr) - 1)
                for t in ((0, 1, 2), (0, 2, 3)) if not ters else ((0, 2, 1), (0, 3, 2)):
                    for k in t: P_.append(v[k]); N_.append(n[k]); U_.append(u[k])
    ka = lambda ad: (lambda i, j, n: [KARE[ad]] * 4)
    sirt = lambda i, j, n: [(SIRT[0] + SIRT[2] * f, SIRT[1] + SIRT[3] * g) for f, g in ((j / n, 0), ((j + 1) / n, 0), ((j + 1) / n, .98), (j / n, .98))]
    torna([(-.048, .2205), (-.034, .2295), (-.012, .2335), (.012, .2335), (.034, .2295), (.048, .2205)], sirt)
    for s in (-1, 1):
        t = s < 0; torna([(s * .048, .2205), (s * .0555, .206)], ka('lastik'), not t); torna([(s * .0555, .206), (s * .0545, .172)], ka('beyaz'), not t); torna([(s * .0545, .172), (s * .047, .163)], ka('lastik'), not t); torna([(s * .047, .163), (s * .044, .152), (s * .030, .146)], ka('boya'), not t)
    torna([(-.030, .146), (.030, .146)], ka('boyaK'), True)
    for s in (-1, 1): torna([(s * .024, .066), (s * .031, .056), (s * .031, .0)], ka('boya'), s > 0)
    torna([(-.024, .066), (.024, .066)], ka('boya'))
    if not kaba:
        def kutu(c, ad):
            for f in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
                p = [np.array(c[k]) for k in f]; n = np.cross(p[1] - p[0], p[2] - p[0]); l = np.linalg.norm(n) or 1; n = n / l; mer = np.mean([np.array(q) for q in c], 0)
                if n @ (np.mean(p, 0) - mer) < 0: p = p[::-1]; n = -n
                for t in ((0, 1, 2), (0, 2, 3)):
                    for k in t: P_.append(tuple(p[k])); N_.append(tuple(n)); U_.append(KARE[ad])
        for i in range(18): # yelpaze dilimler
            a = 2 * math.pi * i / 18; ca, sa = math.cos(a), math.sin(a); L = []
            for xx, w0, w1 in ((-.018, .0048, .0095), (.018, .0048, .0095)):
                for r, w in ((.060, -w0), (.060, w0), (.150, w1), (.150, -w1)): L.append((xx, r * ca - w * sa, r * sa + w * ca))
            kutu(L, 'boya')
        torna([(.0365, .112), (.0365, .062)], ka('disk'), True); torna([(.0335, .062), (.0335, .112)], ka('disk'), False); torna([(.0335, .112), (.0365, .112)], ka('disk'))
    return np.array(P_), np.array(N_), np.array(U_)
# ---- doku taşırma (kenarda boşluk rengi sızmasın) ----
d = dolu.copy()
for _ in range(10):
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        q = np.roll(d, (dy, dx), (0, 1)) & ~d
        for A in (RK, MM, PP): A[q] = np.roll(A, (dy, dx), (0, 1))[q]
        d |= q
# ---- dosyalar ----
def yaz_im(a, ad, n, q):
    i = bpy.data.images.new(ad, N, N, alpha=True); i.alpha_mode = 'CHANNEL_PACKED'; i.colorspace_settings.name = 'sRGB'; i.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel()); i.update()
    if n != N: i.scale(n, n)
    if ad.startswith('arora'): i.filepath_raw = os.path.join(cik, ad + '.webp'); i.file_format = 'WEBP'; i.save(quality=q)
    else: i.filepath_raw = os.path.join(cik, ad + '.png'); i.file_format = 'PNG'; i.save()
    return i
RA = np.dstack([RK, MM]); KA = np.dstack([KB[:, :, :2], PP, np.ones((N, N))]); os.makedirs(cik, exist_ok=True); [yaz_im(A, ad + ek, n, q) for A, ad, q in ((RA, 'arora_renk', 88), (KA, 'arora_kabart', 86)) for ek, n in (('', N), ('_m', N // 2))]
cev = lambda p: np.stack([-p[..., 1] * S, (p[..., 2] - Z0) * S, -(p[..., 0] - XM) * S], -1); yon = lambda n: np.stack([-n[..., 1], n[..., 2], -n[..., 0]], -1)
def sade(sec, hedef): # uzak hali
    me = bpy.data.meshes.new('l'); q = V[sec].reshape(-1, 3); me.from_pydata([tuple(v) for v in q], [], [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(len(q) // 3)]); ul = me.uv_layers.new(); ul.data.foreach_set('uv', UV[sec].reshape(-1).astype(np.float32)); ob = bpy.data.objects.new('l', me); bpy.context.scene.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=.0005); bpy.ops.object.mode_set(mode='OBJECT'); mo = ob.modifiers.new('d', 'DECIMATE'); mo.ratio = hedef / sec.sum(); bpy.ops.object.modifier_apply(modifier='d'); me = ob.data; me.shade_smooth(); me.calc_loop_triangles(); l = np.array([t.loops[:] for t in me.loop_triangles]).ravel(); vi = np.array([t.vertices[:] for t in me.loop_triangles]).ravel()
    co = np.array([v.co[:] for v in me.vertices])[vi]; no = np.array([c.vector[:] for c in me.corner_normals])[l]; uu = np.array([q.uv[:] for q in me.uv_layers[0].data])[l]; bpy.data.objects.remove(ob); return co, no, uu
PRC = []; PRC.append(('govde', cev(V[gov].reshape(-1, 3)), yon(CN[gov].reshape(-1, 3)), UV[gov].reshape(-1, 2))); PRC.append(('on', cev(V[onT].reshape(-1, 3)), yon(CN[onT].reshape(-1, 3)), UV[onT].reshape(-1, 2))); PRC.append(('teker', *tekerlek()))
c, n, u = sade(~tek, 1500); tp, tn, tu = tekerlek(True); tz = [(q[0] - XM) * -S for q in (ON, AR)]; ty = (ON[1] - Z0) * S; PRC.append(('lo', np.concatenate([cev(c)] + [tp + (0, .2335, q) for q in tz]), np.concatenate([yon(n), tn, tn]), np.concatenate([u, tu, tu])))
lo = np.min([p[1].min(0) for p in PRC], 0); hi = np.max([p[1].max(0) for p in PRC], 0); sp = hi - lo; G = b''; H = {'S': {'wf': round(tz[0], 4), 'wr': round(tz[1], 4), 'wR': .2335}, 'pl': {}, 'yama': YAMA, 'lo': [round(float(q), 5) for q in lo], 'span': [round(float(q), 5) for q in sp], 'parts': []}; lo, sp = np.array(H['lo']), np.array(H['span'])
for ad, p, n, u in PRC:
    q = np.concatenate([np.clip(np.round((p - lo) / sp * 65535 - 32768), -32768, 32767), np.round(n * 127), np.round(np.stack([u[:, 0], 1 - u[:, 1]], 1).clip(0, .99998) * 65535)], 1).astype(np.int64); t, inv = np.unique(q, axis=0, return_inverse=True); inv = inv.ravel(); i32 = len(t) > 65535; H['parts'].append({'k': ad, 'nv': len(t), 'ni': len(inv), 'uv': 1, **({'i32': 1} if i32 else {})}); dol = lambda s: s + b'\0' * (-len(s) % 4)
    G += dol(t[:, :3].astype('<i2').tobytes()) + np.concatenate([t[:, 3:6], np.zeros((len(t), 1), int)], 1).astype('i1').tobytes() + t[:, 6:8].astype('<u2').tobytes() + dol(inv.astype('<u4' if i32 else '<u2').tobytes()); print('PARCA', ad, len(inv) // 3, 'ucgen', len(t), 'kose')
hb = json.dumps(H, separators=(',', ':')).encode(); hb += b' ' * (-len(hb) % 4); open(os.path.join(cik, 'arora.bin'), 'wb').write(struct.pack('<I', len(hb)) + hb + G); print('YAZILDI', (len(G) + len(hb)) // 1024, 'KB', 'S', H['S'], 'lo', H['lo'], 'span', H['span'])
if ONIZ:
    s = bpy.context.scene; bpy.data.objects.remove(o); mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree; bs_ = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); BO = hx('#7fb6c6') ** 2.2; Bm = MM[..., None] > .7; onc = np.dstack([np.where(Bm, RK * hx('#86bccb'), RK), np.ones((N, N))]); i3 = yaz_im(onc, 'onizle', N, 90); a1 = nt.nodes.new('ShaderNodeTexImage'); a1.image = i3; nt.links.new(a1.outputs['Color'], bs_.inputs['Base Color'])
    a2 = nt.nodes.new('ShaderNodeTexImage'); PG = np.dstack([PP, PP, PP, np.ones((N, N))]); a2.image = yaz_im(PG, 'onizle_p', N, 90); a2.image.colorspace_settings.name = 'Non-Color'; nt.links.new(a2.outputs['Color'], bs_.inputs['Roughness']); a3 = nt.nodes.new('ShaderNodeTexImage'); a3.image = nrm_im; nrm_im.colorspace_settings.name = 'Non-Color'; nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(a3.outputs['Color'], nm.inputs['Color'])
    mt2 = mt.copy(); nt.links.new(nm.outputs['Normal'], bs_.inputs['Normal'])
    def koy(k, yer=(0, 0, 0), mm=mt, sol=None):
        ad, p, n, u = PRC[k]; p = p + np.array(yer); me = bpy.data.meshes.new(ad); me.from_pydata([(q[0], -q[2], q[1]) for q in p], [], [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(len(p) // 3)]); ul = me.uv_layers.new(); ul.data.foreach_set('uv', u.reshape(-1).astype(np.float32)); me.materials.append(mm); me.shade_smooth(); me.normals_split_custom_set([(q[0], -q[2], q[1]) for q in n / np.linalg.norm(n, axis=1, keepdims=True)]); ob = bpy.data.objects.new(ad, me); s.collection.objects.link(ob)
    koy(0); koy(1); koy(2, (0, ty, tz[0]), mt2); koy(2, (0, ty, tz[1]), mt2); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(cik, 'onizle.blend'))
