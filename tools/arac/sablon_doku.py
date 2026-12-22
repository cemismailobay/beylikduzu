# ŞABLON. Kopyala: tools/arac/<ad>_doku.py. Renksiz, düşük poligonlu GLB; dış kasa AYNEN kalır, yalnız boyanır ve cam/kapı kenarından kesilir.
# blender -b --factory-startup -P tools/arac/<ad>_doku.py -- <dusuk.glb> <çıktı klasörü>      örnekler: egea_doku.py (yeni_uv ile ızgara), clio_doku.py (arka teker, silecek)
import os, sys, re, json; B0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, B0)
from doku_ortak import *
glb, cikti = map(os.path.abspath, sys.argv[sys.argv.index('--') + 1:]); AD = '<ad>'
Y = lambda *p: [((u - 960) / 400, .775 + (320 - v) / 400) for u, v in p]    # v_yan.jpg pikseli -> z, y
F = lambda *p: [(abs(480 - u) / 400, .775 + (320 - v) / 400) for u, v in p]  # v_on.jpg / v_arka.jpg pikseli -> |x|, y
SI, GR, KR, KIR = '#08090b', '#131416', '#c3c8cc', '#8e1420'; PX = 1 / 300  # siyah parlak, mat plastik, krom, reflektör; PX: 1 / (olc.py "doku piksel/m")
BOY, ON_AKS, ARKA_AKS, TR = 4.3, (1.3, .31), (-1.3, .31), .31
ts = B0 + f'/taslak/{AD}.json'; oyn = open(B0 + '/../../game.js', encoding='utf8').read()
KAPI = json.load(open(ts, encoding='utf8'))['kapi'] if os.path.exists(ts) else json.loads(re.sub(r'(\w+):', r'"\1":', re.search(r"doku: '" + AD + r"'[\s\S]*?kapi: (\{.*?\}) \}", oyn)[1]))
# camlar: ON/AR/UC yan cam yüzleri, CER hepsini saran siyah çerçeve (Y pikseli); OC/AC ön ve arka cam ((|x|, y), ortadan x=0 başlar ve biter)
ON = Y(); AR = Y(); UC = Y(); CER = Y(); OC = []; AC = []
def hazirla(a):
    # a.tek = (2, -1); a.tx0 = .5   # ön tekerler dönük modellendiyse düz duranı seç: (1 ön | 2 arka, 1 sol | -1 sağ)
    n = 0; yan = lambda X: (np.abs(X[..., 0]) > .42) & (X[..., 1] > .24)
    for p in (ON, AR, UC, CER): n += kesit(a, (2, 1), p, lambda X: (np.abs(X[..., 0]) > .42) & (X[..., 1] > .9))
    for C in (KAPI['egri'], KAPI['onEgri']): n += kesit(a, (2, 1), [(z, y) for y, z in C], yan, False)
    for s in (1, -1):
        m = lambda p: [(x * s, y) for x, y in p]; n += kesit(a, (0, 1), m(OC), lambda X: (X[..., 2] > .1) & (X[..., 1] > .95), False); n += kesit(a, (0, 1), m(AC), lambda X: (X[..., 2] < -.9) & (X[..., 1] > 1.0), False)
    print('kesim', n, 'ucgen eklendi')
a = Araba(glb, BOY, [ON_AKS, ARKA_AKS], TR, '#f1f2f1', hazirla=hazirla)
x, y, z, ax, nx, ny, nz, kk, boya = a.x, a.y, a.z, a.ax, a.nx, a.ny, a.nz, a.kk, a.boya; derz = lambda *k: a.derz(*k, px=PX)
gen = lambda p, e, o_: [(u * e, (v - o_) * e + o_) for u, v in p]
# 1 yan camlar (aynayı boyama: önde |x| sınırını aynanın iç kenarından küçük tut)
ys = (ax > .4) & (ax < .84) & (np.abs(nx) > .25) & (y > .88); boya(ys & cokgen(CER, z, y), SI)
for p in (ON, AR, UC):
    for i in (2, 3): a.camla(i, kk & ys & cokgen(p, z, y))
# 2 ön ve arka cam: önce siyah bant, sonra cam
on = kk & (z > .1) & (ny > .2) & cokgen(OC, ax, y); ar = kk & (z < -.9) & (nz < -.05) & cokgen(AC, ax, y)
boya(kk & (z > .1) & (ny > .2) & (nz > .1) & (y > .97) & cokgen(gen(OC, 1.055, 1.18), ax, y), SI); boya(kk & (z < -.9) & (nz < -.05) & cokgen(gen(AC, 1.06, 1.18), ax, y), SI); a.camla(0, on); a.camla(1, ar)
# 3 yan: kapı derzleri (KAPI ile aynı çizgi), kollar, sinyal, alt şerit, ayna altı ve ayna camı
yk = kk & (np.abs(nx) > .45) & (ax > .6); dz = lambda *p: derz(yk, Y(*p), z, y)
# 4 ön: far yatağı (lamba çizimiyle aynı noktalar, mm -> kutu), ızgara, amblem, alt ızgara, sis, plaka yeri
o = kk & (z > 1.3)
# far = boya(o & cokgen([(u0 + u / 1000, v0 - v / 1000) for u, v in FAR_MM], ax * cos - z * sin, y), '#161a20'); a.lamba(far, '#dfe5ea')
# 5 arka: stop yatağı (q = ax * cos + z * sin; u0 - mm / 1000), bagaj derzi, amblem, plaka yeri, siyah tampon altı, reflektör, egzoz
r = kk & (z < -1.3)
# st = boya(...); a.lamba(st, '#b3121c')
# S değerleri: f/r uç, y0 alt, h tavan, W BEL hizasında genişlik, zA/zB ön cam alt/üst z, zC/zD arka cam üst/alt z (iç döşeme sınırı, kasadan 10-20 cm içeride), hIn iç tavan (arka tavandan alçak)
a.bitir(cikti + '/' + AD, dict(f=BOY / 2, r=-BOY / 2, y0=.19, h=1.45, W=1.72, zA=1.0, zB=.28, zC=-1.1, zD=-1.6, belt=.97, hIn=1.36, hood=.97, tail=1.05), .21, .21, kol='#b9bec2', cukur='#17181a', plaka=(.45, .8))
