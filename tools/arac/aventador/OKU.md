# Lamborghini Aventador LP 700-4 (2014): ortak ölçüler

Araba dört parça hâlinde aynı anda yapılıyor. Herkes bu dosyadaki ada, eksene ve ölçüye uyar.

- **Tip ve dosya adı:** `aventador` (`CAR_SPECS.aventador`, `SURUS.aventador`, `TEKER.aventador`, `assets/cars/aventador*.bin|webp`, iç: `aventador_ic.bin`)
- **Eksen (metre):** +z ileri, +y yukarı, +x sürücünün **solu** (direksiyon x > 0). Başlangıç noktası: yerde (y = 0), iki aksın tam ortası, genişliğin ortası.
- **Kesin (fabrika verisi):** boy 4,780 · en 2,030 (aynasız) · yükseklik 1,136 · aks arası 2,700 · iz 1,720 / 1,700 · ön 255/35 ZR19 (9J), arka 335/30 ZR20 (12J)
- **Akslar:** ön z = +1,35, arka z = −1,35. Teker merkezi yüksekliği = yarıçap: ön 0,330, arka 0,3545.
- **Teker dış yüzü:** ön |x| 0,9875, arka 1,005. `TEKER.aventador` beşinci öğesi arka aks: `{ R, dis, en, oran }`. Arka teker ayrı model DEĞİL: oyun ön tekerin geometrisini en × 1,31, çap × 1,074 büyütüp çizer (ek çizim yok).
- **Yaklaşık (kasa bitince ±5 cm oynar):** burun z = +2,39, kuyruk −2,39; ön cam dibi z 1,05, tavanın ön kenarı 0,02, yan camın sonu −0,75; bel y 0,79; kapı z 0,74 … −0,62, alt kenarı y 0,24.
- **Oturma:** iki koltuk, x = ±0,37. Araba alçak: göz y ≈ 0,93 (M3'te 1,14), tavanın iç yüzü y ≈ 1,09.
- **Kapı:** yukarı açılır (makas kapı), menteşe ön üst köşede.

| Parça | Dosyalar |
|---|---|
| Kasa, `game.js`, birleştirme | `tools/arac/aventador/`, `game.js`, `assets/cars/aventador.bin`, `_kabart*` |
| İç | `tools/arac/kabin/aventador.py`, `lib/kokpit.js`, `assets/cars/aventador_ic.bin` |
| Jant, lastik, lamba | `lib/jant.js`, `tools/arac/lamba/aventador.mjs`, `assets/cars/aventador_lamba*` |
| Sürüş, ses | `lib/araclar.js`, `lib/motorses.js` |

`game.js`'te değişiklik gereken parça bunu yazıp kasa parçasına bildirir; dosyayı kendisi değiştirmez.

## Kasa nasıl yapıldı
1. `cam.py`: dört fotoğrafta aynı noktaların pikselleri. Teker ölçüleri sabit tutulup kameralar ve noktalar birlikte çözülür, sonuç `cam.json`. Fotoğraflar git'te yok.
2. `kasa.py`: yarım kafes. Yüz etiketi `malzeme:parça`. `KESKIN` kırık çizgiler, `KEMER` çamurluk ağzı, `PARCA` parça numaraları.
3. `detay.py`: ızgara, panjur, egzoz, ayna, cam çerçevesi, silecek, amblem.
4. `python3 yap.py`: aynalar, böler, `assets/cars/aventador.bin` ve `_kabart*` yazar (~6 sn). `kontrol.py` deliği ve ters yüzü bulur. Sonra `CAR_MDL_V` artır.
5. Kasa ağı değişince kabin de yeniden pişer: `tools/arac/kabin/yap.py -- aventador`.
