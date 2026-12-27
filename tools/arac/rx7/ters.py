# yumuşak ağda ters dönmüş ya da katlanmış üçgen arar: python3 ters.py (kur.py'den sonra)
import numpy as np; D = np.load('/tmp/w/ag.npz'); P, N, M = D['P'], D['N'], D['M']; n = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); al = np.linalg.norm(n, axis=1); n /= np.maximum(al, 1e-12)[:, None]; k = ((n[:, None] * N).sum(2).min(1) < .2) & (al > 1e-7)
print('ters/katlı üçgen', k.sum()); [print(m, p.mean(0).round(3), round(a * 5e5, 1), 'mm2') for m, p, a in sorted(zip(M[k], P[k], al[k]), key=lambda t: -t[2])[:25] if p.mean(0)[0] > -1e-6]
