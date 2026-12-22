# Toyota Hilux (2021): kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/hilux_doku.py -- <dusuk.glb> <çıktı klasörü>
import os, sys, re, json; B0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, B0)
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); AD = 'hilux'
V = lambda *p: [((u - 1120) / 400, 1.725 - v / 400) for u, v in p]; U = lambda *p: [((u - 640) / 400, 1.95 - v / 400) for u, v in p]  # yandan alt ve üst çizimin pikseli -> z, y
SI, GR, KR = '#08090b', '#1d1f21', '#b7bdc2'; PX = 1 / 232
ts = B0 + f'/taslak/{AD}.json'; oyn = open(B0 + '/../../game.js', encoding='utf8').read()
KAPI = json.load(open(ts, encoding='utf8'))['kapi'] if os.path.exists(ts) else json.loads(re.sub(r'(\w+):', r'"\1":', re.search(r"doku: '" + AD + r"'[\s\S]*?kapi: (\{.*?\}) \}", oyn)[1]))
ON = U((712, 73), (800, 79), (872, 88), (912, 107), (962, 135), (1024, 180), (1080, 221), (1086, 239), (1000, 244), (742, 235)); AR = U((426, 60), (620, 61), (632, 70), (637, 230), (432, 217)); UC = U((375, 76), (395, 64), (414, 60), (418, 216), (400, 194), (380, 160), (366, 125), (366, 100))
CER = U((358, 110), (365, 82), (383, 62), (414, 52), (620, 52), (680, 57), (705, 62), (800, 69), (876, 78), (918, 97), (968, 125), (1030, 171), (1098, 221), (1100, 246), (1000, 252), (740, 243), (640, 239), (430, 225), (408, 222), (383, 180), (362, 140))
OC = [(0, 1.79), (.60, 1.785), (.645, 1.765), (.72, 1.58), (.783, 1.41), (.765, 1.396), (0, 1.392)]; AC = [(0, 1.705), (.585, 1.705), (.605, 1.69), (.638, 1.48), (.62, 1.474), (0, 1.474)]
arkaSec = lambda X: (X[..., 2] < -.8) & (X[..., 2] > -.925)
def hazirla(a):
    t = a.tekerler(); c = a.P.mean(1); a.UV[t[1] | t[0] & (c[:, 0] < 0)] = 0  # üç tekerin doku yeri boşalır, HILUX yazısı oraya
    n = 0; yan = lambda X: (np.abs(X[..., 0]) > .6) & (np.abs(X[..., 0]) < .99) & (X[..., 1] > .5)
    for p in (ON, AR, UC, CER): n += kesit(a, (2, 1), p, lambda X: (np.abs(X[..., 0]) > .55) & (np.abs(X[..., 0]) < .93) & (X[..., 1] > 1.32))
    for C in (KAPI['egri'], KAPI['onEgri']): n += kesit(a, (2, 1), [(z, y) for y, z in C], yan, False)
    for s in (1, -1):
        m = lambda p: [(x * s, y) for x, y in p]; n += kesit(a, (0, 1), m(OC), lambda X: (X[..., 2] > .5) & (X[..., 1] > 1.36), False); n += kesit(a, (0, 1), m(AC), arkaSec, False)
a = Araba(glb, 5.325, [(1.646, .41), (-1.41, .402)], .399, '#f1f2f1', hazirla=hazirla)
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; derz = lambda *k: a.derz(*k, px=PX); gen = lambda p, e, o_: [(u * e, (v - o_) * e + o_) for u, v in p]
# yan camlar, krom kemer çizgisi
ys = (ax > .5) & (ax < np.where(z > .8, .90, .94)) & (np.abs(nx) > .25) & (y > 1.3); boya(ys & cokgen(CER, z, y), SI)
for p in (ON, AR, UC):
    for i in (2, 3): a.camla(i, kk & ys & cokgen(p, z, y))
