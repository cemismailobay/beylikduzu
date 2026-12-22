// Renault Clio 5: C biçimli gündüz farı, siyah yataklı LED, içte sarı sinyal; arkada C ışıklı kırmızı stop, CLIO yazısı
import { govde, veri, cizgi, alan, kutucuk, daire, yaziF } from './ortak.mjs';
export const kutu = { on: [-1.06, 0.8, 0.6, 0.28, 45], ar: [-0.37, 1.01, 0.56, 0.19, 40], boy: 444, yazi: [1.5, 0.814, 0.045] };
const ON = 'M62 142 L110 108 L225 82 L400 50 L510 33 Q548 28 560 46 Q574 72 560 110 L530 155 L490 200 Q462 224 430 232 L360 243 L300 245 L298 232 L380 221 Q414 214 432 200 L452 178 L350 184 L250 196 L150 203 Q126 204 110 192 L66 162 Q56 152 62 142Z';
const DRL = 'M112 122 L230 96 L400 66 L506 49 Q540 46 542 66 Q540 98 514 142 Q482 194 438 212 Q400 226 312 236', LENS = 'M84 146 L200 116 L300 104 L400 88 L492 78 L474 130 L452 172 L350 178 L250 190 L152 196 L116 186Z';
export const on = {
  renk: govde(ON, '#c9d0d5', alan('M70 140 L114 110 L225 86 L400 54 L510 38 Q550 34 558 60 L540 128 L486 196 L430 228 L300 242 L300 234 L384 220 L440 196 L470 150 L494 78 L300 102Z', 'url(#t)') + cizgi(DRL, '#ffffff', 9) + cizgi(DRL, '#aab4bb', 2, 'stroke-dasharray="2 9"') + alan(LENS, '#0d1013') + cizgi('M96 142 L200 118 L300 106 L400 90 L488 80', '#3b444b', 4)
    + [[402, 130, 84, 62], [308, 142, 76, 58], [222, 152, 66, 52]].map(([x, y, w, h]) => kutucuk(x, y, w, h, 10, '#070809') + kutucuk(x, y, w - 8, h - 8, 8, 'url(#krom)') + alan(`M${x - w / 2 + 8} ${y - 2}h${w - 16}l-6 ${h / 2 - 6}h-${w - 28}z`, '#22292e', 'opacity=".8"') + daire(x, y - 4, 11, 9, 'url(#m)') + cizgi(`M${x - w / 2 + 12} ${y - h / 2 + 9}h${w - 26}`, '#fff', 3, 'opacity=".7"')).join('') + alan('M92 150 L176 132 L172 186 L126 184Z', '#c9771c') + cizgi('M104 152 L170 138 M112 164 L170 152 M124 176 L170 166', '#ffc163', 5) + cizgi('M470 86 L450 168', '#050607', 8), 6),
  veri: veri(ON, cizgi(DRL, '#0f0', 13), [[402, 130], [308, 142], [222, 152]].map(([x, y]) => kutucuk(x, y, 58, 42, 8, '#005') + daire(x, y - 2, 20, 16, '#00f')).join(''))
};
const AR = 'M15 50 L40 28 L120 12 L220 8 L300 17 L400 27 L480 40 L540 53 Q560 60 556 70 Q554 82 540 87 L500 96 L475 107 L450 125 L428 146 Q412 158 390 160 L330 166 L250 170 L160 170 Q120 168 100 156 L52 108Z';
const CI = 'M330 52 L220 40 L120 42 Q66 46 62 62 Q64 90 108 126 Q132 142 180 144 L300 142', IC = 'M250 70 L400 74 L470 82 L436 106 L406 132 L340 138 L262 136 Q240 100 250 70Z';
export const arka = {
  renk: govde(AR, 'url(#a)', alan('M15 50 L40 28 L120 12 L220 8 L300 17 L400 27 L480 40 L540 53 L556 66 L400 52 L220 34 L60 40Z', '#c31a26') + alan('M20 54 L60 44 L96 110 L130 150 L240 156 L240 170 L150 172 L98 156Z', '#5c0912') + alan(IC, '#4a0a12') + alan('M262 82 L392 84 L424 92 L396 126 L276 128Z', 'url(#b)', 'opacity=".75"') + alan('M270 104 L404 106 L394 126 L278 127Z', '#d98a3a', 'opacity=".6"') + cizgi([0, 1, 2, 3, 4, 5, 6].map(i => `M${284 + i * 18} 84V127`).join(''), '#6f5f5c', 2, 'opacity=".5"') + cizgi(CI, '#e8323c', 13) + cizgi(CI, '#ff8a8a', 3, 'opacity=".7"') + cizgi('M60 40 L220 30 L400 46 L540 64', '#f2b9bd', 3.5, 'opacity=".85"') + cizgi('M322 14 V168', '#160305', 4), 5),
  veri: veri(AR, cizgi(CI, '#0f0', 15) + cizgi('M340 54 L530 70', '#070', 8), alan('M96 60 L240 52 L240 134 L150 134 Q110 116 96 60Z', '#00f') + cizgi(CI, '#009', 15))
};
export const yazi = yaziF('CLIO', 750, 20, 23, 'Arial', 1.35, 16, 700, true);
