// yol görüntüleri: node rshot.js '[[ad, x, z, dx, y, dz, pitch, fov]]'  (x,z dünya; kamera x+dx, zemin+y, z+dz; hedefe bakar)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: +(process.argv[3] || 960), height: +(process.argv[4] || 560) } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  p.on('console', m => { if (m.type() === 'error' && !/stall/.test(m.text())) console.log('C', m.text().slice(0, 300)); });
  await p.addInitScript((QL) => { localStorage.setItem('bdz_q', QL); window.__todH = +(new URLSearchParams(location.search).get('saat') || 13); }, process.env.QL || 'orta'); const t0 = Date.now();
  await p.goto('http://localhost:8080/?peerhost=1' + (process.env.Q || '')); await p.fill('#name', 'yolcu'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 }); console.log('load', (Date.now() - t0) / 1000); await p.waitForTimeout(1500);
  for (let i = 0; i < 5; i++) { const d = await p.evaluate(() => window.__game.dbgP()); if (d.ST) { await p.keyboard.press('Escape'); await p.waitForTimeout(800); } else if (d.paused) { await p.click('#pResume').catch(() => {}); await p.waitForTimeout(600); } else break; }
  if (process.env.PRE) console.log(await p.evaluate(process.env.PRE));
  const shots = JSON.parse(process.argv[2]); let first = true;
  for (const [name, x, z, dx, dy, dz, pitch, fov] of shots) {
    await p.evaluate(([x, z]) => window.__game.teleport(x, z), [x, z]); await p.waitForTimeout(first ? 3500 : 2500);
    if (first) { await p.keyboard.press('KeyK'); await p.waitForTimeout(600); await p.keyboard.press('KeyH'); await p.waitForTimeout(300); first = false; }
    await p.evaluate(([x, z, dx, dy, dz, pitch, fov]) => { const g = window.__game, P = g.PHOTO; g.me.x = x; g.me.z = z; P.x = x + dx; P.z = z + dz; P.y = g.groundH(x, z) + dy + (g.TERR.H ? g.terrH(x + dx, z + dz) - g.terrH(x, z) : 0) * 0; P.yaw = Math.atan2(dx, dz); P.pitch = pitch; P.fov = fov || 55; }, [x, z, dx, dy, dz, pitch, fov]);
    await p.waitForTimeout(2600); await p.screenshot({ path: '/tmp/r_' + name + '.png' }); }
  await b.close(); })();
