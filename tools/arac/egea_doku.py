# Fiat Egea sedan (2016-2020): kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/egea_doku.py -- <dusuk.glb> <assets/cars>   (taksi de bu kasayı kullanır)
import os, sys, re, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:])
Y = lambda *p: [((u - 960) / 400, .775 + (320 - v) / 400) for u, v in p]  # yandan (sağ) çizimin pikseli -> z, y
SI, GR, KR = '#08090b', '#131416', '#b9bec3'
ON = Y((883, 97), (960, 100), (1048, 114), (1110, 137), (1165, 168), (1212, 196), (1285, 240), (1100, 233), (910, 219)); AR = Y((580, 121), (640, 110), (720, 102), (818, 97), (835, 214), (592, 208)); KE = Y((462, 160), (556, 129), (569, 206), (484, 204))
CER = Y((444, 160), (452, 148), (556, 117), (640, 99), (720, 91), (830, 86), (960, 88), (1050, 102), (1115, 125), (1170, 155), (1250, 203), (1322, 251), (1300, 254), (1100, 243), (910, 230), (836, 226), (478, 215), (458, 190))
OC = [(0, 1.357), (.44, 1.352), (.505, 1.335), (.545, 1.25), (.62, 1.115), (.675, 1.012), (.655, 1.0), (0, 1.004)]; AC = [(0, 1.345), (.47, 1.335), (.545, 1.30), (.578, 1.22), (.588, 1.15), (.555, 1.122), (0, 1.118)]
IZ = [(0, .7125), (.40, .7125), (.505, .6625), (.45, .6125), (.3625, .562), (.25, .545), (0, .545)]; ARMA = [(.066 * np.cos(t), .645 + .066 * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 20, False)]
K = json.loads(re.sub(r'(\w+):', r'"\1":', re.search(r"  sedan: [\s\S]*?kapi: (\{.*?\]\](?:, \w+: [\d.-]+)*) \}", open(os.path.dirname(os.path.abspath(__file__)) + '/../../game.js', encoding='utf8').read())[1] + '}'))
def hazirla(a):
    t = a.tekerler(); c = a.P.mean(1); a.UV[t[1] | t[0] & (c[:, 0] < 0)] = 0  # oyun yalnız sol ön tekeri kullanır: üç tekerin dokusu boşalır, yerine ızgara ve amblem
    yan = lambda X: (np.abs(X[..., 0]) > .42) & (X[..., 1] > .28) & (np.abs(X[..., 0]) < .845 + 9 * (X[..., 1] < .9)); n = 0
    for p in (ON, AR, KE, CER): n += kesit(a, (2, 1), p, lambda X: (np.abs(X[..., 0]) > .42) & (np.abs(X[..., 0]) < .86) & (X[..., 1] > .9))
    for C in (K['egri'], K['onEgri']): n += kesit(a, (2, 1), [(z, y) for y, z in C], yan, False)
    for s in (1, -1):
        m = lambda p: [(x * s, y) for x, y in p]; n += kesit(a, (0, 1), m(OC), lambda X: (X[..., 2] > .1) & (X[..., 1] > .97), False); n += kesit(a, (0, 1), m(AC), lambda X: (X[..., 2] < -.9) & (X[..., 1] > 1.05), False); n += kesit(a, (0, 1), m(IZ), lambda X: X[..., 2] > 1.95, False)
    n += kesit(a, (0, 1), ARMA, lambda X: X[..., 2] > 1.95); c = a.P.mean(1); print('kesim', n, 'ucgen eklendi')
    r1 = (np.hypot(c[:, 0], c[:, 1] - .645) < .064) & (c[:, 2] > 1.95); iz = cokgen(IZ, np.abs(c[:, 0]), c[:, 1]) & (c[:, 2] > 1.95) & (a.N[:, 2] > .15) & ~r1; print('izgara', iz.sum(), 'arma', r1.sum())
    a.yeni_uv(iz, (0, .54), 670, (6, 1270), dondur=True); a.yeni_uv(r1, (-.07, .575), 1150, (1460, 1878), ayna=False)
    a.iz = iz
