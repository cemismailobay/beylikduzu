# dört parçayı birleştirir ve birleşimi sınar (python3 kasa.py). Yüz etiketi malzeme:parça
import numpy as np, json, os; from collections import Counter; import iskelet, on, kapi, ust, arka
B0 = os.path.dirname(os.path.abspath(__file__)); V = dict(iskelet.SINIR); F = []; KESKIN = list(iskelet.KESKIN); DUZ = []; YUM = iskelet.YUM.split(); KEMER = iskelet.KEMER; OLCU = iskelet.OLCU
for p in (on, kapi, ust, arka):
    assert not set(p.N) & set(V), (p.__name__, 'aynı ad iki yerde', set(p.N) & set(V)); V.update(p.N); KESKIN += p.KESKIN; DUZ += getattr(p, 'DUZ', []); YUM += p.YUM.split(); F += [(m, s.split()) for m, l in p.F.items() for s in l]
for q in F: assert set(q[1]) <= set(V), (q, 'noktası yok')
def sina():
    h = Counter((a, b) for m, q in F for a, b in zip(q, q[1:] + q[:1])); cift = [e for e, c in h.items() if c > 1]; ac = [e for e in h if (e[1], e[0]) not in h and not (V[e[0]][0] == 0 and V[e[1]][0] == 0)]
    print('ters ya da çift kenar', cift); print('açık kenar', ac); print('kullanılmayan', set(V) - {i for _, q in F for i in q}); return not cift
if __name__ == '__main__': sina()
