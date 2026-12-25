// iki game.js arasındaki farkı, açık oyuna takılacak koda çevirir. Takılamayan değişiklikte { yenile: neden } döner
const { transformSync } = require('../node_modules/esbuild');
const bol = kod => { const P = []; for (const s of transformSync(kod, { format: 'esm', charset: 'utf8', legalComments: 'none', target: 'esnext' }).code.split('\n')) if (!s || /^[\s})\]`]/.test(s)) { if (P.length) P[P.length - 1] += '\n' + s; } else P.push(s); return P.map(s => s.trimEnd()); };
const islev = s => s.match(/^(?:async )?function\*? ([\w$]+)/)?.[1];
/* "const a = .., b = {..}" → [a, b]; tırnak ve parantez içi atlanır */
function adlar(s) { const m = s.match(/^(?:const|let) /); if (!m) return null; const A = []; let d = 0, q = '', bek = true; for (let i = m[0].length; i < s.length; i++) { const c = s[i]; if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; } if (bek && /\S/.test(c)) { const ad = s.slice(i).match(/^[\w$]+/)?.[0]; if (!ad) return null; A.push(ad); i += ad.length - 1; bek = false; continue; } if (`'"\``.includes(c)) q = c; else if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) d--; else if (c === ',' && !d) bek = true; } return A; }
function fark(eski, yeni) { const a = bol(eski), b = bol(yeni), A = new Set(a), var_ = new Set(a.flatMap(s => islev(s) || adlar(s) || [])), kod = [], ad = [];
  for (const s of b) { if (A.has(s)) continue; const f = islev(s); if (f) { kod.push((var_.has(f) ? f : 'window.' + f) + ' = ' + s + ';'); ad.push(f); continue; } const L = adlar(s); if (!L) return { yenile: s.slice(0, 60) }; const v = L.filter(n => var_.has(n)), y = L.filter(n => !var_.has(n)); if (/^let /.test(s) && v.length) return { yenile: s.slice(0, 60) };
    kod.push(`{ const __y = (() => { ${s}\nreturn { ${L.join(', ')} }; })(); window.__at.esle({ ${v.join(', ')} }, __y); ${y.map(n => `window.${n} = __y.${n};`).join(' ')} }`); ad.push(...L); }
  return { kod: kod.join('\n'), ad }; }
module.exports = { fark, bol, adlar };
