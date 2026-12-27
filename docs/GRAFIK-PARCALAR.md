# Grafik ve FPS işi: parçalar ve bağlantı yerleri

Herkes **yalnız kendi dosyasına** dokunur. `game.js`, `index.html`, `lib/beykent.js`, `docs/` ve `assets/sehir` yalnız birleştirenindir (F). Bağlantı yetmezse kendin ekleme, F'den iste.

| Parça | Dosya | Nereden çağrılır (`game.js`) | Kapatma (`?kapat=`) | Karede ek yük sınırı |
|---|---|---|---|---|
| A gündüz ışığı, gölge | `lib/gunduz.js` | `dayAPI.install` (yükleme), `dayAPI.step` (her kare, `stepTod`), `dayBlock` (her bina), GLSL `dayHead/dayGround/wallHead/dayWall` (`lib/beykent.js`) | `gunduz` | telefonda işlemci ≤ 0,3 ms ortalama, gölge yenileme karede ≤ 2 ms dilim; ek çizim ≤ 1; zeminde ek doku okuma ≤ 1 |
| B duvar | `lib/cephe.js`, `assets/cephe/` | `cephe(m, P, tur, ort)`, üç duvar malzemesi kurulurken | `cephe` | ek çizim 0; telefonda duvarda ek doku okuma ≤ 2; doku ≤ 5 MB telefon, ≤ 20 MB PC |
| C ağaç, çalı | `lib/yesil.js` | `agacSinir(LOW)`, `yesil(ort)` (yükleme, `buildTrees`), dönen `gor(px, pz)` (saniyede ~2) | `yesil` | telefonda bakış başına ≤ +15 çizim, üçgen artışı ≤ %10; `gor` ≤ 0,3 ms |
| D hız | `lib/hiz.js` | `denizAg/denizGor`, `zeminKur/zeminGor`, `duman`, `dokuAc`, `gizle` (her kare, çizimden hemen önce) | `hiz` ya da `deniz`, `zemin`, `duman`, `doku`, `gizle` | `gizle` telefonda ≤ 0,3 ms; hiçbir sayı artmaz |

İşlevlerin tam sözleşmesi dosyaların başındaki açıklamalarda. Sınırlar başlangıç hedefidir, ölçüm değildir; aşan parça sebebini ve ölçümünü yazar.

## Gölge ayarı ve şekle göre gölge (A)
- Ayarlar > Grafik > **Gölgeler** artık bütün kalitelerde açılıp kapanır (`GFX.sh`, `bdz_gfx` içinde saklanır). Oyun bunu `dayAPI.golge`'ye yazar (true/false; ilk değer oyuna girerken gelir). `lib/gunduz.js` false iken yere hiç gölge düşürmez, renkler kalır. Yüksek'te aynı düğme gerçek gölge haritasını kapatır.
- Araba ve insan: `dayAPI.golgeCiz(L, ort)` tanımlıysa (Yüksek dışında) her kare çağrılır ve oyunun kendi uzayan lekesi çizilmez, yalnız ayak altındaki temas lekesi kalır. `L` düz dizi, 7'şerli: tür (`'araba'` | `'kisi'`), araba türü (`'m3'`) ya da karakter ağı, x, y, z, yön, eğim. Gölge kapalıyken, gece ve içeride `L` boş gelir: ağını gizle. `ort`: { scene, camera, renderer, CARG, CAR_SPECS, PHONE, LOW, INT }. `L`'yi saklama, her kare yeniden dolar.

## Kurallar
- Şehir ağları telefonda hazır paketten gelir (`assets/sehir`): köşe verisi **position, normal, uv, color, tb** (duvar) ve **position, normal, color, surf, tb** (zemin). Yeni köşe alanı ekleme. Duvarda uv: u 1 birim = bir pencere bölmesi (~3,6 m), v 1 birim = bir kat (3,2 m); `.05` sabit uv = düz duvar (penceresiz). `tb.xy` = bina merkezi / 0,25 m, `tb.z` = 1: bina bina değişen sayı buradan üretilir.
- Arazi yalnız görüntüde kayar (`NOTERR` yoksa). Zemin üçgenleri `TGS` ızgarasına kesilidir: uzak zemini kabalaştırırsan üstündeki yolun altına/üstüne taşmadığını yokuşta göster.
- `onBeforeCompile` zincirlenir (önce eskisi çağrılır), `customProgramCacheKey` eskisine ek alır. Işık sayısı değişmez (her şey yeniden derlenir).
- Yeni çizim türü yükleme ekranında sahneye girmiş olmalı ki `derle()` önceden derlesin; yoksa telefonda ilk görüldüğü kare donar.
- Çok oyunculu: çarpışma ve yer bilgisi cihazdan cihaza değişmez. Çalı ve süs çarpışmasızdır.
- PC Yüksek kısılmaz; `PHONE` ile `LOW` aynı şey değildir.
- Tek satırda `//` yok, `/* */`.

## Nasıl denenir
`tools/node_modules` yoksa `cd tools && npm install`. Bulutta `export CHROME=/opt/pw-browsers/chromium`.
```
node tools/arac/olc/bakis.js tel orta once                          # sabit bakışlar: çizim, üçgen, doku MB, resim (8 nokta ~2 dk; YER=perla,sokak,gece ile seç)
node tools/arac/olc/bakis.js tel orta sonra
node tools/arac/olc/bakis.js kiyas once sonra                       # sayı farkı + yan yana resim (tools/arac/is/bakis/)
node tools/arac/olc/golgelendirici.js tel dusuk                      # kırık gölgelendirici var mı; tel ve pc, üç kalitede de çalıştır (Düşük'te MeshLambert var, köşe rengi olmayan malzeme var)
EKSORGU='&kapat=cephe' node tools/arac/olc/bakis.js pc yuksek yok   # parça kapalı
```
Noktalar: perla, sokak, e5, marmara, uzak, aksam, gece, sahil. En az **tel orta** ve **pc orta**; son hâlde **pc yuksek** de. Aynı anda en çok iki tarayıcı. Bulutta kart yok: çizim, üçgen ve MB geçerli, FPS değil. Betik her noktada sahne durulana kadar bekler; yine de birkaç çizimlik farka güvenme, tekrarla.

## Teslim
Kendi dalına gönder (bu dalın üstünden aç), F'ye yaz: dal, commit, önce/sonra tablosu (tel orta, pc orta), kıyas resmi, denenmeyenler. F parçayı tek başına takar, aynı ölçümü alır; görüntü ya da hız tutmazsa geri çıkarır.
