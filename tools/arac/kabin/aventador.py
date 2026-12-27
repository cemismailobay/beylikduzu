# Lamborghini Aventador LP 700-4 (2014). Kaynak: kullanıcının iç mekân fotoğrafı (turuncu ve siyah deri, altıgen siper, köprü düğmeler, kırmızı marş kapağı)
# Araba alçak: göz 21 cm aşağıda ve taban yakın. Bu yüzden taban, koltuk, pedal, tavan ve arka duvar ortak takımdan değil burada kurulur; hazır kabinden hiçbir şey kalmaz (A.hazir)
from mathutils.bvhtree import BVHTree
A = Kabin('aventador', 'aventador'); K, D = A.K, A.D; A.hazir = False
MT.update(tor=('#a95f3e', .5, 0), port=('#c46a35', .5, 0), koltuk=('#cd7034', .52, 0), koltuk2=('#cd7034', .52, 0), kapi1=('#c46a35', .52, 0), ust=('#3a3b3f', .7, 0), gri=('#76777a', .42, 0), simitg=('#4a4b4e', .55, 0), kumas=('#3a3a3d', .95, 0), gob=('#3f4043', .5, 0), serit=('#b9bdc2', .36, 1), kirmizi=('#d0141a', .3, 0), alt=('#2c2c2f', .8, 0))
A.H['gece'] = '#fff1e0'; A.H['ibreR'] = '#ff7a1a'
# sürücü yatık oturur, bacaklar öne uzanır (game.js surucuPoz okur): kalça [y, z], ayaklar [taraf, [x, y, z], diz dışa]
A.H['poz'] = {'pel': [.515, -.135], 'ayak': [['l', [.545, .485, .665], .36], ['r', [.285, .485, .665], -.34]]}
# ---- atlas
A.at('logo', 128, 128, 'logo', marka='lamborghini'); A.at('karbon', 384, 256, 'karbon'); A.at('karbon2', 256, 128, 'karbon'); A.at('hop', 200, 200, 'izgara'); A.at('delik', 128, 128, 'izgara', zemin='#4b4c4f', renk='#222325'); A.at('dikis', 512, 16, 'dikis', zemin='#2b2b2d', renk=['#8a8c90']); A.at('dikist', 512, 16, 'dikis', zemin='#a95f3e', renk=['#4a2413']); A.at('dikisp', 512, 16, 'dikis', zemin='#cd7034', renk=['#5a2c12'])
A.at('kapitone', 256, 256, 'kapitone', zemin='#2b2b2e', renk='#3b3b3f'); A.at('cam4', 130, 110, 'tus', zemin='#1b1c1e', sat=[['▲▼', '▲▼'], ['◐', '⚿']], b=20)
A.at('tussol', 100, 150, 'tus', zemin='#a9adb2', tus='#17181a', sat=[['☎'], ['▲'], ['▼']], b=30); A.at('tussag', 100, 150, 'tus', zemin='#a9adb2', tus='#17181a', sat=[['♪'], ['▲'], ['▼']], b=30)
A.at('klimasol', 110, 110, 'tus', zemin='#101113', sat=[['AUTO'], ['A/C'], ['♨']], b=22); A.at('klimasag', 110, 110, 'tus', zemin='#101113', sat=[['▥'], ['⁂'], ['▤']], b=22); A.at('klimaor', 190, 110, 'panel', zemin='#101113', p=[['t', '21.0°', 40, 26, 22, '#f0f2f4'], ['t', '21.0°', 150, 26, 22, '#f0f2f4'], ['t', '−', 24, 78, 28, '#dfe2e5'], ['t', '+', 166, 78, 28, '#dfe2e5']])
A.at('mod', 220, 56, 'tus', zemin='#0f1012', sat=[['STRADA', 'SPORT', 'CORSA']], b=17); A.at('yan1', 60, 240, 'tus', zemin='#101113', sat=[['RADIO'], ['MEDIA'], ['NAV'], ['CAR']], b=15); A.at('yan2', 60, 240, 'tus', zemin='#101113', sat=[['TEL'], ['INFO'], ['TONE'], ['SET']], b=15); A.at('altt', 220, 56, 'tus', zemin='#0f1012', sat=[['P', 'M', 'R']], b=26)
A.at('mars', 120, 120, 'panel', zemin='#17181a', p=[['c', 60, 60, 54, '#26272a'], ['t', 'START', 60, 42, 22, '#f2f3f4'], ['t', 'ENGINE', 60, 62, 15, '#ff5a3a'], ['t', 'STOP', 60, 82, 22, '#f2f3f4']]); A.at('mmi', 110, 110, 'panel', zemin='#1a1b1d', p=[['h', 55, 55, 46, '#5c5f64', 4], ['h', 55, 55, 28, '#34363a', 3], ['c', 55, 55, 10, '#0c0d0e']])
for i, t in enumerate(['◐', '◧', '≋', '⇕', 'ESC', 'P≋', '⚿', '♨', '⬒', '⚠', '⬓', '♨']): A.at('k%d' % i, 44, 44, 'panel', zemin='#151618', p=[['t', t, 22, 23, 18 if len(t) > 1 else 26, '#ff4a3a' if t == '⚠' else '#e8eaec']])
A.at('hoparlor', 160, 100, 'izgara')
# ---- yardımcılar
def cokgen(P, M, z0, z1, mat, S=None, bev=.0015, seg=1):  # düzlemde çokgen, z0 (sürücü yüzü) .. z1 kalınlık
    n = len(P); kapali([(x, y, z0) for x, y in P] + [(x, y, z1) for x, y in P], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mat, S or K, bev, seg, M)
