# BMW M3 (E92): kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN (eğri böbrek çubukları hariç: düzgünü eklendi); renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/m3_doku.py -- <dusuk.glb> <assets/cars>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); a = Araba(glb, 4.615, [(1.42, .325), (-1.2875, .325)], .325, '#f1f2f1', hazirla=lambda a: setattr(a, 'tx0', .62))
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; yan = lambda *p: [((1030 - u) / 400, .67 + (390 - v) / 400) for u, v in p]; SI, GR = '#08090a', '#111214'
def bmw(b, u, v, r, q=1):
    d = np.hypot(u, v / q); boya(b & (d < r), '#c9cdd1'); boya(b & (d < r * .93), '#0c0d0f'); boya(b & (d < r * .62), '#eef1f4'); boya(b & (d < r * .62) & (u * v < 0), '#1c69d4')
# yan camlar ve siyah çerçeve
yan_ = lambda X: (np.abs(X[..., 0]) > .35) & (np.abs(X[..., 0]) < .82) & (X[..., 1] > .8); a.hat((2, 1), yan((752, 316), (862, 247), (940, 198), (1060, 162), (1175, 153), (1270, 156), (1375, 166), (1475, 200), (1521, 228), (1521, 252), (1486, 284), (1235, 294), (1000, 307)), yan_, SI, esik=.25)
for p in (yan((866, 251), (940, 204), (1060, 168), (1175, 159), (1249, 161), (1218, 290), (900, 304)), yan((1269, 163), (1370, 171), (1470, 206), (1511, 229), (1510, 252), (1480, 279), (1241, 289))): a.hat((2, 1), p, yan_, cam=2, esik=.25)
# ön ve arka cam üstten çizimden: tavan orada neredeyse düz, önden (y) çizilen sınır yırtık çıkıyordu
oc = lambda X: (X[..., 2] > .05) & (X[..., 2] < .95) & (X[..., 1] > .88); ac = lambda X: (X[..., 2] < -.95) & (X[..., 2] > -1.85) & (X[..., 1] > .96)
for p, sc, r, cm in (([(-.01, .2025), (.20, .1925), (.45, .16), (.5525, .13), (.60, .30), (.65, .475), (.70, .68), (.715, .74), (.60, .80), (.45, .85), (.20, .88), (-.01, .885)], oc, SI, None), ([(-.01, .225), (.20, .215), (.44, .185), (.53, .16), (.58, .31), (.63, .475), (.675, .66), (.66, .685), (.58, .735), (.44, .785), (.20, .815), (-.01, .82)], oc, None, 0),
    ([(-.01, -1.0375), (.30, -1.0325), (.45, -1.0225), (.54, -1.01), (.5525, -1.075), (.575, -1.30), (.60, -1.475), (.615, -1.575), (.60, -1.6575), (.45, -1.725), (.30, -1.7575), (-.01, -1.775)], ac, SI, None), ([(-.01, -1.06), (.30, -1.055), (.45, -1.045), (.52, -1.035), (.532, -1.09), (.555, -1.30), (.58, -1.475), (.593, -1.575), (.58, -1.638), (.44, -1.70), (.30, -1.732), (-.01, -1.75)], ac, None, 1)): a.hat((0, 2), p, sc, r, cm, True, .2)
boya((z > .76) & (z < .90) & (y > .905) & (y < .97) & (ax < .55), GR)
# ön: böbrekler, amblem, angel eye farlar, hava girişleri, karbon dudak
on_ = lambda X: X[..., 2] > 1.75; o = kk & (z > 1.6); B = [(.045, .625), (.07, .64), (.30, .642), (.335, .622), (.312, .53), (.25, .478), (.10, .478), (.055, .52)]
for p in (B, [(-.01, .29), (.35, .29), (.39, .21), (.31, .145), (-.01, .127)], [(.40, .312), (.745, .305), (.79, .195), (.45, .205)]): a.hat((0, 1), p, on_, ayna=True, esik=.05)
a.hat((2, 1), yan((613, 387), (722, 376), (719, 410), (638, 420)), lambda X: np.abs(X[..., 0]) > .6)
A = np.abs(a.cen[:, 0]); yk = (a.cen[:, 2] > 1.8) & (a.cen[:, 1] > .44) & (a.cen[:, 1] < .68) & (a.N[:, 2] > .3) & (a.tw == 0); sinir = yk & ~cokgen(B, A, a.cen[:, 1]) & (A < .42); zf = np.polyfit(A[sinir] ** 2, a.cen[sinir, 2], 1); zq = lambda u: float(np.polyval(zf, u * u)); print('bobrek z', zq(0), zq(.33))
a.kes |= (a.cen[:, 2] > 1.85) & cokgen(B, A, a.cen[:, 1]); boya(o & (z > 1.85) & cokgen(B, ax, y), SI)
for k in (-1, 1):
    C = [(k * u, v) for u, v in B][::k]; m = (k * .19, .56, zq(.19) - .055); a.parca([(m, (*q, zq(abs(q[0])) - .055), (*p, zq(abs(p[0])) - .055)) for p, q in zip(C, C[1:] + C[:1])], '#050506')
    for p, q in zip(C, C[1:] + C[:1]): zz = zq((abs(p[0]) + abs(q[0])) / 2); a.parca(serit(p, q, .03, .014, zz - .05, zz + .012), '#0d0e10')
    for u in np.arange(.075, .32, .024): a.parca(serit((k * u, np.interp(u, [.055, .10, .25, .312, .335], [.52, .478, .478, .53, .622])), (k * u, np.interp(u, [.045, .07, .30, .335], [.625, .64, .642, .622])), .013, .006, zq(u) - .05, zq(u) - .012), '#26282c')
