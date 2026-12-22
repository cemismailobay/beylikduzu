// Lamba çizimlerinin ortak parçaları. Birim mm; X soldan sağa (önde içten dışa, arkada dıştan içe), Y yukarıdan aşağı.
export const DEFS = `<defs>
<linearGradient id="z" x2="0" y2="1"><stop offset="0" stop-color="#59636c"/><stop offset=".45" stop-color="#2b3238"/><stop offset="1" stop-color="#14181c"/></linearGradient>
<linearGradient id="k" x2="0" y2="1"><stop offset="0" stop-color="#f1f4f6"/><stop offset=".5" stop-color="#939da5"/><stop offset="1" stop-color="#454e55"/></linearGradient>
<linearGradient id="krom" x2=".3" y2="1"><stop offset="0" stop-color="#eef2f5"/><stop offset=".3" stop-color="#9aa6af"/><stop offset=".5" stop-color="#dfe5e9"/><stop offset=".75" stop-color="#77838c"/><stop offset="1" stop-color="#c3ccd2"/></linearGradient>
<linearGradient id="gumus" x2=".2" y2="1"><stop offset="0" stop-color="#d9dde0"/><stop offset=".6" stop-color="#a5acb2"/><stop offset="1" stop-color="#7c848b"/></linearGradient>
<linearGradient id="t" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#dfe6ec"/><stop offset="1" stop-color="#b4bfc8"/></linearGradient>
<radialGradient id="m"><stop offset="0" stop-color="#dfe7ec"/><stop offset=".22" stop-color="#6b7882"/><stop offset=".6" stop-color="#1b2126"/><stop offset=".82" stop-color="#46515a"/><stop offset="1" stop-color="#20262b"/></radialGradient>
<radialGradient id="r" cx=".42" cy=".38"><stop offset="0" stop-color="#f7fafb"/><stop offset=".35" stop-color="#aeb9c1"/><stop offset=".75" stop-color="#6f7c86"/><stop offset="1" stop-color="#c9d1d6"/></radialGradient>
<linearGradient id="a" x2="1" y2=".2"><stop offset="0" stop-color="#a8141d"/><stop offset=".5" stop-color="#cf1e29"/><stop offset="1" stop-color="#981119"/></linearGradient>
<linearGradient id="fume" x2="1" y2=".3"><stop offset="0" stop-color="#3a0a10"/><stop offset="1" stop-color="#5a0d15"/></linearGradient>
<linearGradient id="b" x2="0" y2="1"><stop offset="0" stop-color="#e6e6e4"/><stop offset="1" stop-color="#979997"/></linearGradient></defs>`;
/** yol içine kırpılmış görünüş; kenar: lastik fitil kalınlığı */
export const govde = (yol, zemin, ic, kenar = 7, ust = '') => `${DEFS}<rect x="-40" y="-40" width="900" height="1100" fill="${kenar ? '#0b0c0e' : zemin}"/><clipPath id="c"><path d="${yol}"/></clipPath><g clip-path="url(#c)"><rect x="-40" y="-40" width="900" height="1100" fill="${zemin}"/>${ic}</g><path d="${yol}" fill="none" stroke="#0a0b0c" stroke-width="${kenar}"/>${ust}`;
/** R bölge, G sürekli ışık (gündüz/park), B kısa-uzun far ya da fren */
export const veri = (yol, g, b) => `<path d="${yol}" fill="#f00" stroke="#f00" stroke-width="5"/><style>.e *{mix-blend-mode:screen}</style><clipPath id="v"><path d="${yol}"/></clipPath><g class="e"><g clip-path="url(#v)">${g}${b}</g></g>`;
export const cizgi = (d, r, w, ek = '') => `<path d="${d}" fill="none" stroke="${r}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ek}/>`;
export const alan = (d, r, ek = '') => `<path d="${d}" fill="${r}" ${ek}/>`;
export const kutucuk = (x, y, w, h, r, renk, ek = '') => `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${r}" fill="${renk}" ${ek}/>`;
export const daire = (x, y, rx, ry, renk, ek = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${renk}" ${ek}/>`;
export const izgara = (x0, y0, x1, y1, a, f) => { let s = ''; for (let y = y0; y <= y1; y += a) for (let x = x0; x <= x1; x += a) s += f(x, y); return s; };
/** kılavuz: koyu yatak, ışık çubuğu, parlak öz */
export const kilavuz = (d, w, r = '#f5323c', y = '#6d0a10', p = '#ff8286') => cizgi(d, y, w + 7) + cizgi(d, r, w) + cizgi(d, p, w * .22, 'opacity=".8"');
/** krom harf: R örtme (hep dolu), G parlaklık (karesi alınır). koyu: açık boyalı arabada harf seçilsin diye koyu krom */
export const krom = (ic, koyu = false) => { const [alt, yuz, orta] = koyu ? ['#f03000', '#f09000', '#f06000'] : ['#f04000', '#ffd000', '#ffa800']; return `<g transform="translate(0 1.8)">${ic(alt)}</g><g>${ic(yuz)}</g><g transform="translate(0 1)">${ic(orta, .8)}</g>`; };
/** geniş, köşeli harfler (Porsche): kutu 1.6 x 1 */
const G = { P: 'M0 1V0H1.25Q1.6 0 1.6 .3Q1.6 .6 1.25 .6H0', O: 'M.4 0H1.2Q1.6 0 1.6 .5Q1.6 1 1.2 1H.4Q0 1 0 .5Q0 0 .4 0Z', R: 'M0 1V0H1.25Q1.6 0 1.6 .29Q1.6 .58 1.25 .58H0M1.05 .58L1.6 1', S: 'M1.58 0H.35Q0 0 0 .25Q0 .5 .35 .5H1.25Q1.6 .5 1.6 .75Q1.6 1 1.25 1H.02', C: 'M1.6 0H.45Q0 0 0 .5Q0 1 .45 1H1.6', H: 'M0 0V1M1.6 0V1M0 .5H1.6', E: 'M1.6 0H0V1H1.6M0 .5H1.45' };
export const genis = (metin, x, y, h, adim, w, koyu) => krom((r, k = 1) => [...metin].map((c, i) => `<path transform="translate(${x + (i - (metin.length - 1) / 2) * adim - .8 * h} ${y - h / 2}) scale(${h})" d="${G[c]}" fill="none" stroke="${r}" stroke-width="${w * k / h}" stroke-linejoin="miter"/>`).join(''), koyu);
export const yaziF = (metin, x, y, h, font, en = 1, ara = 0, kalin = 700, koyu = false) => krom((r, k = 1) => `<text transform="translate(${x} ${y + h / 2}) scale(${en} 1)" text-anchor="middle" font-family="${font}" font-weight="${kalin}" font-size="${h * 1.4}" letter-spacing="${ara}" fill="${r}" ${k < 1 ? 'opacity=".9"' : `stroke="${r}" stroke-width=".6"`}>${metin}</text>`, koyu);
