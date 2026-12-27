# kafes -> yumuşak üçgen ağ (bölme ve yazma işlevleri ../aventador/yap.py). python3 kur.py [ag.npz]: yalnız ağ, oyun dosyası yazmaz
import sys, os; B = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [B, B + '/../aventador']
import numpy as np, yap; from kasa import *
def ag(): return yap.kasa()
if __name__ == '__main__':
    M, P, N, derz = ag(); print('üçgen', len(M), 'derz', len(derz)); os.makedirs('/tmp/w', exist_ok=True); np.savez(sys.argv[1] if len(sys.argv) > 1 else '/tmp/w/ag.npz', M=np.array([yap.MZ(m) for m in M]), P=P, N=N)
