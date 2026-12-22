# Mercedes Sprinter dolmuş: kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renkler fotoğraflardan. Siyah bölgeler modelden kesilip düz renk verilir (a.bolge), kenarları her uzaklıkta keskin.
# blender -b --factory-startup -P tools/arac/sprinter_doku.py -- <dusuk.glb> <çıktı klasörü>
import os, sys; B0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, B0)
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); AD = 'sprinter'; K = 1.15 / 400
# ölçüm çizimlerinin (olc.py ... 6.0) pikseli -> m. V: yandan (z, y), O: önden/arkadan (|x|, y), T: üstten (|x|, z)
V = lambda *p: [((u - 1240) * K, 2.96125 - v * K) for u, v in p]; O = lambda *p: [(abs(u - 480) * K if u != 480 else -.01, 2.96125 - v * K) for u, v in p]; T = lambda *p: [(abs(u - 480) * K if u != 480 else -.01, (v - 1240) * K) for u, v in p]
SI, PL, GR, KR = '#0a0c0e', '#26282b', '#101214', '#c3c8cc'; AKS = [(2.425, .353), (-1.84, .345)]; TR = .345
# --- noktalar
KAPI = [[1.466, 2.37], [1.3, 2.37], [1.272, 2.185], [.9, 2.185], [.8, 2.06], [.69, 1.99], [.575, 1.95], [.359, 1.91]]  # game.js kapi.onEgri ile aynı
BANT = yuvar(V((172, 283), (1561, 291), (1568, 385), (1528, 552), (171, 534)), [.13, .02, .0, .06, .03])
CAM3 = [yuvar(V(*p), r) for p, r in (([(196, 297), (577, 297), (577, 512), (190, 512)], [.14, .05, .05, .05]), ([(604, 297), (1076, 299), (1076, 516), (604, 513)], .05), ([(1106, 300), (1542, 302), (1549, 385), (1514, 531), (1106, 527)], [.05, .04, 0, .08, .05]))]
KAPIC = V((1651, 303), (1662, 299), (1745, 300), (1836, 317), (1902, 384), (1958, 440), (2004, 492), (2066, 579), (1990, 575), (1872, 557), (1762, 533), (1702, 515), (1682, 497), (1670, 455))
C1, C2 = yuvar(V((1662, 309), (1741, 310), (1832, 328), (1857, 543), (1766, 521), (1684, 494)), [.02, 0, .02, .02, 0, .05]), yuvar(V((1849, 343), (1900, 397), (1958, 456), (1972, 565), (1875, 547)), [.02, 0, 0, .02, .02])
SER = V((140, 738), (500, 744), (735, 748), (1000, 752), (1610, 757), (2010, 760), (2010, 834), (1660, 830), (1090, 825), (735, 822), (500, 818), (260, 809), (140, 799))
ONCAM = O((480, 284), (330, 286), (183, 290), (163, 527), (330, 523), (480, 522)); OC = yuvar(O((480, 297), (330, 299), (196, 303), (178, 509), (330, 508), (480, 507)), [0, 0, .05, .06, 0, 0])
ARC = yuvar(O((480, 270), (350, 270), (235, 281), (214, 300), (204, 360), (198, 482), (282, 526), (480, 531)), [0, 0, .03, .02, 0, .02, .03, 0]); AC = yuvar(O((469, 280), (350, 280), (239, 291), (224, 308), (214, 362), (208, 476), (285, 516), (469, 521)), [.02, 0, .03, .02, 0, .02, .03, .02])
def hazirla(a):
    a.tx0 = .5; a.tek = (2, -1); a.duzyer = (1984, 520, 2); t = a.tekerler(); c = a.P.mean(1); a.UV[t[0] | t[1] & (c[:, 0] > 0)] = 0  # sağ arka teker oyuna gider, ötekilerin doku yeri boşalır
    dis = lambda X: np.logical_and.reduce([np.hypot(X[..., 2] - z, X[..., 1] - y) > TR * 1.1 for z, y in AKS]); yan = lambda y0, y1, z0, z1, x0=.72: lambda X: (np.abs(X[..., 0]) > x0) & (np.abs(X[..., 0]) < 1.1) & (X[..., 1] > y0) & (X[..., 1] < y1) & (X[..., 2] > z0) & (X[..., 2] < z1)
    # yan camlar: siyah bant, içinde üç cam; ön kapı camı
    sb = yan(1.2, 2.3, -3.2, 1.06); a.bolge((2, 1), BANT, sb, SI)
    for p in CAM3: a.bolge((2, 1), p, sb)
    sk = lambda X: (np.abs(X[..., 0]) > .72) & (np.abs(X[..., 0]) < .992) & (X[..., 1] > 1.2) & (X[..., 1] < 2.2) & (X[..., 2] > 1.1) & (X[..., 2] < 2.42); a.bolge((2, 1), KAPIC, sk, SI)
    for p in (C1, C2): a.bolge((2, 1), p, sk)
    a.bolge((2, 1), [(z, y) for y, z in KAPI] + [(z + .03, y) for y, z in KAPI[::-1]], yan(.2, 1.6, 1.8, 2.45))  # ön kapının ön kenarı
    # ön ve arka cam
    so = lambda X: (X[..., 2] > 1.75) & (X[..., 2] < 2.75) & (X[..., 1] > 1.38) & (np.abs(X[..., 0]) < .95); sa = lambda X: (X[..., 2] < -3.12) & (X[..., 1] > 1.38) & (np.abs(X[..., 0]) < .9)
    a.bolge((0, 1), ONCAM, so, SI, True); a.bolge((0, 1), OC, so, None, True); a.bolge((0, 1), ARC, sa, SI, True); a.bolge((0, 1), AC, sa, None, True)
    a.bolge((0, 2), yuvar(T((178, 2112), (232, 2140), (280, 2155), (333, 2166), (338, 2236), (250, 2207), (203, 2180), (188, 2150)), .008, 1), lambda X: (X[..., 1] > 1.2) & (X[..., 1] < 1.55) & (X[..., 2] > 2.4), SI, True)  # kaput ızgaraları
    # yan siyah şerit, sarı işaret lambaları, kapı kolları
    a.bolge((2, 1), SER, lambda X: dis(X) & yan(.5, .95, -3.2, 2.25, .8)(X), PL)
    for u0, u1, v0, v1 in ((180, 218, 778, 797), (881, 917, 796, 816), (1621, 1650, 803, 822)): a.bolge((2, 1), yuvar(V((u0, v0), (u1, v0), (u1, v1), (u0, v1)), .012, 1), yan(.5, .95, -3.2, 1.3, .8), '#d9730d')
    kol = lambda u: yuvar(V((u - 45, 584), (u + 45, 584), (u + 45, 604), (u - 45, 604)), .02); a.bolge((2, 1), kol(1711), yan(1.1, 1.4, 1, 1.6, .8), SI); a.bolge((2, 1), kol(1536), lambda X: yan(1.1, 1.4, .6, 1.1, .8)(X) & (X[..., 0] < 0), SI)
    # ön tampon: yandan z < 3.0, önden z > 3.0; farın altından ızgara çerçevesinin dışına
    a.bolge((2, 1), V((2150, 757), (2225, 757), (2252, 735), (2283.5, 698), (2283.5, 960), (2150, 960)), lambda X: dis(X) & (X[..., 2] > 2.5) & (X[..., 2] < 3.0), PL)
    a.bolge((0, 1), O((60, 698), (146, 698), (180, 701), (250, 704), (268, 700), (281, 722), (298, 752), (315, 770), (345, 784), (400, 789), (480, 790), (480, 960), (60, 960)), lambda X: X[..., 2] > 3.0, PL, True)
    on = lambda X: X[..., 2] > 3.1; a.bolge((0, 1), O((480, 642), (340, 643), (298, 645), (285, 661), (290, 680), (316, 748), (345, 764), (480, 768)), on, GR, True)
    for p in (((300, 659), (452, 657), (450, 666), (291, 668)), ((306, 701), (440, 699), (440, 708), (309, 710)), ((320, 742), (480, 743), (480, 750), (325, 750))): a.bolge((0, 1), O(*p), on, KR, True)  # panjur çıtaları
    a.bolge((0, 1), O((338, 795), (452, 794), (445, 832), (352, 832)), on, SI, True); a.bolge((0, 1), yuvar(O((168, 799), (194, 799), (194, 822), (168, 822)), .03), lambda X: X[..., 2] > 2.9, '#c9d0d5', True)  # alt ızgara, sis farı
    # arka tampon, reflektör, kapı kolu, plaka çukurunun üstü
    ar = lambda X: X[..., 2] < -3.04; a.bolge((2, 1), V((100, 738), (152, 738), (165, 800), (172, 960), (100, 960)), lambda X: ar(X) & (np.abs(X[..., 0]) > .85), PL)
    a.bolge((0, 1), O((480, 826), (240, 826), (214, 818), (196, 803), (185, 772), (183, 737), (90, 737), (90, 960), (480, 960)), lambda X: (X[..., 2] < -3.12) & (np.abs(X[..., 0]) < .99), PL, True)
    a.bolge((0, 1), O((158, 842), (226, 842), (226, 853), (164, 853)), lambda X: X[..., 2] < -3.2, '#8c1018', True); a.bolge((0, 1), [(-x, y) for x, y in yuvar(O((508, 622), (597, 622), (597, 638), (508, 638)), .015)], lambda X: X[..., 2] < -3.2, SI)
    a.bolge((0, 1), O((480, 122), (426, 122), (420, 134), (480, 135)), lambda X: X[..., 2] < -3.1, '#8c1018', True)
    # ayna, anten, kameralar, paçalıklar, araç altı
    c = a.P.mean(1); x, y, z = np.abs(c[:, 0]), c[:, 1], c[:, 2]; n = a.N; ay = (x > .985) & (y > 1.33) & (y < 1.72) & (z > 1.95) & (z < 2.32); a.duz(ay, '#15171a'); a.duz(ay & (n[:, 2] < -.75) & (x > 1.02), '#5d6871')
    v = (2.96125 - y) / K; u = z / K + 1240; a.duz((x < .05) & (u > 1800) & (u < 1866) & (v < 154 + (u - 1740) * .7077), SI); a.duz((x < .12) & (z < -3.09) & (y > 2.62), SI); a.duz((c[:, 0] < -.89) & (np.hypot(u - 1693, v - 247) < 20), SI)
    a.duz(((z > -2.36) & (z < -2.2) | (z > 1.92) & (z < 2.05)) & ((y < .56) & (np.abs(n[:, 2]) > .5) | (y < .33)) & (x > .5), SI)  # paçalıklar
    for (za, ya), te in zip(AKS, a.tekerler()): rr = np.hypot(z - za, y - ya); a.duz(~te & (x > .4) & (y > .2) & ((rr < .58) & (np.abs(n[:, 0]) < .6) & ((z - za) * n[:, 2] + (y - ya) * n[:, 1] < -.2 * rr) | (rr < .62) & (x < .87) & (y < .95)), '#0b0b0c')  # çamurluk içi
    a.duz((y < .42) & (n[:, 1] < -.5), '#17181a'); print('ucgen', len(a.P), 'renk', a.duzr)
