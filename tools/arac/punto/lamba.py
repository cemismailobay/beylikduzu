# far ve stop çizimini (fotoğraf pikseli) oyunun lamba kutusuna taşır -> ../lamba/punto5_*.png
import sys, os; B0 = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [B0, os.path.dirname(B0)]; sys.dont_write_bytecode = True; os.chdir(B0)
from alan import *; from doku_ortak import oku; import bpy, json
CAMS = json.load(open('cam.json')); O = .135; K = dict(on=[-1.09, .875, .55, .24], ar=[-.64, 1.368, .285, .352])
def piksel(k, wh, X, L, Z):
    c = CAMS[k]; y, pt, rl = c[3:6]; C, S = np.cos, np.sin; f = np.array([C(pt) * C(y), C(pt) * S(y), S(pt)]); r = np.array([S(y), -C(y), 0]); u = np.cross(r, f); r2 = r * C(rl) + u * S(rl); u2 = u * C(rl) - r * S(rl); F = np.exp(c[6]) * 1000; w = np.stack([L, X, Z], -1) - c[:3]; d = w @ f; return wh[0] / 2 + F * (w @ r2) / d, wh[1] / 2 - F * (w @ u2) / d
def bak(a, u, v): H, W = a.shape[:2]; x, y = np.clip(u * W - .5, 0, W - 1.01), np.clip(v * H - .5, 0, H - 1.01); i, j = x.astype(int), y.astype(int); fx, fy = (x - i)[..., None], (y - j)[..., None]; return (a[j, i] * (1 - fx) + a[j, i + 1] * fx) * (1 - fy) + (a[j + 1, i] * (1 - fx) + a[j + 1, i + 1] * fx) * fy
for k, (u0, v0, w, h) in K.items():
    on_ = k == 'on'; ks = 6; W, H = int(w * 2200), int(h * 2200); gx, gy = np.meshgrid(np.arange(W // ks + 2) * ks / W, np.arange(H // ks + 2) * ks / H); u = u0 + gx * w if on_ else u0 - gx * w; z = v0 - gy * h; s = np.full(u.shape, 2.3)  # düzleme dik yönde dıştan içe yürü
    for _ in range(90): a = (u + s) / 2 ** .5; oz = (s - u) / 2 ** .5; L = oz + O if on_ else -(oz - O); s = s - np.clip(alan(np.abs(a), L, z, False), -.01, .05) * .7
    a = (u + s) / 2 ** .5; oz = (s - u) / 2 ** .5; L = oz + O if on_ else -(oz - O); px, py = piksel('c1', (1600, 1200), -a, L, z) if on_ else piksel('c2', (1600, 1060), -a, L, z); yy, xx = np.meshgrid(np.arange(H) / ks, np.arange(W) / ks, indexing='ij'); G = np.dstack([px, py]); q = bak(G, (xx + .5) / G.shape[1], (yy + .5) / G.shape[0]); U, V_ = ((q[..., 0] - 815) / 290, 1 - (q[..., 1] - 725) / 160) if on_ else ((q[..., 0] - 545) / 170, 1 - (q[..., 1] - 280) / 210)
    for ad, dos in (('renk', 'far' if on_ else 'stop'), ('veri', 'farv' if on_ else 'stopv')):
        im = bak(oku(bpy.data.images.load(f'{B0}/p_{dos}_r.png')), U, V_); ic = ((U > 0) & (U < 1) & (V_ > 0) & (V_ < 1))[..., None]; rgb = (im[..., :3] / np.maximum(im[..., 3:], 1e-3) * (im[..., 3:] > .02) if ad == 'renk' else im[..., :3]) * ic; al = im[..., 3:] * ic
        if ad == 'renk': rgb = rgb * al + .04 * (1 - al)
        o = bpy.data.images.new('y', W, H, alpha=False); o.pixels.foreach_set(np.dstack([rgb, np.ones((H, W, 1))])[::-1].astype(np.float32).ravel()); o.filepath_raw = f'{B0}/../lamba/punto5_{k}_{ad}.png'; o.file_format = 'PNG'; o.save()
    print(k, W, H, 'yuzey hatasi mm', round(float(np.abs(alan(np.abs(a), L, z, False)).mean()) * 1000, 2))
