# ön: kaput, far kapakları, ön çamurluk, tampon, dudak. Noktalar F fotoğrafından (nokta.py), çamurluk sırtı L ve S siluetinden.
from iskelet import n
import numpy as np
N = n('''
c0 0 .644 1.950
c1 0 .705 1.560
c2 0 .766 1.150
c3 0 .803 .840
c4 0 .806 .700
m0 .330 .642 1.915
m1 .330 .702 1.560
m2 .350 .757 1.140
m3 .360 .797 .820
m4 .370 .806 .660
# far kapağı çevresi
lif .511 .630 1.848
o_l1 .541 .602 1.866
llo .617 .584 1.813
lod .682 .592 1.712
o_l2 .709 .626 1.634
o_l3 .707 .677 1.527
lor .657 .700 1.508
lir .507 .713 1.585
o_l4 .505 .674 1.721
# kaput / çamurluk ek yeri
o_hm .687 .717 1.384
hs1 .689 .752 1.237
hs2 .700 .788 .890
hc4 .700 .800 .590
# çamurluk sırtı ve yan
o_kA .745 .718 1.415
o_kB .755 .764 1.200
o_kC .762 .795 .850
o_bm .736 .555 1.675
bs1 .778 .503 1.635
fA .796 .668 1.460
fB .818 .732 1.2125
fC .818 .748 .850
# burun kırığı ve plaka yatağı
n0 0 .487 2.040
o_nq .170 .474 2.030
n1 .289 .462 2.003
o_t1 .469 .477 1.972
# alt lamba
li .437 .413 1.992
l_ib .566 .408 1.940
l_ob .666 .413 1.878
l_oo .702 .462 1.802
lo .680 .501 1.790
l_it .507 .501 1.940
o_t2 .584 .522 1.880
# ağız ve fren kanalı
mt0 0 .400 2.030
o_mq .170 .398 2.024
mt1 .369 .390 2.000
o_mr .385 .315 2.005
mt2 .350 .256 2.015
mb0 0 .225 2.045
o_mc .210 .231 2.038
dt1 .536 .357 1.975
dt2 .682 .338 1.885
db2 .689 .248 1.892
db1 .504 .256 1.995
sd1 .788 .340 1.765
sd2 .800 .440 1.655
# dudak: A üst iç kenar, E yandaki basamak, B dış kenar, C altı
A0 0 .200 2.065
A1 .425 .222 2.032
o_A12 .558 .217 1.982
A2 .672 .212 1.918
o_A23 .742 .224 1.838
A3 .795 .236 1.755
o_E2 .690 .196 1.936
o_E23 .762 .208 1.852
o_E3 .816 .222 1.782
o_E4 .866 .238 1.608
B0 0 .154 2.110
B1 .430 .149 2.062
o_B12 .572 .147 2.008
B2 .681 .145 1.937
o_B23 .758 .152 1.845
B3 .808 .162 1.738
B4 .866 .195 1.605
o_C0 0 .140 2.060
o_C1 .420 .137 2.010
o_C12 .550 .136 1.958
o_C2 .650 .135 1.888
o_C23 .728 .142 1.810
o_C3 .770 .150 1.715
o_C4 .815 .180 1.605
a0 .845 .250 1.605
a1 0.840 0.335 1.5475
a2 0.850 0.5719 1.4494
a3 0.872 0.67 1.2125
a4 0.868 0.5719 0.9756
a5 .857 .335 .8775
a6 .845 .1525 .9315
# çamurluktaki hava çıkışı
o_v1 .838 .462 .727
o_v2 .832 .327 .656
o_v3 .842 .372 .521
o_v4 .842 .481 .627
''')
F = {
 'govde:5': ['c0 m0 m1 c1', 'm0 lif o_l4 lir m1', 'c1 m1 m2 c2', 'm1 lir lor o_hm hs1 m2', 'c2 m2 m3 c3', 'm2 hs1 hs2 m3', 'c3 m3 m4 c4', 'm3 hs2 hc4 m4'],
 'siyah:0': ['c4 m4 w1 w0', 'm4 hc4 wsb w1'],
 'govde:21': ['lif o_l1 llo o_l4', 'o_l4 llo lod lir', 'lir lod o_l2 o_l3 lor'],
 'govde:22': ['lor o_l3 o_kA o_hm', 'o_hm o_kA o_kB hs1', 'hs1 o_kB o_kC hs2', 'hs2 o_kC p0 wsb hc4', 'o_kC fC d1 p0', 'o_l3 o_l2 fA o_kA', 'o_l2 lod o_bm fA', 'o_bm bs1 a2 fA', 'o_kA fA fB o_kB', 'o_kB fB fC o_kC',
   'fA a2 a3 fB', 'fB a3 a4 fC', 'fC a4 d2 d1', 'a4 a5 o_v2 o_v1', 'a5 a6 sb0 d5 o_v3 o_v2', 'd5 d4 d3 o_v4 o_v3', 'd3 d2 a4 o_v1 o_v4'],
 'govde:6': ['n0 o_nq n1 m0 c0', 'n1 o_t1 l_it lif m0', 'l_it o_t2 llo o_l1 lif', 'o_t2 lo lod llo', 'lo bs1 o_bm lod', 'lo l_oo sd2 bs1', 'bs1 sd2 a1 a2', 'l_oo l_ob dt2 sd1 sd2', 'sd1 A3 a0 a1 sd2',
   'o_mq mt1 n1 o_nq', 'mt1 dt1 l_ib li o_t1 n1', 'dt1 dt2 l_ob l_ib', 'mt1 o_mr mt2 db1 dt1', 'mt2 A1 o_A12 A2 db2 db1', 'dt2 db2 A2 o_A23 A3 sd1', 'mb0 A0 A1 mt2 o_mc',
   'A0 B0 B1 A1', 'A1 B1 o_B12 o_A12', 'o_A12 o_B12 B2 o_E2 A2', 'A2 o_E2 o_E23 o_A23', 'o_A23 o_E23 o_E3 A3', 'A3 o_E3 o_E4 a0', 'o_E2 B2 o_B23 o_E23', 'o_E23 o_B23 B3 o_E3', 'o_E3 B3 B4 o_E4'],
 'siyah:6': ['mt0 o_mq o_nq n0', 'B0 o_C0 o_C1 B1', 'B1 o_C1 o_C12 o_B12', 'o_B12 o_C12 o_C2 B2', 'B2 o_C2 o_C23 o_B23', 'o_B23 o_C23 o_C3 B3', 'B3 o_C3 o_C4 B4'],
 'far:6': ['li l_ib l_it o_t1', 'l_ib l_ob o_t2 l_it', 'l_ob l_oo lo o_t2']}
