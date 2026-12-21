# Mercedes CLA (yeni): kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renk modelin kendi hatlarından (ölçekli yan/ön/arka görünümden okunan bölgeler) boyanır.
# blender -b --factory-startup -P tools/arac/cla_doku.py -- <dusuk.glb> <assets/cars>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); P, NL, UV, N, kab = yukle(glb, 4.688); KON, TID = konum(P, UV); cen = P.mean(1); ka = TID >= 0
x, y, z = np.moveaxis(KON, 2, 0); ax = np.abs(x); nx, ny, nz = np.moveaxis(N[TID], 2, 0); yan = lambda *p: [((980 - a) / 400, .729 + (310 - b) / 400) for a, b in p]  # 400 piksel = 1 m
# --- tekerler (gövdeye bitişik): dingil çevresindeki silindir
AKS = [(1.4175, .3415), (-1.35, .3415)]; tw = np.zeros(len(P), int)
for i, (az, ay) in enumerate(AKS): tw[(np.hypot(P[..., 2] - az, P[..., 1] - ay).max(1) < .354) & (np.abs(P[..., 0]).min(1) > .6)] = i + 1
kk = ka & (tw[TID] == 0); BOYA = hx('#a9adb2'); C = np.tile(BOYA, (R, R, 1)); mask = kk.astype(float)
def boya(s, r): C[s] = hx(r) if isinstance(r, str) else r; mask[s] = 0
def yildiz(s, u, v, r, zemin):
    d = np.hypot(u, v) / r; boya(s & (d < 1), zemin); a = np.arctan2(v, u); k = d > .86
    for t in (90, 210, 330): q = a - np.radians(t); k |= (np.cos(q) > 0) & (np.abs(np.sin(q)) * d < .17 * (1 - d) + .015)
    boya(s & (d < 1) & k, '#d5d9dd')
# --- camlar ve çerçeveleri
ONC, ARKAC, UST = 1.012, 1.112, 1.415; ssag = (ax > .4) & (np.abs(nx) > .35)
boya(kk & ssag & cokgen(yan((690, 212), (722, 162), (828, 103), (940, 68), (1060, 61), (1250, 75), (1352, 99), (1427, 137), (1492, 188)), z, y), '#0b0c0e')
boya(kk & ssag & (y > 1.018) & (y < 1.032) & (z < .62) & (z > -1.3), '#c9cdd1')  # cam altı krom çıta
YC = [yan((736, 184), (738, 160), (830, 106), (940, 72), (1062, 65), (1038, 186)), yan((1118, 66), (1250, 80), (1350, 105), (1342, 182), (1108, 184)), yan((1356, 107), (1420, 140), (1478, 183), (1347, 182))]
def yuz(f, e=.5): return ornek(f.astype(float), UV).mean(1) > e
gen = lambda y0, x0, y1, x1: x0 + (x1 - x0) * np.clip((y - y0) / (y1 - y0), 0, 1)
onb = kk & (z > .1) & (z < 1.12) & (y > ONC - .004) & (y < UST) & (ax < gen(1.0, .715, UST, .52)) & (nz > .2) & (ny > .2); arb = kk & (z < -.6) & (z > -1.8) & (y > ARKAC) & (y < UST) & (ax < gen(ARKAC, .562, UST, .505)) & (ny > .2)
boya(onb | arb, '#0b0c0e'); cam = np.full(len(P), -1)
cam[yuz(onb)] = 0; cam[yuz(arb)] = 1; yc = yuz(kk & ssag & np.logical_or.reduce([cokgen(p, z, y) for p in YC])); cam[yc & (cen[:, 0] > 0)] = 2; cam[yc & (cen[:, 0] < 0)] = 3
# --- ön: ızgara (elmas desen, orta çıta, yıldız), farlar, hava girişleri, plaka
o = kk & (z > 1.5); iz = o & (z > 2.0) & (nz > .1) & cokgen([(-.01, .689), (.45, .672), (.505, .56), (.445, .474), (.275, .434), (-.01, .43)], ax, y); boya(iz, '#0c0d0f')
u, v = (x + y) / .034, (x - y) / .034; boya(iz & (np.hypot(u - np.round(u), v - np.round(v)) < .2), '#c4c8cc'); boya(iz & (np.abs(y - .567) < .017) & (ax > .1), '#c4c8cc')
yildiz(o & (z > 2.05) & (nz > .1), x + .002, y - .56, .108, '#0c0d0f')
FAR = yan((78, 330), (165, 303), (272, 291), (272, 303), (215, 345), (172, 364), (88, 364)); f = o & (ax > .47) & (ny < .8) & cokgen(FAR, z, y); boya(f, '#15171b')
boya(f & ~cokgen([(a, b - .022) for a, b in FAR], z, y) & (y > .67), '#eef3f8')
for q in (.63, .73): d = np.hypot(ax - q, y - .665); boya(f & (d < .034), '#8d949c'); boya(f & (d < .022), '#e8eef4')
boya(o & (ax > .42) & cokgen(yan((62, 424), (178, 427), (204, 480), (120, 482), (62, 470)), z, y) & (ny < .75), '#0c0d0f')
boya(o & (z > 1.95) & (ax < .4) & (y < .4) & (y > .22) & (nz > -.2), '#0c0d0f'); boya(kk & (y < .2), '#111214')
# --- arka: stoplar, yıldız, plaka yuvası, difüzör, egzoz
r = kk & (z < -1.7); st = r & (z < -1.84) & (ny < .85) & cokgen([(.31, .845), (.40, .905), (.62, .938), (.80, .93), (.95, .905), (.95, .85), (.86, .835), (.70, .805), (.44, .79), (.34, .80)], ax, y); boya(st, '#7d0c13')
boya(st & cokgen([(.36, .84), (.42, .885), (.62, .915), (.88, .905), (.88, .885), (.62, .888), (.45, .86), (.42, .815), (.70, .82), (.70, .808), (.39, .8)], ax, y), '#e0202a')
yildiz(r & (z < -2.05), x, y - .884, .055, '#6d7075'); boya(r & (z < -2.0) & (ax < .285) & (y > .49) & (y < .63), '#1a1c1f')
boya(r & (y < .4) & (ax < .3), '#101113'); boya(r & (y < .29), '#101113'); dx, dy = np.abs(ax - .5), np.abs(y - .362); e = r & (z < -1.95); boya(e & (dx < .165) & (dy < .05), '#c4c8cc'); boya(e & (dx < .13) & (dy < .03), '#08090a')
ay_ = kk & (ax > .92) & (y > .85) & (z > .3); boya(ay_ & (y < .975), '#101113'); boya(ay_ & (nz < -.55), '#3c444c')
for az, ay in AKS: boya(kk & (np.hypot(z - az, y - ay) < .392), '#0b0b0c')  # davlumbaz içi
# --- teker: jant kenarı JK, kollar öne çıkan yüz; geometri gerçek orana çekilir
JK, JY, TR = .272, .247, .341
for i, (az, ay) in enumerate(AKS):
    s = ka & (tw[TID] == i + 1); d = np.hypot(z - az, y - ay); dis = np.percentile(ax[s], 99); k = np.clip((ax - (dis - .062)) / .015, 0, 1)[..., None]; C[s] = (k * hx('#b9bdc2') + (1 - k) * hx('#17181a'))[s]; C[s & (d >= JK)] = hx('#141415'); C[s & (d < .03)] = hx('#1a1b1d')
