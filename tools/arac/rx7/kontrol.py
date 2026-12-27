# kasa kafesini üç fotoğrafın üstüne çizer: python3 kontrol.py <foto klasörü> <çıktı klasörü> [F1 F2 L1 L2 S1 S2]
import sys; from kasa import *; from cam import proj, KR; from PIL import Image, ImageDraw
C = dict(zip('FLS', np.array(json.load(open(B0 + '/cam.json'))['C']))); BOY = dict(F1=(610, 700), F2=(770, 660), L1=(650, 660), L2=(770, 650), S1=(620, 620), S2=(620, 600))
def ciz(k, D, O, g=.45):
    x, y, s = KR[k]; c = C[k[0]]; im = Image.open(f'{D}/{k[0]}.jpg').crop((x, y, x + BOY[k][0], y + BOY[k][1])); im = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS); im = Image.fromarray((((np.asarray(im) / 255.) ** g) * 255).astype('uint8')); d = ImageDraw.Draw(im); yz = {}
    for m, q in F:
        for sg in (1, -1):
            P = np.array([V[i] for i in q]) * [sg, 1, 1]; o = P.mean(0); N = sum(np.cross(P[i] - o, P[(i + 1) % len(P)] - o) for i in range(len(P))) * sg
            if N @ (c[:3] - o) < 0: continue
            p = (proj(c, P) - [x, y]) * s; d.line([tuple(v) for v in p] + [tuple(p[0])], fill={'govde': '#0f0', 'siyah': '#f0f', 'koyu': '#f00'}.get(m.split(':')[0], '#0ff'), width=1)
            if sg == (-1 if k[0] == 'S' else 1): yz.update({i: tuple(v) for i, v in zip(q, p)})
    for i, v in yz.items(): d.text(v, i, fill='#ff0')
    im.save(f'{O}/{k}.png')
if __name__ == '__main__':
    for k in sys.argv[3:] or KR: ciz(k, *sys.argv[1:3])
