# Hikâye karakterlerinin iki üstü, var olan kıyafetlerden dikilir (Blender gerekmez): kapson = kazak gövdesi + hırkanın kapüşonu ve ipi + kanguru cep; yarim = kazak gövdesi + devrik yaka + göğse kadar açık fermuar
# python tools/karakter/hikaye_kiyafet.py → assets/chars/hikaye_kiyafet.glb (gerekli: numpy scipy). Yalnız hikâye menüsü açılınca iner. Dosya değişince game.js CHR_V artar
import os, json, struct, numpy as np
from scipy.spatial import cKDTree
KOK = os.path.dirname(os.path.abspath(__file__)) + '/../../assets/chars/'; TUR = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5126: '<f4'}; ADET = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
d = open(KOK + 'erkek_kiyafet.glb', 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); B = d[28 + n:]; OLC = J['asset']['extras']['paket']; MAT = [m['name'] for m in J['materials']]
def dizi(i): a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; t = np.dtype(TUR[a['componentType']]); k = ADET[a['type']]; r = np.ndarray((a['count'], k), t, B, v.get('byteOffset', 0) + a.get('byteOffset', 0), (v.get('byteStride', t.itemsize * k), t.itemsize)).astype(float); return r / {5120: 127, 5121: 255, 5122: 32767, 5123: 65535}[a['componentType']] if a.get('normalized') else r
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
NK = len(J['skins'][0]['joints'])
class Ag:  # köşe satırı: konum 3, yön 3, uv 2, kemik payları NK
    def __init__(s, A, I): s.A, s.I = A, I
    P = property(lambda s: s.A[:, :3])
    def sec(s, m): return Ag(s.A, s.I[m]).topla()
    def topla(s): u, i = np.unique(s.I, return_inverse=True); return Ag(s.A[u], i.reshape(-1, 3))
    def kopya(s): return Ag(s.A.copy(), s.I.copy())
def al(ad, mat):
    for nd in J['nodes']:
        if nd.get('name') == ad and 'mesh' in nd:
            for p in J['meshes'][nd['mesh']]['primitives']:
                if MAT[p['material']] == mat:
                    a = p['attributes']; P = dizi(a['POSITION']) * OLC; W = np.zeros((len(P), NK)); j = dizi(a['JOINTS_0']).astype(int); w = dizi(a['WEIGHTS_0'])
                    for k in range(4): np.add.at(W, (np.arange(len(P)), j[:, k]), w[:, k])
                    return Ag(np.c_[P, dizi(a['NORMAL']), dizi(a['TEXCOORD_0']) * OLC, W], dizi(p['indices']).astype(int).reshape(-1, 3))
def birlestir(*L): k = np.cumsum([0] + [len(a.A) for a in L]); return Ag(np.concatenate([a.A for a in L]), np.concatenate([a.I + q for a, q in zip(L, k)]))
def kirp(G, f):  # f(P) < 0 olan taraf kalır, sınırdaki üçgen tam çizgiden kesilir
    F = f(G.P); A = list(G.A); T = []; H = {}
    def ara(i, j):
        k = (min(i, j), max(i, j))
        if k not in H: t = F[i] / (F[i] - F[j]); A.append(G.A[i] * (1 - t) + G.A[j] * t); H[k] = len(A) - 1
        return H[k]
    for t in G.I:
        ic = [F[i] < 0 for i in t]; c = []
        if all(ic): T.append(t); continue
        if not any(ic): continue
        for k in range(3):
            i, j = t[k], t[(k + 1) % 3]
            if F[i] < 0: c.append(i)
            if (F[i] < 0) != (F[j] < 0): c.append(ara(i, j))
        T += [(c[0], c[k], c[k + 1]) for k in range(1, len(c) - 1)]
    R = Ag(np.array(A), np.array(T)).topla(); R.A[:, 3:6] = nrm(R.A[:, 3:6]); return R
