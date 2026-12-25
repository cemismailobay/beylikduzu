// Atölye yaması: game.js'in kendisi değişmez, sunucu verirken bellekte eklenir. Harita seçilen yerin çevresine kırpılır, zaman ve kamera dışarıdan sürülür.
const KES = `
function atolyeKes(M) { const [a, b, c] = (new URLSearchParams(location.search).get('atolye') || '').split(','), l = LANDMARKS.find(q => q.id === a), [x, z] = l ? ll2xz(l.lon, l.lat) : [+a || -1600, +b || -1500], r = +(l ? b : c) || 150; window.__atYer = { x, z, r }; ACC.a.pos = [x, z]; ACC.a.look = window.__at.look;
  const kutu = R => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const v of R) { a = Math.min(a, v[0]); b = Math.max(b, v[0]); c = Math.min(c, v[1]); d = Math.max(d, v[1]); } return a < x + r && b > x - r && c < z + r && d > z - r; }, yol = R => R.some((v, i) => i && kutu([R[i - 1], v]));
  M.a = M.a.filter(q => kutu(dec(q[1]))); M.w = M.w.filter(q => kutu(dec(q[1]))); for (const k in M.r) M.r[k] = M.r[k].filter(q => yol(dec(q[1]))); M.g = M.g.filter(g => kutu([[g[0] / 4, g[1] / 4]])); M.kes = b => Math.abs(b.cx - x) < r && Math.abs(b.cz - z) < r; }
`;
const YER = [
  ['async function buildWorld() {', KES + 'async function buildWorld() { atolyeKes(MAP);'],
  ['cx: cx / R.length, cz: cz / R.length }; });\n', 'cx: cx / R.length, cz: cz / R.length }; }).filter(MAP.kes);\n'],
  ['while (cars.length < want && tries++ < want * 40) {', 'while (segs.length && cars.length < want && tries++ < want * 40) {'],
  ['function tSpawn(c, px, pz) {', 'function tSpawn(c, px, pz) { if (!TG.segs.length) { c.vis = false; return false; }'],
  ['const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!started) return;', 'const dt = Math.min(0.05, (now - last) / 1000) * (window.__at?.hiz ?? 1); last = now; if (!started) return; window.__at?.once(dt);'],
  ['cr ? !q.pk : dol ?', 'cr ? true : dol ?'], /* karakter menüsünde parayla satılanlar da denenir */
  ["${cr ? 'Oyuna başla' : 'Kaydet'}", "${cr ? 'Tamam' : 'Kaydet'}"],
  ['updateCamera(dt); if (DAL) dalisKam(now);', 'updateCamera(dt); window.__at?.kamera(camera, mesh); if (DAL) dalisKam(now);'],
];
module.exports = kod => { kod = String(kod).replace(/\r\n/g, '\n'); for (const [a, b] of YER) { if (kod.split(a).length !== 2) throw Error('atölye yaması game.js içinde yerini bulamadı: ' + a.slice(0, 70)); kod = kod.replace(a, () => b); } return kod + '\nwindow.__kod = __s => eval(__s);\n'; };
