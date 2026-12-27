# üst: ön cam, tavan, direkler, arka cam ve çerçevesi, arka çamurluk
from iskelet import n
N = n('''
wm0 0 .985 .385
wm1 .350 .982 .345
wm .618 .972 .235
wt0 0 1.163 0.035
wt1 0.3 1.156 0.008
wst .522 1.120 -.062
rf0 0 1.194 -0.25
rf1 0.29 1.184 -0.255
rf2 0.455 1.154 -0.28
rg0 0 1.2 -0.55
rg1 0.29 1.189 -0.55
rg2 0.46 1.156 -0.55
s00 0 1.178 -0.822
s0 0.27 1.168 -0.812
s1 0.497 1.106 -0.826
s2 0.611 0.991 -0.983
s3 0.668 0.893 -1.128
gt0 0 1.16 -0.898
g0 0.245 1.15 -0.878
g1 0.452 1.108 -0.885
g2 .558 1.034 -.987
g3 .597 .957 -1.085
gm0 0 1.045 -1.290
gm1 .265 1.038 -1.240
u_s01 .401 1.143 -.800
u_s34 .676 .862 -1.294
u_g01 .364 1.133 -.860
u_g34 .582 .918 -1.165
c1q .772 .838 -1.060
c2q .792 .828 -1.340
c3q .785 .802 -1.660
u_t1 .832 .794 -1.035
u_t2 .848 .800 -1.270
u_t3 .838 .776 -1.570
u1 .867 .722 -1.020
u2 .884 .730 -1.2125
u3 .879 .708 -1.460
u4 .856 .660 -1.710
v1 .868 .540 -1.695
v2 .850 .390 -1.700
v3 .815 .255 -1.660
r0 0.85 0.1498 -0.9349
r1 0.862 0.335 -0.88
r2 0.872 0.5754 -0.9796
r3 0.88 0.675 -1.22
r4 0.876 0.5754 -1.4604
r5 0.863 0.38 -1.557
r6 0.852 0.24 -1.5465
''')
F = {
 'on_cam:0': ['w0 w1 wm1 wm0', 'w1 wsb wm wm1', 'wm0 wm1 wt1 wt0', 'wm1 wm wst wt1'],
 'govde:0': ['wsb p0 y0', 'wsb y0 y1 wm', 'wm y1 y2 wst', 'wst y2 y3 rf2', 'wt0 wt1 rf1 rf0', 'wt1 wst rf2 rf1', 'rf0 rf1 rg1 rg0', 'rf1 rf2 rg2 rg1', 'rf2 y3 y3b rg2', 'rg0 rg1 s0 s00', 'rg1 rg2 s1 u_s01 s0', 'rg2 y3b y4 s1',
   'y4 y5 s2 s1', 'y5 q0 s3 s2', 'q0 e1 c1q s3', 'e1 e2 u_t1 c1q', 'e2 e3 u1 u_t1', 'e3 e4 r2 u1', 'e4 e5 r1 r2', 'e5 e6 sb3 r0 r1', 's3 c1q c2q s4 u_s34', 's4 c2q c3q s5', 's5 c3q u_t3 k1 k0', 'c1q u_t1 u_t2 c2q', 'c2q u_t2 u_t3 c3q', 'u_t1 u1 u2 u_t2', 'u_t2 u2 u3 u_t3', 'u_t3 u3 u4 k1',
   'u1 r2 r3 u2', 'u2 r3 r4 u3', 'u3 r4 v1 u4', 'r4 r5 v2 v1', 'r5 r6 v3 v2', 'u4 v1 k4 k2 k1', 'v1 v2 k5 k4', 'v2 v3 k6 k5'],
 'govde:20': ['s00 s0 g0 gt0', 's0 u_s01 u_g01 g0', 'u_s01 s1 g1 u_g01', 's1 s2 g2 g1', 's2 s3 g3 g2', 's3 u_s34 u_g34 g3', 'u_s34 s4 g4 u_g34'],
 'arka_cam:0': ['gt0 g0 gm1 gm0', 'g0 u_g01 g1 g2 g3 gm1', 'gm1 g3 u_g34 g4 g5', 'gm0 gm1 g5 g6 gb0']}
KESKIN = ['wsb wm wst']
YUM = 'g0 u_g01 g1 g2 g3 u_g34'
DUZ = ['e2 u_t1 u_t2 u_t3 k1', 'u1 u2 u3 u4 k1', 'rf2 wst']  # açısı 24 dereceyi geçse de yuvarlak dönen kenarlar
