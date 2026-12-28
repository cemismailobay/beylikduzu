// İş sınavı, tam oyun: sh tools/srv.sh; node tools/is_sina.js [kural|taksi] [--tel] [--resim=klasör]. İkisi yan yana çalışabilir (~1 dk)
const { chromium } = require('playwright'), TEL = process.argv.includes('--tel'), D = (process.argv.find(a => a.startsWith('--resim=')) || '').slice(8);
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await (await b.newContext(TEL ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1' } : { viewport: { width: 960, height: 540 } })).newPage();
  let hata = 0; const dogru = (ok, ad, ek = '') => { if (!ok) hata++; console.log(ok ? 'tamam ' : 'HATA  ', ad, ek); }, de = (f, a) => p.evaluate(f, a), bek = n => p.waitForTimeout(n), foto = ad => D && p.screenshot({ path: D + '/is_' + (TEL ? 'tel_' : '') + ad + '.png' });
  const olana = (f, ad, ms = 20000) => p.waitForFunction(f, null, { timeout: ms }).then(() => dogru(true, ad), () => dogru(false, ad)), yazi = () => de(() => document.getElementById('toast').textContent);
  p.on('pageerror', e => dogru(false, 'sayfa hatası', (e.stack || e.message).slice(0, 300)));
  await p.addInitScript(() => localStorage.setItem('bdz_q', 'orta'));
  await p.goto('http://localhost:8080/?peerhost=1'); await p.click('#bSolo'); await p.waitForSelector('#hud:not(.hidden)', { timeout: 200000 });
  await p.waitForSelector('#crt:not(.hidden)', { timeout: 60000 }); while (await p.locator('#crt:not(.hidden)').count()) { await de(() => [...document.querySelectorAll('#crt .cf .btn')].pop().click()); await bek(300); }
  if (!process.argv.includes('taksi')) {
  const kur = () => de(() => { const g = window.__game; g.closeUI?.(); g.jobStart('kargo', 3); return { is: !!g.JOB(), para: g.ECO.money, araba: g.me.car?.ty }; });
  /* 1. görevde ışınlanma yok */
  let r = await kur(); dogru(r.is && r.araba === 'proace', 'kargo başladı, şirket aracı verildi', JSON.stringify(r));
  await p.keyboard.press('KeyM'); await bek(700); if (TEL) await de(() => document.getElementById('minimap').click()); await bek(700);
  await de(() => { const g = window.__game; g.haritaSec(g.haritaYerler().find(m => m.id === 'perla')); }); await bek(300); await foto('isinlan');
  dogru(await de(() => document.getElementById('hGit').disabled && /ışınlanamazsın/.test(document.getElementById('hkAlt').textContent)), 'haritada ışınlan düğmesi kapalı');
  r = await de(async () => { const g = window.__game, a = [g.me.x, g.me.z]; await g.isinlan(g.haritaYerler().find(m => m.id === 'gorev')); return Math.hypot(g.me.x - a[0], g.me.z - a[1]); }); dogru(r < 5, 'ışınlanma olmadı', r.toFixed(1) + ' m, ' + await yazi());
  await de(() => document.getElementById('bmClose').click()); await bek(500);
  /* 2. araç patlayınca */
  let para = await de(() => { const g = window.__game; g.JOB().earned = 500; const m = g.ECO.money; g.explodeCar(g.me.car); return m; }); await olana(() => !window.__game.JOB(), 'araç patlayınca iş iptal'); dogru(await de(() => window.__game.ECO.money) === para, 'kasadaki para verilmedi', await yazi()); await foto('patladi');
  await olana(() => !window.__game.me.dead, 'yeniden doğdu');
  /* 3. ölünce */
  await bek(1000); r = await kur(); dogru(r.is, 'ikinci iş başladı'); await de(() => { const g = window.__game; window.__c = g.me.car; g.selfHurt(500); }); await olana(() => !window.__game.JOB(), 'ölünce iş iptal'); dogru(await de(() => window.__c.ph), 'şirket aracı kaldırıldı', await yazi()); await olana(() => !window.__game.me.dead, 'yeniden doğdu');
  r = await de(async () => { const g = window.__game, a = [g.me.x, g.me.z]; const [x, z] = Math.hypot(g.LM.marmara[0] - a[0], g.LM.marmara[1] - a[1]) > 900 ? g.LM.marmara : g.LM.perla; g.isinlan({ n: 'x', git: () => g.teleport(x, z) }); await new Promise(r => setTimeout(r, 500)); return Math.hypot(g.me.x - a[0], g.me.z - a[1]); }); dogru(r > 300, 'iş bitince ışınlanma açık', r.toFixed(0) + ' m, ' + await yazi());
  }
  if (!process.argv.includes('kural')) {
  /* taksi: arabayı yolcunun yanına koyar, durunca binmesini ve inmesini bekler */
  const yanas = i => de(i => { const g = window.__game, P = g.JOB().list[i], c = g.me.car, r = g.nearRoad(P.x, P.z, 20), L = Math.hypot(P.x - r.px, P.z - r.pz) || 1; c.x = g.me.x = P.x - (P.x - r.px) / L * 3.2; c.z = g.me.z = P.z - (P.z - r.pz) / L * 3.2; c.yaw = r.ang; c.v = c.kx = c.kz = 0; }, i), tikla = q => de(q => document.querySelector(q).click(), q);
  await de(() => { const g = window.__game, [x, z] = g.LM.taksi; g.teleport(x, z); }); await bek(1500);
  if (TEL) dogru(await de(() => document.getElementById('tIs').dataset.ik) === 'taksi', 'telefonda taksi düğmesi');
  await foto('durak'); if (TEL) await de(() => { const b = document.getElementById('tIs'); for (const t of ['pointerdown', 'pointerup', 'click']) b.dispatchEvent(new PointerEvent(t, { bubbles: true })); }); else await p.keyboard.press('KeyE'); await p.waitForSelector('#bizp:not(.hidden) [data-js]', { timeout: 8000 }).catch(() => dogru(false, 'durak menüsü')); await foto('menu'); await tikla('[data-js="0"]'); await bek(600);
  let r = await de(() => { const g = window.__game, J = g.JOB(); return { ty: g.me.car?.ty, own: g.me.car?.own, n: J?.list.length, pay: J?.list[1].pay, d: J?.list[1].d }; }); dogru(r.ty === 'taxi' && r.own === 'job_taksi' && r.n === 5, 'durağın taksisiyle başladı', JSON.stringify(r)); dogru(r.pay === Math.round((110 + r.d * .42) * .6), 'sahibine %40', r.pay + ' TL');
  await yanas(0); await olana(() => window.__game.JOB()?.yc, 'yolcu bindi'); await foto('bindi'); await yanas(1); await olana(() => window.__game.JOB()?.i === 2, 'yolcu indi, ücret kasada'); r = await yazi(); dogru(/Yolcu indi/.test(r), 'ücret yazısı', r); await foto('indi');
  await yanas(2); await olana(() => window.__game.JOB()?.yc, 'ikinci yolcu bindi'); await yanas(3); await olana(() => window.__game.JOB()?.i === 4, 'ikinci yolcu indi');
  r = await de(() => { const g = window.__game, P = g.JOB().list[4], c = g.me.car; window.__m = g.ECO.money; window.__k = g.JOB().earned; c.x = g.me.x = P.x; c.z = g.me.z = P.z; c.v = 0; return window.__k; }); await olana(() => !window.__game.JOB(), 'durağa dönünce vardiya bitti'); dogru(await de(() => window.__game.ECO.money - window.__m === window.__k + Math.round(window.__k * .1)), 'kasa + %10 hesaba yattı', r + ' TL'); dogru(await de(() => !window.__game.me.car), 'taksi teslim edildi');
  /* kendi arabası: ücretin tamamı; yolculu araba patlarsa iptal */
  await de(() => { const g = window.__game, o = { u: 'sinav', ty: 'hatch', col: '#c33', rim: g.CAR_SPECS.hatch.rim, eng: 0, pl: '34 SNV 34' }; (g.ECO.garage ||= []).push(o); g.spawnOwned(o, g.LM.taksi[0], g.LM.taksi[1] + 12, 0); }); await bek(800); await de(() => window.__game.jobStart('taksi', 2)); await bek(300);
  r = await de(() => { const g = window.__game, P = g.JOB().list[1]; return { own: g.me.car.own, rent: g.JOB().rent, pay: P.pay, d: P.d }; }); dogru(r.own === 'sinav' && !r.rent && r.pay === Math.round(110 + r.d * .42), 'kendi arabanla ücretin tamamı', JSON.stringify(r));
  await yanas(0); await olana(() => window.__game.JOB()?.yc, 'yolcu kendi arabana bindi'); await de(() => { const g = window.__game; g.explodeCar(g.me.car); }); await olana(() => !window.__game.JOB(), 'yolculu araba patlayınca iptal'); await olana(() => !window.__game.me.dead, 'yeniden doğdu'); dogru(await de(() => window.__game.YOLCU.length) === 0, 'ortada yolcu kalmadı');
  /* çalıntı araba sayılmaz; haritadan bırakma */
  await de(() => { const g = window.__game, c = g.addCar('sedan', '#888', g.me.x + 6, g.me.z, 0); g.enterCar(c); g.jobStart('taksi', 2); }); await bek(400); dogru(await de(() => window.__game.JOB().rent), 'çalıntı arabayla gelene durağın taksisi verildi');
  await yanas(0); await olana(() => window.__game.JOB()?.yc, 'yolcu bindi (3)'); await de(() => { const g = window.__game; document.getElementById('minimap').click(); g.haritaSec(g.haritaYerler().find(m => m.id === 'gorev')); }); await bek(300); dogru(await de(() => document.getElementById('hGit').textContent) === 'İşi bırak', 'haritada İşi bırak'); await foto('birak'); await tikla('#hGit'); await bek(300); dogru(await de(() => !window.__game.JOB()), 'haritadan iş bırakıldı', await yazi());
  }
  console.log(hata ? hata + ' HATA' : 'HEPSİ TAMAM'); await b.close(); process.exitCode = hata ? 1 : 0; })();
