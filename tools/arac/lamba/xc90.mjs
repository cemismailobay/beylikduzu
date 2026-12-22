import { yaziF } from './ortak.mjs';
// Volvo XC90 far ve stopları, kullanıcının fotoğraflarından. Birim mm (lamba.mjs).
export const kutu = { on: [-1.32, 1.06, .56, .228, 45], ar: [-.86, 1.68, .36, .86, 45], boy: 1024, yazi: [1.5, 1.235, .23] };
const ON = 'M24 150 L27 96 Q30 80 52 70 Q140 36 250 25 Q400 12 500 9 Q524 8 532 28 Q540 50 528 84 Q520 112 492 130 Q450 158 404 165 Q330 173 240 172 L58 167 Q26 165 24 150Z';
const T = 'M37 109 Q230 92 404 74 Q452 52 498 21 L524 27 Q520 48 505 57 Q462 82 441 93 Q418 128 402 163 L364 168 Q376 130 398 98 Q230 116 38 132 Q31 121 37 109Z'; // Thor'un çekici
const kup = [[128, 68, 36, 19], [243, 53, 38, 20], [349, 42, 38, 19]];
const mercek = []; for (let i = 0; i < 7; i++) mercek.push([62 + i * 46, 149 - i * .6, 12.5]); for (let i = 0; i < 4; i++) mercek.push([200 + i * 46, 126 - i * 3.6, 10]);
const kupYol = (d) => kup.map(([x, y, w, h]) => `<rect x="${x - w / 2 - d}" y="${y - h / 2 - d}" width="${w + 2 * d}" height="${h + 2 * d}" rx="${5 + d}" transform="rotate(-5 ${x} ${y})"/>`).join('');
export const on = {
  renk: `<defs><linearGradient id="z" x2="0" y2="1"><stop offset="0" stop-color="#59636c"/><stop offset=".45" stop-color="#2b3238"/><stop offset="1" stop-color="#14181c"/></linearGradient>
    <linearGradient id="k" x2="0" y2="1"><stop offset="0" stop-color="#eef2f5"/><stop offset=".5" stop-color="#8b959d"/><stop offset="1" stop-color="#3b434a"/></linearGradient>
    <linearGradient id="t" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#dfe6ec"/><stop offset="1" stop-color="#b4bfc8"/></linearGradient>
    <radialGradient id="m"><stop offset="0" stop-color="#cfd8df"/><stop offset=".28" stop-color="#5c6871"/><stop offset=".62" stop-color="#1a1f24"/><stop offset=".8" stop-color="#7f8b94"/><stop offset="1" stop-color="#2a3036"/></radialGradient><clipPath id="c"><path d="${ON}"/></clipPath></defs>
    <rect x="-20" y="-20" width="620" height="280" fill="#14181c"/><g clip-path="url(#c)"><rect width="560" height="228" fill="url(#z)"/>
    ${kup.map(([x, y, w, h]) => `<path d="M${x - w - 14} ${y - 40} L${x + w + 16} ${y - 44} L${x + w / 2 + 6} ${y + h} L${x - w / 2 - 6} ${y + h + 2}Z" fill="url(#k)" opacity=".75"/>`).join('')}
    ${[70, 186, 298, 408].map((x, i) => `<path d="M${x + 14} 0 L${x - 8} 118 L${x + 4} 118 L${x + 28} 0Z" fill="#0d1013"/>`).join('')}
    <g fill="#f3f7fa" stroke="#0f1215" stroke-width="2.5">${kupYol(0)}</g>
    ${mercek.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#m)" stroke="#0c0e10" stroke-width="2"/>`).join('')}
    <path d="M470 84 L522 58 L516 108 L452 146Z" fill="#6d767e" opacity=".55"/><path d="M482 96 L508 84 L504 106 L474 124Z" fill="#c8762c" opacity=".7"/>
    <path d="${T}" fill="url(#t)" stroke="#0e1114" stroke-width="3" paint-order="stroke"/></g>
    <path d="${ON}" fill="none" stroke="#08090b" stroke-width="7"/><path d="M40 82 Q140 44 250 33 Q400 20 500 17" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2.5"/>`,
  // R: bölge, G: gündüz farı ve park (T), B: kısa/uzun far
  veri: `<path d="${ON}" fill="#f00" stroke="#f00" stroke-width="5"/><style>.e *{mix-blend-mode:screen}</style><g class="e"><path d="${T}" fill="#0f0"/><g fill="#003">${mercek.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g><g fill="#00f">${kupYol(1)}</g><g fill="#00a">${mercek.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r * .5}"/>`).join('')}</g><g fill="#004">${kupYol(13)}</g></g>`
};
const AR = 'M92 32 L118 40 Q126 48 160 100 L221 190 Q262 252 279 306 Q290 340 286 392 Q283 430 262 462 Q236 496 232 530 L229 694 Q230 726 256 746 Q286 766 288 790 L290 822 Q288 830 276 829 L30 820 Q16 819 17 802 L30 640 Q36 560 50 528 Q66 480 128 438 Q196 392 214 356 Q230 322 206 272 Q176 212 140 160 Q104 100 92 60Z';
const KIL = 'M106 52 Q140 122 184 188 Q236 262 248 318 Q252 364 206 402 Q160 436 116 468 Q80 496 70 556 Q58 640 48 760 Q44 796 72 798 L268 806'; // ışık kılavuzu
const IZGARA = 'M150 474 Q210 432 246 420 L250 440 Q214 484 213 530 L210 700 Q212 738 236 758 L262 780 L84 776 Q78 700 92 580 Q100 510 150 474Z';
const nok = []; for (let y = 440; y < 780; y += 13) for (let x = 84; x < 262; x += 13) nok.push([x + (y % 26 ? 0 : 0), y]);
const cizgi = []; for (let y = 40; y < 440; y += 6) cizgi.push(`M0 ${y}H360`);
export const arka = {
  renk: `<defs><linearGradient id="a" x2="1" y2="0"><stop offset="0" stop-color="#b3151f"/><stop offset=".5" stop-color="#d81f2b"/><stop offset="1" stop-color="#a0121b"/></linearGradient><linearGradient id="b" x2="0" y2="1"><stop offset="0" stop-color="#d9d4d2"/><stop offset="1" stop-color="#8d8583"/></linearGradient>
    <clipPath id="d"><path d="${AR}"/></clipPath><clipPath id="g"><path d="${IZGARA}"/></clipPath></defs>
    <rect x="-20" y="-20" width="420" height="920" fill="#4a060b"/><g clip-path="url(#d)"><rect width="360" height="860" fill="url(#a)"/><path d="${cizgi.join('')}" stroke="#3a0407" stroke-width="1.6" opacity=".55"/>
    <path d="${IZGARA}" fill="#4a070c" stroke="#2c0407" stroke-width="4"/><g clip-path="url(#g)"><g fill="#d6222d">${nok.map(([x, y]) => `<rect x="${x - 4.6}" y="${y - 4.6}" width="9.2" height="9.2" rx="2"/>`).join('')}</g></g>
    <path d="${KIL}" fill="none" stroke="#6d0a10" stroke-width="22" stroke-linecap="round"/><path d="${KIL}" fill="none" stroke="#f5323c" stroke-width="16" stroke-linecap="round"/><path d="${KIL}" fill="none" stroke="#ff6a6e" stroke-width="3.5" stroke-linecap="round" opacity=".75" transform="translate(-3 -2)"/>
    <path d="M30 553 L234 560 L233 577 L28 570Z" fill="url(#b)"/><path d="M30 561 L234 568" stroke="#6b5f5e" stroke-width="1.5"/></g>
    <path d="${AR}" fill="none" stroke="#120102" stroke-width="7"/><path d="M56 528 Q46 580 38 700" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="4"/>`,
  // R: bölge, G: park lambası (kılavuz), B: fren (ızgara)
  veri: `<path d="${AR}" fill="#f00" stroke="#f00" stroke-width="5"/><style>.e *{mix-blend-mode:screen}</style><g class="e"><path d="${KIL}" fill="none" stroke="#040" stroke-width="30" stroke-linecap="round"/><path d="${KIL}" fill="none" stroke="#0f0" stroke-width="16" stroke-linecap="round"/><clipPath id="h"><path d="${IZGARA}"/></clipPath><g clip-path="url(#h)"><rect width="360" height="860" fill="#005"/><g fill="#00f">${nok.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5"/>`).join('')}</g></g><path d="${KIL}" fill="none" stroke="#00a" stroke-width="16"/></g>`
};
// arka yazı, bagaj kapağına dik bakıştan (soldan sağa)
export const yazi = [...'VOLVO'].map((c, i) => yaziF(c, 495 + i * 127.5, 26, 27, 'Rockwell, Georgia', 1.25)).join('') + yaziF('XC90', 170, 196, 34, 'Bahnschrift, Arial', 1.3, 1, 400);
