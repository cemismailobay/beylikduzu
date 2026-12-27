# RX-7: üç fotoğraftaki noktalardan kameralar (F ön sol, L arka sol, S arka sağ). Pikseller 1440x1080 fotoğrafta; araç ölçüsü fabrika verisi (aks arası 2,425).
import numpy as np, json, os
from scipy.optimize import least_squares
B0 = os.path.dirname(os.path.abspath(__file__)); WH = (1440, 1080); S = '_s'
KR = dict(F1=(150, 200, 2.4), F2=(550, 190, 2.2), L1=(90, 210, 2.4), L2=(590, 210, 2.2), S1=(160, 240, 2.4), S2=(680, 240, 2.4))  # okuma kırpıkları: köşe, büyütme
px = lambda k, x, y: (KR[k][0] + x / KR[k][2], KR[k][1] + y / KR[k][2])
# ad: {kırpık: (x, y)}; sonunda _s olan ad sağ yarıdaki aynası
NOK = {'F': dict(sig=('F2', 888, 755), arf=('F1', 371, 1003), bur=('F1', 357, 1085), dud=('F1', 324, 1450),  lif=('F1', 838, 1003), lif_s=('F1', 212, 827), lir=('F1', 1055, 828), lir_s=('F1', 390, 672), llo=('F1', 960, 1070), llo_s=('F1', 168, 852),
    wsb=('F2', 858, 482), wsb_s=('F2', 32, 410), wst=('F2', 965, 150), wst_s=('F2', 375, 115), wrt=('F2', 1205, 128)),
  'L': dict(sig=('L1', 263, 557), arr=('L2', 1291, 683), ro=('L2', 805, 1110), ri=('L2', 1063, 1072), ri_s=('L2', 1597, 880), kf=('L2', 330, 1030), kr=('L2', 472, 1062), gt=('L2', 1050, 700), gt_s=('L2', 1475, 592),
    dw=('L1', 1048, 490), db=('L1', 770, 960), vt=('L1', 285, 645), vb=('L1', 340, 785), wf=('L2', 508, 585), wr=('L2', 862, 490), wr_s=('L2', 1615, 345), wn=('L2', 832, 605), we=('L2', 1008, 600), eg=('L2', 1605, 1020), bs=('L2', 478, 972), wrt=('L1', 1100, 180)),
  'S': dict(sig_s=('S2', 1293, 472), arr=('S1', 487, 748), ro_s=('S1', 1085, 1158), ro=('S1', 33, 900), ri_s=('S1', 792, 1140), ri=('S1', 125, 968), kf_s=('S2', 294, 1045), kr_s=('S2', 158, 1085), gt_s=('S1', 790, 752), gt=('S1', 240, 662),
    dw_s=('S2', 660, 400), db_s=('S2', 905, 852), vt_s=('S2', 1270, 555), vb_s=('S2', 1240, 675), wf_s=('S1', 1345, 600), wr_s=('S1', 1010, 515), wr=('S1', 60, 402), wn_s=('S1', 1038, 632), we_s=('S1', 820, 655), eg=('S1', 980, 1383), bs_s=('S1', 1345, 1000), wrt_s=('S2', 605, 160))}
ZAYIF = {'gt', 'db', 'wsb', 'wst', 'wrt', 'llo', 'lir', 'bs', 'we', 'wr', 'wf'}
PX = {v: {n: px(*q) for n, q in d.items()} for v, d in NOK.items()}
JANT = [('F', 1, 1, 'F2', (452, 750, 849, 1357)), ('F', 1, -1, 'F2', (1483, 1611, 425, 738)), ('L', 1, -1, 'L1', (1010, 1330, 910, 1473)), ('L', 1, 1, 'L1', (57, 200, 507, 882)), ('S', -1, -1, 'S2', (502, 743, 825, 1345)), ('S', -1, 1, 'S2', (1338, 1443, 425, 770))]
YER = [('F', 1, 1, 'F2', 1412), ('L', 1, -1, 'L1', 1538), ('S', -1, -1, 'S2', 1403)]  # lastiğin yerdeki en alt noktası
N = sorted({n.replace(S, '') for d in PX.values() for n in d}); I = {n: i for i, n in enumerate(N)}; VI = dict(F=0, L=1, S=2)
def R(yaw, pit, rol):
    c, s = np.cos, np.sin; f = np.array([c(pit) * s(yaw), s(pit), c(pit) * c(yaw)]); r = np.array([-c(yaw), 0, s(yaw)]); u = np.cross(r, f); return r * c(rol) + u * s(rol), u * c(rol) - r * s(rol), f
def proj(c, X):
    r, u, f = R(*c[3:6]); w = np.asarray(X) - c[:3]; d = w @ f; F = np.exp(c[6]) * 1000; return np.stack([WH[0] / 2 + c[7] * 100 + F * (w @ r) / d, WH[1] / 2 + c[8] * 100 - F * (w @ u) / d], -1)