def alti(en, boy, kir): return [(-en / 2, 0), (-en / 2 + kir, -boy / 2), (en / 2 - kir, -boy / 2), (en / 2, 0), (en / 2 - kir, boy / 2), (-en / 2 + kir, boy / 2)]
def yuvar(P, r, n=5):  # köşeleri yuvarlatılmış çokgen
    o = []
    for i, p in enumerate(P):
        p = Vector(p); a = (Vector(P[i - 1]) - p); b = (Vector(P[(i + 1) % len(P)]) - p); q = min(r, a.length * .45, b.length * .45); a = p + a.normalized() * q; b = p + b.normalized() * q
        for k in range(n + 1): t = k / n; o.append(tuple(a.lerp(p, t).lerp(p.lerp(b, t), t)))
    return o
def kalkan(S, ad, M, en, boy):  # logo, kalkanın kendi kenarından kesik (lib/kokpit.js LOGO.lamborghini ile aynı eğriler)
    q = lambda a, b, c: [tuple((1 - t) ** 2 * a[k] + 2 * t * (1 - t) * b[k] + t * t * c[k] for k in (0, 1)) for t in (i / 6 for i in range(6))]; P = q((8, 20), (64, -2), (120, 20)) + q((120, 20), (120, 78), (64, 124)) + q((64, 124), (8, 78), (8, 20)); P = [(.5 + (x / 128 - .5) * .985, .5 + (y / 128 - .5) * .985) for x, y in P]
    S.ekle([tuple(M @ Vector(((.5 - u) * en, (.5 - v) * boy, 0))) for u, v in P], [tuple(range(len(P)))], 'beyaz', [[uvk(ad, u, v) for u, v in P]], bak=tuple(M @ Vector((0, 0, -5))))
def bas_dugme(M, x, y, ad, en=.0205, boy=.034):  # köprü (uçak tipi) düğme: altıgen krom çerçeve, içinde eğik kol, altında simge
    cokgen(yuvar([(-en / 2, -boy * .42), (-en * .32, -boy / 2), (en * .32, -boy / 2), (en / 2, -boy * .42), (en / 2, boy * .42), (en * .32, boy / 2), (-en * .32, boy / 2), (-en / 2, boy * .42)], .002, 1), M @ Matrix.Translation((x, y, 0)), -.0055, .004, 'krom', bev=.0012)
    kutu(K, 'mat', (x, y, -.0052), (en * .74, boy * .82, .003), M=M, bev=0); kutu(K, 'plastik', (x, y + boy * .17, -.0095), (en * .62, boy * .38, .008), (-.42, 0, 0), M=M, bev=.0018, seg=1); kutu(K, 'krom', (x, y + boy * .30, -.0138), (en * .62, .0032, .0035), (-.42, 0, 0), M=M, bev=0); etiket(K, ad, (x, y - boy * .23, -.0070), en * .62, en * .62, M=M)
# ---- torpido: üstü düz siyah deri; siper ayrı parça
torpido([], yt=.868, yb=.842, dikis=None, duz=lambda x: .010 * sm(.62, .15, abs(x)), dudak=.011)
serit(K, 'dikis', [(x, .8692 + .010 * sm(.62, .15, abs(x)), .432 + egri(x)) for x in np.linspace(-.78, .78, 60)], .007, lambda i: (0, 1, -.1))
for i, (x, y, z) in enumerate(K.v):  # siperin arkasında üst döşeme geri çekilir
    k = sm(.225, .205, abs(x - .36))
    if z < .56: K.v[i] = (x, y, z + (.56 + .1 * (z - .40) - z) * k)
# ön yüz: turuncu deri, sürücüye doğru kabarır, alt kenarı ortaya doğru yükselir
def onyuz(x0, x1, n):
    R = []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n; a = abs(x); k = sm(.13, .62, a); ya = .700 - .085 * k; e = egri(x); b = .012 + .034 * k; yk = .800 - .030 * k  # yk: kırım çizgisi
        yv = .055 * sm(.232, .195, abs(x - .36)); R.append([(x, y, z + e + yv * sm(.775, .815, y)) for y, z in ((.846, .404), (.838, .398), (.822, .390), (yk + .008, .386 - b * .72), (yk, .384 - b * .92), (yk - .006, .384 - b), (yk - .020, .386 - b), ((yk + ya) / 2, .392 - b * .92), (ya + .014, .400 - b * .62), (ya + .003, .406 - b * .40), (ya, .420), (ya + .012, .50))])
    yuzey(K, lambda i, j: 'tor' if j < 5 else 'port', R, (0, .80, -.9)); return R
XM = yon_x()
for s in (1, -1):
    R = onyuz(s * .135, s * XM, 26); serit(K, 'dikist', [(r[4][0], r[4][1] + .004, r[4][2] - .0006) for r in R[1:-1]], .0055, lambda i: (0, .45, -1)); yuzey(K, 'alt', [[(r[11][0], r[11][1], r[11][2]), (r[11][0], .60, .66), (r[11][0], .44, .74)] for r in R], (0, .5, -.5))
onyuz(-.135, .135, 8)
# havalandırma: siyah yuvada, köşeleri kırık
def hava(x, y, z, en, boy, ry, rx=.12):
    M = yer(x, y, z, rx, ry); P = [(-en / 2, boy * .30), (-en * .40, boy / 2), (en * .40, boy / 2), (en / 2, boy * .30), (en / 2, -boy * .30), (en * .40, -boy / 2), (-en * .40, -boy / 2), (-en / 2, -boy * .30)]; cokgen(yuvar(P, .004, 3), M, -.007, .030, 'plastik', bev=.0025); Q = [(a * .88, b * .80) for a, b in P]; cokgen(Q, M, -.0078, .0, 'mat', bev=0)
    for i in range(5): kutu(K, 'plastik', (0, (i / 4 - .5) * boy * .60, -.0095), (en * .82, .0030, .0125), (.35, 0, 0), M=M, bev=.0008, seg=1)
    for k in (-1, 0, 1): kutu(K, 'mat', (k * en * .21, 0, -.0072), (.0016, boy * .72, .006), M=M, bev=0)
    kutu(K, 'krom', (0, 0, -.0172), (.026, .0036, .003), M=M, bev=.001); kutu(K, 'plastik', (0, 0, -.0145), (.030, .0085, .006), M=M, bev=.002)
