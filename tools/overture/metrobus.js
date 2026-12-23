// Metrobüs hattını OSM'den tazeler: map.json r.busway bütünüyle değişir (eski kaynakta parçalar üst üste çiziliydi, TÜYAP yer altı dönüşü yoktu).
// node tools/overture/metrobus.js [kayıtlı-overpass.json]   sonra index.html'de map.json?v= artırılır
const fs = require('fs'), path = require('path'), F = path.join(__dirname, '../../map.json');
const Q = '[out:json][timeout:25];way["highway"="busway"](41.003,28.560,41.035,28.690);out geom;';
(async () => {
  const j = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : await (await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(Q), headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'map-tool/1.0' } })).json();
  const m = JSON.parse(fs.readFileSync(F, 'utf8')), [LO, LA] = m.origin, [KX, KZ] = m.k, X1 = 3920;
  const enc = R => { const o = []; let px = 0, pz = 0; for (const [x, z] of R) { const X = Math.round(x * 4), Z = Math.round(z * 4); o.push(X - px, Z - pz); px = X; pz = Z; } return o; };
  const out = [];
  for (const e of j.elements) { const t = e.tags || {}; if (e.type !== 'way' || t.highway !== 'busway' || t.name !== 'Metrobüs') continue; let R = e.geometry.map(g => [(g.lon - LO) * KX, -(g.lat - LA) * KZ]);
    const i = R.findIndex(v => v[0] > X1); /* harita kenarında kes */ if (R[0][0] > X1) R = R.slice(R.findIndex(v => v[0] <= X1) - 1 || 0); else if (i > 0) R = R.slice(0, i + 1); if (R.length < 2 || R.every(v => v[0] > X1)) continue;
    for (const [a, b] of [[0, 1], [R.length - 1, R.length - 2]]) if (R[a][0] > X1) { const k = (X1 - R[b][0]) / (R[a][0] - R[b][0]); R[a] = [X1, R[b][1] + (R[a][1] - R[b][1]) * k]; }
    out.push([(t.oneway === 'yes' ? 2 : 0) | (t.bridge ? 1 : 0) | (t.tunnel ? 16 : 0), enc(R), -1, 50]); }
  if (out.length < 25) throw Error('metrobüs parçası az geldi: ' + out.length);
  console.log('eski', m.r.busway.length, 'yeni', out.length); m.r.busway = out; fs.writeFileSync(F, JSON.stringify(m));
})().catch(e => { console.error(e.message); process.exit(1); });