def isin(c, p):  # piksel -> (göz, yön)
    r, u, f = R(*c[3:6]); F = np.exp(c[6]) * 1000; d = f + (p[0] - WH[0] / 2 - c[7] * 100) / F * r - (p[1] - WH[1] / 2 - c[8] * 100) / F * u; return c[:3], d / np.linalg.norm(d)
T = np.linspace(0, 2 * np.pi, 73)[:-1]
def daire(x, z, y, r, st=0): return np.stack([x + np.sin(st) * r * np.cos(T), y + r * np.sin(T), z + np.cos(st) * r * np.cos(T)], 1)
def ac(z): return z[:27].reshape(3, 9), z[27:35], z[35:].reshape(-1, 3)  # W: jant yüzü ön/arka x, jant r, lastik R, direksiyon F L S
def res(z, lab=0):
    C, W, X = ac(z); o = []; L = {}
    for v, d in PX.items():
        A = np.array([X[I[n.replace(S, '')]] * ([-1, 1, 1] if n.endswith(S) else [1, 1, 1]) for n in d]); e = proj(C[VI[v]], A) - np.array(list(d.values())); w = np.array([.4 if n.replace(S, '') in ZAYIF else 1 for n in d]); L[v] = dict(zip(d, e.round(1).tolist())); o.append((e * w[:, None]).ravel())
    for v, sg, on, k, b in JANT:
        q = proj(C[VI[v]], daire(sg * W[0 if on > 0 else 1], on * 1.2125, W[3], W[2], W[4 + VI[v]] if on > 0 else 0)); e = np.array([q[:, 0].min(), q[:, 0].max(), q[:, 1].min(), q[:, 1].max()]) - [px(k, b[0], 0)[0], px(k, b[1], 0)[0], px(k, 0, b[2])[1], px(k, 0, b[3])[1]]; o.append(e); L[v]['jant%d' % on] = e.round(1).tolist()
    for v, sg, on, k, y in YER: e = proj(C[VI[v]], daire(sg * (W[0 if on > 0 else 1] - .02), on * 1.2125, W[3], W[3]))[:, 1].max() - px(k, 0, y)[1]; o.append([e * .7]); L[v]['yer'] = round(e, 1)
    pr = [(W[0] - .845) / .02, (W[1] - .86) / .02, (W[2] - .238) / .004, (W[3] - .318) / .004, *(W[4:7] / .1), W[7], *(C[:, 5] / .05), *(C[:, 7:9] / .4).ravel(), (C[1, 6] - C[2, 6]) / .1, X[I['arr']][0] / .001, X[I['arf']][0] / .001, X[I['bur']][0] / .001, X[I['dud']][0] / .001, (X[I['bur']][2] - 2.08) / .015, (X[I['dud']][2] - 2.14) / .015, (X[I['dud']][1] - .13) / .02, (X[I['arr']][2] + 2.06) / .015, *((X - [.5, .6, 0]) * .02).ravel()]
    return L if lab else np.concatenate([np.concatenate(o), pr])
def bak(p, F):
    t = np.array([0, .5, 0]) - p; return [*p, np.arctan2(t[0], t[2]), np.arcsin(t[1] / np.linalg.norm(t)), 0, np.log(F), 0, 0]
if __name__ == '__main__':
    en = None
    for F0 in (1.2,):
        k = F0 / 1.1; z = np.concatenate([bak(np.array([2.2, 1.7, 3.8]) * k, F0), bak(np.array([2.8, 1.7, -3.6]) * k, F0), bak(np.array([-2.8, 1.7, -3.6]) * k, F0), [.845, .86, .238, .318, 0, 0, 0, 0]])
        X = np.tile([.6, .6, 0.], (len(N), 1))
        for n in N: X[I[n]][2] = -2 if n in PX['S'] and n not in ('sig', 'db', 'dw', 'vt', 'vb') else 1 if n != 'dw' else -.5
        X[I['eg']][0] = -.4; z = np.concatenate([z, X.ravel()]); r = least_squares(lambda q: res(q) * .2, z, x_scale='jac', max_nfev=300, loss='soft_l1'); r = least_squares(res, r.x, x_scale='jac', max_nfev=300, loss='linear'); print(F0, round(r.cost, 1))
        if en is None or r.cost < en.cost: en = r
    C, W, X = ac(en.x); print(C.round(3), np.exp(C[:, 6]) * 1000, W.round(4), sep='\n')
    for n in N: print(n, X[I[n]].round(3))
    for v, d in res(en.x, 1).items(): print(v, d)
    json.dump(dict(WH=WH, C=C.tolist(), teker=dict(on_x=W[0], arka_x=W[1], jant_r=W[2], R=W[3]), P={n: X[I[n]].round(4).tolist() for n in N}), open(B0 + '/cam.json', 'w'))
