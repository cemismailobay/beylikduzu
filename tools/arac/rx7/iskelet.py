# RX-7 FD iskeleti: PARÇALARIN ORTAK SINIR NOKTALARI. Yalnız ana iş (kasa dalı) değiştirir. Metre; +x sol (sürücü), +y yukarı, +z ileri. Sol yarı; sağ yarı ayna.
import numpy as np
def n(s): return {a: np.array(list(map(float, b))) for a, *b in (l.split('#')[0].split() for l in s.strip().splitlines() if l.split('#')[0].strip())}
OLCU = dict(boy=4.285, en=1.760, yuk=1.200, aks=1.2125, R=.318, jant_r=.250, teker_on=.860, teker_arka=.870)  # kasa bitince ön/arka uç ±5 cm
KEMER = {1: ('a1 a2 a3 a4 a5 a6'.split(), 1.2125, .335, .335), -1: ('r0 r1 r2 r3 r4 r5 r6'.split(), -1.220, .335, .340)}  # çamurluk ağzı: aks z, merkez y, yarıçap
SINIR = n('''
# on | ust: ön cam dibi, direk dibi
w0 0 .805 .640
w1 .38 .807 .600
wsb .700 .811 .502
p0 .740 .808 .455
# ust | kapi: yan camın ön alt köşesi
y0 .660 .808 .320
# on | kapi: ön kapı ek yeri, marşpiyel
d1 .800 .715 .475
d2 .846 .640 .465
d3 .868 .460 .365
d4 .862 .300 .325
d5 .850 .235 .325
sb0 .825 .155 .325
# kapi | ust: yan camın üst kenarı (p0'dan q0'a), arka kapı ek yeri, marşpiyel
y1 .603 .973 .089
y2 .550 1.075 -.070
y3 .514 1.128 -.250
y3b .520 1.136 -.480
y4 .552 1.080 -.690
y5 .660 .940 -.825
q0 .714 .872 -.856
e1 .775 .826 -.865
e2 .820 .785 -.845
e3 .862 .680 -.820
e4 .865 .585 -.770
e5 .860 .475 -.700
e6 .852 .352 -.510
sb3 .790 .170 -.550
# ust | arka: arka camın altı, bagaj ek yeri, stop dış kenarı, tampon ek yeri
gb0 0 .902 -1.640
g6 .220 .895 -1.580
g5 .420 .892 -1.430
g4 .550 .896 -1.250
s4 .668 .865 -1.480
s5 .665 .845 -1.760
k0 .690 .812 -1.945
k1 .800 .735 -1.945
k2 .755 .668 -1.955
k4 .800 .605 -1.965
k5 .800 .455 -1.950
k6 .740 .295 -1.850
''')
# elle keskin tutulan çizgiler (malzeme sınırı zaten keskin)
KESKIN = ['wsb p0 y0', 'gb0 g6 g5 g4', 'k4 k5 k6', 'k0 k1 k2']
# parça no: 1 kapı, 5 kaput, 6 ön tampon, 7 arka tampon (oyun koparır); 20 bagaj, 21 far kapağı, 22 ön çamurluk, 23 stop çevresi: yalnız ek yeri çizgisi; 0 sabit gövde
# keskin çizgi üstünde olup yuvarlak dönen noktalar (listede olmayan 14 dereceden sert dönüş köşe kalır)
YUM = 'y1 y2 y3 y3b y4 y5 g4 g5 g6'
