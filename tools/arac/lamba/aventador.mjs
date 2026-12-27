// Lamborghini Aventador: önde Y gündüz ışığı, arkada yan yatmış üç Y. Çizim fotoğraf pikselinde (far: ön çapraz x6, stop: arka x9 kesiti), köşeler kasadaki yerlerine homografiyle taşınır
import { krom, DEFS, veri, cizgi, alan } from './ortak.mjs';
// far yüzeyi 59° yatık ve 25° yana bakar, çizim ona dik bakıştan; stop düzlemi 18°
export const kutu = { on: [-0.45, -1.35, 0.51, 0.36, 25, 59], onEn: 512, ar: [0.22, 0.87, 0.58, 0.18, 18], boy: 536, yazi: [0.3, 0.805, 0.05] };
const R = Math.PI / 180;
/** kasadaki nokta [x, y, |z|] -> kutuda mm (game.js lambaDoku ile aynı hesap) */
export const yer = (k, on, [x, y, z]) => { const a = k[4] * R, b = (k[5] || 0) * R, u = x * Math.cos(a) - z * Math.sin(a), d = y * Math.cos(b) - (x * Math.sin(a) + z * Math.cos(a)) * Math.sin(b); return [1000 * (on ? u - k[0] : k[0] - u), 1000 * (k[1] - d)]; };
/** en küçük kareler homografi: P piksel -> Q mm */
const homo = (P, Q) => { const M = Array.from({ length: 8 }, () => Array(9).fill(0)); P.forEach(([x, y], i) => { const [u, v] = Q[i]; for (const r of [[x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]]) for (let j = 0; j < 8; j++) for (let k = 0; k < 9; k++) M[j][k] += r[j] * r[k]; });
  for (let i = 0; i < 8; i++) { let p = i; for (let j = i; j < 8; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < 8; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let k = i; k < 9; k++) M[j][k] -= f * M[i][k]; } } const h = M.map((r, i) => r[8] / r[i]);
  return (x, y) => { const w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; }; };
/* köşeler: [piksel x, y, kasada x, y, |z|] (metre, fotoğraflardan çözüldü) */
export const KOSE = {
  on: [[85, 598, .548, .581, 2.158], [225, 445, .563, .615, 2.105], [550, 320, .625, .64, 2.032], [1600, 88, .842, .686, 1.826], [1105, 608, .797, .582, 2.045], [930, 828, .782, .533, 2.14], [395, 885, .662, .522, 2.213]],
/* stop: kasadaki yüzün köşeleri (kasa.py tc lbo lbk tl), 4 mm içeriden: taşan çizim üstteki yatay saca düşüp güneşte bembeyaz parlıyordu */
  ar: [[92, 120, .362, .808, 2.193], [600, 85, .527, .806, 2.139], [1500, 108, .853, .801, 2.031], [1500, 345, .848, .712, 1.996], [600, 380, .537, .726, 2.164], [100, 180, .385, .796, 2.19]] };
export const tasi = (k, on, K) => { const f = homo(K.map(q => [q[0] / 1000, q[1] / 1000]), K.map(q => yer(k, on, q.slice(2)))); return (x, y) => f(x / 1000, y / 1000); };
const Fo = tasi(kutu.on, 1, KOSE.on), Fa = tasi(kutu.ar, 0, KOSE.ar), s = v => v.map(t => t.toFixed(1)).join(' ');
/* "x y x y ..." -> yol */
export const yol = F => (t, kapali = 1) => { const n = t.trim().split(/[\s,]+/).map(Number), L = []; for (let i = 0; i < n.length; i += 2) L.push(s(F(n[i], n[i + 1]))); return 'M' + L.join('L') + (kapali ? 'Z' : ''); };
export const cember = F => (x, y, r, n = 40) => { let t = ''; for (let i = 0; i < n; i++) t += `${x + r * Math.cos(i / n * 2 * Math.PI)} ${y + r * Math.sin(i / n * 2 * Math.PI)} `; return yol(F)(t); };
const o = yol(Fo), oc = cember(Fo), a = yol(Fa);
/* kenar: köşelerin kendisi (homografi artığı kasayla arada açıklık bırakmasın) */
const cevre = (k, on, K) => 'M' + K.map(q => s(yer(k, on, q.slice(2)))).join('L') + 'Z';
export const artik = [[Fo, kutu.on, 1, KOSE.on], [Fa, kutu.ar, 0, KOSE.ar]].map(([F, k, on, K]) => K.map(q => { const p = F(q[0], q[1]), r = yer(k, on, q.slice(2)); return +Math.hypot(p[0] - r[0], p[1] - r[1]).toFixed(1); }));
const govde = (C, zemin, ic, id) => `${DEFS}<rect x="-40" y="-40" width="900" height="600" fill="#08090a"/><clipPath id="${id}"><path d="${C}"/></clipPath><g clip-path="url(#${id})"><rect x="-40" y="-40" width="900" height="600" fill="${zemin}"/>${ic}</g><path d="${C}" fill="none" stroke="#050606" stroke-width="5"/>`;

