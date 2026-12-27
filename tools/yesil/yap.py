"""Ağaç dokusu: Poly Haven (CC0) yapraklarından yaprak salkımı, kabuk ve uzak ağaç resimleri -> assets/yesil/yesil-1.jpg (telefon), yesil-2.jpg (bilgisayar).
   Sol yarı renk, sağ yarı maske. Yerleşim lib/yesil.js başındaki açıklamayla aynı. Ağaç biçimi (agacAg) değişirse yeniden çalıştır:
   CHROME=... python3 tools/yesil/yap.py [indirme klasörü]"""
import json, os, random, subprocess, sys, urllib.request
import numpy as np
from PIL import Image
from scipy import ndimage as nd
KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); IS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(KOK, 'tools/arac/is/yesil'); os.makedirs(IS, exist_ok=True)
def al(ad, tur):
    f = os.path.join(IS, f'{ad}_{tur}.png')
    if not os.path.exists(f):
        ac = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'curl'})).read()
        d = json.loads(ac(f'https://api.polyhaven.com/files/{ad}')); open(f, 'wb').write(ac(d[tur]['1k']['png']['url']))
    return Image.open(f)
def yaprak(ad, renk, alfa, kutu=(0, 0, 1024, 1024), enaz=2500, dolu=0.0):
    """resimdeki tek tek yaprakları keser: [RGBA], sapı altta"""
    c, a = np.asarray(al(ad, renk).convert('RGB')), np.asarray(al(ad, alfa).convert('L')).copy(); x0, y0, x1, y1 = kutu; m = np.zeros_like(a); m[y0:y1, x0:x1] = a[y0:y1, x0:x1]
    m = np.where(nd.binary_opening(m > 128, iterations=2) if dolu else m > 128, m, 0); et, n = nd.label(m > 128, np.ones((3, 3))); out = []
    for i, s in enumerate(nd.find_objects(et)):
        k = et[s] == i + 1
        if k.sum() < enaz or k.mean() < dolu: continue
        out.append(Image.fromarray(np.dstack([c[s], (k * 255).astype('uint8')]), 'RGBA'))
    return out
def ton(im, k, r=1, g=1, b=1):
    a = np.asarray(im).astype('float32').copy(); a[..., :3] = np.clip(a[..., :3] * k * np.array([r, g, b]), 0, 255); return Image.fromarray(a.astype('uint8'), 'RGBA')
def salkim(yp, n, boy, tohum, sapli=0.5, renk=(1, 1, 1), en=512, yuk=512, yay=0.92):
    """yaprakları ortadan dışa bakacak biçimde üst üste dizer: alttakiler koyu, üsttekiler açık"""
    R = random.Random(tohum); G = Image.new('RGBA', (en, yuk)); cx, cy = en / 2, yuk / 2
    for i in range(n):
        t = i / n; r = (1 - t * 0.3) * R.random() ** 0.55 * yay; a = R.uniform(0, 2 * np.pi); b = boy * R.uniform(0.75, 1.2)
        L = R.choice(yp); k = b / max(L.size); L = L.resize((max(2, int(L.width * k)), max(2, int(L.height * k))), Image.LANCZOS)
        d = -np.degrees(np.arctan2(np.cos(a) * r, np.sin(a) * r + sapli)) + R.uniform(-45, 45)
        L = ton(L, 0.5 + 0.62 * t + R.uniform(-0.1, 0.1), *renk).rotate(d, Image.BICUBIC, True)
        x, y = cx + np.cos(a) * r * (cx - b * 0.42), cy - np.sin(a) * r * (cy - b * 0.42); G.alpha_composite(L, (int(max(0, min(en - L.width, x - L.width / 2))), int(max(0, min(yuk - L.height, y - L.height / 2)))))
    return G
def esitle(yp, hedef):
    """sararmış yaprakları ortak yeşile yaklaştırır (fotoğraf sonbahardan)"""
    o = []
    for q in yp:
        a = np.asarray(q).astype('float32'); m = a[a[..., 3] > 128][:, :3].mean(0); k = (np.array(hedef) / m) ** 0.8; o.append(ton(q, 1, *k))
    return o
def tasir(im):
    """saydam yere en yakın yaprağın rengini yayar: küçültmede koyu kenar kalmaz"""
    a = np.asarray(im).copy(); k = nd.distance_transform_edt(a[..., 3] < 100, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][k[0], k[1]]; return a
A = Image.new('RGBA', (1024, 2048))
ihl = yaprak('shrub_03', 'Diffuse', 'Alpha', (0, 0, 660, 940), 3000, 0.4)
aka = yaprak('jacaranda_tree', 'leaves_diff', 'leaves_alpha', enaz=20000)
aka = [aka[0].rotate(90, expand=True)] + [q.rotate(-90 if q.width > q.height else 0, expand=True) for q in aka[1:]]
cam = [q for q in yaprak('fir_tree_01', 'twig_diff', 'twig_alpha', (225, 20, 1000, 860), 3000)]
cal = yaprak('searsia_lucida', 'Diffuse', 'Alpha', (0, 0, 640, 440), 3000, 0.35)
print('yaprak', len(ihl), len(aka), len(cam), len(cal))
A.alpha_composite(salkim(esitle(ihl, (92, 118, 44)), 300, 66, 3), (0, 0)); A.alpha_composite(salkim(esitle(aka, (96, 122, 52)), 64, 170, 5), (512, 0))
A.alpha_composite(salkim(esitle(cam, (62, 86, 46)), 110, 160, 7, 1.6), (0, 512)); A.alpha_composite(salkim(esitle(cal, (78, 104, 44)), 330, 52, 9, en=384), (512, 512))
b = al('searsia_lucida', 'Diffuse').convert('RGBA').crop((690, 0, 1010, 1024)).resize((128, 512), Image.LANCZOS); A.paste(ton(b, 0.8), (896, 512))
A.save(os.path.join(IS, 'salkim.png'))
def yaz(im, ad, en):
    k = Image.fromarray(im[..., :3]).resize((en, en * 2), Image.LANCZOS), Image.fromarray(im[..., 3]).resize((en, en * 2), Image.LANCZOS); o = Image.new('RGB', (en * 2, en * 2)); o.paste(k[0], (0, 0)); o.paste(k[1].convert('RGB'), (en, 0)); o.save(os.path.join(KOK, 'assets/yesil', ad), quality=86, subsampling=0)
# uzak ağaç resimleri: oyundaki yakın ağacın kendisi, dört yandan (pisir.js)
yaz(tasir(A), 'yesil-2.jpg', 1024); subprocess.run(['node', os.path.join(KOK, 'tools/yesil/pisir.js'), os.path.join(IS, 'uzak.png')], check=True)
A.paste(Image.open(os.path.join(IS, 'uzak.png')).convert('RGBA'), (0, 1024)); A.save(os.path.join(IS, 'atlas.png')); T = tasir(A); yaz(T, 'yesil-2.jpg', 1024); yaz(T, 'yesil-1.jpg', 512)
for f in ('yesil-1.jpg', 'yesil-2.jpg'): print(f, os.path.getsize(os.path.join(KOK, 'assets/yesil', f)) // 1024, 'KB')
