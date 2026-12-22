// Fiat Punto: çizim tools/arac/punto/pano.js (far, stop), kutuya taşıyan tools/arac/punto/lamba.py
import fs from 'node:fs';
const g = (ad, w, h) => `<image width="${w * 1000}" height="${h * 1000}" preserveAspectRatio="none" href="data:image/png;base64,${fs.readFileSync(new URL(`punto5_${ad}.png`, import.meta.url)).toString('base64')}"/>`;
export const kutu = { on: [-1.09, 0.875, 0.55, 0.24, 45], ar: [-0.64, 1.368, 0.285, 0.352, 45], boy: 640 };
export const on = { renk: g('on_renk', .55, .24), veri: g('on_veri', .55, .24) }, arka = { renk: g('ar_renk', .285, .352), veri: g('ar_veri', .285, .352) };
