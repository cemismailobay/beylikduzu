# Erkek saç modelleri (hikâye karakterleri): saçlı deriden çıkan tutamlar, her tutam birkaç şerit. Doku kadın saçıyla ortak (kadin_sac.webp), Blender gerekmez.
# python tools/karakter/erkek_sac.py [model ...] → assets/chars/erkek_sac_*.glb (gerekli: numpy scipy pillow). Dosya değişince game.js CHR_V artar
# Köşe rengi: içteki katlar koyu (gölge). uv: u şerit cinsi (4 cins), v kökten uca. Eksen oyunun ekseni: x sol, y yukarı, z ön
import sys, os, json, struct, tempfile, time, numpy as np
from scipy.spatial import cKDTree
from scipy.ndimage import map_coordinates
from PIL import Image
KOK = os.path.dirname(os.path.abspath(__file__)) + '/../../assets/chars/'; OLC = 2.; T0 = time.time(); de = lambda *a: print('%5.1f sn' % (time.time() - T0), *a, flush=True)
TUR = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; ADET = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def oku(y):
    d = open(y, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); return J, d[28 + n:]
def dizi(J, B, i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(TUR[a['componentType']]); k = ADET[a['type']]; r = np.ndarray((a['count'], k), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', t.itemsize * k), t.itemsize)).astype(float)
    return r / {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a['componentType']] if a.get('normalized') else r
J, B = oku(KOK + 'erkek.glb'); AG = {}
for nd in J['nodes']:
    if 'mesh' in nd: p = J['meshes'][nd['mesh']]['primitives'][0]; A = p['attributes']; AG[nd['name']] = (dizi(J, B, A['POSITION']) * OLC, dizi(J, B, A['TEXCOORD_0']) * OLC, dizi(J, B, p['indices']).astype(int).reshape(-1, 3))
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); rng = np.random.default_rng(5)
def ornek(V, T, n, *ek):  # yüzeyden eşit dağılmış noktalar
    N = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); a = np.linalg.norm(N, axis=1); i = rng.choice(len(T), n, p=a / a.sum()); u, w = rng.random(n), rng.random(n); k = u + w > 1; u[k], w[k] = 1 - u[k], 1 - w[k]; f = lambda A: A[T[i, 0]] * (1 - u - w)[:, None] + A[T[i, 1]] * u[:, None] + A[T[i, 2]] * w[:, None]
    return (f(V), nrm(N)[i], *(f(e) for e in ek))
# başın uzaklık haritası: 4 mm ızgara, [uzaklık, dış yön]
O = np.array([-.16, 1.44, -.20]); H = .004; BOY = (81, 111, 93); ONB = os.path.join(tempfile.gettempdir(), 'erkek_sac_%d.npy' % int(os.path.getmtime(KOK + 'erkek.glb')))
if os.path.exists(ONB): SD = np.load(ONB)
else:
    P_, N_ = ornek(*(AG['kafa'][k] for k in (0, 2)), 200000); G = np.stack(np.meshgrid(*[np.arange(b) for b in BOY], indexing='ij'), -1).reshape(-1, 3) * H + O; d, i = cKDTree(P_).query(G, k=6, workers=-1); q = (P_[i] * (1 / (d + 1e-4))[..., None]).sum(1) / (1 / (d + 1e-4)).sum(1)[:, None]; n = nrm(N_[i].sum(1)); s = ((G - q) * n).sum(1); s = np.where(np.abs(s) < d[:, 0] * .5, np.sign(s) * d[:, 0], s); SD = np.c_[s, n].reshape(*BOY, 4); np.save(ONB, SD)
