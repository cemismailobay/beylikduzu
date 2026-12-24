# Araba keskinleştirici: boya dokusundaki renk sınırlarını düzgün çizgiye çevirip modele keser (kenar her uzaklıkta bıçak gibi), renk dokusunu kaldırır,
# kapı/kaput çizgilerini "çizgiye uzaklık" olarak kabartmanın alfasına yazar, kabartmayı temizler. Kaynak: assets/cars/<ad>.bin + _renk + _kabart (ham GLB gerekmez).
# "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/arac/keskin.py -- <kaynak klasör> <çıktı klasörü> <ad> [bak]
import bpy, sys, os, json, struct, time, numpy as np
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
R = 2048; T0 = time.time()
KAY, CIK, AD = sys.argv[sys.argv.index('--') + 1:][:3]; KAY, CIK = map(os.path.abspath, (KAY, CIK)); BAK = 'bak' in sys.argv
def de(*a): print('%5.1f sn' % (time.time() - T0), *a, flush=True)
def oku_bin(f):
    b = open(f, 'rb').read(); hl = struct.unpack('<I', b[:4])[0]; H = json.loads(b[4:4 + hl]); o = 4 + hl; al = lambda n: n + (4 - n % 4) % 4; out = {}
    for p in H['parts']:
        nv, ni = p['nv'], p['ni']; P = np.frombuffer(b, '<i2', nv * 3, o).reshape(-1, 3); o += al(nv * 6); N = np.frombuffer(b, 'i1', nv * 4, o).reshape(-1, 4)[:, :3]; o += nv * 4; C = U = None
        if p['col']: C = np.frombuffer(b, 'u1', nv * 4, o).reshape(-1, 4)[:, :3]; o += nv * 4
        if p.get('uv'): U = np.frombuffer(b, '<u2', nv * 2, o).reshape(-1, 2); o += nv * 4
        I = np.frombuffer(b, '<u4' if p.get('i32') else '<u2', ni, o); o += al(ni * (4 if p.get('i32') else 2)); I = I.reshape(-1, 3)
        out[p['k']] = dict(P=(np.array(H['lo']) + (P + 32768.) / 65535 * np.array(H['span']))[I], N=(N / 127.)[I], C=None if C is None else ((C / 255.) ** 2)[I], U=None if U is None else np.stack([U[:, 0] / 65535., 1 - U[:, 1] / 65535.], 1)[I])
    return H, out
SP = next(v for v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'is/kes/spec.json'), encoding='utf8')).values() if v['mdl'] == AD)  # ölçüler oyundan (tools/arac/olc/olcu.js)
def oku_im(f): im = bpy.data.images.load(f); im.alpha_mode = 'CHANNEL_PACKED'; a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], -1)
def kaydir(a, dx, dy): return np.roll(np.roll(a, dy, 0), dx, 1)

H, B = oku_bin(f'{KAY}/{AD}.bin'); renk = oku_im(f'{KAY}/{AD}_renk.webp'); kab = oku_im(f'{KAY}/{AD}_kabart.webp')[..., :3]
P = np.concatenate([B[k]['P'] for k in ('paint', 'detail')]); NL = np.concatenate([B[k]['N'] for k in ('paint', 'detail')]); UV = np.concatenate([B[k]['U'] for k in ('paint', 'detail')]); nb = len(B['paint']['P'])
TAB = np.zeros(len(P), bool)
if AD == 'egea':
    k = np.array([[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]) * (.26, .075, .075); k[k[:, 1] > 0] *= (.94, 1, .6); k += (0, SP['h'] + .055, SP['zB'] - .42); tp, tu = [], []
    for y, on in (((4, 5, 6, 7), 1), ((1, 0, 3, 2), 1), ((0, 4, 7, 3), 0), ((5, 1, 2, 6), 0), ((7, 6, 2, 3), 0), ((0, 1, 5, 4), 0)):
        u = np.array([(0, 0), (1, 0), (1, 1), (0, 1)], float) if on else np.array([(.02, .84), (.06, .84), (.06, .92), (.02, .92)]); u = np.stack([(4 + u[:, 0] * 224) / 2048, (1900 + u[:, 1] * 64) / 2048], 1)
        for a in ((0, 1, 2), (0, 2, 3)): tp.append(k[[y[i] for i in a]]); tu.append(u[list(a)])
    tp = np.array(tp); tn = np.cross(tp[:, 1] - tp[:, 0], tp[:, 2] - tp[:, 0]); tn /= np.linalg.norm(tn, axis=1)[:, None]; P = np.concatenate([P, tp]); NL = np.concatenate([NL, np.repeat(tn[:, None], 3, 1)]); UV = np.concatenate([UV, np.array(tu)]); TAB = np.r_[TAB, np.ones(len(tp), bool)]
FN = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]); alan = np.linalg.norm(FN, axis=1) / 2; FN /= np.maximum(np.linalg.norm(FN, axis=1), 1e-12)[:, None]
de(AD, 'boya', nb, 'detay', len(P) - nb, {k: len(v['P']) for k, v in B.items() if k not in ('paint', 'detail')})

# ---- her pikselin üçgeni ve 3B yeri
KON = np.zeros((R, R, 3), np.float32); TID = np.full((R, R), -1, np.int32); IC = np.zeros((R, R), bool)
for t in range(len(P)):
    q = UV[t] * R; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 4, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 4, R - 1); a, b = q[1] - q[0], q[2] - q[0]; d = a[0] * b[1] - b[0] * a[1]
    if abs(d) < 1e-9: continue
    X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); b1 = ((X - q[0, 0]) * b[1] - b[0] * (Y - q[0, 1])) / d; b2 = (a[0] * (Y - q[0, 1]) - (X - q[0, 0]) * a[1]) / d
    e = 3 * max(np.linalg.norm(a), np.linalg.norm(b), np.linalg.norm(a - b)) / abs(d); ic = np.minimum(np.minimum(b1, b2), 1 - b1 - b2); s = (ic >= 0) | ((ic >= -e) & (TID[y0:y1 + 1, x0:x1 + 1] < 0)); yy, xx = np.nonzero(s); yy += y0; xx += x0; B1, B2 = b1[s], b2[s]
    KON[yy, xx] = (1 - B1 - B2)[:, None] * P[t, 0] + B1[:, None] * P[t, 1] + B2[:, None] * P[t, 2]; TID[yy, xx] = t; IC[yy, xx] |= ic[s] >= 0
JAC = np.zeros((len(P), 3, 2)); qd = np.stack([UV[:, 1] - UV[:, 0], UV[:, 2] - UV[:, 0]], 2) * R; dt = qd[:, 0, 0] * qd[:, 1, 1] - qd[:, 0, 1] * qd[:, 1, 0]; k = np.abs(dt) > 1e-9; ters = np.zeros((len(P), 2, 2)); ters[k] = np.linalg.inv(qd[k]); JAC = np.einsum('tij,tjk->tik', np.stack([P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]], 2), ters)
dolu = TID >= 0; du = UV[:, 1] - UV[:, 0]; dv = UV[:, 2] - UV[:, 0]; ua = np.abs(du[:, 0] * dv[:, 1] - du[:, 1] * dv[:, 0]) / 2 * R * R; mm = np.sqrt(alan.sum() / max(ua.sum(), 1)) * 1000
de('dolu %', round(100 * IC.mean(), 1), 'piksel', round(mm, 1), 'mm')

# ---- renk bölgeleri: 0 boya (alfa), ötekiler renk kümesi. Dokunun kendi bozulması (webp) kümelemeyle, tek tük noktalar çoğunluk süzgeciyle gider
boyali = renk[..., 3] < .75; rgb = renk[..., :3]
from keskin_el import SADE
for sec_, c in SADE.get(AD, []):  # dokunun yırtık deseni kesimden önce tek renge iner: el işi temiz yüzeye çizilir, üçgen sayısı da düşer
    m = sec_(KON) & dolu; boyali[m] = c == 'boya'; rgb[m] = [0, 0, 0] if c == 'boya' else [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
def komsu(a): return [kaydir(a, i, j) for i in (-1, 0, 1) for j in (-1, 0, 1) if i or j]
sab = dolu & ~boyali; duz = sab & IC & np.all([np.abs(kaydir(rgb, i, j) - rgb).max(2) < .035 for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))], 0) & np.all([~kaydir(boyali, i, j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))], 0)
q = np.round(rgb[duz] * 24).astype(int); kod, inv, say = np.unique(q @ [625, 25, 1], return_inverse=True, return_counts=True); ort = np.stack([np.bincount(inv, rgb[duz][:, i]) / say for i in range(3)], 1); PAL = [None]
for i in np.argsort(-say):
    if say[i] < 40 or len(PAL) > 30: break
    if all(np.abs(ort[i] - p).max() > (.1 if ort[i].max() < .2 and p.max() < .2 else .06) for p in PAL[1:]): PAL.append(ort[i])
de('renk', len(PAL) - 1, ['#%02x%02x%02x' % tuple(int(round(v * 255)) for v in p) for p in PAL[1:]])
ET = np.zeros((R, R), np.int16); d = np.full((R, R), 9., np.float32)
for k, p in enumerate(PAL[1:], 1): e = np.abs(rgb - p).max(2); m = sab & (e < d); ET[m] = k; d[m] = e[m]
KIR = [k for k, p in enumerate(PAL) if k and p[0] > .25 and p[0] > 1.7 * max(p[1], p[2])]; SIY = min(range(1, len(PAL)), key=lambda k: PAL[k].max())  # kırmızılar, en koyu siyah
ax = np.abs(KON[..., 0]); ky = KON[..., 1]; kz = KON[..., 2]
LRES = oku_im(f'{KAY}/{AD}_lamba.webp') if SP.get('lamba') else None
def lamba(k, on):
    c, s = np.cos(np.radians(k[4])), np.sin(np.radians(k[4])); e = np.radians(k[5] if len(k) > 5 else 0); oz = np.abs(kz); u = ax * c - oz * s; dy = ky * np.cos(e) - (ax * s + oz * c) * np.sin(e); mx, my = (u - k[0], k[1] - dy) if on else (k[0] - u, k[1] - dy); kutu = (mx > -.02) & (mx < k[2] + .02) & (my > -.02) & (my < k[3] + .02) & (kz > 0 if on else kz < 0)
    L = SP['lamba']; e_ = L.get('onEn', 512); h = e_ * L['on'][3] / L['on'][2]; y0 = int(np.ceil(h)) + 8; ko = min(512 / L['ar'][2], (L['boy'] - y0 - 4) / L['ar'][3]); u0, v0, olc = (0, 0, e_ / L['on'][2]) if on else (0, y0, ko); hh, ww = LRES.shape[:2]; o1 = ww / 1024; i = ((u0 + mx * olc + 512) * o1).astype(int); j = hh - 1 - ((v0 + my * olc) * o1).astype(int); ici = (mx > 0) & (mx < k[2]) & (my > 0) & (my < k[3]); al = np.zeros_like(kutu); m = kutu & ici; al[m] = LRES[j[m].clip(0, hh - 1), i[m].clip(0, ww - 1), 0] > .5
    return kutu, al
if SP.get('lamba'):
    L = SP['lamba']; ACIK = [k for k, p in enumerate(PAL) if k and p.min() > .72]
    for k_, on in ((L['on'], True), (L['ar'], False)):
        ku, al = lamba(k_, on); b_ = (kz > L['z'][0] if on else kz < L['z'][1]) & (ET > 0) & (ax > .3); ET[b_ & al] = SIY; ET[b_ & ku & ~al & np.isin(ET, KIR + ACIK)] = -2  # farı ve stopu lamba dokusu çiziyor: altı düz siyah, çizimin dışında kalan lamba rengi komşusuna uyar
