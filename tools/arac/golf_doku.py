# Volkswagen Golf R (Mk8): kullanıcının renksiz, düşük poligonlu GLB'si. Dış kasa AYNEN; renkler kullanıcının fotoğraflarından, bölgeler ölçekli çizimden (400 piksel = 1 m).
# blender -b --factory-startup -P tools/arac/golf_doku.py -- <dusuk.glb> <assets/cars>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); a = Araba(glb, 4.29, [(1.28, .325), (-1.4125, .325)], .325, '#d3d6d9')
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; yan = lambda *p: [((1030 - u) / 400, .775 + (390 - v) / 400) for u, v in p]; SI, GR, KR = '#08090b', '#131416', '#b4b9be'
a.kes |= (a.tw == 0) & (a.P[..., 1].min(1) < .1)  # modeldeki boşta iğne üçgenler
def vw(b, u, v, r):
    u, v = u / r, v / r; d = np.hypot(u, v); boya(b & (d < 1), '#c5cacf'); boya(b & (d < .9), '#101216'); boya(b & (d < .9) & (cizgi([(-.36, .80), (0, .10), (.36, .80)], u, v, .085) | cizgi([(-.80, .36), (-.42, -.72), (0, .02), (.42, -.72), (.80, .36)], u, v, .085)), '#d5dade')
