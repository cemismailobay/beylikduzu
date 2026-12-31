// Ofis penceresinin manzarası: Keleş Plaza'nın batı cephesinden oyunun kendi görüntüsü → assets/ofis/gunduz.webp, gece.webp. node tools/ofis/manzara.js [saat ad] (önce tools/srv.sh)
const { chromium } = require('../node_modules/playwright'), { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), KOK = path.resolve(__dirname, '../..'), [saat, ad] = process.argv.slice(2);
if (!ad) { const { spawn } = require('child_process'); for (const a of [['13', 'gunduz'], ['22', 'gece']]) spawn(process.execPath, [__filename, ...a], { stdio: 'inherit' }); } else (async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), W = 1300, H = 1000, FOV = 78, p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage();
  await p.addInitScript(s => { localStorage.setItem('bdz_q', 'yuksek'); window.__todH = +s; }, saat); await p.goto('http://localhost:8080/?peerhost=1'); await p.fill('#name', 'yolcu'); await p.fill('#pass', '1234'); await p.click('#bSolo'); await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 }); await p.waitForTimeout(1000); await p.keyboard.press('Escape'); await p.waitForTimeout(500); await p.click('#pResume').catch(() => {});
  await p.evaluate(() => window.__game.teleport(-690, -2424)); await p.waitForTimeout(4000); await p.keyboard.press('KeyK'); await p.waitForTimeout(500); await p.addStyleTag({ content: 'body > *:not(canvas) { opacity: 0 !important }' }); const D = path.join(require('os').tmpdir(), 'manzara_' + ad); fs.mkdirSync(D, { recursive: true });
  for (let i = 0; i < 3; i++) { const t = (i - 1) * 55 * Math.PI / 180; await p.evaluate(([t, FOV]) => { const g = window.__game, P = g.PHOTO; P.x = -667.6; P.z = -2425.5; P.y = 22; P.yaw = Math.atan2(Math.cos(t), Math.sin(t)); P.pitch = 0; P.fov = FOV; }, [t, FOV]); await p.waitForTimeout(3500); await p.screenshot({ path: `${D}/${i}.png` }); }
  await b.close(); execFileSync('python3', ['-I', '-c', `
import numpy as np, sys
from PIL import Image
D, cik, W, H, F = sys.argv[1], sys.argv[2], ${W}, ${H}, np.tan(np.radians(${FOV} / 2)); YA, OR, DI = 1.45, -.06, .62; w, h = 1536, 512
u, v = np.meshgrid((np.arange(w) + .5) / w * 2 - 1, 1 - (np.arange(h) + .5) / h * 2); a, t = u * YA, OR + v * DI; o = np.zeros((h, w, 3)); s = np.zeros((h, w, 1))
for i in range(3):
    I = np.asarray(Image.open(f'{D}/{i}.png').convert('RGB'), float); q = a - np.radians((i - 1) * 55); x = np.tan(q) / (F * W / H); y = t / np.cos(q) / F; k = np.clip((np.radians(33) - abs(q)) / np.radians(8), 0, 1)[..., None]; px, py = (x + 1) / 2 * W - .5, (1 - y) / 2 * H - .5; px, py = np.clip(px, 0, W - 1.01), np.clip(py, 0, H - 1.01); ix, iy = px.astype(int), py.astype(int); fx, fy = (px - ix)[..., None], (py - iy)[..., None]
    o += k * (I[iy, ix] * (1 - fx) * (1 - fy) + I[iy, ix + 1] * fx * (1 - fy) + I[iy + 1, ix] * (1 - fx) * fy + I[iy + 1, ix + 1] * fx * fy); s += k
Image.fromarray(np.clip(o / s, 0, 255).astype('u1')).save(cik, quality=80, method=6)
`, D, path.join(KOK, `assets/ofis/${ad}.webp`)]); console.log(ad, fs.statSync(path.join(KOK, `assets/ofis/${ad}.webp`)).size >> 10, 'KB'); })();