a = Araba(glb, 6.9, AKS, TR, '#f1f2f1', hazirla=hazirla); x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; derz = lambda *k: a.derz(*k, px=1 / 208)
# camlar: 0 ön, 1 arka, 2 sol, 3 sağ
c = a.cen; X, Y, Z = np.abs(c[:, 0]), c[:, 1], c[:, 2]; yn = (X > .72) & (X < .992) & (np.abs(a.N[:, 0]) > .3)
for s in (1, -1):
    for p in CAM3 + [C1, C2]: a.cam[yn & (c[:, 0] * s > 0) & cokgen(p, Z, Y)] = 2 if s > 0 else 3
a.cam[(Z > 1.75) & (Z < 2.75) & (Y > 1.38) & (a.N[:, 2] > .2) & cokgen(OC, X, Y)] = 0; a.cam[(Z < -3.12) & (a.N[:, 2] < -.5) & cokgen(AC, X, Y)] = 1
# derzler: sürgülü kapı, ön kapı, arka kapılar, kaput
yk = kk & (np.abs(nx) > .4) & (ax > .6); D = lambda *p: (a.duzelt(yk, V(*p), z, y), derz(yk, V(*p), z, y))
D((1090, 112), (1090, 905)); D((1610, 150), (1610, 640), (1608, 905)); D((1905, 372), (1836, 304), (1760, 284), (1625, 275), (1634, 635), (1640, 655), (1654, 690), (1660, 830), (1668, 905), (1905, 905)); D((2000, 588), (2000, 712)); D((1985, 730), (1955, 755))
rk = kk & (z < -3.0) & (nz < -.2); a.duzelt(rk, O((480, 532), (480, 826)), ax, y); derz(rk, O((480, 136), (480, 826)), ax, y)
derz(kk & (z > 2.4), O((146, 626), (180, 630), (262, 647), (300, 640), (480, 638)), ax, y)
# far ve stop yatağı: lambanın kendi çizimi üstünü örter
import re; L = open(B0 + '/lamba/sprinter.mjs', encoding='utf8').read(); yol = lambda ad: [tuple(map(float, q)) for q in re.findall(r'(-?[\d.]+)[ ,]+(-?[\d.]+)', re.search(ad + r" = '([^']+)'", L)[1])]
far = boya(kk & (z > 2.6) & (ny < .97) & cokgen([(-1.96 + u / 1000, 1.2 - v / 1000) for u, v in yol('ON')], (ax - z) * .7071, y), '#2a2f34'); a.lamba(far, '#dfe5ea')
st = boya(kk & (z < -3.0) & cokgen([(-1.46 - u / 1000, 1.46 - v / 1000) for u, v in yol('AR')], (ax + z) * .7071, y), '#7a0d16'); a.lamba(st, '#b3121c')
# yıldız (ön, arka) ve SPRINTER yazısı: boşalan teker dokusundan keskin parçalar
izg = lambda W, H: np.meshgrid(np.arange(W) + .5, np.arange(H) + .5)
def yildiz(B, m, r, yon):
    sl, i, j = a.bosyer(B, B); U_, V_ = izg(B, B); u, v = (U_ / B - .5) * 2.06, (V_ / B - .5) * 2.06; d = np.hypot(u, v); t = np.tile(hx(GR), (B, B, 1)); kol = np.zeros((B, B), bool)
    for q in (90, 210, 330): e = np.radians(q); b = u * np.cos(e) + v * np.sin(e); g = np.abs(-u * np.sin(e) + v * np.cos(e)); kol |= (b > -.02) & (b < .9) & (g < .15 * (1 - b / 1.0) + .015)
    t[(d > .86) & (d < 1) | kol] = hx('#d5dade'); t[(d > .98) & (d < 1.03)] = hx('#8d9498'); a.C[sl] = t
    th = np.linspace(0, 2 * np.pi, 25); p = np.stack([np.cos(th), np.sin(th)], 1); uv = lambda q: ((i + (q[0] / 2.06 + .5) * B) / R, (j + (q[1] / 2.06 + .5) * B) / R); P3 = lambda q: (m[0] + q[0] * r * yon, m[1] + q[1] * r, m[2]); k = [((0, 0), p[n], p[n + 1]) for n in range(24)]
    a.arma.append((np.array([[P3(q) for q in t_] for t_ in k]), np.array([[uv(q) for q in t_] for t_ in k])))
