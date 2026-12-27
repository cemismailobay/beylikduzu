# ön: kaput, far kapakları, ön çamurluk, tampon, dudak. Burun gümüş fotoğraftan (G; kamerası OKU.md), gerisi F fotoğrafından (nokta.py), çamurluk sırtı L ve S siluetinden.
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
o_l1k .541 .602 1.866
llo .617 .584 1.813
lod .682 .592 1.712
o_l2k .709 .626 1.634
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
o_kB .764 .765 1.200
o_kC .775 .794 .850
o_bm .752 .570 1.672
bs1 .806 .520 1.622
fA .796 .668 1.460
fB .824 .728 1.2125
fC .826 .748 .850
# burun (gümüş fotoğraf G): n üst sıra, q en öndeki sıra, o_l alt kenar
n0 0 .505 2.028
n1 .300 .500 2.010
n2 .460 .497 1.982
n3 .602 .494 1.940
n4 .716 .497 1.858
n5 .812 .482 1.744
o_r0 0 .575 1.992
o_r1 .305 .572 1.965
o_r2 .475 .566 1.922
o_r3 .612 .548 1.880
o_r4 .706 .549 1.795
o_r5 .786 .533 1.722
o_q0 0 .430 2.052
o_q1 .300 .428 2.040
o_q2 .460 .425 2.012
o_q3 .600 .420 1.972
o_q4 .726 .418 1.893
o_q5 .824 .410 1.764
o_q6 .840 .420 1.640
# ağız
mt0 0 .383 2.050
mt1 .240 .383 2.040
mt2 .325 .372 2.026
o_mr .375 .325 2.014
mb2 .395 .275 2.010
mb1 .300 .256 2.026
mb0 0 .252 2.040
# yan kanal: s içe doğru yayvan oluk, d delik
o_s1 .450 .346 1.990
o_s2 .490 .302 1.958
dt1 .600 .347 1.950
dt2 .690 .343 1.888
o_dr .722 .304 1.870
db2 .686 .264 1.880
db1 .590 .264 1.936
o_di .552 .310 1.940
# alt kenar ve siyah dudak
o_l0 0 .222 2.030
o_l1 .300 .222 2.016
o_l2 .425 .224 1.992
o_l_3 .560 .226 1.945
o_l_4 .700 .226 1.866
o_l5 .806 .224 1.755
o_P0 0 .196 2.062
o_P1 .300 .192 2.050
o_P2 .432 .190 2.024
o_P3 .575 .190 1.974
o_P4 .722 .192 1.888
o_P5 .820 .198 1.765
o_P6 .862 .205 1.602
B0 0 .168 2.068
B1 .300 .163 2.056
B2 .436 .160 2.030
B3 .580 .158 1.980
B4 .728 .160 1.893
B5 .826 .168 1.768
B6 .866 .180 1.600
o_C0 0 .155 2.010
o_C1 .290 .152 1.995
o_C2 .405 .150 1.968
o_C3 .530 .150 1.920
o_C4 .668 .152 1.836
o_C5 .762 .158 1.722
o_C6 .815 .168 1.598
a0 .842 .224 1.600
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
 'govde:21': ['lif o_l1k llo o_l4', 'o_l4 llo lod lir', 'lir lod o_l2k o_l3 lor'],
 'govde:22': ['lor o_l3 o_kA o_hm', 'o_hm o_kA o_kB hs1', 'hs1 o_kB o_kC hs2', 'hs2 o_kC p0 wsb hc4', 'o_kC fC d1 p0', 'o_l3 o_l2k fA o_kA', 'o_l2k lod o_bm fA', 'o_bm bs1 a2 fA', 'bs1 o_q6 a1 a2', 'o_kA fA fB o_kB', 'o_kB fB fC o_kC',
   'fA a2 a3 fB', 'fB a3 a4 fC', 'fC a4 d2 d1', 'a4 a5 o_v2 o_v1', 'a5 a6 sb0 d5 o_v3 o_v2', 'd5 d4 d3 o_v4 o_v3', 'd3 d2 a4 o_v1 o_v4'],
 'govde:6': ['o_r0 o_r1 m0 c0', 'o_r1 o_r2 lif m0', 'o_r2 o_r3 llo o_l1k lif', 'o_r3 o_r4 lod llo', 'o_r4 o_r5 bs1 o_bm lod', 'n0 n1 o_r1 o_r0', 'n1 n2 o_r2 o_r1', 'n2 n3 o_r3 o_r2', 'n3 n4 o_r4 o_r3', 'n4 n5 o_r5 o_r4', 'o_q0 o_q1 n1 n0', 'o_q1 o_q2 n2 n1', 'o_q2 o_q3 n3 n2', 'o_q3 o_q4 n4 n3', 'o_q4 o_q5 n5 n4', 'n5 o_q5 o_q6 bs1 o_r5',
   'mt0 mt1 o_q1 o_q0', 'mt1 mt2 o_q2 o_q1', 'mt2 o_mr o_s1 o_q2', 'o_mr mb2 o_s2 o_s1', 'o_s1 dt1 o_q3 o_q2', 'o_s1 o_s2 db1 o_di dt1', 'mb2 o_l2 o_l_3 db1 o_s2', 'dt1 dt2 o_q4 o_q3', 'dt2 o_dr o_q5 o_q4', 'o_dr db2 o_l_4 o_l5 o_q5', 'db1 o_l_3 o_l_4 db2', 'o_l5 a0 a1 o_q6 o_q5',
   'o_l0 o_l1 mb1 mb0', 'o_l1 o_l2 mb2 mb1'],
 'siyah:6': ['o_P0 o_P1 o_l1 o_l0', 'o_P1 o_P2 o_l2 o_l1', 'o_P2 o_P3 o_l_3 o_l2', 'o_P3 o_P4 o_l_4 o_l_3', 'o_P4 o_P5 o_l5 o_l_4', 'o_P5 o_P6 a0 o_l5',
   'B0 B1 o_P1 o_P0', 'B1 B2 o_P2 o_P1', 'B2 B3 o_P3 o_P2', 'B3 B4 o_P4 o_P3', 'B4 B5 o_P5 o_P4', 'B5 B6 o_P6 o_P5',
   'o_C0 o_C1 B1 B0', 'o_C1 o_C2 B2 B1', 'o_C2 o_C3 B3 B2', 'o_C3 o_C4 B4 B3', 'o_C4 o_C5 B5 B4', 'o_C5 o_C6 B6 B5']}
