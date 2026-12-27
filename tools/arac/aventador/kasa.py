# Aventador kasası: köşe noktaları (metre; x sol, y yukarı, z ileri) ve yüzler. Noktalar fotoğraflardan ölçüldü (cam.py). Yalnız sol yarı; sağ yarı ayna.
import numpy as np, json, os
B0 = os.path.dirname(os.path.abspath(__file__)); K = json.load(open(B0 + '/cam.json'))['P']
V = {k: np.array(v) for k, v in K.items()}
def n(s):
    for l in s.strip().splitlines():
        a, *b = l.split('#')[0].split()
        V[a] = np.array(list(map(float, b)))
n('''
nc 0 .405 2.505
hc 0 .565 2.294
k2 .09 .55 2.308
k1b .50 .575 2.178
sc 0 .173 2.495
bc 0 .258 2.396
bce .372 .262 2.285
m0 0 .690 1.98
m1 .34 .690 1.95
seam .693 .716 1.838
hb0 0 .783 1.655
hb1 .42 .800 1.57
hr .830 .803 1.394
w0 0 .800 1.52
w1 .44 .812 1.43
wb .800 .820 1.255
wt0 0 1.098 .60
wt1 .32 1.092 .565
wt .580 1.074 .475
wm0 0 .965 1.07
wm1 .40 .963 1.02
wm .705 .955 .875
cr1 .868 .758 1.59
cr2 .885 .806 1.28
cr3 .892 .790 1.04
s4 .945 .703 1.68
s3 .968 .768 1.33
s2 .975 .690 1.03
fd0 .908 .718 .852
q0 .845 .795 1.14
a0 .950 .121 1.035
a1 .965 .330 .972
a2 .984 .595 1.085
a3 .990 .706 1.35
sf .985 .612 1.625
ce2 .972 .519 1.722
a6 .950 .330 1.745
a7 .900 .150 1.700
dm .974 .450 .950
cc2 .742 .122 2.205
cb2 .443 .125 2.385
ca2 .345 .262 2.300
g1x 0 .205 2.33
g2x .365 .195 2.24
se2 .385 .145 2.355
sc2 0 .153 2.485
q1 .871 .739 .81
q2 .743 .937 .780
ga2 .662 .990 .470
ga3 .630 1.040 .120
q3 .610 1.046 -.173
q5 .601 1.022 -.415
q6 .686 .896 -.502
q4 .755 .855 -.162
gb2 .815 .795 .300
rf0 0 1.120 .05
rf1 .33 1.129 .05
rf2 .575 1.090 .08
rg0 0 1.108 -.36
rg1 .33 1.119 -.36
rg2 .590 1.080 -.30
rh0 0 1.086 -.74
rh1 .29 1.101 -.79
pfi .565 1.076 -.681
pft .650 1.050 -.521
pfb .715 .885 -.500
pmb .765 .905 -1.10
pro .727 .897 -1.690
pri .612 .938 -1.590
dg .687 .875 -1.857
rw0 0 1.066 -1.00
rwi .268 1.092 -.985
rwo .385 1.085 -1.050
rww .455 .952 -1.664
rwl .292 .881 -1.767
rb0 0 .880 -1.79
dk1 .53 .885 -1.90
dk2 .325 .850 -1.97
tc .855 .805 -2.030
tl .360 .813 -2.194
tce 0 .817 -2.200
hh1 .915 .850 -.75
hh2 .915 .860 -1.12
hh3 .885 .862 -1.55
t2 .995 .725 -.97
t3 1.004 .800 -1.33
cre .992 .716 -1.660
r0 .980 .119 -1.030
r1 .990 .380 -.955
arw 1.000 .621 -1.045
r3 1.010 .742 -1.340
r4 1.003 .640 -1.625
bw .984 .431 -1.745
r6 .950 .235 -1.725
lbo .850 .708 -1.995
lbk .535 .722 -2.165
gbk .560 .500 -2.200
gti .426 .654 -2.150
gtk .519 .691 -2.158
gbi .368 .512 -2.170
pk1 .392 .668 -2.150
pk2 .300 .705 -2.150
pk0 0 .705 -2.155
pkb0 0 .512 -2.185
d40 0 .424 -2.235
lw3 .500 .290 -2.130
lw0 0 .280 -2.180
dl2 .800 .200 -1.880
gb4 .775 .845 -.10
dc .974 .712 .350
dn .952 .480 .350
dl .950 .285 .350
drt .943 .801 -.323
dr1 .912 .570 -.255
dr2 .894 .354 -.160
ili .895 .400 -.420
itf .901 .771 -.484
sl1 .972 .245 .935
sl2 .984 .285 .200
sb2 .962 .120 .000
''')
F = []
def f(m, *q):
    for s in q: F.append((m, s.split()))
