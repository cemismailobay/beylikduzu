// FPS ölçümü: sayfa açılmadan önce (initScript) yüklenir. Sonra: __olc.basla({kal:'orta'}) ile oyuna gir, __olc.kos([...]) ile ölç, __olc.son ile oku. Yöntem: YONTEM.md
(() => {
  const R = window.requestAnimationFrame.bind(window), W = ms => new Promise(r => setTimeout(r, ms)), K = { on: 0, F: [], q: [], son: 0 };
  let gl, EX;
  // Oyunun her karesi: kare arası (ms), işlemci (geri çağırma süresi), ekran kartı (GPU süre sorgusu), çizim, üçgen
  window.requestAnimationFrame = f => R(t => {
    const g = window.__game, I = g?.renderer?.info; if (!K.on || !I) return f(t);
    if (!gl) { gl = g.renderer.getContext(); EX = gl.getExtension('EXT_disjoint_timer_query_webgl2'); }
    I.autoReset = false; I.reset(); const q = EX && gl.createQuery(); if (q) gl.beginQuery(EX.TIME_ELAPSED_EXT, q);
    const a = performance.now(); f(t); const b = performance.now(); if (q) gl.endQuery(EX.TIME_ELAPSED_EXT);
    if (I.render.calls) { K.F.push([K.son ? t - K.son : 0, b - a, I.render.calls, I.render.triangles]); K.son = t; if (q) K.q.push(q); } else if (q) gl.deleteQuery(q);
  });
  const yuz = (A, p) => A.length ? +[...A].sort((a, b) => a - b)[Math.min(A.length - 1, Math.floor(A.length * p))].toFixed(1) : null, ort = A => A.length ? +(A.reduce((a, b) => a + b, 0) / A.length).toFixed(1) : null;
  async function say(ms) { // ms boyunca oyunun karelerini say
    Object.assign(K, { on: 1, F: [], q: [], son: 0 }); await (typeof ms === 'number' ? W(ms) : ms()); K.on = 0; const I = window.__game.renderer.info; I.autoReset = true; await W(300);
    const kopuk = EX && gl.getParameter(EX.GPU_DISJOINT_EXT), G = []; for (const q of K.q) { if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) G.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(q); }
    const F = K.F.slice(1), D = F.map(q => q[0]), top = D.reduce((a, b) => a + b, 0);
    return { fps: +(D.length / top * 1000).toFixed(1), kare: ort(D), p50: yuz(D, .5), p99: yuz(D, .99), uzun: yuz(D, 1), gec: D.filter(d => d > 34).length, n: D.length, islemci: ort(F.map(q => q[1])), kart: kopuk ? null : ort(G), cizim: Math.round(ort(F.map(q => q[2]))), binucgen: Math.round(ort(F.map(q => q[3])) / 1000), olcek: window.__game.dynR, ekran: window.__game.dbgP().ui /* true: menü ya da karakter ekranı açık, ölçüm GEÇERSİZ */ };
  }
  // sabit yerler: [ad, x, z, yaw]; yaw null: en yakın yolun başına konur, yol boyunca bakar (hep aynı nokta)
  const YER = [['perla', -640, -2322, null], ['sokak', 800, -900, null], ['e5', 3270, -1180, null], ['marmara', 272, -1126, 1.6], ['innovia', -2552, -3408, 0]];
  const yol = (x, z) => { let b = null; for (const { R } of window.__game.RN.edges) for (let i = 1; i < R.length; i++) { const [ax, az] = R[i - 1], [bx, bz] = R[i], d = Math.hypot(ax - x, az - z); if (Math.hypot(bx - ax, bz - az) > 8 && (!b || d < b[0])) b = [d, ax, az, Math.atan2(bx - ax, bz - az)]; } return [b[1], b[2], b[3] + Math.PI]; };
  async function yaya([ad, x, z, yaw], saat, sn = 3) { const g = window.__game; if (g.me.car) { g.toggleCar(true); await W(300); } if (yaw === null) [x, z, yaw] = yol(x, z); window.__todH = saat; g.teleport(x, z); await W(300); g.me.yaw = yaw; g.me.pitch = -.05; await W(5000); return { is: 'yaya', ad, saat, ...await say(sn * 1000) }; }
  // tools/fpsbench.js rota() ile aynı: en kısa yol
  function rota(x0, z0, x1, z1, E = window.__game.RN.edges) { const k = p => Math.round(p[0]) + ',' + Math.round(p[1]), G = new Map(), P = new Map(), ek = (a, b, R, d) => { const q = k(a); P.set(q, a); (G.get(q) || G.set(q, []).get(q)).push([k(b), R, d]); };
    for (const { R } of E) { let d = 0; for (let i = 1; i < R.length; i++) d += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); ek(R[0], R[R.length - 1], R, d); ek(R[R.length - 1], R[0], R.slice().reverse(), d); }
    const yakin = (x, z) => [...P].reduce((m, [q, p]) => { const d = Math.hypot(p[0] - x, p[1] - z); return d < m[1] ? [q, d] : m; }, ['', 1e9])[0], a = yakin(x0, z0), D = new Map([[a, 0]]), V = new Map(), S = new Set([a]), bit = new Set();
    while (S.size) { let u, m = 1e12; for (const q of S) if (D.get(q) < m) { m = D.get(q); u = q; } S.delete(u); bit.add(u); for (const [v, R, d] of G.get(u) || []) if (!bit.has(v) && m + d < (D.get(v) ?? 1e12)) { D.set(v, m + d); V.set(v, [u, R]); S.add(v); } }
    let b = '', bd = 1e9; for (const q of D.keys()) { const p = P.get(q), d = Math.hypot(p[0] - x1, p[1] - z1); if (d < bd) { bd = d; b = q; } } const y = []; while (b !== a) { const [u, R] = V.get(b); y.unshift(...R); b = u; } return y; }
  // merkez → E-5, 130 km/s, araba yola kilitli gider: her sürümde ve arabada aynı yol. Trafik ve yayalar rastgele.
  async function sur(tip, saat, sn = 15, kamera = 0, hiz = 36, olc = say /* kas.js kendi kaydını verir */, nere = [192, -975, 3487, -1050]) { const g = window.__game, me = g.me, Y = O.yollar?.[nere] || rota(...nere); window.__todH = saat; if (me.car) { g.toggleCar(true); await W(300); } g.teleport(Y[0][0], Y[0][1]); await W(2500);
    const c = g.addCar(tip, (g.CAR_SPECS[tip].cols || ['#888'])[0], Y[0][0], Y[0][1], Math.atan2(Y[1][0] - Y[0][0], Y[1][1] - Y[0][1])); g.enterCar(c); if (g.fps !== !!kamera) for (let i = 0; i < 3 && g.fps !== !!kamera; i++) g.toggleCam();
    let i = 1, s = 0; const koy = d => { s += d; if (me.car !== c) g.enterCar(c); for (;;) { const a = Y[i - 1], b = Y[i]; if (!b) return false; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= L) { const t = L ? s / L : 1, yw = Math.atan2(b[0] - a[0], b[1] - a[1]); c.x = me.x = a[0] + (b[0] - a[0]) * t; c.z = me.z = a[1] + (b[1] - a[1]) * t; c.yaw += Math.atan2(Math.sin(yw - c.yaw), Math.cos(yw - c.yaw)) * .12; c.v = hiz; c.hp = me.hp = 100; c.fr = c.frv = c.tb = 0; return true; } s -= L; i++; } };
    koy(0); c.v = 0; await W(4000); let yol = 0; const r = await olc(() => new Promise(ok => { const t0 = performance.now(); let p = t0; const f = t => { const d = Math.min(.1, Math.max(0, t - p) / 1000); p = t; yol += hiz * d; t - t0 < sn * 1000 && koy(hiz * d) ? R(f) : ok(); }; R(f); }));
    c.v = 0; if (g.fps) for (let i = 0; i < 3 && g.fps; i++) g.toggleCam(); await W(300); g.toggleCar(true); c.x = c.z = 1e6; return { is: 'surus', tip, ad: tip, saat, kam: kamera ? 'ic' : 'dis', ...r, yol: Math.round(yol) }; }
  const O = window.__olc = { /* yol ağını yükledikten sonra bırakan sürümler: ağ silinmeden önce çağrılır */ sakla: (E, L) => { O.yollar = Object.fromEntries(L.map(n => [n, rota(...n, E)])); }, son: [], durum: 'bos', say, yaya, sur, YER,
    async basla(auto = 0) { O.durum = 'aciliyor'; try { document.getElementById('bSolo').click(); for (let i = 0; i < 180 && document.getElementById('hud').classList.contains('hidden'); i++) await W(500); await W(6000); const g = window.__game;
      /* ilk girişte karakter ekranı birkaç saniye geç açılıyor ve kamerayı alıyor: açılmasını bekle, kapat */ for (let i = 0; i < 60 && !g.dbgP().ST; i++) await W(500);
      for (let i = 0; i < 6; i++) { const d = g.dbgP(); if (d.ST) dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true })); else if (d.paused) document.getElementById('pResume').click(); else break; await W(500); } g.GFX.auto = auto;
      const I = g.renderer, d = I.getContext(), e = d.getExtension('WEBGL_debug_renderer_info'); O.bilgi = { surum: [...document.scripts].map(s => s.src).find(s => s.includes('game.js')), kart: d.getParameter(e.UNMASKED_RENDERER_WEBGL), pencere: [innerWidth, innerHeight, devicePixelRatio], tuval: [I.domElement.width, I.domElement.height], tampon: g.composer && [g.composer.renderTarget1.width, g.composer.renderTarget1.height], gfx: { ...g.GFX }, dbg: g.dbgP(), odak: document.hasFocus(), gorunur: document.visibilityState }; O.durum = 'hazir'; } catch (e) { O.durum = 'HATA ' + e.stack; } },
    // is: ['yaya', yerNo, saat, sn?] | ['sur', tip, saat, sn?, kamera?]
    async kos(L) { O.durum = 'olcuyor'; try { for (const [t, a, ...r] of L) O.son.push(await (t === 'yaya' ? yaya(YER[a], ...r) : sur(a, ...r))); O.durum = 'bitti'; } catch (e) { O.durum = 'HATA ' + e.stack; } } };
})();
