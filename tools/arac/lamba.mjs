// Lamba dokusu: node tools/arac/lamba.mjs <ad>...   (tools/arac/lamba/<ad>.mjs → assets/cars/<ad>_lamba.webp ve telefon için _m)
// Sol yarı görünüş, sağ yarı veri (R bölge, G park/gündüz, B kısa far veya fren). Üstte ön, altta arka kutu; yerleşim game.js lambaYer ile aynı.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import assert from 'node:assert/strict';
const kok = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), { chromium } = createRequire(path.join(kok, 'tools/package.json'))('playwright'), oyun = fs.readFileSync(path.join(kok, 'game.js'), 'utf8');
const lambaYer = Function(oyun.match(/function lambaYer\([\s\S]*?\n}/)[0] + 'return lambaYer')();
const tek = (s, e) => s.replace(/id="(\w+)"/g, `id="${e}$1"`).replace(/url\(#(\w+)\)/g, `url(#${e}$1)`);
const b = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe' }), p = await b.newPage();
for (const ad of process.argv.slice(2)) { const L = await import(pathToFileURL(path.join(kok, 'tools/arac/lamba', ad + '.mjs'))), K = L.kutu;
  const o = oyun.match(new RegExp("lamba: (\\{[^}]*\\})[^\\n]*doku: '" + ad + "'")); assert(o, ad + ': game.js CAR_SPECS lamba yok'); const G = Function('return ' + o[1])(); for (const k of ['on', 'ar', 'boy']) assert.deepEqual(G[k], K[k], ad + ' ' + k + ': game.js ile kutu farklı');
  const Y = lambaYer(K), svg1 = (ic, sag, q, kk) => `<svg xmlns="http://www.w3.org/2000/svg" x="${sag + q[0]}" y="${q[1]}" width="${q[2]}" height="${q[3]}" viewBox="0 0 ${kk[2] * 1000} ${kk[3] * 1000}">${ic}</svg>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="${K.boy}"><rect width="512" height="${K.boy}" fill="#101214"/><rect x="512" width="512" height="${K.boy}" fill="#000"/>${svg1(tek(L.on.renk, 'p'), 0, Y.on, K.on)}${svg1(tek(L.arka.renk, 'q'), 0, Y.ar, K.ar)}${svg1(tek(L.on.veri, 'r'), 512, Y.on, K.on)}${svg1(tek(L.arka.veri, 's'), 512, Y.ar, K.ar)}</svg>`;
  for (const [ek, s] of [['', 1], ['_m', .5]]) { const u = await p.evaluate(async ([svg, w, h]) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await i.decode(); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, w, h); return c.toDataURL('image/webp', .95); }, [svg, 1024 * s, K.boy * s]);
    const f = path.join(kok, 'assets/cars', ad + '_lamba' + ek + '.webp'); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log(path.basename(f), Math.round(fs.statSync(f).size / 1024) + ' KB'); } }
await b.close();