f('govde', 'nc nk k1 k2 hc', 'nk nm k1b k1', 'nm ce1 lb bon k1b', 'ce1 lo lb', 'ce1 ce2 sf lo', 'nc bc bce nl nk', 'nk nl nm',
  'hc k2 k1 m1 m0', 'k1 k1b bon li m1', 'li lm seam m1', 'm0 m1 hb1 hb0', 'm1 seam hr hb1', 'lm lt cr1 seam', 'seam cr1 cr2 hr', 'hr cr2 cr3 wb', 'wb cr3 q0', 'q0 cr3 fd0 q1',
  'lt s4 cr1', 'lt lo sf s4', 's4 sf a3 s3', 'cr1 s4 s3 cr2', 'cr2 s3 s2 cr3', 's3 a3 a2 s2', 'cr3 s2 dfu fd0', 's2 a2 dfu', 'a2 a1 dm dfu', 'a1 dfl dm', 'a1 a0 sl1 dfl',
  'ce1 blt a6 ce2', 'blt blb cd a7 a6', 'cb ibi iim ca', 'cc ibo ibi cb', 'cd blb ibo cc', 'ca2 cb2 cb ca', 'cb2 cc2 cc cb', 'cc2 a7 cd cc')
f('far', 'bon lb lo lt lm li')
f('siyah', 'nm iti ito blt ce1', 'nl bce ca iim iti nm', 'bce ca2 ca', 'hb0 hb1 w1 w0', 'hb1 hr wb w1')
f('koyu', 'bc g1x g2x bce', 'bce g2x ca2', 'ca2 g2x cb2')
f('karbon', 'g1x sc se g2x', 'sc sc2 se2 se', 'g2x se se2', 'blt ito ibo blb')
f('on_cam', 'w0 w1 wm1 wm0', 'w1 wb wm wm1', 'wm0 wm1 wt1 wt0', 'wm1 wm wt wt1')
f('govde', 'wb q0 q2 wm', 'wm q2 ga2 wt', 'wt ga2 ga3 rf2', 'rf2 ga3 q3 rg2', 'rg2 q3 q5 pft', 'pft q5 q6 pfb',
  'wt0 wt1 rf1 rf0', 'wt1 wt rf2 rf1', 'rf0 rf1 rg1 rg0', 'rf1 rf2 rg2 rg1', 'rg0 rg1 rh1 rh0', 'rg1 rg2 pft pfi rh1', 'rh0 rh1 rwi rw0', 'rh1 pfi rwo rwi',
  'pfi pri rww rwo', 'pfi pft pfb pmb pro pri', 'pri pro dg dk1 rww', 'rww dk1 dk2 rwl', 'dk1 dg tc tl dk2', 'rwl dk2 tl tce rb0')
f('yan_cam', 'q0 q1 gb2 ga2 q2', 'ga2 gb2 q4 q3 ga3', 'q3 q4 q6 q5')
f('motor', 'rw0 rwi rwl rb0', 'rwi rwo rww rwl')
f('govde', 'q1 fd0 dfu dc gb2', 'gb2 dc drt q4', 'dfu dm dn dc', 'dc dn dr1 drt', 'dm dfl dl dn', 'dn dl dr2 dr1', 'dfl sl1 sl2 dl', 'dl sl2 ilb dr2',
  'q4 drt hh1 q6', 'q6 hh1 pmb pfb', 'pmb hh1 hh2', 'pmb hh2 hh3 pro', 'pro hh3 dg', 'drt itf itr t2 hh1', 'itr arw t2', 't2 arw r3 t3', 'hh1 t2 t3 hh2', 't3 r3 r4 cre', 'hh2 t3 cre hh3', 'hh3 cre tc dg',
  'itr ilr r1 arw', 'ilr ilb sl2 sb2 r0 r1', 'sl1 a0 sb2 sl2', 'cre r4 bw bu tc')
