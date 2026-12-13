# Araba modeli dönüştürücü

Sketchfab'den indirilen glb modelleri oyunun okuduğu küçük `assets/cars/<ad>.bin` dosyasına çevirir:
gövde boyası, detay (renkler dokudan alınır), 4 cam parçası, ölçüler (teker yeri, cam köşeleri, iç tavan yüksekliği), plaka yeri.
Model içindeki iç mekân, jantlar, plakalar atılır; oyun kendi iç mekânını, jantlarını ve plakasını koyar.

```
npm i @gltf-transform/core@4 @gltf-transform/extensions@4 meshoptimizer sharp
node conv.mjs egea indirilen/egea.glb ../../assets/cars/egea.bin
```

Yeni araba: `carcfg.mjs`'e eksen/ölçek ve malzeme -> sınıf eşlemesi ekle, game.js'te `CAR_SPECS.<tip>.mdl = '<ad>'` yaz, `CAR_MDL_V`'yi artır.
Lisans CC BY ise index.html'deki "Emeği geçenler"e ekle.
