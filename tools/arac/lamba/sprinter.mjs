// Mercedes Sprinter: şeffaf camlı halojen far (kısa, uzun, içte sinyal), dikey kırmızı stop, kapak tarafında şeffaf geri lambası
import { govde, veri, cizgi, alan, daire } from './ortak.mjs';
export const kutu = { on: [-1.96, 1.2, 0.7, 0.3, 45], ar: [-1.46, 1.46, 0.34, 0.66, 45], boy: 600 };
const ON = 'M113 103 L200 83 L250 75 L350 59 L450 49 L500 45 L560 44 L628 46 Q646 48 651 60 Q653 74 643 95 L622 131 L592 173 L562 199 L520 220 L470 230 L400 240 L300 250 L225 255 L160 255 L130 249 L105 236 L91 221 L98 197 L108 160Z';
const GUN = 'M262 88 L206 100 Q150 112 134 142 L104 214', IC = [[424, 130, 70, 58], [292, 146, 50, 50]];   /* kısa ve uzun far: x, y, yarıçaplar */
export const on = {
  renk: govde(ON, '#aab2b8', alan('M640 50 L560 48 L480 52 L500 160 L446 182 L470 230 L560 200 L620 132Z', '#c4cacf') + alan('M644 70 L446 184 L470 232 L560 202 L622 132Z', '#8b949b') + cizgi('M638 64 L540 122 L446 182', '#eef2f4', 4)
    + alan('M500 48 L350 62 L250 78 L206 100 L240 206 L446 190 L500 150Z', '#dde2e5') + alan('M262 86 L206 100 Q150 112 134 142 L104 214 L240 208 L262 150Z', '#b9c1c7') + alan('M246 142 L140 158 L112 206 L240 206Z', '#8f989f')
    + cizgi('M352 78 L300 112 L250 160 L214 206', '#eef2f4', 5, 'opacity=".9"') + IC.map(([x, y, a, b]) => daire(x, y, a + 5, b + 5, '#6f7a82') + daire(x, y, a, b, 'url(#r)') + cizgi(`M${x - a * .45} ${y - b * .8}V${y + b * .8} M${x + a * .5} ${y - b * .78}V${y + b * .78}`, '#59646c', 5, 'opacity=".6"') + daire(x + a * .1, y - b * .1, a * .32, b * .3, '#5b666e') + daire(x + a * .1, y - b * .1, a * .24, b * .2, 'url(#krom)')).join('')
    + daire(186, 158, 25, 24, '#c9892f', 'opacity=".55"')
    + alan('M462 196 L300 207 L104 214 L92 222 L106 237 L160 255 L300 250 L470 230Z', '#5f676d') + cizgi([...Array(22)].map((_, i) => `M${120 + i * 16} ${212 - i * .7}l-4 38`).join(''), '#8b949a', 4, 'opacity=".7"') + cizgi('M462 196 L300 207 L104 214', '#e6eaed', 4)
    + cizgi(GUN, '#ffffff', 11) + cizgi('M630 54 L560 51 L450 57 L350 67 L262 82', '#f3f6f8', 4, 'opacity=".8"'), 7),
  veri: veri(ON, cizgi(GUN, '#0f0', 14), IC.map(([x, y, a, b]) => daire(x, y, a, b, '#005') + daire(x, y, a * .6, b * .6, '#00f')).join(''))
};
const AR = 'M54 45 L100 42 L150 46 L200 59 L240 76 L273 93 L276 250 L286 400 L290 480 L298 611 L52 611 L49 350 L46 230 L50 125Z';
const SEF = 'M284 128 L262 134 Q236 160 230 226 L230 292 Q234 356 256 408 L294 468Z', PARK = 'M112 66 V440', FREN = 'M66 62 H98 V146 H66Z M66 486 H150 L164 508 L176 560 H66Z';
export const arka = {
  renk: govde(AR, '#a80f1a', alan('M46 42 H142 V480 H46Z', '#d81a28') + alan('M136 40 L168 48 V430 L148 400Z', '#4a0710') + alan('M168 44 L280 90 L280 128 L240 140 L222 226 L224 300 L250 410 L290 480 L290 560 L200 440 L168 400Z', '#780d17')
    + alan('M48 152 H96 V366 L64 410 H48Z', '#a01320') + cizgi([...Array(17)].map((_, i) => `M50 ${160 + i * 14}H94`).join('') + 'M62 154V404 M78 154V388', '#d63a44', 2.5, 'opacity=".7"') + cizgi('M98 154 V366 L66 410', '#ef3a46', 3)
    + cizgi('M112 60 V450', '#f0323e', 16) + cizgi('M108 64 V446', '#ff8a8e', 3, 'opacity=".7"')
    + alan('M46 470 H146 L170 500 L296 552 L298 612 H46Z', '#b8121e') + alan('M168 396 Q182 446 214 478 L292 540 L292 562 L196 512 L166 490Z', '#c91a27') + cizgi('M168 396 Q182 446 214 478 L292 540', '#f0555e', 4) + alan('M172 506 L292 566 L294 592 L192 588Z', '#5a0912') + cizgi('M50 472 H146 M50 514 H158 L176 584', '#5a0912', 5) + cizgi('M50 520 H152', '#f0555e', 4)
    + alan(SEF, '#c8232e', 'stroke="#c8232e" stroke-width="9"') + alan(SEF, '#4d565c') + cizgi('M278 146 Q250 164 244 230 V292 Q248 350 266 392 L288 430 M284 162 Q260 178 256 232 V290 Q260 342 274 374 L290 404 M286 182 Q270 194 268 236 V286 Q271 330 288 366', '#c3cbd0', 4), 6),
  veri: veri(AR, cizgi(PARK, '#0f0', 26), alan(FREN, '#00f') + cizgi(PARK, '#003', 26))
};