ug = lambda b, e: float(e(a.P.reshape(-1, 3)[b, 2])); W3 = a.P.reshape(-1, 3); yk_ = lambda m, r: np.hypot(W3[:, 0] - m[0], W3[:, 1] - m[1]) < r
m1, m2 = (0, .932), (0, 1.299); yildiz(160, (*m1, ug(yk_(m1, .11) & (W3[:, 2] > 3), np.max) + .003), .121, 1); yildiz(128, (*m2, ug(yk_(m2, .07) & (W3[:, 2] < -3), np.min) - .003), .076, -1)
HR = dict(S=[(1, 1, .15, 1), (.15, 1, 0, .85), (0, .85, 0, .6), (0, .6, .15, .5), (.15, .5, .85, .5), (.85, .5, 1, .4), (1, .4, 1, .15), (1, .15, .85, 0), (.85, 0, 0, 0)], P=[(0, 0, 0, 1), (0, 1, .85, 1), (.85, 1, 1, .85), (1, .85, 1, .55), (1, .55, .85, .42), (.85, .42, 0, .42)], R=[(0, 0, 0, 1), (0, 1, .85, 1), (.85, 1, 1, .85), (1, .85, 1, .55), (1, .55, .85, .42), (.85, .42, 0, .42), (.55, .42, 1, 0)], I=[(.5, 0, .5, 1)], N=[(0, 0, 0, 1), (0, 1, 1, 0), (1, 0, 1, 1)], T=[(0, 1, 1, 1), (.5, 0, .5, 1)], E=[(0, 0, 0, 1), (0, 1, 1, 1), (0, .5, .85, .5), (0, 0, 1, 0)])
W, H = 40, 344; sl, i0, j0 = a.bosyer(W, H); X_, Y_ = izg(W, H); g = np.zeros((H, W), bool); x0 = 14  # yazı dokuda dikine durur
for h in 'SPRINTER':
    e = 8 if h == 'I' else 28
    for u0, v0, u1, v1 in HR[h]: g |= cizgi([(x0 + u0 * e, 9 + v0 * 22), (x0 + u1 * e + 1e-3, 9 + v1 * 22 + 1e-3)], Y_, X_, 2.7)
    x0 += e + 13