if SP.get('refl'):
    a, b, y, h = SP['refl']; m = dolu & (kz < -1.4) & (ax > a - .05) & (ax < b + .05) & (np.abs(ky - y) < h / 2 + .045) & np.isin(ET, KIR); ET[m] = -2  # reflektörü gölgelendirici çiziyor: dokudaki kırmızı komşu renkle kapanır
ET[~IC] = -2
def doldur(E, n, sinir):
    for _ in range(n):
        b = (E == -2) & sinir
        if not b.any(): break
        K = np.stack(komsu(E))[:, b]; v = np.array([np.bincount(c[c >= 0]).argmax() if (c >= 0).any() else -2 for c in K.T]) if b.any() else []; E = E.copy(); E[b] = v
    return E
ET = doldur(ET, 40, dolu & IC); ET = doldur(ET, 5, dolu); ET[ET < 0] = -1; dolu = ET >= 0
def cogunluk(E, n):
    """n'den az aynı komşusu olan nokta, komşularda en çok geçen bölgeye geçer"""
    K = np.stack(komsu(E)); ayni = (K == E).sum(0); d = (ayni < n) & (E >= 0); v = K[:, d]; en = np.array([np.bincount(c[c >= 0], minlength=1).argmax() if (c >= 0).any() else -1 for c in v.T]); E = E.copy(); E[d] = np.where(en < 0, E[d], en); return E, int(d.sum())
for _ in range(3): ET, n = cogunluk(ET, 3)
de('bölge payı', [int((ET == k).sum()) for k in range(len(PAL))])

# ---- bölge sınırlarını çizgiye çevir: piksel basamakları yerine en az parçalı düz çizgiler (her basamağa uzaklık < TOL piksel)
TOL = .72
if AD == 'proace':  # fotoğraftan boyanmış, bölge kenarları tırtıklı: önce 9x9 çoğunluk, sonra daha gevşek çizgi
    TOL = 1.9; k_ = [k for k in range(len(PAL)) if (ET == k).any()]; en = np.zeros((R, R), np.float32); yeni = ET.copy(); g = lambda a: sum(kaydir(a, i, 0) for i in range(-4, 5))
    for k in k_: a = (ET == k).astype(np.float32); a = g(a); a = sum(kaydir(a, 0, j) for j in range(-4, 5)); m = (a > en) & dolu; yeni[m] = k; en[m] = a[m]
    ET = yeni
YAT = (ET[1:] != ET[:-1]) & (ET[1:] >= 0) & (ET[:-1] >= 0); DUS = (ET[:, 1:] != ET[:, :-1]) & (ET[:, 1:] >= 0) & (ET[:, :-1] >= 0)  # YAT[y, x]: (x..x+1, y+1) kenarı; DUS[y, x]: (x+1, y..y+1)
kenar = {}
def ek(a, b, l, r): kenar.setdefault(a, []).append((b, l, r)); kenar.setdefault(b, []).append((a, r, l))
for y, x in np.argwhere(YAT): ek((x, y + 1), (x + 1, y + 1), ET[y + 1, x], ET[y, x])  # +x yönünde: sol üst (y+1), sağ alt
for y, x in np.argwhere(DUS): ek((x + 1, y), (x + 1, y + 1), ET[y, x], ET[y, x + 1])  # +y yönünde: sol x, sağ x+1
de('sınır kenarı', int(YAT.sum() + DUS.sum()))
dugum = {a for a, k in kenar.items() if len(k) != 2 or {tuple(sorted(e[1:])) for e in k}.__len__() > 1}; gez = set(); ZIN = []
def yuru(a, e):
    yol = [a]; l, r = e[1:]; o = a
    while True:
        b = e[0]; gez.add((o, b)); gez.add((b, o)); yol.append(b)
        if b in dugum or b == a: return yol, l, r
        e = next(k for k in kenar[b] if k[0] != o); o = b
for a in dugum:
    for e in kenar[a]:
        if (a, e[0]) not in gez: ZIN.append(yuru(a, e))
for a in kenar:
    if a in dugum: continue
    for e in kenar[a]:
        if (a, e[0]) not in gez: ZIN.append(yuru(a, e))
de('zincir', len(ZIN), 'nokta', sum(len(z[0]) for z in ZIN))
def sade(yol, TOL=TOL, orta=True):
    """yol: köşe noktaları. Basamak ortalarından geçen en az parçalı çizgi (potrace yöntemi, uçlar sabit). orta=False: noktaların kendisinden geçer"""
    p = np.array(yol, float); n = len(p) - 1; kapali = (p[0] == p[-1]).all()
    if n < 3: return p[[0, -1]] if n < 2 or not kapali else p
    o = p if not orta else np.vstack([(p[1:] + p[:-1]) / 2] + ([(p[1:2] + p[:1]) / 2] if kapali else [])) if kapali else np.vstack([p[:1], (p[1:] + p[:-1]) / 2, p[-1:]]); m = len(o)
    # her noktadan düz gidilebilen en uzak nokta (açı konisi)
    en = np.zeros(m, int)
    for i in range(m - 1):
        v = o[i + 1:i + 400] - o[i]; L = np.hypot(v[:, 0], v[:, 1]); a = np.arctan2(v[:, 1], v[:, 0]); a = a[0] + np.mod(a - a[0] + np.pi, 2 * np.pi) - np.pi if len(a) else a; w = np.arcsin(np.minimum(1, TOL / np.maximum(L, 1e-6))); w[L <= TOL] = np.pi
        lo = np.maximum.accumulate(a - w); hi = np.minimum.accumulate(a + w); ok = (a >= np.r_[-9, lo[:-1]] - 1e-9) & (a <= np.r_[9, hi[:-1]] + 1e-9); k = np.argmin(ok) if not ok.all() else len(ok); en[i] = i + max(1, k)
    # en az parça, eşitlikte en az sapma
    M = np.full(m, 10 ** 9); G = np.full(m, 1e18); on = np.zeros(m, int); M[0] = 0; G[0] = 0; cs = np.vstack([np.zeros((1, 5)), np.cumsum(np.stack([o[:, 0], o[:, 1], o[:, 0] ** 2, o[:, 1] ** 2, o[:, 0] * o[:, 1]], 1), 0)])
    for i in range(m - 1):
        j = np.arange(i + 1, en[i] + 1); k = j - i + 1; S = cs[j + 1] - cs[i]; dx, dy = (o[j] - o[i]).T; L2 = dx * dx + dy * dy + 1e-9; ax, ay = o[i]
        h = (dy * dy * (S[:, 2] - 2 * ax * S[:, 0] + k * ax * ax) + dx * dx * (S[:, 3] - 2 * ay * S[:, 1] + k * ay * ay) - 2 * dx * dy * (S[:, 4] - ax * S[:, 1] - ay * S[:, 0] + k * ax * ay)) / L2
        b = (M[i] + 1 < M[j]) | (M[i] + 1 == M[j]) & (G[i] + h < G[j]); j = j[b]; M[j] = M[i] + 1; G[j] = (G[i] + h)[b]; on[j] = i
    k = [m - 1]
    while k[-1]: k.append(on[k[-1]])
    k = k[::-1]; Q = o[k].copy()
    # köşeler: komşu parçaların en iyi doğrularının kesişimi
    D = []
    for a, b in zip(k, k[1:]):
        q = o[a:b + 1]; c = q.mean(0); u, s, vt = np.linalg.svd(q - c, full_matrices=False); D.append((c, vt[0]) if b - a > 2 else (o[a], (o[b] - o[a]) / max(np.hypot(*(o[b] - o[a])), 1e-9)))
    for i in range(0 if kapali else 1, len(k) - 1):
        (c1, d1), (c2, d2) = D[i - 1], D[i]; det = d1[0] * d2[1] - d1[1] * d2[0]
        if abs(det) > .06: w = c2 - c1; x = c1 + d1 * ((w[0] * d2[1] - w[1] * d2[0]) / det)
        else: x = (c1 + d1 * ((Q[i] - c1) @ d1) + c2 + d2 * ((Q[i] - c2) @ d2)) / 2
        s = x - Q[i]; L = np.hypot(*s); Q[i] += s * min(1, 1.2 / max(L, 1e-9))
    if kapali: Q[-1] = Q[0]
    # yayları yumuşat: küçük açılı köşe ikiye bölünür
    Y = [Q[0]] if not kapali else []
    for i in range(0 if kapali else 1, len(Q) - 1):
        a, b, c = Q[i - 1] if i else Q[-2], Q[i], Q[i + 1]; u, v = b - a, c - b; lu, lv = np.hypot(*u), np.hypot(*v); co = u @ v / max(lu * lv, 1e-9)
        if co > .76 and co < .978 and min(lu, lv) > 4: Y += [b - u * .22, b + v * .22]
        else: Y.append(b)
    Y.append(Q[-1] if not kapali else Y[0]); return np.array(Y)
CIZ = []
for yol, l, r in ZIN:
    if yol[0] == yol[-1] and len(yol) < 11: continue  # 1 cm'den küçük benek
    q = sade(yol)
    if len(q) > 1: CIZ.append((q, l, r))
nk = sum(len(q) - 1 for q, _, _ in CIZ); de('çizgi parçası', nk)

# tek noktayı okuyan düz renkli üçgenler: rengi o noktadan, kabartması yok
DUZT = np.abs(dt) < 1.5; DUZE = np.zeros(len(P), int)
for t in np.where(DUZT)[0]:
    x, y = np.clip((UV[t].mean(0) * R).astype(int), 0, R - 1)
    if renk[y, x, 3] < .75: continue
    c = rgb[y, x]; u = [9] + [np.abs(c - p).max() for p in PAL[1:]]; k = int(np.argmin(u))
    if u[k] > .05: PAL.append(c.copy()); k = len(PAL) - 1
    DUZE[t] = k
