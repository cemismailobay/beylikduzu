/* BELLEK SIZINTISI: aynı 10 yere tur tur gidilir, her turda başlangıca dönülüp çöp toplanır. Sayılar turdan tura artıyorsa bir şey geri verilmiyor.
   CHROME=/opt/pw-browsers/chromium KUCUK=2 EKSORGU='&bolge=1' node tools/arac/olc/bellek.js [pc|tel] [tur] */
const { oyun } = require('./ortak'), [, , mod = 'pc', tur = 4] = process.argv;
const YER = [[2239, -1405], [-782, -1629], [-3117, -1994], [800, -900], [272, -1126], [3270, -1180], [-640, -2322], [2395, 172], [-3081, -386], [1885, -1690]];
(async () => { const { p, kapat } = await oyun({ tel: mod === 'tel' }); try { const s = await p.context().newCDPSession(p); await s.send('HeapProfiler.enable'); const ilk = [];
  for (let t = 0; t <= +tur; t++) { if (t) for (const y of YER) { await p.evaluate(([x, z]) => window.__game.teleport(x, z), y); await p.waitForTimeout(1500); }
    await p.evaluate(() => window.__game.teleport(800, -900)); await p.waitForTimeout(4000); await s.send('HeapProfiler.collectGarbage'); await s.send('HeapProfiler.collectGarbage');
    const o = await p.evaluate(() => { const g = window.__game, I = g.renderer.info, m = performance.memory; let n = 0; g.scene.traverse(() => n++); return { mb: +(m.usedJSHeapSize / 1e6).toFixed(1), geo: I.memory.geometries, doku: I.memory.textures, prog: I.programs.length, nesne: n, dom: document.querySelectorAll('*').length }; }); o.dinleyici = (await s.send('Memory.getDOMCounters')).jsEventListeners; console.log(mod, 'tur', t, JSON.stringify(o)); }
} finally { await kapat(); } })().catch(e => { console.log('HATA', e.message.slice(0, 300)); process.exit(1); });