kazak, hirka = al('kazak', 'tisort'), al('hirka', 'ust'); AGC = cKDTree(kazak.P)
def yeni(P, I, kay=None):  # yeni parça: uv (alttaki gövdenin yönü) ve kemikler en yakın kazaktan, yön kendi yüzeyinden
    P = np.asarray(P, float); I = np.asarray(I); d, i = AGC.query(P if kay is None else kay, k=4); w = 1 / (d + 1e-3); w /= w.sum(1)[:, None]; E = (kazak.A[i][:, :, 6:] * w[..., None]).sum(1); E[:, :2] = kazak.A[i[:, 0], 6:8]; N = np.zeros_like(P); f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    for k in range(3): np.add.at(N, I[:, k], f)
    return Ag(np.c_[P, nrm(N), E], I)
on_ = (kazak.A[:, 5] > .2) & (kazak.P[:, 1] < 1.53) & (np.abs(kazak.P[:, 0]) < .2)
from scipy.interpolate import RBFInterpolator
ONZ = RBFInterpolator(kazak.P[on_][:, :2], kazak.P[on_][:, 2], neighbors=24, smoothing=1e-7); onz = lambda x, y: ONZ(np.c_[np.atleast_1d(x), np.atleast_1d(y)])
boyun = lambda P: P[:, 1] - (1.517 - .20 * P[:, 2])  # yaka çizgisi: önde alçak, ensede yüksek
def halka(G, a):  # yaka çizgisinin verilen açılardaki yeri
    Q = G.P[np.abs(boyun(G.P)) < 1e-6]; t = np.arctan2(Q[:, 0], Q[:, 2] + .03); r = np.hypot(Q[:, 0], Q[:, 2] + .03); K = 48; o = np.linspace(-np.pi, np.pi, K, endpoint=False); R = np.array([np.max(r[np.abs((t - q + np.pi) % (2 * np.pi) - np.pi) < .16], initial=0) for q in o]); R[R == 0] = R[R > 0].mean()
    for _ in range(3): R = (np.roll(R, 1) + 2 * R + np.roll(R, -1)) / 4
    r = np.interp(a, np.r_[o, np.pi], np.r_[R, R[0]]); x, z = r * np.sin(a), r * np.cos(a) - .03; return np.stack([x, 1.517 - .20 * z, z], 1)
def serit(A, B): m = len(A); return np.r_[A, B], [(i, i + 1, m + i) for i in range(m - 1)] + [(i + 1, m + i + 1, m + i) for i in range(m - 1)]
def boru(L, r, k=6):  # çizgi boyunca ince boru
    L = np.asarray(L, float); F = nrm(np.gradient(L, axis=0)); a = nrm(np.cross(F, [0, 0, 1.])); b = np.cross(a, F); t = np.arange(k) * 2 * np.pi / k; P = (L[:, None] + r * (a[:, None] * np.cos(t)[None, :, None] + b[:, None] * np.sin(t)[None, :, None])).reshape(-1, 3); return P, [q for i in range(len(L) - 1) for j in range(k) for q in ((i * k + j, i * k + (j + 1) % k, (i + 1) * k + j), (i * k + (j + 1) % k, (i + 1) * k + (j + 1) % k, (i + 1) * k + j))]
# ---- yarım fermuar
V0, VW = 1.408, .040; gov = kirp(kazak, boyun); yv = 1.509
yarik = lambda P: np.where((P[:, 2] > 0) & (P[:, 1] > V0 - .01), (P[:, 1] - V0) * VW / (yv - V0) - np.abs(P[:, 0]), -1.)
G1 = kirp(gov, yarik); a0 = .50; a = np.linspace(a0, 2 * np.pi - a0, 57); a = (a + np.pi) % (2 * np.pi) - np.pi; C = halka(gov, a); RD = nrm(np.c_[C[:, 0], np.zeros(len(C)), C[:, 2] + .03]); u = np.abs(np.linspace(-1, 1, len(C))); onu = ss(.55, 1., u)
fi = np.radians(-16 + 46 * onu); H = .058 + .010 * onu; tav = [0, .25, .5, .75, 1.]; dis = []; icr = []
for v in tav:
    q = C + RD * (H * np.sin(fi) * v ** 1.5)[:, None] + np.array([0, 1., 0]) * (H * np.cos(fi) * (v - .18 * onu * v * v))[:, None]; q[:, 0] += np.sign(C[:, 0]) * onu ** 2 * .010 * v; dis.append(q + RD * .0045); icr.append(q - RD * .0010)
