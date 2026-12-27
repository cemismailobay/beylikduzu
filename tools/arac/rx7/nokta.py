# Fotoğraf pikselleri + bilinen eksen değerleri -> 3B nokta. Satır: ad  [kırpık:x,y ...]  [x=.. y=.. z=.. (~sapma)]. S'deki pikseller sağ yarıdır, aynalanır.
from cam import *
CM = dict(zip('FLS', np.array(json.load(open(B0 + '/cam.json'))['C'])))
def coz(satir, uyar=9):
    V = {}
    for l in satir.strip().splitlines():
        ad, *k = l.split('#')[0].split()
        if not ad: continue
        P, Q = [], [(i, .5 if i == 1 else 0, 3.) for i in range(3)]
        for q in k:
            if '=' in q: e, v = q.split('='); v, s = (v.split('~') + ['.004'])[:2]; Q.append(('xyz'.index(e), float(v), float(s)))
            else: c, v = q.split(':'); sag = c[0] == 'S' or c.endswith('s'); c = c.rstrip('s'); P.append((CM[c[0]], px(c, *map(float, v.split(','))), sag))
        f = lambda X: np.concatenate([*[(proj(c, X * [-1, 1, 1] if s else X) - p) / 2.5 for c, p, s in P], [(X[i] - v) / s for i, v, s in Q]]) if P else np.array([(X[i] - v) / s for i, v, s in Q])
        b = {i: v for i, v, s in Q}; r = least_squares(f, [b.get(i, 0) for i in range(3)]).x; V[ad] = np.where(np.abs(r) < 1e-4, 0, r)
        h = [round(float(np.hypot(*(proj(c, r * [-1, 1, 1] if s else r) - p))), 1) for c, p, s in P]
        if max(h, default=0) > uyar: print('sapma px', ad, h, r.round(3))
    return V
if __name__ == '__main__':
    import sys
    for k, v in coz(sys.stdin.read(), 4).items(): print(k, *v.round(3))
