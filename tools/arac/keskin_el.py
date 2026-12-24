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
    # kaputtaki ezik yıldız yerine küçük yuvarlak arma
    t = np.linspace(0, 2 * np.pi, 25)[:-1]; c = lambda r: [(r * np.cos(a), 2.212 + .91 * r * np.sin(a)) for a in t]; y_ = [(r * np.cos(a), 2.212 + .91 * r * np.sin(a)) for i in range(3) for r, a in ((.0185, -np.pi / 2 + i * 2 * np.pi / 3), (.0042, -np.pi / 6 + i * 2 * np.pi / 3))]
    L += [('yuzey', 0, 0, lambda p, n: (np.abs(X(p)) < .06) & (Z(p) > 2.08) & (Z(p) < 2.29) & (Y(p) > .74) & (n[:, 1] > .5), 'boya'), ('amblem', (0, 2), [('#d3d7da', c(.024)), ('#0c0d0f', c(.0205)), ('#d3d7da', y_)], lambda p: (Y(p) > .72) & (np.abs(X(p)) < .06), 0)]
    return SIL + L
def sis(x0, y0, r, sec): t = np.linspace(0, 2 * np.pi, 25)[:-1]; return [('amblem', (0, 1), [(k, [(s * x0 + r * q * np.cos(a), y0 + r * q * np.sin(a)) for a in t]) for k, q in (('#15171a', 1), ('#b9c0c7', .86), ('#2a2e33', .72), ('#8f979f', .5), ('#eef2f5', .26))], lambda p, s=s: sec(p) & (X(p) * s > .5), 0) for s in (1, -1)]  # yuvarlak sis farı: dokuda düz beyaz lekeydi
def corolla(): return sis(.83, .356, .036, lambda p: Z(p) > 1.5)
def aslan(x0, y0, w, h, yon, sec):
    # Peugeot kalkanı ve sola bakan aslan başı. yon: ekranın solu +x mi (arkadan) -x mi
    P_ = lambda q, k=1.: [(x0 - yon * w * a * k, y0 + h * b * k) for a, b in q]; K = [(-.86, .92), (0, 1), (.86, .92), (.9, .2), (.72, -.4), (.35, -.85), (0, -1.02), (-.35, -.85), (-.72, -.4), (-.9, .2)]
    B = [(-.34, .60), (.05, .72), (.45, .60), (.64, .25), (.56, -.15), (.30, -.55), (.02, -.78), (-.06, -.50), (.10, -.30), (-.12, -.22), (-.38, -.30), (-.50, -.12), (-.38, .0), (-.58, .10), (-.50, .24), (-.22, .34), (-.42, .44)]
    return [('amblem', (0, 1), [('#d3d7da', P_(K)), ('#0c0d0f', P_(K, .87)), ('#d3d7da', P_(B)), ('#0c0d0f', P_([(.0, .52), (.36, .34), (.42, .20), (.02, .40)])), ('#0c0d0f', P_([(.04, .18), (.38, .0), (.36, -.12), (.04, .06)])), ('#0c0d0f', P_([(-.28, .20), (-.08, .24), (-.12, .13)]))], sec, 0)]
def p408(): return aslan(-.002, .679, .072, .078, 1, lambda p: (Z(p) > 1.7) & (np.abs(X(p)) < .12)) + aslan(0, 1.004, .040, .047, -1, lambda p: (Z(p) < -1.7) & (np.abs(X(p)) < .1))
def toyota(y0, w, h, zemin='boya'):
    # Toyota arması: üç elips halka
    t = np.linspace(0, 2 * np.pi, 33)[:-1]; el = lambda y, a, b: [(w * a * np.cos(q), y0 + h * (y + b * np.sin(q))) for q in t]; halka = lambda y, a, b, c, e: (lambda o, i: ('#d5d8db', o + o[:1] + i[:1] + i[:0:-1] + i[:1]))(el(y, a, b), el(y, c, e))
    return [(zemin, el(0, 1, 1)), halka(0, 1, 1, .88, .83), halka(-.02, .32, .86, .2, .73), halka(.42, .64, .42, .52, .26)]
