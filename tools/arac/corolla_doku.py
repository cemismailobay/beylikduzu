# Toyota Corolla: kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renkler kullanıcının fotoğraflarından, bölgeler ölçekli yan/ön/arka çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/corolla_doku.py -- <dusuk.glb> <assets/cars>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); a = Araba(glb, 4.63, [(1.42, .3185), (-1.315, .3185)], .315, '#f4f4f4')
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; yan = lambda *p: [((1030 - u) / 400, .756 + (390 - v) / 400) for u, v in p]; SI, KR, GR = '#0c0d0f', '#c9cdd1', '#111214'
def toyota(b, u, v, r):
    e = lambda u, v, p, q, w: np.abs(np.hypot(u / p, v / q) - 1 + w) < w
    boya(b & (e(u, v, r, r * .72, .08) | e(u, v - r * .2, r * .62, r * .26, .15) | e(u, v + r * .02, r * .27, r * .62, .15)), '#dfe3e6')
# yan camlar, çerçeve, alt krom çıta
ys = (ax > .4) & (ax < .92) & (np.abs(nx) > .3); yan_ = lambda X: (np.abs(X[..., 0]) > .4) & (np.abs(X[..., 0]) < .92) & (X[..., 1] > .9); a.hat((2, 1), yan((672, 301), (765, 211), (890, 142), (1000, 129), (1107, 122), (1300, 127), (1405, 149), (1515, 199), (1582, 245), (1508, 263), (1140, 282), (850, 298)), yan_, SI, esik=.25); boya(ys & cizgi(yan((674, 304), (850, 300), (1140, 284), (1508, 265), (1580, 248)), z, y, .006), KR)
for p in (yan((768, 215), (893, 147), (1000, 134), (1105, 127), (1078, 283), (775, 299)), yan((1163, 127), (1300, 132), (1402, 153), (1382, 266), (1140, 278)), yan((1406, 156), (1513, 203), (1508, 259), (1384, 267))): a.hat((2, 1), p, yan_, cam=2, esik=.25)
oc = lambda X: (X[..., 2] > .3) & (X[..., 2] < 1.27); ac = lambda X: (X[..., 2] < -1.0) & (X[..., 2] > -1.9); a.hat((0, 1), [(-.01, 1.036), (.45, 1.036), (.745, 1.05), (.585, 1.430), (-.01, 1.430)], oc, SI, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.058), (.45, 1.058), (.722, 1.07), (.578, 1.410), (-.01, 1.410)], oc, cam=0, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.425), (.56, 1.425), (.64, 1.383), (.705, 1.283), (.715, 1.165), (.69, 1.135), (-.01, 1.135)], ac, SI, ayna=True, esik=.12); a.hat((0, 1), [(-.01, 1.402), (.54, 1.402), (.612, 1.368), (.675, 1.275), (.685, 1.175), (.67, 1.158), (-.01, 1.158)], ac, cam=1, ayna=True, esik=.12)
# ön: far, siyah V ızgara, amblem, alt ızgara, sis çerçevesi
o = kk & (z > 1.6); far = boya(o & (z > 1.95) & (ny < .85) & cokgen([(.46, .652), (.50, .722), (.70, .757), (.93, .80), (.93, .672), (.62, .64)], ax, y), '#22262b'); boya(far & cizgi([(.49, .712), (.70, .745), (.90, .782)], ax, y, .007), '#e9eef2')
for u, v, r in ((.60, .678, .024), (.68, .69, .024), (.77, .708, .026)): boya(far & (np.abs(ax - u) < r) & (np.abs(y - v) < .02), '#b9c1c8'); boya(far & (np.hypot(ax - u, y - v) < .012), '#f2f6f9')
a.lamba(far, '#dfe5ea'); boya(o & (z > 2.0) & (nz > .1) & cokgen([(-.01, .725), (.14, .727), (.50, .752), (.48, .718), (.25, .684), (.11, .645), (.045, .602), (-.01, .60)], ax, y), SI); toyota(o & (z > 2.1), x, y - .662, .062)
boya(o & (z > 1.95) & cokgen([(-.01, .562), (.48, .562), (.52, .53), (.645, .305), (.62, .285), (-.01, .28)], ax, y), SI)
boya(o & cokgen([(.60, .612), (.80, .60), (.95, .56), (.95, .30), (.80, .285), (.79, .47), (.76, .575), (.60, .597)], ax, y) & (z > 1.98), SI); boya(o & (z > 1.98) & cizgi([(.60, .592), (.752, .57), (.782, .47), (.79, .30)], ax, y, .007), KR); boya(o & (z > 1.9) & (np.hypot(ax - .83, y - .36) < .034), '#dfe5ea'); boya(y < .222, GR)
# arka: stop, krom çıta, amblem, plaka, reflektör
r = kk & (z < -1.8); st = boya(r & (ny < .85) & cokgen([(.345, .952), (.36, .982), (.60, .99), (.80, .985), (.97, .955), (.97, .905), (.80, .872), (.55, .872)], ax, y), '#24090c')
boya(st & (cizgi([(.38, .966), (.62, .97), (.88, .955)], ax, y, .013) | cokgen([(.62, .96), (.90, .95), (.90, .92), (.78, .88), (.70, .88), (.74, .925), (.62, .94)], ax, y)), '#d0161f'); boya(st & cokgen([(.47, .93), (.60, .935), (.60, .885), (.56, .885)], ax, y), '#b9bec3'); boya(st & (np.abs(ax - .61) < .004), '#120406'); a.lamba(st, '#b3121c')
boya(r & (z < -1.95) & (cizgi([(0, .945), (.35, .942), (.55, .864), (.80, .862)], ax, y, .011)), KR); toyota(r & (z < -2.0), x, y - 1.026, .056); boya(r & (z < -2.0) & (ax < .305) & (y > .79) & (y < .925), '#141518'); boya(r & (z < -1.95) & (ax > .50) & (ax < .72) & (np.abs(y - .385) < .013), '#b3121c'); boya(r & (y < .295), GR)
ay = kk & (ax > .95) & (y > .8) & (z > .3); boya(ay & (y < .945), GR); boya(ay & (nz < -.55), '#3c444c'); boya(kk & (np.abs(z) < 1.05) & (y < .215), GR)
a.bitir(cikti + '/corolla', dict(f=2.315, r=-2.315, y0=.221, h=1.49, W=1.86, zA=1.04, zB=.33, zC=-1.1, zD=-1.7, belt=.965, hIn=1.42, hood=.96, tail=1.1), .232, .215, plaka=(.444, .856))
