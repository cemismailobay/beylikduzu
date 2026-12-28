// Trafik ve yayalar birlikte, sahte zamanla: ortalama hız, duran araba, yayaya değen araba, hesap süresi. node tools/trafik/akis.js [yer] [sn] ; eski hali: EKSORGU='&kapat=yayafren'
process.env.KUCUK ||= '1'; process.env.CHROME ||= '/opt/pw-browsers/chromium';
const { oyun, KOK, fs, path } = require('../arac/olc/ortak'), YER = process.argv[2] || 'perla', SN = +(process.argv[3] || 60);
(async () => {
  const degis = { 'game.js': Buffer.from(fs.readFileSync(path.join(KOK, 'game.js')).toString().replace('window.__game = {', 'window.__game = { stepPeds, updatePeds, stepTraffic, updateTraffic, dur: v => { paused = v; },')) };
  const { p, kapat } = await oyun({ tel: !!process.env.TEL, degis });
  const T = await p.evaluate(async ([YER, SN]) => { const g = window.__game, me = g.me, bek = ms => new Promise(r => setTimeout(r, ms)); let s = 7; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    const l = g.LMS.find(l => l.id === YER); g.GFX.ped = 3; g.teleport(...(YER === 'cadde' ? [2395, 172] : [l.x, l.z])); await bek(1500); g.dur(true); const dt = 1 / 30; for (let i = 0; i < 40; i++) { g.updateTraffic(me.x, me.z); g.updatePeds(me.x, me.z); if (i % 8 === 0) await bek(30); }
    let v = 0, n = 0, dur = 0, ms = 0, enMs = 0, kare = 0, deg = 0, yol = 0; const degen = new Set(), sert = [0, 0, 0], eski = new Map();
    for (let f = 0; f < SN * 30; f++) { if (f % 9 === 0) { g.updateTraffic(me.x, me.z); g.updatePeds(me.x, me.z); } for (const c of g.traffic) eski.set(c, c.v); const a = performance.now(); g.stepTraffic(dt); const b = performance.now() - a; ms += b; enMs = Math.max(enMs, b); kare++; g.stepPeds(dt); if (f % 6 === 0) await bek(4);
      for (const q of g.peds) if (q.st === 'walk' && g.onCarriage(q.x, q.z, -0.25)) yol++;
      for (const c of g.traffic) { if (!c.vis) continue; n++; v += c.v; if (c.v < 0.3) dur++; const fr = (eski.get(c) - c.v) / dt; if (fr > 1.5) sert[fr > 7 ? 2 : fr > 4 ? 1 : 0]++; if (c.v < 1.5) continue; const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), L = (g.CAR_SPECS?.[c.ty]?.L || 4.4) / 2;
        for (const q of g.peds) { if (q.st === 'dead') continue; const dx = q.x - c.x, dz = q.z - c.z; if (Math.abs(dx * fx + dz * fz) < L + 0.3 && Math.abs(dx * fz - dz * fx) < 1.35) { deg++; degen.add(c.id + '-' + q.id); } } } }
    return { yer: YER, 'ortalama hız m/s': +(v / n).toFixed(2), 'duran araba %': +(100 * dur / n).toFixed(1), 'yolda yaya kare': yol, 'yayaya değen araba': degen.size, 'değen kare': deg, 'fren kareleri hafif/orta/sert': sert.join('/'), 'ms/kare': +(ms / kare).toFixed(3), 'en uzun ms': +enMs.toFixed(1), araba: g.traffic.length, yaya: g.peds.length }; }, [YER, SN]);
  console.log(process.env.EKSORGU || 'yeni', JSON.stringify(T)); await kapat(); process.exit(0); })().catch(e => { console.log('HATA', e.stack.slice(0, 600)); process.exit(1); });
