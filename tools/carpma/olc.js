// Oyuncunun arabası yayaya çarpıyor mu, gerçek oyun kodu, sahte zamanla: node tools/carpma/olc.js [git ref ya da -]
process.env.KUCUK ||= '1'; process.env.CHROME ||= '/opt/pw-browsers/chromium';
const { oyun, KOK, fs, path } = require('../arac/olc/ortak'), { execFileSync } = require('child_process'); const ref = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : '';
(async () => {
  const oku = f => ref ? execFileSync('git', ['show', ref + ':' + f], { cwd: KOK, maxBuffer: 1e8 }) : fs.readFileSync(path.join(KOK, f));
  const degis = { 'game.js': Buffer.from(oku('game.js').toString().replace('window.__game = {', 'window.__game = { stepPeds, newPed, dropPed, updateTraffic, get TG() { return TG; }, dur: v => { paused = v; },')) }; if (ref) degis['index.html'] = oku('index.html');
  const { p, kapat } = await oyun({ tel: !!process.env.TEL, degis });
  const T = await p.evaluate(async () => { const g = window.__game, me = g.me, bek = ms => new Promise(r => setTimeout(r, ms)); g.teleport(2395, 172); await bek(1500); g.dur(true); g.updateTraffic(me.x, me.z);
    let en = null; g.TG.ways.forEach((w, wi) => { if (w.br) return; for (let i = 0; i + 1 < w.R.length; i++) { const [a, b] = [w.R[i], w.R[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = Math.hypot(a[0] - me.x, a[1] - me.z); if (L > 70 && (!en || d < en.d)) en = { a, b, L, d }; } });
    const ux = (en.b[0] - en.a[0]) / en.L, uz = (en.b[1] - en.a[1]) / en.L, c = g.cars.find(c => c && !g.CAR_SPECS[c.ty].moto), S = g.CAR_SPECS[c.ty]; for (const o of g.traffic) o.vis = false; for (const o of g.cars) if (o && o !== c) o.vis = false; c.vis = true; me.car = c;
    /* yan: arabanın ekseninden m; hareket: yaya gezinen (kaçabilen) yaya mı */
    const dene = (kmh, yan, gez, fps = 60, geri = 0, sv = 5) => { while (g.peds.length) g.dropPed(0); const v = kmh / 3.6, dt = 1 / fps, on = (geri ? -S.r : S.f) + 14, yon = geri ? -1 : 1; c.yaw = Math.atan2(ux, uz) + (geri ? Math.PI : 0); c.x = en.a[0] + ux * 4; c.z = en.a[1] + uz * 4; c.v = v * yon; c.kx = c.kz = 0;
      const X = c.x + ux * on + uz * yan, Z = c.z + uz * on - ux * yan, q = g.newPed(X, Z, '#555', sv); q.sp = 0; q.walker = gez; q.end = 99; q.dx = uz; q.dz = -ux; let vurdu = null, it = 0;
      for (let f = 0; f < fps * 40 / v; f++) { c.x += ux * v * dt; c.z += uz * v * dt; c.v = v * yon; const a = [q.x, q.z]; g.stepPeds(dt); if (q.st !== 'walk' && !vurdu) { vurdu = q.st; break; } it = Math.max(it, (q.x - X) * ux + (q.z - Z) * uz); }
      return vurdu ? 'ÇARPTI (' + vurdu + ')' : 'çarpmadı, ' + it.toFixed(1) + ' m itti'; };
    const cik = { araba: c.ty }; for (const v of [10, 20, 40, 60, 90, 140]) cik[v + ' km/sa'] = { 'tam ortadan': dene(v, 0, false), 'yarım kapaktan': dene(v, 0.6, false), '30 FPS': dene(v, 0.2, false, 30), 'geri geri': v < 30 ? dene(v, 0.2, false, 60, 1) : '-' };
    for (const v of [30, 60, 100]) { let n = 0; for (let k = 0; k < 24; k++) n += /ÇARPTI/.test(dene(v, (k % 7 - 3) * 0.25, true, 60, 0, k)); cik[v + ' km/sa, kaçabilen yaya'] = n + ' / 24 çarptı'; } return cik; });
  for (const k in T) console.log(k, JSON.stringify(T[k])); await kapat(); process.exit(0); })().catch(e => { console.log('HATA', e.stack.slice(0, 600)); process.exit(1); });
