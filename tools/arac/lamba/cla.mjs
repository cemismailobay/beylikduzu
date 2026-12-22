// Mercedes CLA 2024 (C118): kaş gibi üst gündüz farı, iki LED modülü; arkada ince üst çubuk ve alt kol
import { govde, veri, cizgi, alan, kutucuk, daire, kilavuz } from './ortak.mjs';
export const kutu = { on: [-1.29, .83, .66, .32, 45], ar: [-.17, .99, .72, .349, 30], boy: 512 };
const ON = 'M16 152 Q22 142 34 138 L322 74 Q480 50 628 42 Q640 44 640 56 L638 86 L484 216 Q442 242 408 245 L76 245 Q64 244 60 232 L22 162Z';
const KAS = 'M46 156 L324 94 Q480 68 616 60', goz = (x, y) => kutucuk(x, y, 100, 74, 18, '#07090b') + kutucuk(x, y, 90, 64, 15, '#cfd8de') + kutucuk(x, y, 80, 54, 11, '#262e35') + daire(x, y, 24, 24, 'url(#m)', 'stroke="#aab5bd" stroke-width="3"') + cizgi(`M${x - 34} ${y - 18} L${x + 34} ${y - 21}`, '#eef3f6', 4);
export const on = {
  renk: govde(ON, '#11151a', alan('M40 168 L330 104 L620 68 L560 130 Q420 120 66 230Z', '#2d363f', 'opacity=".8"') + goz(220, 172) + goz(358, 158) + alan('M430 116 L590 84 L486 178 L436 202Z', '#1b2127') + cizgi('M446 130 L566 98M448 150 L540 122M448 170 L512 146', '#46525c', 5) + cizgi('M84 232 L404 232 Q438 226 474 202', '#7f8b94', 5) + cizgi(KAS, '#39434b', 21) + cizgi(KAS, '#f2f6f8', 14), 6),
  veri: veri(ON, cizgi(KAS, '#0f0', 14), [[220, 172], [358, 158]].map(([x, y]) => kutucuk(x, y, 80, 54, 11, '#007') + daire(x, y, 22, 22, '#00f') + cizgi(`M${x - 34} ${y - 18} L${x + 34} ${y - 21}`, '#00c', 4)).join(''))
};
const AR = 'M12 186 L52 60 Q56 48 74 48 L390 46 Q560 58 690 78 Q700 82 696 94 L682 121 Q678 126 660 128 L420 160 Q360 190 308 204 L28 192 Q12 192 12 186Z';
const UST = 'M78 78 L388 74 Q540 84 662 98', ALT = 'M58 144 L300 150 Q350 146 404 124';
export const arka = {
  renk: govde(AR, 'url(#fume)', alan('M66 96 L390 92 L408 116 Q350 136 300 138 L56 132Z', '#7d101a') + [0, 1].map(s => [90, 116, 142, 168, 194, 220, 246, 272, 298, 324, 350].map(x => kutucuk(x, 104 + s * 16, 17, 9, 2.5, '#d9252f')).join('')).join('') + alan('M44 162 L300 168 L346 160 L300 192 L36 184Z', 'url(#b)') + cizgi([80, 110, 140, 170, 200, 230, 260, 290].map(x => `M${x} 166V188`).join(''), '#85898b', 3) + alan('M424 94 L660 110 L650 120 L430 146Z', '#8d131d') + kilavuz(UST, 15) + kilavuz(ALT, 12) + cizgi('M398 40 Q420 100 424 170', '#08090a', 7), 6),
  veri: veri(AR, cizgi(UST, '#0f0', 15) + cizgi(ALT, '#0f0', 12), [0, 1].map(s => [90, 116, 142, 168, 194, 220, 246, 272, 298, 324, 350].map(x => kutucuk(x, 104 + s * 16, 18, 10, 2.5, '#00f')).join('')).join('') + cizgi(UST, '#00b', 15) + cizgi(ALT, '#00f', 12) + alan('M66 96 L390 92 L408 116 Q350 136 300 138 L56 132Z', '#005'))
};
