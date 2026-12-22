// Toyota Hilux: U çerçeveli gündüz farı, koyu yatakta mercek ve iki krom kanat; arkada iki şeffaf pencereli kırmızı stop
import { govde, veri, cizgi, alan, daire } from './ortak.mjs';
export const kutu = { on: [-1.42, 1.24, 0.7, 0.27, 45], ar: [-0.92, 1.37, 0.42, 0.46, 45], boy: 532 };
const ON = 'M22 102 L100 87 L200 73 L300 64 L400 54 L500 43 L600 31 L628 30 Q642 48 639 72 Q634 94 618 116 L588 155 L552 202 Q542 220 526 229 L480 234 L400 241 L372 238 Q356 226 330 219 L250 217 L86 222 L52 158Z';
const U = 'M606 46 L500 60 L400 71 L200 91 L76 109 Q54 114 62 132 L88 188 Q94 201 112 201 L250 197 L326 199 L372 214';
const ALT = 'M330 191 L362 204 L400 208 L446 200 L484 186 L526 196 L500 218 L440 230 L396 230 L364 220Z';
const MER = 'M84 126 L200 108 L330 95 L352 120 L346 170 L322 186 L112 188 Q104 186 100 178Z';
export const on = {
  renk: govde(ON, '#0f1316', alan('M400 74 L616 50 L632 66 L612 110 L540 200 L484 184 L446 196 L396 200Z', '#1a2025') + alan(MER, '#2a343d')
    + alan('M92 128 L200 112 L300 101 L296 124 L104 146Z', '#8fa3b5', 'opacity=".75"') + alan('M108 158 L290 142 L290 154 L112 170Z', '#c4d0d9', 'opacity=".7"') + alan('M112 176 L286 168 L286 184 L114 186Z', '#5d6c79')
    + daire(318, 146, 36, 38, '#5f6c76') + daire(318, 146, 31, 33, 'url(#m)') + cizgi('M296 128 Q306 114 324 114', '#ffffff', 4, 'opacity=".8"')
    + alan('M368 112 L398 105 L388 164 L354 172Z', 'url(#krom)') + alan('M416 104 L450 98 L438 146 L454 180 L424 182 L410 148Z', 'url(#krom)') + cizgi('M420 90 L500 80 L588 64', '#aeb9c1', 5)
    + cizgi(U, '#93a1ac', 21) + cizgi(U, '#f4f8fa', 14) + alan(ALT, 'url(#krom)') + cizgi('M372 212 L402 217 L446 209 L486 196', '#ffffff', 5, 'opacity=".8"'), 6),
  veri: veri(ON, cizgi(U, '#0f0', 15), alan(MER, '#004') + daire(318, 146, 48, 48, '#007') + daire(318, 146, 31, 33, '#00f') + alan('M108 154 L290 138 L290 156 L112 172Z', '#00b'))
};
const AR = 'M348 38 L300 41 L240 48 L218 55 L200 70 L170 98 L138 131 L115 168 L89 210 L52 280 Q30 325 27 364 Q26 396 34 408 Q40 415 52 418 L200 426 L350 426 L351 392 L345 359 L349 242 L357 207 L350 177Z';
const P1 = 'M352 88 L290 91 Q262 94 260 120 L261 156 Q264 180 290 182 L352 182Z', P2 = 'M248 256 L352 240 L352 384 L290 378 Q254 372 249 340Z';
const CER = 'M352 64 L272 66 Q238 70 236 104 L236 172 Q238 200 256 211 L226 240 L225 345 Q228 392 270 402 L352 405', KOL = 'M250 194 L212 160 L160 164 L98 232 L210 238 L250 226Z';
export const arka = {
  renk: govde(AR, '#8a1019', alan('M206 62 L222 72 L220 158 L156 160 L122 196 L104 196 L140 128 L176 84Z', '#4d0a12') + alan('M94 244 L206 248 L206 356 L240 414 L60 408 L42 392 L44 344Z', '#5a0b13')
    + cizgi('M62 300 H202 M50 340 H202', '#74101a', 7) + cizgi('M216 63 L176 99 L143 135 L120 172 L95 214 L58 286 Q36 330 34 368 Q34 400 50 408 L110 412', '#c21c28', 9)
    + cizgi(CER, '#a5131d', 34) + cizgi(CER, '#d8222e', 22) + cizgi('M256 211 L354 209', '#c81d29', 24) + alan(KOL, '#e02632') + cizgi('M212 168 L164 171 L112 228', '#ff7f84', 4, 'opacity=".7"') + cizgi('M94 239 L208 243', '#3b070c', 5)
    + [P1, P2].map(d => alan(d, '#22080b', 'stroke="#22080b" stroke-width="12"') + alan(d, 'url(#b)')).join('')
    + alan('M276 108 H340 V166 H280Z', '#8c969d') + alan('M286 114 H336 V136 H288Z', '#e9eef1') + cizgi('M308 108 V166', '#5d676e', 3) + cizgi('M264 286 L348 276 M264 316 L348 310 M266 346 L348 344', '#7d7a74', 5) + cizgi('M282 266 V366 M316 262 V370', '#a5a29a', 3), 5),
  veri: veri(AR, cizgi(CER, '#0f0', 24) + cizgi('M256 211 L354 209', '#0f0', 20) + cizgi('M95 214 L58 286 Q36 330 34 368', '#050', 9), alan(KOL, '#00f') + cizgi(CER, '#00c', 26))
};
