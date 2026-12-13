const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 800, height: 450 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'orta'); window.__todH = 13; }); await p.goto('http://localhost:8080/?peerhost=1'); await p.fill('#name', 'carpis'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 }); await p.waitForTimeout(1500);
  for (let i = 0; i < 5; i++) { const d = await p.evaluate(() => window.__game.dbgP()); if (d.ST) { await p.keyboard.press('Escape'); await p.waitForTimeout(800); } else if (d.paused) { await p.click('#pResume').catch(() => {}); await p.waitForTimeout(600); } else break; }
  await p.evaluate(() => window.__game.teleport(-1600, -1500)); await p.waitForTimeout(1500);
  console.log(await p.evaluate(() => { const g = window.__game, me = g.me, out = []; const c = g.addCar('sedan', '#2471a3', me.x + 5, me.z + 8, 0); window.__c = c;
    for (const v of [10, 14, 18, 22, 26]) { c.v = v; c.kx = c.kz = 0; g.wallHit(c, { nx: 0, nz: -1, px: c.x + 0.4, pz: c.z + 2.3 }); out.push([v, c.pm || 0, JSON.stringify((c.pd || []).map(x => x ? +x.toFixed(2) : 0))]); }
    // yandan çarpma (kapı)
    for (const v of [12, 18, 24]) { c.v = 0; c.kx = -v; c.kz = 0; g.wallHit(c, { nx: 1, nz: 0, px: c.x - 0.9, pz: c.z + 0.3 }); out.push(['side', v, c.pm || 0]); }
    // kurşun far
    const o = new g.THREE.Vector3(c.x + 0.6, 0.85 + c.gy, c.z + 8), d = new g.THREE.Vector3(0, 0, -1); const h = g.carRay(c, o, d, 20); out.push(['ray', h && h.kind, h && h.lp && h.lp.map(x => +x.toFixed(2))]);
    return JSON.stringify(out); }));
  await p.evaluate(() => { const g = window.__game; for (let k = 0; k < 300; k++) g.stepDebris(1 / 60); g.enterCar(window.__c); }); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/crash.png' });
  // tamir
  console.log(await p.evaluate(() => { const g = window.__game, c = window.__c; g.ECO.money = 1e6; const pm0 = c.pm; g.fixCar(); return JSON.stringify({ pm0, pm: c.pm, pd: c.pd }); }));
  await b.close(); })();
