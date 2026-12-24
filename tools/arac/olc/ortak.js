// test betiklerinin ortak parçaları
const path = require('path'), fs = require('fs'), KOK = path.resolve(__dirname, '../../..'); const { chromium } = require(path.join(KOK, 'tools/node_modules/playwright')); const http = require('http');
const IS = path.join(KOK, 'tools/arac/is'); fs.mkdirSync(IS, { recursive: true });
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.css': 'text/css' };
const TEL = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }, PC = { viewport: { width: 1240, height: 760 } };
/** oyunu kendi sunucusunda, tek kişilik ve misafir olarak açar. degis: { 'game.js': Buffer } bazı dosyaları başka sürümle verir */
async function oyun({ tel = true, kalite = 'orta', saat = 13, degis = {}, once } = {}) {
  const srv = http.createServer((q, r) => { let f = path.join(KOK, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; if (!path.resolve(f).startsWith(KOK)) return r.writeHead(403).end(); const d = degis[path.relative(KOK, f).replace(/\\/g, '/')], y = (e, b) => e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TUR[path.extname(f)] || 'application/octet-stream' }).end(b); d ? y(null, d) : fs.readFile(f, y); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11'] }), kapat = async () => { await b.close().catch(() => {}); srv.close(); srv.closeAllConnections?.(); };
  /* KUCUK=1|2: ekran kartı yokken (yazılım çizimi) mantık sınavları için küçük pencere ve düşük ayar */ const kk = !!process.env.KUCUK, bag = tel ? TEL : PC; if (process.env.KUCUK === '1') kalite = 'dusuk'; /* 2: ayar kalır */
  try { const p = await (await b.newContext(kk ? { ...bag, viewport: tel ? { width: 420, height: 200 } : { width: 360, height: 220 }, deviceScaleFactor: 1 } : bag)).newPage(); let n = 0; p.on('pageerror', e => console.log('SAYFA HATASI', e.message.slice(0, 300))); p.on('console', m => { if (/ERROR:|program not|GLSL/i.test(m.text()) && n++ < 3) console.log(m.text().slice(0, 700)); });
    if (once) await p.addInitScript(once);
    await p.addInitScript(([k, s, kk]) => { localStorage.setItem('bdz_q', k); localStorage.setItem('bdz_gfx', JSON.stringify(kk ? { px: 1, res: 50, fps: 60 } : { px: 2, res: 110, fps: 60 })); window.__todH = s; }, [kalite, saat, kk]);
    await p.goto(`http://127.0.0.1:${srv.address().port}/?peerhost=1${process.env.EKSORGU || ''}`); await p.click('#bSolo'); await p.waitForSelector('#hud:not(.hidden)', { timeout: 60000 }); await p.waitForTimeout(1300);
    for (let i = 0; i < 5; i++) { const d = await p.evaluate(() => window.__game.dbgP()); if (d.ST) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); } else if (d.paused) { await p.click('#pResume').catch(() => {}); await p.waitForTimeout(300); } else break; }
    return { b, p, kapat }; } catch (e) { await kapat(); throw e; }
}
/** taslak araba: tools/arac/taslak/<ad>.json değerleri ve tools/arac/is/<ad>/cik dosyaları oyuna yalnız bu testte eklenir, game.js değişmez */
function taslak(ad) { const f = path.join(KOK, 'tools/arac/taslak', ad + '.json'); if (!fs.existsSync(f)) return null; const { tip, sil = [], ...alan } = JSON.parse(fs.readFileSync(f, 'utf8')), cik = path.join(IS, ad, 'cik'), D = {};
  const g = fs.readFileSync(path.join(KOK, 'game.js'), 'utf8'), k = /^CAR_SPECS\.sedan\.mdl = .*$/m; if (!k.test(g)) throw Error('game.js: CAR_SPECS mdl satırı bulunamadı'); D['game.js'] = Buffer.from(g.replace(k, m => m + `\nfor (const k of ${JSON.stringify(sil)}) delete CAR_SPECS.${tip}[k]; Object.assign(CAR_SPECS.${tip}, ${JSON.stringify(alan)}, { mdl: '${ad}', doku: '${ad}' });`));
  for (const x of fs.readdirSync(cik)) D['assets/cars/' + x] = fs.readFileSync(path.join(cik, x)); return { tip, degis: D }; }
/** resimleri ızgara halinde tek jpg yapar: kare [dosya yolu | Buffer, yazı] */
async function levha(b, kare, cikti, sutun = 2, en = 1960) { const w = await b.newPage({ viewport: { width: en, height: 300 } }), u = k => { const v = Buffer.isBuffer(k) ? k : fs.readFileSync(k); return `data:image/${v[0] === 0x89 ? 'png' : v[0] === 0x52 ? 'webp' : 'jpeg'};base64,${v.toString('base64')}`; };
  await w.setContent(`<style>body{margin:0;background:#111;color:#fff;font:600 16px sans-serif;display:grid;grid-template-columns:repeat(${sutun},1fr);gap:3px;align-items:start}div{position:relative}img{width:100%;display:block}b{position:absolute;left:6px;top:4px;text-shadow:0 0 5px #000,0 0 5px #000}</style>` + kare.map(([k, y]) => `<div><img src="${u(k)}"><b>${y || ''}</b></div>`).join('')); await w.waitForTimeout(300); await w.screenshot({ path: cikti, type: 'jpeg', quality: 88, fullPage: true }); await w.close(); }
module.exports = { taslak, KOK, IS, chromium, oyun, levha, fs, path };