def hilux():
    # ızgara: üstte ve altta düz yatay çıtalı iki göz, arada kendi koyu bandı (dokuda yırtık yırtıktı); altında plakalık ve arkasındaki yassı ağız
    r = lambda p: (Z(p) > 2.2) & (np.abs(X(p)) < .62); d = lambda c, *q: ('renk', (0, 1), [(-x, y) for x, y in q] + [(x, y) for x, y in q[::-1]], r, c); ust = lambda y: .455 + (1.115 - y) * .42; alt = lambda y: .462 + (y - .782) * .76
    L = [d('#2b2d30', (.475, 1.125), (.565, .9), (.47, .775)), d('#0a0b0c', (ust(1.115), 1.115), (ust(.985), .985)), d('#0a0b0c', (alt(.865), .865), (alt(.782), .782))]
    L += [d('#3c4045', (k(y) - .012, y + .0045), (k(y) - .012, y - .0045)) for k, Y_ in ((ust, (1.09, 1.063, 1.036, 1.009)), (alt, (.845, .822, .8))) for y in Y_]
    return L + [('amblem', (0, 1), toyota(1.055, .092, .068, '#0a0b0c'), lambda p: r(p) & (np.abs(X(p)) < .12), 0), ('boya', (0, 1), [(-.47, .66), (.47, .66), (.47, .5), (-.47, .5)], r, 0), d('#0d0e10', (.4, .632), (.355, .572)), d('#1b1d1f', (.292, .648), (.292, .528))]
def proace():
    # sürgülü kapı rayı: dokuda parça parça, tek düz oluk
    L = []
    for s in (1, -1): r = lambda p, s=s: X(p) * s > .6; L += [('boya', (2, 1), [(-1.95, 1.03), (-1.17, 1.03), (-1.17, 1.115), (-1.95, 1.115)], r, 0), ('renk', (2, 1), [(-1.86, 1.066), (-1.178, 1.069), (-1.178, 1.088), (-1.86, 1.085)], r, '#101112')]
    # arka kapıda yarım kalmış arma ve harfler silinir, Toyota arması çizilir (üç elips halka)
    r = lambda p: Z(p) < -1.9
    arma = toyota(.972, .062, .042); on = lambda p: (Z(p) > 1.3) & (np.abs(X(p)) < .15); don = [(c, [(x, .965 + (y - .972) * .8) for x, y in q]) for c, q in arma]  # ön kaput yatık: arma dikine basık
    return L + [('boya', (0, 1), [(-.7, .92), (.1, .92), (.1, 1.012), (-.7, 1.012)], r, 0), ('amblem', (0, 1), arma, r, 0), ('boya', (0, 1), [(-.1, .925), (.1, .925), (.1, .99), (-.1, .99)], on, 0), ('amblem', (0, 1), don, on, 0),
        ('tasi', 0, 0, lambda p: (Y(p) < .31) & (Z(p) < -1.93) & (np.abs(X(p)) < .8), lambda q: np.stack([q[:, 0], q[:, 1], np.full(len(q), -1.93)], -1)), ('tasi', 0, 0, lambda p: (Y(p) < .25 + (-1.3 - Z(p)) * .17) & (Z(p) < -1.3) & (np.abs(X(p)) < .7), lambda q: np.stack([q[:, 0], .25 + (-1.3 - q[:, 2]) * .17, q[:, 2]], -1))]  # taban sacı tamponun altından sarkıyordu
