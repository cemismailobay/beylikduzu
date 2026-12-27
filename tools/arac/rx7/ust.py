# üst: ön cam, tavan, direkler, arka cam ve çerçevesi, arka çamurluk
from iskelet import n
N = n('''
wm0 0 .985 .385
wm1 .350 .982 .345
wm .618 .972 .235
wt0 0 1.150 .060
wt1 .300 1.144 .028
wst .522 1.118 -.055
rf0 0 1.184 -.250
rf1 .290 1.175 -.255
rf2 .455 1.150 -.280
rg0 0 1.190 -.550
rg1 .290 1.181 -.550
rg2 .460 1.151 -.550
s00 0 1.172 -.860
s0 .260 1.163 -.862
s1 .490 1.098 -.840
s2 .605 .985 -.970
s3 .660 .882 -1.150
gt0 0 1.156 -.920
g0 .245 1.150 -.925
g1 .430 1.105 -.930
g2 .535 1.020 -.985
g3 .580 .938 -1.080
gm0 0 1.045 -1.290
gm1 .265 1.038 -1.240
c1q .772 .838 -1.060
c2q .792 .828 -1.340
c3q .785 .802 -1.660
u1 .862 .745 -1.020
u2 .880 .748 -1.2125
u3 .876 .735 -1.450
u4 .850 .710 -1.700
v1 .868 .540 -1.690
v2 .852 .330 -1.700
v3 .820 .180 -1.660
r0 0.85 0.1498 -0.9349
r1 0.862 0.335 -0.88
r2 0.872 0.5754 -0.9796
r3 0.88 0.675 -1.22
r4 0.876 0.5754 -1.4604
r5 0.862 0.335 -1.56
r6 0.845 0.1498 -1.5051
''')
F = {
 'on_cam:0': ['w0 w1 wm1 wm0', 'w1 wsb wm wm1', 'wm0 wm1 wt1 wt0', 'wm1 wm wst wt1'],
 'govde:0': ['wsb p0 y0', 'wsb y0 y1 wm', 'wm y1 y2 wst', 'wst y2 y3 rf2', 'wt0 wt1 rf1 rf0', 'wt1 wst rf2 rf1', 'rf0 rf1 rg1 rg0', 'rf1 rf2 rg2 rg1', 'rf2 y3 y3b rg2', 'rg0 rg1 s0 s00', 'rg1 rg2 s1 s0', 'rg2 y3b y4 s1',
   'y4 y5 s2 s1', 'y5 q0 s3 s2', 'q0 e1 c1q s3', 'e1 e2 u1 c1q', 'e2 e3 r2 u1', 'e3 e4 e5 r1 r2', 'e5 e6 sb3 r0 r1', 's3 c1q c2q s4', 's4 c2q c3q s5', 's5 c3q k1 k0', 'c1q u1 u2 c2q', 'c2q u2 u3 c3q', 'c3q u3 u4 k1',
   'u1 r2 r3 u2', 'u2 r3 r4 u3', 'u3 r4 v1 u4', 'r4 r5 v2 v1', 'r5 r6 v3 v2', 'u4 v1 k4 k2 k1', 'v1 v2 k5 k4', 'v2 v3 k6 k5'],
 'govde:20': ['s00 s0 g0 gt0', 's0 s1 g1 g0', 's1 s2 g2 g1', 's2 s3 g3 g2', 's3 s4 g4 g3'],
 'arka_cam:0': ['gt0 g0 gm1 gm0', 'g0 g1 g2 g3 gm1', 'gm1 g3 g4 g5', 'gm0 gm1 g5 g6 gb0']}
KESKIN = ['wsb wm wst']
YUM = 'g0 g1 g2 g3'
