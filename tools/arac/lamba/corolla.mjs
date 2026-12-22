// Toyota Corolla sedan (E210): eğik krom perdeli üç göz, üstte ince gündüz farı; arkada üst çizgi ve dışta kıvrılan kırmızı kol
import { govde, veri, cizgi, alan, kutucuk, daire, kilavuz } from './ortak.mjs';
export const kutu = { on: [-1.24, .83, .5, .242, 45], ar: [-.12, 1.04, .7, .339, 30], boy: 512 };
const ON = 'M20 182 L74 104 Q82 96 96 94 L420 44 Q434 43 436 58 L460 164 Q462 176 448 178 L190 200 L30 190 Q16 190 20 182Z';
const perde = [[176, 84, 126, 196], [264, 72, 214, 192], [440, 60, 424, 178]], led = [[134, 146], [150, 134], [128, 164], [212, 132], [230, 120], [206, 152], [224, 144]];
export const on = {
  renk: govde(ON, '#15191d', alan('M90 104 L426 54 L440 120 Q300 100 50 176Z', '#323b43', 'opacity=".8"') + alan('M196 92 L262 82 L222 176 L158 182Z', '#0c0f12') + daire(346, 122, 47, 45, '#0b0d0f') + daire(346, 122, 42, 40, '#dfe6ea') + daire(346, 122, 34, 32, 'url(#m)') + cizgi('M326 112 Q338 98 358 102', '#fff', 4, 'opacity=".6"') + led.map(([x, y]) => daire(x, y, 9, 8, '#e9eef1', 'stroke="#67727b" stroke-width="2.5"')).join('') + perde.map(([a, b, c, d]) => cizgi(`M${a} ${b} L${c} ${d}`, '#5a656e', 11) + cizgi(`M${a} ${b} L${c} ${d}`, '#d7dfe4', 5)).join('') + alan('M388 78 L424 72 L442 150 L408 154Z', '#8d5a30', 'opacity=".5"') + cizgi('M92 110 L418 60', '#0d1013', 14) + cizgi('M92 110 L418 60', '#eef3f6', 8), 6),
  veri: veri(ON, cizgi('M92 110 L418 60', '#0f0', 8) + perde.slice(0, 2).map(([a, b, c, d]) => cizgi(`M${a} ${b} L${c} ${d}`, '#050', 5)).join(''), daire(346, 122, 40, 38, '#007') + daire(346, 122, 25, 24, '#00f') + led.map(([x, y]) => daire(x, y, 9, 8, '#00f')).join(''))
};
const AR = 'M16 164 L40 60 Q46 48 62 48 L440 42 L672 48 Q686 50 688 64 L688 93 L496 168 Q486 172 470 172 L186 175 L28 170 Q14 170 16 164Z';
const KOL = 'M392 64 L250 64 Q222 66 208 90 L172 166 L262 166 L286 112 Q292 98 306 98 L392 98Z', kan = [[70, 92, 178, 82], [58, 116, 168, 108], [48, 140, 156, 134]];
export const arka = {
  renk: govde(AR, '#1d0a0d', alan('M20 164 L46 58 L230 54 Q200 70 188 92 L150 170Z', '#4a0b12') + kan.map(([a, b, c, d]) => cizgi(`M${a} ${b} L${c} ${d}`, '#d22531', 7)).join('') + alan('M300 106 L640 104 L486 160 L276 162Z', '#2b2f33') + alan('M416 108 L614 106 L494 150 L416 152Z', 'url(#b)', 'opacity=".85"') + cizgi('M436 112V148M456 112V148M476 112V148M496 112V146M516 112V140M536 112V132', '#74797c', 3) + kutucuk(344, 130, 88, 40, 6, '#6b4a34', 'opacity=".8"') + alan(KOL, '#e62833', 'stroke="#4a070c" stroke-width="5"') + cizgi('M206 100 L178 160M224 84 L190 160', '#ff7178', 3, 'opacity=".6"') + kilavuz('M414 78 H650', 17, '#e92b36') + cizgi('M640 98 L488 162 L280 165', '#e3e8eb', 6) + cizgi('M402 44 V172', '#060708', 7), 6),
  veri: veri(AR, cizgi('M414 78 H650', '#0f0', 17) + alan(KOL, '#0d0'), alan(KOL, '#00f') + kan.map(([a, b, c, d]) => cizgi(`M${a} ${b} L${c} ${d}`, '#00f', 8)).join('') + cizgi('M414 78 H650', '#00a', 17) + alan('M20 164 L46 58 L230 54 Q200 70 188 92 L150 170Z', '#003'))
};
