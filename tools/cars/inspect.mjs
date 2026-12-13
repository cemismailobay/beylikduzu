// Model inceleme: dünya koordinatında genel kutu ve malzeme (ya da düğüm) başına kutu + üçgen sayısı
// node inspect.mjs <girdi.glb> [node]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [inp, by] = process.argv.slice(2);
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(inp);
const mul = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const G = new Map(), all = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], a = [0, 0, 0];
for (const node of doc.getRoot().listNodes()) { const mesh = node.getMesh(); if (!mesh) continue; const W = node.getWorldMatrix();
  let chain = []; for (let p = node; p; p = p.getParentNode && p.getParentNode()) chain.push(p.getName());
  for (const prim of mesh.listPrimitives()) { const mat = prim.getMaterial(), P = prim.getAttribute('POSITION'), I = prim.getIndices();
    const key = by === 'node' ? chain.slice(0, -1).reverse().slice(-3).join('/') + ' [' + (mat ? mat.getName() : '') + ']' : (mat ? mat.getName() : '');
    let g = G.get(key); if (!g) G.set(key, g = { n: 0, b: [1e9, 1e9, 1e9, -1e9, -1e9, -1e9], col: mat ? mat.getBaseColorFactor().map(v => +v.toFixed(2)) : [], tex: mat && mat.getBaseColorTexture() ? 1 : 0 });
    g.n += (I ? I.getCount() : P.getCount()) / 3;
    for (let v = 0; v < P.getCount(); v++) { P.getElement(v, a); const w = mul(W, a[0], a[1], a[2]); for (let k = 0; k < 3; k++) { g.b[k] = Math.min(g.b[k], w[k]); g.b[k + 3] = Math.max(g.b[k + 3], w[k]); all[k] = Math.min(all[k], w[k]); all[k + 3] = Math.max(all[k + 3], w[k]); } } } }
const f = b => '[' + b.slice(0, 3).map(v => v.toFixed(2)).join(',') + ' .. ' + b.slice(3).map(v => v.toFixed(2)).join(',') + ']';
console.log('GENEL', f(all), 'boy', [0, 1, 2].map(k => (all[k + 3] - all[k]).toFixed(2)).join(' x '));
for (const [k, g] of [...G].sort((x, y) => y[1].n - x[1].n)) console.log(String(g.n).padStart(7), k.slice(0, 70).padEnd(70), f(g.b), JSON.stringify(g.col), g.tex ? 'tex' : '');
