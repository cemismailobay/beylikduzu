# yap.kasa'nın aynısı, ek yeri çizgileri düzgün: yumuşak bölme ek yerini yüzey içinde kıvırıyordu, kapı açılınca kenar testere görünüyordu.
# Aynı kafes bir de ek yerleri kırık sayılarak bölünür (düzgün eğri verir); ek yeri noktaları yüzeyin İÇİNDE o eğriye kayar, kayma komşulara yayılır. Yüzey biçimi değişmez.
import functools, numpy as np, yap; from collections import defaultdict; from kasa import *; from yap import birim, MZ
def dikisler(Q): return {e for e, f in yap.kenarlar(Q).items() if len(f) == 2 and Q[f[0]][0] != Q[f[1]][0] and MZ(Q[f[0]][0]) == MZ(Q[f[1]][0]) == 'govde'}
@functools.lru_cache(1)
def kasa(kose=55, tur=60):
    P, Q, no = yap.ayna(V, F); ek = [(no[a, s], no[b, s]) for z in KESKIN for a, b in zip(z.split(), z.split()[1:]) for s in (1, -1)]; S = yap.keskinler(P, Q, 24, [(min(e), max(e)) for e in ek], [(min(e), max(e)) for z in DUZ for a, b in zip(z.split(), z.split()[1:]) for s in (1, -1) for e in [(no[a, s], no[b, s])]]); yum = [no[k, s] for ad, *_ in KEMER.values() for k in ad[1:-1] for s in (1, -1)] + [no[k, s] for k in YUM for s in (1, -1)]
    D = dikisler(Q) - S; K = defaultdict(list)
    for a, b in D | S: K[a].append(b); K[b].append(a)
    don = [i for i in {i for e in D for i in e} if len(K[i]) == 2 and birim(P[K[i][0]] - P[i]) @ birim(P[i] - P[K[i][1]]) > np.cos(np.radians(kose))]  # yuvarlak dönen ek yeri noktaları
    A, QA, SA = yap.yumusat(P, Q, S, yum=yum); B, *_ = yap.yumusat(P, Q, S | D, yum=yum + don)
    E = yap.kenarlar(QA); n = np.zeros_like(A)
    for _, q in QA: n[q] += np.cross(A[q[2]] - A[q[0]], A[q[3]] - A[q[1]])
    n = birim(n)
    KB = defaultdict(list); kos = set(yap.kose(P, S | D)) - set(don)
    for u, v in dikisler(QA): KB[u].append(v); KB[v].append(u)
    for _ in range(4): B = B + np.array([(B[KB[i]].mean(0) - B[i]) * .5 if len(KB.get(i, ())) == 2 and i not in kos else [0, 0, 0] for i in range(len(B))])  # küçük kırıkları yedir (~1 mm)
    sabit = {i for e in SA for i in e} | {i for e, f in E.items() if len(f) == 1 for i in e}; dk = sorted({i for e in dikisler(QA) for i in e} - sabit); d = np.zeros_like(A); d[dk] = B[dk] - A[dk]; d[dk] -= (d[dk] * n[dk]).sum(1, keepdims=True) * n[dk]
    a, b = np.array(list(E)).T; der = np.bincount(np.r_[a, b], minlength=len(A))[:, None]; tut = np.array(sorted(sabit | set(dk))); hedef = d[tut].copy()
    for _ in range(tur): t = np.zeros_like(d); np.add.at(t, a, d[b]); np.add.at(t, b, d[a]); d = t / np.maximum(der, 1) * .97; d[tut] = hedef
    d -= (d * n).sum(1, keepdims=True) * n; print('ek yeri kayması mm', round(float(np.linalg.norm(d[dk], axis=1).max() * 1000), 1), A[dk][np.linalg.norm(d[dk], axis=1).argsort()[-6:]].round(2).tolist()); P, Q, S = A + d, QA, SA
    # buradan sonrası yap.kasa ile aynı: çamurluk ağzı tam daire, ek yeri listesi
    sinir = sorted({i for e, f in E.items() if len(f) == 1 for i in e})
    for on_, (_, z, y, r) in KEMER.items(): k = [i for i in sinir if P[i][2] * on_ > 0 and abs(P[i][0]) > .8 and P[i][1] > .13 and abs(np.hypot(P[i][2] - z, P[i][1] - y) - r) < .045]; h = P[k][:, [2, 1]] - [z, y]; P[np.ix_(k, [2, 1])] = [z, y] + birim(h) * r
    derz = []
    for e in dikisler(Q): f, g = sorted(E[e], key=lambda i: Q[i][0]); derz.append((P[e[0]], P[e[1]], Q[f][0], Q[g][0]))
    R = yap.ucgenle(P, Q, S); T = R[1]; nt = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); k = (nt * R[2].mean(1)).sum(1) < 0; print('ters üçgen', int(k.sum()), [(m, *t.mean(0).round(2)) for m, t in zip(R[0][k], T[k])]) if k.any() else 0; return (*R, derz)
