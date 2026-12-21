// Araba yan ölçümü (kapı derzi, kulp yeri): oyun açıkken konsolda
//   await import('/tools/arac/yan.js'); await __yan('corolla', 'ad', { pid: true })
// CARG[ty] geometrisini düz yandan (+x, sürücü tarafı) ortografik çizer; 1 m = px piksel (varsayılan 400, yani 1 px = 2.5 mm).
// Kırmızı dikey çizgiler z (ön solda), mavi yatay çizgiler y; ince çizgiler 10 cm. pid: true kapıları parça renginde gösterir.
// Görüntü tarayıcıda indirilir; `post` verilirse o adrese gönderilir (yerel kayıt sunucusu).
window.__yan = async (ty, ad, opt = {}) => {
  const g = __game, T = g.THREE, G = g.CARG[ty], S = g.CAR_SPECS[ty];
  const nt = m => { m.defines = Object.assign({}, m.defines, { NOTERR: '' }); return m; };
  const sc = new T.Scene(); sc.background = new T.Color(opt.bg || 0x7f8c8d);
  sc.add(new T.HemisphereLight(0xffffff, 0x666666, 1.6)); const d = new T.DirectionalLight(0xffffff, 1.4); d.position.set(6, 4, 2); sc.add(d);
  const add = (geo, m) => { const x = new T.Mesh(geo, nt(m)); sc.add(x); return x; };
  if (opt.pid) { const pal = [[.85, .85, .85], [.9, .2, .2], [.2, .8, .2], [.2, .4, .95], [.95, .8, .1], [.7, .3, .9], [.3, .9, .9], [.9, .5, .2], [.5, .5, .5], [1, 1, 1], [1, 0, 1], [0, 1, 1], [.4, .2, 0], [.2, .4, 0]];
    const pg = G.paint.clone(), pid = pg.attributes.pid, col = new Float32Array(pg.attributes.position.count * 3); for (let i = 0; i < col.length / 3; i++) col.set(pal[Math.round(pid.getX(i)) % pal.length], i * 3);
    pg.setAttribute('color', new T.BufferAttribute(col, 3)); add(pg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide })); }
  else add(G.paint, new T.MeshStandardMaterial({ color: opt.col || 0xd8d8d8, roughness: 0.5, metalness: 0.1, side: T.DoubleSide }));
  add(G.detail, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }));
  if (!opt.pid) G.glassParts.forEach(q => add(q, new T.MeshBasicMaterial({ color: 0x223344, transparent: true, opacity: 0.6, side: T.DoubleSide })));
  for (const [x, z] of G.wheelPos) { const w = add(G.wheel, new T.MeshStandardMaterial({ vertexColors: true })); w.position.set(x, S.wR, z); }
  const z0 = opt.z0 ?? -2.7, z1 = opt.z1 ?? 2.7, y0 = opt.y0 ?? 0, y1 = opt.y1 ?? 1.6, px = opt.px ?? 400;
  const W = Math.round((z1 - z0) * px), H = Math.round((y1 - y0) * px);
  const cam = new T.OrthographicCamera(z0, z1, y1, y0, 0.1, 20); cam.position.set(opt.side === -1 ? -8 : 8, 0, 0); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
  const sgn = opt.side === -1 ? 1 : -1; cam.left = sgn > 0 ? z0 : -z1; cam.right = sgn > 0 ? z1 : -z0; cam.updateProjectionMatrix(); const X = z => sgn > 0 ? (z - z0) * px : (z1 - z) * px;
  const r = g.renderer, rt = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4);
  const old = r.getRenderTarget(); r.setRenderTarget(rt); r.clear(); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, W, H, buf); r.setRenderTarget(old); rt.dispose();
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), im = cx.createImageData(W, H);
  for (let yy = 0; yy < H; yy++) im.data.set(buf.subarray((H - 1 - yy) * W * 4, (H - yy) * W * 4), yy * W * 4); cx.putImageData(im, 0, 0);
  cx.font = '14px monospace';
  for (let z = Math.ceil(z0 * 10) / 10; z <= z1; z += 0.1) { const Xp = X(z), k = Math.abs(Math.round(z * 10) % 5) === 0; cx.strokeStyle = k ? 'rgba(255,0,0,.55)' : 'rgba(255,255,0,.25)'; cx.beginPath(); cx.moveTo(Xp, 0); cx.lineTo(Xp, H); cx.stroke(); if (k) { cx.fillStyle = '#f00'; cx.fillText(z.toFixed(1), Xp + 2, 14); } }
  for (let y = Math.ceil(y0 * 10) / 10; y <= y1; y += 0.1) { const Y = H - (y - y0) * px, k = Math.abs(Math.round(y * 10) % 5) === 0; cx.strokeStyle = k ? 'rgba(0,160,255,.6)' : 'rgba(0,255,255,.2)'; cx.beginPath(); cx.moveTo(0, Y); cx.lineTo(W, Y); cx.stroke(); if (k) { cx.fillStyle = '#06f'; cx.fillText(y.toFixed(1), 2, Y - 2); } }
  const e = G.entry; for (const [z, y, c] of [...(opt.marks || []), ...(e?.handleZ != null ? [[e.handleZ, e.handleY, '#0f0']] : [])]) { cx.fillStyle = c; cx.fillRect(X(z) - 4, H - (y - y0) * px - 4, 8, 8); } /* yeşil: elin gittiği kulp noktası */
  const url = cv.toDataURL('image/png');
  if (opt.post) await fetch(opt.post + ad, { method: 'POST', body: url }); else Object.assign(document.createElement('a'), { href: url, download: ad + '.png' }).click();
  return { W, H, px };
};
