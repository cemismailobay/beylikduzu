// node ev.js 'expr' : oyunu yükle, ifadeyi değerlendir (window.__game = g)
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
  const p = await (await b.newContext({ viewport: { width: 640, height: 400 } })).newPage(); p.on('pageerror', e => console.log('ERR', (e.stack || e.message).slice(0, 400)));
  p.on('console', m => { const t = m.text(); if (m.type() === 'error' || m.type() === 'warning' || /yol ağı|tabela/.test(t)) console.log('C', t.slice(0, 400)); });
  await p.addInitScript(() => { localStorage.setItem('bdz_q', 'orta'); });
  await p.goto('http://localhost:8080/?peerhost=1'); await p.fill('#name', 'yolcu'); await p.fill('#pass', '1234'); await p.click('#bSolo');
  await p.waitForSelector('#hud:not(.hidden)', { timeout: 240000 });
  for (const e of process.argv.slice(2)) console.log(JSON.stringify(await p.evaluate('(async()=>{const g=window.__game;' + e + '})()')).slice(0, 3000));
  await b.close(); })();
