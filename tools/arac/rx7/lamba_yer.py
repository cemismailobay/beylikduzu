# lamba köşeleri: fotoğraf pikseli -> kasa ağı -> ../lamba/rx7.json. Kasa ağı değişince: python3 kur.py && python3 lamba_yer.py && node ../../lamba.mjs rx7
import json; import numpy as np; from cam import isin, B0
D = np.load('/tmp/w/ag.npz'); M, P = D['M'], D['P']; C = dict(zip('FLS', np.array(json.load(open(B0 + '/cam.json'))['C'])))
C['G'] = np.array([9.334343, 0.707874, 10.19554, -2.39393, 0.004395, -3e-06, 1.711928, 0, 0])  # gümüş araba (burun): fotoğraf yatay çevrilir, OKU.md
KES = dict(on=('G', 465, 265, 20), st=('S', 430, 470, 5), ta=('S', 480, 690, 1000 / 140), ya=('S', 735, 662, 8))
PX = dict(on=[(135, 330), (195, 250), (500, 255), (850, 272), (1150, 335), (1285, 430), (1235, 515), (800, 535), (420, 522), (235, 455)],
    st=[(400, 330), (800, 420), (1290, 580), (1475, 610), (1250, 740), (800, 720), (500, 640)],
    ta=[(75, 200), (130, 85), (850, 150), (940, 230), (800, 310), (180, 300)], ya=[(95, 270), (110, 215), (500, 80), (540, 130), (480, 240), (130, 325)])
e1, e2 = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]
def carp(k, p):
    o, d = isin(C[k], p); h = np.cross(d, e2); a = (e1 * h).sum(1); a = np.where(np.abs(a) < 1e-12, 1e-12, a); s = o - P[:, 0]; w = (s * h).sum(1) / a; q = np.cross(s, e1); v = (q @ d) / a; t = (e2 * q).sum(1) / a
    t[(w < 0) | (v < 0) | (w + v > 1) | (t < 0)] = 1e9; i = int(t.argmin()); return (o + d * t[i], M[i]) if t[i] < 1e8 else (None, '-')
if __name__ == '__main__':
    K = {}
    for ad, (k, x0, y0, b) in KES.items():
        K[ad] = []
        for x, y in PX[ad]:
            q, m = carp(k, ((679 - x0 - x / b) * 2.35641 - 80, (y0 + y / b) * 2.35641 + 8) if k == 'G' else (x0 + x / b, y0 + y / b)); assert q is not None and m in ('govde', 'far', 'stop', 'siyah'), (ad, x, y, m)
            K[ad].append([x, y, *[round(abs(float(v)), 4) for v in q]])
        q = np.array(K[ad])[:, 2:]; u = (q[:, 0] - q[:, 2]) * .5 ** .5; print(ad, 'u', u.min().round(3), u.max().round(3), 'y', q[:, 1].min().round(3), q[:, 1].max().round(3), 'x', q[:, 0].min(), 'z', q[:, 2].min(), 'orta', q.mean(0).round(3))
    json.dump(K, open(B0 + '/../lamba/rx7.json', 'w'))