de('düz renkli üçgen', int(DUZT.sum()), 'renkli', int((DUZE > 0).sum()), 'renk', len(PAL) - 1)
# ---- çizgileri üçgenlere kes
A = np.concatenate([q[:-1] for q, _, _ in CIZ]); Bb = np.concatenate([q[1:] for q, _, _ in CIZ]); SOL = np.concatenate([[l] * (len(q) - 1) for q, l, _ in CIZ]); SAG = np.concatenate([[r] * (len(q) - 1) for q, _, r in CIZ]); k = np.hypot(*(Bb - A).T) > 1e-4; A, Bb, SOL, SAG = A[k], Bb[k], SOL[k], SAG[k]
KU = 32; hucre = {}
for i, (a, b) in enumerate(zip(np.minimum(A, Bb) // KU, np.maximum(A, Bb) // KU)):
    for x in range(int(a[0]), int(b[0]) + 1):
        for y in range(int(a[1]), int(b[1]) + 1): hucre.setdefault((x, y), []).append(i)
def kirp(a, b, q, ters):
    """a-b parçasının q üçgenindeki kısmı"""
    t0, t1 = 0., 1.; d = b - a
    for i in range(3):
        p0, p1 = q[i], q[(i + 1) % 3]; n = np.array([-(p1 - p0)[1], (p1 - p0)[0]]) * ters; L = np.hypot(*n); u = (a - p0) @ n / L; w = d @ n / L
        if abs(w) < 1e-12:
            if u < 0: return None
        elif w > 0: t0 = max(t0, -u / w)
        else: t1 = min(t1, -u / w)
        if t0 >= t1 - 1e-9: return None
    return a + d * t0, a + d * t1
yP, yN, yU, yE, yT = [], [], [], [], []; bol = 0
for t in range(len(P)):
    q = UV[t] * R; D = (q[1] - q[0])[0] * (q[2] - q[0])[1] - (q[1] - q[0])[1] * (q[2] - q[0])[0]; lo, hi = q.min(0), q.max(0); ad = set()
    if abs(D) > 1e-7:
        for x in range(int(lo[0] // KU), int(hi[0] // KU) + 1):
            for y in range(int(lo[1] // KU), int(hi[1] // KU) + 1): ad.update(hucre.get((x, y), ()))
    ek_, ed, yan_ = [], [], []
    for i in ad:
        if max(A[i][0], Bb[i][0]) < lo[0] or min(A[i][0], Bb[i][0]) > hi[0] or max(A[i][1], Bb[i][1]) < lo[1] or min(A[i][1], Bb[i][1]) > hi[1]: continue
        c = kirp(A[i], Bb[i], q, 1 if D > 0 else -1)
        if c is not None and np.hypot(*(c[1] - c[0])) > 2e-3: ed.append((3 + len(ek_), 4 + len(ek_))); ek_ += [c[0], c[1]]; yan_.append((SOL[i], SAG[i], c[1] - c[0]))
    def ras(q):  # üçgenin içindeki noktaların çoğunluk bölgesi
        w = np.array([(1, 1, 1), (4, 1, 1), (1, 4, 1), (1, 1, 4), (2, 2, 1), (2, 1, 2), (1, 2, 2)], float); w /= w.sum(1)[:, None]; g = np.clip((w @ q).astype(int), 0, R - 1); e = ET[g[:, 1], g[:, 0]]; e = e[e >= 0]; return int(np.bincount(e).argmax()) if len(e) else 0
    if DUZT[t] and not TAB[t]: yP.append(P[t:t + 1]); yN.append(NL[t:t + 1]); yU.append(np.full((1, 3, 2), -1.)); yE.append([DUZE[t]]); yT.append([t]); continue
    if not ed: yP.append(P[t:t + 1]); yN.append(NL[t:t + 1]); yU.append(UV[t:t + 1]); yE.append([ras(q)]); yT.append([t]); continue
    sira = [0, 1, 2] if D > 0 else [0, 2, 1]; pts = [Vector(q[i]) for i in sira] + [Vector(v) for v in ek_]
    vo, eo, fo, _, oe, of = delaunay_2d_cdt(pts, ed, [[0, 1, 2]], 0, 1e-4); w = np.array([tuple(v) for v in vo]); ne = len(ed); cizgi = {}
    for (a, b), o in zip(eo, oe):
        k = [i for i in o if i < ne]
        if k: cizgi[(min(a, b), max(a, b))] = k[0]
    ic = [i for i, o in enumerate(of) if 0 in o]; oy_ = {}
    for i in ic:  # her parça kendi kenarına (çizginin hangi yanındaysa) ve altındaki noktalara bakar; komşudan komşuya yayma yok (çizgide 1 piksel boşluk olunca bütün üçgen yanlış renge dönüyordu)
        f = fo[i]; c = w[f].mean(0); v = {}; al = abs((w[f[1]] - w[f[0]])[0] * (w[f[2]] - w[f[0]])[1] - (w[f[1]] - w[f[0]])[1] * (w[f[2]] - w[f[0]])[0])
        for j in range(3):
            a, b = f[j], f[(j + 1) % 3]; k = cizgi.get((min(a, b), max(a, b)))
            if k is not None: l, r_, yn = yan_[k]; e = int(l if yn[0] * (c - w[a])[1] - yn[1] * (c - w[a])[0] > 0 else r_); v[e] = v.get(e, 0) + np.hypot(*(w[b] - w[a]))
        e = ras(w[f]); v[e] = v.get(e, 0) + (min(np.sqrt(al), 3.) * (.35 if v else 1)); oy_[i] = max(v, key=v.get)
    d1, d2 = q[1] - q[0], q[2] - q[0]; F = np.concatenate([P[t], NL[t], UV[t]], 1)
    for i in ic:
        f = fo[i] if D > 0 else fo[i][::-1]; z = w[f] - q[0]; b1 = (z[:, 0] * d2[1] - z[:, 1] * d2[0]) / D; b2 = (d1[0] * z[:, 1] - d1[1] * z[:, 0]) / D; G = np.clip(np.stack([1 - b1 - b2, b1, b2], 1), 0, 1); G /= G.sum(1)[:, None]; G = G @ F
        if np.linalg.norm(np.cross(G[1, :3] - G[0, :3], G[2, :3] - G[0, :3])) < 2e-9: continue
        yP.append(G[None, :, :3]); yN.append(G[None, :, 3:6]); yU.append(G[None, :, 6:8]); yE.append([oy_[i]]); yT.append([t]); bol += 1
P2 = np.concatenate(yP); N2 = np.concatenate(yN); U2 = np.concatenate(yU); E2 = np.concatenate(yE); T2 = np.concatenate(yT)
de('üçgen', len(P), '->', len(P2), 'bölge başına', [int((E2 == k).sum()) for k in range(len(PAL))])

# ---- el işi kesimler (keskin_el.py): dokuda doğru çizilmemiş yerler, izdüşümden tam ölçüyle
from keskin_el import EL, KOL, YAKIT, EGZ, DUZ, CIZGISIZ
from doku_ortak import oy, cokgen
class Kes: pass
CAMP = [B['g%d' % i]['P'] for i in range(4)]; CAMN = [B['g%d' % i]['N'] for i in range(4)]
def renk_no(r):
    if r == 'boya': return 0
    c = np.array([int(r[i:i + 2], 16) / 255 for i in (1, 3, 5)]); u = [9] + [np.abs(c - p).max() for p in PAL[1:]]; k = int(np.argmin(u))
    if u[k] > .02: PAL.append(c); k = len(PAL) - 1
    return k
for tur, eks, cok, sec, ne in EL.get(AD, lambda: [])():
    if tur == 'camsil':  # eski (testere) cam kenarı: hepsi siyah çerçeve olur, yeni sınır 'cam' ile çizilir
        n = len(CAMP[ne]); P2, N2, U2, E2, T2 = np.concatenate([P2, CAMP[ne]]), np.concatenate([N2, CAMN[ne]]), np.concatenate([U2, np.full((n, 3, 2), -1.)]), np.r_[E2, np.full(n, renk_no('#0b0c0e'))], np.r_[T2, np.zeros(n, int)]; CAMP[ne], CAMN[ne] = CAMP[ne][:0], CAMN[ne][:0]; continue
    if tur == 'yuzey':  # kesmeden: sec(üçgenler, yönleri) hangi yüzler ne rengine geçer (modelin kendi kenarı sınır olan parçalar)
        n = np.cross(P2[:, 1] - P2[:, 0], P2[:, 2] - P2[:, 0]); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; n *= np.where((n * N2.mean(1)).sum(1) < 0, -1, 1)[:, None]; m = sec(P2.mean(1), n); E2[m] = renk_no(ne); de('el yüzey', int(m.sum())); continue
    if tur == 'sil': m = sec(P2, E2); P2, N2, U2, E2, T2 = P2[~m], N2[~m], U2[~m], E2[~m], T2[~m]; de('el silinen', int(m.sum())); continue  # sec(üçgenler, bölgeleri)
    if tur == 'tasi': m = sec(P2); P2 = P2.copy(); P2[m] = ne(P2[m]); de('el taşınan köşe', int(m.sum())); continue  # sec(noktalar) köşeleri ne(noktalar) yerine gider
    if tur == 'levha': q = np.array(cok, float); P2 = np.concatenate([P2, q[None, [0, 1, 2]], q[None, [0, 2, 3]]]); n = np.cross(q[1] - q[0], q[2] - q[0]); N2 = np.concatenate([N2, np.tile(n / np.linalg.norm(n), (2, 3, 1))]); U2 = np.concatenate([U2, np.full((2, 3, 2), -1.)]); E2 = np.r_[E2, [renk_no(ne)] * 2].astype(int); T2 = np.r_[T2, [0, 0]].astype(int); continue  # cok: dört köşe (3B), modeldeki aralığın arkasını kapatır
    if tur == 'halka':  # köşeleri kopuk çubuklardan yapılmış çerçeve (renk ne, yer sec) silinir, aynı yüzeye oturan tek parça çerçeve konur. eks: (en, derinlik), cok: orta çizgi (x, y; saat yönünün tersine)
        en_, der = eks; r0 = np.array([int(ne[i:i + 2], 16) / 255 for i in (1, 3, 5)]); renkler = np.array([(9., 9, 9)] + [tuple(p) for p in PAL[1:]]); m = (U2[..., 0].max(1) < 0) & (np.abs(renkler[E2] - r0).max(1) < .02) & sec(P2).all(1); q = P2[m].reshape(-1, 3); M_ = np.c_[np.ones(len(q)), q[:, 0] ** 2, q[:, 1]]; w = np.ones(len(q))
        for _ in range(20): c = np.linalg.lstsq(M_ * w[:, None], q[:, 2] * w, rcond=None)[0]; w = np.where(q[:, 2] > M_ @ c, 1., .03)
        P2, N2, U2, E2, T2 = P2[~m], N2[~m], U2[~m], E2[~m], T2[~m]; o = np.array(cok, float); t = np.roll(o, -1, 0) - np.roll(o, 1, 0); nd = np.stack([t[:, 1], -t[:, 0]], 1); nd /= np.linalg.norm(nd, axis=1)[:, None]; Y = []; pr = [(en_ / 2, -der, 1, 0), (en_ / 2, -.004, 1, .15), (en_ / 2 - .004, 0, .3, 1), (.004 - en_ / 2, 0, -.3, 1), (-en_ / 2, -.004, -1, .15), (-en_ / 2, -der, -1, 0)]; H_ = []
        for a, h, na, nh in pr: p = o + nd * a; n = np.c_[nd * na, np.full(len(o), nh)]; H_.append((np.c_[p, c[0] + c[1] * p[:, 0] ** 2 + c[2] * p[:, 1] + h], n / np.linalg.norm(n, axis=1)[:, None]))
        for (a, na), (b, nb) in zip(H_, H_[1:]):
            for i in range(len(o)): j = (i + 1) % len(o); Y += [((a[i], a[j], b[i]), (na[i], na[j], nb[i])), ((a[j], b[j], b[i]), (na[j], nb[j], nb[i]))]
        p, n = np.array([y[0] for y in Y]), np.array([y[1] for y in Y]); ters = (np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]) * n.sum(1)).sum(1) < 0; p[ters] = p[ters][:, ::-1]; n[ters] = n[ters][:, ::-1]
        P2 = np.concatenate([P2, p]); N2 = np.concatenate([N2, n]); U2 = np.concatenate([U2, np.full((len(p), 3, 2), -1.)]); E2 = np.r_[E2, np.full(len(p), renk_no(ne))].astype(int); T2 = np.r_[T2, np.zeros(len(p), int)]; de('el halka: silinen', int(m.sum()), 'eklenen', len(p), 'yüzey', np.round(c, 3).tolist()); continue
    if tur == 'amblem':  # cok: [(renk, çokgen), ...] ilki dış sınır. Altındaki parça silinir, amblem yüzeye yaslanan tek düz levha olarak örülür (az üçgen)
        K = Kes(); K.P, K.NL, K.UV = P2, N2, U2; n = np.cross(P2[:, 1] - P2[:, 0], P2[:, 2] - P2[:, 0]); K.N = n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; k3 = 3 - sum(eks); ic = oy(K, eks, cok[0][1], sec, esik=0.); P2, N2, U2 = K.P, K.NL, K.UV; E2, T2 = E2[K.ata], T2[K.ata]; q = P2[ic].reshape(-1, 3); on = np.sign(q[:, k3].mean()); M_ = np.c_[np.ones(len(q)), q[:, list(eks)]]; w = np.ones(len(q))
        for _ in range(12): c = np.linalg.lstsq(M_ * w[:, None], q[:, k3] * w, rcond=None)[0]; r = q[:, k3] - M_ @ c; w = 1 / (1 + (r / .003) ** 2)
        c[0] += on * max(.0015, float(np.percentile(r * on, 90))); P2, N2, U2, E2, T2 = P2[~ic], N2[~ic], U2[~ic], E2[~ic], T2[~ic]; pts, yz = [], []
        for _, p in cok: yz.append(list(range(len(pts), len(pts) + len(p)))); pts += [Vector(v) for v in p]
        vo, _e, fo, *_ = delaunay_2d_cdt(pts, [], yz, 1, 1e-6); v = np.array([tuple(p) for p in vo]); n = np.zeros(3); n[k3] = 1; n[list(eks)] = -c[1:]; n *= on / np.linalg.norm(n); Y = []
        for f in fo:
            p = np.zeros((3, 3)); p[:, list(eks)] = v[f]; p[:, k3] = c[0] + v[f] @ c[1:]; m = v[f].mean(0); no = [i for i, (_, pg) in enumerate(cok) if cokgen([tuple(z) for z in pg], np.array([m[0]]), np.array([m[1]]))[0]]
            if not no: continue
            if np.cross(p[1] - p[0], p[2] - p[0]) @ n < 0: p = p[::-1]
            Y.append((p, renk_no(cok[no[-1]][0])))
        P2 = np.concatenate([P2, [p for p, _ in Y]]); N2 = np.concatenate([N2, np.tile(n, (len(Y), 3, 1))]); U2 = np.concatenate([U2, np.full((len(Y), 3, 2), -1.)]); E2 = np.r_[E2, [e for _, e in Y]].astype(int); T2 = np.r_[T2, np.zeros(len(Y), int)]; de('el amblem', len(Y)); continue
    # cam üçgenleri de havuza girer (uv'siz), kesilir, içeride kalan hedefe geçer. ne: '#renk', 'boya' ya da cam numarası; tur 'cam': camın yeni sınırı budur, dışında kalan cam siyah çerçeve olur
    K = Kes(); hv = [(P2, N2, U2, E2, T2)] + [(CAMP[i], CAMN[i], np.full((len(CAMP[i]), 3, 2), -1.), np.full(len(CAMP[i]), -1 - i), np.full(len(CAMP[i]), -1)) for i in range(4)]; K.P, K.NL, K.UV = [np.concatenate([h[j] for h in hv]) for j in range(3)]; e = np.concatenate([h[3] for h in hv]); t = np.concatenate([h[4] for h in hv]); n = np.cross(K.P[:, 1] - K.P[:, 0], K.P[:, 2] - K.P[:, 0]); K.N = n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
    ic = oy(K, eks, cok, lambda X, N=None: sec(X)); e, t = e[K.ata], t[K.ata]; ic &= sec(K.P.mean(1))
    if tur == 'cam': e[ic] = -1 - ne
    elif tur == 'boya': e[ic & (e >= 0)] = 0
    else: e[ic & (e >= 0)] = renk_no(ne)
    g = e >= 0; P2, N2, U2, E2, T2 = K.P[g], K.NL[g], K.UV[g], e[g], np.maximum(t[g], 0)
    for i in range(4): m = e == -1 - i; CAMP[i], CAMN[i] = K.P[m], K.NL[m]
    de('el', tur, ne, int(ic.sum()))

# ---- egzoz uçları: modelin köşeli borusu silinir, yerine yuvarlak dudaklı krom boru (elips ya da köşesi yuvarlak dikdörtgen) konur. Ucun eğimi eski halkadan ölçülür
for x0, y0, rx, ry, rk, *yan in EGZ.get(AD, []):
    for sg in yan or (1, -1):
        X = P2 * (sg, 1, 1); us = 9 if rk else 2; f_ = (np.abs((X[..., 0] - x0) / rx) ** us + np.abs((X[..., 1] - y0) / ry) ** us) ** (1 / us); ic = (f_ < 1.1).all(1) & (X[..., 2] < -1.5).all(1); acik = np.array([0.] + [float(np.min(c)) for c in PAL[1:]])[E2] > .36; q = X[ic & (acik | (AD == 'navi'))].reshape(-1, 3)
        if len(q) < 12: de('egzoz halkası bulunamadı', x0, y0, sg); continue
        k = (np.arctan2(q[:, 1] - y0, q[:, 0] - x0) / np.pi * 8 + 8).astype(int); u = np.array([q[k == i][np.argmin(q[k == i][:, 2])] for i in np.unique(k)]); M_ = np.c_[np.ones(len(u)), u[:, 0] - x0, u[:, 1] - y0]; w = np.ones(len(u))
        for _ in range(15): c = np.linalg.lstsq(M_ * w[:, None], u[:, 2] * w, rcond=None)[0]; w = 1 / (1 + ((u[:, 2] - M_ @ c) / .006) ** 2)
        c[1:] = np.clip(c[1:], -.6, .6); duz_ = lambda p: c[0] + c[1] * (p[..., 0] - x0) + c[2] * (p[..., 1] - y0); or_ = X.mean(1); sil_ = (ic | acik & (np.hypot((or_[:, 0] - x0) / rx, (or_[:, 1] - y0) / ry) < 1) & (or_[:, 2] < -1.5)) & (X[..., 2] < duz_(X) + np.where(acik, .5, .16)[:, None]).all(1); P2, N2, U2, E2, T2 = P2[~sil_], N2[~sil_], U2[~sil_], E2[~sil_], T2[~sil_]
        if rk: k = acik[~sil_] & (np.abs(or_[~sil_][:, 0] - x0) < rx + .06) & (np.abs(or_[~sil_][:, 1] - y0) < ry + .06) & (or_[~sil_][:, 2] < -1.7); E2[k] = renk_no('#101114')  # köşeli uçta eski kromun kalıntısı yeni ucun arkasından üçgen üçgen çıkıyordu
        n_ = 32 if max(rx, ry) > .08 else 24
        kd = np.array(rk, float) if isinstance(rk, (list, tuple)) else None  # rk çokgense (dışa x, y; saat yönünün tersine): ucun kendi biçimi, köşeleri 14 mm yuvarlanır
        def cevre(d):
            if kd is not None:
                d1 = min(d, .022); r = max(.014 - d1, .003); t = np.roll(kd, -1, 0) - kd; m_ = np.stack([t[:, 1], -t[:, 0]], 1); m_ /= np.linalg.norm(m_, axis=1)[:, None]; p, m = [], []
                for i in range(len(kd)):
                    n0, n1 = m_[i - 1], m_[i]; q_ = np.linalg.solve(np.stack([n0, n1]), [n0 @ kd[i] - d1 - r, n1 @ kd[i] - d1 - r]); a0 = np.arctan2(n0[1], n0[0]); da = (np.arctan2(n1[1], n1[0]) - a0 + np.pi) % (2 * np.pi) - np.pi
                    for a in a0 + da * np.linspace(0, 1, 6): m.append((np.cos(a), np.sin(a))); p.append(q_ + r * np.array(m[-1]))
                p, m = np.array(p), np.array(m); return p * (1 if d <= .022 else max(0, 1 - (d - .022) / (ry * .97 - .022))) + (x0, y0), m
            if not rk: a = np.arange(n_) / n_ * 2 * np.pi; p = np.stack([(rx - d) * np.cos(a), (ry - d) * np.sin(a)], 1); m = np.stack([np.cos(a) / rx, np.sin(a) / ry], 1)
            else: r = max(rk - d, .002); a = np.radians(np.concatenate([np.linspace(k, k + 90, 7) for k in (0, 90, 180, 270)])); m = np.stack([np.cos(a), np.sin(a)], 1); p = np.sign(np.stack([np.repeat((1, -1, -1, 1), 7), np.repeat((1, 1, -1, -1), 7)], 1)) * (rx - d - r, ry - d - r) + m * r
            return p + (x0, y0), m / np.linalg.norm(m, axis=1)[:, None]
        L = (.011 if kd is not None else .016) if rk else .012; geri = np.array([c[1], c[2], -1]) / np.sqrt(1 + c[1] ** 2 + c[2] ** 2); Y = []
        for prof, r in (([(-.003, .035 if rk else .15), (-.003, .007), (-.0015, .002), (.0015, 0), (L - .003, 0), (L, .003), (L + .001, .02)], '#d5d9dc'), ([(L + .001, .02), (L + .003, .07)], '#24272a'), ([(L + .003, .07), (min(rx, ry) * .97, .07)], '#050506')):
            q = np.array(prof); t = np.gradient(q, axis=0) if len(q) > 2 else np.repeat(q[1:] - q[:1], 2, 0); t /= np.linalg.norm(t, axis=1)[:, None]; H_ = []
            for (d_, h), (td, th) in zip(q, t): p, m = cevre(d_); H_.append((np.c_[p, duz_(p) + h], np.c_[m, np.zeros(len(m))] * -th + geri * td))
            for (a, na), (b, nb) in zip(H_, H_[1:]):
                for i in range(len(a)): j = (i + 1) % len(a); Y += [(a[[i, j]].tolist() + [b[i].tolist()], [na[i], na[j], nb[i]], r), ([a[j].tolist(), b[j].tolist(), b[i].tolist()], [na[j], nb[j], nb[i]], r)]
        if kd is not None:  # eski ucun yeri ile yeni biçim arasındaki boşluk siyah levhayla kapanır
            p, _ = cevre(.004); p = np.concatenate([p[i] + (p[(i + 1) % len(p)] - p[i]) * np.linspace(0, 1, 7 if np.hypot(*(p[(i + 1) % len(p)] - p[i])) > .03 else 2)[:-1, None] for i in range(len(p))]); a = np.arctan2(p[:, 1] - y0, p[:, 0] - x0); k = 1.14 / (np.abs(np.cos(a) / rx) ** 9 + np.abs(np.sin(a) / ry) ** 9) ** (1 / 9); o = np.stack([x0 + k * np.cos(a), y0 + k * np.sin(a)], 1); u, v = np.c_[p, duz_(p) + .012], np.c_[o, duz_(o) + .02]
            for i in range(len(u)): j = (i + 1) % len(u); Y += [([u[i].tolist(), u[j].tolist(), v[i].tolist()], [geri] * 3, '#101114'), ([u[j].tolist(), v[j].tolist(), v[i].tolist()], [geri] * 3, '#101114')]
        p, n = np.array([y[0] for y in Y], float) * (sg, 1, 1), np.array([y[1] for y in Y], float) * (sg, 1, 1); alan = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]); g = np.linalg.norm(alan, axis=1) > 1e-10; ters = (alan * n.sum(1)).sum(1) < 0; p[ters] = p[ters][:, ::-1]; n[ters] = n[ters][:, ::-1]; p, n = p[g], n[g]
        P2 = np.concatenate([P2, p]); N2 = np.concatenate([N2, n]); U2 = np.concatenate([U2, np.full((len(p), 3, 2), -1.)]); E2 = np.r_[E2, np.array([renk_no(y[2]) for y in Y])[g]].astype(int); T2 = np.r_[T2, np.zeros(len(p), int)]; de('egzoz', sg, 'silinen', int(sil_.sum()), 'eklenen', len(p), 'uç z', round(float(c[0]), 3), 'eğim', np.round(c[1:], 2).tolist())

# ---- kapı kolları: modelin kırık kabartısı kapı yüzeyine düzlenir, yerine yuvası gölgeli üç boyutlu kol konur
def golge_n(m, eksen=False):
    """m pikselllerinde ekranda görünen (köşe normali + kabartma) yön, araba ekseninde"""
    t = TID[m]; p = KON[m].astype(float); a, b, c_ = P[t, 0], P[t, 1], P[t, 2]; v0, v1, v2 = b - a, c_ - a, p - a; d00, d01, d11, d20, d21 = (v0 * v0).sum(1), (v0 * v1).sum(1), (v1 * v1).sum(1), (v2 * v0).sum(1), (v2 * v1).sum(1); q = np.maximum(d00 * d11 - d01 * d01, 1e-18); u = np.clip((d11 * d20 - d01 * d21) / q, 0, 1); w = np.clip((d00 * d21 - d01 * d20) / q, 0, 1); n = (1 - u - w)[:, None] * NL[t, 0] + u[:, None] * NL[t, 1] + w[:, None] * NL[t, 2]; n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    T_, B_ = JAC[t][..., 0], JAC[t][..., 1]; T_ = T_ - (T_ * n).sum(1)[:, None] * n; T_ /= np.maximum(np.linalg.norm(T_, axis=1), 1e-9)[:, None]; B_ = B_ - (B_ * n).sum(1)[:, None] * n; B_ /= np.maximum(np.linalg.norm(B_, axis=1), 1e-9)[:, None]; k = kab[m][:, :2] * 2 - 1; r = T_ * k[:, :1] + B_ * k[:, 1:2] + n * np.sqrt(np.maximum(0, 1 - (k * k).sum(1)))[:, None]; r /= np.linalg.norm(r, axis=1)[:, None]; return (r, T_, B_) if eksen else r
for z0, y0, *kr in KOL.get(AD, []):
    for sg in (1, -1):
        X = np.concatenate([P2, *CAMP]); w = np.random.default_rng(3).dirichlet((1, 1, 1), 120); m = (X[..., 0].min(1) * sg > SP['W'] * .3 if sg > 0 else X[..., 0].max(1) < -SP['W'] * .3) & (np.abs(X[..., 2].mean(1) - z0) < .8) & (np.abs(X[..., 1].mean(1) - y0) < .5); Q = np.einsum('kb,tbc->tkc', w, X[m]).reshape(-1, 3); Q = Q[(np.abs(Q[:, 2] - z0) < .27) & (np.abs(Q[:, 1] - y0) < .12)]; a, b, x = Q[:, 2] - z0, Q[:, 1] - y0, Q[:, 0] * sg
        g_ = {}
        for i, j, v in zip(np.floor(a / .012).astype(int), np.floor(b / .012).astype(int), x): g_[(i, j)] = max(g_.get((i, j), 0), v)
        k = np.array(list(g_)); x = np.array(list(g_.values())); a, b = ((k + .5) * .012).T; dis = (np.abs(a) > .15) | (np.abs(b) > .062); M = lambda a, b: np.stack([np.ones_like(a), a, b, a * a, a * b, b * b, b ** 3], -1); wt = dis.astype(float) + 1e-4
        for _ in range(20): c = np.linalg.lstsq(M(a, b) * wt[:, None], x * wt, rcond=None)[0]; r = x - M(a, b) @ c; wt = (dis + 1e-4) / (1 + (r / .002) ** 2)
        ic_ = (r > .005) & (np.abs(a) < .16) & (np.abs(b) < .06); u0, u1, v0, v1 = (a[ic_].min(), a[ic_].max(), b[ic_].min(), b[ic_].max()) if ic_.sum() > 4 else (-.11, .11, -.02, .03)
        orta, yb = (u0 + u1) / 2, float(np.median(b[ic_ & (np.abs(a - (u0 + u1) / 2) < .05)])) if ic_.sum() > 4 else 0; boyu = np.clip(u1 - u0 + .01, .19, .225)
        # kapı aralığına dokunma: kutu ondan 7 mm içeride biter
        Kp = SP['kapi']; ara_z = [Kp['bp']] + ([np.interp(-y0, [-q[0] for q in Kp['egri']], [q[1] for q in Kp['egri']])] if Kp.get('egri') else []); z1, z2 = z0 + u0 - .04, z0 + u1 + .04
        for g_z in ara_z: z1 = max(z1, g_z + .007) if g_z < z0 else z1; z2 = min(z2, g_z - .007) if g_z > z0 else z2
        y1, y2 = y0 + v0 - .036, y0 + v1 + .026; kut = [(z1, y1), (z2, y1), (z2, y2), (z1, y2)]; K = Kes(); K.P, K.NL, K.UV = P2, N2, U2; n = np.cross(P2[:, 1] - P2[:, 0], P2[:, 2] - P2[:, 0]); K.N = n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]; dy_ = lambda X: X[..., 0] * sg - M(X[..., 2] - z0, X[..., 1] - y0) @ c; yuz = lambda X: (X[..., 0] * sg > SP['W'] * .3) & (dy_(X) > -.03) & (dy_(X) < .09)
        ic = oy(K, (2, 1), kut, yuz, esik=0.); P2, N2, U2 = K.P.copy(), K.NL.copy(), K.UV.copy(); E2, T2 = E2[K.ata], T2[K.ata]; m = P2.mean(1); ic |= (m[:, 2] > z1) & (m[:, 2] < z2) & (m[:, 1] > y1) & (m[:, 1] < y2) & yuz(m)
        acik = [k for k in range(1, len(PAL)) if PAL[k].min() > .5]; krom = kr[0] if kr else bool(np.isin(E2[ic], acik).mean() > .12); P2, N2, U2, E2, T2 = P2[~ic], N2[~ic], U2[~ic], E2[~ic], T2[~ic]
        # kapı yüzeyi (yer ve ekranda görünen ışık yönü) 4 mm'lik ızgarada: çevresi ölçülür, kolun altı yatay komşulardan doldurulur ki kıvrım çizgisi kolun altından sürsün
        h_ = .004; zi, yi = int(np.ceil((z2 - z1 + .06) / h_)), int(np.ceil((y2 - y1 + .06) / h_)); top, say_ = np.zeros((zi, yi, 4)), np.zeros((zi, yi)); m = IC & (KON[..., 0] * sg > SP['W'] * .3) & (ET == 0) & (FN[TID][..., 0] * sg > .3) & (KON[..., 2] > z1 - .03) & (KON[..., 2] < z2 + .03) & (KON[..., 1] > y1 - .03) & (KON[..., 1] < y2 + .03); q = KON[m].astype(float); o = (np.abs(dy_(q)) < .012) & ~((q[:, 2] > z1 - .001) & (q[:, 2] < z2 + .001) & (q[:, 1] > y1 - .001) & (q[:, 1] < y2 + .001)) & np.all([np.abs(q[:, 2] - g_z) > .006 for g_z in ara_z], 0); q = q[o]; gn = golge_n(m)[o]; i, j = ((q[:, 2] - z1 + .03) / h_).astype(int).clip(0, zi - 1), ((q[:, 1] - y1 + .03) / h_).astype(int).clip(0, yi - 1)
        np.add.at(top, (i, j), np.c_[q[:, 0] * sg, gn]); np.add.at(say_, (i, j), 1); bil = say_ > 0; A_ = np.where(bil[..., None], top / np.maximum(say_, 1)[..., None], 0); ZG, YG = np.meshgrid((np.arange(zi) + .5) * h_ + z1 - .03, (np.arange(yi) + .5) * h_ + y1 - .03, indexing='ij'); A_[..., 0] = np.where(bil, A_[..., 0], M(ZG - z0, YG - y0) @ c); A_[..., 1:] = np.where(bil[..., None], A_[..., 1:], gn.mean(0) if len(gn) else (sg, 0, 0))
        for _ in range(900): b = np.pad(A_, ((1, 1), (1, 1), (0, 0)), 'edge'); A_ = np.where(bil[..., None], A_, (5 * (b[2:, 1:-1] + b[:-2, 1:-1]) + b[1:-1, 2:] + b[1:-1, :-2]) / 12)
        for _ in range(2): b = np.pad(A_, ((1, 1), (1, 1), (0, 0)), 'edge'); A_ = (4 * A_ + b[2:, 1:-1] + b[:-2, 1:-1] + b[1:-1, 2:] + b[1:-1, :-2]) / 8
        def yzy(z, y):
            fz, fy = np.clip((np.asarray(z) - z1 + .03) / h_ - .5, 0, zi - 1.001), np.clip((np.asarray(y) - y1 + .03) / h_ - .5, 0, yi - 1.001); a, b = fz.astype(int), fy.astype(int); p, q = (fz - a)[..., None], (fy - b)[..., None]; r = (1 - p) * (1 - q) * A_[a, b] + p * (1 - q) * A_[a + 1, b] + (1 - p) * q * A_[a, b + 1] + p * q * A_[a + 1, b + 1]; n = r[..., 1:]; return r[..., 0], n / np.maximum(np.linalg.norm(n, axis=-1), 1e-9)[..., None]
        zc, yc = z0 + orta, y0 + yb; yT_, yN_ = [], []
        # yuva: hafif çukur gibi gölgelenen elips
        hal = [(0., 0.), (.45, .55), (.8, .75), (1., 0.)]; n_ = 20; G = []
        for ro, eg in hal: t = np.arange(n_ + 1) / n_ * 2 * np.pi; z_, y_ = zc + ro * .078 * np.cos(t), yc - .004 + ro * .034 * np.sin(t); xf, nf = yzy(z_, y_); nn = nf + eg * .62 * np.stack([0 * t, -np.sin(t), -np.cos(t)], -1); nn /= np.linalg.norm(nn, axis=1)[:, None]; G.append((np.stack([sg * (xf + .0006), y_, z_], -1), nn))
        kare = lambda p, q_, i: [(p[i], p[i + 1], q_[i + 1]), (p[i], q_[i + 1], q_[i])]
        for (p, a_), (q_, b_) in zip(G, G[1:]):
            for i in range(n_): yT_ += kare(p, q_, i); yN_ += kare(a_, b_, i)
        gz, gy = np.r_[z1 - .003, np.linspace(z1, z2, 17), z2 + .003], np.r_[y1 - .003, np.linspace(y1, y2, 10), y2 + .003]; ZZ, YY = np.meshgrid(gz, gy, indexing='ij'); xf, nf = yzy(ZZ, YY); xf = xf - np.where((ZZ < z1) | (ZZ > z2) | (YY < y1) | (YY > y2), .0012, 0); G = np.stack([sg * xf, YY, ZZ], -1)  # dış sıra 3 mm taşar ve 1 mm batar: birleşim yerinde aralık görünmez
        for i in range(len(gz) - 1):
            for j in range(len(gy) - 1): yT_ += kare(G[i], G[i + 1], j); yN_ += kare(nf[i], nf[i + 1], j)
        n1 = len(yT_)
        # kol: uçları yüzeye inen, yastık kesitli çubuk
        nu, nv = 14, 9; G = []
        for i in range(nu + 1):
            t = -1 + 2 * i / nu; e_ = 1 - abs(t) ** 5; ka = np.sqrt(max(0, 1 - max(0, (abs(t) - .86) / .14) ** 2)); hh, tt = .0145 * (.35 + .65 * ka), .0068 * (.3 + .7 * ka); z_ = zc + t * boyu / 2; f_ = np.arange(nv + 1) / nv * 2 * np.pi; y_ = yc + hh * np.sin(f_); xf, nf = yzy(np.full(nv + 1, z_), y_); de_ = .002 + .021 * e_; x_ = xf + de_ + tt * np.cos(f_); G.append(np.stack([sg * x_, y_, np.full(nv + 1, z_)], -1))
        G = np.array(G); du_ = np.gradient(G, axis=0); dv_ = np.stack([(np.roll(G[:, :-1], -1, 1) - np.roll(G[:, :-1], 1, 1))[:, i % nv] for i in range(nv + 1)], 1); nn = np.cross(du_, dv_); nn /= np.maximum(np.linalg.norm(nn, axis=-1), 1e-12)[..., None]; ort_ = G[:, :-1].mean(1)[:, None]; nn *= np.where(((G - ort_) * nn).sum(-1, keepdims=True) < 0, -1, 1)
        for i in range(nu):
            for j in range(nv): yT_ += kare(G[i], G[i + 1], j); yN_ += kare(nn[i], nn[i + 1], j)
        yT_, yN_ = np.array(yT_), np.array(yN_); g_ = np.cross(yT_[:, 1] - yT_[:, 0], yT_[:, 2] - yT_[:, 0]); ters_ = (g_ * yN_.mean(1)).sum(1) < 0; yT_[ters_] = yT_[ters_][:, ::-1]; yN_[ters_] = yN_[ters_][:, ::-1]
        P2 = np.concatenate([P2, yT_]); N2 = np.concatenate([N2, yN_]); U2 = np.concatenate([U2, np.full((len(yT_), 3, 2), -1.)]); E2 = np.r_[E2, np.zeros(n1, int), np.full(len(yT_) - n1, renk_no('#c9cdd1') if krom else 0)]; T2 = np.r_[T2, np.zeros(len(yT_), int)]; de('kol', 'sol' if sg > 0 else 'sağ', 'z', round(zc, 3), 'y', round(yc, 3), 'boy', round(float(boyu), 3), 'krom' if krom else 'boya', 'kabartı mm', round(float(r[ic_].max() * 1000)) if ic_.sum() else 0)

# ---- kabartma: sıkıştırma kareleri (8x8, 1-2 basamak) kenar koruyan süzgeçle gider
nx, ny = kab[..., 0] * 2 - 1, kab[..., 1] * 2 - 1; ham = (nx.copy(), ny.copy()); KN = KON.copy(); g = dolu.astype(np.float32); cek = np.array([1, 4, 6, 4, 1]) / 16.
ONB = f'{CIK}/{AD}_temiz.npy'  # 40 sn süren süzgecin sonucu saklanır (kaynak değişirse sil)
if os.path.exists(ONB): nx, ny = np.load(ONB)
for ad, sg in () if os.path.exists(ONB) else ((1, .05), (2, .035), (4, .03), (8, .026)):
    T = np.zeros((R, R), np.float32); X = np.zeros((R, R), np.float32); Y = np.zeros((R, R), np.float32); yk = (ad * mm * .0025 * 2.9) ** 2
    for i in range(5):
        for j in range(5):
            dx, dy = (i - 2) * ad, (j - 2) * ad; a, b = kaydir(nx, dx, dy), kaydir(ny, dx, dy); uz = ((kaydir(KN, dx, dy) - KN) ** 2).sum(2); w = cek[i] * cek[j] * kaydir(g, dx, dy) * np.exp(-((a - nx) ** 2 + (b - ny) ** 2) / (2 * sg * sg)) * (uz < yk + 1e-6); T += w; X += w * a; Y += w * b
    k = T > 1e-6; nx = np.where(k, X / np.maximum(T, 1e-6), nx).astype(np.float32); ny = np.where(k, Y / np.maximum(T, 1e-6), ny).astype(np.float32)
if not os.path.exists(ONB): np.save(ONB, np.stack([nx, ny]).astype(np.float32))
# arka tamponun yukarı bakan üst yüzü: güneş tam orada parlar, kabartmanın gürültüsü çizik çizik görünürdü. Yalnız kendi içinde, ortalaması korunarak düzleşir
raf = dolu & (FN[TID][..., 1] > .85) & (KON[..., 2] < P[..., 2].min() + .4) & (KON[..., 1] > .35) & (KON[..., 1] < .85) & (ET == 0)
if raf.any():  # yönler araba ekseninde ortalanır (üçgenlerin kendi ekseni farklı, orada ortalayınca yüz yüz kırılıyordu)
    r_, T_, B_ = golge_n(raf, True); V = np.zeros((R, R, 3), np.float32); V[raf] = r_
    for ad in (1, 2, 4, 8, 16, 8, 4, 2, 1) * 3:
        T = raf.astype(np.float32)[..., None]; Y = V * T
        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)): w = (raf & kaydir(raf, i * ad, j * ad) & (((kaydir(KN, i * ad, j * ad) - KN) ** 2).sum(2) < (ad * mm * .0025) ** 2))[..., None]; T = T + w; Y = Y + np.where(w, kaydir(V, i * ad, j * ad), 0)
        V = (Y / np.maximum(T, 1)).astype(np.float32)
    v = V[raf]; v = v / np.linalg.norm(v, axis=1)[:, None]; k_ = (T_ * B_).sum(1); p, q = (v * T_).sum(1), (v * B_).sum(1); w = np.maximum(1 - k_ * k_, .05); nx[raf] = np.clip((p - k_ * q) / w, -.95, .95); ny[raf] = np.clip((q - k_ * p) / w, -.95, .95)
