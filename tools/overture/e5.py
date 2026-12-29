# E-5'i düzeltir: map.json (Overture'dan üretilmiş hâli) -> map.json. ov/seg.parquet ve ov/bld.parquet ister (fetch_seg.py, fetch.py).
#   python3 tools/overture/e5.py <ov klasörü>      ikinci kez çalıştırılırsa hiçbir şey yapmaz (M.e5)
# 1) Oyun alanı ilçe sınırında bitiyordu, sınır Haramidere yoncasını ortadan kesiyordu: Köfteci Yusuf'a dönen ilmeklere girilemiyordu. Alan yoncanın tamamını alır.
# 2) Haritanın bittiği yerde (x 3920) yol çimende kesiliyordu: ana yollar ve binalar görüntü için x 4450'ye kadar gerçek veriyle uzar.
# 3) İki yönü tek çizgi olan metrobüs parçaları iki tek yöne ayrılır (duraktaki gibi): düğümde daralma ve duvar kırığı kalmaz.
# 4) Yan yol, ana yol ve metrobüs çizgileri şerit genişliğinden yakınsa (OSM'de 1-5 m iç içe) en az kaydırmayla açılır.
import json, math, sys, pyarrow.parquet as pq
from collections import Counter
from shapely import wkb
from shapely.geometry import Polygon, LineString, Point, box
OV = sys.argv[1]; F = sys.argv[2] if len(sys.argv) > 2 else 'map.json'; M = json.load(open(F)); LON0, LAT0 = M['origin']; KX, KZ = M['k']
if M.get('e5'): print('zaten yapılmış'); sys.exit()
xz = lambda c: ((c[0] - LON0) * KX, -(c[1] - LAT0) * KZ); q4 = lambda v: (round(v[0] * 4) / 4, round(v[1] * 4) / 4)
def dec(a):
    x = z = 0; o = []
    for i in range(0, len(a), 2): x += a[i]; z += a[i + 1]; o.append((x / 4, z / 4))
    return o
def enc(R):
    o = []; px = pz = 0
    for x, z in R: X, Z = round(x * 4), round(z * 4); o += [X - px, Z - pz]; px, pz = X, Z
    return o
def tek(R):
    o = []
    for v in R:
        if not o or v != o[-1]: o.append(v)
    return o
R = {c: [[w[0], dec(w[1]), *w[2:]] for w in L] for c, L in M['r'].items()}

# ---- 1) oyun alanı
YONCA = Polygon([(3440, -1335), (3560, -1420), (3590, -1590), (3680, -1590), (3680, -1420), (3790, -1330), (3904, -1240), (3904, -1130), (3800, -1100), (3700, -1010), (3620, -880), (3600, -780), (3530, -780), (3530, -960), (3440, -1100)])
k = M['mask']; W, H, C = k['w'], k['h'], k['c']; A = bytearray()
for i in range(0, len(k['rle']), 2): A += bytes([k['rle'][i]]) * k['rle'][i + 1]
W2 = math.ceil((3920 - k['x0']) / C); B = bytearray()
for j in range(H):
    s = A[j * W:(j + 1) * W] + bytes([1]) * (W2 - W)
    for i in range(int((3420 - k['x0']) / C), W2):
        if s[i] == 1 and YONCA.contains(Point(k['x0'] + (i + .5) * C, k['z0'] + (j + .5) * C)): s[i] = 0
    B += s
rle = []
for v in B:
    if rle and rle[-2] == v: rle[-1] += 1
    else: rle += [v, 1]
k['w'], k['rle'] = W2, rle

