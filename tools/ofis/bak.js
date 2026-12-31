/* atölyede (--yer=mcd,250 --gizli) ofisin altı bakışı tek resimde: node tools/atolye/de.js -f tools/ofis/bak.js → tools/arac/is/atolye/ofis.jpg */
if (!ECO.garage || ECO.garage.length < 8) ECO.garage = ['m3', 'rx7', 'aventador', 'golf', 'p911', 'cla', 'xc90', 'moto', 'sedan', 'navi'].map((ty, i) => ({ u: 'x' + i, ty, col: CAR_SPECS[ty].cols?.[i % CAR_SPECS[ty].cols.length] || PAINTS[i][1], rim: CAR_SPECS[ty].rim, eng: 0, fu: 80, md: i === 3 ? { ne: '#33aaff', sp: 1, lo: 1, tn: 1 } : null }));
ECO.ofis = 1; if (!INT) await ofisGir(); garajDiz(); at.zaman(1); document.exitPointerLock?.();
const O = OFIS.I, B = globalThis.__bak || [[-6.2, 1.9, .5, -14, 1, -5], [-6.6, 1.9, -1.5, -14, .8, 5.5], [-14, 1.65, -6.2, -4, 1.1, 0], [-4.9, 1.9, 0, 12, .7, 0], [16, 2, 1.2, -4, .8, -1], [4, 1.6, 2, .4, .7, -6]];
for (const [x, y, z, a, b, c] of B) { const d = [a - x, b - y, c - z]; at.D.kam = 'uc'; at.uc = { x: O.x + x, h: 400 + y, z: O.z + z, y: Math.atan2(-d[0], -d[2]), p: Math.atan2(d[1], Math.hypot(d[0], d[2])) }; await at.kare(3); await at.foto('', { x: 0, w: 1, en: 800 }); }
const r = await at.levha(globalThis.__ad || 'ofis', 2); at.normal(); return r;