def golf():
    # ön ve arka amblem dokuda okunmuyordu
    return vw(*GOLF_AMB, lambda p: (Z(p) > 1.7) & (np.abs(X(p)) < .12)) + vw(0, .902, .06, lambda p: (Z(p) < -1.7) & (np.abs(X(p)) < .12)) + [
        # bagaj kapağının altındaki aralık modelde yırtık yırtıktı: tek düz çizgi, arkası kapalı. Tamponun üstü boya kalır
        ('renk', (0, 1), [(-.56, .650), (.56, .650), (.56, .659), (-.56, .659)], lambda p: Z(p) < -1.7, '#0b0c0e'), ('yuzey', 0, 0, lambda p, n: (Z(p) < -1.9) & (Y(p) > .61) & (Y(p) < .7) & (n[:, 1] > .6), 'boya'), ('yuzey', 0, 0, lambda p, n: (Z(p) > -2.071 + .165 * X(p) ** 2) & (Z(p) < -1.9) & (Y(p) > .645) & (Y(p) < .665) & (np.abs(X(p)) < .56), '#0b0c0e'), ('levha', 0, [(-.52, .64, -2.0), (.52, .64, -2.0), (.52, .69, -2.0), (-.52, .69, -2.0)], 0, '#0b0c0e')]
def vw(x0, y0, R_, r):
    # çember, V ve W (yarıçap 1 birimlik çizim)
    t = np.linspace(0, 2 * np.pi, 33)[:-1]; c = lambda k: [(x0 + R_ * k * np.cos(a), y0 + R_ * k * np.sin(a)) for a in t]; P_ = lambda *q: [(x0 + R_ * a, y0 + R_ * b) for a, b in q]
    L = [('#d9dcdf', c(1.)), ('#101214', c(.88))]
    for q in (((-.40, .78), (-.22, .85), (0, .30), (.22, .85), (.40, .78), (.10, .06), (-.10, .06)), ((-.80, .36), (-.63, .59), (-.33, -.30), (-.10, -.04), (.10, -.04), (.33, -.30), (.63, .59), (.80, .36), (.42, -.77), (.28, -.83), (0, -.32), (-.28, -.83), (-.42, -.77))): L.append(('#d9dcdf', P_(*q)))
    return [('amblem', (0, 1), L, r, 0)]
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
    # SPRINTER yazısının altındaki boyalı levha silinir, yalnız harfler kalır (yazının çevresinde kutu görünüyordu)
    def levha(p, e):
        c = p.mean(1); k = (X(c) > .52) & (X(c) < .79) & (np.abs(Y(c) - 1.13) < .017) & (Z(c) < -3); q = p[k & (e > 0)].reshape(-1, 3); d = np.linalg.lstsq(np.c_[q[:, :2], np.ones(len(q))], q[:, 2], rcond=None)[0]
        return k & (e == 0) & (np.abs(Z(p) - (X(p) * d[0] + Y(p) * d[1] + d[2])).max(1) < .001)
    return [('sil', 0, 0, levha, 0)] + yancam() + sis(.858, .632, .037, lambda p: Z(p) > 2.4)
def yancam():
    # yan camların alt yarısı aktarımda siyaha düşmüştü (sınır üçgen üçgen): üç cam da düz ve yuvarlak köşeli tamamlanır
    C = [[(.888, 1.85), (.845, 1.68), (.80, 1.52), (.77, 1.475), (.72, 1.455), (-.32, 1.452), (-.367, 1.47), (-.385, 1.51), (-.385, 1.85)], [(-.472, 1.85), (-.472, 1.51), (-.49, 1.47), (-.535, 1.452), (-1.765, 1.455), (-1.811, 1.473), (-1.829, 1.51), (-1.829, 1.85)], [(-1.912, 1.85), (-1.915, 1.51), (-1.935, 1.473), (-1.98, 1.456), (-2.935, 1.47), (-2.988, 1.49), (-3.008, 1.54), (-3.003, 1.85)]]
    return [('cam', (2, 1), c, lambda p, s=s: X(p) * s > .9, 2 if s > 0 else 3) for s in (1, -1) for c in C]
