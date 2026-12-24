# keskin.py için el işi kesimler: ad -> [(tur, eks, çokgen, sec, hedef)]. eks: izdüşüm eksenleri (0 x, 1 y, 2 z); sec(noktalar (..., 3)) hangi yüzeyler. Sıra önemlidir, sonraki öncekinin üstüne yazar.
# tur 'camsil': hedef camın eski kenarını sil (0 ön, 1 arka, 2 sol yan, 3 sağ yan), 'cam': çokgenin içi o cam olur, 'renk': '#rrggbb', 'boya': araba rengi
import numpy as np
X, Y, Z = (lambda p: p[..., 0]), (lambda p: p[..., 1]), (lambda p: p[..., 2])
def cla():
    yan = lambda *p: [((980 - a) / 400, .729 + (310 - b) / 400) for a, b in p]
    S = lambda s, k=.35: (lambda p: X(p) * s > .4); SIL = [('camsil', 0, 0, 0, i) for i in range(4)]; L = [('cam', (0, 1), [(-.562, 1.112), (.562, 1.112), (.505, 1.412), (-.505, 1.412)], lambda p: (Z(p) < -.55) & (Z(p) > -1.85) & (Y(p) > 1.1), 1), ('cam', (0, 1), [(-.715, 1.008), (.715, 1.008), (.52, 1.412), (-.52, 1.412)], lambda p: (Z(p) > .1) & (Z(p) < 1.13), 0)]
    CER = yan((690, 212), (722, 162), (828, 103), (940, 68), (1060, 61), (1250, 75), (1352, 99), (1427, 137), (1492, 188))
    for s in (1, -1):
        L += [('boya', (2, 1), [(-1.36, .985), (.75, .985), (.75, 1.06), (-1.36, 1.06)], S(s), 0), ('renk', (2, 1), CER, S(s), '#0b0c0e'), ('renk', (2, 1), [(-1.285, 1.019), (.70, 1.019), (.70, 1.033), (-1.285, 1.033)], S(s), '#c9cdd1')]
        for q in (((736, 184), (738, 160), (830, 106), (940, 72), (1062, 65), (1038, 186)), ((1118, 66), (1250, 80), (1350, 105), (1342, 182), (1108, 184)), ((1356, 107), (1420, 140), (1478, 183), (1347, 182))): L.append(('cam', (2, 1), yan(*q), S(s), 2 if s > 0 else 3))
    return SIL + L
def proace():
    # sürgülü kapı rayı: dokuda parça parça, tek düz oluk
    L = []
    for s in (1, -1): r = lambda p, s=s: X(p) * s > .6; L += [('boya', (2, 1), [(-1.95, 1.03), (-1.17, 1.03), (-1.17, 1.115), (-1.95, 1.115)], r, 0), ('renk', (2, 1), [(-1.86, 1.066), (-1.178, 1.069), (-1.178, 1.088), (-1.86, 1.085)], r, '#101112')]
    # arka kapıda yarım kalmış arma ve harfler silinir, Toyota arması çizilir (üç elips halka)
    r = lambda p: Z(p) < -1.9; t = np.linspace(0, 2 * np.pi, 33)[:-1]; el = lambda y, a, b: [(.062 * a * np.cos(q), .972 + .042 * (y + b * np.sin(q))) for q in t]; halka = lambda y, a, b, c, e: (lambda o, i: ('#d5d8db', o + o[:1] + i[:1] + i[:0:-1] + i[:1]))(el(y, a, b), el(y, c, e))
    return L + [('boya', (0, 1), [(-.6, .92), (.1, .92), (.1, 1.012), (-.6, 1.012)], r, 0), ('amblem', (0, 1), [('boya', el(0, 1, 1)), halka(0, 1, 1, .88, .83), halka(-.02, .32, .86, .2, .73), halka(.42, .64, .42, .52, .26)], r, 0)]
