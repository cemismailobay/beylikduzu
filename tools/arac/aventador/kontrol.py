# yüzlerin yönü, açık kenarlar ve fotoğraf üstüne tel kafes: python3 kontrol.py <foto klasörü> <çıktı>
import sys, numpy as np; from collections import Counter; from kasa import *; from cam import proj; from PIL import Image, ImageDraw
C = dict(zip('FQPA', np.array(json.load(open(B0 + '/cam.json'))['C'])))
h = Counter((a, b) for m, q in F for a, b in zip(q, q[1:] + q[:1]))
print('iki kez aynı yön:', [e for e, c in h.items() if c > 1]); ac = [e for e in h if (e[1], e[0]) not in h and not (V[e[0]][0] == 0 and V[e[1]][0] == 0)]; print('açık:', ac)
def ciz(k, dosya, out, kut, s, g=.45):
    im = Image.open(dosya).convert('RGB').crop(kut); im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS); im = Image.fromarray((((np.asarray(im) / 255.) ** g) * 255).astype('uint8')); d = ImageDraw.Draw(im)
    for m, q in F:
        for sg in (1, -1):
            P = np.array([V[i] for i in q]) * [sg, 1, 1]; c = P.mean(0); N = sum(np.cross(P[i] - c, P[(i + 1) % len(P)] - c) for i in range(len(P))) * sg
            if N @ (C[k][:3] - c) < 0: continue
            p = (proj(C[k], P) - kut[:2]) * s; d.line([tuple(x) for x in p] + [tuple(p[0])], fill={'govde': '#0f0', 'siyah': '#f0f', 'karbon': '#fa0', 'koyu': '#f00'}.get(m, '#0ff'), width=1)
            if sg > 0 or k in 'PA' and 0:
                for i, x in zip(q, p): d.text(tuple(x), i, fill='#ff0')
    im.save(out)
if __name__ == '__main__':
    D, O = sys.argv[1:3]
    ciz('F', D + '/fq.jpg', O + '/oF1.png', (130, 330, 1000, 1150), 1.8); ciz('F', D + '/fq.jpg', O + '/oF2.png', (860, 330, 1830, 1150), 1.6)
    ciz('Q', D + '/rq.jpg', O + '/oQ1.png', (450, 640, 980, 1030), 2.9); ciz('Q', D + '/rq.jpg', O + '/oQ2.png', (960, 640, 1490, 1030), 2.9)
    ciz('P', D + '/fr.jpg', O + '/oP.png', (640, 630, 1290, 1070), 2.4); ciz('A', D + '/rr.jpg', O + '/oA.png', (620, 660, 1290, 1060), 2.4)