hava(.690, .826, .392, .125, .058, -.10); hava(-.690, .826, .392, .125, .058, .10); hava(-.004, .824, .381, .128, .056, 0)
# ---- gösterge: altıgen siper. Dışı siyah deri, içi karbon huni, dibinde ekran
Mg = yer(.36, .902, .456, .30); SP = [(0, .108), (.128, .106), (.204, .052), (.232, -.012), (.186, -.088), (.128, -.096), (0, -.096)]; SP = yuvar([(-x, y) for x, y in SP[1:-1]][::-1] + SP[1:-1][::-1], .020, 5); SP = SP[::-1]  # kapalı halka
IC = yuvar([(-.108, .052), (-.150, .004), (-.122, -.056), (.122, -.056), (.150, .004), (.108, .052)], .010, 5); IC2 = [(a * .985, b * .975) for a, b in IC]
def halkaya(P, n=80):  # çevre boyunca eşit açılı n nokta
    a = [math.atan2(y, x) for x, y in P]; q = sorted(zip(a, P)); a = [t for t, _ in q]; P = [p for _, p in q]; a = [a[-1] - 2 * pi] + a + [a[0] + 2 * pi]; P = [P[-1]] + P + [P[0]]; T = [-pi + 2 * pi * i / n for i in range(n)]
    return [(float(np.interp(t, a, [p[0] for p in P])), float(np.interp(t, a, [p[1] for p in P]))) for t in T]
SPh, ICh = halkaya(SP), halkaya(IC); on = lambda y: -.068 - .30 * max(0, y) - .10 * min(0, y) * -1  # ön ağız: üstü sürücüye uzanır
R = []
for k, zf in ((1.055, lambda y: .13), (1.045, lambda y: .05), (1.03, lambda y: -.02), (1.012, lambda y: on(y) + .016), (1.004, lambda y: on(y) + .004), (.990, on), (.972, lambda y: on(y) + .002), (.960, lambda y: on(y) + .008)): R.append([tuple(Mg @ Vector((x * k, y * k, zf(y)))) for x, y in SPh])
yuzey(K, 'ust', R[:6], tuple(Mg @ Vector((0, 0, -5))), dongu=True)
def huni():  # karbon iç yüz, atlas dokulu
    N = len(SPh); L = [[tuple(Mg @ Vector((x * .960, y * .960, on(y) + .008))) for x, y in SPh]] + [[tuple(Mg @ Vector((a[0] * .96 * (1 - t) + b[0] * t, a[1] * .96 * (1 - t) + b[1] * t, (on(a[1]) + .008) * (1 - t) - .0040 * t))) for a, b in zip(SPh, ICh)] for t in (.5, 1)]
    for i in range(2):
        for j in range(N): q = [L[i][j], L[i][(j + 1) % N], L[i + 1][(j + 1) % N], L[i + 1][j]]; c = j % 16; K.ekle(q, [(0, 1, 2, 3)], 'beyaz', [[uvk('karbon2', c / 16, i / 2), uvk('karbon2', (c + 1) / 16, i / 2), uvk('karbon2', (c + 1) / 16, (i + 1) / 2), uvk('karbon2', c / 16, (i + 1) / 2)]], bak=tuple(Mg @ Vector((0, 0, -.6))))
yuzey(K, 'ust', R[5:], tuple(Mg @ Vector((0, 0, -5))), dongu=True); huni()
yuzey(K, 'alu', [[tuple(Mg @ Vector((x * k, y * k, z))) for x, y in ICh] for k, z in ((1.0, -.0040), (.992, -.0062), (.978, -.0058), (.972, -.0030), (.972, .0040))], tuple(Mg @ Vector((0, 0, -5))), dongu=True)
dijital(Mg, .306, .112, {'tip': 'avent', 'ibre': '#ff7a1a', 'max': 350, 'dev': 9, 'kir': 8.25}, y=-.002, cer='mat', pay=.003)
# siperin altı: direksiyon kolonunu saran siyah kapak
kutu(K, 'ust', (.36, .800, .425), (.26, .060, .10), (.30, 0, 0), bev=.022, seg=4)
# ---- direksiyonun solunda beş köprü düğme (fotoğraftaki gibi ön yüze gömülü)
e_ = egri(.62); Mk = yer(.612, .772, .338 + e_, .10, -.075); cokgen(yuvar([(-.064, -.021), (.058, -.021), (.066, -.008), (.066, .021), (-.064, .021)], .004, 3), Mk, -.002, .03, 'gri', bev=.002)
for i in range(5): bas_dugme(Mk, .0495 - i * .0245, .0, 'k%d' % i, .0225, .037)
# ---- orta konsol: torpidodan tünele inen dik yüz
TT = [(.430, .795, .160), (.400, .775, .160), (.386, .762, .159), (.110, .502, .136), (.085, .487, .134), (.050, .478, .128), (-.05, .470, .116), (-.18, .466, .110), (-.34, .464, .108), (-.60, .464, .108)]; konsol(TT, 'gri', 'gri', None, dip=.30)
eg = math.atan2(.276, .260); boyk = math.hypot(.276, .260); Mc = yer(0, .632, .248, eg)  # yüzün ortası; yerel -z sürücüye/yukarı
for s in (1, -1):  # gri deri yanağın üst kırışı ve altındaki turuncu tünel
    boru(K, 'gri', [(s * (w - .003), y + .003, z) for z, y, w in TT], (.007, .006), 10); yuzey(K, lambda i, j: 'port', [[(s * (w + .016 + .010 * sm(.35, -.1, z)), min(y - .085, .50), z), (s * (w + .030 + .010 * sm(.35, -.1, z)), min(y - .092, .492), z), (s * (w + .044), .42, z), (s * (w + .046), .33, z)] for z, y, w in TT[2:]], (s * 3, .8, 0)); serit(K, 'dikis', [(s * (w + .0092), y - .030, z) for z, y, w in TT[1:]], .006, lambda i, s=s: (s, .3, 0))