def golf():
    # ön amblem: dokuda okunmuyordu. Çember, V ve W (yarıçap 1 birimlik çizim)
    x0, y0, R_ = GOLF_AMB; r = lambda p: (Z(p) > 1.7) & (np.abs(X(p)) < .12); t = np.linspace(0, 2 * np.pi, 33)[:-1]; c = lambda k: [(x0 + R_ * k * np.cos(a), y0 + R_ * k * np.sin(a)) for a in t]; P_ = lambda *q: [(x0 + R_ * a, y0 + R_ * b) for a, b in q]
    L = [('#d9dcdf', c(1.)), ('#101214', c(.88))]
    for q in (((-.40, .78), (-.22, .85), (0, .30), (.22, .85), (.40, .78), (.10, .06), (-.10, .06)), ((-.80, .36), (-.63, .59), (-.33, -.30), (-.10, -.04), (.10, -.04), (.33, -.30), (.63, .59), (.80, .36), (.42, -.77), (.28, -.83), (0, -.32), (-.28, -.83), (-.42, -.77))): L.append(('#d9dcdf', P_(*q)))
    # bagaj kapağının altındaki aralık modelde yırtık yırtıktı: tek düz çizgi
    return [('renk', (0, 1), [(-.56, .650), (.56, .650), (.56, .659), (-.56, .659)], lambda p: Z(p) < -1.7, '#0b0c0e'), ('amblem', (0, 1), L, r, 0)]
GOLF_AMB = (0, .652, .069)
def p911():
    # gündüz farı ve kaput arması (kalkan: altın, kırmızı siyah çizgili çeyrekler, ortada siyah at)
    L = []
    for s in (1, -1): r = lambda p, s=s: (X(p) * s > .3) & (Z(p) > 1.2); L += [('renk', (0, 1), [(x * s, y) for x, y in q], r, c) for q, c in (([(.838, .472), (.832, .503), (.775, .522), (.71, .531), (.62, .527), (.52, .511), (.44, .494), (.445, .47)], '#3b4041'), ([(.818, .476), (.46, .471), (.455, .485), (.62, .492), (.816, .496)], '#f2f5f8'))]
    x0, y0, w, h = 0, .602, .027, .026; P_ = lambda *q: [(x0 + w * a, y0 + h * b) for a, b in q]; K = [(-1, .86), (-.5, 1), (0, .92), (.5, 1), (1, .86), (.98, -.1), (.8, -.6), (.42, -.92), (0, -1.08), (-.42, -.92), (-.8, -.6), (-.98, -.1)]
    A = [('#c79a3e', P_(*K)), ('#1a1310', P_(*[(a * .9, b * .9) for a, b in K])), ('#c79a3e', P_(*[(a * .84, b * .84) for a, b in K]))]
    for a, b in ((.02, .74), (-.74, -.02)):  # sağ üst ve sol alt çeyrek: kırmızı siyah kırmızı
        for i, c in enumerate(('#a3161c', '#141414', '#a3161c')): x = (.06 + i * .25) if a > 0 else -.72 + i * .22; A.append((c, P_(*([(x, .06), (x + .2, .06), (x + .2, .76), (x, .76)] if a > 0 else [(x, -.62 + (.3 if i == 0 else .12 if i == 1 else 0)), (x + .18, -.62 + (.14 if i == 0 else 0)), (x + .18, -.06), (x, -.06)]))))
    A += [('#1a1310', P_((-.34, .36), (.34, .36), (.32, -.12), (0, -.44), (-.32, -.12))), ('#d9b45a', P_((-.27, .3), (.27, .3), (.25, -.09), (0, -.34), (-.25, -.09))), ('#141414', P_((-.1, .24), (.08, .26), (.13, .08), (.05, -.02), (.1, -.2), (0, -.26), (-.06, -.06), (-.14, .06)))]
    return L + [('amblem', (0, 1), A, lambda p: (Z(p) > 1.4) & (np.abs(X(p)) < .08), 0)]