const ON = cevre(kutu.on, 1, KOSE.on), Y = o('638 420 668 393 762 384 780 690 1128 476 1385 236 1478 192 1172 505 1095 598 850 672 775 710 700 748 605 864 412 880 412 858 638 720');
const LED = [[290, 530], [425, 487], [293, 617], [430, 573], [300, 705], [440, 655], [445, 737]], alti = (x, y, r) => o(Array.from({ length: 6 }, (_, i) => `${x + r * Math.cos(i * Math.PI / 3)} ${y + r * Math.sin(i * Math.PI / 3)}`).join(' '));
const SINYAL = [420, 495, 580, 665].map(y => o(`600 ${y + 6} 632 ${y} 632 ${y + 48} 596 ${y + 54}`)).join('');
export const on = {
  renk: govde(ON, '#0d1013',
    alan(o('85 598 225 445 1600 88 1540 150 1260 285 900 352 640 405 240 480'), '#262a4a') + alan(o('225 445 1600 88 1500 150 900 300 420 420'), '#3a2f63', 'opacity=".7"') /* üstteki mor-mavi cam yansıması */
    + alan(o('150 590 250 490 630 415 630 730 410 855 300 760'), '#14191e') + cizgi(o('500 485 630 452', 0) + o('505 570 630 540', 0) + o('530 650 630 630', 0), '#323a42', 1.5)
    + LED.map(([x, y]) => alan(alti(x, y, 34), '#c9d2d8') + alan(alti(x, y, 24), '#3f4a53') + alan(oc(x - 6, y - 6, 9, 10), '#f2f6f8')).join('') + alan(SINYAL, '#b98a35')
    + alan(o('770 384 900 352 1260 285 1400 235 1145 480 785 680'), '#111519') + alan(oc(1015, 445, 134), '#a7b1b8') + alan(oc(1015, 445, 122), '#20262b') + alan(oc(1015, 445, 110), 'url(#r)') + alan(oc(1015, 445, 96), '#39434b') + alan(oc(1015, 445, 70), '#6f7e89') + cizgi(o('925 462 1105 440', 0), '#1c2226', 2) + alan(oc(985, 405, 20, 14), '#eef4f7') + alan(o('1118 345 1160 335 1182 398 1140 462'), '#dfe6ea')
    + alan(o('640 860 720 745 860 684 1105 608 930 828'), '#101316') + cizgi(o('640 860 720 745 860 684 1100 612', 0), '#2f363c', 1.5)
    + alan(Y, '#eef3f6', 'stroke="#87929a" stroke-width="1.5"'), 'oc'),
  veri: veri(ON, alan(Y, '#0f0'), alan(oc(1015, 445, 112), '#009') + alan(oc(1015, 445, 74), '#00f') + LED.map(([x, y]) => alan(alti(x, y, 24), '#00d')).join('')) };

