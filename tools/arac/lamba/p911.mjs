// Porsche 911 (991): eğik oval far, tek yuvarlak mercek; arkada ince uzun stop
import { genis, govde, veri, cizgi, alan, kutucuk, daire } from './ortak.mjs';
export const kutu = { on: [-.92, .885, .56, .271, 45], ar: [-.09, .9, .62, .3, 30], boy: 512, yazi: [.66, .803, .062] };
const ON = 'M22 224 C22 170 88 120 140 90 C210 50 300 13 356 12 C412 11 447 38 447 72 C447 112 404 148 374 164 C320 196 272 216 240 225 C190 240 132 267 94 267 C48 267 22 252 22 224Z';
const IC = 'M44 222 C44 180 100 134 150 106 C214 68 300 34 352 33 C398 33 425 50 425 74 C425 104 390 132 362 148 C312 176 264 198 230 206 C186 219 132 246 96 246 C62 246 44 240 44 222Z';
export const on = {
  renk: govde(ON, '#c9ced2', alan(IC, 'url(#gumus)', 'stroke="#23282c" stroke-width="7"') + cizgi(ON, '#6d757c', 20, 'opacity=".35"') + `<clipPath id="i"><path d="${IC}"/></clipPath><g clip-path="url(#i)">` + daire(292, 102, 70, 64, '#7d868d') + daire(292, 102, 62, 58, '#22282d') + cizgi('M92 196 Q200 158 372 160', '#eef1f3', 7) + cizgi('M92 199 Q200 163 372 165', '#4a5259', 3) + alan('M166 196 Q230 168 306 172 Q292 206 236 212 Q184 218 166 196Z', '#eef3f6', 'stroke="#3d454c" stroke-width="4"') + cizgi('M196 184V208M214 180V210M232 177V210M250 175V208M268 174V204', '#8c979f', 3) + '</g>' + daire(292, 100, 53, 51, '#0c0f11') + daire(292, 100, 48, 46, '#e9eef1') + daire(292, 100, 38, 36, '#59646d') + daire(292, 100, 34, 32, 'url(#m)') + cizgi('M268 88 Q280 72 300 72', '#fff', 5, 'opacity=".7"'), 5),
  veri: veri(ON, `<ellipse cx="292" cy="100" rx="43" ry="41" fill="none" stroke="#0b0" stroke-width="9"/>` + alan('M166 196 Q230 168 306 172 Q292 206 236 212 Q184 218 166 196Z', '#0a0'), daire(292, 100, 46, 44, '#006') + daire(292, 100, 30, 28, '#00f') + alan('M166 196 Q230 168 306 172 Q292 206 236 212 Q184 218 166 196Z', '#004'))
};
const AR = 'M10 154 L46 80 Q54 70 80 70 L380 57 Q500 55 598 63 Q607 66 606 78 L592 152 Q589 170 570 172 L390 175 L200 169 L20 163 Q8 161 10 154Z';
const led = []; for (let x = 206; x < 570; x += 24) led.push(x); const kab = [70, 96, 122, 148, 174];
export const arka = {
  renk: govde(AR, 'url(#a)', alan('M186 80 L590 74 L584 104 L190 106Z', '#4b080e') + led.map(x => kutucuk(x, 91, 16, 14, 3, '#d8232e')).join('') + cizgi(kab.map(x => `M${x} 82 L${x - 24} 152`).join(''), '#ef4a53', 9, 'opacity=".75"') + cizgi('M196 119 H566', '#5e0a11', 17) + cizgi('M196 119 H566', '#f7c3c6', 9) + cizgi('M200 141 H548', '#5e0a11', 19) + cizgi('M200 141 H548', '#e9dfe0', 11) + cizgi('M220 141 H540', '#a99c9e', 11, 'stroke-dasharray="1 7"') + cizgi('M30 156 L390 163 L576 160', '#e8303b', 6), 6),
  veri: veri(AR, cizgi('M196 119 H566', '#0f0', 10) + cizgi('M60 104 L196 119', '#090', 7) + cizgi('M30 156 L390 163 L576 160', '#070', 6), led.map(x => kutucuk(x, 91, 17, 15, 3, '#00f')).join('') + cizgi('M196 119 H566', '#00d', 12) + alan(AR, '#003'))
};
// arka yazı, bagaj kapağına dik bakıştan (soldan sağa)
export const yazi = genis('PORSCHE', 330, 31, 27, 85, 7.5, true);
