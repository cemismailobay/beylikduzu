const { chromium } = require('playwright');
// node idle.js [walkSpeed] -> /tmp/idle_front.png, idle_side.png, idle_walk.png
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 1100, height: 560 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'yuksek'); window.__todH = 13; }); await p.goto('http://localhost:8080/'); await p.fill('#name', 'idlet'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 }); await p.waitForTimeout(1500);
  for (let i = 0; i < 5; i++) { const d = await p.evaluate(() => window.__game.dbgP()); if (d.ST) { await p.keyboard.press('Escape'); await p.waitForTimeout(800); } else if (d.paused) { await p.click('#pResume').catch(() => {}); await p.waitForTimeout(600); } else break; }
  await p.evaluate(() => window.__game.teleport(-1600, -1500)); await p.waitForTimeout(2000);
  await p.evaluate(() => { const g = window.__game, me = g.me; window.__line = []; const sh = ['#c62828', '#1565c0', '#f5f5f5', '#2e7d32', '#212121', '#ff9800', '#6a1b9a', '#795548'];
    me.yaw = 0; for (let i = 0; i < 8; i++) { const L = Object.assign(g.charLook(1000 + i * 37), { body: i % 5, fem: i >= 5 ? 1 : 0 }); const ch = g.makeChar(sh[i], g.SKIN[i % 5], L);
      ch.position.set(me.x + (i - 3.5) * 1.0, g.groundH(me.x, me.z - 6), me.z - 6); ch.rotation.y = 0; g.scene.add(ch); window.__line.push(ch); }
    (function anim() { for (const ch of window.__line) g.animChar(ch, 0, 0, 0.016); requestAnimationFrame(anim); })(); });
  await p.keyboard.press('KeyK'); await p.waitForTimeout(600); await p.keyboard.press('KeyH'); await p.waitForTimeout(300);
  const cam = (dx, dy, dz, yaw, fov) => p.evaluate(([dx, dy, dz, yaw, fov]) => { const g = window.__game, me = g.me, P = g.PHOTO; P.x = me.x + dx; P.z = me.z - 6 + dz; P.y = g.groundH(me.x, me.z - 6) + dy; P.yaw = yaw; P.pitch = 0; P.fov = fov; }, [dx, dy, dz, yaw, fov]);
  await cam(0, 1.0, 6.5, 0, 55); await p.waitForTimeout(2500); await p.screenshot({ path: '/tmp/idle_front.png' });
  await cam(-0.5, 1.0, 3.2, 0, 40); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/idle_close.png' });
  await cam(-6.5, 1.0, 0, -Math.PI / 2, 55); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/idle_side.png' });
  await b.close(); })();
