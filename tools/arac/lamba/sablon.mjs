// ŞABLON: <ad>.mjs. Birim mm, kutunun sol üstünden. Önde X içten dışa, arkada dıştan içe. Yuvayı olc.py on:/ar: çiziminden oku (2 piksel = 1 mm), içini fotoğraftan çiz.
import { govde, veri, cizgi, alan, kutucuk, daire, yaziF } from './ortak.mjs';
// on/ar: [u0, üst v, en, boy (m), yana açı°, yukarı eğim°?]; boy: yazı şeridi üstündeki piksel yüksekliği, 4'ün katı; yazi: [en, üst y, boy]. Değerler taslak/<ad>.json "lamba" ile aynı olmalı
export const kutu = { on: [-1.2, 0.83, 0.7, 0.24, 45], ar: [-0.3, 1, 0.56, 0.25, 35], boy: 440, yazi: [1.5, 0.99, 0.045] };
const ON = 'M20 120 L300 40 L660 40 L600 160 L200 200Z', AR = 'M20 60 L540 60 L460 220 L80 160Z';
export const on = { renk: govde(ON, '#15181b', daire(380, 120, 40, 40, 'url(#m)'), 6), veri: veri(ON, cizgi('M200 80 L600 60', '#0f0', 8), daire(380, 120, 26, 26, '#00f')) };          // yeşil: gündüz/park, mavi: kısa-uzun far
export const arka = { renk: govde(AR, 'url(#a)', '', 5), veri: veri(AR, cizgi('M60 80 L480 80', '#0f0', 10), alan('M120 120 L400 120 L380 180 L160 160Z', '#00f')) };                   // yeşil: park, mavi: fren
export const yazi = yaziF('MARKA', 750, 20, 23, 'Arial', 1.3, 8, 700, true);
