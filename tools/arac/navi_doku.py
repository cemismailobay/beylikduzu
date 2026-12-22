# Lincoln Navigator 2004: kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN (eğri ızgara çubukları hariç: düzgünü eklendi); renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/navi_doku.py -- <dusuk.glb> <assets/cars>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); a = Araba(glb, 5.24, [(1.65, .387), (-1.4125, .387)], .387, '#dcdfe1')
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; yan = lambda *p: [((1100 - u) / 400, .914 + (430 - v) / 400) for u, v in p]; SI, GR, KR, KAP = '#0a0b0d', '#17181a', '#979ea5', '#77746f'
# yan camlar: ön kapı + arka kapı siyah çerçevede, arka köşe camı ayrı
yan_ = lambda X: (np.abs(X[..., 0]) > .4) & (np.abs(X[..., 0]) < .985) & (X[..., 1] > 1.1); C1 = yan((790, 344), (832, 245), (950, 151), (1015, 132), (1165, 125), (1452, 125), (1478, 130), (1518, 200), (1533, 322), (1200, 329)); C2 = yan((1597, 122), (1934, 122), (2003, 322), (1652, 332), (1618, 272), (1579, 150)); [a.hat((2, 1), p, yan_, r, esik=.25) for p, r in ((C1, SI), (C2, SI), (yan((800, 341), (1200, 330), (1533, 324), (1533, 330), (1200, 336), (800, 347)), KR))]
for p in (yan((869, 238), (956, 159), (1020, 138), (1158, 131), (1134, 326), (850, 334)), yan((1219, 132), (1431, 131), (1433, 322), (1207, 324)), yan((1448, 132), (1471, 136), (1511, 201), (1522, 319), (1443, 321)), yan((1600, 127), (1930, 127), (1996, 319), (1656, 328), (1623, 270), (1586, 152))): a.hat((2, 1), p, yan_, cam=2, esik=.25)
oc = lambda X: (X[..., 2] > .4) & (X[..., 2] < 1.27); ac = lambda X: X[..., 2] < -2.1; a.hat((0, 1), [(-.01, 1.205), (.79, 1.205), (.632, 1.70), (-.01, 1.70)], oc, SI, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.245), (.758, 1.245), (.622, 1.665), (-.01, 1.665)], oc, cam=0, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.165), (.845, 1.165), (.66, 1.69), (-.01, 1.69)], ac, SI, ayna=True, esik=.08); a.hat((0, 1), [(-.01, 1.195), (.808, 1.195), (.64, 1.66), (-.01, 1.66)], ac, cam=1, ayna=True, esik=.08); boya((z > 1.08) & (z < 1.30) & (y > 1.225) & (y < 1.31) & (ax < .68), GR)
boya((y > 1.765) & (z < .1) & (ax > .43), '#858c93'); boya((y > 1.784) & (z < .1) & (ax < .43), GR)
# alt gri kaplama (yanlarda alçak, önde ve arkada ortada yüksek), basamak
boya((z > 1.9) & (y < np.interp(ax, [.45, .53, .64, .70, 1.0], [.585, .57, .455, .41, .405])), KAP); boya((z < -1.88) & (y < np.interp(ax, [.55, .66, 1.0], [.53, .472, .472])), KAP)
boya((ax > .7) & cokgen(yan((640, 645), (756, 640), (786, 597), (1386, 594), (1426, 645), (1478, 645), (1478, 695), (640, 695)), z, y), KAP); boya((ax > .7) & cokgen(yan((738, 643), (1418, 641), (1410, 673), (745, 675)), z, y), GR)
# ön: krom çerçeveli ızgara, arma, farlar, sisler
o = kk & (z > 1.9); DIS = [(-.01, 1.09), (.46, 1.065), (.535, 1.045), (.50, .95), (.42, .765), (.385, .735), (-.01, .735)]; IC = [(-.01, .998), (.455, .998), (.465, .985), (.395, .80), (.375, .784), (-.01, .784)]; boya(o & (z > 2.2) & cokgen(DIS, ax, y), KR)
A, Y = np.abs(a.cen[:, 0]), a.cen[:, 1]; ig = (a.cen[:, 2] > 2.2) & cokgen(IC, A, Y) & ~((A < .075) & (Y > .925)); kn = (a.cen[:, 2] > 2.2) & cokgen(DIS, A, Y) & ~ig & (a.N[:, 2] > .3) & (A > .08); zf = np.polyfit(A[kn] ** 2, a.cen[kn, 2], 1); zq = lambda u: float(np.polyval(zf, u * u)); print('izgara z', round(zq(0), 3), round(zq(.45), 3)); a.kes |= ig; boya(o & (z > 2.2) & cokgen(IC, ax, y) & ~((ax < .075) & (y > .925)), GR)
IT = IC[1:-1]; TAM = IT + [(-u, v) for u, v in IT[::-1]]; a.parca([((0, .89, zq(0) - .075), (*q, zq(abs(q[0])) - .075), (*p, zq(abs(p[0])) - .075)) for p, q in zip(TAM, TAM[1:] + TAM[:1])], '#0a0a0b')
for p, q in zip(TAM, TAM[1:] + TAM[:1]):
    N_ = 8 if abs(p[0] - q[0]) > .3 else 1; pp = [tuple(np.array(p) + (np.array(q) - p) * k / N_) for k in range(N_ + 1)]
    for s, t in zip(pp, pp[1:]): zz = zq((abs(s[0]) + abs(t[0])) / 2); a.parca(serit(s, t, .03, .014, zz - .07, zz + .012), KR)
