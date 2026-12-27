/* PARÇA D: hız. Kurallar: docs/GRAFIK-PARCALAR.md
   Kapatma: adrese ?kapat=hiz (hepsi) ya da ?kapat=deniz, zemin, duman, doku, gizle (tek tek) */
import * as T from './three.module.min.js';

/** Deniz ağı: PlaneGeometry yerine kullanılacak geometri ya da null (eskisi: 40 km, 160x160). Yatık düzlem (XY), merkez (-12000, 6000); uv gerekli. ort: { PHONE, LOW, PBR, VIEW } */
export function denizAg(ort) { return null; }
/** Denizin her görünürlük turunda (saniyede ~2) çağrısı: deniz.visible kapatılabilir. */
export function denizGor(deniz, px, pz, ort) {}

/** Arazi zemini parçaları (1 km, userData.c = [x, z, yarı en]) kurulunca bir kez. ort: { terrH, TERR, TGS, VIEW, PHONE, LOW } */
export function zeminKur(parcalar, ort) {}
/** updateGroundVis görünürlüğü yazdıktan sonra, saniyede ~2: geometriyi uzaklığa göre değiştirebilirsin. */
export function zeminGor(parcalar, px, pz) {}

/* Duman, kıvılcım, alev: sönen parça atılmaz, aynı doku ve karışımla yeniden kullanılır */
const bos = new Map();
export const duman = {
  /** position, scale, material.opacity taşıyan parça; ek: toplamalı karışım mı */
  al(scene, tex, ek, katman) {
    const k = tex.uuid + ek, l = bos.get(k); let s = l?.pop();
    if (!s) { s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: ek ? T.AdditiveBlending : T.NormalBlending })); s.layers.set(katman); s.userData.k = k; scene.add(s); }
    s.visible = true; s.material.opacity = 1; return s;
  },
  ver(s) { s.visible = false; const k = s.userData.k, l = bos.get(k); if (l) l.push(s); else bos.set(k, [s]); },
  /** her kare, parçalar yürüdükten sonra */
  ciz(camera) {}
};

/** Araba dokusu açılmadan önce: sen açacaksan true döndür (t.image / t.mipmaps / t.needsUpdate senin işin; grafik bağlantısı kopunca yeniden çağrılır). */
export function dokuAc(yol, t, ort) { return false; }

/** Arkada kalan şehir karesini gizleme; her kare çizimden hemen önce. kareler: Map('i,j' → { cx, cz, group, seen, on (görüşte), gizli }).
    Gizlemek için c.gizli = true/false yaz, sonra c.group.visible = c.on && c.seen && !c.gizli. ort: { me, lmGroups, SHADOWS, PHONE, dt } */
export function gizle(kareler, camera, ort) {}

/** Kare ilk kez görünmeden (ekran kartına yüklenmeden) hemen önce, bir kez. */
export function kareHazir(c) {}
