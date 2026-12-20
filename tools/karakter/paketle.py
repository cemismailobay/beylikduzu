# kiyafet.glb / kiyafet_k.glb dosyalarini kucultur (kiyafet.py'den sonra): py tools/karakter/paketle.py
# Konum 16 bit, yon ve agirlik 8 bit: gozle gorunmez (konum adimi 0.06 mm), indirme yariya iner. game.js kiyAc() acar.
import json, struct, sys
from array import array
OLC = 2.0  # konum ve yon/uv araligi: -2..2
def oku(yol):
    d = open(yol, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; return json.loads(d[20:20 + n]), d[28 + n:]
def paketle(yol):
    J, B = oku(yol)
    if J['asset'].get('extras', {}).get('paket'): return print(yol, 'zaten paketli')
    cik = bytearray(); BV = []; TUR = {}
    for m in J['meshes']:
        for p in m['primitives']:
            for ad, i in p['attributes'].items(): TUR[i] = ad
    for i, a in enumerate(J['accessors']):
        v = J['bufferViews'][a['bufferView']]; n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]; k = {5121: 'B', 5123: 'H', 5125: 'I', 5126: 'f', 5122: 'h', 5120: 'b'}[a['componentType']]
        A = array(k); s = v.get('byteOffset', 0) + a.get('byteOffset', 0); A.frombytes(B[s:s + a['count'] * n * A.itemsize]); ad = TUR.get(i, ''); adim = None
        if ad in ('POSITION', 'TEXCOORD_0'):
            assert max(map(abs, A)) < OLC, (ad, max(map(abs, A))); D = array('h')
            for q in range(0, len(A), n): D.extend([round(x / OLC * 32767) for x in A[q:q + n]] + [0] * (n % 2))
            A = D; a.update(componentType=5122, normalized=True); adim = 2 * (n + n % 2)
            if 'min' in a: a['min'] = [min(A[q::n + n % 2]) for q in range(n)]; a['max'] = [max(A[q::n + n % 2]) for q in range(n)]
        elif ad == 'NORMAL':
            D = array('b')
            for q in range(0, len(A), 3): D.extend([round(max(-1, min(1, x)) * 127) for x in A[q:q + 3]] + [0])
            A = D; a.update(componentType=5120, normalized=True); adim = 4
        elif ad == 'WEIGHTS_0':
            D = array('B')
            for q in range(0, len(A), 4):
                w = [round(x * 255) for x in A[q:q + 4]]; w[w.index(max(w))] += 255 - sum(w); D.extend(w)
            A = D; a.update(componentType=5121, normalized=True)
        while len(cik) % 4: cik.append(0)
        BV.append(dict(buffer=0, byteOffset=len(cik), byteLength=len(A) * A.itemsize, **({'byteStride': adim} if adim else {}))); a['bufferView'] = i; a.pop('byteOffset', None); cik += A.tobytes()
    J['bufferViews'] = BV; J['buffers'] = [{'byteLength': len(cik)}]; J['asset']['extras'] = {'paket': OLC}
    while len(cik) % 4: cik.append(0)
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    open(yol, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(cik)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(cik), b'BIN\0') + cik); print(yol, len(B) // 1024, '->', len(cik) // 1024, 'KB')
for ad in sys.argv[1:] or ('assets/chars/kiyafet.glb', 'assets/chars/kiyafet_k.glb'): paketle(ad)
