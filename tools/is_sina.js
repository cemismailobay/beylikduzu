// İş kuralları sınavı (kurye, taksi), tam oyun (~1 dk): sh tools/srv.sh; node tools/is_sina.js [--tel] [--resim=klasör]
const { chromium } = require('playwright'), TEL = process.argv.includes('--tel'), D = (process.argv.find(a => a.startsWith('--resim=')) || '').slice(8);
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext(TEL ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1' } : { viewport: { width: 960, height: 540 } })).newPage();
  let hata = 0; const dogru = (ok, ad, ek = '') => { if (!ok) hata++; console.log(ok ? 'tamam ' : 'HATA  ', ad, ek); }, de = (f, a) => p.evaluate(f, a), bek = n => p.waitForTimeout(n), foto = ad => D && p.screenshot({ path: D + '/is_' + (TEL ? 'tel_' : '') + ad + '.png' });
  const olana = (f, ad, ms = 20000) => p.waitForFunction(f, null, { timeout: ms }).then(() => dogru(true, ad), () => dogru(false, ad)), yazi = () => de(() => document.getElementById('toast').textContent);
  p.on('pageerror', e => dogru(false, 'sayfa hatası', (e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => localStorage.setItem('bdz_q', 'orta'));
  await p.goto('http://localhost:8080/?peerhost=1'); await p.click('#bSolo'); await p.waitForSelector('#hud:not(.hidden)', { timeout: 200000 });
  await p.waitForSelector('#crt:not(.hidden)', { timeout: 60000 }); while (await p.locator('#crt:not(.hidden)').count()) { await de(() => [...document.querySelectorAll('#crt .cf .btn')].pop().click()); await bek(300); }
  const kur = () => de(() => { const g = window.__game; g.closeUI?.(); g.jobStart('kargo', 3); return { is: !!g.JOB(), para: g.ECO.money, araba: g.me.car?.ty }; });
  /* 1. görevde ışınlanma yok */
  let r = await kur(); dogru(r.is && r.araba === 'proace', 'kargo başladı, şirket aracı verildi', JSON.stringify(r));
  await p.keyboard.press('KeyM'); await bek(700); if (TEL) await de(() => document.getElementById('minimap').click()); await bek(700);
  await de(() => { const g = window.__game; g.haritaSec(g.haritaYerler().find(m => m.id === 'gorev')); }); await bek(300); await foto('isinlan');
  dogru(await de(() => document.getElementById('hGit').disabled && /ışınlanamazsın/.test(document.getElementById('hkAlt').textContent)), 'haritada ışınlan düğmesi kapalı');
  r = await de(async () => { const g = window.__game, a = [g.me.x, g.me.z]; await g.isinlan(g.haritaYerler().find(m => m.id === 'gorev')); return Math.hypot(g.me.x - a[0], g.me.z - a[1]); }); dogru(r < 5, 'ışınlanma olmadı', r.toFixed(1) + ' m, ' + await yazi());
  await de(() => document.getElementById('bmClose').click()); await bek(500);
  /* 2. araç patlayınca */
  let para = await de(() => { const g = window.__game; g.JOB().earned = 500; const m = g.ECO.money; g.explodeCar(g.me.car); return m; }); await olana(() => !window.__game.JOB(), 'araç patlayınca iş iptal'); dogru(await de(() => window.__game.ECO.money) === para, 'kasadaki para verilmedi', await yazi()); await foto('patladi');
  await olana(() => !window.__game.me.dead, 'yeniden doğdu');
  /* 3. ölünce */
  await bek(1000); r = await kur(); dogru(r.is, 'ikinci iş başladı'); await de(() => { const g = window.__game; window.__c = g.me.car; g.selfHurt(500); }); await olana(() => !window.__game.JOB(), 'ölünce iş iptal'); dogru(await de(() => window.__c.ph), 'şirket aracı kaldırıldı', await yazi()); await olana(() => !window.__game.me.dead, 'yeniden doğdu');
  r = await de(async () => { const g = window.__game, a = [g.me.x, g.me.z]; g.isinlan({ n: 'x', git: () => g.teleport(a[0] + 600, a[1]) }); await new Promise(r => setTimeout(r, 500)); return Math.hypot(g.me.x - a[0], g.me.z - a[1]); }); dogru(r > 300, 'iş bitince ışınlanma açık', r.toFixed(0) + ' m');
  console.log(hata ? hata + ' HATA' : 'HEPSİ TAMAM'); await b.close(); process.exitCode = hata ? 1 : 0; })();