kat = dis + [(dis[-1] + icr[-1]) / 2 + np.array([0, .002, 0])] + icr[::-1]; m = len(C); P = np.concatenate(kat); I = [q for k in range(len(kat) - 1) for i in range(m - 1) for q in ((k * m + i, k * m + i + 1, (k + 1) * m + i), (k * m + i + 1, (k + 1) * m + i + 1, (k + 1) * m + i))]
for e, t in ((0, 1), (m - 1, -1)):  # yakanın ön uçları kapanır
    for k in range(len(tav) - 1): w = (k * m + e, (k + 1) * m + e, (len(kat) - 1 - k) * m + e, (len(kat) - 2 - k) * m + e); I += [w[:3], (w[1], w[3], w[2])] if t > 0 else [(w[0], w[2], w[1]), (w[1], w[2], w[3])]
yaka = yeni(P, I, np.tile(C, (len(kat), 1))); yaka.I = yaka.I[:, ::-1]; yaka.A[:, 3:6] *= -1
o = nrm(yaka.P - np.array([0, 0, -.03]) * 1.); 
if (yaka.A[:m * 3, 3:6] * np.tile(RD, (3, 1))).sum() < 0: yaka.I = yaka.I[:, ::-1]; yaka.A[:, 3:6] *= -1
FR, IPL = [], []
for sg, uc in ((1, 0), (-1, m - 1)):
    y = np.linspace(V0, yv - .004, 12); x = sg * (y - V0) * VW / (yv - V0); L = np.c_[x, y, onz(x, y) + .002]; ust = np.array([k[uc] for k in dis]) + RD[uc] * .001; FR.append(yeni(*boru(np.r_[L, ust[1:]], .0021)))
