const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 1200, height: 560 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'yuksek'); window.__todH = 13; }); await p.goto('http://localhost:8080/'); await p.fill('#name', 'gunl'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 }); await p.waitForTimeout(1500);
  for (let i = 0; i < 5; i++) { const d = await p.evaluate(() => window.__game.dbgP()); if (d.ST) { await p.keyboard.press('Escape'); await p.waitForTimeout(800); } else if (d.paused) { await p.click('#pResume').catch(() => {}); await p.waitForTimeout(600); } else break; }
  await p.evaluate(() => { const g = window.__game; g.teleport(-1600, -1500); g.me.yaw = 0; g.me.pitch = 0; }); await p.waitForTimeout(1500);
  const side = +(process.argv[2] || 1);
  await p.evaluate(side => { const g = window.__game, me = g.me; window.__L = []; const set = [[1, 1], [1, 0], [2, 1], [3, 1], [3, 0], [2, 0]];
    for (let i = 0; i < set.length; i++) { const L = Object.assign(g.charLook(2000 + i * 53), { body: 1 }); const ch = g.makeChar('#455a64', g.SKIN[i % 5], L); ch.position.set(me.x + (i - 2.5) * 1.3, 0, me.z - 5.5); ch.rotation.y = side ? Math.PI / 2 : 0; g.scene.add(ch); window.__L.push([ch, ...set[i]]); }
    (function an() { for (const [ch, w, k] of window.__L) { g.animChar(ch, 0, 0, 0.016); g.showGun(ch, w); g.aimPose(ch, w, 0, k); } requestAnimationFrame(an); })(); }, side);
  await p.waitForTimeout(4000); await p.screenshot({ path: '/tmp/gl_' + side + '.png' }); await b.close(); })();
