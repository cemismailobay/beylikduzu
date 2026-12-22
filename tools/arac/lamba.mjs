// Lamba dokusu: node tools/arac/lamba.mjs <ad>   (tools/arac/lamba/<ad>.mjs → assets/cars/<ad>_lamba.webp ve telefon için _m)
// Sol yarı görünüş, sağ yarı veri (R bölge, G park/gündüz, B kısa far veya fren). Üst 560x228 mm ön, altı 360x860 mm arka; 1 mm = 512/560 piksel.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const kok = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), { chromium } = createRequire(path.join(kok, 'tools/package.json'))('playwright'), ad = process.argv[2];
const L = await import(pathToFileURL(path.join(kok, 'tools/arac/lamba', ad + '.mjs'))), k = 512 / 560;
const kutu = (ic, x, y, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" x="${x}" y="${y}" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}">${ic}</svg>`;
const tek = (s, e) => s.replace(/id="(\w+)"/g, `id="${e}$1"`).replace(/url\(#(\w+)\)/g, `url(#${e}$1)`);
const Y = 228 * k + 8, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="512" height="1024" fill="#101214"/><rect x="512" width="512" height="1024" fill="#000"/>${kutu(tek(L.on.renk, 'p'), 0, 0, 560, 228)}${kutu(tek(L.arka.renk, 'q'), 0, Y, 360, 860)}${kutu(tek(L.on.veri, 'r'), 512, 0, 560, 228)}${kutu(tek(L.arka.veri, 's'), 512, Y, 360, 860)}</svg>`;
const b = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe' }), p = await b.newPage();
for (const [ek, n] of [['', 1024], ['_m', 512]]) { const u = await p.evaluate(async ([svg, n]) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await i.decode(); const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, n, n); return c.toDataURL('image/webp', .95); }, [svg, n]);
  const f = path.join(kok, 'assets/cars', ad + '_lamba' + ek + '.webp'); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log(f, Math.round(fs.statSync(f).size / 1024) + ' KB'); }
await b.close();
