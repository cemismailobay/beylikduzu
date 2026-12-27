// Mazda RX-7 FD (son seri): önde alt ünite (pop-up kapağı kaputta kapalı durur), arkada füme kapak altında üç yuvarlak. Çizim fotoğraf pikselinde, KOSE'deki kasa noktalarına homografiyle taşınır.
// Arka kutu 45°: stop, tampondaki kırmızı/beyaz lamba ve çamurluktaki yan reflektör üçü birden içinde
import { DEFS, cizgi, alan } from './ortak.mjs';
import { yer, tasi, yol, cember } from './aventador.mjs';
export { yer };
export const kutu = { on: [-1.14, 0.66, 0.52, 0.2, 45], ar: [-0.58, 0.83, 0.7, 0.42, 45], boy: 520 };
/* [piksel x, y, kasada x, y, |z|] (m), kasadaki yüzün 4 mm içinden. on: ön çapraz (425, 670) x8 kesiti; st: arka (430, 470) x5; ta: arka (480, 690) x7.14; ya: arka (735, 662) x8 */
export const KOSE = {
  on: [[70, 505, .44, .52, 2.0], [330, 225, .52, .575, 1.95], [700, 100, .64, .605, 1.89], [1270, 150, .785, .6, 1.76], [1310, 225, .8, .585, 1.74], [1030, 550, .73, .505, 1.84], [600, 578, .6, .5, 1.94]],
  st: [[400, 330, .4, .8, 2.12], [800, 420, .6, .8, 2.08], [1290, 580, .76, .77, 1.97], [1475, 610, .82, .74, 1.85], [1250, 740, .76, .67, 1.97], [800, 720, .62, .66, 2.09], [500, 640, .46, .68, 2.13]],
  ta: [[75, 200, .42, .47, 2.2], [130, 85, .435, .5, 2.195], [850, 150, .645, .5, 2.12], [940, 230, .665, .475, 2.1], [800, 310, .63, .445, 2.13], [180, 300, .45, .44, 2.2]],
  ya: [[95, 270, .868, .53, 1.86], [110, 215, .868, .545, 1.855], [500, 80, .872, .565, 1.73], [540, 130, .872, .555, 1.72], [480, 240, .872, .53, 1.735], [130, 325, .868, .515, 1.85]] };
/* kenar: köşelerden geçen yumuşak kapalı eğri */
const cevre = (k, on, K) => { const P = K.map(q => yer(k, on, q.slice(2))), n = P.length, g = (a, b, c) => [0, 1].map(j => b[j] + (c[j] - a[j]) / 6 * Math.min(1, 1.5 * Math.hypot(c[0] - b[0], c[1] - b[1]) / Math.hypot(c[0] - a[0], c[1] - a[1])));
  return 'M' + P[0].join(' ') + P.map((b, i) => { const a = P[(i + n - 1) % n], c = P[(i + 1) % n], d = P[(i + 2) % n]; return 'C' + [g(a, b, c), g(d, c, b), c].map(v => v.map(t => t.toFixed(1)).join(' ')).join(' '); }).join('') + 'Z'; };
const F = Object.fromEntries(Object.entries(KOSE).map(([k, K]) => [k, tasi(k === 'on' ? kutu.on : kutu.ar, k === 'on', K)]));
const Y = Object.fromEntries(Object.entries(KOSE).map(([k, K]) => [k, cevre(k === 'on' ? kutu.on : kutu.ar, k === 'on', K)]));
export const artik = Object.entries(KOSE).map(([k, K]) => K.map(q => { const p = F[k](q[0], q[1]), r = yer(k === 'on' ? kutu.on : kutu.ar, k === 'on', q.slice(2)); return +Math.hypot(p[0] - r[0], p[1] - r[1]).toFixed(1); }));
const [o, st, ta, ya] = ['on', 'st', 'ta', 'ya'].map(k => yol(F[k])), [oc, sc] = ['on', 'st'].map(k => cember(F[k]));
const elips = (x, y, rx, ry, e = 0, n = 36) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, c = rx * Math.cos(a), s = ry * Math.sin(a); return `${x + c * Math.cos(e) - s * Math.sin(e)} ${y + c * Math.sin(e) + s * Math.cos(e)}`; }).join(' ');
const parca = (id, C, zemin, ic, kenar = '#050606') => `<clipPath id="${id}"><path d="${C}"/></clipPath><g clip-path="url(#${id})"><rect x="-40" y="-40" width="900" height="600" fill="${zemin}"/>${ic}</g><path d="${C}" fill="none" stroke="${kenar}" stroke-width="3.5"/>`;
const vparca = (id, C, ic) => `<path d="${C}" fill="#f00" stroke="#f00" stroke-width="3.5"/><clipPath id="${id}"><path d="${C}"/></clipPath><g clip-path="url(#${id})">${ic}</g>`;
const zemin = r => `${DEFS}<rect x="-40" y="-40" width="900" height="600" fill="${r}"/>`, V = '<style>g>g *{mix-blend-mode:screen}</style>';

