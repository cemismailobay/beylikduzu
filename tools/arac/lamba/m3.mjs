// BMW M3 E92: D biçimli çift halka (angel eyes); arkada iç içe kıvrılan ışık kılavuzları ve LED adası
import { govde, veri, cizgi, alan, kutucuk, daire, izgara, kilavuz } from './ortak.mjs';
export const kutu = { on: [-1.24, .71, .68, .33, 45], ar: [-.2, .945, .62, .3, 30], boy: 512 };
const ON = 'M16 210 Q18 202 30 192 L98 110 Q150 80 252 60 Q400 48 618 48 Q634 50 640 66 L666 134 Q666 148 652 154 Q540 186 410 206 Q270 226 140 226 L32 216 Q14 216 16 210Z';
const D = (x, y, r) => `M${x - r * .62} ${y + r * .8} A${r} ${r} 0 1 1 ${x + r * .62} ${y + r * .8} Z`;
const goz = (x, y, r) => daire(x, y, r + 9, r + 7, '#0c0f12') + cizgi(D(x, y, r), '#4a545d', 15) + cizgi(D(x, y, r), '#f1f5f8', 9) + cizgi(D(x, y, r - 13), '#b9c4cc', 3.5) + daire(x, y, r - 19, r - 19, 'url(#m)', 'stroke="#59656e" stroke-width="3"') + cizgi(`M${x - r * .36} ${y - r * .3} Q${x} ${y - r * .58} ${x + r * .3} ${y - r * .34}`, '#fff', 4, 'opacity=".55"');
export const on = {
  renk: govde(ON, '#14191e', alan('M96 112 Q250 64 620 54 L650 130 Q600 96 470 88 Q250 84 70 170Z', '#39444e', 'opacity=".75"') + alan('M446 100 Q560 96 640 130 L560 166 Q480 186 430 190 Q470 150 446 100Z', '#232b32') + goz(188, 150, 47) + goz(350, 138, 58) + cizgi('M108 112 Q160 88 256 72 Q400 60 616 60', '#c4ced6', 6) + kutucuk(560, 128, 74, 18, 8, '#8d5a30', 'opacity=".55" transform="rotate(10 560 128)"'), 7),
  veri: veri(ON, cizgi(D(188, 150, 47), '#0f0', 10) + cizgi(D(350, 138, 58), '#0f0', 10), daire(188, 150, 29, 29, '#008') + daire(188, 150, 13, 13, '#00f') + daire(350, 138, 39, 39, '#009') + daire(350, 138, 18, 18, '#00f'))
};
const AR = 'M16 242 Q18 234 26 190 L60 76 Q66 56 90 53 L320 48 Q450 48 556 62 Q576 66 584 88 L598 140 L590 216 Q588 230 570 232 L320 256 L30 256 Q16 254 16 242Z';
const K1 = 'M54 104 C58 158 92 186 146 188 L424 188', K2 = 'M86 96 C92 134 114 154 156 156 L410 156', K3 = 'M40 146 C44 204 88 224 146 224 L286 224', led = izgara(214, 70, 384, 126, 18, (x, y) => kutucuk(x + (y - 70) * .12, y, 12, 11, 2.5, '#e63640'));
export const arka = {
  renk: govde(AR, 'url(#a)', alan('M196 60 L388 56 L402 134 L236 136 Q196 130 196 60Z', '#5a0c13') + led + kilavuz(K1, 13) + kilavuz(K2, 11) + kilavuz(K3, 12) + kutucuk(352, 226, 104, 12, 4, '#e3dcdb', 'stroke="#5a0c13" stroke-width="3"') + alan('M424 76 L566 80 L580 138 L574 206 L456 218Z', '#a8141d') + kutucuk(506, 116, 112, 18, 6, '#6a0c14') + kutucuk(506, 116, 98, 9, 4, '#f0343f') + cizgi('M462 160 H566M462 184 H562', '#7a0f17', 5) + cizgi('M402 46 L456 254', '#0c0d0f', 7) + cizgi('M74 70 Q200 58 384 58', '#fff', 4, 'opacity=".3"'), 7),
  veri: veri(AR, cizgi(K1, '#0f0', 13) + cizgi(K2, '#0f0', 11) + cizgi(K3, '#0f0', 12) + kutucuk(506, 116, 98, 10, 4, '#0a0'), led.replace(/#e63640/g, '#00f') + cizgi(K1, '#00b', 13) + cizgi(K2, '#00b', 11) + alan(AR, '#004') + kutucuk(506, 116, 98, 10, 4, '#00f'))
};