def navi(): return [('renk', (0, 1), [(-.262, .786), (.262, .786), (.262, .972), (-.262, .972)], lambda p: Z(p) < -2.2, '#141618')]  # plaka yuvası: iki yanda beyaz blok vardı
def xc90(): return [('boya', (0, 1), [(s * .55, .636), (s * .77, .636), (s * .77, .6615), (s * .55, .6615)], lambda p, s=s: (Z(p) < -1.9) & (X(p) * s > .5), 0) for s in (1, -1)]  # krom çıtanın altındaki çentik
def sprinter():
    # yan camların alt yarısı aktarımda siyaha düşmüştü (sınır üçgen üçgen): üç cam da düz ve yuvarlak köşeli tamamlanır
    C = [[(.888, 1.85), (.845, 1.68), (.80, 1.52), (.77, 1.475), (.72, 1.455), (-.32, 1.452), (-.367, 1.47), (-.385, 1.51), (-.385, 1.85)], [(-.472, 1.85), (-.472, 1.51), (-.49, 1.47), (-.535, 1.452), (-1.765, 1.455), (-1.811, 1.473), (-1.829, 1.51), (-1.829, 1.85)], [(-1.912, 1.85), (-1.915, 1.51), (-1.935, 1.473), (-1.98, 1.456), (-2.935, 1.47), (-2.988, 1.49), (-3.008, 1.54), (-3.003, 1.85)]]
    return [('cam', (2, 1), c, lambda p, s=s: X(p) * s > .9, 2 if s > 0 else 3) for s in (1, -1) for c in C]
EL = {'sprinter': sprinter, 'cla': cla, 'proace': proace, 'golf': golf, 'p911': p911, 'navi': navi, 'xc90': xc90}
# kapı kolları: ad -> [(z, y, krom mu)], sol yanın ortası (sağ aynası); krom yazılmazsa modeldeki renge bakılır
KOL = {'cla': [(-.027, .884, True), (-1.02, .905, True)], 'egea': [(.01, .885), (-.99, .915)], 'corolla': [(0, .885), (-.95, .915)], 'clio': [(-.11, .795)], 'p408': [(-.02, .875), (-.91, .915)], 'sprinter': [(1.37, 1.24)], 'hilux': [(.26, 1.2), (-.59, 1.24)], 'm3': [(-.39, .79)], 'p911': [(-.42, .74)], 'navi': [(.1, 1.01), (-.99, 1.04)], 'golf': [(-.16, .88), (-1.1, .915)], 'xc90': [(.05, 1.12), (-1.05, 1.145)], 'proace': [(-.01, 1.), (-.41, 1.01)]}
# yakıt kapağı çizgisi (modelde yarım ya da hiç yok): ad -> [(yan: +1 sol, -1 sağ; orta z, orta y, en, boy, köşe yarıçapı)]
YAKIT = {'navi': [(1, -1.963, .945, .156, .156, .077), (-1, -1.963, .945, .156, .156, 0)], 'xc90': [(-1, -1.6, 1.03, .19, .17, .035)]}
# egzoz uçları: ad -> [(orta x, orta y, yarı en, yarı boy, köşe yarıçapı (0: elips), [yalnız bu yan: 1 sol, -1 sağ])]
EGZ = {'m3': [(.241, .231, .0605, .0605, 0), (.353, .2295, .0605, .061, 0)], 'golf': [(.449, .3125, .0625, .056, 0), (.592, .3135, .0625, .056, 0)], 'p911': [(.475, .2695, .117, .066, 0)], 'cla': [(.501, .362, .1655, .051, .016)], 'clio': [(.402, .2935, .056, .051, 0, 1)], 'navi': [(.513, .262, .046, .046, 0, -1)]}
# kabartması gürültüden ibaret olan düz yerler: ad -> seç(3B nokta)
DUZ = {'sprinter': lambda p: (Z(p) < -2.4) & (X(p) < .52) & (Y(p) > .98) & (Y(p) < 1.43)}
# aralık sanılan kıvrımlar (kesik kesik görünür): ad -> seç(çizginin 3B noktaları)
CIZGISIZ = {'golf': lambda p: (Z(p) < -1.6) & (Y(p) < .47)}