boya(ys & cizgi(U((410, 223), (640, 239), (1000, 252), (1096, 246)), z, y, .008), KR)
# ön ve arka cam, cam dibi
boya(kk & (z > .5) & (z < 1.44) & (ny > .2) & (nz > .1) & (y > 1.36) & cokgen(gen(OC, 1.045, 1.6), ax, y), SI); boya(kk & (ny > -.5) & (y > 1.35) & cokgen([(-.01, 1.33), (.3, 1.32), (.6, 1.27), (.77, 1.19), (.815, 1.35), (.63, 1.475), (.48, 1.515), (-.01, 1.54)], ax, z), '#101113')
ark = kk & (z < -.8) & (z > -.925) & (nz < -.4); boya(ark & cokgen(gen(AC, 1.06, 1.59), ax, y), SI); a.camla(0, kk & (z > .5) & (ny > .2) & cokgen(OC, ax, y)); a.camla(1, ark & cokgen(AC, ax, y))
# arka kasa: içi ve üst kenarı mat siyah, krom bar
boya(kk & (z < -.90) & (z > -2.56) & ~((z < -2.5) & (nz < -.3)) & (ax < .80) & (y > .55) & (y < 1.47), GR); boya(kk & (z < -.90) & (y > 1.395) & (y < 1.48) & (ny > .3), GR); boya(kk & (z < -.93) & (y > 1.45), KR); boya(kk & (z < -.75) & (y > 1.385) & (y < 1.45) & (ax > .74) & (z > -1.75) & (z < -1.25) | kk & (z < -.76) & (z > -1.12) & (y > 1.395) & (y < 1.455) & (ax > .74), GR)
for zc, yc in ((1.646, .41), (-1.41, .402)): rr = np.hypot(z - zc, y - yc); boya(kk & (y > .3) & (rr < .72) & (ax > .4) & ((rr < .64) & (np.abs(nx) < .5) & ((z - zc) * nz + (y - yc) * ny < -.15 * rr) | (ax < .84) & (rr < .62) & (np.abs(z - zc) < .5)), '#0b0b0c')  # çamurluğun içi
# yan: çamurluk kaplaması, basamak, derzler, krom kollar, ayna
el = lambda zc, a1, a2: (np.abs(z - zc) / np.where(z < zc, a1, a2)) ** 2.4 + (np.maximum(y - .41, 0) / .775) ** 2.4 < 1
kap = kk & (ax > .86) & (y > .3); boya(kap & (el(1.646, .50, .58) | el(-1.41, .575, .58)) & (z < 2.25), GR); boya(kk & (y < .5) & (z < 2.05), GR); boya(kk & (y < .56) & (z < -1.9), GR)
for u0, u1, v0, v1 in ((522, 594, 219, 239), (1742, 1824, 246, 271)): boya(kap & cokgen(V((u0, v0), (u1, v0), (u1 - 10, v1), (u0 + 14, v1)), z, y), KR)
yk = kk & (np.abs(nx) > .4) & (ax > .7) & (ax < 1.0); dz = lambda p: derz(yk, p, z, y); dz(U((668, 45), (680, 240)) + V((1161, 200), (1155, 465))); dz(U((330, 62), (318, 90), (318, 230)) + V((815, 250), (830, 350), (845, 430), (868, 461), (1000, 464), (1155, 466), (1530, 474), (1552, 465), (1572, 400), (1590, 300), (1597, 200), (1590, 110)))
for zc, yc in ((-.6125, 1.2375), (.275, 1.1925)): kol = yk & (np.abs(z - zc) < .13) & (np.abs(y - yc) < .034); boya(kol & (ax > .925), KR); boya(kol & (ax <= .925) & (np.abs(z - zc) < .06), '#3a3d40')
ay = kk & (ax > .90) & (y > 1.29) & (y < 1.52) & (z > .82) & (z < 1.2); boya(ay, KR); boya(ay & (y < 1.375), GR); boya(ay & (nz < -.5), '#3c444c'); boya(kk & (ax < .05) & (y > 1.86) & (z > .43), SI)
# ön: krom altıgen, panjur, amblem, far yatağı, sis, alt açıklık, plaka
o = kk & (z > 1.9); q = (ax - z) * .7071; DIS = [(-.01, 1.215), (.43, 1.215), (.50, 1.165), (.60, 1.02), (.672, .875), (.625, .745), (.54, .682), (.46, .682), (.40, .725), (-.01, .728)]; IC = [(-.01, 1.135), (.44, 1.135), (.53, 1.0), (.58, .90), (.525, .80), (.47, .765), (-.01, .765)]
FAR = [(22, 100), (200, 75), (400, 52), (550, 33), (628, 30), (640, 65), (620, 110), (570, 190), (530, 230), (400, 242), (370, 238), (340, 220), (250, 216), (85, 222)]; L1 = lambda p: [(-1.42 + u / 1000, 1.24 - v / 1000) for u, v in p]
far = boya(o & (ny < .97) & cokgen(L1(FAR), q, y), '#15191d'); a.lamba(far, '#dfe5ea'); boya(o & cokgen(L1([(80, 219), (250, 213), (345, 217), (375, 238), (300, 250), (104, 262)]), q, y), SI)
oz_ = o & (z > 2.2); boya(oz_ & cokgen(DIS, ax, y), KR); boya(oz_ & cokgen(IC, ax, y), '#34383c')
for p in ([(-.01, 1.105), (.40, 1.105), (.432, 1.045), (-.01, 1.045)], [(-.01, 1.018), (.50, 1.018), (.43, .958), (-.01, .958)], [(-.01, .858), (.40, .858), (.492, .778), (-.01, .778)]): m = boya(oz_ & cokgen(p, ax, y), SI); boya(m & (np.abs(y % .022 - .011) < .003), '#2c2f32')
def toyota(b, u, v): d = lambda a_, b_, k=0: np.hypot(u / a_, (v - k) / b_); boya(b & (d(1.12, 1.12) < 1), '#17191b'); r_ = lambda a_, b_, k, w: np.abs(d(a_, b_, k) - 1) < w; boya(b & (r_(1, 1, 0, .11) | r_(.42, .86, -.02, .17) | r_(.80, .34, .42, .2)), '#e3e7ea')
toyota(oz_, x / .085, (y - 1.055) / .062)
boya(o & cokgen([(.880, .905), (.835, .905), (.84, .735), (.74, .722), (.725, .66), (.745, .605), (.82, .595), (.885, .615), (.90, .72)], ax, y), SI); boya(o & (np.hypot((ax - .80) / 1.2, y - .655) < .024), '#aeb6bc')
boya(o & (nz > .1) & cokgen([(-.01, .648), (.39, .648), (.47, .60), (.38, .585), (-.01, .585)], ax, y), SI); boya(oz_ & (ax < .335) & (np.abs(y - .6) < .075) & (z > 2.55), '#141518'); boya(o & (y < .43), GR)
derz(o | kk & (z > 1.3), [(.50, 1.175), (.62, 1.185), (.80, 1.208), (.86, 1.25)], ax, y)
# arka: stop yatağı, kapak kolu, üst stop, derz, krom tampon
r = kk & (z < -2.1); q = (ax + z) * .7071; STP = [(345, 38), (300, 42), (235, 55), (200, 75), (140, 130), (100, 205), (60, 280), (30, 370), (32, 405), (50, 418), (220, 426), (350, 426), (345, 360), (352, 230), (350, 40)]; st = boya(r & ~((ax < .815) & (z > -2.56)) & cokgen([(-.92 - u / 1000, 1.37 - v / 1000) for u, v in STP], q, y), '#7a0d16'); a.lamba(st, '#b3121c')
ark2 = r & (z < -2.45) & (nz < -.1); derz(ark2, [(.782, 1.42), (.778, .862), (0, .858)], ax, y); boya(ark2 & cokgen([(-.01, 1.272), (.245, 1.272), (.215, 1.235), (.135, 1.16), (-.01, 1.152)], ax, y), KR); boya(ark2 & (ax < .118) & (np.abs(y - 1.195) < .014), '#0b0c0d'); boya(ark2 & (ax < .19) & (np.abs(y - 1.365) < .024), '#6a0f17')
boya(r & (y < .852) & (z < -2.28), GR); boya(r & (z < -2.28) & (nz < .4) & cokgen([(.478, .792), (1.06, .792), (1.06, .612), (.80, .608), (.66, .572), (.405, .572)], ax, y), KR); boya(r & (nz < -.1) & cizgi([(.57, .692), (.94, .702)], ax, y, .007), '#2b2e31'); boya(ark2 & (ax < .28) & (np.abs(y - .775) < .062), '#141518')
# HILUX yazısı: ön kapının üstünde, dokunun boş yerinden
ii0, jj0, W, H = 564, 1942, 224, 48; sl = np.s_[jj0:jj0 + H, ii0:ii0 + W]; assert (a.TID[sl] < 0).all(); X_, Y_ = np.meshgrid(np.arange(W) + .5, np.arange(H) + .5); t = np.tile(hx('#2b2e31'), (H, W, 1))
HR = dict(H=[(0, 0, 0, 1), (1, 0, 1, 1), (0, .5, 1, .5)], I=[(.5, 0, .5, 1)], L=[(0, 1, 0, 0), (0, 0, 1, 0)], U=[(0, 1, 0, .15), (0, .15, .2, 0), (.2, 0, .8, 0), (.8, 0, 1, .15), (1, .15, 1, 1)], X=[(0, 0, 1, 1), (0, 1, 1, 0)]); x0 = 16
for h in 'HILUX':
    e = 12 if h == 'I' else 34
    for u0, v0, u1, v1 in HR[h]: t[cizgi([(x0 + u0 * e, 11 + v0 * 26), (x0 + u1 * e, 11 + v1 * 26 + 1e-3)], X_, Y_, 3.6)] = hx('#e6eaed')
    x0 += e + 12
