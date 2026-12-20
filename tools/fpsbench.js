/* FPS ölçümü, oyunun açık olduğu tarayıcı konsolunda: await (await import('./tools/fpsbench.js')).default()
   Sekme görünür olmalı. ms = ekran kartının bir kareyi bitirme süresi (60 FPS sınırından bağımsız), fps = gerçek oyun döngüsü. */
const W = ms => new Promise(r => setTimeout(r, ms));
const VIEWS = [['merkez', 192, -975, 0], ['e5', 3487, -1050, 1.5], ['innovia', -2552, -3408, 0]];
export const fps = (ms = 3000) => new Promise(res => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < ms ? requestAnimationFrame(f) : res(+(n / ((performance.now() - t) / 1000)).toFixed(1)); }; requestAnimationFrame(f); });
export function kare(n = 10) { const g = window.__game, R = g.renderer, gl = R.getContext(), px = new Uint8Array(4), fin = () => { R.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }, ciz = () => g.composer ? g.composer.render(0.016) : R.render(g.scene, g.camera); const a = [];
  for (let k = 0; k < 5; k++) { ciz(); fin(); const t = performance.now(); for (let i = 0; i < n; i++) ciz(); fin(); a.push((performance.now() - t) / n); } return +a.sort((x, y) => x - y)[2].toFixed(1); }
export default async function (views = VIEWS, saat = 13) { const g = window.__game, out = []; window.__todH = saat;
  for (const [ad, x, z, yaw] of views) { g.teleport(x, z); await W(6000); g.me.yaw = yaw; g.me.pitch = 0.05; await W(2500); out.push({ ad, fps: await fps(), ms: kare(), olcek: g.dynR }); } window.__todH = null; return out; }
