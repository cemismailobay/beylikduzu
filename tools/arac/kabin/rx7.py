# Mazda RX-7. Kaynak: kullanıcının iç mekân fotoğrafı (FC kabini: köşeli torpido, beş yuvarlaklı gösterge, üç kollu direksiyon, düz vites, siyah deri). Fotoğraf sağdan direksiyonlu; kullanıcı soldan istedi: yerleşim aynalı, yazı, kadran ve pedal sırası düz
# Tornalanan ve tekrarlayan sert parçalar (hava ağızları, topuz, kaide, düğmeler, teyp) Sculta'dan: rx7/parca.sculta → parca.json. Ötekiler ve ışık Blender'da
from mathutils.bvhtree import BVHTree
A = Kabin('rx7', 'rx7'); K, D = A.K, A.D; A.hazir = False
MT.update(deri=('#38383a', .46, 0), koltuk=('#343436', .44, 0), koltuk2=('#343436', .46, 0), kapi1=('#363638', .5, 0), ust=('#404043', .70, 0), alt=('#2f2f31', .78, 0), plastik=('#38383b', .50, 0), gri=('#58595d', .62, 0), kumas=('#4b4b4f', .92, 0), pedal=('#3d3d40', .7, 0), gob=('#2a2a2c', .42, 0), krom=('#b9bbbe', .16, 1))
A.H['gece'] = '#ff8a3a'; A.H['ibreR'] = '#eeeae0'; TUR = '#f2953f'
f_ = A.taban - A.OF.y + .012  # taban, çizim uzayında
A.H['poz'] = {'pel': [.512, -.125], 'ayak': [['l', [.555, f_ + .085, .655], .32], ['r', [.270, f_ + .090, .670], -.40]]}
PAR = json.load(open(os.path.join(KOK, 'tools/arac/kabin/rx7/parca.json')))
def sc(ad, M, S=None):  # Sculta parçası: ad ile başlayan bütün malzemeler
    n = 0
    for k, q in PAR.items():
        p, m = k.split('__')
        if p == ad or p.startswith(ad + '_'): (S or K).ekle([tuple(M @ Vector(v)) for v in q['v']], q['f'], m); n += 1
    assert n, 'parca.json içinde yok: ' + ad
