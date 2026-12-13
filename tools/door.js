// kendi arabana binerken/inerken kapı animasyonu
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 500 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'orta'); window.__todH = 13; }); await p.goto('http://localhost:8080/?peerhost=1'); await p.fill('#name', 'kapi'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 180000 }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); if (await p.isVisible('#pResume')) await p.click('#pResume');
  await p.waitForTimeout(4000);
  const r = await p.evaluate(() => { const g = window.__game; const t = g.cars.filter(c => c && !c.traffic && !c.wreck && !c.driver && !c.ph && g.CAR_SPECS[c.ty] && !g.CAR_SPECS[c.ty].moto).sort((a, b) => Math.hypot(a.x - g.me.x, a.z - g.me.z) - Math.hypot(b.x - g.me.x, b.z - g.me.z))[0]; if (!t) return 'no car';
    const lx = Math.cos(t.yaw), lz = -Math.sin(t.yaw); g.me.x = t.x + lx * 3 - Math.sin(t.yaw) * 1; g.me.z = t.z + lz * 3 - Math.cos(t.yaw) * 1; g.me.yaw = t.yaw + Math.PI / 2; window.__t = t; return t.ty; });
  await p.waitForTimeout(2500); console.log('vis', await p.evaluate(() => { const g = window.__game; g.toggleCar(); const S = g.getSteal(); return JSON.stringify([window.__t.vis, !!S, S && S.own]); }));
  console.log('start', JSON.stringify(r));
  for (const [n, at] of [['a', 0.5], ['b', 0.9]]) { await p.evaluate(at => new Promise(res => { const g = window.__game; const go = () => { const S = g.getSteal(); if (!S || S.t >= at) return res(); requestAnimationFrame(go); }; go(); }), at);
    await p.screenshot({ path: '/tmp/dr_' + n + '.png' }); console.log(n, await p.evaluate(() => { const g = window.__game, S = g.getSteal(); return JSON.stringify({ t: S && +S.t.toFixed(2), car: !!g.me.car, own: S && S.own }); })); }
  await p.waitForFunction(() => !!window.__game.me.car, null, { timeout: 60000 }); console.log('in car', await p.evaluate(() => JSON.stringify({ car: window.__game.me.car === window.__t, doors: window.__game.getDoors().length })));
  await p.waitForTimeout(3000); console.log('doors after', await p.evaluate(() => window.__game.getDoors().length));
  await p.evaluate(() => window.__game.toggleCar()); await p.waitForTimeout(700); await p.screenshot({ path: '/tmp/dr_c.png' });
  console.log('out', await p.evaluate(() => JSON.stringify({ car: !!window.__game.me.car, doors: window.__game.getDoors().length })));
  await p.waitForTimeout(4000); console.log('doors end', await p.evaluate(() => window.__game.getDoors().length));
  await b.close(); })();