for u in np.arange(.021, .44, .042):
    for k in (-1, 1): a.parca(serit((k * u, .784 + max(0, u - .375) * .8), (k * u, .998), .026, .012, zq(u) - .07, zq(u) - .012), '#5e6164')
ar_ = o & (z > 2.2) & (nz > 0); boya(ar_ & cokgen([(-.034, 1.075), (.034, 1.075), (.02, .955), (-.02, .955)], x, y), '#0c0d0f'); boya(ar_ & (y > .975) & (y < 1.058) & (np.abs(x) < .014) & ((np.abs(x) > .0105) | (np.abs(x) < .002) | (np.abs(y - 1.0165) < .003) | (y > 1.053) | (y < .98)), '#e3e7ea')
far = boya(o & (z > 2.08) & (ny < .85) & cokgen([(.55, 1.03), (.86, 1.032), (1.1, 1.01), (1.1, .815), (.45, .812)], ax, y), '#98a1a9')
for u, v, q in ((.765, .93, .073), (.615, .935, .056)): d = np.hypot(ax - u, y - v); boya(far & (d < q), '#e6ebef'); boya(far & (d < q - .01), '#7f8991'); boya(far & (d < q - .01) & (np.abs((ax * 60) % 1 - .5) < .22), '#a9b2ba'); boya(far & (d < q * .3), '#f4f7f9')
boya(far & (ax > .87), '#dd6a1a'); boya(far & (np.hypot(ax - .555, y - .845) < .022), '#d98a3a'); a.lamba(far & (ax < .87), '#dfe5ea')
d = np.hypot(ax - .7375, y - .559); boya(o & (d < .062), '#8d9196'); boya(o & (d < .052), '#d5dce1')
b = boya(o & (z > 2.3) & (ax < .385) & (y > .478) & (y < .578), '#1b1c1e'); boya(b & (np.abs((y * 45) % 1 - .5) < .25), '#5b5e61'); boya(o & (ax < .18) & (y > .30) & (y < .47), '#141518'); boya(o & (ax > .36) & (ax < .52) & (y > .295) & (y < .355), SI); boya(y < .262, GR)
# yan: kapı kolları, yazı, ayna
for u, v in ((.09, 1.02), (-.985, 1.035)): boya((ax > .8) & (np.abs(z - u) < .13) & (np.abs(y - v) < .024), KR)
boya((ax > .90) & (y > 1.1) & (z > .55) & (z < .91) & (y < 1.215), GR); boya((ax > .92) & (y > 1.1) & (z > .55) & (nz < -.55), '#3c444c')
# arka: kırmızı iç, krom dış stop; plaka çevresi krom, yazılar, basamak
r = kk & (z < -2.05); st = boya(r & (nz < -.2) & cokgen([(.80, 1.09), (.69, 1.075), (.645, .858), (.80, .85)], ax, y), '#a5121a'); boya(st & (y < .99) & (y > .87) & (ax > .69), '#d9252e'); kr = boya(r & (ax >= .80) & cokgen(yan((1988, 348), (2130, 344), (2130, 460), (1958, 460)), z, y), '#a2aab1')
boya(kr & (np.abs((y * 42) % 1 - .5) < .2), '#747c84'); boya(kr & (np.abs(y - 1.0) < .02), '#b3121c'); boya(kr & (np.abs(y - .885) < .014) & (z > -2.3), '#b3121c'); boya(r & (np.abs(ax - .80) < .005) & (y > .85) & (y < 1.09), '#1a1b1d'); a.lamba(st, '#b3121c')
boya(r & cokgen([(-.01, 1.015), (.375, 1.015), (.39, .985), (.385, .95), (.305, .764), (-.01, .762)], ax, y), KR); boya(r & (ax < .245) & (y > .788) & (y < .968), '#1c1e20'); boya(r & (ax > .175) & (ax < .245) & (y > .80) & (y < .955), '#dde2e6')
t = r & (nz < -.3); boya(t & cokgen([(-.02, 1.172), (.02, 1.172), (.012, 1.085), (-.012, 1.085)], x, y), '#0c0d0f'); boya(t & (np.abs(x) < .003) & (y > 1.10) & (y < 1.16), KR)
boya(r & (ny > .6) & (z < -2.38) & (ax < .62) & (y > .48) & (y < .68), '#232528'); boya(r & (ax < .15) & (np.abs(y - 1.70) < .014) & (nz < -.2), '#d8dcdf'); boya(r & (y < .262), GR)
a.tekerIc = True; a.bitir(cikti + '/navi', dict(f=2.62, r=-2.62, y0=.4, h=1.745, W=1.96, zA=.95, zB=.42, zC=-2.12, zD=-2.27, belt=1.14, hIn=1.68, hood=1.2, tail=1.18), .245, .24, kol='#b3b8bc', cukur='#2c2e30', plaka=(.385, .872), derin=.11)