de('uzaklık haritası')
def yuzey(p): c = ((p - O) / H).T; r = np.stack([map_coordinates(SD[..., k], c, order=1, mode='nearest') for k in range(4)], 1); return r[:, 0], nrm(r[:, 1:])
KB = np.asarray(Image.open(KOK + 'erkek_kafa_kabart.webp'))[..., 3] / 255.
def kokler(ara, kural=None, n=40000, esik=.5):  # saçlı deride eşit aralıklı kökler
    P, N, U = ornek(AG['sac'][0], AG['sac'][2], n, AG['sac'][1]); a = KB[np.clip((U[:, 1] * KB.shape[0]).astype(int), 0, KB.shape[0] - 1), np.clip((U[:, 0] * KB.shape[1]).astype(int), 0, KB.shape[1] - 1)]; P = P[((a - .65) / .35 > esik) & (np.abs(P[:, 0]) < .1)]
    if kural: P = P[kural(P)]
    al = np.ones(len(P), bool)
    for i, L in enumerate(cKDTree(P).query_ball_point(P, ara)):
        if al[i]: al[[j for j in L if j > i]] = False
    return P[al]
def buyut(P, yon, boy, yuk, tar, yer=.55, agir=.25, kes=None, adim=40, kokY=.12, uc=1.):
    """tutam yolları, hepsi birden. yon: kökte çıkış yönü, boy: uzunluk (m), yuk: deriden yükseklik, tar(p): tarama yönü, kes(p): True olunca tutam biter, uc: ucun yüksekliği (1: aynı kalır, küçüğü içeri kapanır)"""
    n0 = len(P); st = boy / adim; p = P.copy(); s, n = yuzey(p); v = nrm(yon); uca = np.c_[p[:, 0] * 0, rng.normal(0, .0065, n0) + .012 * (rng.random(n0) < .12), p[:, 0] * 0]; L = [p.copy()]; NL = [n.copy()]; son = np.full(n0, adim)
    for k in range(adim):
        s, n = yuzey(p); t = (k + 1) / adim; h = yuk * (kokY + (1 - kokY) * ss(0, .42, t)) * (1 + (uc - 1) * ss(.5, 1, t)); et = tar(p); et = et - n * (et * n).sum(1, keepdims=True) * .8; g = np.array([0, -1., 0]); f = nrm(et * yer + g * agir * ss(.1, .9, t) + n * np.clip((h - s) / .012, -1.4, 1.4)[:, None]); v = nrm(v * .72 + f * .28); p = p + v * st[:, None]; s, n = yuzey(p); alt = np.minimum(.0025, yuk); w = s < alt; p[w] += n[w] * (alt - s)[w, None]
        if kes is not None: son = np.where((son == adim) & kes(p + uca), k, son)
        L.append(p.copy()); NL.append(n.copy())
    return np.stack(L, 1), np.stack(NL, 1), np.maximum(son, 6)
class Sac:
    def __init__(s): s.P, s.N, s.F, s.U, s.R, s.T, s.n = [], [], [], [], [], [], 0
    def serit(s, P, N, en, cins, ton, ns=9, bur=0., uc=.35, v1=1.):  # P: (m, 3) orta çizgi
        L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; t = np.linspace(0, 1, ns); al = lambda A: np.stack([np.interp(t * L[-1], L, A[:, i]) for i in range(3)], 1); P, N = al(P), nrm(al(N)); F = nrm(np.gradient(P, axis=0)); Y = nrm(np.cross(F, N)); a = bur * ss(0, .3, t); Y = Y * np.cos(a)[:, None] + nrm(np.cross(Y, F)) * np.sin(a)[:, None]
        g = en * np.interp(t, [0, .15, .6, 1], [.7, 1, 1, uc]) / 2; HN = nrm(np.stack([P[:, 0], np.clip(P[:, 1] - 1.70, -.03, .1), P[:, 2] + .025], 1)); Nn = nrm(np.cross(F, Y)); Nn *= np.sign((Nn * HN).sum(1, keepdims=True) + 1e-6); N = nrm(Nn * .32 + HN * .68)
        for i in range(ns):
            for y in (-1, 1): s.P.append(P[i] + Y[i] * y * g[i]); s.N.append(nrm(N[i] + Y[i] * y * .12)); s.F.append(F[i]); s.U.append(((cins + .5 + y * .47) / 4, t[i] * v1)); s.R.append(ton[0] + (ton[1] - ton[0]) * min(1, t[i] * 1.6))
        for i in range(ns - 1): k = s.n + i * 2; s.T += [(k, k + 1, k + 2), (k + 1, k + 3, k + 2)]
        s.n += ns * 2