const AR = cevre(kutu.ar, 0, KOSE.ar), D3 = [0, 326, 652];
/* bir Y: iki kol + dışa giden sap; dx: kaçıncı */
const kol = (dx, t) => a(t.map(([x, y]) => `${Math.min(x + dx, 1500)} ${y}`).join(' '));
const YY = D3.map(d => kol(d, [[596, 96], [640, 96], [700, 206], [892, 206], [884, 240], [702, 244], [604, 352], [560, 352], [664, 236]])).join(''), OZ = D3.map(d => kol(d, [[640, 150], [692, 214], [886, 212], [884, 232], [690, 238]])).join('');
const SARI = D3.map(d => kol(d, [[676, 98], [842, 98], [858, 132], [694, 132]])).join(''), BEYAZ = D3.map(d => kol(d, [[694, 134], [858, 134], [880, 182], [712, 182]])).join(''), KIR = D3.map(d => kol(d, [[636, 342], [692, 264], [892, 260], [850, 336]])).join('');
const GERI = a('385 115 505 108 572 206 480 304 398 272 450 205');
export const arka = {
  renk: govde(AR, '#1d0c10', alan(a('92 120 385 100 450 205 398 290 480 330 300 280 100 180'), '#5b171d') + alan(a('180 180 290 170 300 220 210 215'), '#a32029') + alan(GERI, '#8f989e') + alan(a('440 115 495 112 556 206 470 292 420 268 500 205'), '#dbe2e6') + cizgi(a('520 100 588 206 500 325', 0), '#3b3336', 4)
    + alan(YY, '#4d1c2a', 'stroke="#0f0608" stroke-width="2"') + alan(OZ, '#a583a4') + alan(SARI, '#b9681c') + cizgi(D3.map(d => [715, 750, 785].map(x => x + d < 1480 ? a(`${x + d} 100 ${x + d + 14} 130`, 0) : '').join('')).join(''), '#f0a548', 3) + alan(BEYAZ, '#c3a6a6') + alan(KIR, '#c9141f') + cizgi(D3.map(d => a(`${700 + d} 270 ${Math.min(884 + d, 1498)} 267`, 0)).join(''), '#f0444c', 2.5), 'ac'),
  veri: veri(AR, alan(YY, '#0c0') + alan(OZ, '#0f0') + alan(KIR, '#050'), alan(KIR, '#00c') + alan(OZ, '#00a')) };

/* arka el yazısı: fotoğraftaki harflerin üstünden çizildi (birim: 16 kat büyütülmüş fotoğraf noktası), 21.8 cm genişlik */
const EL = 'M405 128Q402 160 345 156M405 140Q400 95 350 100Q290 110 265 175Q245 235 180 240Q130 240 140 215Q155 200 200 220Q250 245 310 236M395 180Q330 165 318 210Q315 240 345 238Q380 225 397 180Q383 225 393 238M396 238L418 180M406 215Q440 170 455 185Q450 215 440 238M448 212Q485 170 503 185Q498 215 490 232Q500 245 530 222Q600 170 630 130M622 135Q585 190 572 225Q575 245 610 236Q650 215 640 190Q625 178 600 200M700 185Q660 180 650 215Q655 243 690 236Q725 215 715 188Q705 180 690 190Q725 200 748 180Q752 194 778 188Q762 215 752 238M880 182Q825 170 805 212Q810 240 840 232Q870 215 885 182L845 262Q820 285 790 265M848 258Q900 235 930 200Q985 155 995 130M992 132Q960 170 935 238M943 215Q985 175 1000 187Q995 215 985 238Q1020 215 1040 182L1018 238Q1060 215 1080 182L1062 238M1070 215Q1110 175 1128 187Q1120 215 1112 238Q1150 215 1175 182Q1155 225 1165 238Q1190 238 1225 210M1070 150L1074 148M1226 152L1230 150';
export const yazi = krom((r, k = 1) => `<g transform="translate(150 25) scale(.1955) translate(-688 -186)"><path d="${EL}" fill="none" stroke="${r}" stroke-width="${22 * k}" stroke-linecap="round" stroke-linejoin="round"/></g>`).replaceAll('translate(0 1.8)', 'translate(0 .5)').replaceAll('translate(0 1)', 'translate(0 .2)').replaceAll('#ffd000', '#ffff00').replaceAll('#ffa800', '#fff000');