# ---- 2) doğuya görüntü: yollar x 3920-4450, binalar x 3380-4450
CL = {'trunk': 'trunk', 'primary': 'primary', 'secondary': 'secondary', 'tertiary': 'tertiary', 'residential': 'minor', 'unclassified': 'minor'}; UC = box(3920, -1500, 4450, -560); n = 0
for r in pq.read_table(OV + '/seg.parquet').to_pylist():
    c = CL.get(r['class'])
    if not c or r['subtype'] != 'road': continue
    L = LineString([xz(p) for p in wkb.loads(r['geometry']).coords])
    if not L.intersects(UC): continue
    f = 0
    for a in r['access_restrictions'] or []:
        w = a.get('when') or {}
        if a['access_type'] == 'denied' and w.get('heading') and not w.get('mode') and not w.get('using') and not w.get('vehicle') and not a.get('between'): f |= 2 if w['heading'] == 'backward' else 4
    if f & 6 == 6: f = 0
    if any('is_link' in x['values'] for x in r['road_flags'] or []): f |= 8
    g = L.intersection(UC)
    for gl in g.geoms if g.geom_type == 'MultiLineString' else [g]:
        if gl.geom_type != 'LineString' or gl.length < 1: continue
        P = tek([q4(v) for v in gl.coords])
        if len(P) > 1: R[c].append([f, P, -1, 0]); n += 1
print('doğuya eklenen yol', n); n = 0; alan = Polygon(M['boundary'])
def sarea(P): return sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P))) / 2
for r in pq.read_table(OV + '/bld.parquet').to_pylist():
    g = wkb.loads(r['geometry'])
    for p in g.geoms if g.geom_type == 'MultiPolygon' else [g]:
        P = [xz(v) for v in list(p.exterior.coords)[:-1]]
        if len(P) < 3: continue
        S = Polygon(P); m = S.centroid if S.is_valid else None
        if m is None or S.area < 30 or alan.contains(m) or not (3380 < m.x < 4450 and -1760 < m.y < -560): continue
        P = tek([q4(v) for v in P]); P = P if sarea(P) > 0 else P[::-1]; ad = (r['names'] or {}).get('primary') or ''
        h = r['height'] or (r['num_floors'] or 0) * 3 or (66 if ad.startswith('HEP İstanbul') else 0)   # HEP: katı yazan iki blok 22 ve 25
        M['b'].append([round(h), round(r['min_height'] or 0), round(S.area), enc(P)]); n += 1
print('doğuya eklenen bina', n)

# ---- 3) metrobüs: çift yönlü çizgi -> iki tek yön, 4 m arayla (metrobüs soldan gider: her yönün sağı ortaya bakar)
def yana(P, d):   # sola d metre
    o = []
    for i in range(len(P)):
        a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; l = math.hypot(b[0] - a[0], b[1] - a[1]) or 1
        o.append((P[i][0] + (b[1] - a[1]) / l * d, P[i][1] - (b[0] - a[0]) / l * d))
    return o
key = lambda v: (round(v[0] * 2), round(v[1] * 2)); BW = R['busway']
ana = [w[1] for w in R['trunk'] if not w[0] & 8 and w[0] & 6 and w[1][0][0] > 3900 and abs(w[1][-1][0] - w[1][0][0]) > 60]
tek_, cift = [w for w in BW if w[0] & 6], [w for w in BW if not w[0] & 6]
def zinc(L):   # ucuca parçalar tek çizgi olsun: dönüşte ek yeri açılmasın
    L = [list(p) for p in L]; d = 1
    while d:
        d = 0
        for i in range(len(L)):
            for j in range(len(L)):
                if i != j and key(L[i][-1]) == key(L[j][0]): L[i] += L[j][1:]; L.pop(j); d = 1; break
                if i != j and key(L[i][-1]) == key(L[j][-1]): L[i] += L[j][::-1][1:]; L.pop(j); d = 1; break
                if i != j and key(L[i][0]) == key(L[j][0]): L[i] = L[i][::-1] + L[j][1:]; L.pop(j); d = 1; break
            if d: break
    return L
# doğu ucu: iki ana yolun tam ortası
def zAt(P, x):
    for a, b in zip(P, P[1:]):
        if min(a[0], b[0]) <= x <= max(a[0], b[0]) and a[0] != b[0]: return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])
uc = [v for w in cift for v in (w[1][0], w[1][-1]) if v[0] >= 3919.5]; assert len(uc) == 1, uc
orta = [uc[0]]
for x in range(3950, 4451, 30):
    z = sorted(t for t in (zAt(w[1], x) for w in R['trunk'] if not w[0] & 8) if t is not None)
    if len(z) >= 2: orta.append(q4((x, (z[0] + z[1]) / 2)))
