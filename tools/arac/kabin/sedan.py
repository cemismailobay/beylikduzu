# Fiat Egea (Tipo 356). Kaynak: Wikimedia "Fiat Tipo 1,4 HB interior, 01", "2018 Fiat Tipo Interior". Taksi de bunu kullanır
A = Kabin('sedan', 'egea'); K, D = A.K, A.D
MT.update(koltuk=('#2d2d30', .8, 0), koltuk2=('#45464a', .92, 0), ust=('#3b3b3f', .76, 0), serit=('#b4b8bd', .34, 1), kapi1=('#38393d', .8, 0)); atlas('fiat'); vites_kafa()
A.H['gece'] = '#ffffff'; hz = lambda m, a=128: [[0, -a], [m, a]]
A.at('hiz', 280, 280, 'kadran', t=hz(240), ara=10, kat=2, b=30, ry=124, p=[['km/h', 192, 262, 24]]); A.at('devir', 280, 280, 'kadran', t=hz(7), ara=.5, kat=2, kir=6, b=42, ry=122, p=[['rpm x1000', 192, 262, 20]])
A.at('radyo', 420, 60, 'tus', zemin='#0d0e10', sat=[['RADIO', 'MEDIA', '☎', '⚙', 'APPS']], b=19); A.at('orta', 480, 40, 'tus', zemin='#b4b7bb', tus='#c4c7ca', renk='#1c1d1f', sat=[['▥', '⚿', '⚠', '(A)', '⛐']], b=22)
A.at('klima', 480, 170, 'panel', zemin='#111214', p=[['r', 170, 6, 140, 26, 5, '#1f2023'], ['t', '▥   A/C   ↻', 240, 19, 17, '#e6e8ea'], *[['h', x, 100, 58, c, 5, 2.4, 7] for x, c in ((85, '#c23a30'), (240, '#8f949a'), (395, '#8f949a'))], ['h', 85, 100, 58, '#3b7ad0', 5, 2.4, 4.7], *[['t', t, 240 + 72 * sin(q), 100 - 68 * cos(q), 16, '#e6e8ea'] for t, q in (('0', -2.0), ('1', -1.0), ('2', 0), ('3', 1.0), ('4', 2.0))], ['t', '⇡', 395, 32, 20, '#e6e8ea'], ['t', '⇄', 462, 100, 20, '#e6e8ea']])
A.at('ts', 150, 100, 'tus', zemin='#1a1b1d', sat=[['◀', '▲', '▶'], ['☎', '▼', '✕']], b=24); A.at('tsg', 150, 100, 'tus', zemin='#1a1b1d', sat=[['+', 'RES'], ['−', 'CANC']], b=20); A.at('kum', 256, 256, 'kumas', zemin='#3f4044', renk='#53555a', cizgi='#2c2d30', ad=64, ck=4); A.at('far', 90, 60, 'tus', zemin='#17181a', sat=[['▲', '▼']], b=20)
torpido([(.36, .212, .098, 3.6), (0, .205, .040, 3.4)], yt=.900, yb=.838)
yuz(-.80, -.165, [(.838, .41), (.834, .398), (.80, .388), (.765, .392)], 'ust'); yuz(.555, .80, [(.838, .41), (.834, .398), (.80, .390), (.765, .394)], 'ust'); yuz(.16, .56, [(.838, .41), (.832, .400), (.79, .398), (.745, .402), (.70, .408)], 'plastik')
for a, b in ((-.80, -.165), (.165, .80)): bant(a, b, .758, .013, .3925, 'serit', .007); alt_govde(a, b, y=.746, z=.400)
# radyo yuvası, hava ızgaraları, gümüş düğme sırası, üç yuvarlak klima düğmesi
kutu(K, 'ust', (0, .838, .404), (.345, .150, .03), (.04, 0, 0), bev=.05, seg=6); kutu(K, 'piyano', (0, .838, .3935), (.300, .118, .02), (.04, 0, 0), bev=.042, seg=6); ekran((0, .850, .3810), .152, .080, (.04, 0, 0), kal=.004, pay=.003, kose=.003); panel('radyo', (0, .7955, .3795), .150, .020, (.04, 0, 0), arka=None)
for s in (-1, 1): dugme((s * .112, .826, .383), .0165, .014, (.04, 0, 0), 'krom', 'piyano'); izgara((s * .082, .730, .384), .140, .056, (.02, 0, 0), n=5, cer='plastik', dik=2, kose=.014)
kutu(K, 'ust', (0, .728, .404), (.345, .084, .03), (.02, 0, 0), bev=.02, seg=4); panel('orta', (0, .688, .3830), .300, .019, (.10, 0, 0), arka='serit', pay=.004)
panel('klima', (0, .628, .3865), .245, .086, (.03, 0, 0), arka='piyano')
for s in (-1, 0, 1): dugme((s * .0792, .6260, .3820), .0195, .016, (.03, 0, 0), 'krom', 'plastik'); kutu(K, 'beyaz', (s * .0792, .637, .3650), (.0022, .012, .001), (.03, 0, 0), bev=0)
yigin(.172, .132, .740, .398, .505, .31, 'plastik'); konsol([(.375, .508, .142), (.30, .500, .134), (.20, .492, .126), (.10, .486, .120), (.0, .482, .116), (-.10, .480, .112), (-.24, .478, .108)], 'plastik', 'alt')
koruk(.4955, .205, .056, .060, .052, 'deri', 'serit'); topuz((0, .574, .196), -.14, .012, 'duz', ('plastik', 'plastik'), 'vkafa'); bardaklik(-.046, .075, .036); el_freni(.048, .045); kolcak(.545, -.36, .17, .26, 'deri')
izgara((.672, .800, .386), .118, .066, (-.02, -.09, 0), cer='serit', dik=2, kose=.014); izgara((-.676, .800, .386), .118, .066, (-.02, .09, 0), cer='serit', dik=2, kose=.014); panel('far', (.652, .690, .392), .060, .036, (-.02, -.05, 0)); torpido_gozu(.612, .400); diz()
# gösterge: iki yuvarlak kadran, ortada küçük ekran
Mg = yer(.36, .904, .462, .30); gosterge(Mg, (.335, .118), (.315, .108)); T = hz(1); kadran(Mg, 'hiz', .092, 0, .050, hz(240), 'hiz', cer='serit'); kadran(Mg, 'devir', -.092, 0, .050, [[0, -128], [7000, 128]], 'devir', cer='serit'); lcd(0, .004, .070, .058, '#e9eef4', '#0a0c10', -.002)
kapilar(('ust', 'plastik', 'serit', 'kapi1', 'alt'), None, 'cam4', 'hop', kol='krom')
for c in (.36, -.36): koltuk(c, 'koltuk2', 'koltuk', 'dikis', ad='kum')
pedal(True); zemin(); kolon(); ayna(); tavan_lambasi(); direkler()
# direksiyon: krom halkalı yuvarlak göbek, alt yarısı gümüş kollar, gümüş alt U
simit(.176, .0178, 0, None, birles=(28, 152, 235, 305)); dir_kol([(.060, -.020, .032), (.085, -.018, .032), (.115, -.012, .031), (.140, -.004, .030), (.164, .004, .029)])
for s in (1, -1): boru(D, 'serit', [(s * .070, -.0205, -.0100), (s * .100, -.0170, -.0112), (s * .130, -.0085, -.0112), (s * .150, .006, -.0108), (s * .158, .026, -.0095)], lambda i: ((.0070, .0024), (.0075, .0026), (.0065, .0026), (.0045, .0024), (.0025, .0018))[i], 10, bas=(0, 0, 1))
dir_alt([(-.055, .038), (-.085, .034), (-.115, .031), (-.140, .032), (-.166, .038)], 'serit', .52); dir_gobek(oval(.076, .069, 2.3), 'ust', -.013, .020); halka_ = [(.0615 * cos(2 * pi * i / 48), .0575 * sin(2 * pi * i / 48), A.gz + .0062) for i in range(48)]; boru(D, 'krom', halka_, (.0018, .0018), 6, kapali_=True, bas=(0, 0, 1)); dir_logo('logo', .0245, 0); dir_tus('ts', 'tsg', .1095, .009, .044, .032, -.0130, .02)