a.C[sl] = np.where(g[..., None], hx('#8f979d'), hx('#f1f2f1')); a.mask[sl] = ~g; G = (.25 * W / H); us, ys_ = (.78, .53), 1.13; b = (W3[:, 2] < -3.1) & (W3[:, 0] > .4) & (W3[:, 0] < .86) & (np.abs(W3[:, 1] - ys_) < .3); A = np.c_[W3[b, 0], W3[b, 1], np.ones(b.sum())]; kt = np.linalg.lstsq(A, W3[b, 2], rcond=None)[0]; kt[2] += np.percentile(W3[b, 2] - A @ kt, 6)
p3 = [np.array([xx, yy, kt @ [xx, yy, 1] - .006]) for xx, yy in ((us[0], ys_ - G / 2), (us[1], ys_ - G / 2), (us[1], ys_ + G / 2), (us[0], ys_ + G / 2))]; uv = [((i0 + k * W) / R, (j0 + m * H) / R) for m, k in ((0, 0), (1, 0), (1, 1), (0, 1))]
a.arma.append((np.array([[p3[q] for q in t_] for t_ in ((0, 1, 2), (0, 2, 3))]), np.array([[uv[q] for q in t_] for t_ in ((0, 1, 2), (0, 2, 3))])))
a.bitir(cikti + '/' + AD, dict(f=3.45, r=-3.45, y0=.36, h=2.66, W=2.0, zA=2.5, zB=1.3, zC=-3.18, zD=-3.24, belt=1.36, hIn=2.5, hood=1.17, tail=.8), .213, .213, kol='#c3c8cc', cukur='#1b1d1f', plaka=(.43, .745))
