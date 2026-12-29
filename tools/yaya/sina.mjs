// işçinin hızlı sınavı (tarayıcısız, ~1 sn): node tools/yaya/sina.mjs. Duvarın çevresinden dolanıyor mu, zebradan mı geçiyor, tehlikeden kaçıyor mu, bellek sabit mi
import fs from 'fs'; import assert from 'assert'; const K = new URL('../../lib/recast/', import.meta.url), wasm = fs.readFileSync(new URL('recast.wasm', K));
globalThis.fetch = async () => new Response(wasm, { headers: { 'content-type': 'application/wasm' } }); globalThis.window = globalThis; globalThis.self = globalThis; const gelen = new Map(); let hazir, no = 0; const H = new Promise((o, x) => hazir = [o, x]), ms = []; let hata = 0;
globalThis.postMessage = m => { if (m.hazir) hazir[0](); if (m.oldu) hazir[1](Error(m.oldu)); if (m.hata) { hata++; console.log('hata', m.hata); } if (m.karo) ms.push(m.ms); gelen.get(m.no)?.(m); };
await import(new URL('isci.js', K)); await H; const yolla = m => onmessage({ data: m }), sor = (tur, a, b) => new Promise(o => { gelen.set(++no, o); yolla({ no, tur, a, b, bel: 1 }); });
const kutu = (al, x0, z0, x1, z1) => [al, 4, x0, z0, x1, z0, x1, z1, x0, z1];
/* düz sokak: araç yolu z 20-28, iki yanında kaldırım, x = 60'ta zebra; kuzeyde 10-40 arası duvar */
const P = new Float32Array([...kutu(0, 10, 8, 40, 8.4), ...kutu(2, -60, 18, 160, 30), ...kutu(3, -60, 20, 160, 28), ...kutu(4, 58, 19, 61.4, 29)]);
for (let i = -1; i < 3; i++) for (let j = -1; j < 2; j++) yolla({ karo: [i, j], P });
const len = y => { let s = 0; for (let i = 3; i < y.length; i += 3) s += Math.hypot(y[i] - y[i - 3], y[i + 1] - y[i - 2]); return s; };
let r = await sor('gez', [25, 6], [25, 11]); assert(r.y && len(r.y) > 25, 'duvarın çevresinden dolanmalı'); r = await sor('gez', [35, 19], [35, 29]); assert(r.y, 'yol yok'); const g = []; for (let i = 0; i < r.y.length; i += 3) g.push(r.y.slice(i, i + 3).map(v => +v.toFixed(1)).join(' ')); assert([...r.y].some((v, i) => i % 3 === 2 && v === 4) && !g.slice(0, -1).some(s => s.endsWith(' 3')), 'zebradan geçmeli: ' + g.join(' | '));
r = await sor('kac', [25, 12], [25, 14]); assert(r.y && Math.hypot(r.y.at(-3) - 25, r.y.at(-2) - 14) > 30, 'kaçmalı'); const b0 = (await sor('gez', [0, 0], [1, 1])).bel; for (let k = 0; k < 60; k++) yolla({ karo: [k % 4 - 1, k % 3 - 1], P }); const b1 = (await sor('gez', [0, 0], [1, 1])).bel;
assert.equal(hata, 0); console.log('tamam: karo ortanca', ms.sort((a, b) => a - b)[ms.length >> 1].toFixed(1), 'ms, en uzun', ms.at(-1).toFixed(1), 'ms, bellek', b0 / 1048576, '→', b1 / 1048576, 'MB'); process.exit(0);