bmw(o & (z > 1.8) & (ny > .1), x, y - .678, .036, .7)
far = boya(o & (z > 1.72) & (ny < .85) & cokgen([(.425, .505), (.475, .60), (.60, .642), (.95, .655), (.95, .60), (.80, .52), (.66, .478)], ax, y), '#1b1f24')
for u, v, q in ((.565, .562, .046), (.70, .572, .054)): d = np.hypot(ax - u, (y - v) * 1.05); boya(far & (d < q), '#eef3f8'); boya(far & (d < q - .011), '#30363d'); boya(far & (d < q * .42), '#59626b')
boya(far & cizgi([(.47, .59), (.60, .63), (.86, .642)], ax, y, .005), '#8d969e'); a.lamba(far, '#dfe5ea')
boya(o & (z > 1.8) & cokgen([(-.01, .29), (.35, .29), (.39, .21), (.31, .145), (-.01, .127)], ax, y), SI); boya(o & cokgen([(.40, .312), (.745, .305), (.79, .195), (.45, .205)], ax, y), SI); boya(y < .127, GR)
# yan solungaç, etek, ayna
boya((ax > .6) & cokgen(yan((613, 387), (722, 376), (719, 410), (638, 420)), z, y), SI); boya((ax > .6) & cizgi(yan((648, 405), (715, 396)), z, y, .006), '#b9bec3'); boya((ax > .82) & (y > .86) & (z > .2) & (z < .65), SI); boya((ax > .82) & (y > .86) & (z > .2) & (z < .65) & (nz < -.5), '#3c444c')
# arka: stoplar, amblem, plaka, spoyler, difüzör, dört egzoz
r = kk & (z < -1.75); st = boya(r & (z < -1.865) & (ny < .85) & cokgen([(.355, .80), (.37, .872), (.60, .886), (.98, .872), (.98, .725), (.80, .70), (.50, .702), (.375, .72)], ax, y), '#9b1018')
boya(st & (cizgi([(.39, .855), (.60, .866), (.90, .852)], ax, y, .008) | cizgi([(.585, .78), (.62, .75), (.90, .765)], ax, y, .014)), '#f0303a'); boya(st & (ax > .60) & (y > .795) & (y < .845) & (np.abs((ax * 40) % 1 - .5) < .3) & (np.abs((y * 60) % 1 - .5) < .3), '#d8232d'); boya(st & (ax > .60) & (ax < .86) & (y > .712) & (y < .73), '#c3c7cb'); boya(st & (np.abs(ax - .555) < .004), '#2a0508'); a.lamba(st, '#b3121c')
bmw(r & (z < -2.0) & (nz < -.1), -x, y - .888, .034); boya(r & (z < -2.0) & (ax < .165) & (y > .66) & (y < .813), '#141518')
for u, c in ((-.215, '#5fb3e6'), (-.228, '#1b3f8b'), (-.241, '#d0202c')): boya(r & (z < -2.0) & (np.abs(x - u) < .0065) & (np.abs(y - .845) < .011), c)
boya(r & (z < -2.05) & (y > .945), SI); boya(r & (z < -1.9) & (ax < .345) & (y > .33) & (y < .385), SI); boya(r & (y < .29) & (ax < .70), GR); boya(r & (ax > .40) & (ax < .67) & (y < .37), GR)
for u in (.2425, .35): d = np.hypot(ax - u, y - .23); boya(r & (z < -1.9) & (d < .062), '#8f959b'); boya(r & (z < -1.9) & (d < .042), '#050506')
boya(y < .135, GR)
a.bitir(cikti + '/m3', dict(f=2.3075, r=-2.3075, y0=.15, h=1.33, W=1.84, zA=.62, zB=.14, zC=-.97, zD=-1.7, belt=.87, hIn=1.27, hood=.9, tail=.95), .25, .25, kol='#8a8784', cukur='#141517', plaka=(.40, .737), cember='#d3d7da', derin=.125)
