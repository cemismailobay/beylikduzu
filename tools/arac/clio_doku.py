# Renault Clio 5: kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/clio_doku.py -- <dusuk.glb> <assets/cars>
import os, sys, re, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:])
Y = lambda *p: [((u - 960) / 400, .775 + (320 - v) / 400) for u, v in p]; F = lambda *p: [(abs(480 - u) / 400, .775 + (320 - v) / 400) for u, v in p]  # yandan; önden/arkadan çizimin pikseli
SI, GR, KR = '#08090b', '#131416', '#c3c8cc'; PX = 1 / 241
ON = Y((836, 99), (900, 101), (980, 108), (1060, 131), (1120, 156), (1158, 178), (1172, 254), (1000, 246), (869, 237)); AR = Y((550, 115), (600, 107), (700, 99), (786, 97), (806, 230), (700, 222), (620, 208), (539, 191)); UC = Y((1180, 184), (1248, 234), (1252, 260), (1186, 256))
CER = Y((446, 168), (470, 146), (526, 107), (600, 97), (700, 90), (800, 88), (900, 91), (990, 99), (1070, 121), (1130, 147), (1190, 178), (1250, 216), (1313, 271), (1280, 272), (1175, 263), (870, 247), (806, 240), (700, 232), (620, 220), (545, 203), (500, 190))
OC = [(0, 1.372), (.50, 1.367), (.553, 1.35), (.60, 1.22), (.636, 1.08), (.635, 1.0), (.61, .99), (0, .99)]; AC = [(0, 1.262), (.485, 1.262), (.552, 1.135), (.47, 1.085), (.35, 1.052), (0, 1.04)]
K = json.loads(re.sub(r'(\w+):', r'"\1":', re.search(r"  hatch: [\s\S]*?kapi: (\{.*?\]\](?:, \w+: [\d.-]+)*) \}", open(os.path.dirname(os.path.abspath(__file__)) + '/../../game.js', encoding='utf8').read())[1] + '}'))
SIS = [(.72, .462), (.665, .478), (.56, .395), (.60, .275), (.79, .252), (.765, .36)]
def hazirla(a):
    a.tek = (2, -1); a.tx0 = .5  # modelde ön tekerler 7-8 derece dönük: düz duran sağ arka teker kullanılır
    yan = lambda X: (np.abs(X[..., 0]) > .42) & (np.abs(X[..., 0]) < .86) & (X[..., 1] > .24); n = 0
    for p in (ON, AR, UC, CER): n += kesit(a, (2, 1), p, lambda X: (np.abs(X[..., 0]) > .42) & (np.abs(X[..., 0]) < .84) & (X[..., 1] > .9))
    for C in (K['egri'], K['onEgri']): n += kesit(a, (2, 1), [(z, y) for y, z in C], yan, False)
    for s in (1, -1):
        m = lambda p: [(x * s, y) for x, y in p]; n += kesit(a, (0, 1), m(OC), lambda X: (X[..., 2] > .1) & (X[..., 1] > .97), False); n += kesit(a, (0, 1), m(AC), lambda X: (X[..., 2] < -1.3) & (X[..., 1] > 1.0), False)
        n += kesit(a, (0, 1), m(SIS), lambda X: X[..., 2] > 1.4)  # kesilmezse kenardaki üçgen boya sayılıyor, siyah yuva Düşük'te güneşte ten rengi parlıyordu
    print('kesim', n, 'ucgen eklendi')
a = Araba(glb, 4.05, [(1.181, .298), (-1.35, .298)], .298, '#f1f2f1', hazirla=hazirla)
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; derz = lambda *k: a.derz(*k, px=PX)
# yan camlar
ys = (ax > .4) & (ax < np.where(z > .45, .768, .84)) & (np.abs(nx) > .25) & (y > .88)  # öndeki sınır: ayna boyanmasın
boya(kk & (z > .45) & (z < .92) & (ax > .6) & (ax < .80) & (y > .86) & (y < .92) & cokgen(CER, z, y), SI); boya(ys & cokgen(CER, z, y), SI)
for p in (ON, AR, UC):
    for i in (2, 3): a.camla(i, kk & ys & cokgen(p, z, y))