de('tampon üstü piksel', int(raf.sum()))
if AD in DUZ: m = DUZ[AD](KON) & dolu; nx[m] = ny[m] = 0; de('düzlenen piksel', int(m.sum()))
de('kabartma temiz')

# ---- kapı, kaput, yakıt kapağı çizgileri: kabartmada iki yanı içe bakan ince oluk
hx_, hy_ = ham; adim = max(1.5, 5.5 / mm); r_ = np.zeros((R, R), np.float32); yon_ = np.zeros((R, R), np.int8)
def ara(a, dx, dy):
    """a'nın kesirli kaydırılmışı: sonuç[p] = a[p + (dx, dy)]"""
    ix, iy = int(np.floor(dx)), int(np.floor(dy)); fx, fy = dx - ix, dy - iy; return (1 - fx) * (1 - fy) * kaydir(a, -ix, -iy) + fx * (1 - fy) * kaydir(a, -ix - 1, -iy) + (1 - fx) * fy * kaydir(a, -ix, -iy - 1) + fx * fy * kaydir(a, -ix - 1, -iy - 1)
yonler = [(np.cos(k * np.pi / 8), np.sin(k * np.pi / 8)) for k in range(8)]; tum = []
for k, (c, s_) in enumerate(yonler):
    a = c * hx_ + s_ * hy_; y1, y2 = ara(a, -c * adim, -s_ * adim), ara(a, c * adim, s_ * adim); q = np.minimum(y1, -y2); uz_ = ara(a, -c * adim * 3, -s_ * adim * 3) - ara(a, c * adim * 3, s_ * adim * 3); q = np.where(uz_ < .55 * (y1 - y2), q, 0); m = q > r_; r_[m] = q[m]; yon_[m] = k
