# Volvo XC90: kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN (modeldeki 1 m'lik boş iğne üçgenleri hariç); renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/xc90_doku.py -- <dusuk.glb> <assets/cars>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); a = Araba(glb, 4.953, [(1.575, .389), (-1.455, .389)], .381, '#f1f2f1', lambda P: (np.abs(P[..., 0]).max(1) > 1.15) | (P[..., 1].max(1) > 1.885))
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; yan = lambda *p: [((1030 - u) / 400, .939 + (390 - v) / 400) for u, v in p]; SI, KR, GR = '#08090a', '#c9cdd1', '#17181a'
ys = (ax > .4) & (ax < .95) & (np.abs(nx) > .3); yan_ = lambda X: (np.abs(X[..., 0]) > .4) & (np.abs(X[..., 0]) < .95) & (X[..., 1] > 1.1); CER = yan((664, 272), (757, 192), (925, 93), (1005, 77), (1105, 70), (1570, 71), (1680, 90), (1763, 222), (1530, 243), (1075, 255), (664, 272)); a.hat((2, 1), CER[:-1], yan_, SI, esik=.25); boya(ys & cizgi(CER, z, y, .009), KR)
for p in (yan((760, 196), (928, 98), (1008, 82), (1103, 76), (1077, 250), (800, 264)), yan((1166, 74), (1414, 74), (1414, 240), (1154, 249)), yan((1466, 75), (1570, 78), (1671, 95), (1752, 217), (1533, 236))): a.hat((2, 1), p, yan_, cam=2, esik=.25)
oc = lambda X: (X[..., 2] > .05) & (X[..., 2] < 1.2); ac = lambda X: X[..., 2] < -1.85; a.hat((0, 1), [(-.01, 1.270), (.735, 1.270), (.582, 1.805), (-.01, 1.805)], oc, SI, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.298), (.705, 1.298), (.572, 1.775), (-.01, 1.775)], oc, cam=0, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.225), (.655, 1.225), (.62, 1.645), (-.01, 1.645)], ac, SI, ayna=True, esik=.2); a.hat((0, 1), [(-.01, 1.252), (.62, 1.252), (.595, 1.62), (-.01, 1.62)], ac, cam=1, ayna=True, esik=.2)
boya((ax > .53) & (y > 1.812) & (z < .35) & (z > -1.7), '#c3c6c9')  # tavan rayları
# ön: ızgara, amblem, farlar (Thor'un çekici), sis çerçevesi
o = kk & (z > 1.6); IZ = [(-.01, 1.012), (.42, 1.012), (.462, .985), (.458, .84), (.42, .795), (.25, .772), (-.01, .766)]
# modelin ızgara çubukları eğri ve delikli: yerine düzgün krom çubuk, çerçeve, çapraz şerit, amblem
a.kes |= (a.cen[:, 2] > 2.15) & cokgen(IZ, np.abs(a.cen[:, 0]), a.cen[:, 1]); boya(o & (z > 2.15) & cokgen(IZ, ax, y), '#0d0e10')
IZT = IZ[1:-1]; TAM = IZT + [(-u, v) for u, v in IZT[::-1]]; a.parca([((0, .889, 2.392), (*p, 2.392), (*q, 2.392)) for p, q in zip(TAM[1:] + TAM[:1], TAM)], '#0b0c0e')
KROM = '#c4c8cc'; ust, altc = lambda u: np.interp(u, [.42, .462], [1.012, .985]), lambda u: np.interp(u, [0, .25, .42, .458], [.766, .772, .795, .84])
for u in np.arange(.019, .45, .038):
    for k in (-1, 1): a.parca(serit((k * u, altc(u)), (k * u, ust(u)), .021, .009, 2.394, 2.424), '#a4a9ae')
for p, q in zip(TAM, TAM[1:] + TAM[:1]): a.parca(serit(p, q, .034, .016, 2.38, 2.44), KROM)
a.parca(serit((-.27, .776), (.27, 1.002), .03, .018, 2.40, 2.436), KROM); a.parca(halka(0, .889, .058, .088, 2.452), KROM); a.parca(halka(0, .889, 0, .06, 2.45), '#14161a'); a.parca(halka(0, .889, .088, .094, 2.43), '#8b9096')
a.parca(serit((-.05, .889), (.05, .889), .026, .026, 2.45, 2.456), KROM); a.parca(serit((-.046, .889), (.046, .889), .019, .019, 2.45, 2.459), '#1a2740')
# farlar ve stoplar ayrı dokuda: tools/arac/lamba/xc90.mjs
boya(o & (z > 2.0) & (ax < .285) & (y > .562) & (y < .745), '#141518'); boya(o & (z > 1.9) & (ax < .36) & (y > .43) & (y < .558), SI); boya(o & (z > 1.9) & cokgen([(.50, .67), (.85, .67), (.85, .49), (.62, .49), (.50, .60)], ax, y), SI); boya(o & (z > 1.9) & cizgi([(.84, .618), (.52, .618), (.62, .505), (.84, .505)], ax, y, .014), KR); boya(y < .385, GR)
# yan: krom kapı kolu ve alt çıta
for u, v in ((.055, 1.112), (-1.0625, 1.144)): boya((ax > .8) & (np.abs(z - u) < .1) & (np.abs(y - v) < .02), KR)
boya((ax > .8) & cizgi([(.80, .515), (-.85, .537)], z, y, .015), KR)
# arka: uzun stoplar, yazı, plaka, krom çıta, gri difüzör
r = kk & (z < -1.93)
boya(r & (z < -2.1) & (ax < .27) & (y > .97) & (y < 1.14), '#141518'); boya(r & (ax < .84) & (y > .662) & (y < .702), KR); boya(r & (ax > .55) & (ax < .82) & (y > .638) & (y < .66), '#b3121c'); boya(r & (ax < .74) & (y > .432) & (y < .518), '#a5a4a2'); boya(r & (y < .43), GR)
boya((ax > 1.0) & (y > 1.0) & (z > .3) & (nz < -.55), '#3c444c')
a.bitir(cikti + '/xc90', dict(f=2.4765, r=-2.4765, y0=.4, h=1.84, W=1.95, zA=.95, zB=.1, zC=-1.9, zD=-2.2, belt=1.23, hIn=1.76, hood=1.2, tail=1.24), .28, .268, kol='#a3a7ac', cukur='#101113', plaka=(.654, 1.056))
