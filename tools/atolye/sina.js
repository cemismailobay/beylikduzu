// parça takma sınavı (oyun açmadan, ~1 sn): node tools/atolye/sina.js
const { fark, adlar } = require('./parca'), yama = require('./yama'), fs = require('fs'), path = require('path'), assert = require('assert');
const E = 'import a from "./a.js";\nconst P = { x: 1, y: [1, 2] }, Q = 3;\nfunction f(v) { return P.x + v; }\nlet s = 0;\nif (Q) f(1);\n', de = y => fark(E, y);
assert.deepStrictEqual(adlar('const a = { b: 1, c: "x,y" }, d = [1, 2], e = `q,${1}`;'), ['a', 'd', 'e']); assert.strictEqual(adlar('const { a } = b;'), null);
assert.strictEqual(de(E + '// yorum\n').kod, ''); assert.deepStrictEqual(de(E.replace('+ v', '- v')).ad, ['f']); assert.deepStrictEqual(de(E.replace('x: 1', 'x: 5')).ad, ['P', 'Q']); assert.match(de(E + 'function yeni() {}\n').kod, /window\.yeni = /);
assert.ok(de(E.replace('f(1)', 'f(2)')).yenile); assert.ok(de(E.replace('s = 0', 's = 1')).yenile); assert.throws(() => de(E + 'function (') );
/* takılan kod gerçekten çalışan işlevi ve nesneyi değiştirir */ { global.window = globalThis; window.__at = { esle: (e, y) => { for (const k in e) if (typeof e[k] === 'object') Object.assign(e[k], y[k]); } }; const r = new Function('d', 'const P = { x: 1, y: [1, 2] }, Q = 3; function f(v) { return P.x + v; } const g = () => f(1); eval(d); return [P.x, g()];')(de(E.replace('+ v', '* 10 + v').replace('x: 1', 'x: 7')).kod); assert.deepStrictEqual(r, [7, 71]); }
yama(fs.readFileSync(path.join(__dirname, '../../game.js'))); /* yamanın yerleri game.js'te duruyor */ console.log('TEMİZ');
