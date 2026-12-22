// Porsche 911 (991): eğik oval far, tek yuvarlak mercek; arkada ince uzun stop
import { genis, govde, veri, cizgi, alan, kutucuk } from './ortak.mjs';
export const kutu = { on: [.075, -1.055, .34, .47, 15, 64], onEn: 320, ar: [-.09, .9, .62, .3, 30], boy: 704, yazi: [.66, .803, .062] };
// far yüzeyi 64° yatık: çizim yüzeye dik bakıştan. Eğim boyunca 1.5 kat uzun ki önden ve üstten yuvarlak okunsun
const elips = (cx, cy, rx, ry, aci = 12) => { const a = aci * Math.PI / 180, P = []; for (let i = 0; i < 48; i++) { const t = i / 48 * 2 * Math.PI, x = rx * Math.cos(t), y = ry * Math.sin(t); P.push((cx + x * Math.cos(a) - y * Math.sin(a)).toFixed(1) + ' ' + (cy + x * Math.sin(a) + y * Math.cos(a)).toFixed(1)); } return 'M' + P.join('L') + 'Z'; };
const ON = elips(170, 235, 128, 192), IC = elips(170, 235, 106, 168), LX = 184, LY = 186, ALT = 'M112 352 Q160 318 222 322 Q214 356 174 372 Q134 380 112 352Z';
const halka = (rx, ry, r, w) => `<path d="${elips(LX, LY, rx, ry)}" fill="none" stroke="${r}" stroke-width="${w}"/>`;
export const on = {
  renk: govde(ON, '#c9ced2', alan(IC, 'url(#gumus)', 'stroke="#23282c" stroke-width="7"') + `<clipPath id="i"><path d="${IC}"/></clipPath><g clip-path="url(#i)">` + cizgi('M56 344 Q140 296 270 300', '#7b848b', 5) + cizgi('M56 339 Q140 291 270 295', '#e6eaed', 4) + alan(ALT, 'url(#k)', 'stroke="#6b747b" stroke-width="3"') + alan('M136 350 Q166 332 204 332 Q196 350 170 360 Q148 364 136 350Z', '#f4f7f9', 'opacity=".8"') + '</g>'
    + alan(elips(LX, LY, 74, 104), '#7d868d') + alan(elips(LX, LY, 67, 96), '#1c2126') + alan(elips(LX, LY, 57, 83), '#e9eef1') + alan(elips(LX, LY, 46, 67), '#59646d') + alan(elips(LX, LY, 41, 60), 'url(#m)') + cizgi('M160 156 Q178 132 206 140', '#fff', 7, 'opacity=".7"'), 5),
  veri: veri(ON, halka(51, 75, '#0c0', 11) + alan(ALT, '#070'), alan(elips(LX, LY, 55, 80), '#006') + alan(elips(LX, LY, 36, 52), '#00f') + alan(ALT, '#004'))
};
const AR = 'M10 154 L46 80 Q54 70 80 70 L380 57 Q500 55 598 63 Q607 66 606 78 L592 152 Q589 170 570 172 L390 175 L200 169 L20 163 Q8 161 10 154Z';
const led = []; for (let x = 206; x < 570; x += 24) led.push(x); const kab = [70, 96, 122, 148, 174];
export const arka = {
  renk: govde(AR, 'url(#a)', alan('M186 80 L590 74 L584 104 L190 106Z', '#4b080e') + led.map(x => kutucuk(x, 91, 16, 14, 3, '#d8232e')).join('') + cizgi(kab.map(x => `M${x} 82 L${x - 24} 152`).join(''), '#ef4a53', 9, 'opacity=".75"') + cizgi('M196 119 H566', '#5e0a11', 17) + cizgi('M196 119 H566', '#f7c3c6', 9) + cizgi('M200 141 H548', '#5e0a11', 19) + cizgi('M200 141 H548', '#e9dfe0', 11) + cizgi('M220 141 H540', '#a99c9e', 11, 'stroke-dasharray="1 7"') + cizgi('M30 156 L390 163 L576 160', '#e8303b', 6), 6),
  veri: veri(AR, cizgi('M196 119 H566', '#0f0', 10) + cizgi('M60 104 L196 119', '#090', 7) + cizgi('M30 156 L390 163 L576 160', '#070', 6), led.map(x => kutucuk(x, 91, 17, 15, 3, '#00f')).join('') + cizgi('M196 119 H566', '#00d', 12) + alan(AR, '#003'))
};
// arka yazı, bagaj kapağına dik bakıştan (soldan sağa)
export const yazi = genis('PORSCHE', 330, 31, 27, 85, 7.5, true);
