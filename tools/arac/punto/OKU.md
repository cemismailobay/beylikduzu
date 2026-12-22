# Punto kasası sıfırdan (Blender 5.3, arka planda)
Kasa hazır model değil: `alan.py` içindeki eğrilerle tanımlı matematiksel yüzey. Ölçüler iki fotoğraftan çözüldü.

1. `cam.py`: iki fotoğraftaki ortak noktalardan kameraları ve ölçüleri çözer, `cam.json` yazar.
2. `alan.py`: kasa yüzeyi. `kenar.js` modelin dış hattını fotoğrafın üstüne çizer.
3. `izdus.py`: fotoğraftaki çizgileri (kapı, cam, far) kasanın üstüne taşır.
4. `pano.js`: cam, far, stop, ızgara, kapı çizgisi çizimleri (SVG). Far ve stop fotoğraf pikselinde çizilir.
5. `kur.py`: hepsini kurar, `punto.blend` yazar. `cek.py`: resim çeker. `az.py`: oyun hali için üçgen düşürme denemesi.

Betikler bu klasörde çalıştırılır. `kenar.js` ve `kirp.js` fotoğrafları ister (`punto_on-capraz.webp`, `punto_arka-capraz.webp`; git dışında, `araba-fotograflari/`).

## Oyun hali
1. `node pano.js` (çizimler), 2. `blender -b --factory-startup -P lamba.py`, 3. `node ../lamba.mjs punto5` (far ve stop), 4. `blender -b --factory-startup -P oyun.py -- <assets/cars>` (yaklaşık 1 dk; `DOKU=0` yalnız ağ).

`oyun.py` kasayı simetrik azaltır, cam ve kapı kenarından keser, yüzeyden sapan kenarları böler, dokuyu yüzeyden hesaplar. `SINA` satırı yarık, ters ve kopuk üçgenleri sayar; bozuksa dosya yazılmaz. Sonra `CAR_MDL_V` artırılır.