g = gorunur(P, N, tw == 0); g |= (tw == 0) & np.logical_or.reduce([(np.hypot(cen[:, 2] - a, cen[:, 1] - b) < .42) & (np.abs(cen[:, 0]) > .55) for a, b in AKS]); kal = g & (tw == 0); bo = ornek(mask, UV).mean(1); ort = lin(ornek(C, UV)).mean(1)
det = kal & (cam < 0) & (bo < .02); boy = kal & (cam < 0) & ~det; ort[det & yuz(f, .6)] = lin(np.array([.87, .9, .92])); ort[det & yuz(st, .6)] = lin(np.array([.7, .07, .11]))
parca = [('paint', P[boy], NL[boy], UV[boy], None), ('detail', P[det], NL[det], UV[det], ort[det])] + [('g%d' % i, P[(cam == i) & g], NL[(cam == i) & g], None, None) for i in range(4)]
t = (tw == 1) & (cen[:, 0] > 0); q = P[t].copy(); mer = np.array([(q[..., 0].min() + q[..., 0].max()) / 2, AKS[0][1], AKS[0][0]]); q -= mer; rr = np.hypot(q[..., 1], q[..., 2]); q[..., 1:] *= np.where(rr < JK, JY / JK, (JY + (rr - JK) * (TR - JY) / (TR - JK)) / np.maximum(rr, 1e-6))[..., None]
al = ~((q[..., 0].mean(1) < -.02) & (N[t][:, 0] < -.5)); dn = np.array([-1, 1, -1]); q, n = q[al], NL[t][al]; parca.append(('wheel', np.vstack([q, q * dn]), np.vstack([n, n * dn]), np.vstack([UV[t][al]] * 2), np.vstack([ort[t][al]] * 2)))
print('teker', [int((tw == i).sum()) for i in (1, 2)], 'boya', boy.sum(), 'detay', det.sum(), 'cam', [int(((cam == i) & g).sum()) for i in range(4)], 'atilan', int((~g & (tw == 0)).sum()), 'dokuRenk', lin(BOYA).round(5), 'tekerX', mer[0].round(3), 'genislik', np.ptp(q[..., 0]).round(3))
pz = lambda lo, hi, k: float(k(P[boy | det][(np.abs(P[boy | det][..., 0]) < .3) & (P[boy | det][..., 1] > lo) & (P[boy | det][..., 1] < hi)][:, 2]))
# iç mekân eski CLA'nın Blender iç mekânı (cla_ic.glb): ölçüleri onunkiler, 5 cm yukarıda (yeni kasa gerçek yükseklikte)
bin_yaz(cikti + '/cla2.bin', parca, dict(f=2.344, r=-2.344, y0=.18, h=1.401, W=1.81, wR=TR, wf=AKS[0][0], wr=AKS[1][0], zA=1.007, zB=.139, zC=-.152, zD=-1.809, belt=.958, hIn=1.307, hood=.98, tail=1.09), dict(f=[.36, round(pz(.28, .45, np.max), 3)], r=[.559, round(pz(.5, .62, np.min), 3)]))
doku_yaz(cikti + '/cla2_renk', np.dstack([C, 1 - .5 * mask]), 92); doku_yaz(cikti + '/cla2_kabart', np.dstack([kab, np.ones((R, R))]), 90)
