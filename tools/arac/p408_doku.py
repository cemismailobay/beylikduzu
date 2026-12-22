# Peugeot 408: kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/p408_doku.py -- <dusuk.glb> <çıktı klasörü>
import os, sys, re, json; B0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, B0)
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); AD = 'p408'
Y = lambda *p: [((u - 960) / 400, .775 + (320 - v) / 400) for u, v in p]  # v_yan.jpg pikseli -> z, y
SI, GR, KR, KIR = '#08090b', '#1b1d1f', '#c6cace', '#a5141f'; PX = 1 / 302
ts = B0 + f'/taslak/{AD}.json'; oyn = open(B0 + '/../../game.js', encoding='utf8').read()
KAPI = json.load(open(ts, encoding='utf8'))['kapi'] if os.path.exists(ts) else json.loads(re.sub(r'(\w+):', r'"\1":', re.search(r"doku: '" + AD + r"'[\s\S]*?kapi: (\{.*?\}) \}", oyn)[1]))
ON = Y((876, 72), (940, 77), (1000, 87), (1060, 102), (1125, 132), (1196, 168), (1250, 199), (1282, 221), (1180, 215), (1000, 206), (904, 202)); AR = Y((589, 85), (680, 76), (760, 72), (820, 71), (837, 199), (740, 197), (596, 185)); UC = Y((478, 108), (575, 87), (581, 183), (540, 174), (480, 158), (473, 157))
CER = Y((285, 165), (370, 127), (440, 105), (478, 96), (580, 76), (680, 66), (760, 62), (830, 61), (880, 62), (945, 68), (1005, 77), (1068, 93), (1130, 121), (1200, 157), (1265, 195), (1318, 235), (1200, 226), (1000, 214), (840, 207), (740, 205), (594, 194), (540, 184), (478, 168), (440, 165))
OC = [(0, 1.385), (.42, 1.38), (.565, 1.368), (.63, 1.22), (.692, 1.066), (.66, 1.06), (0, 1.068)]; AC = [(0, 1.352), (.25, 1.349), (.538, 1.276), (.56, 1.155), (.54, 1.145), (0, 1.138)]
IZ = [(0, .787), (.442, .787), (.405, .685), (.505, .672), (.44, .613), (.34, .559), (0, .559)]
L1 = lambda p: [(-1.27 + u / 1000, .92 - v / 1000) for u, v in p]; L2 = lambda p: [(-.2 - u / 1000, 1.08 - v / 1000) for u, v in p]  # lamba kutusu mm -> q, y
def hazirla(a):
    t = a.tekerler(); c = a.P.mean(1); a.UV[t[1] | t[0] & (c[:, 0] < 0)] = 0; n = 0; yan = lambda X: (np.abs(X[..., 0]) > .42) & (X[..., 1] > .26)  # üç tekerin doku yeri boşalır, ızgaraya gider
    for p in (ON, AR, UC, CER): n += kesit(a, (2, 1), p, lambda X: (np.abs(X[..., 0]) > .42) & (np.abs(X[..., 0]) < .86) & (X[..., 1] > .98))
    for C in (KAPI['egri'], KAPI['onEgri']): n += kesit(a, (2, 1), [(z, y) for y, z in C], yan, False)
    for s in (1, -1):
        m = lambda p: [(x * s, y) for x, y in p]; n += kesit(a, (0, 1), m(OC), lambda X: (X[..., 2] > .1) & (X[..., 1] > 1.04), False); n += kesit(a, (0, 1), m(AC), lambda X: (X[..., 2] < -1.3) & (X[..., 1] > 1.1), False); n += kesit(a, (0, 1), m(IZ), lambda X: X[..., 2] > 1.95, False)
    c = a.P.mean(1); a.iz = cokgen(IZ, np.abs(c[:, 0]), c[:, 1]) & (c[:, 2] > 1.95) & (a.N[:, 2] > .15); a.yeni_uv(a.iz, (0, .555), 520, (195, 1820)); print('kesim', n, 'ucgen eklendi, izgara', a.iz.sum())
a = Araba(glb, 4.687, [(1.4, .345), (-1.3575, .345)], .345, '#f1f2f1', hazirla=hazirla)
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; derz = lambda *k: a.derz(*k, px=PX); gen = lambda p, e, o_: [(u * e, (v - o_) * e + o_) for u, v in p]
# yan camlar
ys = (ax > .4) & (ax < np.where(z > .45, .80, .86)) & (np.abs(nx) > .2) & (y > .97); boya(ys & cokgen(CER, z, y), SI)
for p in (ON, AR, UC):
    for i in (2, 3): a.camla(i, kk & ys & cokgen(p, z, y))