a.C[sl] = t; a.mask[sl] = 0; a.kab[sl] = (.5, .5, 1); kose = np.array([[.90, 1.205], [1.07, 1.205], [1.07, 1.242], [.90, 1.242]]); vv = a.P.reshape(-1, 3)
for s in (1, -1):
    yak = vv[(vv[:, 0] * s > .6) & (vv[:, 0] * s < .98) & (np.abs(vv[:, 2] - .98) < .25) & (np.abs(vv[:, 1] - 1.22) < .14)]; A = np.c_[yak[:, 2], yak[:, 1], np.ones(len(yak))]; kt = np.linalg.lstsq(A, yak[:, 0] * s, rcond=None)[0]; kt[2] += np.percentile(yak[:, 0] * s - A @ kt, 92); p3 = [np.array([s * (kt @ [zz, yy, 1] + .012), yy, zz]) for zz, yy in kose]; uv = [((ii0 + (k if s < 0 else 1 - k) * W) / R, (jj0 + m * H) / R) for k, m in ((0, 0), (1, 0), (1, 1), (0, 1))]
    a.arma.append((np.array([[p3[i] for i in (tr if s < 0 else tr[::-1])] for tr in ((0, 1, 2), (0, 2, 3))]), np.array([[uv[i] for i in (tr if s < 0 else tr[::-1])] for tr in ((0, 1, 2), (0, 2, 3))])))
a.bitir(cikti + '/' + AD, dict(f=2.6625, r=-2.6625, y0=.42, h=1.905, W=1.76, zA=1.20, zB=.66, zC=-.70, zD=-.84, belt=1.33, hIn=1.80, hood=1.34, tail=1.42), .252, .252, kol='#c3c8cc', cukur='#141516', plaka=(.6, .775))
