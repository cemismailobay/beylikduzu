# ön: kaput, far kapakları, ön çamurluk, tampon, dudak
from iskelet import n
N = n('''
c0 0 .644 1.950
c1 0 .702 1.560
c2 0 .760 1.150
c3 0 .800 .840
c4 0 .806 .700
m0 .330 .642 1.915
m1 .330 .702 1.550
m2 .350 .757 1.140
m3 .360 .799 .820
m4 .370 .806 .660
lif .511 .628 1.845
llo .625 .592 1.800
lod .705 .604 1.715
lor .665 .698 1.500
lir .536 .713 1.590
hs1 .670 .748 1.250
hs2 .690 .792 .880
hc4 .700 .800 .590
bs1 .785 .505 1.640
fA .795 .665 1.460
fB .812 .735 1.2125
fC .815 .752 .850
n0 0 .515 2.020
n1 .330 .505 2.005
li .455 .420 1.995
l_it .600 .540 1.930
lo .760 .535 1.830
l_oo .755 .500 1.838
l_ob .725 .443 1.900
l_ib .600 .437 1.955
mt0 0 .400 2.030
mt1 .350 .388 2.012
mb0 0 .225 2.045
mb1 .370 .262 2.020
dt1 .530 .360 1.980
dt2 .700 .350 1.905
db1 .545 .285 1.985
db2 .715 .270 1.905
sd1 .800 .340 1.800
sd2 .828 .440 1.680
A0 0 .200 2.065
A1 .425 .222 2.032
A2 .690 .212 1.925
A3 .800 .236 1.765
B0 0 .150 2.110
B1 .440 .142 2.065
B2 .700 .145 1.945
B3 .812 .162 1.745
B4 .860 .195 1.605
a0 .855 .250 1.605
a1 0.85 0.335 1.5475
a2 0.855 0.5719 1.4494
a3 0.872 0.67 1.2125
a4 0.868 0.5719 0.9756
a5 0.862 0.335 0.8775
a6 0.848 0.1525 0.9315
''')
F = {
 'govde:5': ['c0 m0 m1 c1', 'm0 lif lir m1', 'c1 m1 m2 c2', 'm1 lir lor hs1 m2', 'c2 m2 m3 c3', 'm2 hs1 hs2 m3', 'c3 m3 m4 c4', 'm3 hs2 hc4 m4'],
 'siyah:0': ['c4 m4 w1 w0', 'm4 hc4 wsb w1'],
 'govde:21': ['lif llo lod lor lir'],
 'govde:22': ['lod bs1 fA lor', 'lor fA fB hs1', 'hs1 fB fC hs2', 'hs2 fC d1 p0', 'hs2 p0 wsb hc4', 'bs1 a2 fA', 'fA a2 a3 fB', 'fB a3 a4 fC', 'fC a4 d2 d1', 'a4 a5 d3 d2', 'a5 a6 sb0 d5 d4 d3'],
 'govde:6': ['n0 n1 m0 c0', 'n1 li l_it lif m0', 'l_it lo lod llo lif', 'lo bs1 lod', 'lo l_oo sd2 bs1', 'bs1 sd2 a1 a2', 'l_oo l_ob dt2 sd1 sd2', 'sd1 A3 a0 a1 sd2', 'mt0 mt1 n1 n0', 'mt1 dt1 l_ib li n1', 'dt1 dt2 l_ob l_ib', 'mt1 mb1 db1 dt1', 'mb1 A1 A2 db2 db1', 'dt2 db2 A2 A3 sd1', 'mb0 A0 A1 mb1',
   'A0 B0 B1 A1', 'A1 B1 B2 A2', 'A2 B2 B3 A3', 'A3 B3 B4 a0'],
 'far:6': ['li l_ib l_ob l_it', 'l_it l_ob l_oo lo'],
 'koyu:6': ['mt0 mb0 mb1 mt1', 'dt1 db1 db2 dt2']}
KESKIN = ['A0 A1 A2 A3 a0', 'c0 m0 lif']
YUM = 'l_it l_ob lo l_oo A1 A2 A3 B1 B2 B3'