# ön ve arka cam
on = kk & (z > .1) & (ny > .2) & cokgen(OC, ax, y); ar = kk & (z < -1.3) & (ny > .1) & cokgen(AC, ax, y)
boya(kk & (z > .1) & (z < 1.0) & (ny > .2) & (nz > .1) & (y > 1.03) & cokgen(gen(OC, 1.05, 1.22), ax, y), SI); boya(kk & (ny > -.5) & (y > 1.03) & cokgen([(-.01, .98), (.4, .95), (.6, .90), (.695, .87), (.72, .925), (.55, 1.0), (.35, 1.045), (-.01, 1.078)], ax, z), '#101113')
boya(kk & (z < -1.3) & (ny > .1) & (nz < 0) & cokgen(gen(AC, 1.035, 1.245), ax, y), SI); boya(kk & (z < -1.35) & (z > -1.75) & (nz < -.1) & cokgen([(.25, 1.36), (.56, 1.36), (.565, 1.265), (.53, 1.27)], ax, y), SI); a.camla(0, on); a.camla(1, ar)
# yan: mat siyah kaplama (çamurluk ağızları, marşpiyel), derzler, kollar, ayna
yk = kk & (np.abs(nx) > .4) & (ax > .6); el = lambda zc, a_, b_: ((z - zc) / a_) ** 2 + ((y - .35) / b_) ** 2 < 1
kap = kk & (ax > .62) & (np.abs(nx) > .15); boya(kk & (ax > .56) & (y > .12) & ((np.hypot(z - 1.4, y - .345) < .455) | (np.hypot(z + 1.3575, y - .345) < .455)), GR); boya(kap & (y > .12) & el(1.4, .45, .50) & (z < 1.80), GR); boya(kap & el(-1.3575, .45, .51), GR); boya(kap & (np.abs(z) < 1.45) & cokgen(Y((570, 474), (750, 468), (950, 472), (1150, 482), (1370, 492), (1370, 700), (570, 700)), z, y), GR)
dz = lambda *p: derz(yk, Y(*p), z, y); dz((848, 64), (862, 140), (880, 220), (893, 320), (905, 420), (912, 474)); dz((464, 190), (480, 230), (508, 290), (520, 308)); dz((1318, 234), (1333, 262), (1333, 440), (1330, 490))
for u, v in ((593, 264), (958, 286)): kol = yk & (np.abs(z - (u - 960) / 400) < .118) & (np.abs(y - .775 - (320 - v) / 400) < .032); boya(kol & (np.abs(y - .775 - (320 - v - 5) / 400) < .006), KR)
ay = kk & (ax > .81) & (y > .97) & (y < 1.17) & (z > .45) & (z < .85); boya(ay & (y < 1.025), GR); boya(ay & (nz < -.5), '#3c444c'); boya(kk & (y > 1.472) & (z < -.9), SI)
# ön: far yatağı ve köpek dişi, yan boşluklar, ızgara, amblem, alt ızgara, dudak
o = kk & (z > 1.35); q = (ax - z) * .7071; far = boya(o & (ny < .97) & cokgen(L1([(25, 130), (30, 122), (250, 85), (450, 45), (555, 42), (625, 52), (560, 115), (510, 165), (450, 168), (200, 195), (0, 222), (0, 180)]), q, y), '#20252a')
boya(o & cokgen(L1([(-20, 385), (60, 313), (200, 273), (392, 250), (268, 528), (238, 526), (-20, 396)]), q, y), SI); boya(o & cokgen(L1([(458, 243), (480, 262), (504, 505), (350, 512)]), q, y), GR); dis = boya(o & cokgen(L1([(448, 165), (510, 165), (456, 246), (350, 510), (266, 528), (398, 250)]), q, y), '#c9ced2'); a.lamba(far | dis, '#dfe5ea')
IG = a.iz[a.TID] & a.ka; a.kab[IG] = (.5, .5, 1); a.C[IG] = hx('#060708'); a.mask[IG] = 0; ad_ = .0172; sr = np.floor((y - .559) / ad_); dx_ = (ax + (sr % 2) * .021) % .042 - .021; dy_ = (y - .559) % ad_ - ad_ / 2; t = np.clip((.787 - y) / .228, 0, 1); dolu = IG & (np.abs(dx_) < .009 + .009 * t) & (np.abs(dy_) < .0022 + .0032 * t); a.C[dolu] = hx('#8f969c'); a.C[dolu & (dy_ > .001)] = hx('#c2c8cd'); a.C[IG & cizgi(IZ, ax, y, .005)] = hx('#0b0c0d')
kal = [(-.05, .748), (.05, .748), (.054, .69), (.036, .622), (0, .592), (-.036, .622), (-.054, .69)]; b = (IG | o) & (z > 2.1) & (y > .55) & (y < .8); ov = o & ~IG & (z > 2.1) & ((x / .085) ** 2 + ((y - .675) / .108) ** 2 < 1); a.C[ov] = hx('#0c0d0e'); a.mask[ov] = 0; a.C[b & cokgen([(u * 1.22, (v - .675) * 1.16 + .675) for u, v in kal], x, y)] = hx('#0c0d0e'); k2 = b & cokgen(kal, x, y); a.C[k2] = hx('#aab0b5'); a.C[k2 & (x < 0)] = hx('#50565b'); a.C[k2 & cizgi([(-.02, .72), (.012, .69), (-.012, .66), (.01, .63)], x, y, .006)] = hx('#e6e9eb'); a.mask[b & cokgen([(u * 1.22, (v - .675) * 1.16 + .675) for u, v in kal], x, y)] = 0
AT = [(-.01, .497), (.40, .497), (.565, .303), (-.01, .303)]; m = boya(o & (nz > .05) & cokgen(AT, ax, y), SI); a.kab[m] = (.5, .5, 1); boya(m & (np.abs((y - .303) % .024 - .012) < .0035), '#2b2e31'); boya(o & (y < .30), GR); boya(o & (ax < .29) & (y > .24) & (y < .44) & (z > 2.29), '#141518')
derz(o, [(0, .80), (.42, .80), (.50, .825), (.62, .87), (.76, .905)], ax, y)
# arka: ışık bandı, amblem, bagaj derzi, plaka yuvası, mat siyah tampon, reflektör
r = kk & (z < -1.6); q = ax * .866 + z * .5; ban = r & (nz < .5) & cokgen(L2([(25, 45), (90, 18), (250, 18), (400, 26), (550, 43), (720, 49), (720, 90), (500, 93), (350, 98), (110, 102), (70, 95)]), q, y); boya(ban | r & (ax < .32) & (nz < -.1) & (y > .977) & (y < 1.023), SI); a.lamba(ban & (ax > .42), '#5c0d14')
sinir = np.where((ax < .74) & (np.abs(nz) > .4), np.interp(ax, [0, .46, .54, .70], [.655, .657, .695, .70]), np.interp(z, [-2.05, -1.975, -1.8625, -1.79, -1.70], [.70, .64, .50, .39, .33])); boya(r & (z < -1.68) & (y < sinir), GR)
boya(r & (nz < .2) & cokgen([(.655, .59), (.72, .59), (.775, .515), (.785, .455), (.75, .43), (.735, .49)], ax, y) & (z < -1.9), KIR); boya(r & (nz < .2) & cokgen([(.758, .49), (.782, .50), (.785, .455), (.75, .43), (.74, .47)], ax, y) & (z < -1.9), '#cfd3d6')
kal2 = [(-.04, 1.052), (.04, 1.052), (.042, 1.0), (.024, .962), (-.024, .962), (-.042, 1.0)]; k3 = boya(r & (z < -2.1) & (nz < 0) & cokgen(kal2, x, y), KR); boya(k3 & cokgen([(u * .72, (v - 1.007) * .74 + 1.007) for u, v in kal2], x, y), '#1a1c1e'); boya(k3 & cizgi([(.014, 1.035), (-.01, 1.01), (.012, .985)], x, y, .005), '#d9dde0')
derz(r & (nz < -.05), [(.615, .965), (.60, .90), (.56, .72), (.545, .70)], ax, y); boya(r & (nz < -.2) & (ax < .262) & (np.abs(y - .775) < .058), '#141518')
a.kes |= (a.P[..., 1].max(1) < .2) & (np.abs(a.cen[:, 2]) > 1.7) | (a.P[..., 1].max(1) < .25) & (np.abs(a.cen[:, 2] - 1.8) < .05) & (np.ptp(a.P[..., 2], axis=1) < .05)  # tamponun altından sarkan iğne üçgenler
def jant(b, d): a.C[b & (d < .072)] = hx('#17181a'); a.C[b & (d < .026)] = hx('#8d9297')  # göbek siyah, ortada kapak
a.jant = jant
a.bitir(cikti + '/' + AD, dict(f=2.3435, r=-2.3435, y0=.2, h=1.487, W=1.74, zA=.90, zB=.28, zC=-1.05, zD=-1.82, belt=1.04, hIn=1.385, hood=1.07, tail=1.12), .25, .25, kol='#c9cdd1', cukur='#121315', plaka=(.34, .775))