kutu(K, 'ust', (0, .474, -.20), (.150, .030, .36), bev=.013, seg=4)  # dirsek yastığı
serit(K, 'dikis', [(.060, .4895, z) for z in np.linspace(-.35, -.05, 8)], .006, lambda i: (0, 1, 0)); serit(K, 'dikis', [(-.060, .4895, z) for z in np.linspace(-.35, -.05, 8)], .006, lambda i: (0, 1, 0))
cokgen(yuvar([(-.127, .180), (.127, .180), (.114, -.183), (-.114, -.183)], .010, 4), Mc, -.004, .006, 'piyano', bev=.002)
cokgen(yuvar([(-.112, .174), (.112, .174), (.108, .062), (-.108, .062)], .006, 4), Mc, -.0075, .004, 'mat', bev=.002); Ms = Mc @ Matrix.Translation((0, .119, -.0082)); kutu(K, 'cam', (0, 0, .0012), (.186, .096, .002), M=Ms, bev=0); A.H['ekran'] = Ms; A.H['ekranB'] = [.180, .092]
for s in (1, -1): kutu(K, 'alu', (s * .1195, .119, -.006), (.0035, .112, .008), (0, 0, s * .036), M=Mc, bev=.001)
# yedi köprü düğme, gümüş çubukta
cokgen(yuvar([(-.118, .054), (.118, .054), (.110, .016), (-.110, .016)], .005, 3), Mc, -.0085, .002, 'alu', bev=.002); Mb = Mc @ Matrix.Translation((0, .035, -.0085))
for i in range(7): bas_dugme(Mb, .0900 - i * .0300, 0, 'k%d' % (i + 5), .0240, .034)
# karbon zemin, iklim, gümüş plaka
etiket(K, 'karbon', (0, -.084, -.0046), .222, .190, M=Mc)
for s, a in ((1, 'klimasol'), (-1, 'klimasag')): etiket(K, a, (s * .080, -.012, -.0066), .042, .044, M=Mc, r=.004)
kutu(K, 'plastik', (0, -.012, -.0048), (.216, .050, .004), M=Mc, bev=.003); etiket(K, 'klimaor', (0, -.012, -.0070), .108, .046, M=Mc, r=.004); Mk2 = Mc @ Matrix.Translation((0, -.017, -.0070)); torna(K, 'krom', [(.0165, .002), (.0162, -.010), (.0150, -.0118)], 40, Mk2, kapa=False); torna(K, 'plastik', [(.0150, -.0118), (.0125, -.0112), (.0001, -.0108)], 32, Mk2, kapa=False)
PL = yuvar([(-.038, -.044), (.038, -.044), (.060, -.062), (.060, -.158), (.040, -.178), (-.040, -.178), (-.060, -.158), (-.060, -.062)], .004, 3); cokgen(PL, Mc, -.0090, .0, 'alu', bev=.0020)
etiket(K, 'mod', (0, -.0555, -.0096), .074, .0165, M=Mc, r=.003)
# marş: altıgen yuva, kırmızı kapak menteşesinden hafif kalkık
Mm = Mc @ Matrix.Translation((0, -.092, -.0090)); cokgen(yuvar(alti(.056, .046, .013), .002, 2), Mm, -.0012, .004, 'mat', bev=.0008); etiket(K, 'mars', (0, -.001, -.0018), .030, .030, M=Mm, kose=28)
Mr = Mm @ Matrix.Translation((0, .0215, -.003)) @ Euler((.16, 0, 0)).to_matrix().to_4x4() @ Matrix.Translation((0, -.0215, 0)); a_, b_ = yuvar(alti(.047, .039, .011), .003, 3), yuvar(alti(.034, .025, .008), .003, 3); n_ = len(a_); kapali([(x, y, -.0010) for x, y in a_] + [(x, y, -.0070) for x, y in a_] + [(x, y + .001, -.0135) for x, y in b_], [tuple(range(n_))[::-1], tuple(range(2 * n_, 3 * n_))] + [(r_ * n_ + i, r_ * n_ + (i + 1) % n_, (r_ + 1) * n_ + (i + 1) % n_, (r_ + 1) * n_ + i) for r_ in (0, 1) for i in range(n_)], 'kirmizi', K, .0010, 2, Mr); kutu(K, 'krom', (0, .0222, -.0035), (.026, .0045, .0050), M=Mm, bev=.0015); kutu(K, 'kirmizi', (0, -.0195, -.0085), (.012, .004, .005), M=Mr, bev=.0015)
# MMI düğmesi ve çevresi
Mi = Mc @ Matrix.Translation((0, -.142, -.0090)); torna(K, 'plastik', [(.0310, .001), (.0305, -.0022), (.0215, -.0026)], 44, Mi, kapa=False); torna(K, 'krom', [(.0205, .0), (.0203, -.0110), (.0185, -.0128)], 44, Mi, kapa=False); torna(K, 'plastik', [(.0185, -.0128), (.0170, -.0124)], 40, Mi, kapa=False); etiket(K, 'mmi', (0, 0, -.0126), .0344, .0344, M=Mi, kose=36)
for q in range(8): t = 2 * pi * (q + .5) / 8; kutu(K, 'alu', (.0262 * cos(t), .0262 * sin(t), -.0030), (.0012, .0080, .0008), (0, 0, t - pi / 2), M=Mi, bev=0)
etiket(K, 'altt', (0, -.1705, -.0096), .066, .0120, M=Mc, r=.003)
for s, a in ((1, 'yan1'), (-1, 'yan2')): kutu(K, 'plastik', (s * .083, -.118, -.0058), (.027, .104, .006), M=Mc, bev=.0025); etiket(K, a, (s * .083, -.118, -.0092), .0235, .100, M=Mc, r=.003); kutu(K, 'krom', (s * .083, -.053, -.0085), (.012, .012, .008), M=Mc, bev=.003)
# ---- yolcu tarafı: krom el yazısı
def elyazi(ox, oy, h, r):  # ox: L'nin solu (araba x'i), oy: satır; derinlik torpidonun kendi yüzünden
    # harfler: birim x yüksekliği 1, her vuruş kendi eğrisi (L, a, m, b, o, r, g, h, i, n, i)
    X = lambda P, dx: [(x + dx, y) for x, y in P]; a = [(.78, .85), (.45, 1.0), (.08, .65), (.12, .12), (.45, .02), (.75, .45), (.85, .95), (.74, .25), (.88, .02), (1.12, .22)]; m = [(0, .75), (.18, .98), (.22, .6), (.12, 0), (.32, .75), (.55, 1.0), (.60, .6), (.52, 0), (.72, .75), (.95, 1.0), (1.02, .6), (.95, .12), (1.12, .02), (1.32, .22)]; b = [(0, .22), (.35, 1.1), (.52, 2.0), (.38, 2.2), (.24, 1.6), (.14, .5), (.26, .05), (.58, .05), (.74, .5), (.60, .92), (.34, .78)]; o = [(.55, .95), (.20, .85), (.05, .35), (.28, .02), (.62, .2), (.70, .7), (.50, .98), (.62, .82), (.98, .86)]; r_ = [(0, .82), (.20, 1.05), (.28, .80), (.60, .86), (.50, .2), (.66, .02), (.86, .22)]; g = [(.70, .85), (.40, 1.0), (.06, .62), (.14, .12), (.46, .08), (.72, .6), (.80, .95), (.64, -.4), (.36, -.95), (.08, -.78), (.40, -.22), (1.02, .28)]; h_ = [(0, .22), (.34, 1.1), (.50, 2.0), (.36, 2.2), (.22, 1.5), (.08, 0), (.30, .75), (.56, .98), (.62, .6), (.54, .12), (.70, .02), (.90, .22)]; i = [(0, .30), (.24, .95), (.16, .25), (.30, .02), (.52, .22)]; n = [(0, .75), (.18, .98), (.22, .6), (.12, 0), (.34, .75), (.58, 1.0), (.64, .6), (.58, .12), (.74, .02), (.94, .22)]
    L = [(1.02, 1.70), (1.02, 2.15), (.70, 2.35), (.46, 1.75), (.30, .9), (.08, .18), (-.28, .0), (-.34, .26), (.05, .24), (.55, .0), (1.0, -.02), (1.30, .22)]; dx = 0; T = []
    for P, w in ((L, 1.32), (a, 1.02), (m, 1.24), (b, .72), (o, .92), (r_, .80), (g, .96), (h_, .84), (i, .46), (n, .88), (i, .46)): T.append(X(P, dx)); dx += w; (P is i) and T.append(X([(.27, 1.42), (.30, 1.50), (.33, 1.58)], dx - w))
    for P in T:
        Q = [Vector((p[0] + .28 * p[1], p[1])) for p in P]; E = [Q[0]] + Q + [Q[-1]]; C = []
        for k in range(1, len(E) - 2):
            for u in range(3): t = u / 3; p0, p1, p2, p3 = E[k - 1:k + 3]; C.append(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
        C.append(Q[-1]); o = len(K.f); boru(K, 'krom', [(ox - c.x * h, oy + c.y * h, yuz_z(ox - c.x * h, oy + c.y * h) - .0009) for c in C], (r, r * .8), 4, bas=(0, 0, 1))
        if sum(Vector(K.v[f[0]]).dot(Vector(K.v[f[k]]).cross(Vector(K.v[f[k + 1]]))) for f in K.f[o:] for k in range(1, len(f) - 1)) < 0: K.f[o:] = [f[::-1] for f in K.f[o:]]  # kendi üstünden geçen harfin (g) yönü ters çıkabiliyor
def yuz_z(x, y):  # torpido ön yüzünün derinliği
    a = abs(x); k = sm(.13, .62, a); b = .012 + .034 * k; ya = .700 - .085 * k; yk = .800 - .030 * k; P = sorted([(.846, .404), (.838, .398), (.822, .390), (yk + .008, .386 - b * .72), (yk, .384 - b * .92), (yk - .020, .386 - b), ((yk + ya) / 2, .392 - b * .92), (ya + .014, .400 - b * .62)]); return float(np.interp(y, [p[0] for p in P], [p[1] for p in P])) + egri(x)
elyazi(-.326, .800, .0128, .00125)
# ---- taban, pedallar, halı
f_ = A.taban - A.OF.y + .012; w_ = A.iw + .03; X = (-1.09, -1.08, -.57, -.17, .17, .57, 1.08, 1.09); yk = lambda x: .09 * (abs(x) > 1.085); yuzey(K, 'hali', [[(x * w_, f_ + yk(x), z) for x in X] for z in (-.62, -.3, .1, .4, .60)] + [[(max(-1, min(1, x)) * w_, f_ + a, z) for x in X] for a, z in ((.02, .70), (.12, .80), (.26, .86), (.46, .90))], (0, 3, -.5))
for c in (.40, -.40):
    M = yer(c, f_ + .006, .34, pi / 2); cokgen(yuvar([(-.17, -.22), (.17, -.22), (.17, .24), (-.17, .24)], .03, 4), M, -.003, .003, 'mat', bev=.002)
    for i in range(3):
        for j in range(4): etiket(K, 'kapitone', ((i - 1) * .108, (j - 1.5) * .108 + .01, -.0036), .108, .108, M=M)
for x, w, h, y, z, tl in ((.262, .062, .150, .520, .735, .50), (.392, .078, .078, .545, .705, .45)):
    kutu(K, 'alu', (x, y, z), (w, h, .010), (tl, 0, 0), bev=.004, seg=3); [kutu(K, 'mat', (x, y + (i - 2) * h * .17 * cos(tl), z - .0062 + (i - 2) * h * .17 * sin(tl)), (w * .72, .0045, .004), (tl, 0, 0), bev=.001) for i in range(5)]; boru(K, 'mat', [(x, y, z + .008), (x, y + .10, z + .05), (x, y + .17, z + .08)], .009, 10)
kutu(K, 'alu', (.60, .515, .745), (.080, .17, .010), (.55, 0, 0), bev=.004); [kutu(K, 'mat', (.60, .515 + (i - 2) * .028, .7385 + (i - 2) * .017), (.058, .0045, .004), (.55, 0, 0), bev=.001) for i in range(5)]
# ---- koltuklar: tek parça kova, baş yastığı gövdeden
def kova(cx):
    KS = [(.300, .418, .205, .000, 0), (.306, .448, .214, .006, .2), (.285, .468, .222, .016, .6), (.22, .474, .232, .028, 1), (.10, .463, .242, .040, 1), (-.04, .448, .248, .052, 1), (-.15, .443, .250, .060, 1), (-.215, .458, .250, .068, .7), (-.252, .505, .252, .078, .35), (-.280, .580, .258, .084, .12), (-.312, .680, .264, .080, .08), (-.348, .790, .258, .068, .08), (-.380, .880, .232, .052, .1), (-.402, .945, .190, .028, .1), (-.418, 1.000, .152, .018, .1), (-.428, 1.060, .138, .020, .05), (-.436, 1.120, .128, .018, .1), (-.450, 1.158, .108, .010, .5), (-.478, 1.172, .092, .0, .9)]
    P = np.array(KS); s_ = np.arange(len(P)); T = np.linspace(0, len(P) - 1, 55); C = []
    for t in T:
        i = min(int(t), len(P) - 2); u = t - i; p = [P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]]; C.append(.5 * (2 * p[1] + (p[2] - p[0]) * u + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * u * u + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * u ** 3))
    U = [-1, -.98, -.93, -.86, -.77, -.67, -.57, -.53, -.51, -.48, -.36, 0]; U = U + [-u for u in U[-2::-1]]; R = []
    for i, c in enumerate(C):
        d = C[min(i + 1, len(C) - 1)] - C[max(i - 1, 0)]; n = Vector((0, -d[0], d[1])); n = n.normalized() if n.length > 1e-6 else Vector((0, 1, 0)); n = n if n.dot(Vector((0, .5, 1))) > 0 or i < 9 else -n
        if i < 9: n = Vector((0, 1, 0))
        z, y, w, yn = c[:4]; sat = []
        for u in U:
            a = abs(u); h = yn * sm(.50, .80, a) * (1 - .55 * sm(.86, 1, a) ** 2) - .007 * math.exp(-((a - .515) / .016) ** 2) + .006 * (1 - (min(a, .5) / .5) ** 2); e = (.075 - .040 * sm(36, 44, i)) * sm(.955, 1, a); g = sm(12, 34, i); sat.append((cx + u * w, y + n.y * h - e * (1 - g), z + n.z * h - e * g))  # kenar aşağı, sırtta arkaya kıvrılır
        R.append(sat)
    j0 = [j for j, u in enumerate(U) if abs(u) <= .51]
    yuzey(K, lambda i, j: 'koltuk2' if j in j0[:-1] else 'koltuk', R, (cx, 1.5, .6)); g_ = lambda i: sm(8, 30, i); arka = [[r[0], (r[0][0], r[0][1] - .03 * (1 - g_(i)), r[0][2] - .055 * g_(i) * (1 - .6 * sm(48, 54, i))), (r[-1][0], r[-1][1] - .03 * (1 - g_(i)), r[-1][2] - .055 * g_(i) * (1 - .6 * sm(48, 54, i))), r[-1]] for i, r in enumerate(R)]; yuzey(K, 'plastik', arka, (cx, .3, -3))
    for u in (-.515, .515): j = min(range(len(U)), key=lambda q: abs(U[q] - u)); serit(K, 'dikisp', [Vector(r[j]) + Vector((math.copysign(.006, -u), .0015, .0015)) for r in R[4:44]], .006, lambda i: (0, 1, .15) if i < 17 else (0, .15, 1))
    for y0_, w0 in ((.700, .22), (.780, .215)):  # sırttaki yatay dilim çizgileri
        k = min(range(len(R)), key=lambda q: abs(R[q][11][1] - y0_) + (9 if q < 23 else 0)); serit(K, 'dikisp', [Vector(p) + Vector((0, .0005, .0016)) for p in R[k][8:15]], .006, lambda i: (0, .15, 1))
    k = min(range(len(R)), key=lambda q: abs(R[q][11][1] - 1.075) + (9 if q < 23 else 0)); q = Vector(R[k][11]); kalkan(K, 'logo', yer(cx, q.y, q.z + .0022, -.08, pi), .056, .058)
    kutu(K, 'plastik', (cx, .418, .03), (.40, .03, .50), bev=.02); kutu(K, 'plastik', (cx - math.copysign(.262, cx), .480, -.19), (.024, .07, .040), bev=.006); kutu(K, 'kirmizi', (cx - math.copysign(.262, cx), .517, -.19), (.018, .006, .028), bev=.002)
