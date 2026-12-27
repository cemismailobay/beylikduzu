/* PARÇA B: bina duvarları (sıva, tuğla, beton kaplaması; bina bina değişen cephe). Kurallar: docs/GRAFIK-PARCALAR.md
   Kapatma: adrese ?kapat=cephe */

/** Şehrin üç duvar malzemesi (tur 0 pencereli, 1 bantlı cam, 2 balkonlu) kurulurken birer kez çağrılır, malzemeyi geri verir.
    m: worldDetail'den geçmiş malzeme (vWP, vWN, detTex hazır; onBeforeCompile'ı zincirle, customProgramCacheKey'e kendi ekini koy).
    P: [renk, pürüz] tuval dokuları; P[1] gece yanan pencereyi de belirler (cam koyu), P'nin tuvaline çizersen gece kendiliğinden uyar.
    Senden sonra gündüz (dayWall) ve gece (facade) kodu eklenir: ikisi de outgoingLight'ı değiştirir.
    ort: { PHONE, LOW, PBR, SHADOWS } */
export function cephe(m, P, tur, ort) { return m; }
