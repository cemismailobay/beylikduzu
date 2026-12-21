// Araba ölçümü (kapı derzi, kulp, far/stop): oyun açıkken konsolda
//   await import('/tools/arac/yan.js'); await __yan('corolla', 'ad', { pid: true })          // yandan
//   await __yan('corolla', 'ad', { view: 'arka' })  /  { view: 'on' }                         // arkadan / önden
// CARG[ty] geometrisini ortografik çizer; 1 m = px piksel (varsayılan 400, 1 px = 2.5 mm). Kırmızı dikey çizgiler yatay ekseni
// (yanda z, ön solda; önde/arkada x), mavi yatay çizgiler y; ince çizgiler 10 cm. pid: true parçaları renkli gösterir
// (kapılar 1-4, farlar 8-9, stoplar 10-11), yeşil nokta elin gittiği kulp. Görüntü indirilir; `post` verilirse o adrese gönderilir.
window.__yan = async (ty, ad, opt = {}) => {
  const g = __game, T = g.THREE, G = g.CARG[ty], S = g.CAR_SPECS[ty], view = opt.view || 'yan';
  const nt = m => { m.defines = Object.assign({}, m.defines, { NOTERR: '' }); return m; };
  const sc = new T.Scene(); sc.background = new T.Color(opt.bg || 0x7f8c8d);
  sc.add(new T.HemisphereLight(0xffffff, 0x666666, 1.6)); const d = new T.DirectionalLight(0xffffff, 1.4); d.position.set(view === 'yan' ? 6 : 2, 4, view === 'arka' ? -6 : 6); sc.add(d);
  const add = (geo, m) => { const x = new T.Mesh(geo, nt(m)); sc.add(x); return x; };
  const pal = [[.85, .85, .85], [.9, .2, .2], [.2, .8, .2], [.2, .4, .95], [.95, .8, .1], [.7, .3, .9], [.3, .9, .9], [.9, .5, .2], [1, 1, .6], [1, 1, .6], [1, 0, 0], [1, 0, 0], [.4, .2, 0], [.2, .4, 0]];
  const pidGeo = geo => { const pg = geo.clone(), pid = pg.attributes.pid; if (!pid) return geo; const col = new Float32Array(pg.attributes.position.count * 3); for (let i = 0; i < col.length / 3; i++) col.set(pal[Math.round(pid.getX(i)) % pal.length], i * 3); pg.setAttribute('color', new T.BufferAttribute(col, 3)); return pg; };
  if (opt.pid) { add(pidGeo(G.paint), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide })); add(pidGeo(G.detail), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide })); }
  else { add(G.paint, new T.MeshStandardMaterial({ color: opt.col || 0xd8d8d8, roughness: 0.5, metalness: 0.1, side: T.DoubleSide })); add(G.detail, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: T.DoubleSide })); }
  if (!opt.pid) G.glassParts.forEach(q => add(q, new T.MeshBasicMaterial({ color: 0x223344, transparent: true, opacity: 0.6, side: T.DoubleSide })));
  for (const [x, z] of G.wheelPos) { const w = add(G.wheel, new T.MeshStandardMaterial({ vertexColors: true })); w.position.set(x, S.wR, z); }
  const yan = view === 'yan', hw = (S.W || 1.8) / 2 + 0.15;
  const h0 = opt.h0 ?? (yan ? -2.7 : -hw), h1 = opt.h1 ?? (yan ? 2.7 : hw), y0 = opt.y0 ?? 0, y1 = opt.y1 ?? (S.h ? S.h + 0.15 : 1.6), px = opt.px ?? 400;
  const W = Math.round((h1 - h0) * px), H = Math.round((y1 - y0) * px);
  const cam = new T.OrthographicCamera(-1, 1, y1, y0, 0.1, 30), cp = { yan: [8, 0, 0], on: [0, 0, 12], arka: [0, 0, -12] }[view]; cam.position.set(...cp); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
  /* ekranda sağ: yanda -z (ön solda), önde +x, arkada -x */
  const sgn = view === 'on' ? 1 : -1; cam.left = sgn > 0 ? h0 : -h1; cam.right = sgn > 0 ? h1 : -h0; cam.updateProjectionMatrix(); const X = h => sgn > 0 ? (h - h0) * px : (h1 - h) * px;
  const r = g.renderer, rt = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4);
  const old = r.getRenderTarget(); r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, W, H, buf); r.setRenderTarget(old); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), im = cx.createImageData(W, H);
  for (let yy = 0; yy < H; yy++) im.data.set(buf.subarray((H - 1 - yy) * W * 4, (H - yy) * W * 4), yy * W * 4); cx.putImageData(im, 0, 0);
  cx.font = '14px monospace';
  for (let h = Math.ceil(h0 * 10) / 10; h <= h1; h += 0.1) { const Xp = X(h), k = Math.abs(Math.round(h * 10) % 5) === 0; cx.strokeStyle = k ? 'rgba(255,0,0,.55)' : 'rgba(255,255,0,.25)'; cx.beginPath(); cx.moveTo(Xp, 0); cx.lineTo(Xp, H); cx.stroke(); if (k) { cx.fillStyle = '#f00'; cx.fillText(h.toFixed(1), Xp + 2, 14); } }
  for (let y = Math.ceil(y0 * 10) / 10; y <= y1; y += 0.1) { const Y = H - (y - y0) * px, k = Math.abs(Math.round(y * 10) % 5) === 0; cx.strokeStyle = k ? 'rgba(0,160,255,.6)' : 'rgba(0,255,255,.2)'; cx.beginPath(); cx.moveTo(0, Y); cx.lineTo(W, Y); cx.stroke(); if (k) { cx.fillStyle = '#06f'; cx.fillText(y.toFixed(1), 2, Y - 2); } }
  const e = G.entry, marks = [...(opt.marks || []), ...(yan && e?.handleZ != null ? [[e.handleZ, e.handleY, '#0f0']] : [])]; for (const [h, y, c] of marks) { cx.fillStyle = c; cx.fillRect(X(h) - 4, H - (y - y0) * px - 4, 8, 8); } /* yeşil: elin gittiği kulp noktası */
  cx.fillStyle = '#fff'; cx.fillText(ty + ' · ' + view, W - 160, H - 6);
  const url = cv.toDataURL('image/png');
  if (opt.post) await fetch(opt.post + ad, { method: 'POST', body: url }); else Object.assign(document.createElement('a'), { href: url, download: ad + '.png' }).click();
  return { W, H, px };
};
