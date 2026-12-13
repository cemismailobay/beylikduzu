const { chromium } = require('playwright');
// node tunshot.js x z  -> /tmp/tun_<i>.png : oyuncu tünel/alt geçit içinde, 4 yöne bakış (TPS)
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 900, height: 500 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'orta'); window.__todH = 13; }); await p.goto('http://localhost:8080/'); await p.fill('#name', 'tunt'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 }); await p.waitForTimeout(1500);
  for (let i = 0; i < 5; i++) { const d = await p.evaluate(() => window.__game.dbgP()); if (d.ST) { await p.keyboard.press('Escape'); await p.waitForTimeout(800); } else if (d.paused) { await p.click('#pResume').catch(() => {}); await p.waitForTimeout(600); } else break; }
  const L = JSON.parse(process.argv[2]), tag = process.argv[3] || "a"; const x = L[0][0], z = L[0][1];
  await p.evaluate(([x, z]) => { const g = window.__game; g.teleport(x, z); }, [x, z]); await p.waitForTimeout(2500);
  const yaws = L;
  for (let i = 0; i < yaws.length; i++) { await p.evaluate(([x, z, yw, i, ee]) => { const g = window.__game, me = g.me; me.x = x; me.z = z; me.y = g.groundH(x, z, ee ?? -6); me.vy = 0; me.yaw = yw; me.pitch = i === 4 ? 0.35 : -0.05; }, [yaws[i][0], yaws[i][1], yaws[i][2], i, yaws[i][3]]);
    await p.waitForTimeout(1300); await p.screenshot({ path: `/tmp/tun_${tag}${i}.png` }); }
  console.log(await p.evaluate(() => { const g = window.__game; return JSON.stringify([g.me.y, g.camera.position.y]); }));
  await b.close(); })();
