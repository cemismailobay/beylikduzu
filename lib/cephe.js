/* PARÇA B: bina duvarları (sıva, tuğla, beton kaplaması; bina bina değişen cephe). Kurallar: docs/GRAFIK-PARCALAR.md
   Kapatma: adrese ?kapat=cephe */

import * as T from './three.module.min.js';

/* Kaplama dizisi: 3 katman (sıva, tuğla, taş levha), 2 m x 2 m. R,G yüzey eğimi, B parlaklık. Üretimi ve kaynağı assets/cephe/uret.py (Poly Haven, CC0).
   Yüklenene kadar (ya da hiç yüklenemezse) 1x1 düz gri: duvar eskisi gibi görünür. */
const dizi = (d, n, an) => { const t = new T.DataArrayTexture(d, n, n, 3); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = an; t.needsUpdate = true; return t; };
const U = { cpDoku: { value: dizi(new Uint8Array(12).fill(128), 1, 1) } };
let istendi = false;
async function yukle(PHONE) {
  const n = PHONE ? 512 : 1024, im = new Image();
  for (let k = 0; ; k++) try { im.src = 'assets/cephe/duvar_' + n + '.jpg?v=1' + (k ? '&d=' + k : ''); await im.decode(); break; }
    catch (e) { if (k > 5) return console.warn('duvar kaplaması', e); await new Promise(r => setTimeout(r, 1000 * 2 ** k)); }
  const c = document.createElement('canvas'); c.width = n; c.height = 3 * n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
  const eski = U.cpDoku.value; U.cpDoku.value = dizi(new Uint8Array(g.getImageData(0, 0, n, 3 * n).data.buffer), n, PHONE ? 2 : 4); eski.dispose();
}

/* Pencere çizimi 256 px (telefonda 192): cam ve çerçeve game.js'teki WINP / WINP2 / WINP3 ile aynı yerde (yakın 3B ayrıntı onlara hizalı). Gece maskesi P[1]'den gelir, değişmez. */
const cam = (g, x, y, w, h, a, b) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#22384e'); q.addColorStop(.16, a); q.addColorStop(.6, b); q.addColorStop(1, a); g.fillStyle = q; g.fillRect(x, y, w, h);
  g.fillStyle = '#ffffff1c'; g.beginPath(); g.moveTo(x + w * .15, y + h); g.lineTo(x + w * .55, y); g.lineTo(x + w * .85, y); g.lineTo(x + w * .45, y + h); g.fill(); g.fillStyle = '#0a141e70'; g.fillRect(x, y, w, .9); g.fillRect(x, y, .6, h); };
const pencere = (g, x, y, w, h) => { /* söve, dış gölge, iki kanat, mermer denizlik ve altındaki gölge */
  g.fillStyle = '#00000022'; g.fillRect(x - 1, y - 1, w + 2, 1); g.fillStyle = '#c6c6c4'; g.fillRect(x, y, w, h); g.fillStyle = '#9a9a98'; g.fillRect(x, y, w, .6); g.fillRect(x, y, .5, h);
  const k = (w - 6) / 2; cam(g, x + 2, y + 2, k, h - 4, '#3d5a78', '#9fc0da'); cam(g, x + 4 + k, y + 2, k, h - 4, '#3d5a78', '#9fc0da'); g.fillStyle = '#c8c8c6'; g.fillRect(x + 2 + k, y + 2, 2, h - 4); g.fillStyle = '#8d8d8d'; g.fillRect(x + 2.9 + k, y + 2, .3, h - 4);
  g.fillStyle = '#b9b7b2'; g.fillRect(x - 2, y + h, w + 4, 3); g.fillStyle = '#cac8c3'; g.fillRect(x - 2, y + h, w + 4, .8);
  const q = g.createLinearGradient(0, y + h + 3, 0, y + h + 7); q.addColorStop(0, '#00000040'); q.addColorStop(1, '#00000000'); g.fillStyle = q; g.fillRect(x - 2, y + h + 3, w + 4, 4); };
