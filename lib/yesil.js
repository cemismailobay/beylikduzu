/* PARÇA C: ağaç, çalı, çit. Kurallar: docs/GRAFIK-PARCALAR.md
   Kapatma: adrese ?kapat=yesil */

/** Bütün haritadaki cadde ağacı üst sınırı. */
export const agacSinir = LOW => LOW ? 6500 : 14000;

/** Ağaçlar çizime hazırlanırken bir kez (yükleme ekranında) çağrılır. null dönerse oyunun eski ağaçları kurulur.
    Kendi ağacını kurarsan { gor(px, pz, ort2) } döndür: gor saniyede ~2 kez (ışınlanınca hemen) çağrılır, hangi hücrenin hangi ayrıntıyla çizileceğini seçer; ort2: { surus, dynR }.
    ort: { trees: [[x, z, boy, tür?]] (yerler ve gövde çarpışması bitmiş, dokunma), scene, MAT, hash, blobGeo, PHONE, LOW, PBR, SHADOWS, VIEW,
           alanlar() → [[sınıf, köşeler]] (park, grass, wood...), yer(x, z, pay) → oraya çalı konabilir mi, renk(m) → yaprak malzemesini ayarlardaki renk filtresine bağlar } */
export function yesil(ort) { return null; }