def bukle(P, N, r, adim, faz, el):  # orta çizgiye helezon: r yarıçap, adim bir turun boyu
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; F = nrm(np.gradient(P, axis=0)); Y = nrm(np.cross(F, N)); a = el * 6.2832 * L / adim + faz; g = r * ss(.0, .022, L); return P + (Y * np.cos(a)[:, None] + N * (np.sin(a) * .8 + .2)[:, None]) * g[:, None], nrm(N * .55 + (Y * np.cos(a)[:, None] + N * np.sin(a)[:, None]) * .75)
def yay(P, son):  # kesilen tutamın kendi parçası, sık örneklenmiş
    P = P[:son + 1]; t = np.linspace(0, len(P) - 1, 60); return np.stack([np.interp(t, np.arange(len(P)), P[:, i]) for i in range(3)], 1)
tepe = np.array([.012, 1.808, -.062])  # saçın döndüğü yer
def tara(ayir=0., on=1.):  # tepeden dışa; önde öne, yanda aşağı
    def f(p): d = p - tepe; d = d * [1, .35, 1]; d[:, 0] += -ayir * ss(-.02, .06, p[:, 2]) * .06; d[:, 2] *= np.where(d[:, 2] > 0, on, 1); return nrm(d)
    return f
# ---- dört model
def tutamlar(G, K, Pn, son, r, adim, en, ton, cins, ns, serit=2, bur=.5, uc=.35, v1=1.):
    P, N = Pn
    for i in range(len(K)):
        p, n = yay(P[i], son[i]), yay(N[i], son[i]); faz = rng.random() * 6.28; el = 1 if rng.random() < .5 else -1; ri = r[i] * (.7 + .6 * rng.random()); ad = adim * (.8 + .5 * rng.random()); tn = rng.random() * .10
        for k in range(serit): q, m = bukle(p, n, ri * (1 + .25 * k), ad, faz + k * .7, el) if ri > 0 else (p + nrm(np.cross(n[0], p[-1] - p[0])) * (k - (serit - 1) / 2) * en * .5, n); G.serit(q, nrm(m), en * (.8 + .4 * rng.random()) * (1 - .22 * k), cins[min(k, len(cins) - 1)], (ton[0] - tn + .08 * k, min(1., ton[1] - tn + .10 * k)), ns, (rng.random() - .5) * 2 * bur, uc, v1)
def alt(G, ara, yuk, boy, en=.020, kes=None, tar_=None, ton=(.34, .50)):  # iç dolgu: aralardan deri görünmesin
    K = kokler(ara); s, n = yuzey(K); t = tar_ or tara(); P, N, son = buyut(K, n * .5 + t(K), np.full(len(K), boy), np.full(len(K), yuk), t, kes=kes); tutamlar(G, K, (P, N), son, np.zeros(len(K)), .1, en, ton, (0,), 6, 1, .15, .8)
def kesim(on, yan, arka, kulak=.0):  # [alında, şakakta, ensede] saçın indiği yükseklik
    def f(p): z = p[:, 2]; ax = np.abs(p[:, 0]); y = np.where(z > .045, on + (yan - on) * ss(.045, .075, ax) * ss(.09, .05, z), np.where(z > -.045, yan, yan + (arka - yan) * ss(-.045, -.085, z))); return p[:, 1] < y
    return f
def dagin():  # büyük, dağınık dalgalar: alna iner, kulağın üstünü örter
    G = Sac(); kes = kesim(1.724, 1.674, 1.592); alt(G, .0130, .015, .080, .026, kes)
    for ara, yuk, boy, r, adim, en, ton, ns in ((.0175, .018, .110, .0030, .110, .0170, (.42, .62), 7), (.0170, .027, .140, .0048, .100, .0125, (.58, .88), 9), (.0195, .034, .145, .0062, .090, .0100, (.72, 1.), 10)):
        K = kokler(ara); s, n = yuzey(K); m = len(K); u = ss(1.66, 1.79, K[:, 1]); on = ss(.02, .07, K[:, 2]); t = tara(.55, 1.5); sap = nrm(rng.normal(size=(m, 3))) * .26; h = yuk * (.46 + .54 * u) * (.8 + .4 * rng.random(m)) * (1 - .25 * on); P, N, son = buyut(K, n * (1.1 - .5 * on)[:, None] + t(K) * .8 + sap, boy * (.55 + .45 * u) * (.8 + .35 * rng.random(m)), h, lambda p: nrm(t(p) + sap * .9), agir=.42, kes=kes, uc=.55); tutamlar(G, K, (P, N), son, np.full(m, r), adim, en, ton, (1, 2, 2), ns, 2, .25, .5)
    return G
