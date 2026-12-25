# Volkswagen Golf R (Mk7.5). Kullanıcının seçtiği fotoğraf: Wikimedia "VW Golf VII GTi Innenraum" (altı düz direksiyon, dijital gösterge, petek kumaş, kırmızı çizgi)
A = Kabin('golf', 'golf', DM=yer(.36, .862, .258, .38)); K, D = A.K, A.D
MT.update(koltuk=('#2b2b2e', .55, 0), koltuk2=('#3a3a3d', .9, 0), ust=('#3b3b3e', .76, 0), kapi1=('#323235', .7, 0), serit=('#c5c9cd', .25, 1))
A.H['gece'] = '#ffe9d8'
# ---- atlas
A.at('logo', 128, 128, 'logo', marka='vw'); A.at('solt', 160, 120, 'tus', zemin='#1a1b1d', sat=[['−', '+'], ['◀', '▶'], ['OK', '☎']], b=26); A.at('sagt', 160, 120, 'tus', zemin='#1a1b1d', sat=[['SET', 'RES'], ['▲', '▼'], ['◫', '⌂']], b=24); A.at('hop', 200, 200, 'izgara')
A.at('klima', 512, 150, 'panel', zemin='#0d0e10', p=[['r', 10, 8, 492, 34, 6, '#17181a'], *[['t', t, 40 + i * 62, 26, 16, '#e6e8ea'] for i, t in enumerate(['AUTO', 'OFF', 'A/C', 'MAX', '▥', '▤', '♨', 'REAR'])], ['t', '21.0', 92, 108, 24, '#e6e8ea'], ['t', '⁂', 256, 108, 26, '#e6e8ea'], ['t', '21.0', 420, 108, 24, '#e6e8ea']])
A.at('ekk', 60, 400, 'panel', zemin='#08090a', p=[['t', t, 30, 40 + i * 52, 13, '#dfe2e5'] for i, t in enumerate(['MENU', '⌂', '♪', '☎', '⚙', 'NAV', 'VOL'])]); A.at('dikis', 512, 16, 'dikis', zemin='#252527', renk=['#c02026']); A.at('dikisg', 512, 16, 'dikis', zemin='#252527', renk=['#6d6f73'])
A.at('dortlu', 110, 80, 'panel', zemin='#111214', p=[['r', 18, 12, 74, 56, 6, '#1d1e20'], ['u', 55, 42, 18, '#ff3a2a']]); A.at('vitesy', 90, 200, 'panel', zemin='#0c0d0f', p=[['t', t, 45, 28 + i * 36, 24, '#f0f2f4'] for i, t in enumerate(['P', 'R', 'N', 'D', 'S'])]); A.at('vtus', 70, 200, 'tus', zemin='#0c0d0f', sat=[['MODE'], ['OFF'], ['P⦸'], ['(A)']], b=15); A.at('cam4', 130, 110, 'tus', zemin='#1b1c1e', sat=[['▲▼', '▲▼'], ['▲▼', '▲▼']], b=20)
A.at('petek', 256, 256, 'petek', zemin='#2c2c2f', renk='#4a4a4e'); A.at('far', 130, 130, 'panel', zemin='#101113', p=[['c', 65, 65, 54, '#1b1c1f'], ['t', '0', 65, 24, 15, '#e6e8ea'], ['t', 'AUTO', 100, 40, 12, '#e6e8ea'], ['t', '◐', 104, 72, 18, '#e6e8ea']]); A.at('rr', 110, 44, 'panel', zemin='#121315', p=[['t', 'R', 55, 23, 34, '#dfe2e6']]); A.at('startt', 70, 70, 'panel', zemin='#d6d8da', p=[['t', 'START', 35, 28, 13, '#2a2a2c'], ['t', 'STOP', 35, 44, 13, '#2a2a2c']])
# ---- torpido: tek siper göstergenin üstünde, orta yığın sürücüye dönük piyano siyahı ada
torpido([(.36, .215, .098, 4.0)], yt=.905, yb=.842, duz=lambda x: .012 * sm(.25, .0, abs(x)) - .010 * sm(.45, .75, abs(x)))
yuz(-.80, -.215, [(.842, .41), (.838, .398), (.80, .392), (.772, .396)], 'ust'); bant(-.80, -.215, .757, .030, .398, 'piyano', .008); boru(K, 'krom', [(x, .7475, .3905 + egri(x)) for x in np.linspace(-.78, -.225, 24)], (.0028, .0022), 8); alt_govde(-.80, -.215, y=.742); yuz(.555, .80, [(.842, .41), (.838, .398), (.79, .390), (.70, .392), (.69, .40)], 'piyano'); alt_govde(.205, .80, y=.70, z=.404)
yuz(.165, .56, [(.842, .41), (.836, .400), (.80, .398), (.745, .402), (.70, .408)], 'plastik')
# orta ada
kutu(K, 'piyano', (0, .742, .398), (.345, .262, .03), (.02, 0, 0), bev=.016, seg=4)
for s in (-1, 1): izgara((s * .088, .838, .378), .128, .052, (.02, 0, 0), n=5, cer='krom', dik=2)
panel('dortlu', (0, .838, .3805), .036, .048, (.02, 0, 0), arka=None); ekran((0, .731, .3785), .205, .118, (.03, 0, 0), kal=.006, pay=.003); panel('ekk', (.128, .731, .3805), .020, .118, (.03, 0, 0), arka=None); panel('ekk', (-.128, .731, .3805), .020, .118, (.03, 0, 0), arka=None); torna(K, 'alu', [(.0085, .002), (.0082, -.008), (.0001, -.0085)], 24, yer(-.128, .752, .381), kapa=False)
panel('klima', (0, .640, .383), .285, .074, (.03, 0, 0), arka='piyano')
for x in (-.092, 0, .092): dugme((x, .628, .378), .0215, .013, (.03, 0, 0), dis='krom', ust='piyano')
yigin(.180, .140, .742, .398, .505, .31, 'piyano'); konsol([(.375, .510, .150), (.30, .503, .142), (.20, .494, .134), (.10, .487, .128), (.0, .483, .124), (-.10, .481, .120), (-.24, .479, .116)], 'plastik', 'alt', 'dikis')
kutu(K, 'alu', (0, .4915, .19), (.215, .006, .185), (-.08, 0, 0), bev=.003); kutu(K, 'piyano', (0, .4945, .19), (.200, .005, .170), (-.08, 0, 0), bev=.002); koruk(.4965, .190, .050, .062, .045, 'deri', 'krom'); topuz((0, .545, .184), -.16, 0, 'oto', ('alu', 'deri')); panel('vitesy', (-.066, .4995, .186), .026, .105, (pi / 2 - .08, 0, 0), arka=None); panel('vtus', (.076, .4995, .186), .030, .105, (pi / 2 - .08, 0, 0), arka=None); torna(K, 'alu', [(.017, .001), (.0165, -.003), (.0001, -.0032)], 28, yer(.080, .505, .262, pi / 2), kapa=False); etiket(K, 'startt', (.080, .5085, .262), .03, .03, (pi / 2, 0, 0), kose=28)
bardaklik(-.045, .045, .037); bardaklik(-.045, -.045, .037); kutu(K, 'alu', (.05, .488, .055), (.05, .012, .035), bev=.003); kutu(K, 'piyano', (.05, .486, .012), (.05, .009, .035), bev=.003); dugme((.05, .482, -.045), .017, .016, (pi / 2, 0, 0), 'krom', 'plastik'); kolcak(.555, -.34, .19, .30, 'deri', 'dikis')
# sol taraf: hava ızgarası, far düğmesi
izgara((.668, .800, .384), .125, .062, (-.02, -.09, 0), cer='krom', dik=2); kutu(K, 'piyano', (.655, .700, .392), (.17, .085, .014), (-.02, -.06, 0), bev=.012, seg=3); panel('far', (.665, .700, .386), .068, .068, (-.02, -.06, 0), arka=None); dugme((.665, .700, .3855), .021, .012, (-.02, -.06, 0), 'krom', 'plastik'); kutu(K, 'krom', (.665, .700, .3715), (.036, .006, .003), bev=.001)
izgara((-.672, .812, .383), .125, .056, (-.02, .09, 0), cer='krom', dik=2); torpido_gozu(.615, .402); diz()
# ---- gösterge: dijital
Mg = yer(.36, .906, .470, .30); dijital(Mg, .262, .112, {'tip': 'iki', 'vurgu': '#e8eaec', 'ibre': '#ff3a2a', 'zemin': '#06080c', 'max': 280, 'dev': 8, 'kir': 6.5, 'cizgi': '#5b86c9'}, cer='krom', pay=.004)
# ---- kapı, koltuk, zemin
kapilar(('ust', 'piyano', 'serit', 'kapi1', 'alt'), 'dikisg', 'cam4', 'hop')
for c in (.36, -.36):
    koltuk(c, 'koltuk2', 'koltuk', 'dikis', ad='petek')
    boru(K, 'kirmizi', [(c - .104, .4602, .255), (c + .104, .4602, .255)], (.0032, .0016), 6)
