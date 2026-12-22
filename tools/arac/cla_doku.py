# Mercedes CLA: kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renk modelin kendi hatlarından (ölçekli yan/ön/arka görünümden okunan bölgeler) boyanır. Renkler kullanıcının attığı CLA 200 fotoğraflarından.
# blender -b --factory-startup -P tools/arac/cla_doku.py -- <dusuk.glb> <assets/cars>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); P, NL, UV, N, kab = yukle(glb, 4.688); KON, TID = konum(P, UV); cen = P.mean(1); ka = TID >= 0
x, y, z = np.moveaxis(KON, 2, 0); ax = np.abs(x); nx, ny, nz = np.moveaxis(N[TID], 2, 0); yan = lambda *p: [((980 - a) / 400, .729 + (310 - b) / 400) for a, b in p]  # 400 piksel = 1 m
# --- tekerler (gövdeye bitişik): dingil çevresindeki silindir
AKS = [(1.4175, .3415), (-1.35, .3415)]; tw = np.zeros(len(P), int)
for i, (az, ay) in enumerate(AKS): tw[(np.hypot(P[..., 2] - az, P[..., 1] - ay).max(1) < .354) & (np.abs(P[..., 0]).min(1) > .6)] = i + 1
kk = ka & (tw[TID] == 0); BOYA = hx('#f1f2f1'); C = np.tile(BOYA, (R, R, 1)); mask = kk.astype(float)
def boya(s, r): C[s] = hx(r) if isinstance(r, str) else r; mask[s] = 0
def yildiz(s, u, v, r, zemin):
    d = np.hypot(u, v) / r; boya(s & (d < 1), zemin); a = np.arctan2(v, u); k = d > .86
    for t in (90, 210, 330): q = a - np.radians(t); k |= (np.cos(q) > 0) & (np.abs(np.sin(q)) * d < .17 * (1 - d) + .015)
    boya(s & (d < 1) & k, '#d5d9dd')
# --- camlar ve çerçeveleri
ONC, ARKAC, UST = 1.012, 1.112, 1.415; ssag = (ax > .4) & (np.abs(nx) > .35)
boya(kk & ssag & cokgen(yan((690, 212), (722, 162), (828, 103), (940, 68), (1060, 61), (1250, 75), (1352, 99), (1427, 137), (1492, 188)), z, y), '#0b0c0e')
boya(kk & ssag & (y > 1.018) & (y < 1.032) & (z < .62) & (z > -1.3), '#c9cdd1')  # cam altı krom çıta
boya(kk & (ny > .5) & (y > 1.385) & (ax < .5) & (z < .4) & (z > -.95), '#08090a')  # panoramik cam tavan
for a, b in ((-.025, .884), (-1.02, .905)): boya(kk & (ax > .8) & (np.abs(z - a) < .1) & (np.abs(y - b) < .02), '#c9cdd1')  # kapı kolları
boya(kk & (ax > .8) & (y > .243) & (y < .256) & (z < 1.0) & (z > -.93), '#b4b8bc')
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
for q in (.63, .73): d = np.hypot(ax - q, y - .665); boya(f & (d < .032), '#4a5058'); boya(f & (d < .017), '#dfe7ee')
boya(o & (ax > .42) & cokgen(yan((62, 424), (178, 427), (204, 480), (120, 482), (62, 470)), z, y), '#0c0d0f')
yildiz(o & (ny > .3) & (np.abs(x) < .03), x, (y - .766) * 1.6, .024, '#1a1c1f')
boya(o & (z > 1.95) & (ax < .4) & (y < .4) & (y > .22) & (nz > -.2), '#0c0d0f'); boya(kk & (y < .2), '#111214')
# --- arka: stoplar, yıldız, plaka yuvası, difüzör, egzoz
r = kk & (z < -1.7); st = r & (z < -1.84) & (ny < .85) & cokgen([(.29, .90), (.62, .934), (.80, .928), (.95, .905), (.95, .85), (.82, .805), (.68, .795), (.56, .842), (.31, .872)], ax, y); boya(st, '#5c070d')
boya(st & cokgen([(.31, .893), (.62, .924), (.93, .898), (.93, .884), (.62, .905), (.33, .882)], ax, y), '#ff2a33'); boya(st & cokgen([(.60, .85), (.90, .872), (.88, .858), (.64, .832)], ax, y), '#e0202a'); boya(st & cokgen([(.64, .826), (.82, .838), (.80, .818), (.69, .806)], ax, y), '#c9ccd0'); boya(st & (np.abs(ax - .575) < .004), '#1a0305')
boya(r & (z < -1.95) & (ax > .45) & (ax < .70) & (np.abs(y - .607) < .012), '#b3121c')  # tampon reflektörleri
yildiz(r & (z < -2.05), x, y - .884, .055, '#6d7075'); boya(r & (z < -2.0) & (ax < .285) & (y > .49) & (y < .63), '#1a1c1f')
boya(r & (z < -1.85) & (y < np.interp(ax, [.3, .66, .9], [.475, .45, .30])), '#131416'); dx, dy = np.abs(ax - .5), np.abs(y - .362); e = r & (z < -1.95); boya(e & (dx < .165) & (dy < .05), '#c4c8cc'); boya(e & (dx < .13) & (dy < .03), '#08090a')
ay_ = kk & ((ax > .92) & (y > .85) | (ax > .885) & (y > .925) | (ax > .86) & (y > .955)) & (z > .3) & (z < .85); boya(ay_, '#0c0d0f'); boya(ay_ & (nz < -.55), '#3c444c')
for az, ay in AKS: r_ = np.hypot(z - az, y - ay); boya(kk & ((r_ < .392) | (r_ < .50) & (np.abs(nx) < .5) & (ax > .4) & ((z - az) * nz + (y - ay) * ny < -.6 * r_)), '#0b0b0c')  # davlumbaz içi
# --- teker: jant kenarı JK, kollar öne çıkan yüz; geometri gerçek orana çekilir
JK, JY, TR = .272, .247, .341
for i, (az, ay) in enumerate(AKS):
    s = ka & (tw[TID] == i + 1); d = np.hypot(z - az, y - ay); dis = np.percentile(ax[s], 99); k = np.clip((ax - (dis - .062)) / .015, 0, 1)[..., None]; C[s] = (k * hx('#1b1c1f') + (1 - k) * hx('#0c0c0d'))[s]; C[s & (d >= JK - .012)] = hx('#c3c7cb'); C[s & (d >= JK)] = hx('#141415'); C[s & (d < .028)] = hx('#8f959b')
