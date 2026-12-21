# Volvo XC90: kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN (modeldeki 1 m'lik boş iğne üçgenleri hariç); renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/xc90_doku.py -- <dusuk.glb> <assets/cars>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); a = Araba(glb, 4.953, [(1.575, .389), (-1.455, .389)], .381, '#121315', lambda P: (np.abs(P[..., 0]).max(1) > 1.15) | (P[..., 1].max(1) > 1.885))
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; yan = lambda *p: [((1030 - u) / 400, .939 + (390 - v) / 400) for u, v in p]; SI, KR, GR = '#08090a', '#c9cdd1', '#17181a'
ys = (ax > .4) & (ax < .95) & (np.abs(nx) > .3); CER = yan((664, 272), (757, 192), (925, 93), (1005, 77), (1105, 70), (1570, 71), (1680, 90), (1763, 222), (1530, 243), (1075, 255), (664, 272)); boya(ys & cokgen(CER[:-1], z, y), SI); boya(ys & cizgi(CER, z, y, .009), KR)
for p in (yan((760, 196), (928, 98), (1008, 82), (1103, 76), (1077, 250), (800, 264)), yan((1166, 74), (1414, 74), (1414, 240), (1154, 249)), yan((1466, 75), (1570, 78), (1671, 95), (1752, 217), (1533, 236))):
    for i in (2, 3): a.camla(i, kk & ys & cokgen(p, z, y))
on = kk & (z > .05) & (z < 1.15) & (y > 1.289) & (y < 1.79) & (nz > .2) & (ny > .2) & (ax < np.interp(y, [1.289, 1.79], [.72, .585])); ar = kk & (z < -1.9) & (nz < -.2) & (y > 1.244) & (y < 1.63) & (ax < np.interp(y, [1.244, 1.63], [.635, .605])); boya(on | ar, SI); a.camla(0, on); a.camla(1, ar)
boya((ax > .53) & (y > 1.812) & (z < .35) & (z > -1.7), '#c3c6c9')  # tavan rayları
# ön: ızgara, amblem, farlar (Thor'un çekici), sis çerçevesi
o = kk & (z > 1.6); IZ = [(-.01, 1.012), (.42, 1.012), (.462, .985), (.458, .84), (.42, .795), (.25, .772), (-.01, .766)]
# modelin ızgara çubukları eğri ve delikli: yerine düzgün krom çubuk, çerçeve, çapraz şerit, amblem
a.kes |= (a.cen[:, 2] > 2.15) & cokgen(IZ, np.abs(a.cen[:, 0]), a.cen[:, 1]); boya(o & (z > 2.15) & cokgen(IZ, ax, y), '#0d0e10')
def serit(p, q, w0, w1, z0, z1):
    """p'den q'ya, tabanı w0 (z0), önü w1 (z1) genişliğinde çubuk"""
    p, q = np.array(p, float), np.array(q, float); d = (q - p) / np.linalg.norm(q - p); n = np.array([-d[1], d[0]]); v = lambda c, k, w, z: (*(c + n * k * w / 2), z); A = [[v(c, k, w, z) for k, w, z in ((-1, w0, z0), (-1, w1, z1), (1, w1, z1), (1, w0, z0))] for c in (p, q)]
    return [t for i in range(3) for t in ((A[0][i], A[1][i], A[1][i + 1]), (A[0][i], A[1][i + 1], A[0][i + 1]))]
def halka(r0, r1, z, n=28): c = [(np.cos(t), np.sin(t)) for t in np.linspace(0, 2 * np.pi, n + 1)]; k = lambda t, r: (t[0] * r, .889 + t[1] * r, z); return [t for p, q in zip(c, c[1:]) for t in ((k(p, r0), k(p, r1), k(q, r1)), (k(p, r0), k(q, r1), k(q, r0)))]
IZT = IZ[1:-1]; TAM = IZT + [(-u, v) for u, v in IZT[::-1]]; a.parca([((0, .889, 2.392), (*p, 2.392), (*q, 2.392)) for p, q in zip(TAM[1:] + TAM[:1], TAM)], '#0b0c0e')
KROM = '#c4c8cc'; ust, altc = lambda u: np.interp(u, [.42, .462], [1.012, .985]), lambda u: np.interp(u, [0, .25, .42, .458], [.766, .772, .795, .84])
for u in np.arange(.019, .45, .038):
    for k in (-1, 1): a.parca(serit((k * u, altc(u)), (k * u, ust(u)), .021, .009, 2.394, 2.424), '#a4a9ae')
