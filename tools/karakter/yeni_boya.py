# Pişmiş dokuyu temizler ve oyunun verisini alfaya yazar: blender -b -P tools/karakter/yeni_boya.py -- <çalışma klasörü>
# renk alfası: 1 ten (ten rengi seçimiyle boyanır), 0,25 boyanmaz (göz, kaş, dudak yarı). kabartma alfası: 0,25-0,60 göz aralığı (kırpmada üstten alta kapanma sırası), 0,65-1 saçlı deri yoğunluğu, 0,62 hiçbiri
import bpy, sys, os, json, time, numpy as np
IS = os.path.abspath(sys.argv[sys.argv.index('--') + 1:][0]); T0 = time.time(); J = json.load(open(IS + '/eklem.json')); KADIN = os.environ.get('KISI') == 'kadin'; de = lambda *a: print('%5.1f sn' % (time.time() - T0), *a, flush=True)
def oku(f): im = bpy.data.images.load(f'{IS}/{f}.png'); im.colorspace_settings.name = 'Non-Color'; a = np.empty(len(im.pixels), np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[..., :3].copy()
def ss(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def bul(a, n):  # kutu bulanıklığı
    for _ in range(n): a = (a + np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 5
    return a
def doldur(C, m, dolu, tur=45):  # maske içini çevresinden doldur
    C = C.copy(); bil = dolu & ~m; C[m] = 0; w = bil.astype(np.float32)
    ys, xs = np.nonzero(m)
    if not len(ys): return C
    a, b, c, d = max(ys.min() - 30, 0), ys.max() + 30, max(xs.min() - 30, 0), xs.max() + 30; K, w, mk = C[a:b, c:d].copy(), w[a:b, c:d].copy(), m[a:b, c:d]; K[w == 0] = 0
    for _ in range(tur):
        S = sum(np.roll(K * w[..., None], s, e) for s, e in ((1, 0), (-1, 0), (1, 1), (-1, 1))); W_ = sum(np.roll(w, s, e) for s, e in ((1, 0), (-1, 0), (1, 1), (-1, 1))); y = mk & (W_ > 0); K[y] = S[y] / W_[y][:, None]; w[y] = 1
    C[a:b, c:d] = K; return C
rng = np.random.default_rng(7); lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); ORT = {}
def kaydet(ad, rgb, alfa, boy, kal):
    k = rgb.shape[0] // boy; a = np.dstack([rgb, alfa]).astype(np.float32)
    if k > 1: a = a.reshape(boy, k, boy, k, 4).mean((1, 3))
    im = bpy.data.images.new('c', boy, boy, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(np.clip(a, 0, 1).ravel()); im.filepath_raw = f'{IS}/{ad}.webp'; im.file_format = 'WEBP'; im.save(quality=kal); bpy.data.images.remove(im); return os.path.getsize(f'{IS}/{ad}.webp') // 1024
for ad in ('kafa', 'uzuv'):
    C, N, K = oku(ad + '_renk'), oku(ad + '_normal'), np.load(f'{IS}/{ad}_konum.npy'); x, z, y = K[..., 0], -K[..., 1], K[..., 2]; dolu = K[..., 3] > .5; ax = np.abs(x); ton = C.max(2) - C.min(2); isl = bul(dolu.astype(np.float32), 3) > .02
    v_ = N * 2 - 1; u_ = np.linalg.norm(v_, axis=2); v_[u_ < .6] = (0, 0, 1); v_[..., 2] = np.maximum(v_[..., 2], .25); N = (v_ / np.linalg.norm(v_, axis=2)[..., None] * .5 + .5).astype(np.float32)  # burun deliğinde ışın ıskalayınca yön sıfıra düşüyor, oyunda tek bozuk piksel parlamayla bütün ekranı karartıyordu
    bozuk = N[..., 2] < .66; bozuk = bul(bozuk.astype(np.float32), 2) > .05
    if ad == 'uzuv': N[bozuk] = (.5, .5, 1)
    # atletten bulaşan gri lekeler
    gri = (C[..., 0] - C[..., 2] < .13) & dolu & (C.mean(2) > .25); yer = ((y > 1.497) & (ax < .098) & (z < .03) & (y < 1.60)) if ad == 'kafa' else (y < 1.2); gri &= yer; gri = bul(gri.astype(np.float32), 5) > .04; gri &= yer & dolu; C = doldur(C, gri, dolu); de(ad, 'gri leke pikseli', int(gri.sum()), 'bozuk kabartma', int(bozuk.sum()))
    boya = np.ones(C.shape[:2], np.float32); veri = np.full(C.shape[:2], .62, np.float32)
    if ad == 'kafa':
        on = dolu & (z > .05); gx = np.where(x > 0, x, -x - .001)
        ust = np.interp(gx, [.0165, .020, .025, .029, .033, .037, .041, .045, .048], [1.6905, 1.6932, 1.6962, 1.6982, 1.6988, 1.6983, 1.6965, 1.6938, 1.6905]); alt = np.interp(gx, [.0165, .020, .024, .029, .034, .039, .043, .046, .048], [1.6897, 1.6888, 1.6876, 1.6866, 1.6862, 1.6864, 1.6878, 1.6892, 1.690])
        if KADIN:
            kx = [.0180, .0205, .0235, .027, .031, .035, .039, .043, .047, .0500]; ust = np.interp(gx, kx, [1.6878, 1.6897, 1.6918, 1.6937, 1.6949, 1.6954, 1.6952, 1.6940, 1.6917, 1.6888]); alt = np.interp(gx, kx, [1.6870, 1.6858, 1.6842, 1.6828, 1.6820, 1.6817, 1.6819, 1.6830, 1.6853, 1.6884])
        goz = on & (gx > .0165) & (gx < (.0502 if KADIN else .048)) & (y < ust + .0004) & (y > alt - .0003); veri[goz] = .25 + .35 * np.clip((ust - y) / np.maximum(ust - alt, 1e-4), 0, 1)[goz]
        kas = on & (y > 1.700) & (y < 1.722) & (ax > .010) & (ax < .066) & (C.mean(2) < .44); dud = on & (ax < .031) & (y > (1.603 if KADIN else 1.611)) & (y < (1.627 if KADIN else 1.632)) & (C[..., 0] - C[..., 1] > .19); boya = 1 - .75 * bul(goz.astype(np.float32), 2) - .6 * bul(kas.astype(np.float32), 3) * (1 - goz) - .3 * bul(dud.astype(np.float32), 5); boya = np.clip(boya, .25, 1)
        if KADIN:  # yüz bakımı: pişmiş göz altı gölgesi açılır, kaş yumuşar, dudak ve yanak renklenir, kirpik çizgisi çekilir
            yan_ = np.median(C[on & (ax > .035) & (ax < .055) & (y > 1.648) & (y < 1.660)], 0); lum = C.mean(2, keepdims=True); leke = lambda cx, cy, rx, ry: np.exp(-(((ax - cx) / rx) ** 2 + ((y - cy) / ry) ** 2) ** 1.6) * on * ~goz
            ga = np.clip(leke(.034, 1.6735, .026, .0125) + .8 * leke(.017, 1.683, .009, .012), 0, 1) * (y < alt - .0006 + 9 * (gx < .0165)); hed = np.maximum(lum, yan_.mean() * .99) * (yan_ / yan_.mean()); C = C + (hed - C) * (.78 * bul(ga.astype(np.float32), 6))[..., None]
            kapak = leke(.036, 1.7000, .022, .0062) * (y > ust + .0008); hk = np.maximum(lum, yan_.mean() * .88) * (yan_ / yan_.mean()); C = C + (hk - C) * (.55 * kapak)[..., None]
            km = bul(kas.astype(np.float32), 2) * ~goz; kr = np.array([.33, .235, .185]); C = C + ((C * .52 + kr * .48) - C) * km[..., None]; ince = km * np.clip((1.7075 + np.interp(ax, [.012, .03, .048, .066], [.0022, .0045, .0068, -.001]) - y) / .0016, 0, 1); C = C + (yan_ * .97 - C) * (.55 * ince)[..., None]
            du = np.clip(1 - ((ax / .0305) ** 2.2), 0, 1); ust_d = np.interp(ax, [0, .004, .009, .016, .024, .031], [1.6225, 1.6235, 1.6246, 1.6230, 1.6203, 1.6168]); alt_d = np.interp(ax, [0, .008, .016, .024, .031], [1.6045, 1.6050, 1.6073, 1.6119, 1.6165]); dm = on * ss(-.0012, .0010, ust_d - y) * ss(-.0016, .0012, y - alt_d) * (ax < .0315); dm = bul(dm.astype(np.float32), 3); dr = np.array([.74, .40, .385]) * (.55 + .75 * lum / max(1e-3, float(np.median(lum[(dm > .9)])))) * .80; C = C + (dr - C) * (.36 * dm)[..., None]
            al = np.exp(-(((ax - .050) / .021) ** 2 + ((y - (1.652 + (ax - .05) * .45)) / .014) ** 2)) * dolu * (z > .02); C = C * (1 + al[..., None] * np.array([.022, -.034, -.028]))
            kx2 = np.where(gx > .046, ust + (gx - .046) * .28, ust); ciz = np.exp(-((y - (kx2 + .0003)) / (.00055 + .0005 * np.clip((gx - .024) / .026, 0, 1))) ** 2) * on * (gx > .0195) * (gx < .0535) * np.clip((.0535 - gx) / .003, 0, 1); C = C * (1 - .80 * ciz[..., None]) + np.array([.055, .038, .034]) * .80 * ciz[..., None]
            tel = (rng.random(4096) > .30)[(np.clip((gx - .016) / .042, 0, 1) * 150).astype(int)]; faz = np.abs(((gx - .016) / .042 * 75 + (y - kx2) * 260 * (gx - .032) / .02) % 1 - .5) * 2; uz_k = .0016 + .0026 * np.clip((gx - .022) / .026, 0, 1); kir = (faz < .42) * np.clip(1 - (y - kx2) / uz_k, 0, 1) * (y > kx2) * on * (gx > .021) * (gx < .0530); kir = bul(kir.astype(np.float32), 1); C = C * (1 - .62 * kir[..., None]) + np.array([.06, .04, .035]) * .62 * kir[..., None]
            C = np.clip(C, 0, 1).astype(np.float32); boya = np.minimum(boya, 1 - .5 * np.clip(ciz + kir, 0, 1) - .22 * dm); de('yüz bakımı', yan_.round(3))
        # saçlı deri: alın çizgisi, şakak, favori, kulak arkası, ense
        cz = np.interp(ax, [0, .02, .04, .055, .068, .08], [1.766, 1.766, 1.761, 1.752, 1.736, 1.712] if KADIN else [1.768, 1.768, 1.764, 1.757, 1.742, 1.72]); alin = ss(-.004, .006, y - cz - np.maximum(0, .06 - z) * -.0); yanc = np.interp(z, [-.11, -.075, -.045, -.03, -.012, .012, .030, .045, .060], [1.585, 1.588, 1.612, 1.652, 1.70, 1.668, 1.690, 1.735, 1.762]); yan = ss(-.005, .007, y - yanc); sac = np.where(z > .055, alin, np.where(z > .03, np.minimum(1, np.maximum(alin * (z > .045), yan)), yan)); kulak = ((ax > .0800) & (y < 1.7000) & (z > -.057) & (z < .0105)) if KADIN else (ax > .0835) & (y < 1.703) & (z > -.050) & (z < .014); sac = bul(np.where(dolu & ~kulak, sac, 0).astype(np.float32), 6)
        gur = bul(rng.random(C.shape[:2]).astype(np.float32), 1); sac = np.clip(sac * (.75 + 1.1 * (gur - .4)), 0, 1); sac[~dolu] = 0; s_ = (sac > .03) & ~goz; veri[s_] = .65 + .35 * sac[s_]
        ten_ = dolu & (y > 1.72) & (z > .03) & (y < 1.76)
    else:
        # el pembe, kol sarı boyanmıştı: renk tonu kolunkine çekilir (parmak kızarıklığı biraz kalır), elin parlaklığı bilekten geçerek eşitlenir
        kol = dolu & (y > (.98 if KADIN else 1.05)) & (y < (1.25 if KADIN else 1.30)); L_ = C.mean(2, keepdims=True); T_ = np.median(C[kol], 0); T_ = T_ / T_.mean(); C = np.where(dolu[..., None], L_ * (T_ + .35 * (C / np.maximum(L_, 1e-3) - T_)), C); Lk = float(np.median(C[kol].mean(1)))
        for k_ in 'lr':
            e_, d_ = np.array(J['hand_' + k_]), np.array(J['lowerarm_' + k_]); d_ = (e_ - d_) / np.linalg.norm(e_ - d_); sv = (x - e_[0]) * d_[0] + (y - e_[1]) * d_[1] + (z - e_[2]) * d_[2]; el_ = dolu & (x * e_[0] > 0) & (y > .6); w_ = ss(-.06, .03, sv) * el_; Le = float(np.median(C[el_ & (sv > .03)].mean(1))); C = C * (1 + (min(1.3, Lk / Le) - 1) * .7 * w_[..., None]).astype(np.float32)
        C = np.clip(C, 0, 1).astype(np.float32); de('el/kol parlaklığı', round(Le, 3), round(Lk, 3))
        for k_, sg in (('l', 1), ('r', -1)):  # tırnaklar: parmak ucunun sırtında
            for p in ('thumb', 'index', 'middle', 'ring', 'pinky'):
                u, a = np.array(J[f'{p}_04_leaf_{k_}']), np.array(J[f'{p}_03_{k_}']); d = (u - a) / np.linalg.norm(u - a); I_ = np.nonzero(dolu & (np.abs(x - u[0]) < .024) & (np.abs(y - u[1]) < .024) & (np.abs(z - u[2]) < .024)); q = np.stack([x[I_], y[I_], z[I_]], -1) - u; bo = q @ d; yk = np.linalg.norm(q, axis=-1) < .024; CI = C[I_]
                if p == 'thumb': sirt = np.cross(d, [0, 0, 1.]); sirt = np.array([.62 * sg, .25, .75])
                else: sirt = np.array([sg, 0, 0.])
                sirt = sirt - d * (sirt @ d); sirt /= np.linalg.norm(sirt); en = np.cross(d, sirt); h, w = q @ sirt, q @ en; gen = {'thumb': .0066, 'index': .0052, 'middle': .0054, 'ring': .0051, 'pinky': .0043}[p]; bas_, son_ = -.0135, -.0012; r = np.maximum(np.abs(w) / gen, np.abs(bo - (bas_ + son_) / 2) / ((son_ - bas_) / 2)); r = (np.abs(w / gen) ** 3 + np.abs((bo - (bas_ + son_) / 2) / ((son_ - bas_) / 2)) ** 3) ** (1 / 3); m = yk & (h > 0); ic = ss(1.0, .86, r) * m; ken = ss(1.22, 1.02, r) * ss(.84, .98, r) * m; ucu = ss(-.0034, -.0024, bo) * ic; ay = ss(.0035, .0015, np.sqrt((w / 1.2) ** 2 + (bo - bas_) ** 2)) * ic
                T_ = np.array([.86, .66, .60]); CI = CI * (1 - .55 * ic[..., None]) + T_ * .55 * ic[..., None]; CI = CI * (1 - ken[..., None] * np.array([.34, .42, .42]) * (.45 if KADIN else 1)); CI = CI * (1 - .5 * ucu[..., None]) + np.array([.93, .87, .82]) * .5 * ucu[..., None]; C[I_] = CI * (1 - .3 * ay[..., None]) + np.array([.93, .80, .76]) * .3 * ay[..., None]; boya[I_] = np.minimum(boya[I_], 1 - .45 * ic)
        ten_ = kol
    ORT[ad] = lin(np.median(C[ten_], 0)).tolist(); C = doldur(C, isl & ~dolu, dolu, 14); veri = np.where(dolu, veri, .62)
    for b_, ek in ((2048 if ad == 'kafa' else 1024, ''), (1024 if ad == 'kafa' else 512, '_m')): print('  ', ad + ek, b_, 'renk', kaydet(f'{ad}_renk{ek}', C, boya, b_, 82), 'KB kabartma', kaydet(f'{ad}_kabart{ek}', N, veri, b_, 80), 'KB')
    im = bpy.data.images.new('g', C.shape[1], C.shape[0]); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([C, np.ones(C.shape[:2], np.float32)]).astype(np.float32).ravel()); im.filepath_raw = f'{IS}/{ad}_renk2.png'; im.file_format = 'PNG'; im.save(); V = np.dstack([veri] * 3 + [np.ones(C.shape[:2], np.float32)]).astype(np.float32); im.pixels.foreach_set(V.ravel()); im.filepath_raw = f'{IS}/{ad}_veri.png'; im.save()
json.dump(ORT, open(IS + '/ten.json', 'w')); de('ten ortalaması (doğrusal)', {k: np.round(v, 3).tolist() for k, v in ORT.items()}, 'BITTI')
