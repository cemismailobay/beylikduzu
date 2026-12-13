const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 400 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'orta'); }); const t0 = Date.now();
  await p.goto('http://localhost:8080/?peerhost=1'); await p.fill('#name', 'yolcu'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 }); console.log('load', (Date.now() - t0) / 1000);
  for (const [x, z] of [[192, -975], [3487, -1050], [-2552, -3408]]) { await p.evaluate(([x, z]) => window.__game.teleport(x, z), [x, z]); await p.waitForTimeout(4000); console.log(x, z, JSON.stringify(await p.evaluate(() => window.__game.perf()))); }
  console.log('heap', await p.evaluate(() => Math.round(performance.memory.usedJSHeapSize / 1e6)));
  await b.close(); })();