for c in (.36, -.36): kova(c)
# ---- kapılar: üstü siyah deri, ortası turuncu, çapraz alüminyum kol
kapilar(('ust', 'ust', 'tor', 'kapi1', 'alt'), 'dikis', 'cam4', 'hop', tutamak=False, hop_ust=False)
for s in (1, -1): boru(A.KP, 'alu', [(s * .746, .800, .40), (s * .728, .792, .385), (s * .718, .760, .33), (s * .704, .715, .25), (s * .694, .678, .17), (s * .700, .660, .13)], lambda i: ((.006, .012), (.007, .015), (.007, .016), (.007, .016), (.007, .015), (.006, .012))[i], 12, bas=(0, 0, 1))
# kapının üstü ve eni yan camın alt kenarını izler (cam arkaya doğru yükselip daralıyor); yap.py'deki kz ve ky'nin tersi
CZ = [-.162, .30, .81, 1.14]; camy = lambda z: float(np.interp(z, CZ, [.846, .786, .731, .787])); camx = lambda z: float(np.interp(z, CZ, [.718, .777, .830, .808])); d_ = max(A.O['y0'] + .305, min(A.sil - .14, .652 + A.OF.y))
for i, (x, y, z) in enumerate(A.KP.v): zc = A.bp + .005 + (z + .495) / 1.255 * (A.zF - A.bp - .010); f = (camy(zc) - d_) / (A.sil - d_); A.KP.v[i] = (x + math.copysign(camx(zc) - A.iw, x), .652 + (y - .652) * f if y > .652 else y, z)
# kasanın yanı içe kıvrılıyor: panel sacın 12 mm içinde kalsın, yoksa dışarıdan görünür (yap.py kapıyı yerine oturtunca çağırır; noktalar araba uzayında)
def kapi_son(v, o):
    dk = {o + k for q, m in zip(A.KP.f, A.KP.m) if m == 'dikis' for k in q}
    P, J = A.P['paint']; T = BVHTree.FromPolygons([tuple(p) for p in P.tolist()], J.tolist()); n, en = 0, 0
    for i in range(o, len(v)):
        x, y, z = v[i]; h = [q.x for e in (0, .02, .04) if (q := T.ray_cast(Vector((.55, y - e, z)), Vector((1, 0, 0)), .6)[0])]  # cam boşluğuna denk gelen uç için biraz aşağıya da bakılır
        if h and abs(x) > min(h) - .012: n += 1; en = max(en, abs(x) - min(h) + .012); v[i] = (math.copysign(min(h) - (.016 if i in dk else .012), x), y + .003 * (i in dk), z)  # dikiş deriye gömülmesin
    print('PARCA kapı: sacın içine çekilen nokta', n, 'en çok', round(en, 3))