const CIZ = [
  g => pencere(g, 12, 12, 40, 34),
  g => { cam(g, 0, 16, 64, 30, '#365775', '#a8c6dc'); for (const x of [0, 21, 42]) { g.fillStyle = '#c8c8c6'; g.fillRect(x, 16, 2, 30); g.fillStyle = '#00000050'; g.fillRect(x + 2, 16, .5, 30); }
    g.fillStyle = '#00000038'; g.fillRect(0, 15, 64, 1); g.fillStyle = '#bcbcba'; g.fillRect(0, 46, 64, 4); g.fillStyle = '#ececec'; g.fillRect(0, 46, 64, .7); g.fillStyle = '#00000030'; g.fillRect(0, 50, 64, 2); },
  g => { g.fillStyle = '#c6c5c1'; g.fillRect(8, 10, 48, 44); cam(g, 10, 12, 21, 42, '#3a536b', '#93b0c8'); cam(g, 33, 12, 21, 42, '#3a536b', '#93b0c8');
    g.fillStyle = '#00000030'; g.fillRect(3, 33, 58, 5); g.fillStyle = '#bfc1c2'; g.fillRect(2, 38, 60, 18); g.fillStyle = '#00000018'; for (const x of [17, 32, 47]) g.fillRect(x, 39, .5, 17);
    g.fillStyle = '#c8c9c9'; g.fillRect(2, 37, 60, 2); g.fillStyle = '#e6e4df'; g.fillRect(1, 57, 62, 4); g.fillStyle = '#00000034'; g.fillRect(2, 61, 60, 3);
    pencere(g, 77, 13, 38, 34); }];

const BAS = `
uniform mediump sampler2DArray cpDoku; uniform float cpTur;
flat varying vec4 cpBina; /* xyz: bina bina değişen sayılar, w: 1 = pencereli duvar */
vec3 cpD; float cpPerde = 0., cpTas = 0.;`;
const RENK = `#include <color_fragment>
{ vec3 cpT = normalize(vec3(vWN.z, 1e-5, -vWN.x)); float duz = 1. - smoothstep(.5, .8, abs(vWN.y)); /* yatay yüze kaplama yok */
  float tugla = step(vColor.b * 1.6, vColor.r) * step(cpBina.y, .4) * cpBina.w;
  float zemin = step(vWP.y, 3.2) * step(0., vWP.y) * cpBina.w * (1. - tugla);
  cpTas = cpBina.w * (abs(cpTur - 1.) < .5 ? step(cpBina.x, .6) : zemin * step(cpBina.x, .5));
  cpD = texture(cpDoku, vec3((dot(vWP.xz, cpT.xz) + cpBina.z * 2.) * .5, -vWP.y * .5, cpTas > .5 ? 2. : tugla)).rgb * 2. - 1.;
  float camM = 0., duvar = duz;
  #ifdef USE_MAP
    camM = smoothstep(.03, .12, sampledDiffuseColor.b - sampledDiffuseColor.r); duvar *= smoothstep(.5, .85, sampledDiffuseColor.r);
  #endif
  cpD.xy *= duvar; diffuseColor.rgb *= 1. + cpD.z * duvar; float net = 1. - smoothstep(.02, .07, fwidth(vMapUv.y));
  #ifdef USE_MAP
    /* doğrama, denizlik, balkon paneli duvarın boyasını almaz */ diffuseColor.rgb = mix(diffuseColor.rgb, sampledDiffuseColor.rgb * 1.25, .8 * net * duz * cpBina.w * (1. - camM) * (1. - smoothstep(.5, .7, sampledDiffuseColor.r)));
  #endif
  diffuseColor.rgb *= mix(vec3(1.), vec3(.84, .85, .87), zemin * cpTas * duvar); /* taş zemin kat bir ton koyu */
  if (cpBina.w > .5) { vec2 q = fract(vMapUv * vec2(abs(cpTur - 2.) < .5 ? 2. : 1., 1.)), h = floor(vMapUv * vec2(abs(cpTur - 2.) < .5 ? 2. : 1., 1.));
    float s = fract(sin(dot(h + cpBina.xy * 17., vec2(12.9898, 78.233))) * 43758.5453);
    /* kat silmesi: katların arasında ince gölge çizgisi */ diffuseColor.rgb *= 1. - .22 * net * duvar * step(.45, cpBina.z) * (1. - tugla) * smoothstep(.022, .008, abs(q.y - .02));
    /* denizlik uçlarından akan yağmur izi */ if (cpTur < .5) { float iz = max(smoothstep(.05, .0, abs(q.x - .17)), smoothstep(.05, .0, abs(q.x - .83))) * smoothstep(-.35 * s, .24, q.y) * step(q.y, .24); diffuseColor.rgb *= 1. - .20 * iz * net * duvar * cpBina.y * (.4 + s); }
    /* pencerelerin yarısı çıplak, dörtte biri tül perde, dörtte biri değişik yükseklikte stor */ if (abs(cpTur - 1.) > .5) { float tul = step(.75, s), p = camM * step(.5, s) * max(tul, step(mix(.74, .3, fract(s * 7.31)), q.y)); cpPerde = p * .8;
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.33, .35, .37), vec3(.50, .47, .41) * (.9 + .1 * sin(q.x * 220.) * net), tul), cpPerde); } }
}`;
const EGIM = `#include <normal_fragment_maps>
normal = normalize(normal + (viewMatrix * vec4(normalize(vec3(vWN.z, 1e-5, -vWN.x)) * cpD.x + vec3(0., cpD.y, 0.), 0.)).xyz * .9);`;