def cokgen(P, M, z0, z1, mat, S=None, bev=.0015, seg=1):  # düzlemde çokgen, z0 (sürücü yüzü) .. z1 kalınlık
    n = len(P); kapali([(x, y, z0) for x, y in P] + [(x, y, z1) for x, y in P], [tuple(range(n))[::-1], tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mat, S or K, bev, seg, M)
def yuvar(P, r, n=5):  # köşeleri yuvarlatılmış çokgen; r tek sayı ya da köşe başına
    o = []
    for i, p in enumerate(P):
        p = Vector(p); a = (Vector(P[i - 1]) - p); b = (Vector(P[(i + 1) % len(P)]) - p); q = min(r[i] if isinstance(r, list) else r, a.length * .48, b.length * .48); a = p + a.normalized() * q; b = p + b.normalized() * q
        for k in range(n + 1): t = k / n; o.append(tuple(a.lerp(p, t).lerp(p.lerp(b, t), t)))
    return o
def dik(en, boy, r, n=5): return yuvar([(-en / 2, -boy / 2), (en / 2, -boy / 2), (en / 2, boy / 2), (-en / 2, boy / 2)], r, n)
# ---- atlas. Küçük saatlerin göbeği sağda, yayı solda (fotoğraftaki gibi)
A.at('dikis', 512, 16, 'dikis', zemin='#2b2b2d', renk=['#77787c']); A.at('dikisd', 512, 16, 'dikis', zemin='#343436', renk=['#8f9094']); A.at('delik', 256, 100, 'izgara', zemin='#3b3b3e', renk='#1f1f21')
HZ = [[0, -122], [260, 138]]; DV = [[0, -119], [8, 141]]
A.at('hiz', 300, 300, 'kadran', t=HZ, ara=10, kat=2, renk=TUR, zemin='#1d1d1f', b=23, ry=134, p=[['km/h', 192, 292, 25, TUR]]); A.at('devir', 300, 300, 'kadran', t=DV, ara=.5, kat=2, kir=7, renk=TUR, zemin='#1d1d1f', b=36, ry=128, p=[['x1000r/min', 192, 290, 20, TUR]])
KG, KA = 104, (-128, -24)  # küçük saatte göbeğin pikseli ve ibre sınırları
def kucuk(ad, alt, ust, yazi, bant, im):
    nk = lambda a, r: (KG + r * sin(math.radians(a)), 70 - r * cos(math.radians(a))); p = [['h', KG, 70, 84, TUR, 7, math.radians(bant[0] - 90), math.radians(bant[1] - 90)]] if bant else []
    p += [['l', *nk(a, 76), *nk(a, 90), TUR, 4] for a in (KA[0], sum(KA) / 2, KA[1])]; p += [['t', alt, *nk(KA[0] + 6, 58), 18, TUR], ['t', ust, *nk(KA[1] - 8, 58), 18, TUR], ['t', yazi, 82, 118, 15, TUR]]; A.at(ad, 140, 140, 'panel', zemin='#1d1d1f', isik=.9, p=p)
kucuk('volt', '8', '16', 'VOLT', None, 0); kucuk('yak', 'E', 'F', 'FUEL', None, 1); kucuk('su', 'C', 'H', 'TEMP', (-104, -38), 2); kucuk('yag', '0', '8', 'OIL', (-104, -38), 3)
for ad, s, r in (('i1', '⚠', '#ff6a35'), ('i2', '▥', '#ff8a35'), ('i3', '≋', '#ff8a35'), ('i4', '◐', '#ff5a45'), ('i5', '❄', '#ff5a45'), ('i6', '⛽', '#ff8a35')): A.at(ad, 60, 40, 'panel', zemin='#19191a', p=[['t', s, 34, 21, 24, r]])
A.at('klima', 380, 96, 'panel', zemin='#131314', p=[*[['t', s, 34 + i * 34, 24, 21, '#ff6236'] for i, s in enumerate(['↗', '↘', '⇊', '▥', '❄'])], ['r', 22, 48, 74, 6, 1, '#3d8fe0'], ['r', 96, 48, 74, 6, 1, '#e0402c'], ['t', '♨', 38, 76, 17, '#e8e4dc'], ['t', 'VENT', 78, 76, 14, '#e8e4dc'], ['t', 'TEMP', 140, 76, 14, '#e8e4dc'], ['l', 200, 10, 200, 86, '#29292b', 3], ['t', 'FAN', 232, 24, 16, '#e8e4dc'], *[['r', 266 + i * 18, 34 - i * 4, 11, 6 + i * 4, 1, '#ff6236'] for i in range(5)], ['t', 'A/C', 236, 70, 20, '#ff8a35'], ['t', 'MODE', 296, 70, 16, '#e8e4dc'], ['t', 'OFF', 350, 70, 16, '#e8e4dc']])
A.at('teyp', 150, 30, 'panel', zemin='#0b0c0d', p=[['t', 'FM  98.4', 60, 16, 21, '#ff8a35'], ['t', 'ST', 128, 16, 14, '#ff8a35']]); A.at('teyptus', 200, 24, 'tus', zemin='#29292b', tus='#39393c', sat=[['1', '2', '3', '4', '5', '6']], b=15)
A.at('mazda', 256, 256, 'panel', zemin='#38383a', isik=.8, p=[['h', 128, 128, 122, '#232325', 5], ['h', 128, 128, 117, '#4b4b4e', 2], ['t', 'mazda', 129, 121, 62, '#1f1f21'], ['t', 'mazda', 128, 119, 62, '#55555a']])
A.at('camtus', 150, 110, 'tus', zemin='#232325', tus='#303033', sat=[['▲', '▲'], ['▼', '▼']], b=22); A.at('ayna4', 90, 90, 'panel', zemin='#29292b', p=[['c', 45, 45, 34, '#38383b'], ['t', '▲', 45, 20, 13, '#cfd0d2'], ['t', '▼', 45, 71, 13, '#cfd0d2'], ['t', '◀', 20, 46, 13, '#cfd0d2'], ['t', '▶', 70, 46, 13, '#cfd0d2']]); A.at('uclu', 120, 34, 'panel', zemin='#1b1b1d', p=[['t', 'TURBO II', 60, 18, 20, '#9a9ba0']])
# ---- torpido üstü: uzun, düz, köşeli; ön camın dibinde buğu yarığı
torpido([], yt=.858, yb=.838, dikis=None, duz=lambda x: .004 * sm(.75, .2, abs(x)), dudak=.012)
for i, (x, y, z) in enumerate(K.v):  # göstergenin arkasında üst döşeme geri çekilir
    k = sm(.232, .210, abs(x - .36))
    if z < .56: K.v[i] = (x, y, z + (.56 + .1 * (z - .40) - z) * k)
XM = yon_x()
def onyuz(x0, x1): yuz(x0, x1, [(.840, .412), (.836, .403), (.826, .396), (.812, .391), (.800, .390), (.796, .394), (.794, .400), (.640, .432), (.628, .440), (.618, .470)], ['ust'] * 6 + ['plastik'] * 3)
onyuz(-XM, -.150); onyuz(.150, .200)
yuz(-XM, -.150, [(.622, .452), (.600, .500), (.560, .580), (.44, .74)], 'alt'); yuz(.150, XM, [(.655, .43), (.625, .47), (.580, .58), (.44, .74)], 'alt')
# yolcu tarafı: torpido gözü kapağı, gömme mandal; uçta hava ağzı
Mt = yer(-.405, .719, .411, .205, 0); cokgen(dik(.415, .134, .012), Mt, -.009, .012, 'plastik', bev=.003, seg=2); cokgen(dik(.422, .141, .014), Mt, -.0015, .006, 'mat', bev=0)
Mm = Mt @ Matrix.Translation((.015, .030, -.009)); cokgen(dik(.062, .032, .004), Mm, -.0025, .004, 'plastik', bev=.0012); cokgen(dik(.052, .023, .002), Mm, -.0031, .002, 'mat', bev=0); cokgen(dik(.021, .022, .002), Mm @ Matrix.Translation((.010, 0, 0)), -.0055, .002, 'plastik', bev=.0012)
Mu = yer(-.688, .752, .418, .10, .16); cokgen(dik(.142, .118, .012), Mu, -.010, .03, 'plastik', bev=.003, seg=2); sc('orta', Mu @ Matrix.Translation((0, .006, -.0105)))
# ---- gösterge evi: kenarları yuvarlatılmış köşeli kutu; ön çerçevesi sürücüye bakar, üst dudağı öne uzanır
Mg = yer(.355, .888, .470, .30); A.H['gos'] = Mg; N_ = 88
def halkaya(P, n=N_):  # çevre boyunca eşit açılı n nokta
    a = [math.atan2(y, x) for x, y in P]; q = sorted(zip(a, P)); a = [t for t, _ in q]; P = [p for _, p in q]; a = [a[-1] - 2 * pi] + a + [a[0] + 2 * pi]; P = [P[-1]] + P + [P[0]]; T = [-pi + 2 * pi * i / n for i in range(n)]
    return [(float(np.interp(t, a, [p[0] for p in P])), float(np.interp(t, a, [p[1] for p in P]))) for t in T]
DIS = halkaya(yuvar([(-.214, -.118), (.214, -.118), (.216, .022), (.180, .100), (-.180, .100), (-.216, .022)], [.030, .030, .05, .07, .07, .05], 7)); IC = halkaya(yuvar([(-.162, -.066), (.165, -.066), (.168, .040), (.135, .071), (-.135, .071), (-.165, .040)], [.016, .016, .04, .05, .05, .04], 6)); DP = [(x * .985, y * .975) for x, y in IC]
on = lambda y: -.050 - .52 * max(0, y - .01) + .10 * max(0, -y - .03)  # ağız derinliği: üstte sürücüye uzanır
R = [[tuple(Mg @ Vector((x * k, y * k, z(y)))) for x, y in DIS] for k, z in ((1.05, lambda y: .15), (1.04, lambda y: .06), (1.02, lambda y: on(y) + .035), (1.004, lambda y: on(y) + .012), (.992, lambda y: on(y) + .003), (.972, on))]; yuzey(K, 'ust', R, tuple(Mg @ Vector((0, 0, -5))), dongu=True)
R = [R[-1]] + [[tuple(Mg @ Vector((a[0] * .972 * (1 - t) + b[0] * t, a[1] * .972 * (1 - t) + b[1] * t, on(a[1]) * (1 - t) + (on(b[1]) + .004) * t))) for a, b in zip(DIS, IC)] for t in (.5, .95, 1)]; yuzey(K, 'plastik', R, tuple(Mg @ Vector((0, 0, -5))), dongu=True)
R = [R[-1], [tuple(Mg @ Vector((x * .992, y * .985, on(y) + .012))) for x, y in IC], [tuple(Mg @ Vector((x, y, .002))) for x, y in DP]]; yuzey(K, 'mat', R, tuple(Mg @ Vector((0, 0, -.4))), dongu=True); K.ekle([tuple(Mg @ Vector((x, y, .002))) for x, y in DP], [tuple(range(N_))], 'gri', bak=tuple(Mg @ Vector((0, 0, -5))))
kadran(Mg, 'devir', .012, .002, .0560, [[v * 1000, a] for v, a in DV], 'devir', cer='mat', z=.0002, kalin=.0012, boy=.046); kadran(Mg, 'hiz', -.108, -.002, .0560, HZ, 'hiz', cer='mat', z=.0002, kalin=.0012, boy=.046)
for ad, x, y, tip in (('volt', .1385, .030, 'isi'), ('yak', .0905, .032, 'yakit'), ('su', .1415, -.020, 'isi'), ('yag', .0935, -.022, 'isi')):
    M = Mg @ Matrix.Translation((x, y, 0)); r = .0225; etiket(K, ad, (0, 0, .0002), 2 * r, 2 * r, M=M, kose=36); torna(K, 'mat', [(r * .955, .0015), (r * .97, -.0014), (r * 1.03, -.0014), (r * 1.05, .003)], 36, M, kapa=False); g = -(KG - 70) / 70 * r; torna(K, 'gob', [(.0040, 0), (.0038, -.005), (.0001, -.0058)], 16, M @ Matrix.Translation((g, 0, 0)), kapa=False)
    son = {'volt': (0, .75), 'su': (0, .92), 'yag': (0, .88)}.get(ad); A.H['ibre'].append({'t': tip, 'x': round(x + g, 5), 'y': y, 'k': round(.027 / .052, 4), 'a': [[0, KA[0]], [1, KA[1]]] if tip == 'yakit' else [[0, KA[0]], [1, KA[0] + (KA[1] - KA[0]) * son[1]]]})
A.H['lcd'] = {'x': -.108, 'y': .0185, 'en': .030, 'boy': .0068, 'renk': '#e8e6df', 'zemin': '#0c0c0d', 'z': -.0004, 'km': 1}  # kilometre sayacı
# çerçevedeki uyarı pencereleri (ikişer yan, birer alt) ve alt tuşlar
def on2(x, y): return on(y) + .0015
for s in (1, -1):
    for i, (y, ad) in enumerate(((-.018, 'i1' if s > 0 else 'i2'), (-.047, 'i4' if s > 0 else 'i5'))): M = Mg @ Matrix.Translation((s * .187, y, on(y) + .001)); cokgen(dik(.031, .0165, .002), M, -.0016, .004, 'plastik', bev=.0008); etiket(K, ad, (0, 0, -.0019), .026, .0125, M=M)
    M = Mg @ Matrix.Translation((s * .140, -.092, on(-.092) + .001)); cokgen(dik(.044, .0155, .006), M, -.0016, .004, 'plastik', bev=.0008); etiket(K, 'i3' if s > 0 else 'i6', (0, 0, -.0019), .036, .0115, M=M)
    sc('salter', Mg @ Matrix.Translation((s * .204, -.098, on(-.09) + .052)) @ Matrix.Rotation(0 if s > 0 else pi, 4, 'Z'))
for y in (.012, -.030): sc('teker', Mg @ Matrix.Translation((.232, y, on(y) + .045)))
etiket(K, 'uclu', (0, -.058, .0012), .034, .0085, M=Mg)
# ev ile torpidonun altı: kolonu saran kapak
R = [[(.36 + s * w, y, z) for s in np.linspace(-1, 1, 9)] for y, z, w in ((.800, .420, .212), (.770, .416, .210), (.735, .420, .205), (.700, .432, .195), (.655, .455, .19))]; yuzey(K, 'plastik', R, (.36, .8, -.5)); kutu(K, 'plastik', (.36, .795, .405), (.115, .085, .13), (.35, 0, 0), bev=.018, seg=4)
# ---- sürücünün solu: sürücüye dönük köşeli uç, kare hava ağzı, üstünde üçgen buğu ağzı
xu = min(.708, XM - .058); Ms = yer(xu, .748, .400, .08, -.20) @ Matrix.Scale(.86, 4, (1, 0, 0)); cokgen(yuvar([(-.078, -.030), (.030, -.102), (.076, -.108), (.080, .086), (-.070, .086)], [.014, .02, .008, .012, .014], 4), Ms, -.012, .05, 'plastik', bev=.004, seg=3)
cokgen(yuvar([(-.066, -.026), (.030, -.090), (.068, -.096), (.071, .074), (-.060, .074)], [.010, .014, .006, .010, .010], 4), Ms, -.0140, .0, 'deri', bev=.0015); sc('kare', Ms @ Matrix.Translation((.006, .012, -.0125)))
sc('ucgen', yer(xu - .008, .848, .3965, .85, -.10))
# ---- orta üst: alçak kare çıkıntı, içinde koyu saat camı
Mo = yer(0, .872, .455, .10); cokgen([(-.085, -.022), (.085, -.022), (.066, .018), (-.066, .018)], Mo, -.012, .10, 'ust', bev=.004, seg=3); cokgen(dik(.112, .024, .003), Mo @ Matrix.Translation((0, -.002, 0)), -.0128, .0, 'mat', bev=0); cokgen(dik(.106, .019, .002), Mo @ Matrix.Translation((0, -.002, 0)), -.0132, .0, 'cam', bev=0)
# ---- orta kule: düz yüz, köşeli; hava, iklim, teyp, iki göz, çakmak
eg = .13; Mc = yer(0, .718, .392, eg); cokgen(yuvar([(-.138, -.200), (.138, -.200), (.146, .128), (-.146, .128)], .010, 3), Mc, -.008, .07, 'plastik', bev=.004, seg=3)
for s in (1, -1): sc('orta', Mc @ Matrix.Translation((s * .0625, .088, -.0085)))
cokgen(dik(.262, .064, .004), Mc @ Matrix.Translation((0, .022, 0)), -.0105, .0, 'plastik', bev=.0015); cokgen(dik(.252, .056, .003), Mc @ Matrix.Translation((0, .022, 0)), -.0108, .0, 'mat', bev=0); etiket(K, 'klima', (0, .022, -.0112), .246, .052, M=Mc)
for x in (.030, .066, .100): kutu(K, 'plastik', (-x, .022 - .0145, -.0125), (.030, .013, .004), M=Mc, bev=.0012)
Mr = Mc @ Matrix.Translation((0, -.046, -.0075)); sc('teyp', Mr); etiket(K, 'teyp', (0, .0135, -.0010), .060, .0098, M=Mr); etiket(K, 'teyptus', (0, -.0150, -.0063), .118, .0125, M=Mr); [kutu(K, 'plastik', (s * .108, -.046, -.007), (.028, .054, .008), M=Mc, bev=.002) for s in (1, -1)]
for y, h in ((-.101, .040), (-.147, .036)): cokgen(dik(.246, h + .008, .003), Mc @ Matrix.Translation((0, y, 0)), -.0100, .0, 'plastik', bev=.0015); cokgen(dik(.234, h - .004, .002), Mc @ Matrix.Translation((0, y, 0)), -.0103, .0, 'mat', bev=0); kutu(K, 'plastik', (0, y - h * .32, -.0125), (.226, .005, .006), M=Mc, bev=.0015)
sc('cakmak', Mc @ Matrix.Translation((.092, -.183, -.009))); torna(K, 'kirmizi', [(.0136, -.0008), (.0146, -.0022), (.0156, -.0008)], 32, Mc @ Matrix.Translation((.092, -.183, -.008)), kapa=False)
# ---- konsol: kulenin dibinden vitese iner, arkada cam düğmeleri ve kolçak
TT = [(.440, .560, .140), (.392, .535, .139), (.360, .515, .137), (.300, .494, .134), (.240, .482, .130), (.12, .474, .124), (-.02, .470, .118), (-.18, .468, .112), (-.34, .468, .110), (-.56, .468, .110)]; konsol(TT, 'plastik', 'alt', None, dip=min(.30, f_))
Mk = yer(0, kony(.125) - .001, .125, -.05); sc('kaide', Mk); KY_ = kony(.125) + .044
o_kf = len(K.v); yuzey(K, 'deri', [[(x * (1 + .10 * sin(.7 * i + k * 1.9) * (k in (3, 4, 5, 6)) + .03 * sin(1.4 * i) * (k == 2)), y, z) for i, (x, y, z) in enumerate(halka(a, b, KY_ + h, .125 + dz, 36, p))] for k, (a, b, h, dz, p) in enumerate(((.0585, .0725, -.012, 0, 5), (.0555, .0690, .004, 0, 4.5), (.050, .060, .016, 0, 3.6), (.036, .042, .023, -.001, 3), (.0265, .030, .031, -.002, 2.5), (.0235, .0255, .042, -.003, 2.2), (.0185, .020, .055, -.004, 2), (.0130, .0135, .064, -.005, 2)))], (0, 1.4, .125), dongu=True)
Mv = yer(0, KY_ + .092, .114, -.10); sc('topuz', Mv); sc('bilezik', Mv); boru(K, 'krom', [tuple(Mv @ Vector((0, -.040, 0))), tuple(Mv @ Vector((0, -.018, 0)))], .0062, 14)
# el freni: yolcu yanında (aynalı), kolu öne ve yukarı
hx = -.092; yk_ = kony(-.05); EF = [(hx, yk_ + .004, -.185), (hx, yk_ + .022, -.160), (hx, yk_ + .046, -.110), (hx, yk_ + .070, -.050), (hx + .001, yk_ + .092, .010), (hx + .002, yk_ + .108, .055), (hx + .002, yk_ + .111, .063)]
boru(K, 'deri', EF, lambda i: ((.012, .013), (.0135, .0155), (.0130, .0150), (.0135, .0155), (.0145, .0165), (.0140, .0160), (.0095, .011))[i], 16); torna(K, 'plastik', [(.0148, -.001), (.0156, .001), (.0148, .003)], 24, yer(hx, yk_ + .072, -.045, -.40), kapa=False); kutu(K, 'mat', (hx, yk_ + .001, -.120), (.040, .006, .150), bev=.002)
Mp = yer(.030, kony(-.10) + .003, -.105, pi / 2 - .01); cokgen(dik(.150, .150, .006), Mp, -.003, .003, 'plastik', bev=.0015)
yatik(K, 'camtus', (.034, kony(-.10) + .0068, -.130), .088, .064); yatik(K, 'ayna4', (.030, kony(-.10) + .0068, -.066), .036, .036)
for i in range(4): kutu(K, 'mat', (.078, kony(-.1) + .0062, -.052 - i * .010), (.034, .001, .006), bev=0)
kutu(K, 'deri', (0, .530, -.335), (.190, .046, .250), (.03, 0, 0), bev=.018, seg=4); kutu(K, 'plastik', (0, .490, -.335), (.200, .060, .262), bev=.010, seg=3); [serit(K, 'dikis', [(s * .074, .5538 + .03 * (z + .335), z) for z in np.linspace(-.445, -.225, 9)], .006, lambda i: (0, 1, 0)) for s in (1, -1)]
# ---- koltuklar: siyah deri, yanları yüksek, ortası delikli
for c in (.36, -.36): koltuk(c, 'koltuk2', 'koltuk', 'dikisd', bas=(.245, .165, .080), kab=1.18, ad='delik', boy=.075, en=.40)
# ---- taban, paspas, pedallar (soldan sağa debriyaj, fren, gaz)
w_ = A.iw + .03; z9 = min(.86, A.cam_alt(0)[1] - .05); X = (-1.0, -.57, -.17, .17, .57, 1.0); X = (-1.16, -1.05, *X, 1.05, 1.16); es = lambda x: max(0, abs(x) - 1.0) * .55  # eşik: kapının altında kenar yükselir
yuzey(K, 'hali', [[(x * w_, f_ + es(x), z) for x in X] for z in (-.62, -.3, .1, .4, .58)] + [[(x * w_, f_ + a + es(x), z) for x in X] for a, z in ((.02, .66), (.10, .74), (.22, z9 - .03), (.40, z9))], (0, 3, -.5))
for c in (.40, -.40): cokgen(dik(.36, .48, .03), yer(c, f_ + .006, .32, pi / 2), -.004, .003, 'mat', bev=.002)
py = f_ + .115
for x, w, h, z, tl, y in ((.478, .058, .056, .655, .50, py), (.378, .066, .056, .655, .50, py), (.262, .050, .150, .675, .52, py - .015)):
    kutu(K, 'pedal', (x, y, z), (w, h, .012), (tl, 0, 0), bev=.005, seg=2); [kutu(K, 'mat', (x, y + (i - 2) * h * .19 * cos(tl), z - .0068 + (i - 2) * h * .19 * sin(tl)), (w * .74, .0036, .003), (tl, 0, 0), bev=0) for i in range(5)]; boru(K, 'mat', [(x, y + .01, z + .010), (x, y + .13, z + .06), (x, y + .24, z + .09)], .008, 10)
kutu(K, 'mat', (.612, f_ + .10, .665), (.070, .19, .014), (.58, 0, 0), bev=.004)
# ---- direksiyon: üç kol; yan kollar göbekten geniş çıkar, alt kol simide doğru genişler; simidin iç yanında dikiş
simit(.175, .0176, 0, 'dikis', 'deri', birles=(24, 156, 246, 294))
for s in (1, -1): yuzey(D, 'deri', [[(s * x, a, .012), (s * x, a, -.004), (s * x, a + .005, -.011), (s * x, a + (b - a) * .28, z), (s * x, (a + b) / 2, z - .0022), (s * x, b - (b - a) * .28, z), (s * x, b - .005, -.011), (s * x, b, -.004), (s * x, b, .012)] for x, a, b, z in ((.066, -.030, .036, -.0185), (.084, -.024, .034, -.0170), (.104, -.020, .031, -.0155), (.126, -.021, .033, -.0145), (.146, -.028, .040, -.0135), (.160, -.038, .049, -.0110), (.168, -.046, .057, -.0070))], (0, 0, -9))
yuzey(D, 'deri', [[(-w, y, .012), (-w, y, -.004), (-w + .005, y, -.011), (-w * .5, y, z), (0, y, z - .0024), (w * .5, y, z), (w - .005, y, -.011), (w, y, -.004), (w, y, .012)] for y, w, z in ((-.066, .030, -.0185), (-.088, .031, -.0165), (-.112, .034, -.0150), (-.134, .040, -.0140), (-.151, .051, -.0120), (-.164, .062, -.0080))], (0, 0, -9))
GB = yuvar([(-.062, .047), (0, .056), (.062, .047), (.079, .036), (.079, -.030), (.050, -.050), (.034, -.074), (-.034, -.074), (-.050, -.050), (-.079, -.030), (-.079, .036)], [.016, .03, .016, .008, .008, .022, .008, .008, .022, .008, .008], 5); GA = halkaya(GB, 240)
dir_gobek(lambda t: GA[int(round((t + pi) / (2 * pi) * 240)) % 240], 'deri', -.018, .017, n=80); etiket(D, 'mazda', (0, .004, A.gz - .0006), .070, .070, kose=44); torna(D, 'plastik', [(.0350, .0010), (.0354, -.0012), (.0372, -.0008), (.0378, .0030)], 44, Matrix.Translation((0, .004, A.gz)), kapa=False)
kolon(kol=False)
for s in (1, -1): boru(K, 'plastik', [tuple(A.DM @ Vector(p)) for p in ((s * .05, .000, .078), (s * .11, .010, .072), (s * .165, .018, .064), (s * .200, .020, .060))], lambda i: ((.009, .009), (.008, .007), (.0115, .0100), (.0105, .0090))[i], 14)
# ---- kapılar: siyah deri, köşeli kol
kapilar(('ust', 'plastik', 'plastik', 'kapi1', 'alt'), None, None, None, tutamak=False, acma='krom', hop_ust=False)
for s in (1, -1): boru(A.KP, 'deri', [(s * .700, .640, -.02), (s * .692, .668, .06), (s * .690, .702, .16), (s * .696, .742, .25), (s * .714, .776, .315), (s * .744, .796, .350)], lambda i: ((.006, .012), (.0085, .014), (.009, .015), (.009, .015), (.0085, .014), (.007, .012))[i], 12, bas=(0, 0, 1))  # fotoğraftaki gibi öne doğru yükselen ince kol
exec(compile(open(os.path.join(KOK, 'tools/arac/kabin/rx7/govde.py'), encoding='utf8').read(), 'rx7/govde.py', 'exec'), globals())  # gövdeye oturan her şey: kapı üstü, tavan, direkler, arka