for p, q in zip(TAM, TAM[1:] + TAM[:1]): a.parca(serit(p, q, .034, .016, 2.38, 2.44), KROM)
a.parca(serit((-.27, .776), (.27, 1.002), .03, .018, 2.40, 2.436), KROM); a.parca(halka(.058, .088, 2.452), KROM); a.parca(halka(0, .06, 2.45), '#14161a'); a.parca(halka(.088, .094, 2.43), '#8b9096')
a.parca(serit((-.05, .889), (.05, .889), .026, .026, 2.45, 2.456), KROM); a.parca(serit((-.046, .889), (.046, .889), .019, .019, 2.45, 2.459), '#1a2740')
far = boya(o & (z > 1.98) & (ny < .85) & cokgen([(.555, .955), (.58, 1.022), (.72, 1.042), (.98, 1.05), (.98, .96), (.84, .905), (.72, .885), (.575, .883)], ax, y), '#23282e'); boya(far & (y > .975) & (np.abs((ax * 14) % 1 - .5) < .3), '#464e56'); boya(far & (y < .935) & (np.hypot((ax * 16) % 1 - .5, (y - .912) * 16) < .32), '#7b858e')
boya(far & (cizgi([(.575, .955), (.80, .958)], ax, y, .013) | cizgi([(.80, .905), (.81, .96), (.90, 1.035)], ax, y, .016)), '#f4f8fb'); a.lamba(far, '#dfe5ea')
boya(o & (z > 2.0) & (ax < .285) & (y > .562) & (y < .745), '#141518'); boya(o & (z > 1.9) & (ax < .36) & (y > .43) & (y < .558), SI); boya(o & (z > 1.9) & cokgen([(.50, .67), (.85, .67), (.85, .49), (.62, .49), (.50, .60)], ax, y), SI); boya(o & (z > 1.9) & cizgi([(.84, .618), (.52, .618), (.62, .505), (.84, .505)], ax, y, .014), KR); boya(y < .385, GR)
# yan: krom kapı kolu ve alt çıta
for u, v in ((.055, 1.112), (-1.0625, 1.144)): boya((ax > .8) & (np.abs(z - u) < .1) & (np.abs(y - v) < .02), KR)
boya((ax > .8) & cizgi([(.80, .515), (-.85, .537)], z, y, .015), KR)
# arka: uzun stoplar, yazı, plaka, krom çıta, gri difüzör
r = kk & (z < -1.93); YK = [.84, 1.05, 1.25, 1.35, 1.45, 1.55, 1.65]; kose = np.where(np.abs(nx) > np.abs(nz), z - np.interp(y, YK, [-2.27, -2.27, -2.28, -2.285, -2.20, -2.075, -2.005]), ax - np.interp(y, YK, [.83, .83, .785, .70, .665, .65, .63]))  # arka köşe boyunca açılım: eksi arkaya, artı yana
ST = [(-.05, 1.67), (.03, 1.67), (.04, 1.42), (.055, 1.30), (.14, 1.18), (.155, 1.0), (.16, .86), (-.13, .835), (-.105, .92), (-.125, 1.10), (-.115, 1.19), (-.05, 1.28), (-.035, 1.42), (-.05, 1.67)]
st = boya(r & (ax > .55) & cokgen(ST[:-1], kose, y), '#8c0d14'); led = st & (kose > -.12) & (kose < -.035) & (y < 1.17); boya(led, '#4a060b'); boya(led & (np.abs((y * 42) % 1 - .5) < .28), '#b3141d')
boya(st & cizgi([(-.002, 1.65), (.003, 1.42), (.012, 1.29), (.065, 1.17), (.075, 1.05)], kose, y, .017), '#e2222c'); boya(st & (kose > .035) & (kose < .145) & (y > .885) & (y < 1.0), '#c9171f'); boya(st & (kose > -.03) & (kose < .03) & (y > .885) & (y < 1.0), '#21060a')
boya(st & (kose > -.10) & (np.abs(y - 1.025) < .009), '#c3c7cb'); boya(st & cizgi(ST, kose, y, .005), '#3a0508'); a.lamba(st, '#b3121c')
for u in (-.255, -.127, .005, .13, .255): boya(r & (np.abs(x - u) < .016) & (np.abs(y - 1.209) < .012), KR)
boya(r & (z < -2.1) & (ax < .27) & (y > .97) & (y < 1.14), '#141518'); boya(r & (ax < .84) & (y > .662) & (y < .702), KR); boya(r & (ax > .55) & (ax < .82) & (y > .638) & (y < .66), '#b3121c'); boya(r & (ax < .74) & (y > .432) & (y < .518), '#a5a4a2'); boya(r & (y < .43), GR)
boya((ax > 1.0) & (y > 1.0) & (z > .3) & (nz < -.55), '#3c444c')
a.bitir(cikti + '/xc90', dict(f=2.4765, r=-2.4765, y0=.4, h=1.84, W=1.95, zA=.95, zB=.1, zC=-1.9, zD=-2.2, belt=1.23, hIn=1.76, hood=1.2, tail=1.24), .28, .268, kol='#a3a7ac', cukur='#101113', plaka=(.654, 1.056))
