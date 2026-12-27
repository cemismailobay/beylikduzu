# kafes -> yumuşak üçgen ağ -> assets/cars/rx7.bin ve _kabart (bölme ve yazma işlevleri ../aventador/yap.py)
# python3 kur.py: yalnız /tmp/w/ag.npz · python3 kur.py oyun: oyun dosyalarını da yazar
import sys, os; B = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [B, B + '/../aventador']
import numpy as np, yap, dikis; from kasa import *
S_ = dict(f=2.11, r=-2.205, y0=.15, h=1.19, W=1.76, zA=.64, zB=-.05, zC=-.86, zD=-1.55, belt=.83, hIn=1.11, hood=.8, tail=.87, wR=.318, wf=1.2125, wr=-1.2125)
yap.PK.update(krom=(.6, .61, .63), egzoz=(.32, .30, .28), perde=(.012, .012, .013))
def oyun(M, P, N, derz):
    mz = np.array([yap.MZ(m) for m in M]); no = np.array([int(m.split(':')[1]) if ':' in m else 0 for m in M]); no[no >= 20] = 0; x = P.mean(1)[:, 0]; no = np.where((no == 1) & (x < 0), 2, np.where((no == 12) & (x < 0), 13, no))
    boya = np.isin(mz, ['govde', 'far', 'stop', 'ayna']); cam = np.isin(mz, ['on_cam', 'yan_cam', 'arka_cam']); d = ~boya & ~cam; U = yap.uvw(P[boya]) / yap.R; U[mz[boya] == 'ayna'] = -1; assert 0 <= U[U >= 0].min() and U.max() <= 1
    par = [('paint', P[boya], N[boya], U, None, no[boya]), ('detail', P[d], N[d], None, np.array([yap.PK[m] for m in mz[d]]), no[d])] + [(g, P[k], N[k], None, None, None) for g, k in (('g0', mz == 'on_cam'), ('g1', mz == 'arka_cam'), ('g2', (mz == 'yan_cam') & (x > 0)), ('g3', (mz == 'yan_cam') & (x < 0)))]
    k = boya & (mz != 'ayna'); yap.doku(P[k], M[k], derz); print(yap.bin_yaz(B0 + '/../../../assets/cars/rx7.bin', par, S_, dict(f=[.47, 2.06, 0], r=list(arka.PLAKA) if hasattr(arka, 'PLAKA') else [.44, -2.215, -.155])))
if __name__ == '__main__':
    M, P, N, derz = dikis.kasa(); print('kasa', len(M), 'derz', len(derz))
    from ek import yapkoy; M2, P2, N2 = yapkoy(P, M); M, P, N = np.concatenate([M, M2]), np.concatenate([P, P2]), np.concatenate([N, N2]); print('toplam', len(M))
    os.makedirs('/tmp/w', exist_ok=True); np.savez('/tmp/w/ag.npz', M=np.array([yap.MZ(m) for m in M]), P=P, N=N)
    if 'oyun' in sys.argv: oyun(M, P, N, derz)
