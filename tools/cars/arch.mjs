// teker yuvası bul: alt kısımda (y<yMax) yan yüzeyde gövde olmayan z aralıkları
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const [inp, mats, axes, yMax] = process.argv.slice(2); const M = new Set(mats.split(','));
const tg = eval(axes || '(x,y,z)=>[x,y,z]');
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(inp);
const mul = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const pts = [], a = [0, 0, 0];
for (const node of doc.getRoot().listNodes()) { const mesh = node.getMesh(); if (!mesh) continue; const W = node.getWorldMatrix();
  for (const prim of mesh.listPrimitives()) { const mn = prim.getMaterial()?.getName() || ''; if (!M.has(mn) && !M.has('*')) continue; const P = prim.getAttribute('POSITION');
    for (let v = 0; v < P.getCount(); v++) { P.getElement(v, a); pts.push(tg(...mul(W, ...a))); } } }
const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of pts) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], p[k]); b[k + 3] = Math.max(b[k + 3], p[k]); }
console.log('kutu', b.map(v => v.toFixed(2)).join(' '));
const y0 = b[1], H = +(yMax || 0.45), N = 80, lowest = new Array(N).fill(9);
for (const p of pts) { const i = Math.min(N - 1, Math.floor((p[2] - b[2]) / (b[5] - b[2]) * N)); if (Math.abs(p[0]) > (b[3] - b[0]) / 2 * 0.75) lowest[i] = Math.min(lowest[i], p[1] - y0); }
console.log(lowest.map((v, i) => (b[2] + (i + 0.5) * (b[5] - b[2]) / N).toFixed(2) + ':' + v.toFixed(2)).join(' '));
