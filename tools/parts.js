// parçalı araba: kapılar açık, parça kopması, enkaz, patlama
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 1000, height: 560 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  p.on('console', m => { if (m.type() === 'error' || /warn/.test(m.type()) && /shader|WebGL|GL_/.test(m.text())) console.log('C', m.text().slice(0, 400)); });
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'orta'); window.__todH = 13; }); const t0 = Date.now(); await p.goto('http://localhost:8080/?peerhost=1'); await p.fill('#name', 'parca'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 }); console.log('load s', (Date.now() - t0) / 1000); await p.waitForTimeout(1500);
  for (let i = 0; i < 5; i++) { const d = await p.evaluate(() => window.__game.dbgP()); if (d.ST) { await p.keyboard.press('Escape'); await p.waitForTimeout(800); } else if (d.paused) { await p.click('#pResume').catch(() => {}); await p.waitForTimeout(600); } else break; }
  await p.evaluate(() => window.__game.teleport(-1600, -1500)); await p.waitForTimeout(2000);
  const tys = process.argv[2] ? process.argv[2].split(',') : ['sedan', 'hatch', 'suv', 'pickup', 'xc90', 'cla', 'proace', 'minibus'];
  console.log(await p.evaluate(tys => { const g = window.__game, me = g.me; window.__L = []; tys.forEach((ty, i) => { const c = g.addCar(ty, ['#c0392b', '#2471a3', '#f4f4f4', '#2f6b48', '#121315', '#6b6e72', '#2f3b25', '#f2c200'][i % 8], me.x + 4, me.z + 6 + i * 6.5, 0); c.dA = [1, 1, 1, 1]; window.__L.push(c); });
    const G = g.CARG.sedan; return JSON.stringify({ pb: G.pb.map((b, i) => b ? i : null).filter(x => x), tris: G.paint.attributes.position.count / 3, det: G.detail.attributes.position.count / 3, ins: G.inside.attributes.position.count / 3 }); }, tys));
  await p.keyboard.press('KeyK'); await p.waitForTimeout(600); await p.keyboard.press('KeyH'); await p.waitForTimeout(300);
  const cam = async (i, dx, dz, y, yaw, pitch) => p.evaluate(([i, dx, dz, y, yaw, pitch]) => { const P = window.__game.PHOTO, c = window.__L[i]; P.x = c.x + dx; P.z = c.z + dz; P.y = window.__game.groundH(c.x, c.z) + y; P.yaw = Math.atan2(dx, dz) + yaw; P.pitch = pitch; P.fov = 50; P.hide = 1; document.body.classList.add('phHide'); }, [i, dx, dz, y, yaw, pitch]);
  // her tür: yandan (sağ taraf, kapılar açık) çapraz bakış
  for (let i = 0; i < tys.length; i++) { await cam(i, 5.5, 4.5, 2.2, 0, -0.2); await p.waitForTimeout(1800); await p.screenshot({ path: '/tmp/pt_' + tys[i] + '.png' }); }
  // kopma: sedan
  await p.evaluate(() => { const g = window.__game, c = window.__L[0]; c.dA = [0, 0, 0, 0]; for (const q of [1, 5, 6, 8, 12, 4]) g.partOff(c, q, false); return g.DEBRIS.length; }).then(n => console.log('debris', n));
  await cam(0, 6, 5, 2.4, 0, -0.25); await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/pt_fly.png' });
  await p.waitForTimeout(4000); await p.screenshot({ path: '/tmp/pt_off.png' });
  console.log('rest', await p.evaluate(() => JSON.stringify(window.__game.DEBRIS.map(d => [d.rest, +d.m.position.y.toFixed(2), +(d.m.position.y - window.__game.groundH(d.m.position.x, d.m.position.z)).toFixed(2)]))));
  await cam(0, -6, 5.5, 2.4, 0, -0.25); await p.waitForTimeout(1500); await p.screenshot({ path: '/tmp/pt_off2.png' });
  // patlama: hatch
  await p.evaluate(() => window.__game.explodeCar(window.__L[1])); await cam(1, 9, 7, 4, 0, -0.25); await p.waitForTimeout(300); await p.screenshot({ path: '/tmp/pt_boom.png' }); await p.waitForTimeout(5000); await p.screenshot({ path: '/tmp/pt_boom2.png' });
  console.log('final', await p.evaluate(() => JSON.stringify({ deb: window.__game.DEBRIS.length, pm: window.__L.map(c => c.pm || 0), perf: window.__game.perf() })));
  await b.close(); })();
