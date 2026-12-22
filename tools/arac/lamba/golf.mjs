// Volkswagen Golf 8 R: mavi çizgi, iki LED modülü, alttan dolanan gündüz farı; arkada iki parçalı füme stop
import { govde, veri, cizgi, alan, kutucuk, daire } from './ortak.mjs';
export const kutu = { on: [-1.12, .82, .62, .3, 45], ar: [-.1, 1.04, .64, .31, 30], boy: 512 };
const ON = 'M10 160 L14 84 L200 64 L420 40 L548 26 Q560 26 564 38 L608 172 Q610 184 598 186 L440 202 Q360 206 296 200 L214 175 L30 165 Q12 166 10 160Z';
const GF = 'M44 148 L206 160 L258 178 L302 146 L330 176 Q372 190 436 186 L562 172 Q588 166 580 142 L556 66', UST = 'M70 100 L300 78 L540 54';
const goz = (x, y, w, h) => kutucuk(x, y, w + 12, h + 12, 20, '#07090b') + kutucuk(x, y, w, h, 16, '#dfe6ea') + kutucuk(x, y, w - 10, h - 10, 12, '#39434b');
const led = [[394, 100], [421, 98], [448, 96], [394, 124], [421, 122], [448, 120]];
export const on = {
  renk: govde(ON, '#12161b', alan('M60 110 L540 62 L584 150 L440 180 L300 176 L210 156 L48 146Z', '#1d242b') + alan('M300 90 L330 86 L316 170 L292 168Z', '#0a0c0e') + goz(168, 126, 104, 54) + alan('M128 112 L200 106 L196 146 L132 146Z', '#a4a58f', 'opacity=".55"') + daire(168, 126, 17, 17, 'url(#m)') + goz(421, 110, 112, 64) + led.map(([x, y]) => daire(x, y, 10.5, 10.5, '#e4e8cf', 'stroke="#59645a" stroke-width="2.5"')).join('') + cizgi(GF, '#2b343c', 15) + cizgi(GF, '#e8eef2', 9) + cizgi(UST, '#e3eaef', 6) + cizgi('M14 92 L200 75 L420 51 L552 37', '#2f66ee', 10), 6),
  veri: veri(ON, cizgi(GF, '#0f0', 10) + cizgi(UST, '#0b0', 7), kutucuk(168, 126, 92, 42, 12, '#007') + daire(168, 126, 18, 18, '#00f') + kutucuk(421, 110, 100, 52, 12, '#005') + led.map(([x, y]) => daire(x, y, 11, 11, '#00f')).join(''))
};
const AR = 'M12 188 Q10 180 18 172 L144 50 Q151 43 164 43 L620 43 Q632 46 624 57 L530 133 Q524 137 512 137 L337 142 L264 189Z';
const BUM = 'M124 134 L160 78 Q167 66 182 66 L322 66 L322 86 L216 86 Q206 86 200 96 L180 134Z', SER = [[272, 101, 100, 9], [268, 120, 108, 10]];
export const arka = {
  renk: govde(AR, 'url(#fume)', alan('M20 184 L62 142 L106 142 L100 186Z', '#d41f2a') + alan('M112 142 L316 142 L262 186 L106 186Z', 'url(#b)') + cizgi([140, 160, 180, 200, 220, 240, 260, 280].map(x => `M${x} 146V182`).join(''), '#7c8084', 3, 'opacity=".7"') + kutucuk(98, 104, 44, 8, 3, '#b01822') + alan(BUM, '#f0303b', 'stroke="#2c060a" stroke-width="4"') + SER.map(([x, y, w, h]) => kutucuk(x, y, w, h, 3, '#e42a35')).join('') + alan('M340 50 L614 50 L522 130 L340 135Z', '#560b13') + cizgi([360, 384, 408, 432, 456, 480, 504, 528].map(x => `M${x} 78V116`).join(''), '#8d131d', 8, 'opacity=".6"') + cizgi('M346 64 H584', '#e42a35', 9) + cizgi('M346 124 H510', '#d9232e', 9) + cizgi('M331 40 V146', '#08090a', 7), 6),
  veri: veri(AR, alan(BUM, '#0f0') + cizgi('M346 64 H584', '#0c0', 9) + alan('M20 184 L62 142 L106 142 L100 186Z', '#050'), SER.map(([x, y, w, h]) => kutucuk(x, y, w, h, 3, '#00f')).join('') + cizgi('M346 124 H510', '#00f', 9) + alan(BUM, '#00a') + alan('M340 70 L580 70 L522 130 L340 135Z', '#003'))
};
