# kasaya oturan ekler: cam çerçeveleri, silecek, arma, sinyal, çamurluk hava çıkışı, taban. Parça dosyalarının kendi ekleri: <parça>.ek(p, P, M) varsa çağrılır (p: Parca, sol yarı p.*, iki yan için o.*)
import glob, struct; from kasa import *; from yap import birim, MZ; from detay import Parca, cerceve, kenar; from cam import isin, px
CM = dict(zip('FLS', np.array(json.load(open(B0 + '/cam.json'))['C']))); a = np.array
def isinla(k, piksel, P):
    """kırpık pikseli (cam.KR) ya da 'F','L','S' + fotoğraf pikseli -> kasanın ilk kesişen noktası ve dış yönü"""
    o, d = isin(CM[k[0]], piksel if len(k) == 1 else px(k, *piksel)); e1, e2 = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]; h = np.cross(d, e2); q_ = (e1 * h).sum(1); q_ = np.where(np.abs(q_) < 1e-12, 1e-12, q_); s = o - P[:, 0]; w = (s * h).sum(1) / q_; q = np.cross(s, e1); v = (q @ d) / q_; t = (e2 * q).sum(1) / q_; t[(w < -1e-4) | (v < -1e-4) | (w + v > 1.0001) | (t < 0)] = 1e9; i = int(t.argmin())
    assert t[i] < 1e8, ('ıska', k, piksel); n = birim(np.cross(e1[i], e2[i])); return o + d * t[i], n * (-1 if n @ d > 0 else 1)
def glb(yol):
    """Sculta GLB -> {malzeme: (n,3,3)} oyun ekseninde (GLB zaten y yukarı)"""
    d = open(yol, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; j = json.loads(d[20:20 + n]); b = d[28 + n:]; O = {}
    def oku(i): c = j['accessors'][i]; v = j['bufferViews'][c['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[c['componentType']]; k = {'VEC3': 3, 'SCALAR': 1}[c['type']]; return np.frombuffer(b, t, c['count'] * k, v.get('byteOffset', 0) + c.get('byteOffset', 0)).reshape(-1, k)
    for m in j['meshes']:
        for p in m['primitives']: ad = j['materials'][p['material']]['name'] if 'material' in p else 'siyah'; P = oku(p['attributes']['POSITION']).astype(float); I = oku(p['indices']).ravel(); O.setdefault(ad, []).append(P[I].reshape(-1, 3, 3))
    return {k: np.concatenate(v) for k, v in O.items()}
def yama(p, m, k, piksel, P, kalk=.0025): q = [isinla(k, v, P) for v in piksel]; p.cok(m, [x + n * kalk for x, n in q], sum(n for _, n in q)); return q
def mazda(p, c, n, r, m='krom'):
    """Mazda arması: oval halka ve kanat; c merkez, n dış yön"""
    n = birim(a(n, float)); ux = birim(np.cross([0, 1, 0], n)); uy = np.cross(n, ux); K = lambda x, y, h=.004: c + ux * x * r + uy * y * r * .8 + n * h; T = np.linspace(0, 2 * np.pi, 29)[:-1]; dis = a([K(np.cos(t), np.sin(t)) for t in T]); ic = a([K(np.cos(t) * .84, np.sin(t) * .82) for t in T]); p.serit(m, dis, ic, lambda _: n); p.serit(m, dis, a([K(np.cos(t) * 1.03, np.sin(t) * 1.03, -.003) for t in T]), lambda q: q - c)
    y = [(-.86, .34), (-.55, .42), (-.22, .22), (0, -.12), (.22, .22), (.55, .42), (.86, .34)]; al = [(-.80, .10), (-.52, .22), (-.27, .02), (0, -.38), (.27, .02), (.52, .22), (.80, .10)]
    for i in range(6): p.cok(m, [K(*al[i], .005), K(*al[i + 1], .005), K(*y[i + 1], .005), K(*y[i], .005)], n)
def yapkoy(P, M):
    p, o = Parca(), Parca(); mz = a([MZ(m) for m in M]); bol = lambda k: P[mz == k]
    cerceve(o, 'siyah', bol('on_cam'), .030, ic=.002); cerceve(o, 'siyah', bol('arka_cam'), .028, ic=.002)
    # silecekler: ön fotoğraftaki yerinden (sağ dümenli araba; kollar soldan direksiyona göre aynalanır)
    def cubuk(m, k, pl, w, h, tepe=.004):
        q = [isinla(k, v, P) for v in pl]; q = [(x * [-1, 1, 1], n * [-1, 1, 1]) for x, n in q]; X = [x + n * tepe for x, n in q]
        for (x, y), (_, n) in zip(zip(X, X[1:]), q):
            t = birim(np.cross(n, y - x)) * w / 2; u = n * h; o.cok(m, [x - t + u, y - t + u, y + t + u, x + t + u], n); o.cok(m, [x - t, y - t, y - t + u, x - t + u], -t); o.cok(m, [x + t, y + t, y + t + u, x + t + u], t)
    for hat in ([(66, 402), (140, 399), (232, 399), (300, 418), (372, 436)], [(420, 462), (520, 452), (650, 430), (720, 438), (846, 446)]): cubuk('siyah', 'F2', hat, .016, .014)
    # armalar, ön çamurluktaki turuncu sinyal
    for k, v, r in (('F1', (371, 1003), .055), ('S1', (487, 748), .052)): c, n = isinla(k, v, P); c[0] = 0; mazda(o, c, n * [0, 1, 1], r)
    yama(p, 'turuncu', 'F', [(942.5, 537), (946.5, 530.5), (952.5, 526.5), (960, 523), (964, 525.5), (963, 532), (958, 537), (951.5, 541), (946, 543), (943.3, 541.5)], P)
    # taban: altı boş görünmesin
    for s in (1, -1): o.cok('koyu', [a([0, .155, 2.03]), a([s * .66, .150, 1.88]), a([s * .60, .150, -1.80]), a([0, .20, -1.98])], (0, -1, 0)); o.cok('koyu', [a([s * .60, .152, .87]), a([s * .77, .165, .87]), a([s * .77, .165, -.87]), a([s * .60, .152, -.87])], (0, -1, 0))
    # direk dibindeki ince üçgenin içi: boya tek yüzlü, içeriden çimen görünmesin (y0 p0 wsb)
    U = a([V[k] for k in ('y0', 'p0', 'wsb')]); n = np.cross(U[1] - U[0], U[2] - U[0]); n /= np.linalg.norm(n); n *= np.sign(n[0]); p.cok('siyah', list(U + (U - U.mean(0)) * .06 - n * .008), -n)
    for q in (on, kapi, ust, arka):
        if hasattr(q, 'ek'): q.ek(p, o, P, mz)
    p.ayna(); return a([m if ':' in m else m + ':0' for m in p.M + o.M]), a(p.P + o.P), a(p.N + o.N)
