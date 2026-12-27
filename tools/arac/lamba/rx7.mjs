// Mazda RX-7 FD (son seri): önde dar sinyal camı (pop-up kapağı kaputta kapalı durur), arkada füme kapak altında üç yuvarlak. Çizim fotoğraf pikselinde, KOSE'deki kasa noktalarına homografiyle taşınır.
// Arka kutu 45°: stop, tampondaki kırmızı/beyaz lamba ve çamurluktaki yan reflektör üçü birden içinde
import fs from 'node:fs';
import { DEFS, cizgi, alan } from './ortak.mjs';
import { yer, tasi, yol, cember } from './aventador.mjs';
export { yer };
export const kutu = { on: [-1.15, 0.53, 0.35, 0.14, 45], ar: [-0.63, 0.82, 0.65, 0.42, 45], boy: 548 };
/* [piksel x, y, kasada x, y, |z|] (m): ../rx7/lamba_yer.py fotoğraf pikselini kasa ağına düşürür. on: gümüş araba (465, 265) x20 kesiti; st: arka (430, 470) x5; ta: arka (480, 690) x7.14; ya: arka (735, 662) x8 */
export const KOSE = JSON.parse(fs.readFileSync(new URL('./rx7.json', import.meta.url), 'utf8'));
/* kenar: köşelerden geçen yumuşak kapalı eğri */
const cevre = (k, on, K) => { const P = K.map(q => yer(k, on, q.slice(2))), n = P.length, g = (a, b, c) => [0, 1].map(j => b[j] + (c[j] - a[j]) / 6 * Math.min(1, 1.5 * Math.hypot(c[0] - b[0], c[1] - b[1]) / Math.hypot(c[0] - a[0], c[1] - a[1])));
  return 'M' + P[0].join(' ') + P.map((b, i) => { const a = P[(i + n - 1) % n], c = P[(i + 1) % n], d = P[(i + 2) % n]; return 'C' + [g(a, b, c), g(d, c, b), c].map(v => v.map(t => t.toFixed(1)).join(' ')).join(' '); }).join('') + 'Z'; };
const F = Object.fromEntries(Object.entries(KOSE).map(([k, K]) => [k, tasi(k === 'on' ? kutu.on : kutu.ar, k === 'on', K)]));
const Y = Object.fromEntries(Object.entries(KOSE).map(([k, K]) => [k, cevre(k === 'on' ? kutu.on : kutu.ar, k === 'on', K)]));
export const artik = Object.entries(KOSE).map(([k, K]) => K.map(q => { const p = F[k](q[0], q[1]), r = yer(k === 'on' ? kutu.on : kutu.ar, k === 'on', q.slice(2)); return +Math.hypot(p[0] - r[0], p[1] - r[1]).toFixed(1); }));
const [o, st, ta, ya] = ['on', 'st', 'ta', 'ya'].map(k => yol(F[k])), sc = cember(F.st);
const elips = (x, y, rx, ry, e = 0, n = 36) => Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI, c = rx * Math.cos(a), s = ry * Math.sin(a); return `${x + c * Math.cos(e) - s * Math.sin(e)} ${y + c * Math.sin(e) + s * Math.cos(e)}`; }).join(' ');
const parca = (id, C, zemin, ic, kenar = '#050606') => `<clipPath id="${id}"><path d="${C}"/></clipPath><g clip-path="url(#${id})"><rect x="-40" y="-40" width="900" height="600" fill="${zemin}"/>${ic}</g><path d="${C}" fill="none" stroke="${kenar}" stroke-width="3.5"/>`;
const vparca = (id, C, ic) => `<path d="${C}" fill="#f00" stroke="#f00" stroke-width="3.5"/><clipPath id="${id}"><path d="${C}"/></clipPath><g class="e"><g clip-path="url(#${id})">${ic}</g></g>`;
const zemin = r => `${DEFS}<rect x="-40" y="-40" width="900" height="600" fill="${r}"/>`, V = '<style>.e *{mix-blend-mode:screen}</style>';

