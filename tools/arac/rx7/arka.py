# arka: bagaj kapağı, stoplar, orta panel, arka tampon (kanat, egzoz, plaka ek.py'de)
from iskelet import n
N = n('''
ld0 0 .872 -1.860
ld1 .400 .868 -1.790
lt0 0 .824 -2.035
lt1 .376 .820 -2.030
lt2 .540 .802 -2.005
lo3 .690 .772 -1.975
lo2 .740 .718 -1.970
lp0 0 .772 -2.070
lp1 .378 .772 -2.058
lp2 .440 .700 -2.062
lp3 .580 .684 -2.030
k3 .665 .670 -2.000
bt0 0 .622 -2.080
bt2 .420 .617 -2.055
bt1 .620 .612 -2.015
bk0 0 .508 -2.155
bk2 .460 .518 -2.120
bk1 .705 .540 -2.045
bl0 0 .400 -2.145
bl2 .460 .400 -2.108
bl1 .700 .410 -2.035
bb0 0 .235 -2.045
bb2 .330 .232 -2.015
bb1 .570 .238 -1.945
''')
F = {
 'govde:20': ['gb0 g6 ld1 ld0', 'g6 g5 ld1', 'g5 g4 s4 s5 ld1', 'ld0 ld1 lt1 lt0', 'ld1 s5 k0 lt2 lt1', 'lt0 lt1 lp1 lp0'],
 'stop:0': ['lt1 lt2 lp3 lp2 lp1', 'lt2 lo3 lo2 lp3'],
 'govde:23': ['lt2 k0 lo3', 'lo3 k0 k1 lo2', 'lo2 k1 k2', 'lo2 k2 k3 lp3'],
 'siyah:0': ['lp0 lp1 lp2 bt2 bt0'],
 'govde:0': ['lp2 lp3 bt1 bt2', 'lp3 k3 k2 k4 bt1'],
 'govde:7': ['bt0 bt2 bk2 bk0', 'bt2 bt1 bk1 bk2', 'bt1 k4 bk1', 'bk1 k4 k5 bl1', 'bk0 bk2 bl2 bl0', 'bk2 bk1 bl1 bl2', 'bl0 bl2 bb2 bb0', 'bl2 bl1 bb1 bb2', 'bl1 k5 k6 bb1']}
KESKIN = ['bt0 bt2 bt1 k4', 'bk0 bk2 bk1', 'lt0 lt1 lt2 k0']
YUM = 'lp2 lp3 lo3 lo2 bk2 bk1 bb2 bb1'