A.kapi_son = kapi_son
# ---- tavan ve arka duvar: tavan kasanın iç yüzünü izler
V_, F_ = [], []
for k in ('paint', 'detail'): Q, J = A.P[k]; F_ += (J + len(V_)).tolist(); V_ += [tuple(p) for p in Q.tolist()]
AG = BVHTree.FromPolygons(V_, F_); bz = A.O['camUst']; gy, gz = 1.14 + A.OF.y, A.OF.z
za, zb = bz[1] + .005, A.OF.z - .62; TX = np.linspace(0, .60, 11); R = []
for z in np.linspace(za, zb, 14):
    L = []
    for x in TX: h = AG.ray_cast(Vector((x, gy - .06, z)), Vector((0, 1, 0)), .6); L.append(h[0].y if h[0] else None)
    y0_ = max([v for v in L if v] + [bz[0]]) if any(L) else bz[0]; son = y0_; Y = []
    for v in L: son = min(son + .004, v if v else son - .012); Y.append(son - .020)
    R.append([(x, y - A.OF.y, z - A.OF.z) for x, y in zip(TX, Y)])
R = [[(-x, y, z) for x, y, z in r[:0:-1]] + r for r in R]; yuzey(K, 'kumas', R, (0, .6, -.4))
yz_ = R[-1][10][1]; zz = R[-1][0][2]; w2 = A.iw + .04; f2 = f_
yuzey(K, 'alt', [[(-w2, f2, zz + .10), (-w2, .78, zz + .03), (-w2, .90, zz + .02), (-.60, yz_ + .03, zz)], [(-.27, f2, zz + .10), (-.27, .90, zz + .03), (-.27, 1.0, zz + .02), (-.27, yz_ + .03, zz)], [(.27, f2, zz + .10), (.27, .90, zz + .03), (.27, 1.0, zz + .02), (.27, yz_ + .03, zz)], [(w2, f2, zz + .10), (w2, .78, zz + .03), (w2, .90, zz + .02), (.60, yz_ + .03, zz)]], (0, .9, 3))
cokgen(yuvar([(-.27, -.075), (.27, -.075), (.24, .060), (-.24, .060)], .02, 4), yer(0, 1.065, zz + .035, -.06, pi), -.004, .01, 'piyano', bev=.003); etiket(K, 'hoparlor', (0, .80, zz + .050), .30, .12, (0, pi, 0), r=.02)
ayna(); kutu(K, 'plastik', (0, R[1][10][1] - .008, R[1][10][2] - .10), (.16, .016, .09), bev=.006)
# ön direk: camların köşeleri tools/arac/aventador/kasa.py'den (ortak direkler() bu kadar yatık camda kesit bulamıyor)
def cizgi(P, n=12):  # araba uzayında kırık çizgi, eşit aralıklı n + 1 nokta
    P = [Vector(p) for p in P]; L = [0]
    for a, b in zip(P, P[1:]): L.append(L[-1] + (b - a).length)
    return [Vector([float(np.interp(L[-1] * i / n, L, [p[k] for p in P])) for k in range(3)]) for i in range(n + 1)]
