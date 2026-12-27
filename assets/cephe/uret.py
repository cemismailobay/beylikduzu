"""Duvar kaplaması dosyalarını üretir: python3 assets/cephe/uret.py   (Pillow, numpy)
Kaynak: Poly Haven, CC0 (https://polyhaven.com/license): painted_plaster_wall, white_stucco, brick_wall_13, white_stucco_02
Çıktı: duvar_1024.jpg, duvar_512.jpg. Alt alta 3 katman: 0 sıva, 1 tuğla, 2 taş levha; her biri 2 m x 2 m, dikişsiz.
Kanallar: R, G = yüzey eğimi (128 düz), B = parlaklık (ortalama 128, uzaktan renk değişmesin). 4:4:4 yazılır: kanallar bağımsız."""
import io, os, urllib.request, numpy as np
from PIL import Image
N, D = 1024, os.path.dirname(os.path.abspath(__file__))
def al(ad, tur):
    q = urllib.request.Request(f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{ad}/{ad}_{tur}_1k.jpg', headers={'User-Agent': 'Mozilla/5.0'})
    return np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(q).read())).convert('RGB').resize((N, N), Image.LANCZOS), float) / 255
def par(ad, hedef):  # ortalaması 0, standart sapması hedef
    a = al(ad, 'diff').mean(2); a -= a.mean(); return np.clip(a * hedef / a.std(), -4 * hedef, 4 * hedef)
def egim(ad, k):
    n = al(ad, 'nor_gl')[..., :2] * 2 - 1; return (n - n.mean((0, 1))) * k
siva = (egim('white_stucco', 1.6), par('painted_plaster_wall', .045) + par('white_stucco', .02))
tugla = (egim('brick_wall_13', 1.2), par('brick_wall_13', .11))
# taş levha: 100 x 50 cm, sırası yarım kaydırmalı, 6 mm derz, levha levha ton
y, x = np.mgrid[0:N, 0:N] * 2 / N; s = np.floor(y / .5); xs = x + (s % 2) * .5; k = np.floor(xs / 1.) % 2
u, v = xs % 1., y % .5; dx, dy = np.minimum(u, 1 - u), np.minimum(v, .5 - v)
derz = 1 - np.clip((np.minimum(dx, dy) - .003) / .003, 0, 1)
ton = np.random.default_rng(4).uniform(-.045, .045, (4, 2)); ton -= ton.mean()
eg = lambda t, b, d: np.where(d < .007, np.sign(b / 2 - t) * -.55, 0)
tas = (np.dstack([eg(u, 1., dx), -eg(v, .5, dy)]) + egim('white_stucco_02', .35), par('white_stucco_02', .04) + ton[s.astype(int) % 4, k.astype(int)] - .2 * derz)
im = np.vstack([np.dstack([np.clip(e, -1, 1) * .5 + .5, np.clip(p - p.mean() + .5, 0, 1)]) for e, p in (siva, tugla, tas)])
im = Image.fromarray((im * 255 + .5).astype('uint8'))
for n, kal in ((1024, 82), (512, 84)):
    f = f'{D}/duvar_{n}.jpg'; b = Image.new('RGB', (n, 3 * n))
    for i in range(3): b.paste(im.crop((0, i * N, N, (i + 1) * N)).resize((n, n), Image.BOX), (0, i * n))
    b.save(f, quality=kal, subsampling=0, optimize=True); a = np.asarray(Image.open(f), float); print(f, os.path.getsize(f) // 1024, 'KB', [a[i * n:(i + 1) * n].mean((0, 1)).round(1).tolist() for i in range(3)])