def bukleli():  # parlak, iri bukleler: alnın üstünde kıvrılır, yanlar daha kısa
    G = Sac(); kes = kesim(1.744, 1.682, 1.600); alt(G, .0130, .010, .055, .022, kes)
    for ara, yuk, boy, r, adim, en, ton, ns in ((.0180, .012, .070, .0050, .060, .0150, (.42, .66), 8), (.0180, .020, .105, .0085, .058, .0120, (.58, .90), 11), (.0230, .026, .115, .0105, .054, .0095, (.72, 1.), 12)):
        K = kokler(ara); s, n = yuzey(K); m = len(K); u = ss(1.68, 1.785, K[:, 1]); on = ss(.02, .07, K[:, 2]); t = tara(.6, 1.4); sap = nrm(rng.normal(size=(m, 3))) * .32; h = yuk * (.36 + .64 * u) * (.8 + .4 * rng.random(m)) * (1 - .15 * on); P, N, son = buyut(K, n * (1 - .4 * on)[:, None] + t(K) * .7 + sap, boy * (.42 + .58 * u) * (.8 + .35 * rng.random(m)), h, lambda p: nrm(t(p) + sap), agir=.36, kes=kes, uc=.6); tutamlar(G, K, (P, N), son, np.full(m, r), adim, en, ton, (1, 2, 2), ns, 2, .25, .5)
    return G
def kisa(yon, kat, ust, kes, agir, uc, kabar, dag):  # yanı kısa kesim: üstte aynı yöne taranmış düz tutamlar, komşular aynı uca toplanır
    G = Sac()
    for ara, yuk, boy, en, ton, cins, r in kat:
        K = kokler(ara, ust); s, n = yuzey(K); m = len(K); u = ss(1.725, 1.782, K[:, 1]); C = kokler(.021, ust); g = cKDTree(C).query(K)[1]; sp = nrm(rng.normal(size=(len(C), 3))) * dag; sb = .8 + .4 * rng.random(len(C)); sap = sp[g] + (C[g] - K) * 9 + nrm(rng.normal(size=(m, 3))) * dag * .25
        P, N, son = buyut(K, n * kabar + yon(K) * .8 + sap, boy * (.40 + .60 * u) * sb[g] * (.9 + .2 * rng.random(m)), yuk * (.25 + .75 * u) * sb[g], lambda p: nrm(yon(p) + sap), agir=agir, kes=kes, uc=uc); tutamlar(G, K, (P, N), son, np.full(m, r), .09, en, ton, cins, 6, 1, .08, .55)
    return G
def one():  # öne ve sola taranmış, kâkülü alna değen kısa saç
    t = lambda p: nrm(np.c_[.34 + p[:, 0] * 2.5, np.full(len(p), -.05), .95 * ss(-.14, -.06, p[:, 2]) - .3]); return kisa(t, ((.0085, .008, .050, .0140, (.42, .62), (1,), .0), (.0078, .015, .062, .0100, (.56, .84), (2,), .0012), (.0092, .021, .068, .0085, (.70, 1.), (2,), .0020)), lambda p: p[:, 1] > 1.730, kesim(1.747, 1.60, 1.58), .16, .75, .9, .30)