oc = cizgi([(.835, .765, 1.32), (.800, .820, 1.255), (.705, .955, .875), (.580, 1.074, .475), (.545, 1.095, .37)]); yc = cizgi([(.862, .755, 1.20), (.845, .795, 1.14), (.743, .937, .780), (.662, .990, .470), (.625, 1.030, .37)])
for s in (1, -1):
    R = []
    for a, b in zip(oc, yc):
        q = []
        for k in (-.10, 0, .2, .4, .6, .8, 1, 1.10): p = a.lerp(b, k) + Vector((-.55, -.25, -.45)).normalized() * (.024 + .012 * sin(pi * max(0, min(1, k)))); q.append((s * p.x, p.y - A.OF.y, p.z - A.OF.z))
        R.append(q)
    yuzey(K, 'kumas', R, (0, 1.0, .1))
for s in (1, -1): yuzey(K, 'ust', [[(s * x, y - A.OF.y, z - A.OF.z) for x, y, z in ((a + .006, b + .002, c), (a - .010, b + .006, c), (a - .024, b - .006, c), (a - .050, b - .06, c), (max(.60, a - .20), .50, c))] for a, b, c in ((.836, .733, .74), (.836, .735, .82), (.830, .757, .95), (.818, .782, 1.08), (.805, .794, 1.18), (.790, .806, 1.27))], (0, .9, .4))  # kapı ucu ile ön direk arasındaki köşe: açık kalınca teker görünüyordu
# kapının arkasında kalan yan duvar ve yan camın üst kirişi
zk, zs = A.bp - A.OF.z, zz + .06; arkY = lambda z: float(np.interp(z + A.OF.z, [-.502, -.162, .10], [.892, .848, .806])) - A.OF.y; ix = lambda z: float(np.interp(z + A.OF.z, [-.60, -.502, -.162, .10], [.655, .664, .734, .772]))
for s in (1, -1):
    R = [[(s * (ix(z) + .012), arkY(z) + .008, z), (s * ix(z), arkY(z) + .010, z), (s * (ix(z) - .010), arkY(z) - .004, z), (s * (ix(z) - .006), arkY(z) - .05, z), (s * (ix(z) + .004), .78, z), (s * (ix(z) + .012), .62, z), (s * (ix(z) + .03), f_, z)] for z in np.linspace(zk + .09, zs, 9)]; yuzey(K, lambda i, j: 'ust' if j < 4 else 'alt', R, (0, .8, -.2))
    ky_ = cizgi([(.625, 1.030, .37), (.622, 1.030, .12), (.600, 1.036, -.173), (.590, 1.012, -.415), (.600, .99, -.52)], 14); yuzey(K, 'kumas', [[(s * (p.x + .012), p.y - A.OF.y - .004, p.z - A.OF.z), (s * (p.x - .012), p.y - A.OF.y - .010, p.z - A.OF.z), (s * (p.x - .05), p.y - A.OF.y + .030, p.z - A.OF.z), (s * (p.x - .10), p.y - A.OF.y + .055, p.z - A.OF.z)] for p in ky_], (0, .7, -.3))
