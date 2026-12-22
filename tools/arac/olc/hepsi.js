// Bütün dokulu arabaları tek oturumda, beyaz boyayla çeker (~40 sn): node hepsi.js [dusuk|orta] [tip,tip]  -> tools/arac/is/hepsi_<ayar>.jpg
const { IS, oyun, levha, path } = require('./ortak');
(async () => { const { b, p, kapat } = await oyun({ tel: true, kalite: process.argv[2] || 'dusuk' }); try {
  const T = await p.evaluate(() => { const g = window.__game; g.teleport(-1600, -1500); return Object.keys(g.CAR_SPECS).filter(t => g.CAR_SPECS[t].doku); }); console.log(T.join(' ')); await p.waitForTimeout(1200);
  const bas = (process.argv[3] || '').split(',').filter(Boolean), L = bas.length ? bas : T, R = []; let ilk = 1;
  for (const t of L) { await p.evaluate(t => { const g = window.__game; window.__o ||= [g.me.x + 4, g.me.z + 9]; if (window.__c) { window.__c.z -= 400; } window.__c = g.addCar(t, '#f4f4f4', window.__o[0], window.__o[1], 0); }, t);
    if (ilk) { ilk = 0; await p.waitForTimeout(400); await p.keyboard.press('KeyK'); await p.waitForTimeout(300); await p.keyboard.press('KeyH'); }
    for (const [ad, V] of [['ön', [2.4, 1.6, 3.9, -.13, 25]], ['arka', [-2.4, 1.6, -4.1, -.13, 25]]]) {
      await p.evaluate(([dx, y, dz, pt, f]) => { const g = window.__game, P = g.PHOTO, c = window.__c; c.driver = null; c.dA = [0, 0, 0, 0]; c.hl = 0; g.me.car = c; for (const k of ['v', 'thrIn']) Object.defineProperty(c, k, { get: () => 0, set() {}, configurable: true }); P.frz = 0; P.x = c.x + dx; P.z = c.z + dz; P.y = g.groundH(c.x, c.z) + y; P.yaw = Math.atan2(dx, dz); P.pitch = pt; P.fov = f; P.h = 13; P.hide = 1; document.body.classList.add('phHide'); }, V); await p.waitForTimeout(ad == 'ön' ? 900 : 350); R.push([await p.screenshot({ type: 'jpeg', quality: 88, scale: 'css' }), t + ' ' + ad]); } }
  const out = path.join(IS, 'hepsi_' + (process.argv[2] || 'dusuk') + '.jpg'); await levha(b, R, out, 4, 2000); console.log(out); } finally { await kapat(); } })().catch(e => { console.log('HATA', e.message.slice(0, 500)); process.exit(1); });