/* ön: dar, saydam, dikey çizgili sinyal/park camı (gümüş RX-7 fotoğrafı). Pop-up kapağı hep kapalı: gece ışığı bu camdan çıkar */
const CIZGI = Array.from({ length: 30 }, (_, i) => 200 + i * 35), IC = elips(690, 390, 470, 105), OZ = elips(660, 385, 190, 75);
export const on = {
  renk: zemin('#08090a') + parca('kon', Y.on, '#262e33',
    alan(o('190 300 500 285 850 300 1130 350 1230 430 1200 480 800 500 430 490 260 440'), '#66727a') + alan(o('470 300 850 312 900 400 700 430 480 400'), '#a9b5bb') + alan(o('930 400 1130 370 1200 440 1000 480 900 470'), '#8b979d') + alan(o('290 400 620 420 600 470 330 470'), '#4f463d')
    + cizgi(CIZGI.map(x => o(`${x} 280 ${x} 500`, 0)).join(''), '#364047', .9, 'opacity=".75"') + cizgi(CIZGI.map(x => o(`${x + 12} 280 ${x + 12} 500`, 0)).join(''), '#b9c5cb', .6, 'opacity=".6"')
    + cizgi(o('195 262 500 268 850 286 1150 350 1275 432', 0), '#0a0d10', 4)),
  veri: V + vparca('kon', Y.on, alan(o(IC), '#040') + alan(o(OZ), '#0c0') + alan(o(IC), '#00b') + alan(o(OZ), '#00f')) };

/* stop: füme cam altında kahverengi-kırmızı yatak, içte büyük yuvarlak, ortada ikinci, dışta turuncu sinyal */
const T1 = [598, 478, 100], T2 = [838, 545, 92], T3 = [1062, 600, 66], YU = [T1, T2, T3], halka = ([x, y, r], k = 1) => sc(x, y, r * k);
export const arka = {
  renk: zemin('#08090a')
    + parca('kst', Y.st, '#2a1d1b', alan(st('420 340 640 380 800 430 1040 480 1190 530 1290 600 1230 660 900 655 640 610 500 560 440 470'), '#57413a') + alan(st('600 380 800 425 1040 478 1040 540 920 520 720 495'), '#4a0f16')
      + alan(halka(T1), '#7c2f30') + alan(halka(T1, .84), '#9a3a3a') + alan(halka(T1, .5), '#6d2023') + alan(halka(T2), '#7f2025') + alan(halka(T2, .84), '#a4262c') + alan(halka(T2, .5), '#701419') + alan(halka(T3), '#81492b') + alan(halka(T3, .8), '#a7613a')
      + cizgi(YU.map(t => halka(t)).join(''), '#1c1110', 1.6) + alan(st('400 620 520 650 800 722 1250 742 1475 612 1300 640 900 660 600 610'), '#0f0f11', 'opacity=".8"')
      + alan(Y.st, '#0b0808', 'opacity=".18"') /* füme cam */ + cizgi(st('640 372 800 424 1040 474 1180 516', 0), '#8b7d74', 1.8))
    + parca('kta', Y.ta, '#8a1626', alan(ta('150 130 500 110 850 165 900 230 790 290 400 280 200 270'), '#b71c30') + cizgi(ta('420 200 880 235', 0), '#d2465a', 1.2) + alan(ta('140 160 170 135 370 150 400 175 400 235 375 250 165 232 140 210'), '#6b1a22') + alan(ta('152 165 175 146 365 160 390 180 390 228 368 240 172 222 152 205'), 'url(#b)'), '#2a0509')
    + parca('kya', Y.ya, '#a3142a', alan(ya('140 270 480 130 510 150 460 230 280 300 150 305'), '#cf1c35') + cizgi(ya('115 215 500 88', 0), '#e58a96', 1.6), '#2a0509'),
  veri: V + vparca('kst', Y.st, alan(halka(T1), '#050') + alan(halka(T1, .84), '#0b7') + alan(halka(T1, .5), '#0ff') + alan(halka(T2), '#050') + alan(halka(T2, .84), '#0b7') + alan(halka(T2, .5), '#0ff'))
    + vparca('kta', Y.ta, '') + vparca('kya', Y.ya, '') };
