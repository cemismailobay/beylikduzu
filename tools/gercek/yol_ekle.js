// haritaya eksik yol ekler (map.json): elle ölçülmüş, bir kez eklenir. [sınıf, bayrak, noktalar]; ilk nokta var olan yolun düğümü olmalı ki kavşak kurulsun
const fs = require('fs'), F = require('path').join(__dirname, '../../map.json'), m = JSON.parse(fs.readFileSync(F, 'utf8'));
const EK = [['minor', 0, [[1876.25, -1482.25], [1886.5, -1477.5], [1905.5, -1468.5]]] /* Migros AVM kuzeybatı otopark girişi (Sakarya Cd.) */];
const enc = R => { const o = []; let px = 0, pz = 0; for (const [x, z] of R) { const X = Math.round(x * 4), Z = Math.round(z * 4); o.push(X - px, Z - pz); px = X; pz = Z; } return o; }; let n = 0;
for (const [c, f, R] of EK) { const e = enc(R), k = JSON.stringify(e); if (m.r[c].some(w => JSON.stringify(w[1]) === k)) continue; m.r[c].push([f, e, -1, 0]); n++; } fs.writeFileSync(F, JSON.stringify(m)); console.log('eklenen yol', n);
