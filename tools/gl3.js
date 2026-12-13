// node gl3.js out.png : AK aim/low + DE aim/low yakın çekim, 4 açı (kendi kameramızla)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 800, height: 500 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'yuksek'); window.__todH = 13; }); await p.goto('http://localhost:8080/'); await p.fill('#name', 'gunl'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 }); await p.waitForTimeout(1500);
  for (let i = 0; i < 5; i++) { const d = await p.evaluate(() => window.__game.dbgP()); if (d.ST) { await p.keyboard.press('Escape'); await p.waitForTimeout(800); } else if (d.paused) { await p.click('#pResume').catch(() => {}); await p.waitForTimeout(600); } else break; }
  await p.evaluate(() => { const g = window.__game; g.teleport(-1600, -1500); g.me.yaw = 0; }); await p.waitForTimeout(1500);
  const set = JSON.parse(process.argv[3] || '[[1,1],[1,0],[3,1],[3,0]]');
  await p.evaluate(set => { const g = window.__game, me = g.me; window.__L = []; g.mesh.visible = false;
    for (let i = 0; i < set.length; i++) { const L = Object.assign(g.charLook(2000 + i * 53), { body: 1 }); const ch = g.makeChar('#455a64', g.SKIN[i % 5], L); ch.position.set(me.x + i * 3, 0, me.z - 30); ch.rotation.y = 0; g.scene.add(ch); window.__L.push([ch, ...set[i]]); }
    (function an() { for (const [ch, w, k] of window.__L) { g.animChar(ch, 0, 0, 0.016); g.showGun(ch, w); g.aimPose(ch, w, 0, k); } requestAnimationFrame(an); })(); }, set);
  await p.waitForTimeout(4000);
  const urls = await p.evaluate(() => { const g = window.__game, T = g.THREE, r = g.renderer, out = []; const cam = new T.PerspectiveCamera(28, 1.6, 0.05, 300);
    const views = [[0, 1.3, 3.2], [2.8, 1.5, 1.2], [-2.6, 1.6, -1.6], [0.9, 1.9, -2.6]];
    for (const [ch] of window.__L) for (const v of views) { const c = ch.position; cam.position.set(c.x + v[0], c.y + v[1] + g.terrH(c.x, c.z) - g.TERR.P[3], c.z + v[2]); cam.lookAt(c.x, c.y + 1.15 + g.terrH(c.x, c.z) - g.TERR.P[3], c.z); cam.updateMatrixWorld(); r.setRenderTarget(null); r.render(g.scene, cam); out.push(r.domElement.toDataURL('image/jpeg', 0.85)); }
    return out; });
  const fs = require('fs'); urls.forEach((u, i) => fs.writeFileSync(`/tmp/gl3/${i}.jpg`, Buffer.from(u.split(',')[1], 'base64')));
  await b.close(); })();