# yan camlar, siyah çerçeve
yan_ = lambda X: (np.abs(X[..., 0]) > .4) & (np.abs(X[..., 0]) < .84) & (X[..., 1] > .9); a.hat((2, 1), yan((720, 319), (828, 242), (900, 195), (985, 161), (1090, 139), (1185, 136), (1345, 135), (1480, 144), (1522, 149), (1588, 243), (1576, 274), (1210, 290), (860, 310)), yan_, SI, esik=.25)
for p in (yan((826, 250), (935, 189), (1010, 163), (1095, 146), (1183, 143), (1139, 290), (800, 306)), yan((1232, 142), (1345, 143), (1484, 153), (1470, 273), (1212, 285)), yan((1493, 154), (1518, 158), (1582, 245), (1571, 270), (1475, 272))): a.hat((2, 1), p, yan_, cam=2, esik=.25)
oc = lambda X: (X[..., 2] > .1) & (X[..., 2] < 1.06); ac = lambda X: X[..., 2] < -1.6; a.hat((0, 1), [(-.01, 1.008), (.40, 1.010), (.60, 1.022), (.708, 1.045), (.557, 1.425), (-.01, 1.425)], oc, SI, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.032), (.40, 1.034), (.60, 1.046), (.684, 1.066), (.558, 1.390), (-.01, 1.390)], oc, cam=0, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.06), (.69, 1.06), (.605, 1.25), (.51, 1.38), (-.01, 1.38)], ac, SI, ayna=True, esik=.15); a.hat((0, 1), [(-.01, 1.085), (.66, 1.085), (.58, 1.25), (.485, 1.355), (-.01, 1.355)], ac, cam=1, ayna=True, esik=.25)
a.hat((0, 2), [(-.01, .36), (.545, .36), (.545, -.85), (-.01, -.85)], lambda X: X[..., 1] > 1.40, SI, ayna=True, esik=.5); boya((z < -1.65) & (y > 1.215), SI); boya((y > 1.49) & (z < -1.2), SI); boya((z < -1.8) & (x > -.45) & (x < .1) & (y > 1.085) & (y < 1.19), GR); 
# ön: farlar, mavi R çizgisi, amblem, siyah panjur (beyaz dişler gövde renginde)
o = kk & (z > 1.5); far = boya(o & (z > 1.62) & (ny < .85) & cokgen([(.41, .722), (.44, .735), (.62, .757), (1.0, .812), (1.0, .67), (.80, .622), (.70, .628), (.64, .655), (.45, .664)], ax, y), '#161a20')
for u, v in ((.71, .695), (.565, .693)): boya(far & (np.abs(ax - u) < .05) & (np.abs(y - v) < .026), '#aeb7bf'); boya(far & (np.abs(ax - u) < .042) & (np.abs(y - v) < .019), '#4b545d'); boya(far & (np.hypot(ax - u, y - v) < .016), '#eef3f7')
boya(far & cizgi([(.45, .672), (.63, .665), (.70, .640), (.80, .634), (.92, .68)], ax, y, .0045), '#dbe2e8'); a.lamba(far, '#dfe5ea')
se = boya(o & (z > 1.9) & (ax < .43) & (y > .668) & (y < .732), GR); boya(se & (np.abs(y - .706) < .0045), '#c9d0d6'); boya((se | far) & cizgi([(0, .722), (.42, .725), (.62, .747), (.95, .795)], ax, y, .0065), '#2b5fe0'); vw(o & (z > 2.0) & (nz > 0), x + .004, y - .655, .068)
a.hat((0, 1), [(-.01, .434), (.40, .436), (.80, .468), (.99, .46), (.99, .30), (.80, .27), (.72, .275), (.50, .385), (.41, .385), (.60, .25), (-.01, .25)], lambda X: X[..., 2] > 1.55, SI, ayna=True); a.hat((0, 1), [(.795, .455), (.850, .402), (.840, .30), (.829, .30), (.838, .398), (.787, .447)], lambda X: X[..., 2] > 1.55, '#8b9299', ayna=True); boya(o & cokgen([(-.01, .434), (.40, .436), (.80, .468), (.99, .46), (.99, .30), (.80, .27), (.72, .275), (.50, .385), (.41, .385), (.60, .25), (-.01, .25)], ax, y), SI); boya(o & cizgi([(.80, .452), (.845, .40), (.835, .30)], ax, y, .005), '#7b8289'); boya(o & (y < .25) & (ax < .60), GR); boya(y < .20, GR)
# yan: R plakası, ayna
boya((ax > .6) & cokgen(yan((626, 380), (645, 369), (708, 367), (699, 381)), z, y), '#16181b'); ay = (ax > .83) & (y > .93) & (z > .35) & (z < .72); boya(ay, SI); boya(ay & (nz < -.5), '#3c444c')
# arka: stoplar, amblem, plaka, reflektör, difüzör, dört egzoz
r = kk & (z < -1.6); st = boya(r & (z < np.interp(y, [.86, .985], [-1.70, -1.84])) & (ny < .9) & cokgen([(.35, .985), (.36, .968), (.46, .912), (.64, .906), (.70, .866), (1.0, .855), (1.0, .987)], ax, y), '#7a0d16')
boya(st & (cizgi([(.40, .968), (.64, .968)], ax, y, .006) | cizgi([(.70, .965), (.80, .965), (.76, .925), (.92, .925)], ax, y, .010) | cizgi([(.46, .93), (.64, .925)], ax, y, .006)), '#e3252f'); boya(st & (ax > .69) & (y > .862) & (y < .892) & (z < -1.85), '#c6b9bc'); boya(st & (np.abs(ax - .665) < .004), '#240508'); a.lamba(st, '#b3121c')
vw(r & (z < -1.8) & (nz < -.2), -x, y - .905, .058); boya(r & (nz < -.1) & (ax < .52) & (np.abs(y - .659) < .009), '#1a1b1d'); boya(r & (z < -1.8) & (ax < .155) & (y > .43) & (y < .563), '#141518'); boya(r & (ax > .42) & (ax < .72) & (np.abs(y - .588) < .013), '#b3121c')
boya(r & (y < np.interp(ax, [.62, .82], [.388, .25])), GR)
for u in (.4475, .592): d = np.hypot((ax - u) / 1.12, y - .3125); boya(r & (z < -1.75) & (d < .056), '#c3c8cc'); boya(r & (z < -1.75) & (d < .041), '#050506')
a.bitir(cikti + '/golf', dict(f=2.145, r=-2.145, y0=.19, h=1.475, W=1.78, zA=.77, zB=.13, zC=-1.62, zD=-1.88, belt=.965, hIn=1.41, hood=.98, tail=1.02), .255, .25, kol='#9299a0', cukur='#1c1d20', plaka=(.34, .496))