DELIK = [('mt0 mb0 o_mc mt2 o_mr mt1 o_mq', [0, 0, -.09], .07), ('dt1 db1 db2 dt2', [-.015, 0, -.08], 0), ('o_v1 o_v2 o_v3 o_v4', [-.05, 0, .02], 0)]  # çevre, içeri itme, petek eni; sacda gerçek delik, içini ek() örer
KESKIN = ['A0 A1 o_A12 A2 o_A23 A3 a0', 'A2 o_E2 o_E23 o_E3 o_E4', 'c0 m0 lif', 'n0 o_nq n1 o_t1']
YUM = 'o_mc o_l1 llo lod o_l2 o_l3 lor lir o_l4 o_nq n1 l_ib l_ob l_oo lo o_t2 l_it o_t1 mt1 o_mr mt2 dt1 dt2 db1 db2 A1 o_A12 A2 o_A23 A3 B1 o_B12 B2 o_B23 B3 o_C1 o_C12 o_C2 o_C23 o_C3 o_E23 o_E3 o_v2 o_v3'
def ek(p, o, P, mz):
    """ağız, kanal ve hava çıkışının içi + çamurluk ağzının iç kenarı: sacın açık kenarından içeri örülür"""
    from detay import petek
    from kasa import KEMER
    say = {}; ad = lambda v: tuple(np.round(v, 4))
    for t in P[(P[..., 0] > -1e-6).all(1) & (P[..., 2].min(1) > .3)]:
        for i in range(3): a, b = t[i], t[(i + 1) % 3]; say.setdefault(frozenset((ad(a), ad(b))), []).append((a, b))
    K = np.array([e[0] for e in say.values() if len(e) == 1]); K = K[~((K[..., 0] < 1e-4).all(1))]
    for q, it, en in DELIK:
        q = np.array([N[i] for i in q.split()]); it = np.array(it); lo, hi = q.min(0) - .035, q.max(0) + .035; k = K[((K > lo) & (K < hi)).all((1, 2))]; c = (lo + hi) / 2; c[0] *= lo[0] > 0; yon = -it / np.linalg.norm(it); assert len(k) >= 12, (q, len(k))
        ice = lambda v: v + it - .06 * (v - c) * (np.abs(it) < .03) * [1, 1, 1]
        parca = ':6' if it[2] < -.05 else ':0'; dip = c + it
        for a, b in k: p.cok('siyah' + parca, [a, b, ice(b), ice(a)], c + it / 2 - (a + b) / 2); p.uc('koyu' + parca, ice(a), ice(b), dip, yon)
        if en: h = [ice(v) - it * .4 for v in q]; petek(o, 'izgara' + parca, h[1:] + h[:1] + [v * [-1, 1, 1] for v in h[-1:1:-1]], yon, en, en * .5, .006)
    _, z, y, r = KEMER[1]; m = K.mean(1); k = K[np.abs(np.hypot(m[:, 2] - z, m[:, 1] - y) - r) < .012]; assert len(k) > 20, len(k)
    for a, b in k: g = np.array([.22, 0, 0]); p.cok('siyah:0', [a, b, b - g, a - g], np.array([0, y, z]) - [0, *((a + b) / 2)[1:]])