g = gorunur(P, N, tw == 0); g |= (tw == 0) & np.logical_or.reduce([(np.hypot(cen[:, 2] - a, cen[:, 1] - b) < .42) & (np.abs(cen[:, 0]) > .55) for a, b in AKS]); kal = g & (tw == 0); bo = ornek(mask, UV).mean(1); ort = lin(ornek(C, UV)).mean(1)
det = kal & (cam < 0) & (bo < .02); boy = kal & (cam < 0) & ~det; ort[det & yuz(f, .6)] = lin(np.array([.87, .9, .92])); ort[det & yuz(st, .6)] = lin(np.array([.7, .07, .11]))
parca = [('paint', P[boy], NL[boy], UV[boy], None), ('detail', P[det], NL[det], UV[det], ort[det])] + [('g%d' % i, P[(cam == i) & g], NL[(cam == i) & g], None, None) for i in range(4)]
t = (tw == 1) & (cen[:, 0] > 0); q = P[t].copy(); mer = np.array([(q[..., 0].min() + q[..., 0].max()) / 2, AKS[0][1], AKS[0][0]]); q -= mer; rr = np.hypot(q[..., 1], q[..., 2]); q[..., 1:] *= np.where(rr < JK, JY / JK, (JY + (rr - JK) * (TR - JY) / (TR - JK)) / np.maximum(rr, 1e-6))[..., None]
al = ~((q[..., 0].mean(1) < -.02) & (N[t][:, 0] < -.5)); dn = np.array([-1, 1, -1]); q, n = q[al], NL[t][al]; parca.append(('wheel', np.vstack([q, q * dn]), np.vstack([n, n * dn]), np.vstack([UV[t][al]] * 2), np.vstack([ort[t][al]] * 2)))
print('teker', [int((tw == i).sum()) for i in (1, 2)], 'boya', boy.sum(), 'detay', det.sum(), 'cam', [int(((cam == i) & g).sum()) for i in range(4)], 'atilan', int((~g & (tw == 0)).sum()), 'dokuRenk', lin(BOYA).round(5), 'tekerX', mer[0].round(3), 'genislik', np.ptp(q[..., 0]).round(3))
pz = lambda lo, hi, k: float(k(P[boy | det][(np.abs(P[boy | det][..., 0]) < .3) & (P[boy | det][..., 1] > lo) & (P[boy | det][..., 1] < hi)][:, 2]))
# iç mekân eski CLA'nın Blender iç mekânı (cla_ic.glb): ölçüleri onunkiler, 5 cm yukarıda (yeni kasa gerçek yükseklikte)
bin_yaz(cikti + '/cla.bin', parca, dict(f=2.344, r=-2.344, y0=.18, h=1.401, W=1.81, wR=TR, wf=AKS[0][0], wr=AKS[1][0], zA=1.007, zB=.139, zC=-.152, zD=-1.809, belt=.958, hIn=1.307, hood=.98, tail=1.09), dict(f=[.36, round(pz(.28, .45, np.max), 3)], r=[.559, round(pz(.5, .62, np.min), 3)]))
doku_yaz(cikti + '/cla_renk', np.dstack([C, 1 - .5 * mask]), 92); doku_yaz(cikti + '/cla_kabart', np.dstack([kab, np.ones((R, R))]), 90)