# ---- direksiyon: altı düz, yanları delikli gri deri, altıgen göbek, gümüş alt kol
simit(.172, .0186, .026, None, 'simitg', birles=(48, 132, 222, 318)); m_ = 16; n_ = 96
for i, q in enumerate(D.f[:n_ * m_]):
    a = [k // m_ for k in q]; c = [k % m_ for k in q]
    if max(a) - min(a) > 2: a = [k + n_ if k < n_ / 2 else k for k in a]
    if max(c) - min(c) > 2: c = [k + m_ if k < m_ / 2 else k for k in c]
    d = (min(a) + .5) * 360 / n_ % 360
    if d <= 48 or d >= 318 or 132 <= d <= 222: t0 = min(a) - min(a) % 4; u0 = min(c) - min(c) % 8; D.m[i] = 'beyaz'; D.uv[i] = [uvk('delik', (p - t0) / 4, (r - u0) / 8) for p, r in zip(a, c)]
    elif d < 180: D.m[i] = 'deri'
GB = yuvar([(-.058, .054), (0, .062), (.058, .054), (.080, .022), (.066, -.030), (.034, -.066), (-.034, -.066), (-.066, -.030), (-.080, .022)], .014, 5); GA = halkaya(GB, 180)
def gsek(t): return GA[int(round((t + pi) / (2 * pi) * 180)) % 180]
yan = [(.052, -.018, .030), (.080, -.018, .026), (.110, -.017, .024), (.135, -.017, .024), (.160, -.018, .026)]; dir_kol(yan, 'plastik')
ALT = [(-.050, .040), (-.072, .043), (-.095, .046), (-.120, .053), (-.140, .062), (-.1475, .064)]; dir_alt(ALT, 'alu'); yuzey(D, 'plastik', [[(-w * .34, y, -.0124), (0, y, -.0132), (w * .34, y, -.0124)] for y, w in ((-.050, .040), (-.080, .040), (-.104, .030))], (0, 0, -9)); boru(D, 'alu', [(-.064, -.1475, -.004), (0, -.1475, -.005), (.064, -.1475, -.004)], (.0095, .0085), 10)
dir_gobek(gsek, 'gob', -.015, .024, n=60); boru(D, 'plastik', [tuple((p[0] * .985, p[1] * .985, -.0155)) for p in GB], .0016, 6, kapali_=True, bas=(0, 0, 1)); kalkan(D, 'logo', yer(0, .006, A.gz - .0026), .039, .041)
for s, a in ((1, 'tussol'), (-1, 'tussag')):
    M = yer(s * .1140, .004, -.0115, 0, 0, -s * .10); cokgen(yuvar([(-.018, .026), (-.010, .034), (.012, .034), (.019, .024), (.019, -.022), (.010, -.033), (-.012, -.033), (-.018, -.024)], .003, 3) if s < 0 else yuvar([(.018, .026), (.010, .034), (-.012, .034), (-.019, .024), (-.019, -.022), (-.010, -.033), (.012, -.033), (.018, -.024)][::-1], .003, 3), M, -.0045, .006, 'alu', D, .0018); etiket(D, a, (0, 0, -.0051), .0265, .046, M=M, r=.004)
# kolona sabit uzun vites kulakçıkları (dönmez) ve sinyal kolları
for s in (1, -1): cokgen(yuvar([(s * .118, .030), (s * .150, .102), (s * .196, .112), (s * .210, .060), (s * .204, -.030), (s * .176, -.088), (s * .150, -.060), (s * .120, -.030)][::s], .010, 4), A.DM, .048, .054, 'piyano', bev=.002); boru(K, 'plastik', [tuple(A.DM @ Vector(p)) for p in ((s * .05, -.035, .080), (s * .12, -.045, .075), (s * .19, -.055, .066), (s * .215, -.058, .062))], lambda i: ((.010, .010), (.009, .008), (.0125, .0115), (.0125, .0115))[i], 14)
kolon(kol=False)