/** Şehrin üç duvar malzemesi (tur 0 pencereli, 1 bantlı cam, 2 balkonlu) kurulurken birer kez çağrılır, malzemeyi geri verir.
    m: worldDetail'den geçmiş malzeme (vWP, vWN, detTex hazır; onBeforeCompile'ı zincirle, customProgramCacheKey'e kendi ekini koy).
    P: [renk, pürüz] tuval dokuları; P[1] gece yanan pencereyi de belirler (cam koyu), P'nin tuvaline çizersen gece kendiliğinden uyar.
    Senden sonra gündüz (dayWall) ve gece (facade) kodu eklenir: ikisi de outgoingLight'ı değiştirir.
    ort: { PHONE, LOW, PBR, SHADOWS } */
export function cephe(m, P, tur, { PHONE }) {
  if (!istendi) { istendi = true; yukle(PHONE); }
  const c = document.createElement('canvas'), w = tur === 2 ? 128 : 64, k = PHONE ? 3 : 4; c.width = w * k; c.height = 64 * k; const g = c.getContext('2d'); g.scale(k, k); g.fillStyle = '#fff'; g.fillRect(0, 0, w, 64); CIZ[tur](g); P[0].image = c; P[0].needsUpdate = true;
  const once = m.onBeforeCompile, ad = m.customProgramCacheKey(); m.customProgramCacheKey = () => ad + '_cp'; /* üç duvar türü tek program: tür sayı olarak gider */
  m.onBeforeCompile = (s, r) => { once.call(m, s, r); s.uniforms.cpDoku = U.cpDoku; s.uniforms.cpTur = { value: tur };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nflat varying vec4 cpBina;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec3 b = fract(tb.xyx * vec3(.1031, .1030, .0973)); b += dot(b, b.yxz + 33.33); cpBina = vec4(fract((b.xxy + b.yzz) * b.zyx), 1. - step(length(uv - .05), .001)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>' + BAS).replace('#include <color_fragment>', RENK).replace('#include <normal_fragment_maps>', EGIM)
      /* gündüz kodu (dayWall) camı kendi rengiyle örter: perdeli cam ondan sonra geri konur, gece (dyPower 0) konmaz */
      .replace('#include <opaque_fragment>', 'vec3 cpIsik = outgoingLight;\n#include <opaque_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, cpIsik, cpPerde * dyPower);'); };
  return m;
}