boyada = (ET == 0) & np.all([kaydir(ET == 0, i, j) for i, j in ((2, 0), (-2, 0), (0, 2), (0, -2))], 0) & IC; r_[~boyada] = 0
enb = np.zeros((R, R), bool)
for k, (c, s_) in enumerate(yonler): m = yon_ == k; enb |= m & (r_ >= ara(r_, c, s_)) & (r_ > ara(r_, -c, -s_))
ALT, UST = .05, .13; ince = enb & (r_ > ALT); de('çizgi adayı', int(ince.sum()), 'güçlü', int((ince & (r_ > UST)).sum()))
nk = {tuple(p) for p in np.argwhere(ince)}; K8 = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]; gor_ = set(); CZ = []
for p0 in list(nk):
    if p0 in gor_: continue
    y = [p0]; gor_.add(p0); g_ = []
    while y:
        p = y.pop(); g_.append(p)
        for i, j in [(i, j) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)]:
            q = (p[0] + i, p[1] + j)
            if q in nk and q not in gor_: gor_.add(q); y.append(q)
    if len(g_) * mm < 45: continue
    guc = np.mean([r_[p] for p in g_])
    if max(r_[p] for p in g_) < UST or guc < .07: continue
    # en uzun yolu çıkar, kalan dallar için yinele
    S = set(g_)
    while len(S) * mm > 45:
        def uzak(b):
            D = {b: None}; sira = [b]
            for p in sira:
                for i, j in sorted([(i, j) for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2) if i or j], key=lambda v: v[0] ** 2 + v[1] ** 2):
                    q = (p[0] + i, p[1] + j)
                    if q in S and q not in D: D[q] = p; sira.append(q)
            yol = [sira[-1]]
            while D[yol[-1]] is not None: yol.append(D[yol[-1]])
            return yol
        yol = uzak(uzak(next(iter(S)))[0]); a = np.array(yol, float)
        if np.hypot(*(np.diff(a, axis=0)).T).sum() * mm > 45: CZ.append(yol)
        S -= {(p[0] + i, p[1] + j) for p in yol for i in (-2, -1, 0, 1, 2) for j in (-2, -1, 0, 1, 2)}