a = Araba(glb, 4.532, [(1.347, .30), (-1.303, .30)], .30, '#f1f2f1', hazirla=hazirla)
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; px = 1 / 326
def derz(b, p, X, Y_, w=.0022, k=.22):
    """ince koyu derz: boya payı kalır, renk k'ya kadar koyulur"""
    d = np.full(X.shape, 9.)
    for (x0, y0), (x1, y1) in zip(p, p[1:]): c, e = x1 - x0, y1 - y0; t = np.clip(((X - x0) * c + (Y_ - y0) * e) / (c * c + e * e), 0, 1); d = np.minimum(d, np.hypot(X - x0 - t * c, Y_ - y0 - t * e))
    o = np.clip((w + px / 2 - d) / px, 0, 1); m = b & kk & (o > 0); a.C[m] *= 1 - (1 - k) * o[m][:, None]
# yan camlar, siyah çerçeve, camlar
ys = (ax > .4) & (ax < .86) & (np.abs(nx) > .25) & (y > .9); boya(ys & cokgen(CER, z, y), SI)
for p in (ON, AR, KE):
    for i in (2, 3): a.camla(i, kk & ys & cokgen(p, z, y))
on = kk & (z > .1) & (z < 1.45) & (ny > .2) & cokgen(OC, ax, y); ar = kk & (z < -.9) & (ny > .2) & cokgen(AC, ax, y)
gen = lambda p, e: [(px_ * e if px_ else 0, (py - 1.18) * e + 1.18) for px_, py in p]; boya(kk & (z > .1) & (ny > .2) & (nz > .1) & (y > .985) & cokgen(gen(OC, 1.055), ax, y), SI); boya(kk & (z < -.9) & (ny > .2) & (nz < -.05) & cokgen(gen(AC, 1.05), ax, y), SI); boya(kk & (ny > -.6) & (y > .965) & cokgen([(-.01, 1.05), (.40, 1.04), (.55, 1.02), (.66, .98), (.695, 1.03), (.69, 1.06), (.60, 1.112), (.50, 1.158), (.30, 1.2), (.1, 1.217), (-.01, 1.22)], ax, z), '#101113'); a.camla(0, on); a.camla(1, ar)
# yan: kapı derzleri, kollar, sinyal, ayna
yk = kk & (np.abs(nx) > .45) & (ax > .6); dz = lambda *p: derz(yk, Y(*p), z, y)
dz((830, 86), (852, 96), (866, 180), (874, 216), (886, 262), (890, 310), (887, 420), (878, 505)); dz((444, 160), (470, 210), (500, 250), (530, 305), (570, 365), (615, 430), (655, 480), (690, 501), (760, 505), (878, 505), (1100, 510), (1290, 514), (1306, 508), (1318, 470), (1326, 400), (1326, 310), (1318, 251))
for u, v in ((585, 264), (962, 275)): kol = yk & (np.abs(z - (u - 960) / 400) < .136) & (np.abs(y - .775 - (320 - v) / 400) < .034) & (ax > .838); boya(kol, KR); boya(kol & (np.abs(y - .775 - (320 - v - 6) / 400) < .006), '#1b1c1e')
sg = yk & (((z - 1.0025) / .066) ** 2 + ((y - .78) / .026) ** 2 < 1); boya(sg, '#8f959a'); boya(yk & (((z - 1.0025) / .052) ** 2 + ((y - .78) / .015) ** 2 < 1), '#e3e6e6')
ay = kk & (ax > .79) & (y > .93) & (y < 1.14) & (z > .5) & (z < .95); boya(ay & (ax > .845) & (y < .955), GR); boya(ay & (nz < -.5), '#3c444c')
# ön: far yatağı, ızgara (yeni dokuda), amblem, sis çerçevesi, alt ızgara
o = kk & (z > 1.5); q = (ax - z) * .7071; far = boya(o & (z < 2.2) & cokgen([(-1.28 + u / 1000, .83 - v / 1000) for u, v in ((24, 106), (100, 82), (200, 60), (300, 48), (400, 43), (500, 33), (560, 32), (620, 37), (655, 52), (672, 74), (664, 92), (600, 138), (550, 162), (500, 178), (420, 192), (350, 197), (250, 190), (165, 172), (145, 165), (100, 146), (60, 122))], q, y) & (ny < .97), '#161a20'); a.lamba(far, '#dfe5ea')
IG = a.iz[a.TID] & a.ka; a.kab[IG] = (.5, .5, 1); a.C[IG] = hx('#060708'); a.mask[IG] = 0; sira = np.floor((y - .545) / .0165); dx_ = (ax + (sira % 2) * .0215) % .043 - .0215; dy_ = (y - .545) % .0165 - .00825; dolu = IG & (np.abs(dx_) < .0155) & (np.abs(dy_ - .002 * (1 - np.abs(dx_) / .0155)) < .0028); a.C[dolu] = hx('#858b90'); a.C[dolu & (dy_ > .0018)] = hx('#c3c8cc'); kn = IG & (cizgi(IZ[:1] + IZ[1:], ax, y, .006)); a.C[kn] = hx('#0b0c0d')
derz(o & (nz > .2), [(.53, .67), (.48, .60), (.385, .545), (.26, .526), (0, .526)], ax, y, .004, .1)
AT = [(0, .385), (.40, .385), (.492, .293), (0, .293)]; boya(o & (nz > .1) & cokgen(AT, ax, y), GR); m = o & (nz > .1) & cokgen(AT, ax, y); a.kab[m] = (.5, .5, 1); a.boya(m & (np.abs((y - .293) % .0225 - .011) < .0032), '#2f3236')
SF = [(.77, .475), (.61, .475), (.512, .40), (.61, .3125), (.75, .3125), (.80, .36), (.80, .415)]; sf = boya(o & cokgen(SF, ax, y), GR); boya(sf & cizgi([(.515, .398), (.745, .420), (.735, .352), (.60, .318)], ax, y, .0065), KR)
boya(o & (ax < .40) & (y > .39) & (y < .52) & (np.abs(y - .455) < .055) & (z > 2.2), '#141518'); boya((y < .215) & (ny < .5), GR)
derz(o | kk & (z > .9), [(0, .82), (.55, .82), (.69, .86), (.76, .95), (.755, .99)], ax, y); 
def arma(b, u, v): d = np.hypot(u, v); a.C[b] = hx('#cfd4d8'); a.mask[b] = 0; a.kab[b] = (.5, .5, 1); a.C[b & (d < .85)] = hx('#8c1020'); a.C[b & (d < .85) & (d > .80)] = hx('#5c0a14'); a.C[b & (np.abs(v) < .3) & np.logical_or.reduce([cizgi([(X0 + p_[0] * .22, -.3 + p_[1] * .6), (X0 + p_[2] * .22, -.3 + p_[3] * .6)], u, v, .042) for X0, H in zip((-.62, -.27, .02, .38), ([(0, 0, 0, 1), (0, 1, 1, 1), (0, .52, .8, .52)], [(.5, 0, .5, 1)], [(0, 0, .5, 1), (.5, 1, 1, 0), (.2, .36, .8, .36)], [(.5, 0, .5, 1), (0, 1, 1, 1)])) for p_ in H])] = hx('#eceeef')
jj, ii = np.mgrid[0:R, 0:R]; b = (ii >= 1452) & (ii < 1644) & (jj >= 1874) & (jj < 2046); arma(b, ((ii + .5 - 1460) / 1150 - .07) / .066, ((jj + .5 - 1878) / 1150 - .07) / .066)
t = np.linspace(0, 2 * np.pi, 18); D = lambda u, v, k: (-.043 * u, .985 + .043 * v, k); U = lambda u, v: ((np.array([u, v]) * .066 + .07) * 1150 + [1460, 1878]) / R; e = [(np.cos(i), np.sin(i)) for i in t]  # arka amblem: sacın 4 mm önünde disk
a.arma.append((np.array([[D(0, 0, -2.2085), D(*p, -2.2065), D(*q_, -2.2065)] for p, q_ in zip(e, e[1:])]), np.array([[U(0, 0), U(*p), U(*q_)] for p, q_ in zip(e, e[1:])])))
# arka: stop yatağı, bagaj derzi, plaka yuvası, siyah tampon altı, reflektör
r = kk & (z < -1.6); q = ax * .866 + z * .5; ST = [(-.248, .934), (-.30, .953), (-.38, .97), (-.58, .976), (-.65, .969), (-.70, .95), (-.722, .934), (-.722, .931), (-.462, .92), (-.45, .92), (-.462, .895), (-.475, .879), (-.57, .857), (-.60, .852), (-.655, .795), (-.68, .763), (-.58, .772), (-.55, .78), (-.49, .807), (-.46, .819), (-.36, .832), (-.30, .845), (-.272, .855), (-.255, .89)]
st = boya(r & (nz < .3) & cokgen(ST, q, y), '#7a0d16'); boya(r & (nz < .3) & cokgen([(-.458, .916), (-.568, .916), (-.588, .858), (-.48, .88)], q, y), '#2a2d30'); a.lamba(st, '#b3121c')
derz(r & (nz < -.1), [(.55, .915), (.525, .85), (.40, .6875), (.35, .645), (0, .642)], ax, y); derz(kk & (z < -1.3) & (ny > .4), [(.66, -2.05), (.64, -1.86), (.6, -1.79), (0, -1.80)], ax, z)
boya(r & (nz < -.3) & (ax < .27) & (np.abs(y - .8375) < .06), '#141518')
sin = np.where((np.abs(nz) > .55) & (ax < .74), np.interp(ax, [0, .475, .70, .7625, .845], [.482, .476, .4575, .42, .345]), np.interp(z, [-2.2, -2.05, -1.9, -1.62], [.455, .42, .385, .325])); al = boya(r & (y < sin), GR); boya(al & (nz < -.1) & cokgen([(.73, .432), (.70, .452), (.56, .470), (.485, .474), (.52, .452), (.70, .428)], ax, y), '#8e1420')
boya((y > 1.47) & (z < -.8), SI); boya((ax < .05) & (y > 1.425) & (z < -.95) & (z > -1.35) & (np.abs(nx) > .55), SI)
# taksi tabelası (yalnız taksi kullanır, game.js taksiTab): boş yerde 224x64 piksel, sarı üstüne siyah TAKSİ
ii0, jj0, W, H = 4, 1900, 224, 64; sl = np.s_[jj0:jj0 + H, ii0:ii0 + W]; assert (a.TID[sl] < 0).all(); X, Y_ = np.meshgrid(np.arange(W) + .5, np.arange(H) + .5); t = np.tile(hx('#f7c600'), (H, W, 1)); t[(X < 3) | (X > W - 3) | (Y_ < 3) | (Y_ > H - 3)] = hx('#1a1a1a')
HR = [[(0, 1, 1, 1), (.5, 1, .5, 0)], [(0, 0, .5, 1), (.5, 1, 1, 0), (.2, .34, .8, .34)], [(0, 0, 0, 1), (0, .42, 1, 1), (.3, .6, 1, 0)], [(1, .9, .75, 1), (.75, 1, .25, 1), (.25, 1, 0, .78), (0, .78, .25, .54), (.25, .54, .75, .48), (.75, .48, 1, .24), (1, .24, .75, 0), (.75, 0, .25, 0), (.25, 0, 0, .12)], [(.5, 0, .5, .74), (.5, .99, .5, 1)]]; x0 = 20
for h in HR:
    e = 14 if h[0][0] == .5 else 28
    for u0, v0, u1, v1 in h: t[cizgi([(x0 + u0 * e, 13 + v0 * 35), (x0 + u1 * e, 13 + v1 * 35 + 1e-3)], X, Y_, 4)] = hx('#141414')
    x0 += e + 15
a.C[sl] = t; a.mask[sl] = 0; a.kab[sl] = (.5, .5, 1)
a.bitir(cikti + '/egea', dict(f=2.266, r=-2.266, y0=.19, h=1.465, W=1.75, zA=1.02, zB=.30, zC=-1.12, zD=-1.68, belt=.98, hIn=1.385, hood=.97, tail=1.08), .205, .205, kol='#b4b9be', cukur='#17181a', plaka=(.455, .8375))