f('karbon', 'itf ili ilb ilr itr')
f('koyu', 'drt dr1 dr2 ili itf', 'dr2 ilb ili')
f('stop', 'tc lbo lbk tl')
f('siyah', 'lbo gto gtk lbk', 'tl lbk gtk gti pk1', 'tce tl pk1 pk2 pk0', 'pk1 gti gbi', 'tc bu gbo gto lbo')
f('govde', 'pk0 pk2 pk1 gbi pkb0', 'bu bw d1', 'bu d1 d2 gbo', 'gbo d2 d3 gbk', 'gbk d3 d4 gbi', 'gbi d4 d40 pkb0', 'bw r6 d1')
f('karbon', 'd1 r6 dt d2')
f('koyu', 'd2 dt dl2 lw3 d3', 'd3 lw3 lw0 d40 d4')
IZGARA = {'on': 'iti iim ibi ibo ito'.split(), 'arka': 'gto gbo gbk gbi gti gtk'.split()}
# elle keskin tutulan çizgiler (yüz açısı küçük ama kasada belirgin kırık)
KESKIN = ['hc nc bc', 'k1 nk', 'k1b nm', 'nm ce1 ce2', 'dfu dc drt', 'dfl dl dr2', 'sl1 sl2 ilb', 'wm wt rf2 rg2 pft', 'pfi pri', 'rwl dk2 tl', 'rww dk1', 'gbk d3', 'gbi d4', 'gbo d2', 'cre tc', 'bw bu d1', 'lt lo', 'k1 m1']
KEMER = {1: ('a0 a1 a2 a3 sf ce2 a6 a7'.split(), 1.35, .335, .392), -1: ('r0 r1 arw r3 r4 bw r6'.split(), -1.35, .3545, .398)}

# her yüzün parça numarası: 1 kapı, 5 kaput, 6 ön tampon, 7 arka tampon (game.js partify); 20+ yalnız ek yeri çizgisi verir
PARCA = {1: ['q1 fd0 dfu dc gb2', 'gb2 dc drt q4', 'dfu dm dn dc', 'dc dn dr1 drt', 'dm dfl dl dn', 'dn dl dr2 dr1'],
  5: ['hc k2 k1 m1 m0', 'k1 k1b bon li m1', 'li lm seam m1', 'm0 m1 hb1 hb0', 'm1 seam hr hb1'],
  6: ['nc nk k1 k2 hc', 'nk nm k1b k1', 'nm ce1 lb bon k1b', 'ce1 lo lb', 'ce1 ce2 sf lo', 'nc bc bce nl nk', 'nk nl nm', 'ce1 blt a6 ce2', 'blt blb cd a7 a6', 'cb ibi iim ca', 'cc ibo ibi cb', 'cd blb ibo cc', 'ca2 cb2 cb ca', 'cb2 cc2 cc cb', 'cc2 a7 cd cc', 'nm iti ito blt ce1', 'nl bce ca iim iti nm', 'bce ca2 ca', 'bc g1x g2x bce', 'bce g2x ca2', 'ca2 g2x cb2', 'g1x sc se g2x', 'sc sc2 se2 se', 'g2x se se2', 'blt ito ibo blb'],
  7: ['bu bw d1', 'bu d1 d2 gbo', 'gbo d2 d3 gbk', 'gbk d3 d4 gbi', 'gbi d4 d40 pkb0', 'bw r6 d1', 'd1 r6 dt d2', 'd2 dt dl2 lw3 d3', 'd3 lw3 lw0 d40 d4'],
  20: ['rg0 rg1 rh1 rh0', 'rg1 rg2 pft pfi rh1', 'rh0 rh1 rwi rw0', 'rh1 pfi rwo rwi', 'pfi pri rww rwo'], 21: ['pfi pft pfb pmb pro pri'], 22: ['pri pro dg dk1 rww', 'rww dk1 dk2 rwl'], 24: ['itr ilr r1 arw', 'ilr ilb sl2 sb2 r0 r1', 'sl1 a0 sb2 sl2']}
_p = {tuple(s.split()): k for k, l in PARCA.items() for s in l}; assert set(_p) <= {tuple(q) for _, q in F}, set(_p) - {tuple(q) for _, q in F}
F = [(f'{m}:{_p.get(tuple(q), 0)}', q) for m, q in F]