def m3():
    # spoyler: altı tamamen siyah (sağında boya kalmıştı), altındaki bagaj sacı boya
    S = lambda p, n: (np.abs(X(p)) < .6) & (Z(p) < -2.) & (Y(p) > .935); L = [('yuzey', 0, 0, lambda p, n: S(p, n) & (n[:, 1] > .5) & (Y(p) < .9625) & (Z(p) < -2.14) & (np.abs(X(p)) < .48), 'boya'), ('yuzey', 0, 0, lambda p, n: S(p, n) & ((n[:, 1] < -.2) & (Y(p) > .944) | (n[:, 2] < -.5) & (Y(p) > .972)), '#08090a')]
    # yuvarlak BMW amblemi (önde yatık) ve M3 yazısı: dokuda köşeli birer lekeydi
    t = np.linspace(0, 2 * np.pi, 41)[:-1]
    for y0, k, on in ((.888, 1., -1), (.678, .72, 1)):
        c = lambda r: [(r * np.cos(a), y0 + r * k * np.sin(a)) for a in t]; ce = lambda a0: [(0, y0)] + [(.0222 * np.cos(a), y0 + .0222 * k * np.sin(a)) for a in np.radians(np.linspace(a0, a0 + 90, 11))]
        L.append(('amblem', (0, 1), [('#d3d7da', c(.0385)), ('#0c0d0f', c(.0362)), ('#d3d7da', c(.0240)), ('#eef1f4', c(.0222))] + [('#1c69d4', ce(a)) for a in ((0, 180) if on < 0 else (90, 270))], lambda p, on=on: (Z(p) * on > 1.8) & (np.abs(X(p)) < .1), 0))
    x0, yb, h = -.222, .832, .027; e = .24; P_ = lambda x, w, q: [(x0 - (x + w * a + e * h * b), yb + h * b) for a, b in q]; dik = [(0, 0), (1, 0), (1, 1), (0, 1)]
    M = [(0, 0), (.24, 0), (.24, .6), (.42, .12), (.58, .12), (.76, .6), (.76, 0), (1, 0), (1, 1), (.74, 1), (.5, .42), (.26, 1), (0, 1)]; U = [(0, 0), (.88, 0), (1, .1), (1, .43), (.9, .5), (1, .57), (1, .9), (.88, 1), (0, 1), (0, .8), (.68, .8), (.68, .6), (.2, .6), (.2, .4), (.68, .4), (.68, .2), (0, .2)]
    L.append(('amblem', (0, 1), [('boya', [(-.2, yb - .004), (-.2, yb + h + .004), (x0 - .103, yb + h + .004), (x0 - .103, yb - .004)])] + [(r, P_(i * .0085, .0085, dik)) for i, r in enumerate(('#4aa3df', '#1d3f8f', '#d3202c'))] + [('#d9dcdf', P_(.0285, .036, M)), ('#d9dcdf', P_(.068, .024, U))], lambda p: (Z(p) < -1.9) & (Y(p) > .8), 0))
    L.append(('yuzey', 0, 0, lambda p, n: (Y(p) < .15) & (Z(p) > 1.7), '#111214'))  # ön dudağın altında boya lekeleri
    # böbrek çerçeveleri: köşeler iki kez kırpılıp yuvarlanır
    B = np.array([(.045, .625), (.07, .64), (.30, .642), (.335, .622), (.312, .53), (.25, .478), (.10, .478), (.055, .52)])
    for _ in range(2): B = np.stack([.78 * B + .22 * np.roll(B, -1, 0), .22 * B + .78 * np.roll(B, -1, 0)], 1).reshape(-1, 2)
    for sg in (1, -1): b = B * (sg, 1); L.append(('halka', (.02, .055), b[::-1] if sg > 0 else b, lambda p, sg=sg: (Z(p) > 1.95) & (X(p) * sg > .015) & (X(p) * sg < .38) & (Y(p) > .44) & (Y(p) < .69), '#0d0e10'))
    return L
