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
o = kk & (z > 1.6); IZ = [(-.01, 1.012), (.42, 1.012), (.462, .985), (.458, .84), (.42, .795), (.25, .772), (-.01, .766)]; iz = boya(o & (z > 2.15) & cokgen(IZ, ax, y), '#0d0e10'); boya(iz & (nz > .15) & (np.abs((ax * 23) % 1 - .5) < .27), '#aeb3b8'); boya(o & (z > 2.2) & cizgi(IZ, ax, y, .013), '#d5d9dd')
em = o & (z > 2.25) & (nz > .1); d = np.hypot(x - .02, y - .889); boya(em & (d < .086), '#d5d9dd'); boya(em & (d < .06), '#15171a'); boya(em & (np.abs(y - .889) < .011) & (np.abs(x - .02) < .05), '#c9cdd1')
far = boya(o & (z > 1.98) & (ny < .85) & cokgen([(.555, .955), (.58, 1.022), (.72, 1.042), (.98, 1.05), (.98, .96), (.84, .905), (.72, .885), (.575, .883)], ax, y), '#23282e'); boya(far & (y > .975) & (np.abs((ax * 14) % 1 - .5) < .3), '#8d969e'); boya(far & (y < .935) & (np.hypot((ax * 16) % 1 - .5, (y - .912) * 16) < .32), '#aab3bb')
boya(far & (cizgi([(.575, .955), (.80, .958)], ax, y, .013) | cizgi([(.80, .905), (.81, .96), (.90, 1.035)], ax, y, .016)), '#f4f8fb'); a.lamba(far, '#dfe5ea')
boya(o & (z > 2.0) & (ax < .285) & (y > .562) & (y < .745), '#141518'); boya(o & (z > 1.9) & (ax < .36) & (y > .43) & (y < .558), SI); boya(o & (z > 1.9) & cokgen([(.50, .67), (.85, .67), (.85, .49), (.62, .49), (.50, .60)], ax, y), SI); boya(o & (z > 1.9) & cizgi([(.84, .618), (.52, .618), (.62, .505), (.84, .505)], ax, y, .014), KR); boya(y < .385, GR)
# yan: krom kapı kolu ve alt çıta
for u, v in ((.055, 1.112), (-1.0625, 1.144)): boya((ax > .8) & (np.abs(z - u) < .1) & (np.abs(y - v) < .02), KR)
boya((ax > .8) & cizgi([(.80, .515), (-.85, .537)], z, y, .015), KR)
# arka: uzun stoplar, yazı, plaka, krom çıta, gri difüzör
r = kk & (z < -1.93); st = boya(r & ((ax < .8) & (nz < -.15) | (z < -2.13 - .9 * np.maximum(0, y - 1.1))) & cokgen([(.625, 1.645), (.665, 1.645), (.76, 1.42), (1.0, 1.36), (1.0, .86), (.745, .84), (.72, 1.08), (.755, 1.18), (.70, 1.28), (.65, 1.42)], ax, y), '#7d0c13')
boya(st & cizgi([(.65, 1.62), (.705, 1.36), (.79, 1.20), (.775, 1.06), (.785, .87)], ax, y, .013), '#e8202b'); boya(st & (y > 1.0) & (y < 1.02), '#b9bec3'); boya(st & (y < .99) & (ax > .83), '#c2141e'); a.lamba(st, '#b3121c')
for u in (-.255, -.127, .005, .13, .255): boya(r & (np.abs(x - u) < .016) & (np.abs(y - 1.209) < .012), KR)
boya(r & (z < -2.1) & (ax < .27) & (y > .97) & (y < 1.14), '#141518'); boya(r & (ax < .84) & (y > .662) & (y < .702), KR); boya(r & (ax > .55) & (ax < .82) & (y > .638) & (y < .66), '#b3121c'); boya(r & (ax < .74) & (y > .432) & (y < .518), '#a5a4a2'); boya(r & (y < .43), GR)
boya((ax > 1.0) & (y > 1.0) & (z > .3) & (nz < -.55), '#3c444c')
a.bitir(cikti + '/xc90', dict(f=2.4765, r=-2.4765, y0=.4, h=1.84, W=1.95, zA=.95, zB=.1, zC=-1.9, zD=-2.2, belt=1.23, hIn=1.76, hood=1.2, tail=1.24), .28, .268, kol='#a3a7ac', cukur='#101113', plaka=(.654, 1.056))
