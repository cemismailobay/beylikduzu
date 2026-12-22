# Porsche 911 Carrera (991): kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/p911_doku.py -- <dusuk.glb> <assets/cars>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); a = Araba(glb, 4.491, [(1.22, .35), (-1.22, .35)], .35, '#f1f2f1')
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; yan = lambda *p: [((1030 - u) / 400, .665 + (390 - v) / 400) for u, v in p]; SI, GR, KR = '#08090a', '#17181a', '#c9cdd1'
# yan camlar, siyah çerçeve
yan_ = lambda X: (np.abs(X[..., 0]) > .35) & (np.abs(X[..., 0]) < .84) & (X[..., 1] > .8); a.hat((2, 1), yan((818, 302), (880, 262), (915, 236), (985, 189), (1036, 169), (1100, 164), (1252, 177), (1350, 197), (1460, 233), (1493, 255), (1456, 265), (1230, 287), (1000, 299)), yan_, SI, esik=.25)
for p in (yan((905, 250), (985, 195), (1038, 175), (1100, 170), (1250, 183), (1226, 283), (1000, 295), (850, 299)), yan((1261, 184), (1350, 203), (1456, 238), (1452, 261), (1236, 283))): a.hat((2, 1), p, yan_, cam=2, esik=.25)
oc = lambda X: (X[..., 2] > .1) & (X[..., 2] < .85); ac = lambda X: (X[..., 2] < -.8) & (X[..., 2] > -1.62); a.hat((0, 1), [(-.01, .912), (.695, .912), (.552, 1.268), (-.01, 1.268)], oc, SI, ayna=True, esik=.15); a.hat((0, 1), [(-.01, .938), (.665, .938), (.548, 1.236), (-.01, 1.236)], oc, cam=0, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.030), (.455, 1.030), (.515, 1.262), (-.01, 1.262)], ac, SI, ayna=True); a.hat((0, 1), [(-.01, 1.052), (.428, 1.052), (.495, 1.236), (-.01, 1.236)], ac, cam=1, ayna=True)
a.hat((0, 2), [(-.01, .34), (.515, .34), (.515, -.90), (-.01, -.90)], lambda X: X[..., 1] > 1.236, SI, ayna=True, esik=.5)
c = a.cen; ek = (a.cam < 0) & (a.tw == 0) & (c[:, 2] > .15) & (c[:, 2] < .74) & (c[:, 1] > .94) & (c[:, 1] < 1.24) & (np.abs(c[:, 0]) < np.interp(c[:, 1], [.925, 1.25], [.68, .555]) - .02) & (np.abs(c[:, 1] - np.interp(c[:, 2], [.2, .74], [1.265, .93])) < .07); print('on camda kalan', ek.sum(), a.N[ek].round(2).tolist()[:8]); a.cam[ek & (a.N[:, 1] > 0)] = 0; a.kes |= ek & (a.N[:, 1] <= 0)  # ön camda boyası karışan üçgenler ve camın iç yüzü
boya((z > .70) & (z < .82) & (y > .925) & (y < .975) & (ax < .5), GR)
# motor kapağı ızgarası: gümüş kanat, siyah aralık
mk = (z < -1.5) & (z > -1.88) & (ax < .425) & (y > .925) & (y < 1.045); boya(mk & (ny < .62), '#0c0d0f')
# ön: oval farlar, arma, gündüz farı, hava girişleri, dudak
o = kk & (z > 1.5)  # farlar ayrı dokuda: tools/arac/lamba/p911.mjs
ar_ = np.hypot(x / .021, (y - .60) / .017); boya(o & (ar_ < 1), '#c79a35'); boya(o & (ar_ < .45), '#7a1a1c')
for p in ([(.35, .467), (.82, .467), (.80, .30), (.74, .283), (.41, .283)], [(-.01, .42), (.29, .42), (.32, .287), (-.01, .287)]): a.hat((0, 1), p, lambda X: X[..., 2] > 1.6, ayna=True, esik=.05)
boya(o & cokgen([(.44, .487), (.50, .507), (.70, .532), (.82, .505), (.82, .476), (.48, .47)], ax, y), '#4a5259'); boya(o & cizgi([(.47, .48), (.70, .487), (.81, .486)], ax, y, .007), '#f2f6f9')
boya(o & cokgen([(.35, .467), (.82, .467), (.80, .30), (.74, .283), (.41, .283)], ax, y), SI); boya(o & cokgen([(-.01, .42), (.29, .42), (.32, .287), (-.01, .287)], ax, y), GR); boya(o & (y < .245) & (ax < .52), GR); boya(y < .185, GR)
# yan: arka teker önündeki koyu taş koruyucu, aynanın altı
a.hat((2, 1), yan((1398, 384), (1366, 380), (1328, 468), (1302, 560), (1354, 563), (1358, 500), (1372, 436)), lambda X: np.abs(X[..., 0]) > .6); boya((ax > .6) & cokgen(yan((1398, 384), (1366, 380), (1328, 468), (1302, 560), (1354, 563), (1358, 500), (1372, 436)), z, y), '#2b2d30')
ay = (ax > .86) & (y > .86) & (z > .1) & (z < .55); boya(ay & (y < .925), GR); boya(ay & (nz < -.5), '#3c444c')
# arka: ince stoplar, yazı, plaka, reflektör, siyah alt parça, oval egzozlar
r = kk & (z < -1.68); st = boya(r & (ny < .9) & cokgen([(.405, .826), (.60, .832), (.80, .815), (1.0, .785), (1.0, .768), (.80, .744), (.50, .734), (.435, .74)], ax, y), '#8c0f18')
boya(st & cizgi([(.42, .815), (.60, .82), (.86, .797)], ax, y, .006), '#e8303a'); boya(st & (y > .764) & (y < .782) & (ax > .45) & (ax < .86), '#e2b3b6'); boya(st & (ax < .56) & (np.abs((ax * 45) % 1 - .5) < .28) & (y > .79) & (y < .812), '#d8232d'); a.lamba(st, '#b3121c')
# arka yazı ayrı dokuda: tools/arac/lamba/p911.mjs
boya(r & (z < -1.9) & (ax < .17) & (y > .43) & (y < .595), '#141518'); boya(r & (ax > .54) & (ax < .75) & (np.abs(y - .455) < .014), '#b3121c'); boya(r & (y < .302) & (ax < .62), GR); boya(r & (y < .215), GR)
e = np.hypot((ax - .475) / .115, (y - .27) / .064); boya(r & (z < -1.8) & (e < 1), KR); boya(r & (z < -1.8) & (e < .8), '#050506')
a.bitir(cikti + '/p911', dict(f=2.2455, r=-2.2455, y0=.18, h=1.315, W=1.8, zA=.56, zB=.12, zC=-.80, zD=-1.48, belt=.865, hIn=1.25, hood=.92, tail=.9), .272, .27, kol='#b5b9bd', cukur='#2a2c2f', plaka=(.36, .51))
