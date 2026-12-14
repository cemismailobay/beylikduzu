# Overture (2026-11-18) -> map.json: gerçek bina izleri (OSM + Microsoft) + yollar (köprü, tek yön, rampa, ad, hız)
import json, math, pyarrow.parquet as pq
from shapely import wkb, ops
from shapely.geometry import box, Polygon, LineString
from shapely.strtree import STRtree
M = json.load(open('map.json')); LON0, LAT0 = M['origin']; KX, KZ = M['k']
xz = lambda lo, la: ((lo - LON0) * KX, -(la - LAT0) * KZ)
mk = M['mask']; X0, Z0 = mk['x0'], mk['z0']; X1, Z1 = X0 + mk['w'] * mk['c'], Z0 + mk['h'] * mk['c']
B = Polygon(M['boundary'])
def enc(R):
    o = []; px = pz = 0
    for x, z in R: X, Zz = round(x * 4), round(z * 4); o += [X - px, Zz - pz]; px, pz = X, Zz
    return o
def sarea(R): return sum(R[i][0] * R[(i + 1) % len(R)][1] - R[(i + 1) % len(R)][0] * R[i][1] for i in range(len(R))) / 2
# ---- binalar
T = pq.read_table('bld.parquet').to_pylist(); blds = []; polys = []
for r in T:
    g = wkb.loads(r['geometry'])
    for p in (g.geoms if g.geom_type == 'MultiPolygon' else [g]):
        R = [xz(*c) for c in list(p.exterior.coords)[:-1]]
        if len(R) < 3: continue
        P = Polygon(R)
        if not P.is_valid or P.area < 12: continue
        c = P.centroid
        if not B.contains(c): continue
        R = [(round(x * 4) / 4, round(z * 4) / 4) for x, z in R]; dd = []
        for v in R:
            if not dd or abs(v[0] - dd[-1][0]) + abs(v[1] - dd[-1][1]) > 0.3: dd.append(v)
        R = dd
        if len(R) < 3: continue
        if sarea(R) < 0: R = R[::-1]
        h = r['height'] or ((r['num_floors'] or 0) * 3.0) or 0; m = r['min_height'] or 0
        blds.append([round(h), round(m), round(P.area), enc(R)]); polys.append(P)
old = [b for b in M['b']]
print('binalar', len(blds), 'eski', len(old))
# ---- uydurma dolgu binaları: gerçek binaya 6 m'den yakınsa at
tree = STRtree(polys); keepg = []
for g in M['g']:
    cx, cz, w, d, a = g[0] / 4, g[1] / 4, g[2] / 4, g[3] / 4, g[4] / 1000; ca, sa = math.cos(a), math.sin(a)
    R = [(cx + u * ca - v * sa, cz + u * sa + v * ca) for u, v in [(-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2)]]
    if len(tree.query(Polygon(R).buffer(6))): continue
    keepg.append(g)
print('dolgu', len(M['g']), '->', len(keepg))
# ---- yollar
CL = {'motorway': 'motorway', 'trunk': 'trunk', 'primary': 'primary', 'secondary': 'secondary', 'tertiary': 'tertiary', 'residential': 'minor', 'unclassified': 'minor', 'living_street': 'minor', 'service': 'service',
      'footway': 'foot', 'pedestrian': 'foot', 'steps': 'foot', 'cycleway': 'foot', 'path': 'path', 'bridleway': 'path', 'track': 'track'}
S = pq.read_table('seg.parquet').to_pylist(); clip = box(X0 - 300, Z0 - 300, X1 + 300, Z1 + 300)
R2 = {}; names = []; nix = {}; nbr = 0; now = 0; nlink = 0; ntn = 0
def frac_parts(rules, key):  # [(a,b)] kesirleri
    out = []
    for f in rules or []:
        if key(f): b = f.get('between'); out.append((b[0], b[1]) if b else (0.0, 1.0))
    return out
