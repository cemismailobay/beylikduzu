// araba çalma sekansı: kapıya yürü, kapı açılır, şoför atılır, otur
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 500 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'orta'); window.__todH = 13; }); await p.goto('http://localhost:8080/?peerhost=1'); await p.fill('#name', 'hirsiz'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 180000 }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); if (await p.isVisible('#pResume')) await p.click('#pResume');
  await p.waitForTimeout(6000);
  const r = await p.evaluate(() => { const g = window.__game; const t = g.traffic.find(c => c.vis && c.npc && !c.drvDead && g.CAR_SPECS[c.ty] && !g.CAR_SPECS[c.ty].moto); if (!t) return 'no traffic';
    const lx = Math.cos(t.yaw), lz = -Math.sin(t.yaw); g.me.x = t.x + lx * 4 - Math.sin(t.yaw) * 2; g.me.z = t.z + lz * 4 - Math.cos(t.yaw) * 2; g.me.yaw = t.yaw - Math.PI / 2 + Math.PI; window.__t = t; g.startSteal(t); return [t.ty, t.x.toFixed(1), t.z.toFixed(1)]; });
  console.log('start', JSON.stringify(r));
  const peds0 = await p.evaluate(() => window.__game.peds.length);
  for (const [n, at] of [['a', 0.3], ['b', 0.9], ['c', 1.35], ['d', 2.5]]) { await p.evaluate(at => new Promise(res => { const g = window.__game; const go = () => { const S = g.getSteal(); if (!S || S.t >= at) return res(); requestAnimationFrame(go); }; go(); }), at);
    await p.screenshot({ path: '/tmp/st_' + n + '.png' }); console.log(n, await p.evaluate(() => { const g = window.__game, S = g.getSteal(); return JSON.stringify({ t: S && +S.t.toFixed(2), car: !!g.me.car, peds: g.peds.length, hold: window.__t.hold, ej: S && S.ej }); })); }
  await b.close(); })();