def yukari():  # yukarı ve arkaya fırçalanmış, uçları dağınık
    t = lambda p: nrm(np.c_[-.25 + p[:, 0] * 5., np.full(len(p), .50), np.where(p[:, 2] > .035, .05, -.8)]); return kisa(t, ((.0085, .011, .050, .0140, (.42, .62), (1,), .0), (.0078, .022, .064, .0100, (.56, .84), (2,), .0012), (.0092, .030, .070, .0085, (.70, 1.), (2,), .0020)), lambda p: p[:, 1] > 1.728, None, .0, 1., 1.3, .30)
MODEL = {'dagin': dagin, 'bukleli': bukleli, 'one': one, 'yukari': yukari}
def yaz(ad, G):
    P, N, F, U, R = (np.array(a, float) for a in (G.P, G.N, G.F, G.U, G.R)); T = np.array(G.T); kutu = bytearray(); BV, AC = [], []; JA = [J['nodes'][j]['name'] for j in J['skins'][0]['joints']]
    def ekle(a, tur, kod, norm=False, adim=None, sinir=None):
        kutu.extend(b'\0' * (-len(kutu) % 4)); BV.append(dict(buffer=0, byteOffset=len(kutu), byteLength=a.nbytes, **({'byteStride': adim} if adim else {}))); AC.append(dict(bufferView=len(BV) - 1, componentType=kod, count=len(a), type=tur, **({'normalized': True} if norm else {}), **(dict(min=sinir[0], max=sinir[1]) if sinir else {}))); kutu.extend(a.tobytes()); return len(AC) - 1
    pq = np.c_[np.round(P / OLC * 32767), np.zeros(len(P))].astype('<i2'); yon = lambda A: np.c_[np.round(nrm(A) * 127), np.zeros(len(A))].astype('i1'); W = np.tile(np.array([255, 0, 0, 0], 'u1'), (len(P), 1)); Jn = np.tile(np.array([JA.index('Head'), 0, 0, 0], 'u1'), (len(P), 1))
    A = dict(POSITION=ekle(pq, 'VEC3', 5122, True, 8, (pq[:, :3].min(0).tolist(), pq[:, :3].max(0).tolist())), NORMAL=ekle(yon(N), 'VEC3', 5120, True, 4), _YON=ekle(yon(F), 'VEC3', 5120, True, 4), TEXCOORD_0=ekle(np.round(U / OLC * 32767).astype('<i2'), 'VEC2', 5122, True, 4), COLOR_0=ekle(np.repeat(np.round(np.clip(R, .03, 1) * 255).astype('u1')[:, None], 4, 1), 'VEC4', 5121, True, 4), JOINTS_0=ekle(Jn, 'VEC4', 5121, False, 4), WEIGHTS_0=ekle(W, 'VEC4', 5121, True, 4)); ix = ekle(T.astype('<u2').ravel(), 'SCALAR', 5123)
    nd = [n for n in J['nodes'] if 'mesh' not in n]; sk = J['skins'][0]; ib = ekle(dizi(J, B, sk['inverseBindMatrices']).astype('<f4'), 'MAT4', 5126); kok = [i for i in J['scenes'][0]['nodes'] if i < len(nd)]; kutu.extend(b'\0' * (-len(kutu) % 4))
    j = dict(asset={'version': '2.0', 'generator': 'erkek_sac.py', 'extras': {'paket': OLC}}, scene=0, scenes=[{'nodes': kok + [len(nd)]}], nodes=nd + [{'name': 'sac_' + ad, 'mesh': 0, 'skin': 0}], meshes=[{'name': 'sac_' + ad, 'primitives': [{'attributes': A, 'indices': ix, 'material': 0}]}], materials=[{'name': 'sac'}], skins=[{**sk, 'inverseBindMatrices': ib}], accessors=AC, bufferViews=BV, buffers=[{'byteLength': len(kutu)}])
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); y = f'{KOK}erkek_sac_{ad}.glb'; open(y, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(kutu)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(kutu), b'BIN\0') + bytes(kutu)); de(ad, 'köşe', len(P), 'üçgen', len(T), os.path.getsize(y) // 1024, 'KB'); assert len(P) < 65536
if __name__ == '__main__':
    for ad in sys.argv[1:] or MODEL: rng = np.random.default_rng(5); yaz(ad, MODEL[ad]())
