// SABİT BAKIŞLAR: grafik değişikliğinden önce ve sonra aynı noktalardan çizim, üçgen, doku belleği ve resim. Kart gerekmez (sayılar geçerli, FPS değil).
//   CHROME=/opt/pw-browsers/chromium node tools/arac/olc/bakis.js tel|pc orta|yuksek|dusuk etiket      YER=sokak,gece yalnız o noktalar · EKSORGU='&kapat=cephe,hiz' parçayı kapatır
//   iki etiketi yan yana:  node tools/arac/olc/bakis.js kiyas etiket1 etiket2     Çıktı: tools/arac/is/bakis/
const { oyun, IS, fs, path, baslat, levha } = require('./ortak'), [, , mod, kal, et] = process.argv, D = path.join(IS, 'bakis'); fs.mkdirSync(D, { recursive: true });
const N = [['perla', -640, -2322, null, 13], ['sokak', 800, -900, null, 13], ['e5', 3270, -1180, null, 13], ['marmara', 272, -1126, 1.6, 13], ['uzak', 2395, 172, 0, 13], ['aksam', 800, -900, null, 17.5], ['gece', 272, -1126, 1.6, 23], ['sahil', -3081, -386, null, 13], ['agac', 716, -2054, null, 13], ['agac2', -553, -2735, null, 15]];
const oku = e => JSON.parse(fs.readFileSync(path.join(D, e + '.json')));
(async () => {
  if (mod === 'kiyas') { const A = oku(kal), B = oku(et), K = []; for (const a of A) { const b = B.find(q => q.ad === a.ad); if (!b) continue; const f = (x, y) => `${x} → ${y} (%${((y / x - 1) * 100).toFixed(1)})`; console.log(a.ad.padEnd(8), 'çizim', f(a.cizim, b.cizim).padEnd(24), 'üçgen', f(a.ucgen, b.ucgen).padEnd(34), 'doku MB', a.dokuMB, '→', b.dokuMB); for (const [e, q] of [[kal, a], [et, b]]) K.push([path.join(D, `${e}_${q.ad}.jpg`), `${e} ${q.ad} ${q.cizim} çizim ${Math.round(q.ucgen / 1000)}k`]); }
    const b = await baslat(); await levha(b, K, path.join(D, `kiyas_${kal}_${et}.jpg`), 2, 1700); await b.close(); return; }
  const { p, kapat } = await oyun({ tel: mod === 'tel', kalite: kal, once: () => { const R = window.requestAnimationFrame.bind(window), K = window.__kr = { on: 0, n: 0, c: 0, t: 0 }; window.requestAnimationFrame = f => R(t => { const I = window.__game?.renderer?.info; if (K.on && I) { I.autoReset = false; I.reset(); } f(t); if (K.on && I && I.render.calls > 5) { K.n++; K.c += I.render.calls; K.t += I.render.triangles; } }); } });
  try { await p.evaluate(() => { const g = window.__game; g.GFX.auto = g.GFX.fps = g.GFX.traf = g.GFX.ped = 0; }); const S = [];
    for (const [ad, x, z, yaw, h] of N.filter(q => !process.env.YER || process.env.YER.split(',').includes(q[0]))) {
      const o = await p.evaluate(async ([x, z, yaw, h]) => { const g = window.__game, W = ms => new Promise(r => setTimeout(r, ms)); window.__todH = h;
        if (yaw === null) { let b = null; for (const { R } of g.RN.edges) for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i], d = Math.hypot(ax - x, az - z); if (Math.hypot(bx - ax, bz - az) > 8 && (!b || d < b[0])) b = [d, ax, az, Math.atan2(bx - ax, bz - az)]; } x = b[1]; z = b[2]; yaw = b[3] + Math.PI; }
        g.teleport(x, z); await W(300); g.me.yaw = yaw; g.me.pitch = -.05;
        /* çevre çizilmeden yerleşir (kartsız makinede kare 5 FPS, bina ayrıntısı yetişmiyor ve koşudan koşuya %10-15 fark çıkıyordu): sahne 1,5 sn değişmeyene kadar, en çok 12 sn */
        const cz = g.composer || g.renderer, eski = cz.render; cz.render = () => {}; const say = () => { let n = 0; for (const c of g.scene.children) if (c.visible) n += 1 + c.children.length; return n; }; for (let k = 0, son = -1, dur = 0; k < 24 && dur < 3; k++) { await W(500); const n = say(); dur = n === son ? dur + 1 : 0; son = n; } cz.render = eski; await W(1200);
        const I = g.renderer.info, K = window.__kr; Object.assign(K, { on: 1, n: 0, c: 0, t: 0 }); while (K.n < 4) await W(200); K.on = 0; I.autoReset = true;
        let mb = 0; const T = new Set(); g.scene.traverse(m => { for (const t of [].concat(m.material || [])) for (const k in t) { const q = t[k]; if (q?.isTexture && !T.has(q)) { T.add(q); const i = q.image || {}; mb += (q.mipmaps?.[0]?.data ? q.mipmaps.reduce((a, l) => a + l.data.byteLength, 0) : (i.width || 0) * (i.height || 0) * (i.depth || 1) * 4 * 1.33) / 1e6; } } });
        return { cizim: Math.round(K.c / K.n), ucgen: Math.round(K.t / K.n), geo: I.memory.geometries, doku: I.memory.textures, dokuMB: Math.round(mb), prog: I.programs.length }; }, [x, z, yaw, h]);
      await p.screenshot({ path: path.join(D, `${et}_${ad}.jpg`), type: 'jpeg', quality: 90, scale: 'css' }); S.push({ ad, ...o }); console.log(JSON.stringify(S.at(-1))); }
    fs.writeFileSync(path.join(D, et + '.json'), JSON.stringify(S)); } finally { await kapat(); }
})().catch(e => { console.log('HATA', String(e.message).slice(0, 400)); process.exit(1); });