pedal(False, 'alu', 'mat'); zemin(); kolon(); ayna(); tavan_lambasi(); direkler()
# ---- direksiyon: altı düz, yuvarlak göbek, gümüş çerçeveli yan kollar ve alt V
simit(.172, .0182, .030, 'dikis', birles=(28, 152, 205, 335))
for s in (1, -1):
    dg = [(.050, .034, -.020), (.075, .033, -.020), (.105, .031, -.022), (.135, .029, -.024), (.160, .027, -.026)]; yuzey(D, 'plastik', [[(s * x, a, .010), (s * x, a, -.006), (s * x, a - .003, -.0105), (s * x, (a + b) / 2, -.0125), (s * x, b + .003, -.0105), (s * x, b, -.006), (s * x, b, .010)] for x, a, b in dg], (0, 0, -9))
    boru(D, 'krom', [(s * .080, .034, -.0095), (s * .115, .0325, -.0105), (s * .146, .029, -.0105), (s * .154, .015, -.0105), (s * .146, -.010, -.0110), (s * .120, -.0215, -.0110), (s * .076, -.0255, -.0105)], (.0026, .0022), 8, bas=(0, 0, 1))
    boru(D, 'krom', [(s * .046, -.066, -.0095), (s * .039, -.090, -.0100), (s * .031, -.118, -.0095), (s * .027, -.137, -.0080)], (.0042, .0026), 8, bas=(0, 0, 1))
yuzey(D, 'piyano', [[(-w, y, .004), (-w, y, -.005), (0, y, -.0068), (w, y, -.005), (w, y, .004)] for y, w in ((-.050, .046), (-.075, .042), (-.100, .035), (-.125, .029), (-.146, .029))], (0, 0, -9)); boru(D, 'krom', [(x, -.137, -.0085) for x in (-.027, 0, .027)], (.0030, .0024), 8); etiket(D, 'rr', (0, -.120, -.0088), .036, .0145)
dir_gobek(oval(.077, .070, 2.1, .070, -.004), 'ust', -.013, .021); dir_logo('logo', .0215, -.002); dir_tus('solt', 'sagt', .116, .005, .052, .038, -.0131, .02); kulakcik('plastik', .9)