cift.append([0, orta, -1, 50])
# köprü/tünel bayrağı parçaya özel: kaydırma birleşik çizgide hesaplanır, parçalara köşe köşe geri dağıtılır
Z = zinc([w[1] for w in cift]); sol, sag = {}, {}
for P in Z:
    if P[0][0] > P[-1][0]: P.reverse()
    for v, a, b in zip(P, yana(P, 2.0), yana(P, -2.0)): sol[key(v)] = q4(a); sag[key(v)] = q4(b)   # doğuya giderken sol = kuzey
yeni = []; print('çift yönlü metrobüs', len(cift), 'zincir', len(Z), [(round(P[0][0]), round(P[-1][0])) for P in Z])
yonK = None   # kuzeydeki yön doğuya mı gidiyor: var olan tek yönlü parçalardan
for f, P, *_ in tek_:
    if f & 4: P = P[::-1]
    o = min(tek_, key=lambda w: 1e9 if w[1] is P or w[1] == P or w[1] == P[::-1] else min(abs(v[0] - P[len(P) // 2][0]) for v in w[1]))
kz = lambda w, x: zAt(w[1], x)
for w in tek_:
    for u in tek_:
        if w is u or yonK is not None: continue
        a, b = kz(w, 3200), kz(u, 3200)
        if a is not None and b is not None and a < b: P = w[1][::-1] if w[0] & 4 else w[1]; yonK = P[-1][0] > P[0][0]
print('kuzey metrobüs doğuya:', yonK)
for f, P, *r in cift:
    P = P if P[0][0] < P[-1][0] else P[::-1]; a, b = [sol[key(v)] for v in P], [sag[key(v)] for v in P]
    if not yonK: a = a[::-1]
    else: b = b[::-1]
    yeni += [[f | 2, a, *r], [f | 2, b, *r]]
eski = [[w, list(w[1])] for w in tek_]
for w, P0 in eski:   # düğüme gelen tek yönler kendi yanlarındaki uca bağlanır (komşuya kaydırılmamış haliyle bakılır)
    P = w[1]
    for i, j in ((0, 1), (-1, -2)):
        if key(P[i]) in sol:
            v = P[i]; es = next(o for u, o in eski if u is not w and key(v) in (key(o[0]), key(o[-1]))); ez = zAt(es, P[j][0])
            P[i] = sol[key(v)] if (P[j][1] < ez if ez is not None else P[j][1] < v[1]) else sag[key(v)]
R['busway'] = tek_ + yeni

# ---- 4) enine açıklık
E = []; seg = [(a, b) for w in R['busway'] for a, b in zip(w[1], w[1][1:])]
for x in range(-760, 4441, 20):
    z = [a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) for a, b in seg if min(a[0], b[0]) <= x <= max(a[0], b[0]) and a[0] != b[0]]
    if z: E.append((x, sum(z) / len(z)))
for _ in range(3): E = [E[0]] + [(E[i][0], (E[i - 1][1] + 2 * E[i][1] + E[i + 1][1]) / 4) for i in range(1, len(E) - 1)] + [E[-1]]
ek = LineString(E); T = [i * 10 for i in range(int(ek.length / 10) + 1)]
def cerceve(t): p = ek.interpolate(t); a, b = ek.interpolate(max(0, t - 15)), ek.interpolate(min(ek.length, t + 15)); l = math.hypot(b.x - a.x, b.y - a.y); return p.x, p.y, (b.x - a.x) / l, (b.y - a.y) / l
FR = [cerceve(t) for t in T]
def kesis(P, i):
    x, z, ux, uz = FR[i]; o = []
    for a, b in zip(P, P[1:]):
        s, t = (a[0] - x) * ux + (a[1] - z) * uz, (b[0] - x) * ux + (b[1] - z) * uz
        if (s > 0) == (t > 0): continue
        dx, dz = b[0] - a[0], b[1] - a[1]
        if abs(dx * ux + dz * uz) < .8 * math.hypot(dx, dz): continue
        q = s / (s - t); n = -(a[0] + dx * q - x) * uz + (a[1] + dz * q - z) * ux
        if abs(n) < 45: o.append(n)
    return o
DUR = [(-340, -2710), (554, -2258), (1196, -1935), (1842, -1618), (2535, -1284), (3226, -1214)]   # duraklar: peron aralığı değişmez
def rol(i):   # [yanK, anaK, busK, busG, anaG, yanG], ara yol var mı (K, G)
    L = {c: [(n, w[0] & 8) for w in R[c] for n in kesis(w[1], i)] for c in ('busway', 'trunk', 'primary')}
    b = sorted((n for n, _ in L['busway']), key=abs)[:2]
    if len(b) < 2: return None
    b.sort(); t = [n for n, l in L['trunk'] if not l]; p = [n for n, l in L['primary'] if not l]; ara = [n for c in L for n, l in L[c] if l]
    mk, mg = max((n for n in t if n < b[0] + 1), default=None), min((n for n in t if n > b[1] - 1), default=None)
    if mk is None or mg is None or mk < -24 or mg > 24: return None
    yk, yg = max((n for n in p if n < mk - 1), default=None), min((n for n in p if n > mg + 1), default=None)
    if yk is not None and mk - yk > 24: yk = None
    if yg is not None and yg - mg > 24: yg = None
    return [yk, mk, *b, mg, yg], any(yk is not None and yk < n < mk for n in ara), any(yg is not None and mg < n < yg for n in ara)
AG = [4, 1.3, 1, 1, 1.3, 4]; RL = [rol(i) for i in range(len(T))]
def coz(p, r, i):   # ağırlıklı en küçük kaydırma, aralıklar en az bu kadar (sıralı regresyon: komşuyu iten grup birlikte kayar)
    x, z = FR[i][:2]; dur = any(math.hypot(x - a, z - b) < 75 for a, b in DUR); kutu = math.hypot(x - 1375, z + 1860) < 100   # belediye tüneli: durağın adası (üstü yaya yolu) tünele kadar 8.9 m, öteki aralıklara kolon sırası sığar
    o = r[0]; J = [j for j in range(6) if p[j] is not None]; c = [0.0]
    for a, b in zip(J, J[1:]):
        g = {(0, 1): 10.3, (1, 2): 8.5, (2, 3): 4.0, (3, 4): 8.5, (4, 5): 10.3}[(a, b)]
        if (a, b) == (2, 3) and dur: g = max(g, o[b] - o[a])
        if kutu: g = {(0, 1): g, (1, 2): 9.4, (2, 3): 8.9, (3, 4): 9.3, (4, 5): 10.9}[(a, b)]
        if (a, b) == (0, 1) and r[1] or (a, b) == (4, 5) and r[2]: g = min(16.5, max(g, o[b] - o[a]))
        c.append(c[-1] + g)
    G = []
    for j, cc in zip(J, c):
        w = AG[j] * (12 if dur and j in (2, 3) else 1); G.append([(p[j] - cc) * w, w, 1])
        while len(G) > 1 and G[-2][0] / G[-2][1] > G[-1][0] / G[-1][1]: a = G.pop(); G[-1] = [G[-1][0] + a[0], G[-1][1] + a[1], G[-1][2] + a[2]]
    y = [q[0] / q[1] for q in G for _ in range(q[2])]; d = [None] * 6
    for j, cc, v in zip(J, c, y): d[j] = v + cc - o[j]
    return d
D = [None if r is None else [None if v is None else 0.0 for v in r[0]] for r in RL]
for tur in range(4):
    Y = [None if r is None else coz([None if v is None else v + e for v, e in zip(r[0], d)], r, i) for i, (r, d) in enumerate(zip(RL, D))]
    for i in range(len(T)):
        if Y[i] is None: continue
        for j in range(6):
            if Y[i][j] is None: continue
            s = g = 0
            for m in range(max(0, i - 6), min(len(T), i + 7)):
                if Y[m] is not None and Y[m][j] is not None: w = math.exp(-((m - i) / 2.5) ** 2 / 2); s += w * Y[m][j]; g += w
            D[i][j] = s / g
for i in range(len(T)):   # batı ucunda (TÜYAP) sıfıra iner
    if D[i]: D[i] = [None if v is None else v * min(1, max(0, (T[i] - 20) / 80)) for v in D[i]]
print('en çok kayma (yanK anaK busK busG anaG yanG)', [round(max((abs(d[j]) for d in D if d and d[j] is not None), default=0), 2) for j in range(6)])
def kay(v):
    p = Point(v)
    if ek.distance(p) > 48: return 0, 0, 0
    t = ek.project(p); i = min(len(T) - 2, int(t / 10)); f = t / 10 - i; x, z, ux, uz = cerceve(t); n = -(v[0] - x) * uz + (v[1] - z) * ux
    if t < 1 or t > ek.length - 1: return 0, 0, 0
    def at(m):
        if D[m] is None: return 0
        q = [(a, b) for a, b in zip(RL[m][0], D[m]) if a is not None]; q = [(q[0][0] - 16, 0)] + q + [(q[-1][0] + 16, 0)]
        if n <= q[0][0] or n >= q[-1][0]: return 0
        for (a, da), (b, db) in zip(q, q[1:]):
            if a <= n <= b: return da + (db - da) * (n - a) / max(b - a, 1e-6)
        return 0
    d = at(i) * (1 - f) + at(i + 1) * f; return -uz * d, ux * d, d
n = 0; SAY = Counter(key(v) for L in R.values() for w in L for v in w[1])   # iki yolun paylaştığı köşe atılmaz
for c, L in R.items():
    if c in ('pier', 'minor_construction'): continue
    for w in L:
        P = w[1]; Q = []
        for a, b in zip(P, P[1:]):   # E-5 boyunca giden uzun parçaya ara nokta
            l = math.hypot(b[0] - a[0], b[1] - a[1]); m = max(1, round(l / 25)) if c in ('trunk', 'primary', 'busway') and l > 30 and (ek.distance(Point(a)) < 48 or ek.distance(Point(b)) < 48) else 1
            Q += [(a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m, j) for j in range(m)]
        Q.append((*P[-1], 0)); S = [kay(v[:2]) for v in Q]
        if not any(abs(s[2]) > .05 for s in S): continue
        n += 1; Y = [(q4((v[0] + s[0], v[1] + s[1])), v[2], s[2]) for v, s in zip(Q, S)]; o = [Y[0]]
        for i in range(1, len(Y) - 1):   # doğru üstünde kalan ara nokta atılır
            a, b, v = o[-1][0], Y[i + 1][0], Y[i][0]
            if c in ('trunk', 'busway') and SAY[key(Q[i][:2])] < 2 and min(math.dist(a, v), math.dist(Y[-1][0], v)) < 1.5: continue   # uca yapışık köşe çizgiyi büküyordu
            if Y[i][1] and LineString([a, b]).distance(Point(v)) < .13 and math.hypot(b[0] - a[0], b[1] - a[1]) < 110: continue
            o.append(Y[i])
        o.append(Y[-1]); w[1] = tek([v[0] for v in o])
print('kaydırılan yol', n)
SAY = Counter(key(v) for L in R.values() for w in L for v in w[1])
for c in ('trunk', 'busway'):   # uca yapışık köşe (OSM'de 25-35 cm) uçtaki korkuluğu yana büküyordu
    for w in R[c]: w[1] = [v for i, v in enumerate(w[1]) if i in (0, len(w[1]) - 1) or SAY[key(v)] > 1 or min(math.dist(v, w[1][0]), math.dist(v, w[1][-1])) >= 1]
M['r'] = {c: [[w[0], enc(w[1]), *w[2:]] for w in L if len(w[1]) > 1] for c, L in R.items()}; M['e5'] = 1
s = json.dumps(M, separators=(',', ':'), ensure_ascii=False); open(F, 'w').write(s); print('bayt', len(s.encode()))