de('çizgi', len(CZ), 'toplam m', round(sum(len(c) for c in CZ) * mm / 1000, 1))
def alt_nokta(p):
    k = yon_[p]; c, s_ = yonler[k]; a, b, d_ = [ara_nokta(r_, p[1] + t * c, p[0] + t * s_) for t in (-1, 0, 1)]; e = a - 2 * b + d_; t = .5 * (a - d_) / e if abs(e) > 1e-6 else 0; t = np.clip(t, -.6, .6); return p[1] + .5 + t * c, p[0] + .5 + t * s_
def ara_nokta(a, x, y): i, j = int(np.floor(x)), int(np.floor(y)); fx, fy = x - i, y - j; return (1 - fx) * (1 - fy) * a[j, i] + fx * (1 - fy) * a[j, i + 1] + (1 - fx) * fy * a[j + 1, i] + fx * fy * a[j + 1, i + 1]
DISK = (ET != 0) & dolu; yakin = DISK.copy()
for _ in range(int(round(14 / mm))): yakin |= np.any([kaydir(yakin, i, j) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))], 0)
CZ = [c for c in CZ if np.mean([yakin[p] for p in c]) < .55]  # renk sınırına yapışık giden iz çizgi değil, kenarın kendi gölgesi
HAT = [sade([alt_nokta(p) for p in c], TOL=max(1., 3.2 / mm), orta=False) for c in CZ]
# bir yanda bulunup öbür yanda bulunamayan çizgiyi aynala (iki yanın dokusu ayrı, biri daha bulanık olabiliyor)
from mathutils.kdtree import KDTree
yy_, xx_ = np.nonzero(IC & (ET == 0) & (ax > .3)); k = (yy_ % 2 == 0) & (xx_ % 2 == 0); yy_, xx_ = yy_[k], xx_[k]; KT = KDTree(len(yy_))
for i, p in enumerate(KON[yy_, xx_].tolist()): KT.insert(p, i)
KT.balance(); var = np.zeros((R, R), bool)
def sik(q, ad): n = [max(1, int(np.hypot(*(b - a)) / ad)) for a, b in zip(q, q[1:])]; return np.concatenate([a + (b - a) * np.arange(m)[:, None] / m for a, b, m in zip(q, q[1:], n)] + [q[-1:]])
NOK = [sik(q, 2.) for q in HAT]
for q in NOK: i = q.astype(int).clip(0, R - 1); var[i[:, 1], i[:, 0]] = True
YK = np.concatenate([KON[q[:, 1].astype(int).clip(0, R - 1), q[:, 0].astype(int).clip(0, R - 1)] for q in NOK]) if NOK else np.zeros((0, 3)); VT = KDTree(len(YK))
for i, p in enumerate(YK.tolist()): VT.insert(p, i)
VT.balance(); ekli = 0
for q in NOK:
    p3 = KON[q[:, 1].astype(int).clip(0, R - 1), q[:, 0].astype(int).clip(0, R - 1)] * (-1, 1, 1); par = []
    def bitir():
        global ekli
        if len(par) > 3 and np.hypot(*(par[-1] - par[0])) * mm > 30: HAT.append(sade(par, TOL=max(1., 3.2 / mm), orta=False)); ekli += 1
        par.clear()
    for p in p3[::2]:
        if abs(p[0]) < .3 or VT.find(p.tolist())[2] < .014: bitir(); continue
        co, i, uz_ = KT.find(p.tolist())
        if uz_ > .012: bitir(); continue
        u = np.array([xx_[i] + .5, yy_[i] + .5]); t = TID[yy_[i], xx_[i]]; dd = np.linalg.lstsq(JAC[t], p - KON[yy_[i], xx_[i]], rcond=None)[0]; u = u + dd * min(1, 2 / max(np.hypot(*dd), 1e-9))
        if par and np.hypot(*(u - par[-1])) * mm > 28: bitir()
        par.append(u)
    bitir()
