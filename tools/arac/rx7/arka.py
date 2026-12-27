# arka: bagaj kapağı, stop çevresi, orta panel, arka tampon ve girintili plaka yuvası; ekler (kanat, egzoz, anten, plaka askısı) ekler/arka.sculta ve ekler/sag.sculta
from iskelet import n
PLAKA = (.440, -2.215, -.155)  # oyundaki plaka: y, z, eğim (kur.py pl.r)
N = n('''
ld0 0 .872 -1.860
ld1 .400 .868 -1.790
lt0 0 .833 -2.035
lt1 .360 .818 -2.030
lt2 .540 .785 -2.005
lo3 .680 .746 -1.973
lo2 .722 .720 -1.967
lp0 0 .776 -2.085
lp1 .345 .770 -2.067
lpm .400 .735 -2.064
lp2 .450 .700 -2.058
lp3 .580 .698 -2.028
k3 .640 .670 -2.008
k3c .460 .684 -2.058
bt0 0 .643 -2.095
bt3 .300 .641 -2.082
bt2 .460 .633 -2.055
bt1 .630 .622 -2.012
bk0 0 .560 -2.190
bk3 .175 .558 -2.187
bk2 .460 .540 -2.150
bk1 .700 .545 -2.050
pu0 0 .520 -2.205
pu .172 .518 -2.202
bl2 .450 .430 -2.150
bl1 .695 .420 -2.045
pa0 0 .362 -2.180
pa .160 .360 -2.177
qu0 0 .508 -2.140
qu .150 .506 -2.140
qa0 0 .376 -2.125
qa .142 .376 -2.125
bb0 0 .255 -2.125
bb3 .160 .255 -2.120
bb2 .400 .285 -2.085
bb1 .610 .312 -2.005
''')
F = {
 'govde:20': ['gb0 g6 ld1 ld0', 'g6 g5 ld1', 'g5 g4 s4 s5 ld1', 'ld0 ld1 lt1 lt0', 'ld1 s5 k0 lt2 lt1', 'lt0 lt1 lp1 lp0'],
 'stop:0': ['lt1 lt2 lp3 lp2 lpm lp1', 'lt2 lo3 lo2 lp3'],
 'govde:23': ['lt2 k0 lo3', 'lo3 k0 k1 lo2', 'lo2 k1 k2', 'lo2 k2 k3 lp3', 'lp3 k3 k3c lp2'],
 'siyah:0': ['lp0 lp1 bt3 bt0', 'lp1 lpm lp2 k3c bt2 bt3'],
 'govde:0': ['k3c k3 bt1 bt2', 'k3 k2 k4 bt1'],
 'govde:7': ['bt0 bt3 bk3 bk0', 'bt3 bt2 bk2 bk3', 'bt2 bt1 bk1 bk2', 'bt1 k4 bk1', 'bk1 k4 k5 bl1', 'bk0 bk3 pu pu0', 'bk3 bk2 bl2 pu', 'bk2 bk1 bl1 bl2', 'pa0 pa bb3 bb0', 'pu bl2 bb2 bb3 pa', 'bl2 bl1 bb1 bb2', 'bl1 k5 k6 bb1'],
 'siyah:7': ['pu0 pu qu qu0', 'pu pa qa qu', 'pa pa0 qa0 qa', 'qu0 qu qa qa0']}
KESKIN = ['bt0 bt3 bt2 bt1 k4', 'bk2 bk1 k4', 'lt0 lt1 lt2 k0']
YUM = 'lp1 lpm lp2 lp3 lo3 lo2 k3c bk1'
def ek(p, o, P, mz):
    from ek import glb, B0
    for yol, h in (('arka', p), ('sag', o)):
        for m, T in glb(f'{B0}/ekler/{yol}.glb').items():
            for t, v in zip(T, yuvar(T, 40)): h.uc(m + (':7' if m in ('metalK', 'egzoz') else ':0'), *t); h.N[-1] = list(v)
def yuvar(T, aci):
    """üçgen çorbası -> açısı küçük komşularla yumuşatılmış köşe normalleri"""
    import numpy as np
    f = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); b = f / np.maximum(np.linalg.norm(f, axis=1, keepdims=True), 1e-15); _, no = np.unique(np.round(T.reshape(-1, 3), 5), axis=0, return_inverse=True); no = no.reshape(-1, 3); N_ = np.zeros_like(T)
    for i in range(len(T)):
        for j in range(3): k = np.where((no == no[i, j]).any(1) & (b @ b[i] > np.cos(np.radians(aci))))[0]; N_[i, j] = f[k].sum(0)
    return N_ / np.linalg.norm(N_, axis=-1, keepdims=True)
