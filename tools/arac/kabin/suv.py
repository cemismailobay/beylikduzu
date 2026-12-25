# Peugeot 408 GT (i-Cockpit). Kaynak: Wikimedia "2023 Peugeot 408 GT PureTech e-Hybrid (Interior)": küçük, altı üstü düz direksiyon
A = Kabin('suv', 'p408', DM=yer(.36, .866, .270, .40)); K, D = A.K, A.D
MT.update(koltuk=('#2b2c2f', .55, 0), koltuk2=('#3c3f3f', .92, 0), ust=('#38393d', .76, 0), serit=('#b9bdc1', .3, 1), kapi1=('#4b4f50', .85, 0), alcan=('#5a5f60', .88, 0)); atlas('peugeot', '#2a2b2e', '#a9c94a'); A.H['gece'] = '#8fd0ff'
A.at('itog', 480, 90, 'tus', zemin='#07090d', tus='#0f1b2c', renk='#8fc8ff', sat=[['♪', '⛟', '❄', '☎', '▲', '⚙']], b=34); A.at('ptus', 480, 36, 'tus', zemin='#b2b5b9', tus='#1a1b1e', sat=[['⌂', '▥', '▤', '↻', 'A/C', '⛐', '⚠']], b=19); A.at('vit', 60, 210, 'tus', zemin='#a9adb2', tus='#1a1b1e', sat=[['P'], ['R'], ['N'], ['D'], ['B']], b=22); A.at('mod', 70, 110, 'tus', zemin='#a9adb2', tus='#1a1b1e', sat=[['MODE'], ['(P)']], b=18)
A.at('ts', 150, 80, 'tus', zemin='#a9adb2', tus='#1a1b1e', sat=[['+', '▲', 'OK'], ['−', '▼', '◫']], b=22); A.at('tsg', 150, 80, 'tus', zemin='#a9adb2', tus='#1a1b1e', sat=[['♪', '▲', '☎'], ['↩', '▼', '⌂']], b=22); A.at('gt', 90, 40, 'panel', zemin='#b9bdc1', p=[['t', 'GT', 45, 21, 32, '#1a1b1e']]); A.at('kum', 256, 256, 'kumas', zemin='#363a39', renk='#444948'); A.at('far', 90, 60, 'tus', zemin='#17181a', sat=[['▲', '▼']], b=20)
torpido([(.36, .190, .106, 3.2)], yt=.898, yb=.846, duz=lambda x: .010 * sm(.10, .30, x))
# yolcuya uzanan ince hava yarığı ve altındaki kumaş yüzey
yuz(-.80, .165, [(.846, .41), (.842, .398)], 'ust'); yuz(-.80, .165, [(.842, .398), (.840, .414), (.806, .414), (.804, .396)], 'mat'); bant(-.80, .165, .824, .006, .391, 'serit', .006); [bant(-.62, .160, y, .003, .396, 'plastik', .004) for y in (.8345, .8135)]
yuz(-.80, -.150, [(.804, .396), (.796, .384), (.755, .368), (.710, .372), (.690, .388), (.684, .402)], 'alcan'); alt_govde(-.80, -.150, y=.688, z=.404); yuz(.545, .80, [(.846, .41), (.842, .398), (.79, .390), (.735, .394)], 'ust'); yuz(.150, .550, [(.846, .41), (.838, .400), (.79, .398), (.735, .402)], 'plastik'); alt_govde(.150, .80, y=.740, z=.402)
kutu(K, 'piyano', (0, .752, .392), (.285, .150, .03), (.10, 0, 0), bev=.010, seg=3); ekran((0, .776, .3725), .245, .092, (.10, 0, 0), kal=.003, pay=.002, kose=.003); panel('itog', (0, .702, .3630), .245, .044, (.20, 0, 0), arka='piyano', kal=.004); panel('ptus', (0, .664, .3790), .262, .018, (.35, 0, 0), arka='serit')
yigin(.160, .150, .655, .400, .520, .32, 'plastik'); konsol([(.385, .532, .158), (.30, .524, .154), (.20, .516, .150), (.10, .509, .146), (.0, .504, .142), (-.10, .500, .136), (-.24, .497, .130)], 'plastik', 'alt', 'dikis')
kutu(K, 'serit', (.066, .5120, .140), (.090, .006, .270), (-.07, 0, 0), bev=.002); panel('vit', (.078, .5185, .185), .030, .100, (pi / 2 - .07, 0, 0), arka='piyano', kal=.004); kutu(K, 'krom', (.044, .5225, .200), (.020, .018, .044), (-.07, 0, 0), bev=.005, seg=3); panel('mod', (.066, .5125, .070), .036, .056, (pi / 2 - .07, 0, 0), arka='piyano', kal=.004)
kutu(K, 'mat', (-.055, .5125, .175), (.128, .005, .190), (-.08, 0, 0), bev=.003); [kutu(K, 'plastik', (-.055, .5160 - .0016 * i, .250 - .021 * i), (.112, .003, .008), (-.08, 0, 0), bev=0) for i in range(8)]; bardaklik(-.055, .040, .036); kolcak(.560, -.32, .22, .30, 'deri', 'dikis')
izgara((.672, .806, .386), .118, .052, (-.02, -.09, 0), cer='serit', dik=2, n=4); panel('far', (.652, .690, .394), .060, .036, (-.02, -.05, 0)); torpido_gozu(.612, .398, kol='serit'); diz()
# gösterge: gerçeğinde direksiyonun üstünden bakılır; oyunun göz yüksekliğinde simit kapatıyordu, simidin içinden görünecek yere indi
Mg = yer(.36, .916, .470, .28); dijital(Mg, .236, .084, {'tip': 'iki', 'vurgu': '#7fc4ff', 'ibre': '#ff5a3a', 'zemin': '#081224', 'max': 240, 'dev': 7, 'kir': 6, 'cizgi': '#3f7fd0'}, cer='piyano', pay=.006)
kapilar(('ust', 'plastik', 'serit', 'kapi1', 'alt'), 'dikis', 'cam4', 'hop', kol='krom')
for c in (.36, -.36): koltuk(c, 'koltuk2', 'koltuk', 'dikis', ad='kum')
pedal(False, 'alu', 'mat'); zemin(); kolon(); ayna(); tavan_lambasi(); direkler()
# küçük direksiyon: altı ve üstü düz, altıgen göbek, GT yazılı alt kol
simit(.162, .0182, .018, 'dikis', birles=(40, 140, 220, 320), duzust=.010); dir_kol([(.055, -.020, .024), (.085, -.018, .023), (.115, -.015, .022), (.135, -.012, .021), (.150, -.009, .020)], 'serit')
dir_alt([(-.045, .056), (-.070, .050), (-.095, .042), (-.120, .036), (-.146, .040)], 'plastik'); etiket(D, 'gt', (0, -.1265, -.0128), .040, .0155, r=.004)
dir_gobek(oval(.074, .050, 2.6, .062, 0), 'ust', -.013, .020)
for s in (1, -1): boru(D, 'krom', [(s * .0755, .022, -.0125), (s * .0735, -.012, -.0135), (s * .058, -.046, -.0135), (s * .036, -.0645, -.0130), (0, -.0665, -.0128)], (.0024, .0020), 8, bas=(0, 0, 1))
dir_logo('logo', .0215, .002, cer=None, en=.036, boy=.040, kose=0); dir_tus('ts', 'tsg', .1120, .002, .050, .028, -.0134, .02); kulakcik('plastik', .8)