de('aynalanan çizgi', ekli)
# kopuk çizgileri birleştir: uçları birbirine bakan, arası 16 cm'den kısa olanlar
def uc(q, son): q = q if son else q[::-1]; n = len(q); L = np.cumsum(np.r_[0, np.hypot(*np.diff(q[::-1], axis=0).T)]); k = min(n - 1, int(np.searchsorted(L, 40 / mm)) or 1); v = q[-1] - q[-1 - k]; return q[-1], v / max(np.hypot(*v), 1e-9)
UCL = [(i, s_, *uc(q, s_)) for i, q in enumerate(HAT) for s_ in (0, 1)]; aday = []
for a in range(len(UCL)):
    for b in range(a + 1, len(UCL)):
        if UCL[a][0] == UCL[b][0]: continue
        w = UCL[b][2] - UCL[a][2]; L = np.hypot(*w)
        if L * mm > 160 or L < 1e-6: continue
        e = w / L; c1, c2 = UCL[a][3] @ e, -(UCL[b][3] @ e)
        if L * mm < 14 or (c1 > .93 and c2 > .93): aday.append((L * (2 - min(c1, c2)), a, b, L))
kul, kop = set(), 0
for _, a, b, L in sorted(aday):
    if a in kul or b in kul: continue
    p, u, q, v = UCL[a][2], UCL[a][3], UCL[b][2], UCL[b][3]; t = np.linspace(0, 1, max(3, int(L / 12) + 2))[:, None]; e = (1 - t) ** 3 * p + 3 * (1 - t) ** 2 * t * (p + u * L / 3) + 3 * (1 - t) * t * t * (q + v * L / 3) + t ** 3 * q; i = np.clip(e.astype(int), 0, R - 1)
    if (ET[i[:, 1], i[:, 0]] != 0).mean() > .25: continue
    kul |= {a, b}; kop += 1; HAT.append(e)
de('birleştirilen kopukluk', kop)
uzay = lambda q: KON[q[:, 1].astype(int).clip(0, R - 1), q[:, 0].astype(int).clip(0, R - 1)].astype(float)
def boy3(q): p = uzay(sik(q, 3.)); a = np.linalg.norm(np.diff(p, axis=0), axis=1); return a[a < .05].sum()
BOY = [boy3(q) for q in HAT]; S3 = [uzay(sik(q, 3.)) for q in HAT]; tut = []
for i, q in enumerate(HAT):  # tek başına duran kısa çizik: gerçek aralık değil
    if BOY[i] > .13: tut.append(i); continue
    e = S3[i][[0, -1]]; bag = any(j != i and BOY[j] > .13 and np.min(np.linalg.norm(S3[j][:, None] - e[None], axis=2)) < .016 for j in range(len(HAT)))
    if bag: tut.append(i)
de('atılan kısa çizik', len(HAT) - len(tut)); HAT = [HAT[i] for i in tut]
YA = {}
for yn in (1, -1):
    no_ = np.nonzero(KON[yy_, xx_, 0] * yn > SP['W'] * .3)[0]; no_ = no_[FN[TID[yy_[no_], xx_[no_]], 0] * yn > .2]; ZK = KDTree(len(no_)); YA[yn] = ZK
    for i in no_: ZK.insert((0, KON[yy_[i], xx_[i], 1], KON[yy_[i], xx_[i], 2]), int(i))
    ZK.balance()
def yandan(yn, t):
    """yandan bakışta (z, y) çizgisini yn yanındaki kaporta yüzeyine çizer"""
    par, cik_ = [], []
    for z1_, y1_ in sik(np.array(t, float), .006):
        ad_ = [(q_ - .2 * abs(KON[yy_[i], xx_[i], 0]), q_, i) for co, i, q_ in YA[yn].find_n((0, y1_, z1_), 6)]; _, q_, i = min(ad_); u = np.array([xx_[i] + .5, yy_[i] + .5]); J = JAC[TID[yy_[i], xx_[i]]][1:]; u = u + np.clip(np.linalg.solve(J + 1e-12 * np.eye(2), np.array([y1_, z1_]) - KON[yy_[i], xx_[i], 1:]), -3, 3)
        if q_ > .012 or par and np.hypot(*(u - par[-1])) * mm > 20:
            if len(par) > 1: cik_.append(np.array(par))
            par = []
        if q_ <= .012: par.append(u)
    return cik_ + ([np.array(par)] if len(par) > 1 else [])
KP = SP.get('kapi')
if KP and AD != 'punto5':  # dokuda hiç olmayan kapı aralıkları: oyunun kapıyı ayırdığı ölçüyle (game.js partify). Bulunan çizgi varsa ona dokunulmaz
    us, al = KP.get('ust') or SP['belt'], KP['alt']; al += .004; on_ = [(z, y) for y, z in KP['onEgri']] if KP.get('onEgri') else [(KP['zF'], us), (KP['zF'], al)]; CK = [on_, [(KP['bp'], us), (KP['bp'], al)]]; ar_ = [(z, y) for y, z in KP['egri']] if KP.get('egri') else [(KP['zR'][0][1], us), (KP['zR'][0][1], al)] if SP.get('four') and KP.get('zR') else None
    if ar_: CK.append(ar_)
    zal = lambda c: float(np.interp(-al, [-p[1] for p in c], [p[0] for p in c])); CK.append([(zal(on_), al), (zal(ar_) if ar_ else KP['bp'], al)]); ek_k = 0
    for yn in (1, -1):
        v = [uzay(sik(q, 3.)) for q in HAT]; v = np.concatenate(v) if v else np.zeros((1, 3)); v = v[v[:, 0] * yn > .3]
        for c in CK:
            t = sik(np.array(c, float), .01); dik = abs(t[-1][1] - t[0][1]) > abs(t[-1][0] - t[0][0]); kay = np.full(len(t), np.nan)  # kay: bulunan çizginin ölçüden sapması
            for i, (z, y) in enumerate(t):
                a, b = (v[:, 1] - y, v[:, 2] - z) if dik else (v[:, 2] - z, v[:, 1] - y); m = (np.abs(a) < .009) & (np.abs(b) < .04)
                if m.any(): kay[i] = b[m][np.argmin(np.abs(b[m]))]
            va = np.isfinite(kay)
            if va.mean() < .3: HAT += yandan(yn, c); ek_k += 1; continue
            x_ = np.arange(len(t)); do_ = np.interp(x_, x_[va], kay[va]); i = 0  # eksik kalan parça, bulunanın devamı olarak tamamlanır
            while i < len(t):
                if va[i]: i += 1; continue
                j = i
                while j < len(t) and not va[j]: j += 1
                if j - i >= 3: k0, k1 = max(0, i - 2), min(len(t), j + 2); q = t[k0:k1].copy(); q[:, 0 if dik else 1] += do_[k0:k1]; HAT += yandan(yn, q); ek_k += 1
                i = j
    de('ölçüden çizilen kapı aralığı', ek_k)
if AD in CIZGISIZ: n0_ = len(HAT); HAT = [q for q in HAT if CIZGISIZ[AD](uzay(sik(q, 3.))).mean() < .5]; de('istenmeyen çizgi', n0_ - len(HAT))
for yn, z_, y_, w_, h_, rk in YAKIT.get(AD, []):  # yakıt kapağı: yanı (+1 sol, -1 sağ), ortası, eni, boyu, köşe yarıçapı; oradaki yarım çizgiler silinir (rk 0: yalnız silinir)
    ici = lambda p: (p[:, 0] * yn > .3) & (np.abs(p[:, 2] - z_) < w_ / 2 + .035) & (np.abs(p[:, 1] - y_) < h_ / 2 + .035); HAT = [q for q in HAT if ici(uzay(sik(q, 3.))).mean() < .5]; t = []
    if not rk: continue
    for cz, cy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)): t += [(z_ + cz * (w_ / 2 - rk) + rk * np.cos(np.radians(a0 + k * 11.25)), y_ + cy * (h_ / 2 - rk) + rk * np.sin(np.radians(a0 + k * 11.25))) for k in range(9)]
    HAT += yandan(yn, t + t[:1])