for r in S:
    if r['subtype'] != 'road': continue
    cls = CL.get(r['class']); sub = r['subclass']
    if not cls or sub in ('crosswalk', 'sidewalk', 'parking_aisle', 'driveway'): continue
    L = LineString([xz(*c) for c in wkb.loads(r['geometry']).coords])
    f = 0; link = 0
    for a in r['access_restrictions'] or []:
        w = a.get('when') or {}
        if a['access_type'] == 'denied' and w.get('heading') and not w.get('mode') and not w.get('using') and not w.get('vehicle') and not a.get('between'):
            f |= 2 if w['heading'] == 'backward' else 4
    if (f & 6) == 6: f &= ~6
    for rf in r['road_flags'] or []:
        if 'is_link' in rf['values']: link = 8
    lv = frac_parts(r['level_rules'], lambda x: (x['value'] or 0) >= 1); bb = frac_parts(r['road_flags'], lambda x: 'is_bridge' in x['values'])
    # dere üstü kısa köprüler zeminde kalır: yükseltme yalnız kat (level ≥ 1) ya da 60 m'den uzun köprü
    br = lv + [p for p in bb if (p[1] - p[0]) * L.length > 60]
    # alt geçit / tünel. Servis yolunda yalnız gerçek tünel bayrağı: OSM'de benzinlik tentesi altı "covered=yes + layer=-1" diye işaretli,
    # yalnız kata bakınca 6,7 m derin sahte alt geçit oluyordu (Petrol Ofisi, D-100 kuzey yanyolu)
    tn = (frac_parts(r['level_rules'], lambda x: (x['value'] or 0) <= -1) if cls != 'service' else []) + frac_parts(r['road_flags'], lambda x: 'is_tunnel' in x['values'])
    sp = 0
    for s in r['speed_limits'] or []:
        if s.get('max_speed') and not s.get('when'): sp = s['max_speed']['value']
    nm = (r['names'] or {}).get('primary')
    ni = -1
    if nm:
        if nm not in nix: nix[nm] = len(names); names.append(nm)
        ni = nix[nm]
    # köprü aralıklarına göre böl
    cuts = sorted(set([0.0, 1.0] + [x for p in br + tn for x in p])); pieces = []
    for i in range(len(cuts) - 1):
        a, b = cuts[i], cuts[i + 1]
        if b - a < 1e-6: continue
        mid = (a + b) / 2; isb = any(p[0] - 1e-6 <= mid <= p[1] + 1e-6 for p in br); ist = not isb and any(p[0] - 1e-6 <= mid <= p[1] + 1e-6 for p in tn)
        seg = ops.substring(L, a, b, normalized=True) if (a > 0 or b < 1) else L
        if seg.length < 0.3: continue
        pieces.append((seg, isb, ist))
    for seg, isb, ist in pieces:
        g = seg.intersection(clip)
        for gl in (g.geoms if g.geom_type == 'MultiLineString' else [g]):
            if gl.is_empty or gl.geom_type != 'LineString' or gl.length < 0.5: continue
            R = [(round(x * 4) / 4, round(z * 4) / 4) for x, z in gl.coords]; dd = []
            for v in R:
                if not dd or v != dd[-1]: dd.append(v)
            if len(dd) < 2: continue
            ff = f | (1 if isb else 0) | link | (16 if ist else 0); ntn += ist; nbr += isb; now += bool(f & 6); nlink += bool(link)
            R2.setdefault(cls, []).append([ff, enc(dd), ni, sp])
# metrobüs, iskele, inşaat: eskiden koru (Overture'da 'unknown')
for c in ('busway', 'pier', 'minor_construction'):
    if c in M['r']: R2[c] = [[x[0], x[1], -1, 0] for x in M['r'][c]]
for c, v in R2.items():
    from shapely.geometry import LineString as LS
print({c: len(v) for c, v in R2.items()}, 'kopru', nbr, 'tekyon', now, 'rampa', nlink, 'tunel', ntn, 'ad', len(names))
M['b'] = blds; M['g'] = keepg; M['r'] = R2; M['rn'] = names; M['v'] = 2
s = json.dumps(M, separators=(',', ':'), ensure_ascii=False); open('ov/map.json', 'w').write(s); print('bytes', len(s.encode()))