y = np.linspace(1.300, V0, 14); L = np.c_[y * 0, y, onz(y * 0, y) + .0018]; FR.append(yeni(*boru(L, .0024))); y = np.linspace(V0 - .034, V0 - .004, 4); FR.append(yeni(*boru(np.c_[y * 0 + .001, y, onz(y * 0, y) + .0065], .0036)))
DK = []
for sg in (1, -1): y = np.linspace(1.296, 1.500, 22); x = sg * (np.maximum(0, y - V0) * VW / (yv - V0) + .011); DK.append(yeni(*boru(np.c_[x, y, onz(x, y) + .0006], .0011, 4)))
y = [1.296] * 6; x = np.linspace(-.011, .011, 6); DK.append(yeni(*boru(np.c_[x, y, onz(x, y) + .0006] + np.c_[x * 0, np.linspace(0, 1e-5, 6), x * 0], .0011, 4)))
YARIM = {'tisort': birlestir(G1, yaka), 'fermuar': birlestir(*FR), 'rib': birlestir(*DK)}
# ---- kapüşonlu
dd = AGC.query(hirka.P)[0]; K_ = gov.P; T = hirka.I; c = hirka.P[T].mean(1); uz = np.array([np.linalg.norm(hirka.P[t].mean(0) - kazak.P[AGC.query(hirka.P[t].mean(0))[1]]) for t in T]); kaz2 = cKDTree(np.concatenate([gov.P, gov.P[gov.I].mean(1)])); uz = kaz2.query(c)[0]
kap = hirka.sec((np.abs(c[:, 0]) < .20) & (c[:, 1] > 1.36) & ((uz > .020) | (c[:, 1] > 1.500 - .2 * c[:, 2])) & ~((c[:, 2] > .02) & (c[:, 1] < 1.455)))
# kapüşonun hırkadan kesildiği kenar gövdenin içine gömülür, dişli kesik görünmez
from collections import Counter
kn = lambda G: (lambda k: (k, Counter(tuple(sorted((k[t[i]], k[t[(i + 1) % 3]]))) for t in G.I for i in range(3))))(np.unique(np.round(G.P, 4), axis=0, return_inverse=True)[1].ravel())
k0, C0 = kn(hirka); ortak = {tuple(q): i for q, i in zip(np.round(hirka.P, 4), k0)}; kh = [ortak[tuple(q)] for q in np.round(kap.P, 4)]; Ck = Counter(tuple(sorted((kh[t[i]], kh[t[(i + 1) % 3]]))) for t in kap.I for i in range(3)); uc_ = {v for e, c in Ck.items() if c == 1 and C0[e] > 1 for v in e}
ky = kap.P[[h in uc_ for h in kh]]; w = 1 - ss(.004, .034, cKDTree(ky).query(kap.P)[0]); dg, ig = cKDTree(gov.P).query(kap.P, k=4); wg = 1 / (dg + 1e-3); wg /= wg.sum(1)[:, None]; hd = ((gov.P[ig] - gov.A[ig][:, :, 3:6] * .005) * wg[..., None]).sum(1); kap.A[:, :3] += (hd - kap.P) * (w * (dg[:, 0] < .06))[:, None]
p = kap.A; w = ss(-.02, .06, p[:, 2]) * ss(1.60, 1.50, p[:, 1]); p[:, 0] *= 1 - .74 * w; p[:, 2] += .016 * w; p[:, 1] -= .010 * w  # ön uçlar boğazda birbirine yaklaşır
ip = al('hirka', 'ip'); w = ss(1.28, 1.44, ip.P[:, 1]); ip.A[:, 0] *= 1 - .42 * w - .18 * (1 - w); ip.A[:, 2] = np.maximum(ip.P[:, 2], onz(ip.P[:, 0], ip.P[:, 1]) + .003) + .010 * w
cepf = lambda P: np.maximum.reduce([.965 - P[:, 1], P[:, 1] - 1.135, np.abs(P[:, 0]) - .135 + np.maximum(0, P[:, 1] - 1.03) * .55, .02 - P[:, 2]]); cep = kirp(gov, cepf); cep.A[:, :3] += cep.A[:, 3:6] * .0055
# kollar dirseğin altına sıyrılı: kumaş kesilir, bilek lastiği yukarı taşınır, üstünde kıvrımlar birikir
DR, KY = np.array([.347, 1.223, -.053]), np.array([.629, -.757, .179]); SON = .105
kolS = lambda P: np.where(np.abs(P[:, 0]) > .28, (np.c_[np.abs(P[:, 0]), P[:, 1:]] - DR) @ KY, -9.)
def kolIc(P, s):  # kol ekseninden uzaklık yönü (sağ kolda x aynalı)
    q = np.c_[np.abs(P[:, 0]), P[:, 1:]] - DR - np.outer(s, KY); return q * np.c_[np.sign(P[:, 0]), np.ones(len(P)), np.ones(len(P))]
