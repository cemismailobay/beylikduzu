# pürüzsüz ağın siluetini fotoğraflara çizer: python3 siluet.py <foto klasörü> <çıktı>
import sys, json, os, numpy as np; from cam import proj; from PIL import Image, ImageDraw
C = dict(zip('FLS', np.array(json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/cam.json'))['C']))); Z = np.load('/tmp/w/ag.npz', allow_pickle=True); P = Z['P']; ok = np.array(['cam' not in str(m) for m in Z['M']]); P = P[ok]
for k, c in C.items():
    im = Image.open(f'{sys.argv[1]}/{k}.jpg').convert('RGB'); p = proj(c, P.reshape(-1, 3)).reshape(-1, 3, 2); m = Image.new('L', im.size); d = ImageDraw.Draw(m)
    for t in p: d.polygon([tuple(v) for v in t], fill=255)
    a = np.asarray(m) > 0; e = a & ~(np.roll(a, 1, 0) & np.roll(a, -1, 0) & np.roll(a, 1, 1) & np.roll(a, -1, 1)); i = ((np.asarray(im) / 255.) ** .5 * 255).astype('uint8'); i[e] = [0, 255, 0]
    y, x = np.where(a); print(k, max(0, x.min() - 30), max(0, y.min() - 30)); Image.fromarray(i[max(0, y.min() - 30):y.max() + 30, max(0, x.min() - 30):x.max() + 30]).save(f'{sys.argv[2]}/sil_{k}.png')