# ---- yaz: boya (tek renk, arabanınki), detay (renk köşede), kabartma: x, y karekök ölçekli (düz yerde ince basamak), alfa: çizgiye işaretli uzaklık, 1 basamak 0,16 mm
UZ = np.full((R, R), 1e9, np.float32); ISR = np.ones((R, R), np.float32); ERIM = 20.
for q in HAT:
    for i, (a, b) in enumerate(zip(q, q[1:])):
        pay = ERIM / mm * 1.6; x0, y0 = np.maximum(np.floor(np.minimum(a, b) - pay).astype(int), 0); x1, y1 = np.minimum(np.ceil(np.maximum(a, b) + pay).astype(int), R - 1); X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5); v = b - a; L2 = v @ v
        if L2 < 1e-6: continue
        t = np.clip(((X - a[0]) * v[0] + (Y - a[1]) * v[1]) / L2, 0, 1); c = np.round((a[0] + t * v[0]) - .5).astype(int).clip(0, R - 1), np.round((a[1] + t * v[1]) - .5).astype(int).clip(0, R - 1); fx, fy = a[0] + t * v[0] - (c[0] + .5), a[1] + t * v[1] - (c[1] + .5)
        ex, ey = X - (a[0] + t * v[0]), Y - (a[1] + t * v[1]); n2 = np.hypot(ex, ey); dl = np.zeros_like(ex)
        # mm cinsinden uzaklık: üçgenin doku -> 3B dönüşümüyle (yönlere göre ayrı ölçek)
        T = TID[y0:y1 + 1, x0:x1 + 1]; k = T >= 0; J = JAC[T]; w = np.stack([ex, ey], -1); dl = np.linalg.norm(J[..., 0] * w[..., :1] + J[..., 1] * w[..., 1:], axis=-1) * 1000; sg = np.where(v[0] * ey - v[1] * ex >= 0, 1, -1); m = k & (dl < UZ[y0:y1 + 1, x0:x1 + 1]) & (dl < ERIM); UZ[y0:y1 + 1, x0:x1 + 1][m] = dl[m]; ISR[y0:y1 + 1, x0:x1 + 1][m] = sg[m]
# çizginin çevresindeki bulanık oluk silinir (iki yandaki düz yüzeyle dolar): kenar kırığını gölgelendirici uzaklıktan keskin çizer
sil = (UZ < 11) & dolu; y_, x_ = np.nonzero(sil); no = np.full((R, R), -1); no[y_, x_] = np.arange(len(y_)); kom = [(np.clip(y_ + j, 0, R - 1), np.clip(x_ + i, 0, R - 1)) for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1))]; gec = [dolu[a, b] & (((KON[a, b] - KON[y_, x_]) ** 2).sum(1) < (mm * .003) ** 2) for a, b in kom]; pay_ = np.maximum(sum(g.astype(np.float32) for g in gec), 1)
for a in (nx, ny):
    for _ in range(260): a[y_, x_] = sum(np.where(g, a[p, q], 0) for (p, q), g in zip(kom, gec)) / pay_
al_ = np.where(UZ < ERIM, 128 + UZ * ISR / .16, 255); al_ = np.clip(al_, 1, 255) / 255
en = lambda v, a: (np.round(np.sign(v) * np.sqrt(np.abs(v)) * 127.5 / a) * a + 128).clip(0, 255) / 255  # a: basamak. 4: kayıpsız dosya üçte bir küçülür, düz yerde hata en çok 0,5 derece (oyunda dokunun küçük hâliyle yumuşar); tampon üstünde 1. Kayıplı webp kullanma: %98'de bile 2 dereceyi geçiyor, parlak boyada kare kare görünür
yak = dolu.copy()
for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)): yak |= kaydir(dolu, i, j)
KB = np.zeros((R, R, 4), np.float32); AD_ = np.where(raf, 1, 4); KB[..., 0] = np.where(yak, en(nx, AD_), .5); KB[..., 1] = np.where(yak, en(ny, AD_), .5); KB[..., 3] = al_
def yaz_im(a, yol): n = a.shape[0]; im = bpy.data.images.new('y', n, n, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(a.astype(np.float32).ravel()); im.filepath_raw = yol; im.file_format = 'WEBP'; im.save(quality=100); return os.path.getsize(yol) // 1024
KC = np.zeros((R, R, 4), np.float32); KC[..., 0] = np.where(yak, nx, 0); KC[..., 1] = np.where(yak, ny, 0); KC[..., 3] = al_; k2 = KC.reshape(R // 2, 2, R // 2, 2, 4).mean((1, 3)); AD_ = np.where(raf.reshape(R // 2, 2, R // 2, 2).any((1, 3)), 1, 4); k2[..., 0] = en(k2[..., 0], AD_); k2[..., 1] = en(k2[..., 1], AD_)
boy = (yaz_im(KB, f'{CIK}/{AD}_kabart.webp'), yaz_im(k2, f'{CIK}/{AD}_kabart_m.webp'))
for uc, on in (('f', 1), ('r', -1)):
    if not H['pl'].get(uc): continue
    yc = H['pl'][uc][0]; px = SP.get('plX') or 0 if uc == 'r' else 0; n = np.cross(P2[:, 1] - P2[:, 0], P2[:, 2] - P2[:, 0]); m = (P2[..., 2].mean(1) * on > 1.2) & (n[:, 2] * on > 0) & (np.abs(P2[..., 0] - px).min(1) < .3) & (np.abs(P2[..., 1] - yc).min(1) < .3); w = np.random.default_rng(2).dirichlet((1, 1, 1), 400); X = np.einsum('kb,tbc->tkc', w, P2[m]).reshape(-1, 3); satir = []
    for y in np.arange(yc - .054, yc + .055, .012): q = X[(np.abs(X[:, 1] - y) < .008) & (np.abs(X[:, 0] - px) < .25), 2] * on; satir.append((y, q.max() if len(q) else np.nan))
    a = np.array([v for v in satir if np.isfinite(v[1])])
    if len(a) < 5: de('plaka', uc, 'yüzey yok'); continue
    # en öndeki noktalara yaslanan düzlem: üst örtünün eğimi
    en_ = None
    for k in np.arange(-.4, .41, .02): c0 = (a[:, 1] - k * (a[:, 0] - yc)).max(); bos = (c0 + k * (a[:, 0] - yc) - a[:, 1]).mean(); en_ = min(en_ or (9,), (bos + abs(k) * .004, k, c0))
    H['pl'][uc] = [yc, round(float(en_[2] * on), 4), round(float(en_[1]), 3)]; de('plaka', uc, H['pl'][uc], 'ortalama boşluk mm', round(en_[0] * 1000, 1))
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); DR = np.array([(1, 1, 1)] + [tuple(lin(np.array(p, float))) for p in PAL[1:]]); tab = TAB[T2]
parca = [('paint', P2[(E2 == 0) & ~tab], N2[(E2 == 0) & ~tab], U2[(E2 == 0) & ~tab], None), ('detail', P2[(E2 > 0) & ~tab], N2[(E2 > 0) & ~tab], U2[(E2 > 0) & ~tab], np.repeat(DR[E2[(E2 > 0) & ~tab]][:, None], 3, 1))]
if tab.any(): parca.append(('tabela', P2[tab], N2[tab], None, np.repeat(DR[np.maximum(E2[tab], 1)][:, None], 3, 1)))
parca += [('g%d' % i, CAMP[i], CAMN[i], None, None) for i in range(4)] + [(k, v['P'], v['N'], v['U'], v['C']) for k, v in B.items() if k not in ('paint', 'detail', 'wheel') and k[0] != 'g']
def bin_yaz(yol, parca):
    parca = [(k, p.reshape(-1, 3), n.reshape(-1, 3), None if u is None else u.reshape(-1, 2), None if c is None else c.reshape(-1, 3)) for k, p, n, u, c in parca]; lo = np.min([p[1].min(0) for p in parca], 0) - .01; span = np.max([p[1].max(0) for p in parca], 0) + .01 - lo; HH = dict(H, lo=lo.tolist(), span=span.tolist(), parts=[]); G = b''; pad = lambda b: b + b'\0' * (-len(b) % 4)
    for k, p, n, u, c in parca:
        n = n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; A_ = [np.round((p - lo) / span * 65535 - 32768), np.round(n * 127)] + ([] if c is None else [np.round(np.sqrt(np.clip(c, 0, 1)) * 255)]) + ([] if u is None else [np.where(u[:, :1] < 0, 65535, np.round(np.stack([u[:, 0], 1 - u[:, 1]], 1).clip(0, 1) * 65534))])
        U, I = np.unique(np.hstack(A_).astype(np.int64), axis=0, return_inverse=True); I = I.ravel(); I3 = I.reshape(-1, 3); I = I3[(I3[:, 0] != I3[:, 1]) & (I3[:, 1] != I3[:, 2]) & (I3[:, 0] != I3[:, 2])].ravel(); z = np.zeros((len(U), 1), np.int64); assert len(U) < 65536
        G += pad(U[:, :3].astype('<i2').tobytes()) + np.hstack([U[:, 3:6], z]).astype('i1').tobytes(); j = 6
        if c is not None: G += np.hstack([U[:, 6:9], z]).astype('u1').tobytes(); j = 9
        if u is not None: G += U[:, j:j + 2].astype('<u2').tobytes()
        G += pad(I.astype('<u2').tobytes()); HH['parts'].append(dict(k=k, nv=len(U), ni=len(I), col=c is not None, uv=u is not None, i32=False))
    hb = json.dumps(HH, separators=(',', ':')).encode(); hb += b' ' * (-len(hb) % 4); open(yol, 'wb').write(struct.pack('<I', len(hb)) + hb + G); return len(G) // 1024
de('yazıldı KB: model', bin_yaz(f'{CIK}/{AD}.bin', parca), 'kabartma', boy, {k: len(p) for k, p, *_ in parca})

if BAK:
    # beş yönden çizim: kabartma gölgesi + bölge rengi + bulunan çizgiler (kırmızı)
    OL = 400
    renkli = np.array([(.55, .6, .68)] + [tuple(p) for p in PAL[1:]])[np.maximum(ET, 0)]; isik = np.clip(1 + 1.6 * (ham[0] * .7 + ham[1] * .7), .2, 2)[..., None]; re = np.clip(renkli * isik, 0, 1)
    for q in HAT:
        for a, b in zip(q, q[1:]):
            n = int(np.hypot(*(b - a)) * 2) + 2; t = np.linspace(0, 1, n)[:, None]; g_ = (a + (b - a) * t).astype(int); re[g_[:, 1].clip(0, R - 1), g_[:, 0].clip(0, R - 1)] = (1, 0, 0)
    yn = FN[TID]; X3 = KON; par = []
    for (u, v, s3, der) in ((2, 1, 0, 1), (2, 1, 0, -1), (2, 0, 1, 1), (0, 1, 2, 1), (0, 1, 2, -1)):
        m = IC & (yn[..., s3] * der > .12); a, b, c = X3[..., u][m], X3[..., v][m], X3[..., s3][m] * der; W, Hh = int(5.6 * OL) if u == 2 else int(2.2 * OL), int((1.9 if v == 1 else 2.2) * OL); i = ((a + (2.8 if u == 2 else 1.1)) * OL).astype(int); j = ((b + (0 if v == 1 else 1.1)) * OL).astype(int); k = (i >= 0) & (i < W) & (j >= 0) & (j < Hh); i, j, c, r3 = i[k], j[k], c[k], re[m][k]; o = np.argsort(c); im = np.ones((Hh, W, 3)) * .25; der_ = np.full((Hh, W), -9.); np.maximum.at(der_, (j, i), c); kk = c > der_[j, i] - .05; im[j[kk], i[kk]] = r3[kk]
        kir = kk & (r3[:, 0] > .99) & (r3[:, 1] < .01); im[j[kir], i[kir]] = (1, 0, 0); par.append(im)
    W = max(p.shape[1] for p in par); par = [np.pad(p, ((0, 6), (0, W - p.shape[1]), (0, 0))) for p in par]; buyuk = np.concatenate(par[::-1], 0); a = np.ones((*buyuk.shape[:2], 4), np.float32); a[..., :3] = buyuk; im = bpy.data.images.new('b', a.shape[1], a.shape[0]); im.pixels.foreach_set(a.ravel()); im.filepath_raw = f'{CIK}/{AD}_bak.png'; im.file_format = 'PNG'; im.save(); de('bak')