EL = {'hilux': hilux, 'm3': m3, 'corolla': corolla, 'p408': p408, 'sprinter': sprinter, 'cla': cla, 'proace': proace, 'golf': golf, 'p911': p911, 'navi': navi, 'xc90': xc90}
# kapı kolları: ad -> [(z, y, krom mu)], sol yanın ortası (sağ aynası); krom yazılmazsa modeldeki renge bakılır
KOL = {'cla': [(-.027, .884, True), (-1.02, .905, True)], 'egea': [(.01, .885), (-.99, .915)], 'corolla': [(0, .885), (-.95, .915)], 'clio': [(-.11, .795)], 'p408': [(-.02, .875), (-.91, .915)], 'sprinter': [(1.37, 1.24)], 'hilux': [(.26, 1.2), (-.59, 1.24)], 'm3': [(-.39, .79)], 'p911': [(-.42, .74)], 'navi': [(.1, 1.01), (-.99, 1.04)], 'golf': [(-.16, .88), (-1.1, .915)], 'xc90': [(.05, 1.12), (-1.05, 1.145)], 'proace': [(-.01, 1.), (-.41, 1.01)]}
# yakıt kapağı çizgisi (modelde yarım ya da hiç yok): ad -> [(yan: +1 sol, -1 sağ; orta z, orta y, en, boy, köşe yarıçapı)]
YAKIT = {'navi': [(1, -1.963, .945, .156, .156, .077), (-1, -1.963, .945, .156, .156, 0)], 'xc90': [(-1, -1.6, 1.03, .19, .17, .035)]}
# CLA'nın gerçek ucu (kullanıcının fotoğrafından ölçüldü): üstü içe, altı dışa kaçık yassı altıgen
CLA_EGZ = [(.1625, -.017), (.116, .042), (-.136, .042), (-.163, .019), (-.056, -.042), (.150, -.031)]
# egzoz uçları: ad -> [(orta x, orta y, yarı en, yarı boy, köşe yarıçapı (0: elips) ya da çokgen, [yalnız bu yan: 1 sol, -1 sağ])]
EGZ = {'m3': [(.241, .231, .0605, .0605, 0), (.353, .2295, .0605, .061, 0)], 'golf': [(.449, .3125, .0625, .056, 0), (.592, .3135, .0625, .056, 0)], 'p911': [(.475, .2695, .117, .066, 0)], 'cla': [(.501, .362, .1655, .051, CLA_EGZ)], 'clio': [(.402, .2935, .056, .051, 0, 1)], 'navi': [(.513, .262, .046, .046, 0, -1)]}
# kabartması gürültüden ibaret olan düz yerler: ad -> seç(3B nokta)
DUZ = {'sprinter': lambda p: (Z(p) < -2.4) & (X(p) < .8) & (Y(p) > .98) & (Y(p) < 1.43), 'hilux': lambda p: (Z(p) > 2.2) & ((np.abs(X(p)) < .565) & (Y(p) > .775) & (Y(p) < 1.125) | (np.abs(X(p)) < .47) & (Y(p) > .5) & (Y(p) < .66))}
# dokudaki deseni kesimden önce silinen yerler: ad -> [(seç(3B nokta), '#renk' ya da 'boya')]
HIZ = lambda p: (Z(p) > 2.2) & (np.abs(X(p)) < np.where(Y(p) > .9, .565 - (Y(p) - .9) * .4, .47 + (Y(p) - .775) * .76)) & (Y(p) > .775) & (Y(p) < 1.125)
SADE = {'hilux': [(HIZ, '#2b2d30'), (lambda p: (Z(p) > 2.2) & (np.abs(X(p)) < .47) & (Y(p) > .5) & (Y(p) < .66), 'boya')]}
# aralık sanılan kıvrımlar (kesik kesik görünür): ad -> seç(çizginin 3B noktaları)
CIZGISIZ = {'golf': lambda p: (Z(p) < -1.6) & (Y(p) < .47)}
