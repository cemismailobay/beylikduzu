// Toyota Proace City 2025: iki parça üst gündüz farı, iki LED modülü, altta ince çizgi; arkada boydan dikey stop
import { govde, veri, cizgi, alan, kutucuk, daire, kilavuz } from './ortak.mjs';
export const kutu = { on: [-1.12, 1.04, .6, .29, 45], ar: [-.76, 1.345, .285, .68, 45], boy: 1024 };
const ON = 'M16 198 Q18 160 42 98 Q46 88 60 85 Q160 53 270 45 L558 27 Q574 29 572 46 Q568 90 558 112 Q532 162 508 183 Q340 209 142 216 Q60 215 28 206 Q16 206 16 198Z';
const G1 = 'M104 96 Q190 74 286 68', G2 = 'M318 65 L486 54', ALT = 'M66 190 Q200 202 340 192 Q450 184 502 152';
const goz = (x, y, r) => kutucuk(x, y, r * 2.5, r * 1.9, 17, '#07090b') + kutucuk(x, y, r * 2.5 - 10, r * 1.9 - 10, 13, '#c5ced5') + kutucuk(x, y, r * 2.5 - 20, r * 1.9 - 20, 9, '#29323a') + daire(x, y, r * .6, r * .6, 'url(#m)', 'stroke="#a7b2ba" stroke-width="3"');
export const on = {
  renk: govde(ON, '#13171c', alan('M50 104 Q200 62 560 40 L550 108 Q400 90 40 170Z', '#2f3942', 'opacity=".8"') + goz(196, 140, 39) + goz(352, 128, 39) + alan('M424 92 L542 76 L512 140 L430 164Z', '#1c232a') + alan('M492 84 L550 76 L528 124 L494 142Z', '#a5622c', 'opacity=".6"') + [G1, G2].map(g => cizgi(g, '#3a444c', 21) + cizgi(g, '#f2f6f8', 14)).join('') + cizgi(ALT, '#dbe3e8', 6), 6),
  veri: veri(ON, cizgi(G1, '#0f0', 14) + cizgi(G2, '#0f0', 14) + cizgi(ALT, '#050', 6), [[196, 140], [352, 128]].map(([x, y]) => kutucuk(x, y, 78, 54, 9, '#007') + daire(x, y, 22, 22, '#00f')).join(''))
};
const AR = 'M12 598 L22 480 L30 220 L34 20 Q36 9 48 9 Q86 11 112 40 Q152 84 178 190 Q198 280 198 360 L196 560 L188 622 L210 657 Q208 665 196 663 L22 609 Q12 604 12 598Z';
const DIK = 'M62 36 L56 230 L50 420 L42 566 Q42 594 66 602 L176 636', H = []; for (let y = 96; y < 336; y += 17) H.push(y);
export const arka = {
  renk: govde(AR, 'url(#a)', alan('M88 60 Q132 96 152 190 Q168 280 168 340 L88 340Z', '#5c0b12') + H.map(y => { const s = Math.min(160, 96 + (y - 60) * .5); return `<rect x="96" y="${y - 5}" width="${Math.max(14, s - 98)}" height="10" rx="2.5" fill="#dd2530"/>`; }).join('') + alan('M88 356 L172 356 L170 512 L86 512Z', 'url(#b)', 'stroke="#4a070c" stroke-width="5"') + cizgi([376, 396, 416, 436, 456, 476, 496].map(y => `M94 ${y}H165`).join(''), '#8b8f91', 3) + alan('M84 526 L170 526 L164 604 L82 580Z', '#7d101a') + kilavuz(DIK, 25), 7),
  veri: veri(AR, cizgi(DIK, '#0f0', 24), H.map(y => { const s = Math.min(160, 96 + (y - 60) * .5); return `<rect x="96" y="${y - 6}" width="${Math.max(14, s - 98)}" height="12" rx="2.5" fill="#00f"/>`; }).join('') + alan('M88 60 Q132 96 152 190 Q168 280 168 340 L88 340Z', '#005') + cizgi(DIK, '#00c', 24) + alan('M84 526 L170 526 L164 604 L82 580Z', '#00a'))
};
