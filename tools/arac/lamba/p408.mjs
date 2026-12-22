// Peugeot 408: ince LED far, altında "köpek dişi" gündüz farı; arkada boydan boya siyah bant, üç eğik pençe
import { govde, veri, cizgi, alan } from './ortak.mjs';
export const kutu = { on: [-1.27, 0.92, 0.8, 0.56, 45], ar: [-0.2, 1.08, 0.7, 0.14, 30], boy: 472 };
const ON = 'M32 131 L100 117 L250 87 L350 67 L450 47 L500 42 L555 43 Q592 46 622 56 L560 115 L508 167 L456 247 L406 380 L350 505 L306 523 L276 522 L352 367 L402 250 L440 171 L400 174 L300 184 L200 196 L100 209 L4 221 L4 192Z';
const DIS = 'M466 188 L427 254 L378 377 L316 508', UST = 'M140 122 L250 100 L350 80 L450 61 L556 56';
const IC = 'M134 132 L200 117 L300 98 L400 79 L500 66 L556 64 L508 154 L440 160 L300 174 L200 186 L78 201 Q94 160 134 132Z';
/* üç far bloğu: x, y, en, boy; bölmelerle aynı eğimde */
const GOZ = [[446, 114, 84, 44], [282, 139, 88, 40], [142, 164, 60, 34]].map(([x, y, w, h]) => `M${x - w / 2 + h * .15} ${y - h / 2 + w * .09}L${x + w / 2 + h * .15} ${y - h / 2 - w * .09}L${x + w / 2 - h * .15} ${y + h / 2 - w * .07}L${x - w / 2 - h * .15} ${y + h / 2 + w * .07}Z`);
export const on = {
  renk: govde(ON, '#14181b', alan('M560 58 L622 57 L510 164 L508 154Z', '#8d99a2') + alan(IC, 'url(#t)')
    + alan('M372 86 L400 79 L500 66 L556 64 L508 154 L440 160 L346 169Z', '#c3ccd2', 'opacity=".6"') + alan('M212 116 L300 98 L372 84 L346 169 L172 189Z', '#d3dade', 'opacity=".6"')
    + cizgi('M372 84 L346 168 M212 115 L172 188', '#6d7982', 5) + cizgi('M520 72 L486 152', '#ffffff', 6, 'opacity=".8"')
    + GOZ.map(d => alan(d, 'url(#t)', 'stroke="#8b979f" stroke-width="4" stroke-linejoin="round"')).join('')
    + cizgi(UST, '#ffffff', 7) + cizgi('M4 222 L200 196 L440 171 L508 167', '#0b0d0f', 7)
    + alan('M440 174 L506 170 L456 247 L406 380 L350 505 L306 523 L276 522 L352 367 L402 250Z', '#77828a') + cizgi(DIS, '#dbe2e7', 28) + cizgi(DIS, '#ffffff', 16), 5),
  veri: veri(ON, cizgi(UST, '#0f0', 9) + cizgi(DIS, '#0f0', 26), alan(IC, '#003') + GOZ.map(d => alan(d, '#00f')).join(''))
};
const AR = 'M27 52 Q38 41 52 37 L75 29 L100 26 L160 25 L250 26 L350 29 L400 33 L450 38 L500 43 L550 51 L620 54 L720 54 L720 103 L600 105 L550 107 L400 111 L300 115 L200 116 L125 116 Q100 114 86 106 L62 80Z';
/* pençeler dıştan içe küçülür, üst ucu dışa yatık */
const PENCE = ['M112 44 L212 42 L222 74 L212 100 L164 102 Q132 80 112 44Z', 'M222 43 L318 47 L329 76 L316 99 L252 100 Q234 78 222 43Z', 'M328 49 L402 56 Q420 66 428 82 L414 96 L352 97 Q338 78 328 49Z'], hep = (f) => PENCE.map(f).join('');
const OZ = 'M138 58 L202 56 L209 74 L202 89 L170 90 Q150 76 138 58Z M243 58 L309 61 L316 76 L307 88 L259 89 Q249 74 243 58Z M347 62 L395 67 L412 81 L406 87 L360 87 Q352 76 347 62Z', INCE = 'M424 68 L500 70 L560 73 L720 73';
export const arka = {
  renk: govde(AR, '#0c0e10', alan('M44 48 L80 36 L160 32 L350 36 L450 47 L340 42 L200 38 L112 41 L122 60 L62 64Z', '#6b767e', 'opacity=".75"') + alan('M66 68 L124 66 L150 104 L112 108Z', '#2b3137')
    + hep(d => alan(d, 'url(#a)') + cizgi(d, '#efb9bc', 4, 'opacity=".9"')) + alan(OZ, '#f0454f') + cizgi('M146 63 L197 62 M250 64 L303 66 M354 68 L392 72', '#ffc4c6', 4, 'opacity=".8"')
    + cizgi(INCE, '#c9c6bd', 7) + cizgi(INCE, '#f4f2ea', 2.5), 4),
  veri: veri(AR, hep(d => alan(d, '#0b0')) + alan(OZ, '#0f0') + cizgi(INCE, '#060', 7), hep(d => alan(d, '#00f')))
};