gvk = kirp(gov, lambda P: kolS(P) - SON); s_ = kolS(gvk.P); v = kolIc(gvk.P, s_); kol = s_ > -1; aci = np.arctan2(v[:, 2], v[:, 1]); gvk.A[:, :3] += nrm(v) * (kol * ss(-.02, .05, s_) * (.005 + .0035 * np.sin(s_ * 330 + 1.6 * np.sin(aci * 2)) * ss(SON - .02, SON - .035, s_)))[:, None]
# lastikler kumaşın kendisinden ayrılır (üst üste iki kat titreşir): etek ucu ve kol ağzı
kol2 = lambda P: kolS(P) - (SON - .026); EB = gov.P[:, 1].min() + .052; etk = lambda P: np.where(np.abs(P[:, 0]) > .28, 9., 1.) * (EB - P[:, 1]) - np.where(np.abs(P[:, 0]) > .28, 9., 0)
rb = birlestir(kirp(gvk, lambda P: -kol2(P)), kirp(gvk, lambda P: -etk(P))); gvk = kirp(kirp(gvk, kol2), etk)
KAPSON = {'tisort': birlestir(gvk, kap, cep), 'rib': rb, 'ip': ip}
# ---- GLB
kutu = bytearray(); BV, AC, ME = [], [], []; AD = ['tisort', 'rib', 'ip', 'fermuar']
def ekle(a, tur, kod, norm=False, adim=None, sinir=None): kutu.extend(b'\0' * (-len(kutu) % 4)); BV.append(dict(buffer=0, byteOffset=len(kutu), byteLength=a.nbytes, **({'byteStride': adim} if adim else {}))); AC.append(dict(bufferView=len(BV) - 1, componentType=kod, count=len(a), type=tur, **({'normalized': True} if norm else {}), **(dict(min=sinir[0], max=sinir[1]) if sinir else {}))); kutu.extend(a.tobytes()); return len(AC) - 1
def ilkel(G, ad):
    pq = np.c_[np.round(G.P / OLC * 32767), np.zeros(len(G.A))].astype('<i2'); W = G.A[:, 8:]; j = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, j, 1); w = np.round(w / w.sum(1)[:, None] * 255).astype(int); w[:, 0] += 255 - w.sum(1); assert len(pq) < 65536 and np.isfinite(G.A).all()
    return {'attributes': dict(POSITION=ekle(pq, 'VEC3', 5122, True, 8, (pq[:, :3].min(0).tolist(), pq[:, :3].max(0).tolist())), NORMAL=ekle(np.c_[np.round(nrm(G.A[:, 3:6]) * 127), np.zeros(len(pq))].astype('i1'), 'VEC3', 5120, True, 4), TEXCOORD_0=ekle(np.round(G.A[:, 6:8] / OLC * 32767).astype('<i2'), 'VEC2', 5122, True, 4), JOINTS_0=ekle(j.astype('u1'), 'VEC4', 5121, False, 4), WEIGHTS_0=ekle(w.astype('u1'), 'VEC4', 5121, True, 4)), 'indices': ekle(G.I.astype('<u2').ravel(), 'SCALAR', 5123), 'material': AD.index(ad)}
for ad, D in (('kapson', KAPSON), ('yarim', YARIM)): ME.append({'name': ad, 'primitives': [ilkel(G, k) for k, G in D.items()]}); print(ad, {k: (len(G.A), len(G.I)) for k, G in D.items()})
nd = [n for n in J['nodes'] if 'mesh' not in n]; sk = J['skins'][0]; ib = ekle(dizi(sk['inverseBindMatrices']).astype('<f4'), 'MAT4', 5126); kok = [i for i in J['scenes'][0]['nodes'] if i < len(nd)]; assert all('mesh' in n for n in J['nodes'][len(nd):]); kutu.extend(b'\0' * (-len(kutu) % 4))
j = dict(asset={'version': '2.0', 'generator': 'hikaye_kiyafet.py', 'extras': {'paket': OLC}}, scene=0, scenes=[{'nodes': kok + [len(nd), len(nd) + 1]}], nodes=nd + [{'name': m['name'], 'mesh': i, 'skin': 0} for i, m in enumerate(ME)], meshes=ME, materials=[{'name': a} for a in AD], skins=[{**sk, 'inverseBindMatrices': ib}], accessors=AC, bufferViews=BV, buffers=[{'byteLength': len(kutu)}])
s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); open(KOK + 'hikaye_kiyafet.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(kutu)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(kutu), b'BIN\0') + bytes(kutu)); print(os.path.getsize(KOK + 'hikaye_kiyafet.glb') // 1024, 'KB')