/* ön ünite: koyu yuva, içte mercekli yuvarlak, dışta sinyal ampullü yansıtıcı, altta krom ince çizgi */
const IC = elips(535, 325, 118, 142, .35), IC2 = elips(535, 325, 96, 118, .35), DIS = elips(930, 320, 168, 178, .2), DIS2 = elips(935, 318, 146, 156, .2);
export const on = {
  renk: zemin('#08090a') + parca('kon', Y.on, '#1b2023',
    alan(o('130 420 330 225 700 100 1270 150 1310 225 1240 300 700 300 200 400'), '#39424a') + alan(o('330 225 700 100 1270 150 1290 190 700 170 380 260'), '#56636d', 'opacity=".55"')
    + cizgi(o('130 470 1080 500', 0), '#0d1012', 5) + cizgi(o('150 510 1050 535', 0), '#5b656c', 1.6)
    + alan(o(IC), '#cfd6da') + alan(o(IC2), '#20262b') + alan(oc(530, 330, 84), 'url(#r)') + alan(oc(530, 330, 62), '#4d5962') + alan(oc(530, 330, 50), '#8796a1') + alan(oc(505, 290, 20, 14), '#f4f8fa')
    + alan(o(DIS), '#aab3b9') + alan(o(DIS2), '#262c31') + alan(oc(935, 318, 126), 'url(#r)', 'opacity=".55"') + alan(oc(955, 305, 88), '#a8532c') + alan(oc(955, 300, 70), '#d3733f') + alan(oc(935, 272, 22, 14), '#f7d9c6')
    + alan(o('695 425 760 425 760 447 695 447'), '#e3e8ea') + alan(o('930 437 985 437 985 457 930 457'), '#e3e8ea') + cizgi(o('90 505 350 556 600 566 850 566 1025 535 1120 478 1300 235', 0), '#99a4ab', 2.2), '#090a0b'),
  veri: V + vparca('kon', Y.on, alan(o(IC), '#0b0') + alan(oc(530, 330, 84), '#00f') + alan(oc(530, 330, 50), '#0f0') + alan(oc(935, 318, 126), '#006') + alan(oc(955, 300, 70), '#040')) };

/* stop: füme cam altında kahverengi-kırmızı yatak, içte büyük yuvarlak, ortada ikinci, dışta turuncu sinyal */
const T1 = [598, 478, 100], T2 = [838, 545, 92], T3 = [1062, 600, 66], YU = [T1, T2, T3], halka = ([x, y, r], k = 1) => sc(x, y, r * k);
export const arka = {
  renk: zemin('#08090a')
    + parca('kst', Y.st, '#2a1d1b', alan(st('420 340 640 380 800 430 1040 480 1190 530 1290 600 1230 660 900 655 640 610 500 560 440 470'), '#57413a') + alan(st('600 380 800 425 1040 478 1040 540 920 520 720 495'), '#4a0f16')
      + alan(halka(T1), '#7c2f30') + alan(halka(T1, .84), '#9a3a3a') + alan(halka(T1, .5), '#6d2023') + alan(halka(T2), '#7f2025') + alan(halka(T2, .84), '#a4262c') + alan(halka(T2, .5), '#701419') + alan(halka(T3), '#81492b') + alan(halka(T3, .8), '#a7613a')
      + cizgi(YU.map(t => halka(t)).join(''), '#1c1110', 1.6) + alan(st('400 620 520 650 800 722 1250 742 1475 612 1300 640 900 660 600 610'), '#0f0f11', 'opacity=".8"')
      + cizgi(st('640 372 800 424 1040 474 1180 516', 0), '#8b7d74', 1.8))
    + parca('kta', Y.ta, '#8a1626', alan(ta('150 130 500 110 850 165 900 230 790 290 400 280 200 270'), '#b71c30') + cizgi(ta('420 200 880 235', 0), '#d2465a', 1.2) + alan(ta('140 160 170 135 370 150 400 175 400 235 375 250 165 232 140 210'), '#6b1a22') + alan(ta('152 165 175 146 365 160 390 180 390 228 368 240 172 222 152 205'), 'url(#b)'), '#2a0509')
    + parca('kya', Y.ya, '#a3142a', alan(ya('140 270 480 130 510 150 460 230 280 300 150 305'), '#cf1c35') + cizgi(ya('115 215 500 88', 0), '#e58a96', 1.6), '#2a0509'),
  veri: V + vparca('kst', Y.st, alan(halka(T1), '#050') + alan(halka(T1, .84), '#0b7') + alan(halka(T1, .5), '#0ff') + alan(halka(T2), '#050') + alan(halka(T2, .84), '#0b7') + alan(halka(T2, .5), '#0ff'))
    + vparca('kta', Y.ta, '') + vparca('kya', Y.ya, '') };