DELIK = [('mt0 mb0 mb1 mb2 o_mr mt2 mt1', [0, 0, -.10]), ('dt1 o_di db1 db2 o_dr dt2', [-.02, 0, -.08]), ('o_v1 o_v2 o_v3 o_v4', [-.05, 0, .02])]  # çevre, içeri itme; sacda gerçek delik, içini ek() örer
KESKIN = ['c0 m0 lif', 'o_P0 o_P1 o_P2 o_P3 o_P4 o_P5 o_P6', 'B0 B1 B2 B3 B4 B5 B6']
_k = [(a, b) for m in ('govde:6', 'govde:22') for f in F[m] for q in [f.split()] for a, b in zip(q, q[1:] + q[:1])]
DUZ = [f'{a} {b}' for a, b in _k if a < b and (b, a) in set(_k)]  # tampon ve çamurluğun iç kenarları açısı ne olursa olsun yuvarlak döner
YUM = 'o_l1k llo lod o_l2k o_l3 lor lir o_l4 mt1 mt2 o_mr mb2 mb1 dt1 dt2 o_dr db2 db1 o_di o_P1 o_P2 o_P3 o_P4 o_P5 B1 B2 B3 B4 B5 o_C1 o_C2 o_C3 o_C4 o_C5 o_l1 o_l2 o_l_3 o_l_4 o_l5 o_v2 o_v3'
def ek(p, o, P, mz):
    """ağız, kanal ve hava çıkışının içi + çamurluk ağzının iç kenarı: sacın açık kenarından içeri örülür"""
    from kasa import KEMER
    say = {}; ad = lambda v: tuple(np.round(v, 4))
    for t in P[(P[..., 0] > -1e-6).all(1) & (P[..., 2].min(1) > .3)]:
        for i in range(3): a, b = t[i], t[(i + 1) % 3]; say.setdefault(frozenset((ad(a), ad(b))), []).append((a, b))
    K = np.array([e[0] for e in say.values() if len(e) == 1]); K = K[~((K[..., 0] < 1e-4).all(1))]
    for q, it in DELIK:
        q = np.array([N[i] for i in q.split()]); it = np.array(it); lo, hi = q.min(0) - .035, q.max(0) + .035; k = K[((K > lo) & (K < hi)).all((1, 2))]; c = (lo + hi) / 2; c[0] *= lo[0] > 0; yon = -it / np.linalg.norm(it); assert len(k) >= 12, (q, len(k))
        ice = lambda v: v + it - .06 * (v - c) * (np.abs(it) < .03) * [1, 1, 1]
        parca = ':6' if it[2] < -.05 else ':0'; dip = c + it
        for a, b in k: p.cok('siyah' + parca, [a, b, ice(b), ice(a)], c + it / 2 - (a + b) / 2); p.uc('koyu' + parca, ice(a), ice(b), dip, yon)
    _, z, y, r = KEMER[1]; m = K.mean(1); k = K[np.abs(np.hypot(m[:, 2] - z, m[:, 1] - y) - r) < .012]; assert len(k) > 20, len(k)
    for a, b in k: g = np.array([.22, 0, 0]); p.cok('siyah:0', [a, b, b - g, a - g], np.array([0, y, z]) - [0, *((a + b) / 2)[1:]])
    # ağızdaki yuvarlak sis farları: kısa siyah kovan, krom halka, bombeli cam
    T = np.linspace(0, 2 * np.pi, 21)[:-1]; H = lambda r, z: np.array([[.284 + r * np.cos(t), .320 + r * np.sin(t), z] for t in T]); on = (0, 0, 1); c = np.array([.284, .320, 1.95])
    p.serit('siyah:6', H(.034, 1.93), H(.034, 2.000), lambda q: (q - c) * [1, 1, 0]); p.serit('krom:6', H(.034, 2.000), H(.027, 2.003), lambda q: on); p.serit('parlak:6', H(.027, 2.001), H(.016, 2.008), lambda q: on); p.cok('parlak:6', list(H(.016, 2.008)), on)
