// lib/jolt/ üretir: node tools/jolt/kur.mjs (önce cd tools && npm install)
import fs from 'fs'; import { fileURLToPath } from 'url'
const K = fileURLToPath(new URL('../../', import.meta.url)), M = K + 'tools/node_modules/jolt-physics/', H = K + 'lib/jolt/'; fs.mkdirSync(H, { recursive: true })
fs.writeFileSync(H + 'jolt.js', '/* Jolt Physics (MIT, (c) Jorrit Rouwe) + JoltPhysics.js. Elle düzenleme: üretim tools/jolt/kur.mjs */\n' + fs.readFileSync(M + 'dist/jolt-physics.wasm.js', 'utf8').replaceAll('jolt-physics.wasm.wasm', 'jolt.wasm'))
/* sabit bellek 128 MB yerine 16 MB: telefonda boşuna yer ayrılmasın. wasm'ın bellek bölümü: 01 01 [en az: 2048 sayfa] [en çok: 2048] */
const w = fs.readFileSync(M + 'dist/jolt-physics.wasm.wasm'), y = w.indexOf(Buffer.from('010180108010', 'hex')); if (y < 0) throw Error('bellek bölümü bulunamadı'); w[y + 3] = w[y + 5] = 0x02
fs.writeFileSync(H + 'jolt.wasm', w); fs.copyFileSync(M + 'LICENSE', H + 'LISANS.txt'); for (const f of ['jolt.js', 'jolt.wasm']) console.log(f, fs.statSync(H + f).size)