# ön ve arka cam
gen = lambda p, e, o_: [(u * e, (v - o_) * e + o_) for u, v in p]; on = kk & (z > .1) & (z < 1.3) & (ny > .2) & cokgen(OC, ax, y); sil = kk & (z < -1.3) & (x > -.345) & (x < .02) & (y > 1.05) & (y < 1.13) & (z < -1.712 + (y - 1.125) * 1.05); ar = kk & (z < -1.3) & (nz < -.1) & ~sil & cokgen(AC, ax, y)
boya(kk & (z > .1) & (z < 1.35) & (ny > .2) & (nz > .1) & (y > .975) & cokgen(gen(OC, 1.055, 1.18), ax, y), SI); boya(kk & (z < -1.3) & (nz < -.1) & (y > 1.03) & (y < 1.31) & cokgen(gen(AC, 1.09, 1.15), ax, y), SI); boya(kk & (z < -1.3) & (nz < 0) & (y > 1.255) & (y < 1.31) & (ax < .54), SI); boya(kk & (z < -1.2) & (ny < -.3) & (y > 1.2) & (y < 1.36), SI); boya(sil, GR); a.camla(0, on); a.camla(1, ar)
boya(kk & (z < -1.4) & (ax < .18) & (np.abs(y - 1.3) < .011) & (nz < 0), '#7d1019')
# yan: derzler, kol, alt şerit, ayna, anten
yk = kk & (np.abs(nx) > .45) & (ax > .6); dz = lambda *p: derz(yk, Y(*p), z, y)
dz((800, 90), (826, 96), (846, 170), (862, 245), (862, 330), (858, 440), (860, 534)); dz((456, 172), (454, 240), (470, 295), (500, 345), (530, 400), (556, 450), (585, 492), (612, 520), (640, 534), (860, 537), (1240, 545), (1284, 540), (1292, 500), (1296, 440), (1292, 300), (1304, 272))
kol = yk & (np.abs(z + .1) < .125) & (np.abs(y - .7825) < .045) & (ax > .845); boya(yk & (((z + .0975) / .062) ** 2 + ((y - .7825) / .036) ** 2 < 1) & (ax < .845), '#5b6065')
boya(kk & (ax > .6) & (np.abs(nx) > .2) & cokgen(Y((604, 485), (622, 492), (800, 500), (1000, 508), (1266, 519), (1262, 527), (1240, 531), (900, 524), (640, 517)), z, y), GR)
ay = kk & (ax > .80) & (y > .81) & (y < 1.06) & (z > .5) & (z < .80); boya(ay & (ax > .845) & (y < .905), GR); boya(ay & (nz < -.5) & (ax > .815), '#3c444c')
# ön: far yatağı, ızgara, amblem, alt ızgara, sis yuvası
o = kk & (z > 1.3); q = (ax - z) * .7071; LO = ((62, 142), (110, 108), (225, 82), (400, 50), (520, 32), (556, 40), (570, 70), (560, 110), (530, 155), (490, 200), (430, 232), (360, 243), (300, 245), (298, 232), (380, 221), (430, 203), (452, 178), (350, 184), (250, 196), (150, 203), (110, 192), (66, 162))
far = boya(o & (ny < .97) & cokgen([(-1.06 + u / 1000, .80 - v / 1000) for u, v in LO], q, y), '#161a20'); a.lamba(far, '#dfe5ea')
IZ = [(0, .725), (.035, .71), (.075, .655), (.10, .622), (.20, .632), (.30, .647), (.40, .662), (.475, .668), (.475, .632), (.40, .622), (.265, .592), (.225, .56), (.135, .485), (.07, .443), (0, .441)]; boya(o & (z > 1.55) & cokgen(IZ, ax, y) & (nz > -.3), SI)
rn = lambda b, c, w, h: np.abs(x) / w + np.abs(y - c) / h < 1; boya(o & (z > 1.85) & rn(0, .592, .056, .098), '#d3d7da'); boya(o & (z > 1.85) & rn(0, .592, .020, .040), '#17181a')
boya(o & (z > 1.6) & cokgen([(-.01, .392), (.395, .392), (.56, .24), (.545, .212), (-.01, .212)], ax, y), SI); boya(o & cokgen([(.665 + (u - .665) * 1.04, .365 + (v - .365) * 1.04) for u, v in SIS], ax, y), SI); boya(o & (ax < .26) & (y > .14) & (y < .30) & (z > 1.98), '#141518'); boya((y < .165) & (ny < .5), GR)
derz(o | kk & (z > .9), [(0, .682), (.18, .682), (.35, .70), (.50, .722), (.58, .755)], ax, y)
# arka: stop yatağı, bagaj derzi, amblem, plaka, siyah tampon altı, reflektör, egzoz
r = kk & (z < -1.3); q = ax * .766 + z * .643; LA = ((15, 50), (40, 28), (120, 12), (220, 8), (300, 17), (400, 27), (480, 40), (540, 53), (556, 68), (548, 85), (500, 96), (475, 107), (450, 125), (428, 146), (395, 160), (330, 166), (250, 170), (160, 170), (100, 156), (52, 108))
st = boya(r & (nz < .4) & cokgen([(-.37 - u / 1000, 1.01 - v / 1000) for u, v in LA], q, y), '#7a0d16'); a.lamba(st, '#b3121c')
derz(r & (nz < -.1), [(.585, 1.13), (.61, 1.0), (.625, .87), (.615, .80), (.5875, .765), (.55, .742), (.50, .7365), (0, .7365)], ax, y); boya(r & (z < -1.8) & (nz < -.1) & rn(0, .906, .056, .074), '#d3d7da'); boya(r & (z < -1.8) & (nz < -.1) & rn(0, .906, .019, .030), '#1b1c1e')
boya(r & (nz < -.3) & (ax < .262) & (np.abs(y - .566) < .082) & (z < -1.85), '#141518')
al = boya(r & (nz < .5) & cokgen([(-.01, .433), (.48, .428), (.565, .395), (.60, .355), (.635, .26), (.635, .05), (-.01, .05)], ax, y), GR); boya(r & (nz < -.1) & cokgen([(.575, .378), (.745, .376), (.735, .357), (.59, .357)], ax, y), '#8e1420')
eg = r & (np.hypot(x - .40, y - .285) < .058) & (z < -1.7); boya(eg, '#7c8186'); boya(r & (np.hypot(x - .40, y - .285) < .032) & (z < -1.6), '#050506'); boya((y < .20) & (z < -1.3), GR)
boya((ax < .05) & (y > 1.44), SI)
# kapı ek yerinde far yatağının ve arka cam altının siyahı sızıyordu (lamba çizimi yatağı zaten örter): kapının çevresi 4 piksel kapıyla dolar. Kalan boşlukları bitir() doldurur
gor = a.ka & gorunur(a.P, a.N, a.tw == 0)[a.TID]; a.doldur(gor & yk & (np.abs(z) < 1.3), ~gor & (a.tw[a.TID] == 0) | ~a.ka | far | r & (ny < -.5) & (y > 1) & (y < 1.12), 4)
a.bitir(cikti + '/clio', dict(f=2.025, r=-2.025, y0=.18, h=1.437, W=1.66, zA=.95, zB=.24, zC=-1.08, zD=-1.55, belt=.95, hIn=1.335, hood=.95, tail=1.04), .212, .212, kol='#b9bec2', cukur='#17181a', plaka=(.2225, .566))
