# Beylikdüzü için mobil ve bilgisayar geliştirme rehberi

Bu rehberi her yeni özellik, model, grafik efekti ve performans değişikliğinden önce oku. Referans sürüm [Dev 6](https://github.com/cemismailobay/beylikduzu/commit/42d66a11581d021fb622437326a0c2059a79a8b5), oyun dosyası `game.js?v=20261221p`. Değerler değişirse bu belgeyi aynı değişiklikte güncelle.

## Her özellik iki platformda da oynanabilmeli

- Bilgisayarda görüntü kalitesini koru. Telefonda kararlılık, akıcı kare süreleri, bellek ve dokunmatik kullanım öncelikli. Mobildeki bir sorun için önce ilgili mobil kodu değiştir.
- Bir eylem eklerken klavye ve fare karşılığını, dokunmatik düğmesini ve menüde nasıl kapatılacağını birlikte düşün. Yatay ekranda düğmelerin joystick, harita ve güvenli ekran alanlarıyla çakışmasını kontrol et.
- Aynı odadaki oyuncular için araç fiziği, çarpışma, hasar, görevler, para ve ağ mesajları uyumlu kalmalı. Görsel ayrıntı düzeyini cihaz seçebilir. Örneğin yağmur yol tutuşunu etkiliyorsa bu hesap her cihazda aynı kalmalı. Damlaların sayısı ve yansımaların kalitesi değişebilir.
- Her geliştirmeden önce çalışan sürümü arşivle. Son ana dalı, açık PR’ları ve eş zamanlı çalışmaları kontrol et. Yeni sürümde hangi dosyaların değiştiğini, hangi cihazların test edildiğini ve geri dönüş noktasını kaydet.

## Dev 10 grafik profilleri

`PHONE` cihaz profilini, `IS_TOUCH` dokunmatik giriş koşulunu belirler. Dokunmatik bilgisayarı otomatik olarak telefon sayma. `LOW`, `POST` ve `QUAL` için mevcut koşulları ayrıca kontrol et.

| Ayar | Telefon Düşük | Telefon Orta | Bilgisayar |
|---|---|---|---|
| Temel görüş mesafesi, `VIEW` | 250 m | 320 m | `LOW` ile 420 m, diğerlerinde 750 m |
| Yakın detay yarıçapı, `DET_R` | 0 m | 68 m | Düşükte 0 m, diğerlerinde 150 m, dokunmatikte 95 m |
| Zemin katmanları, `GS` | PBR zemin dokuları yüklenmez | 256 px | PBR açıkken 1024 px, dokunmatikte 512 px |
| Haritanın uzun kenarı | 1024 px | 1024 px | 2048 px |
| Çözünürlük kaydırıcısı | %50–100 | %50–110 | %50–100 |
| Çizim alanı üst sınırı | 260.000 piksel | 390.000 piksel | Cihaz ve kaliteye bağlı |
| Yeni ayarlarda FPS sınırı | 60 | 60 | Sınırsız |
| Hareket bulanıklığı | İsteğe bağlı hafif yöntem | İsteğe bağlı hafif yöntem | Efekt zinciri açıksa standart yöntem, kapalıysa hafif yöntem |

Kayıtlı FPS seçimi korunur. %110 bir hedef ölçektir. `pixelBudget()` ekran alanı sınırını ve grafik kurtarma katsayısını da uygular. Telefonda Yüksek seçilemez. Yüksek kayıtlıysa `phoneQuality()` Orta kullanır. Masaüstünde Yüksek profilin gölge, HDR ortam ışığı ve efekt seçeneklerini koru.

## Performansı nasıl iyileştirdik?

### Dev 4 — yükleme ve bellek

- `CAR_MDL_P` telefonlarda gövde verisini ikili biçimde tutar. `carModelsBuild()` modelleri sırayla açar. Sedan ve taksi aynı gövdeyi kullandığından, son kullanım bitince `CAR_MDL` ve `CAR_IC` kaynaklarını bırakır.
- `indexIt()` konum, normal, renk, menteşe ve parça kimliği gibi bütün köşe özellikleri eşleştiğinde köşeleri birleştirir. `carLo()`, `lampPts()` ve `partGeo()` indeks sırasını izler. Yeni araçlarda kapıları, farları ve kopan parçaları kontrol et.
- `updateChunks()` uzaktaki bina geometrilerinin GPU tamponlarını boşaltır. `idxIt()` telefonda CPU dizilerini saklar. Bu bellek maliyeti, grafik bağlantısı geri geldiğinde binaları yeniden çizmek için kabul edildi. `dropArr` çağrısını telefonda yeniden etkinleştirmeden önce kurtarmayı test et.
- Telefonlarda MSAA, HDR ortam işlemesi ve gerçek zamanlı gölgeler kapalı. `fitView()` aynı boyutta tekrar tampon ayırmaz. Ekran boyutu değişiklikleri kısa bir beklemeyle birleştirilir. Tek oyunculu duraklatma menüsünde gereksiz çizimler durur. Çok oyunculu oyunda menü açıkken ağ akışını koru.
- `webglcontextlost` telefonda otomatik sayfa yenilemez. Çizim durur, bağlantı gelirse `webglcontextrestored` ile ölçek 0,72’ye iner ve aynı oturum sürer. 12 saniye sonra kullanıcı isterse yeniden yükleyebilir. Tarayıcı işlemi tamamen kapanırsa bu yöntem oturumu geri getiremez.
- `bdz_run` oturum sırasında 5 saniyede bir yenilenir. `CRASHED` yakın zamanda kesilmiş bir oturumu tahmin eder. Bu işaret tek başına bellek taşmasını kanıtlamaz. Nick ekranına dönüşte WebGL kaybını, sayfa yenilenmesini ve uygulama hatasını ayrı incele.

### Dev 5 — netlik

`maxResolution` mobil Orta için %110’a izin verir. Otomatik ayar açıkken üç düşük ölçümden sonra sahne ölçeği 5 puan düşer. Telefonun iki profilinde ve PC Düşük profilinde alt sınır cihazın piksel bütçesine göre hesaplanan ölçeğin %90’ıdır. PC Orta için önceki %75 alt sınırı ve 2× kenar yumuşatma korunur. 12 iyi ölçümden sonra yükseltme denenir. Hemen tekrar yavaşlarsa aynı oturumda o basamağı zorlamaz. Otomatik ayarı kapatmak seçili ölçeği geri getirir. Görüş mesafesi en çok %10 kısalır. Uzak araçlar ve ağaçlar daha erken hafif modele geçer.

Telefonda daha önce 30 FPS kaydedilmişse ayarlardan 60 FPS seç. `?fps=1` son 10 saniyenin ortalamasını, 20 ms üzerindeki kare sayısını ve en uzun kareyi gösterir. 30 FPS seçiliyken 33 ms normaldir. Safari’de düşük ve orta ayarlarda aynı rotayı cihaz ısındıktan sonra da dene. Masaüstünde mobil profili çalıştırmak Safari ölçümünün yerini tutmaz.

### Dev 6 — hareket bulanıklığı

`stepBlur()` kamera dönüşünü ve ileri hızı kullanır. `TONE` açıkken `GFX.blur` kullanılır. Diğer profillerde `GFX.liteBlur` ayrı kaydedilir ve başlangıçta kapalıdır. Kapalı, Hafif ve Güçlü seçeneklerini koru. `drawLiteBlur()` hareket varsa tek bir ekran kopyasıyla çalışır. `releaseLiteBlur()` kapatırken ve boyut değişirken kaynakları bırakır. Nişan, foto modu, duraklama ve ani konum değişiminde iz oluşmamalı. Bu seçenek için yüksek kalite efekt zincirinin tamamını açma.

### Dev 7 — netlik seçeneği, galeri ve sanayi menüsü

- **Netlik** (Ayarlar > Grafik detayları, yalnız telefonda görünür, `GFX.px` 1 / 1.5 / 2): telefonda `BASE_PR` 1 olduğu için 3 kat yoğun ekranda uzaklar pikselli görünüyordu. `pixelBudget()` hem istenen oranı hem piksel sınırını k² ile büyütür, cihazın `devicePixelRatio` değerini aşmaz. Grafik bağlantısı koparsa Netlik 1'e döner.
- **Galeri ve sanayi** (`renderShow`) kıyafet paneliyle aynı yapıda: CSS `:is(#crt,#show)` ile ortak, kayan sekme (`SHOW_TABS`), kartlar, renk daireleri, alttaki sabit düğmeler. Eski alt şerit yatay telefonda taşıyordu. Araba, panelin boş bıraktığı yerin ortasına `setViewOffset` ile kaydırılır (ekrandaki yeri ölçülür, tahmin edilmez). Menü açıkken hız göstergesi gizli.
- `bdz_run` silme dinleyicileri sayfa başında kurulur: yüklenirken çıkılınca sonraki açılış çökme sanılmaz.

### Dev 8 — silah dükkânı menüsü ve dükkân binaları

- Silah dükkânı da `openShow('silah')` panelinde: kartlar, özellik çubukları, sağda dönen gerçek silah modeli (`gunMesh`, en uzun kenarı 2,6 m). Satın alma ve mermi `gunBuy` / `gunAmmo`.
- Galeri, sanayi ve silah binaları yenilendi ve `mergeModel` ile birleştirildi (çizilen parça: galeri 34 → 14, sanayi 34 → 19, silah 25 → 12; vitrindeki iki silah ayrıca 4'er parça). Işık şeritleri `MeshBasicMaterial` ve birleştirmeden sonra eklenir, yoksa ışıklı malzemeye dönüp söner. Vitrin camı `showGlassM` (yarı saydam, `depthWrite` kapalı).

### Dev 9 — dokulu araba (Proace City)

- Proace artık kullanıcının 15 bin üçgenlik GLB'si. Dış kasa geometrisi aynen durur; `tools/arac/proace_doku.py` rengi renkli modelden pişirir (`pisir`), sonra `proace.bin` ve dokuları yazar (`paket`). Modelin dışarıdan görünmeyen iç yüzleri atılır, yerine oyunun iç mekânı gelir.
- `CAR_SPECS.<tip>.doku` olan araba `dokuMat` ile çizilir. Renk dokusunun alfası boya maskesidir, bu yüzden araba rengi (galeri, sarı kargo) değişebilir. `tools/cars/conv.mjs` dokuyu köşe rengine çevirdiği için bu modelde kullanılmaz.
- Bilgisayar 2048 px (1,3 MB), telefon 1024 px `_m` dosyalarını (0,5 MB) indirir. Tekerler modelin kendi tekeri.
- Taşma ölçümü: dışarıdan atılan ışın kasadan önce iç mekâna çarpıyorsa taşma vardır. Torpido, denizlik ve tavan `zA`, `belt`, `zC` ile camın 2-17 cm içinde tutulur.
- Telefon profili masaüstü Chrome'da iPhone 12 mini öykünmesiyle denendi. Gerçek telefonda denenmedi. Geri dönüş: PR'ı geri almak eski modeli getirir.

### Dev 10 — yeni CLA ve dolmuş görüşü

- CLA'nın kasası kullanıcının 5.474 üçgenlik GLB'si oldu (eski kasa yaklaşık 67 bin üçgendi). GLB renksizdi; `tools/arac/cla_doku.py` renkleri ölçekli yan, ön ve arka görünümden okunan bölgelere boyar. Araba tipi `cla` kaldığı için kayıtlı arabalar yeni kasayı alır.
- Dokulu arabada bütün yüzeyler iki yüzlü çizilir. Tek yüzlüyken siyah tavan camdan bakınca görünmüyordu.
- Dolmuşun iç mekânı `ic` ölçüleriyle gerçek ön camın içine alındı, şoförün gözü kaputun üstüne çıktı. `kalinti` kutuları modelin kendi torpido parçalarını atar.
- Gerçek telefonda denenmedi.

### Dev 11 — yeni Corolla ve XC90

- İkisi de kullanıcının GLB'si (4.690 ve 14.018 üçgen), renkler fotoğraflardan (`tools/arac/corolla_doku.py`, `xc90_doku.py`; ortak `Araba` sınıfı `doku_ortak.py`). Tip adları aynı kaldığı için kayıtlı arabalar yeni kasayı alır.
- `kemer: [x, yarıçap]` davlumbaz diskinin yeridir; 0 ise modelin kendi davlumbazı kullanılır.
- Dokulu arabada gövde renkli ayna ön kapıyla birlikte döner.
- Gerçek telefonda denenmedi.

### Dev 12 — BMW M3 E92 (yeni araç)

- Yeni tip `m3`, galeride 750.000. Kullanıcının 7.004 üçgenlik GLB'si, `tools/arac/m3_doku.py` ile boyandı. İki kapılı (`kapi.iki`).
- Direksiyon `INT_STYLE` `m3` için ayrı çizilir (`buildCarType`). İç mekânın kalanı oyunun ortak içi.
- XC90 ve M3'te modelin eğri ızgara çubukları çıkarılıp düzgünü eklenir (`Araba.parca`, `serit`, `halka`).
- Gerçek telefonda denenmedi.

### Dev 13 — Porsche 911, mesaj kutusu, araba kamerası

- Yeni tip `p911`, galeride 1.200.000. 11.656 üçgenlik GLB, `tools/arac/p911_doku.py`. Doku yazıları `yazi()` ile (5x5 blok harf).
- **Mesaj kutusu telefonda kapanmıyordu:** `#lookzone` kutunun üstünü örtüyor, X ve Gönder'e basılan dokunuş ona gidiyordu. Kutu açıkken `body.sohbet` ile bakış alanı dokunuş almaz. HUD'a dokunulacak yeni bir şey eklerken `elementFromPoint` ile üstünün boş olduğunu doğrula.
- **Araba kamerası** dolmuş dışında %36 yakın (`updateCamera` içinde `yakin`), yükseklik `CAR_SPECS.h` ile arabanın boyuna bağlı (kuş bakışı değil, arkadan).
- Mesaj kutusu ve kamera iPhone 12 mini öykünmesiyle denendi, gerçek telefonda denenmedi.

### Dev 14 — Lincoln Navigator 2004

- Yeni tip `navi`, galeride 520.000. 5.984 üçgenlik GLB, `tools/arac/navi_doku.py`. 6 koltuk, depo 100 L, 17 L/100 km.
- Gerçek telefonda denenmedi.

### Dev 15 — Volkswagen Golf R

- Yeni tip `golf`, galeride 480.000. 12.610 üçgenlik GLB, `tools/arac/golf_doku.py`.
- Gerçek telefonda denenmedi.

## Her değişiklikte kontrol listesi

1. Önce ve sonra aynı cihaz, grafik ayarı, rota ve kamera ile ölç. Sabit bakış, kalabalık kavşak ve hızlı sürüşte FPS, uzun kareler, çizim çağrıları ve erişilebilen bellek verilerini kaydet. `zPerf` kullanımını [KUSURSUZ rehberinden](KUSURSUZ.md) kontrol et.
2. Telefonda Düşük ve Orta profillerini dene. iPhone 12 mini öncelikli cihaz. Yükleme biter bitmez, 20. saniyede ve bir dakika sonra Ayarlar’ı açıp kapat. Ardından 5–10 dakika farklı bölgelerde sür. Haritayı aç, arka plana geç ve geri dön. Nick ekranına dönüş, donma ve aşırı ısınmayı not et.
3. Bulanıklığı üç konumda dene. Kamera çevir, hızlan, nişan al, ekranı döndür ve ayarları kaydedip tekrar gir. Bağlantı kaybı simülasyonunu yalnızca ayrı test oturumunda yap.
4. Bilgisayarda Orta ve Yüksek ayarlarda aynı sahneyi karşılaştır. Gölgeleri, ışığı, araç kabinini, yansımaları ve kontrol tepkisini kontrol et.
5. Ağ davranışı değiştiyse telefon ve bilgisayarı aynı odaya bağla. Sürücü, yolcu, araçtan inme, konum ve hasar eşleşmesini iki taraftan doğrula.
6. Ölçülen değerleri, oyuncu geri bildirimini ve henüz denenmeyen noktaları ayrı yaz. Sorun çıkarsa tek özelliği kapatabileceğin bir geri dönüş yolu bırak.

### Dev 11 — FPS sınırı, ses ve dubalar

- `frameEarly()` sıradaki karenin zamanını tutar. Eski kural 90 Hz ekranda 60 FPS sınırını 45 yapıyordu, `dynQual()` da bunu yavaşlık sanıp kaliteyi kısıyordu. `tools/fps-check.cjs` 30–165 Hz arasını sınar.
- Ses, dokunuş veya tuşla geri açılır (`suspended` ve iPhone’un `interrupted` durumu).
- Deniz dubaları 400 m hücrelere bölündü (`buildBuoys`). Şehirde 68 bin üçgen boşa çiziliyordu. Mobil Orta, aynı iki bakış: 237 → 177 bin ve 292 → 237 bin üçgen.
- `telefon.html` oyunu bilgisayarda 844×390 telefon çerçevesinde açar (`?telefon=1`, `SIM`): telefon profili, dokunmatik düğmeler, 3 kat yoğunluk. Grafik ayarları `_tel` ekiyle ayrı saklanır. Hız ölçümü telefonun yerini tutmaz.
- **Kaybolan zemin:** `updateGroundVis()` uzaklığı 2 km’lik parçanın ortasına ölçüyordu. Telefon Orta’da haritanın %5,4’ünde (Düşük’te %9,4) ayağın altındaki zemin siliniyordu. Artık parçanın kenarına ölçülür. Büyük parçalarda görünürlüğü hep kenardan ölç, `VIEW` değişince de doğru kalır.
- **Gelmeyen yer dokuları:** `loadGround()` düşen dosyayı artan aralıkla 6 kez yeniden dener. Eskiden tek hata bütün dokuları kapalı bırakıyordu.
- Telefon taklidi ve bilgisayar Orta ile denendi. Gerçek telefonda, 90 Hz ekranda ve gerçek bir aramayla denenmedi. Geri dönüş: bu commit geri alınır.

### Dev 12 — farlar ve gece araba görünümü

- Lambanın kendisi parlar (`lambaMat`): `lampPts()` far ve stop köşelerini bulur, `pid` değerine 0,3 ekler. Işık durumu `pmk` sayısının 14–19. bitlerindedir (`litBits`). Araba malzemesinde köşe verisi sınırı (16) dolu: yeni `attribute` eklersen malzeme derlenmez ve araba kaybolur.
- Yuvarlak nokta yalnız uzakta görünür (22–47 m arası açılır), hale bakış açısına göre söner. Trafik ve arkadaş arabalarının yola düşen ışığı tek örnekli çizimdir (`HL.beam`).
- Yeni arabada far yanlış yanarsa: ızgara yanıyorsa `farX` (en küçük yatay uzaklık) ver. 0,5 m altındaki sis farı ve 0,62 m altındaki reflektör yanmaz.
- `gokMat`: telefonda ve Düşük ayarda ortam yansıması olmadığı için koyu araba gece karaltı oluyordu. Dokusuz gökyüzü yansıması eklendi.
- Aynı bakışta telefon taklidi: Orta 6,4 → 6,8 ms, Düşük 5,0 → 5,4 ms. Gerçek telefonda ve çok oyunculu odada denenmedi.
- Açık: PC Yüksek ayarında bazı yerlerde yere uzun, düz bir gölge şeridi düşüyor (nedeni bulunmadı).

### Dev 13 — ayrı lamba dokusu (Volvo XC90)

- Farı ve stopu boya dokusuna çizme: orada bir nokta yaklaşık 1 cm, kenarlar yırtık durur. Lamba `tools/arac/lamba/<ad>.mjs` içinde mm ölçüsüyle SVG olarak çizilir, `node tools/arac/lamba.mjs <ad>` dokuyu üretir (PC 1024 px, telefon 512 px).
- `CAR_SPECS.<tip>.lamba` olan arabada `lambaDoku` bu dokuyu köşeye 45° bakan düzlemden yansıtır. Sol yarı görünüş, sağ yarı veri: R bölge, G gündüz/park ışığı, B kısa-uzun far ya da fren. İçi camın 2 cm arkasındaymış gibi kayar. Eski lamba boyası `<ad>_doku.py` içinden çıkarılmalı.
- Gündüz farı kullanılan arabada hep yanar. Kırılan far `pmk` biti ile söner.
- Dokulu arabada kabartma dokusu Düşük ayarda da şart (`kabart`, 512 px): düşük poligonlu kasanın düz yüzeyi o dokudadır, onsuz bagaj kapağı göçük durur.
- Yeni araba kodunu Düşük ayarda da aç: orada malzeme Phong, `roughnessmap_fragment` yok, yanlış yere eklenen kod arabayı bozar.
- Aynı bakış, telefon taklidi: Orta 6,4 → 6,4 ms, Düşük 5,5 → 5,0 ms (ölçüm oynaması kadar). Gerçek telefonda ve çok oyunculu odada denenmedi.

### Dev 14 — şehir belleği ve balkonlu bina

- Köşe birleştirme (`indexIt`) artık arka plan işçisinde (`IDXW`). Ana döngüde karede 1 ms ile telefonda hiç bitmiyordu: 4 kat yavaş işlemcide 20 sn sürüşten sonra 972 bölgenin 951’i sıkışmamıştı. Şimdi bütün şehir masaüstünde 8 saniyede bitiyor.
- Aynı sürüş (telefon taklidi, 4 kat yavaş işlemci): dizi belleği 478 → 303 MB, FPS 37 → 47, 60 ms üstü kare 17 → 6, en uzun kare 683 → 97 ms, en yakın eksik bölge 155 → 290 m.
- 274 parçanın köşe verisi önce ve sonra birebir aynı (PC’de 304). İşçi hata verirse, açılamazsa ya da 15 sn susarsa eski yol sürer; denendi. Parçanın aslı cevap gelene kadar tutulur.
- İlk saniyelerdeki tepe bellek düşmedi (728 → 766 MB, çöp dahil; işçinin kendi belleği bu sayıda yok). Sıradaki fikir: uzak bölgeleri telefonun depolamasına (OPFS/IndexedDB) yazıp yalnız yakını bellekte tutmak.
- Demir parmaklıklı bina (`v` 2) modern apartman oldu: bir sütun panel korkuluklu balkon, bir sütun pencere. 2,5 cm’lik çubuklar telefonda çizgi çizgi görünüyordu. İnce, sık tekrarlanan parça ekleme; dokuya ya da panele çevir. Örnek noktada yakın detay 59 bin → 22 bin üçgen.
- Gerçek iPhone 12 mini’de henüz denenmedi. Kullanıcı atmayı hızlı sürüşte ve bina yüklenirken yaşıyor.

### Dev 15 — driftte kaybolan kapılar

- iPhone’da fren ya da drift basılınca kapılar kayboluyordu. `pmk` bitleri `exp2` ile bölünerek okunuyordu, Apple ekran kartındaki küçük yuvarlama kapıları kopmuş gösteriyordu. Artık tam sayı işlemi (`uint`, `>>`, `&`) kullanılır.
- Gölgelendiricide bit okurken `exp2`, `pow` ve ondalık bölme kullanma. Masaüstünde görünmez: `exp2(i) * 1.00000024` yazıp taklit ederek dene.

### Dev 16 — sekiz arabanın lambası, yazılar, siyah plastik

- Proace, CLA, Corolla, M3, Porsche, Navigator ve Golf de ayrı lamba dokusuna geçti. Kutu ölçüleri `CAR_SPECS.<tip>.lamba` ile `tools/arac/lamba/<ad>.mjs` içinde aynı olmalı, `lamba.mjs` farklıysa durur. Yeni lamba eskisini tamamen örter, boyayı yeniden pişirmek gerekmez.
- `x: [ön, arka]` lambanın başladığı en küçük yan uzaklık. Porsche’de far önden bakınca kaputa taşıyordu, bununla kesildi. Lambayı her zaman tam önden de kontrol et.
- Yatık far yüzeyi (Porsche 64°): kutunun altıncı sayısı yukarı eğimdir, çizim yüzeye dik bakıştan yapılır. Eğimsiz yansıtınca yuvarlak far önden ve üstten uzuyordu. `dip` alttaki çamurluk içine sızmayı keser. Yeni farı önden, üstten, yandan ve çaprazdan kontrol et.
- Arka yazılar (PORSCHE, LINCOLN NAVIGATOR, VOLVO XC90) aynı dokunun altındaki şeritten arkaya dik yansıtılır (`yazi`). Açık boyalı arabada koyu krom kullan.
- `gokMat` siyah plastikte kısıldı: çamurluk içi ve ön dudak telefonda beyaz parlıyordu.
- Telefonda araba dokusu bir basamak keskin okunur (`-0.7`), yön süzmesi 2 → 4.
- Açık: egzoz uçları köşeli, Corolla reflektörlerinin kenarı pikselli. Gerçek iPhone’da denenmedi.

## Önceki ölçümlerin kapsamı

- Dev 4 yerel araç testinde geometri dizileri 71.888.364 bayttan 25.546.386 bayta indi. Yaklaşık %64,5 azalma yalnızca testteki araç geometri dizilerini kapsar. Ek Blender kabini, toplam RAM ve gerçek cihaz GPU belleği bu ölçüme dahil değildi.
- Dev 4’te masaüstü tarayıcısında mobil kod yolu ile 65 saniyelik test yapıldı. Ayarlar beş kez açılıp kapandı, 3,2 saniyelik WebGL kesintisinden sonra sahne tekrar çizildi ve menü yeniden açıldı.
- Dev 5’te çözünürlük sınırları, Dev 6’da efekt seçimi ve kaynak bırakma mantığı test edildi. Oyuncu telefonda belirgin akıcılık artışı ve bir miktar çözünürlük kaybı bildirdi. iPhone 12 mini’de gerçek FPS artışı ve güçlü bulanıklığın maliyeti henüz sayısal olarak ölçülmedi.

## Dev 17: sıfırdan modellenen Punto
- `punto` tipi artık `punto5` modelini kullanır (5 kapılı, 12.828 üçgen; eskisi 16.798). Hazır GLB yok: kasa iki fotoğraftan ölçülen matematiksel yüzeydir, yöntem `tools/arac/punto/OKU.md`. Geri dönüş: `CAR_SPECS.punto.mdl = 'punto'`, `doku`, `lamba`, `kapi`, `tekerX`, `kemer` alanlarını eski haline getirmek (`punto.bin` duruyor).
- Kapı eğrisi (`egri`, `onEgri`) modelde aynı eğriden kesilmeli. Oyun üçgeni ağırlık merkezine göre kapıya verir; kesilmezse açık kapının kenarı testere gibi olur.
- İnce koyu çizgide dokunun boya payı tam (`cizgi_boya`). Yoksa araba başka renge boyanınca çizginin kenarı beyazlaşır.
- `lamba.tekYuz`: stop arka yüzünden yanmaz; gece cam içinden kırmızı çizgi görünüyordu.
- `S.zC`, `S.zD`, `hIn` iç döşemenin sınırıdır; arkası daralan kasada tavandan ve çamurluktan dışarı taşabilir. Arka üstten ve çaprazdan bak.
- Denendi: telefon taklidi Orta ve Düşük, bilgisayar Orta; gündüz, gece, fren, dört kapı, sürüş, iç kamera. Denenmedi: gerçek iPhone, çok oyunculu oda, ağır hasar.

## Dev 18: yeni Egea ve taksi
- `sedan` ve `taxi` kullanıcının 4.940 üçgenlik GLB'siyle yenilendi (`tools/arac/egea_doku.py`). Ekranda 13.403 yerine 7.924 üçgen.
- `doku_ortak.py` `kesit()`: cam, ızgara ve kapı kenarı modelden kesilir, kenar bıçak gibi olur. Kapı eğrisi `game.js` içindeki `kapi` değerinden okunur; değer değişirse yeniden pişir. Tek üçgenin içinde kalan küçük şekli kesemez, onun için `arma` ile dokulu disk eklenir.
- Oyun yalnız sol ön tekerin dokusunu kullanır. Diğer üç tekerin yeri boşaltılıp ızgara ve ambleme verilir (`yeni_uv`), orada nokta 2-3 kat sık. Izgaranın buruşuk kabartması silinir, desen baştan çizilir.
- Taksi tabelası `taksiTab`: yazı egea dokusunun boş yerinde, tavana oturur.
- Hız (telefon taklidi, 20 araba): eskiyle fark ölçüm gürültüsü içinde. Testte "Target crashed" görülürse önce kalan playwright tarayıcılarını kapat; bellek dolunca oluyor.
- Her dokulu araba telefonda yaklaşık 12 MB ekran belleği ekler (Orta). Beş kasa daha dokulu olunca toplamı ölç.
- Denenmedi: gerçek iPhone, çok oyunculu oda, ağır hasar.

## Dev 19: yeni Clio
- `hatch` kullanıcının GLB'siyle yenilendi (`tools/arac/clio_doku.py`). Ekranda 27.789 yerine 9.390 üçgen; GLB'nin 12.136 üçgeninin çoğu görünmeyen iç parçaydı, `gorunur()` atıyor.
- Modelde ön tekerler 7-8 derece dönüktü. Oyun tek tekeri dördüne kopyalar, dönük teker yalpalar. Yeni GLB'de önce teker eksenini ölç, düz olanı `a.tek = (aks, yan)` ile seç.
- Kemer iç kaplaması (`kemer`) kasa ağzından büyük olursa tekerin arkasında paçalık gibi sarkar.
- `W` kasanın bel hizasındaki genişliğidir. Büyük verilirse iç kapı döşemesi dışarı çıkar, kemer çizgisinde kesik siyah çizgi görünür.
- Ölçüm (telefon taklidi, Orta, 20 Clio): 10,30 ms ve 10,30 ms, çizilen üçgen 1,16 milyondan 0,59 milyona. Doku belleği 73 MB'den 85 MB'ye: araba dokusu yalnız araba görününce ekran belleğine girer, tür başına 12 MB.
- Denenmedi: gerçek iPhone, çok oyunculu oda, ağır hasar.

## Dev 20: araba takımı ve çırak

- Yeni araba tarifi tek yerde: `tools/arac/OKU.md`. Boş başlangıç: `sablon_doku.py`, `lamba/sablon.mjs`. Ölçüm, çekim ve hız betikleri: `tools/arac/olc/`.
- `sira.sh`: Blender ve oyun testi aynı anda tek tane çalışır, ikincisi bekler. 14 GB bellekte iki tarayıcı oyunu çökertiyordu.
- Taslak: `tools/arac/taslak/<ad>.json` ve `is/<ad>/cik` yalnız testte oyuna eklenir, `game.js` değişmez. Birden fazla kişi ya da ajan aynı anda ayrı arabada çalışabilir.
- Çırak ajanı: `.claude/agents/cirak.md`. Taslak hazırlar; oyuna alma, sürüm ve yayın ustanın işidir.

## Dev 21: yeni Peugeot 408

- `suv` kullanıcının GLB'siyle yenilendi (`tools/arac/p408_doku.py`); lamba çizimi çırağın. Ekranda 53.719 yerine 8.899 üçgen.
- Ölçüm (telefon taklidi, Orta, 20 araba): 11,6 ms'den 10,5 ms'ye, çizilen üçgen 1,70 milyondan 0,55 milyona, doku belleği 73 MB'den 85 MB'ye.
- Ortak araç: koyu parça kenarının iç 3 pikseli boya payı alır, renkli boyada ince beyaz çizgi çıkmaz. Boş doku yerleri en yakın görünen renkle dolar. Egea ve Clio da bununla yeniden pişirildi; eski dokulu arabalar bir daha pişirilirse onlar da yararlanır.
- Denenmedi: gerçek iPhone, çok oyunculu oda, ağır hasar.

## Dev 22: yeni Toyota Hilux

- `pickup` kullanıcının GLB'siyle yenilendi (`tools/arac/hilux_doku.py`); lamba çizimi çırağın. `bed` alanı kalktı: çift kabin, dört kapı ve arka koltuklar açıldı. Hız ve üçgen ölçümü commit mesajında.
- Düşük ayarda siyah plastik ve cam çerçevesi boya gibi parlıyordu; `game.js` dokulu boya gölgelendiricisi parlamayı doku koyuluğuna göre kısıyor (yalnız Düşük). 14 dokulu araba Düşük ayarda beyaz boyayla kontrol edildi (`tools/arac/olc/hepsi.js`).
- Denenmedi: gerçek iPhone, çok oyunculu oda, ağır hasar.

## Dev 23: Sprinter dolmuş, bütün arabalarda keskin hatlar, oda testi

- `minibus` artık Mercedes Sprinter (`tools/arac/sprinter_doku.py`), gerçek boyu 6,9 m (eskisi 5,85 m). Araba kamerası ona göre 12,5 m geride. 20 dolmuş, telefon taklidi Orta: eski 10,5-10,8 ms, yeni 10,7-11,8 ms; ekrandaki üçgen 1,18 milyondan 677 bine indi.
- Corolla, XC90, M3, 911, Navigator, Golf: cam, tavan ve siyah parça sınırları modele kesildi (`hat()`), yırtık kenar kalmadı. Araba başına üçgen 1.500-2.800 arttı (en çoğu 15.554). XC90, M3, 911, CLA, Proace dokusunda kasa açık renkle duruyor: koyu kasa beyaza boyanınca gürültü ve pembe leke çıkıyordu.
- Açılış belleği (telefon taklidi, Orta): oyun süreci tepe 1.313-1.355 MB, yayındaki sürüm 1.427-1.438 MB.
- Oda: `node tools/arac/olc/online.js` iki oyuncuyla 15 dokulu arabayı denedi; karşı taraftaki sapma en çok 0,54 m, dolmuş ve pikapta yolculuk çalışıyor. Bulunan hata: `nc` paketi kaybolursa sürücüsüz araba katılanda harita dışında doğuyordu, artık `snap.nc` yeri de taşıyor.
- Denenmedi: gerçek iPhone, internet üzerinden oda (test aynı bilgisayarda), 3-4 oyuncu, ağır hasar.

## Dev 24: yeni harita ekranı, ışınlanma ve giriş sineması, çarpışmada yangın yok

- **Harita** `lib/harita.js`: uzakta hazır resim (telefon 1024, bilgisayar 2048 piksel), yaklaşınca `map.json`'dan gerçek çizgi. Harita açıkken arkadaki 3B çizilmez (`HORT`). Telefon taklidi: uçuşta ortalama 16,4 ms; ilk açılışta tek seferlik ~200 ms.
- **Işınlanma** `isinlan({ n, git })`: önce ışınlanır, harita hedefe uçarken şehir yüklenir, harita ile aynı ölçekte 3B'ye geçilir, kamera iner (`dalisKam`), binalar merkezden dışa yükselir (`KUR` / `uKur`, arazi gölgelendiricisinde; kapalıyken yalnız bir karşılaştırma). Toplam 3,7 sn, dokununca 4 kat hızlanır. Hareketi azalt ayarında uçuş yok.
- **Giriş**: yükleme ekranında ilçenin haritası gerçek adımlarla (kara, yollar, binalar) belirir. Hareketler yalnız transform ve opacity. `?peerhost=` ile açılan testlerde sinema atlanır; `&giris=1` ile açılır.
- **Hasar**: çarpma, sert iniş ve direk `crashHit` kullanır: hasar eskisinin %40'ı, can 30'un altına inmez, araba yanmaz. Kurşun ve patlama yine yakar. 90 km/s ile 60 çarpma ve iki oyunculu odada 25 çarpma denendi.
- Denenmedi: gerçek iPhone, zayıf Android.

## Dev 25: mini harita, işletme ve arsa menüleri

- Mini harita büyük haritanın çizerini kullanır: çevrenin karesi uzaklaşınca bir kez çizilir (`mmZemin`), her karede yalnız döndürülür. Telefon taklidinde çizim 0,04 ms. Eski ayrı harita resmi (telefon 1024, bilgisayar 2048 piksel) silindi; araç içi ekran da aynı kareyi kullanır.
- Arabada görüş hızla açılır (400-780 m), ev, görev, arkadaş ve polis kenara yapışır. Telefonda dokununca büyük harita açılır (bakış alanı `lookzone` üstünü örttüğü için oradan dinlenir).
- `#bizp` menüleri (işletme, arsa, garaj, benzin, dükkan, ev, profil) ortak stile geçti. Yeni: satılık arsa listesi (yakın, ucuz, iyi konum sırası), haritada arsaya dokunma, tek ekranda tür seçip satın alma.
- Denenmedi: gerçek iPhone, inşa modunun yeni renkleri.

## Dev 26: ayarlar, işler, dükkan, ev, profil ve inşa çubuğu yeni menü tarzında

- `#pause` artık `#bizp` ile aynı pencere stilini kullanır (`:is(#bizp,#pause)`). Ayarlar üç sekme: oyun ve ses, grafik, kontroller. Açılır listeler gizli `<select>` olarak durur, `secYap()` yanına düğmelerini çizer; değer ve `onchange` yine `<select>`'te.
- İşletme menüsünün sekme dinleyicisi `#bizC .tabs button` oldu; eskisi sayfadaki bütün `.tabs` düğmelerini sahipleniyordu. Yeni sekmelerde dinleyiciyi kendi penceresine daralt.
- İnşa çubuğundaki resimler eşyanın kendi modeli: `esyaResim()` her türü bir kez 160 piksel çizer, kare başına bir tane (`esyaCiz`). Bilgisayarda çubuk ilk açılırken en uzun kare 100 ms, sonra 17 ms. Küçük sahne y=400'de durur, yoksa arazi kaydırması modeli kadrajdan atar.
- Emoji yerine `IKON` (`lib/harita.js`, 16 yeni ikon). Bu dosya değişince `game.js` içindeki `harita.js?v=` de artırılır.
- Telefonda iş sürerken hız göstergesi çubuğun sağına geçer, iş paneli üstüne binmez.
- Telefon ve bilgisayar taklidinde gerçek tıklamayla denendi: ayarların kaydı, varsayılana dönme, alışveriş, ev alma, arsa ve inşa, kargo turu, dik ekran. Denenmedi: gerçek iPhone, odadayken duraklat ekranı.

## Dev 27: işletmeler baştan (görünüm, duvar boyama ve dekor, fabrika, oynanış)

- **Görünüm `lib/isletme.js`**: oyun kuralı yok, yalnız çizim. `Yapi` bütün küçük parçaları malzeme başına tek ağda birleştirir. Telefon taklidi, Orta, aynı eşyalar: restoran 346 çizimden 167'ye, fabrika 330'dan 272'ye indi; üçgen sayısı aynı (245 bin, 310 bin), kare 16,7 ms. Bina ilk kurulumda 20-28 ms, sonra 4-8 ms (eskisi 1-2 ms).
- Tavan artık içeride de çizilir, yalnız kamera tavanın üstüne çıkınca gizlenir. İç ışık gerçek lamba değil: `uIc` malzemenin kendi rengini parlatır (gündüz 0,1, gece 0,65). Zemin rengi bilerek kısık (`#d2cdc5`): parlak zemin Yüksek ayarda parlama efektiyle ekranı sislendiriyordu.
- **Dekor** `b.dk = { w: [[desen, renk] x3], f: zemin, a: [[süs, duvar, x, y, ek]] }`. Eşyadan ayrı kurulur (`dekorKur`), boya değişince müşteriler yerinde kalır. Odada `plu`, `plc`, `pls` ile gider; `dekorTemiz` bilinmeyen her şeyi atar. İnşa çubuğunda dört mod: eşya, boya, duvar süsü, zemin (`buildMod`).
- **Fabrika**: makine parçaları `userData.an(t, çalışıyor)` ile oynar, forklift makine ile sevkiyat arasında gezer, koli yığını gerçek stoktur.
- **Oynanış**: işletme seviyesi (`b.px`), üç görev (`b.gv`), zamanlama (`zamanla`, E ya da dokunma), servis kombosu, müdavim (`b.md`), gurme, fenomen, aceleci müşteri, yoğun saat, sipariş (`b.sp`, `b.so`), hız verme ve arıza. Arıza 40 saniyede kendiliğinden geçer, geciken sipariş %60 öder: kimse ceza yemez.
- Eski kayıtlar olduğu gibi açılır: yayındaki sürümle (`ca22ac1`) kurulan kafe ve fabrika yeni sürümde açıldı; eşya, personel, menü ve stok aynı kaldı. İşletme seviyesi eski emekten başlar (müşteri başına 10, ürün başına 3 puan).
- Denendi: gerçek dokunma ve tıklamayla boya, süs, zemin, pişirme, kombo, sipariş, arıza (telefon Orta ve Düşük, bilgisayar Yüksek); iki oyunculu oda (aynı bilgisayar); 45 kez yeniden kurmada bellek sabit; çiftlik. Denenmedi: gerçek iPhone, internet üzerinden oda, uzun oynanışta para dengesi.

## Dev 28: çok işletmeli hesap telefonda açılmıyordu

- Belirti (kullanıcı, telefon, Düşük ve Orta): çok işletmesi olan hesap sanayiye ışınlanınca oyun kapandı, kayıt orada kaldığı için bir daha açılmadı. Telefonun kendisinde hata kaydı yok; sebep ölçümlerden çıkarıldı.
- Ölçüm (28 arsanın hepsi dolu, telefon taklidi): işletmelerin hepsi uzaktakiler dahil aynı anda içiyle kuruluyordu. İşletmedeki müşteri ve işçiler giderken `releaseAvatar` çağrılmıyordu: 28 işletmeyi iki tur gezince doku sayısı 53'ten 632'ye çıkıyordu (düzeltince 155).
- **Üç basamak** (`pvSev`): içi dolu (telefon 110 m, bilgisayar 260 m), yalnız dış cephe (420 m), görüntüsüz (kendi işletmenin hesabı sürer). Karede en çok bir arsa kurulur (`bizKur`). Önceki oturum bellekten kapandıysa (`CRASHED`) telefonda sınır 45 m olur.
- Bina, kamyon, forklift ve çiftlik eşyası tek kalıptan çoğalır; duvar dokusu kullanan kalmayınca silinir (`birak`).
- Orta, 28 işletme: çizim 790 → 408, üçgen 464 bin → 363 bin, dizi belleği 432 → 408 MB, ekran kartı tepe 601 → 576 MB. Yakın görüntü aynı.
- Açılıştaki asıl yük şehrin kendisi: telefonda ~360 MB köşe verisi ekran kartı bağlantısı koparsa diye RAM'de tutuluyor. Sıradaki bellek işi bu.
- Yeni işletme parçası eklerken ölç: 28 dolu işletme + iki tur gezi, doku sayısı turdan tura artmamalı.
- Denenmedi: gerçek iPhone.

## Dev 29: iPhone sanayide kapanıyor, açılış kurtarma ve kara kutu

- Belirti (kullanıcı): aynı hesap bilgisayarda ve Android'de açılıyor, iPhone 12 mini'de sanayide Safari sayfayı yeniden başlatıyor. Kesin sebep bilinmiyor.
- Ölçüm (telefon taklidi, Düşük, 28 işletme): bellek ilk ~8 saniyede tepede (şehir verisi sıkışmadan), sonra dizi 388 → 282 MB, ekran kartı 566 → 443 MB. Beklerken büyüyen bir şey yok. Yük payı: insan modelinin ilk yüklenişi ~48 MB, dış cepheler ~38 MB, eşya ve süs 10 MB'ın altında. Perlavista toplamı aynı düzeyde ama orada kapanmıyor.
- Telefonda işletme içi ve insanlar varıştan 10 sn (sonraki ışınlanmalarda 5 sn) sonra, sırayla kurulur (`ACIK`); alışveriş ve inşa beklemez. Açılış tepesi 566 → 531 MB.
- `bdz_acilis`: açılış yarım kaldıysa sonraki giriş Perlavista'dan ve hafif başlar (`TAKILDI`). `CRASHED` yalnız son 60 saniyeye baktığı için aynı yerde yeniden kapanma döngüsü kırılmıyordu.
- Kara kutu: `iz()` son adımları, `stepIz` saniyelik durumu depoya yazar; kapanmadan sonra menüde "Geçen sefer kapandı: ayrıntıyı göster".
- `bizOnar` girişte işletme kaydını onarır; hata veren işletme `BIZ_HATA` ile atlanır. Önceden tek eksik alan oyunu 7. karede donduruyordu.
- Çözünürlük zaten sınırlı: telefonda temel oran 1 ve piksel tavanı var (`pixelBudget`); yalnız Netlik ayarı 1,5 ya da 2'ye çıkarır.
- Denenmedi: gerçek iPhone.

## Dev 30: açılıştaki bellek tepesi (2026-12-22, dal `calisma/acilis-bellek`)

- Şehir kurulurken büyüyen diziler (`GA`) artık `boy()` ile taşınır: eski tampon çöp toplayıcı beklenmeden o an boşalır (`ArrayBuffer.transfer`). Önceden 385 MB taslak ile 310 MB son hal üst üste biniyordu. Tarayıcı desteklemiyorsa eski kopyalama yolu çalışır.
- Telefonda yükleme ekranı şehrin sıkışmasını en çok 8 sn bekler (`idxBekle`), oyuna sıkışmış şehirle girilir. Bilgisayarda bekleme yok.
- Ölçüm (telefon taklidi, Düşük, 28 işletme, sanayi): yüklenirken sayfa belleği tepesi 1341 → 998 MB, oyuna girince 1069 → 831 MB, girişteki dizi belleği 488 → 299 MB. Açılış yaklaşık 6 sn uzadı (18,4 → 25 sn). Ekran kartı tepesi aynı (~500 MB).
- Şehrin bütün köşe verisi eski sürümle bayt bayt aynı (3597 ağ telefonda, 3651 ağ bilgisayarda). Gerçek iPhone'da denenmedi.
- Geri dönüş: `5820bb2`.

## Dev 31: hazır şehir (2026-12-22, dal `calisma/hazir-sehir`)

- Telefon şehrin görüntüsünü kendisi kurmaz: 250 m'lik 972 kare bilgisayarda paketlenir (`tools/sehir/paketle.js` → `assets/sehir/`, 28,5 MB), telefon yalnız çevresindekileri açar, uzaklaşınca bellekten siler. Kod: `lib/sehir.js` (indirme, depolama, çözme; kendi işçisinde) ve game.js'te `PKT`, `pktAkis`, `pktIste`, `pktBekle`, `pktIndir`. Bilgisayar eskisi gibi kurar.
- **Her yayında** `game.js?v=` artırıldıktan sonra `node tools/sehir/paketle.js` çalıştır (~80 sn). Paket sürüme bağlıdır; sürüm tutmazsa, paket inmezse ya da tarayıcı eskiyse telefon şehri eskisi gibi kendisi kurar (yavaş ve çok bellekli ama bozulmaz). Şehir değişmediyse kare dosyaları da değişmez.
- Yolları kuran kod telefonda hâlâ çalışır (çarpışma, trafik, tabela için), yalnız köşe biriktirmez (`SAY`). Sıradaki kazanç bu veriyi de paketlemek: açılış süresi.
- Düşük ile Orta arasında yalnız zemin rengi, doku numarası ve yol çizgileri farklı; aynı dosyada ayrı akış olarak durur.
- İnen kare telefonun depolamasında (Cache API, `bdz-sehir`) kalır. Kalanı oyun sırasında arkadan iner; Ayarlar > Grafik > "Şehri telefona indir" ile kapanır.
- Ölçüm (telefon taklidi, Düşük, 28 işletme, sanayi), yayındaki sürüm → Dev 30 → bu sürüm: yüklenirken sayfa belleği tepesi 1341 → 998 → 574 MB; girişteki dizi belleği 488 → 299 → 106 MB; açılış 18,4 → 25 → 16,5 sn. Ekran kartı tepesi aynı (~500 MB).
- 200 km/s düz gidişte görüş mesafesi içinde boş kare çıkmadı. FPS ve en uzun kare eskisiyle aynı.
- Denendi: paket yok, işçi açılmıyor, internet kesik, grafik bağlantısı kopması, iki kişilik oda, işletme oynanışı, bilgisayarda bayt bayt aynı şehir. **Gerçek iPhone'da denenmedi.**

## Dev 32: dağınık parçaları birleştirme (2026-12-22, dal `calisma/parca-birlestir`)

- **Tabela kutusu 6 değil 2 çizim** (`yuzBirles`): aynı malzemeli yüzler yan yana dizilir. `buildWorld` sonunda bütün çok malzemeli ağlara uygulanır.
- **Özel binanın düz renkli parçaları tek ağ** (`lamBirles`, malzeme `LAM_VC`). Sonradan oynayacak parçaya `userData` koy, birleşmez.
- Sokak adı levhası direğiyle tek ağ (3 yerine 2 çizim); satılık arsanın zemini, kenarı ve direkleri ortak kalıp (`ARSAK`, `LEVK`).
- Köşeleri dünya koordinatında olan binalar (`styled`) ve `signOn` tabelaları uzakta da çiziliyordu; artık görüş + 100 m'de gizlenir (`userData.yer`, `TABELA`).
- On yerde, dört yöne bakışta ayrı çizilen parça toplamı 915 → 523. Çizim süresi (telefon taklidi, Orta, 4 kat yavaş işlemci), ikinci ölçüm: Perlavista 16,7 → 13,3 ms, McDonald's 20,4 → 16,8, sanayi 14,6 → 13,6, TÜYAP 11,8 → 9,7, Marmara Park 13,8 → 12,4. Ölçüm oynuyor: ilk turda Perlavista'da kazanç görünmedi (13,6 → 14,9).
- Eski ve yeni görüntü piksel piksel karşılaştırıldı: telefonda fark yalnız hareketli arabalar; bilgisayarda (Yüksek) yükleme bittikten sonra aynı. Karşılaştırmayı ışınlanmadan en az 6 sn sonra yap, bina detayı geç gelir.
- `signOn` tabelalarını `lmGroups`'a gölge ayarından önce ekleme: bilgisayarda yeni gölge düşürürler.

## Dev 33: ufak işler (2026-12-22, dal `calisma/minik-isler`)

- **Arabada yalnız motor sesi.** Hızla artan rüzgâr/yol gürültüsü (`SND.wind`) ve kayarken çıkan lastik cızlaması (`screech`) silindi; şehir, trafik ve dalga uğultusu arabadayken susar. Kullanıcı isteği: geri ekleme. Gerçek kayıt lastik sesi gelirse yeniden konuş.
- **Farlar binince kısa farda yanar** (`enterCar`), çalınan arabada da. H / Far düğmesi eskisi gibi değiştirir.
- **Giriş ekranı** yeniden yazıldı (index.html, "giriş ekranı" bölümü). Arkadaki harita yükleme ekranının kendisidir (`#loading.bekle`): Oyna denince panel gider (`menuKapat`), harita düzleşir ve `yukHarita` onu durduğu yerden oyuncunun yerine yaklaştırır; hata olursa `menuAc` geri getirir. Resim ve ışık rotaları `assets/ui/harita.webp` (130 KB) ve `harita.json`; map.json ya da harita renkleri değişince `node tools/harita/giris.js`. Resim, yükleme haritası belirince bellekten çıkar. Arabalı kapak yarış menüsü için `assets/ui/yaris/kapak.webp`, şimdilik yüklenmiyor. Eski iki kat stil silindi. `alertBox` ve `showErr` menüdeki ilk `<small>`'a (`#mnot`) yazar.
- **Ölüm ekranı**: sebep `OLUM` tablosundan (silah numarası → simge, cümle); `body.oldu` sırasında ekran düğmeleri gizli.

## Dev 34: bakış (2026-12-23, dal `calisma/minik-isler`)

- Klipler başı koşarken 26°, koşarken yumrukta 73° yere baktırıyordu. `stepDurus` başı hep ileri baktırır; koşarken yumruk atınca gövdeyi de dikleştirir. 40 m içindeki bütün karakterlerde çalışır.
- **Koşunun kendisi eski hali:** anında kalkış, 9 m/sn, öne yatık gövde. İvmeli kalkış, eşleşik adımlar ve dik gövde denendi (`e0da77c`), kullanıcı beğenmedi, geri alındı: yeniden ekleme.
- Bilinen eski hata: yüzerken karakter suyun üstünde görünmüyor.

## Dev 35: karakter hareketleri (2026-12-23, dal `calisma/minik-isler`)

Bütün klipler zaten `anim_ual1/2.glb` içindeydi (CC0), yeni dosya inmez.

- **Arabadan inme** (`inisBasla`, `inisAdim`): binme hareketi (`boardStep`) geriye oynar: kapı açılır, bacaklar çıkar, doğrulur, kapıyı eliyle kapatır; ~1,5 sn. Dışarı çıkınca yürümek isterse beklemez, kapı arkasından kapanır. Yalnız oyuncu E / İn ile inince (`toggleCar(true)`), araba dururken, kapılı arabada ve kapı önü boşken; öbür durumlarda eski ani iniş. Yolcu koltuğundan inişte ve birinci şahısta yok. Odadaki arkadaş yalnız kapının açılıp kapandığını görür.
- **Tam gövde klibi** (`tamOyna`, `stepTam`, `R.tam`): kalça konumu dahil. Sıçrama `Jump_Start`, dururken konma `Jump_Land` (düşüş hızına göre), ölüm `Death01`, kaza/patlama/araba çarpması `Hit_Knockback`, savrulunca kalkma `LayToIdle`. Klip bitince bozulan kemikler `R.geri` ile geri konur (AnimationMixer değişmeyen kemiği yeniden yazmaz).
- Arabadan savrulan oyuncu kendi ekranında ayakta kayıyordu (`animChar` pozu siliyordu), düzeldi.
- 9-21 sn boş duran karakter kollarını bağlar (`stepKol`), kıpırdayınca bırakır. Hasar yiyince irkilir.

## Dev 36: nişanda sabit kollar (2026-12-23, dal `calisma/minik-isler`)

- Sallanma üç yerden geliyordu: seri ateşte her mermide namlu 3,4° kalkıp eller 4,5 cm geri gidiyordu; yürürken bel dönüşü namluyu 5,4° sağa sola çeviriyordu; kalça sallanınca omuz silahtan 8 cm kayıyordu.
- Görünen geri tepme artık silah başına (`TEPME`); nişanın yukarı kayması (`WEPS.kv/kh`) değişmedi. Nişanda bel ve sırt sabit (`aimPose`, `nisK`), silah kalçayla birlikte kayar (`silahOmuz`), dipçik omuzda kalır.
- Ölçüm (AK, telefon taklidi): yürürken namlu 5,4° → 0°; ateşte el titremesi 0,8-1,1 → 0,24; el ile omuz arası oynama yürürken ~1 cm.
- Aynı sabitleme silah eldeyken nişan almadan da çalışır (`nisK = d`): namlu yürürken 6,4° → 0°, koşarken 13,7° → 0°.

## Dev 37: telefonda araba boyası (2026-12-23, dal `calisma/minik-isler`)

- Telefonda ortam haritası olmadığı için `gokMat` boyanın üstüne ucuz bir yansıma ekliyordu; her renge aynı gri-mavi ışık geniş alanda bindiğinden kırmızı pembeye, siyah griye, gece bütün arabalar griye dönüyordu.
- Yeni yansıma gerçek cila gibi: yansıyan yön hesaplanır (ufuk parlak, tepe koyu, yer karanlık), beyaz parlaklık yalnız yatık bakışta (Schlick), kalan pay boyanın kendi renginde. Telefonda dokulu boyanın metal payı 0: yansıtacak harita yokken yalnız karartıyordu.
- Altı arabada (Punto, Clio, M3, Golf, 911, XC90) gündüz ve gece, Orta ve Düşük'te yan yana bakıldı. 18 arabalı sahnede çizim 8,13/8,45 → 7,88/8,17 ms. Bilgisayarda Orta ve Yüksek değişmedi (orada gerçek ortam haritası var).

## Dev 38: M3'te yeni motor, yol tutuş, kamera ve ses (2026-12-23, dal `calisma/araba-fizik`)

- Yalnız `CAR_SPECS.x.mw` değeri olan araba (şimdilik M3) yeni sürüşü kullanır; öbürleri eski hesapta. 16 arabanın aynı tuşlarla 6 saniyelik yolu eski sürümle binde birine kadar aynı.
- `lib/surus.js`: devir, 6 vites, vites arası güç kesilmesi ve ardından itiş, gaz kesince motor freni, hızla ağırlaşan direksiyon, el freniyle giren ve gaz + direksiyonla açısı tutulan drift. Kendi içinde 1/120 sn adım atar: 20 FPS ile 120 FPS aynı yere varır (fark 1 m'den az). Denetimi `node tools/surus/dene.mjs` (~1 sn, oyun açılmaz).
- M3 değerleri (eski → yeni): 0-100 1,7 → 2,6 sn; 0-200 5,7 → 9 sn; 100-0 fren 15 → 22 m; son hız aynı (205, nitroyla ~240 km/sa), çünkü telefondaki şehir yüklemesi hıza bağlı.
- `lib/motorses.js`: V8 motor, egzoz, patlama, vites, geri vites, lastik ve nitro sesi hesaplanır, dosya yok. Tamponlar binince kare başına bir tane hazırlanır (toplam ~1 MB). Lastik yalnız kayınca öter. Denetimi `node tools/surus/ses.mjs`. Eski motor sesi 76 Hz'de toplanıyordu, telefon hoparlöründe neredeyse duyulmuyordu.
- Telefonda duraklayınca ve sekme gizlenince döngü durduğu için ses de `sesKis` ile kapatılır.
- Kamera (`stepKam`): hızda ve gazda geriler, görüş açısı bilgisayarda en çok 13°+6° (nitro), telefonda 7°+3° açılır. Telefon taklidinde Düşük ayarda 173 km/sa: kare 16,9 → 16,9 ms, çizim 103 → 105.
- Gövde yaylanırken tekerler yerde kalır (önceden tekerler de gövdeyle eğiliyordu).
- Gerçek iPhone'da denenmedi. Geri dönüş: `CAR_SPECS.m3.mw` satırını silmek eski sürüşü geri getirir.

### Dev 38b: M3 ince ayarı (2026-12-23)

- Kullanıcının kendi Most Wanted kurulumundaki M3 GTR sayıları (vites oranları, geçiş süresi, güç eğrisi, kamera uzaklığı) örnek alındı; o oyundan hiçbir dosya, ses ya da model eklenmedi.
- Vites geçişi 0,13 → 0,24 sn, ardından daha sert itiş (`gecis`, `vurus`); vites aralıkları ve güç eğrisi (`vites`, `tork`) aynı orana çekildi. 0-100 2,5 sn, 0-200 8,9 sn (öncekiyle neredeyse aynı), son hız aynı.
- Kamera dururken 4,8 m, son hızda 6,9 m ve biraz daha alçak (`kam`). Öbür arabaların kamerası aynı.

### Dev 38c: M3'te dört ayrı yay (2026-12-23)

- `lib/surus.js` `yayla`: her tekerin kendi yayı, amortisörü (sıkışırken/açılırken ayrı), viraj demiri ve üstüne binen yükü var. Gövde yükseklik, burun ve yatma olarak bu dört kuvvetle hareket eder. Değerler `CAR_SPECS.m3.mw.yay`.
- Yük tutuşa işler: iç teker boşalınca ve kaldırımdan inerken tutuş azalır; frende ve gaz kesince yük öne geçip burun içeri girer, gazda arkaya geçip açılır.
- `tekerYer` her tekerin altındaki zemini ayrı okur (kaldırım, bordür). `drawCars` düzlemi zemini anında izlediği için düzlemin hız değişimi gövdeye ters yönde verilir; verilmezse kaldırımda çift zıplar.
- Çizimde her teker kendi zemininde kalır, gövde 2,5 cm alçak durur. Kasa ve teker modelleri değişmedi.
- Gaz ve direksiyon keskinleşti: 0-100 2,15 sn, 0-200 7,6 sn, direksiyon tepkisi %35 hızlı; son hız aynı (205, nitroyla ~240 km/sa).
- Telefon taklidi, Düşük, 173 km/sa: kare 16,9 → 16,9 ms; M3'ün bütün hesabı (sürüş, yay, kamera, ses) kare başına 0,11 ms. Öbür 16 arabanın sürüşü eski sürümle aynı. Gerçek iPhone'da denenmedi.

### Dev 38d: M3 yola yapışık, dar sokağa göre (2026-12-23)

- Kullanıcının attığı Most Wanted videosuna göre ayar: yaylar iki kat sert (viraj yatması 4° → 1,4°, fren dalması 2,7° → 1,1°, durunca sallanma yok), vites geçişinde güç yarıya iner ama kesilmez (`kesme`), arkasından vuruş yok.
- Düşük hızda ek yanal tutuş (`dar`): 50 km/sa'te dönüş yarıçapı ~6 m, 90° köşe 0,9 sn. Hızlandıkça söner (30 m/s'de sıfır).
- Drift yalnız Drift tuşuyla başlar. Tuş ve gaz basılıyken sürer, tuş bırakılınca en çok ~1 sn'de yola oturur. Ters direksiyonla kendiliğinden öbür yana geçme kalktı (yalnız tuş basılıyken).
- Kamera frende arabaya yapışır (en az 3,9 m), gazda geri kaçar, araba ekranda daha aşağıda (`kam[3]`).
- Gerçek dar sokaklarda aynı sürücüyle (yalnız sol/sağ/gaz/fren tuşu) 6 rota: köşe hızı 50'de bitirilen rota eski M3 2/6, yeni 5/6; 65'te 0/6 ve 4/6.
- Telefon hızı ve öbür 16 araba öncekiyle aynı. Gerçek iPhone'da denenmedi.

### Dev 38e: M3 kamera, sollama ve geçici ayar paneli (2026-12-23)

- Kameranın uzaklaşıp yakınlaşması azaldı: 180 km/sa'te geri gitme 1,8 → 0,4 m, frende yaklaşma ~1,3 → 0,2 m, görüş açılması yarı yarıya. Değerler `CAR_SPECS.m3.mw.kam`.
- `solla`: 110 km/sa üstünde direksiyon ve gövde tepkisi artar; 180 km/sa'te 3,5 m yana geçiş 0,75 → 0,65 sn. 100 km/sa altı aynı.
- **Geçici:** `lib/ayar.js` canlı ayar paneli (Kamera, Direksiyon, Motor, Yay, Ses). Yalnız adresinde `deneme` geçen sitede ve yerelde yüklenir; asıl sitede hiç inmez. M3'teyken "M3 ayarı" düğmesi ya da F2. "Kopyala" yalnız değişenleri `M3 AYAR {...}` olarak verir; bu metin gelince değerler `mw`'ye işlenir. Seçim `bdz_m3ayar` ile cihazda kalır. Ayarlar kesinleşince `lib/ayar.js` ve game.js'teki `AYAR` satırları silinir.

### Dev 38f: uzun oyunda FPS düşmesi (2026-12-23)

- Belirti (kullanıcı, telefon): uzun oynayınca FPS düşüyor, ana ekrana geçip dönünce düzeliyor.
- Ölçüm (telefon taklidi, Düşük, şehirde tur atıp aynı noktaya dönerek): `#speed` her karede `innerHTML` ile baştan kuruluyordu, iki turda sayfadaki öğe 9 bin → 104 bin; ses düğmelerine her karede `setTargetAtTime` veriliyordu, iki turda 155 bin komut.
- Düzeltme: `hizGoster` öğeleri bir kez kurar, yalnız değişeni yazar; `ayarla` (game.js) ve `ArabaSes.ayar` ses düğmesine yalnız değer değişince dokunur.
- Sonuç: kare başına ana iş parçacığı 10,1 → 5,0 ms, stil + yerleşim 1,2 → 0 ms, öğe 104 bin → 2,6 bin, ses komutu 155 bin → 9 bin. Bütün arabalarda geçerli.
- Bilgisayardaki Chrome'da uzun turda FPS düşüşü görülmedi (çöpü kendisi topluyor); iPhone'daki düşüşün sebebinin bu olduğu ölçümden çıkarım, cihazda doğrulanacak. Sürerse telefonun ısınmasına bakılacak.
- **Kural:** her karede çalışan kodda `innerHTML` ve koşulsuz `setTargetAtTime` kullanma; değişince yaz.
- M3 kamerası kullanıcının oyunda seçtiği değerlerle standart oldu (`mw.kam`); geçici ayar paneli `lib/ayar.js` silindi (geri gerekirse commit `M3: sakin kamera...` içinde).

## Dev 39: yeni sürüş bütün arabalarda (2026-12-23, dal `calisma/araba-fizik`)

- Değerler `lib/araclar.js` `SURUS`: 14 araba (taksi = Egea) kendi motoru, vitesi, güç eğrisi, yayı, kamerası ve sesiyle. Motosikletler eski hesapta. Vites oranlarında 911, Golf, Clio ve Punto için kullanıcının Most Wanted kurulumundaki sayılar örnek alındı.
- **Kural (kullanıcı):** hiçbir araba M3'ten hızlı olmaz. Tek istisna Aventador (kullanıcı, 2026-12-27): 0-100 1,8 sn, 241 km/sa, nitroyla 285. `node tools/surus/dene.mjs` bunu her araba için denetler (0-50, 0-100, son hız, nitro), ayrıca fren, dönüş, yatma, kayma ve drift.
- 0-100: M3 2,2 · 911 2,5 · Golf R 2,9 · CLA 3,4 · XC90 3,8 · 408 3,9 · Navigator 4,0 · Corolla 4,1 · Egea 4,4 · Clio 4,6 · Hilux 5,2 · Punto 5,4 · Proace 5,6 sn; dolmuş en çok 101 km/sa. 911'in son hızı 227 → 202, Golf R'ninki 198 → 191 km/sa.
- Kamera: kullanıcının M3 ayarı hepsinde; jip, Hilux ve Proace'de daha yüksek, dolmuşta daha uzak ve yüksek (`kam.uzak`, `kam.yuk`).
- Ses: altı motor türü (`MOTOR`: v8, b6, i4t, i4, v8t, diz). Tamponlar bir kez hesaplanıp saklanır (`TAMPON`, tür başına ~0,6 MB). Egzoz patlaması M3, 911, Golf R'de belirgin, aile arabalarında çok hafif, Hilux, Proace ve dolmuşta yok.
- Nitro ve alev `boruAt` ile egzoz borusundan çıkar (`egz`: her arabanın boru yeri, tek ya da çift).
- **Ders:** `lib/*.js` içindeki sürümsüz dosyalardan (simulation.js) dışa verilen adı silme: önbelleğinde eski `game.js` olan oyuncuda oyun açılmaz.
- PC Yüksek uzun sürüş (5 tur): birikme görülmedi; bu bilgisayarda kare süresi ölçümden ölçüme oynuyor (14-24 ms), eski sürümle fark kanıtlanamadı.

## Dev 40: E-5, Migros, Köfteci Yusuf ve Büyükçekmece sahili gerçeğine göre (2026-12-23, dal `calisma/e5-sahil`)

- **Yöntem:** yedi bölge uydu (Esri) ve sokak görünümüyle gezildi, ölçüler `tools/gercek/kesif/*.json`, oyunun okuduğu hâli `tools/gercek/veri/*.json` → `node tools/gercek/birlestir.js` → `assets/gercek.json` (46 KB). Görüntüler oyuna konmaz. Yeni bölge için rehber: `tools/gercek/REHBER.md`.
- **game.js:** `GER` (veri), `gercekZemin` / `gercekDuvar` / `gercekEsya` / `gercekOrman`, `Cephe` (duvara ölçülü parça ekleyen takım), `mediaKofteci`, `migrosAvm`, `koctas`, `pavyon`; kıyı: `kiyiKur`, `kiyiyaKes` (zemini kıyı çizgisinden keser), `kayaKiyi`, `tekneGeo`, `palmGeo`. Hemen hepsi parça (chunk) ağına yazılır: ek çizim yok, telefon paketine kendiliğinden girer.
- **Otopark arabaları (`PARK`):** 20 otopark, 1.691 araba. Uzakta otopark başına 2 çizim ve 186 üçgenlik model; oyuncunun yanındaki en çok 20'si (telefonda 8) gerçek araba olur, çarpınca kayar, binilince `parkAl` ağda numaralı arabaya çevirir (mevcut `steal` / `nc` iletisi, `own: 1`). Tam ayrıntılı araba 9 parça ve 4 geçiş demek: 11 tanesi Yüksek'te 4 ms, hafif modelleri 1 ms. Bu yüzden tam ayrıntı yalnız kameraya ~4,5 m yakında.
- **Yol ağı düzeltmeleri (`rnBuild`):** (1) aynı düğüme düşen art arda noktalar yolu kendi kendine kavşak yapıyordu, köprü rampası orada kesiliyordu (Beykent, 12 yer); (2) kavşağa bağlanan köprüde iniş öteki kollara yayılır (`kalk`); (3) altından yol geçmeyen köprü düzdür (dere); (4) kavşak kesimi yükselen yola taşmaz; (5) yükselen yolların yüzeyi korkuluktan önce kaydedilir. `node tools/gercek/rampa.js`: %12,5'ten dik 51 → 17, kavşakta çizilmeyen rampa 33 → 0, basamak 0 (oyun alanı içinde).
- **Metrobüs:** `map.json` `r.busway` güncel OSM ile değişti (`tools/overture/metrobus.js`); üst üste binen parçalar gitti, TÜYAP yer altı dönüşü ve Sondurak peronu geldi.
- **Alt geçitler:** zemin deliği maskesi artık yumuşak kenarlı ve yalnız yatay yüzeyi siler (duvar üstündeki çimen dişleri bitti); deniz düzlemi tünel içinde çizilmez.
- **Eski hata:** kıyıdaki park alanı denizin üstünü çimenle kaplıyordu; alanlar kıyı çizgisinden kesilir. İskele ve rıhtımda artık yüzülmez, yürünür (`suda`).
- **Ölçüm (bu bilgisayar, asıl siteyle aynı bakışlar):** Orta 9 noktanın 9'u ~60 FPS; Yüksek'te Migros otoparkı 43 → 38, Migros batı 43-50 → 46, Köfteci 38 → 37; telefon taklidi 9/9 60 FPS. Telefon açılış belleği: sayfa 552 = 552-559 MB, ekran kartı 558-590 MB (asıl site 610-629). Şehir paketi 28,5 → 31,4 MB, 1.120 kare.
- Zemin merdiveni yeniden kuruldu (`AREA_Y`, `GER_ZEM`, `LOT_Y`: her katman ≥1,5 cm): `zScan` sahil parkında 6.661 → 185 m², Gürpınar'da 10.542 → 142 m², Migros ve Köfteci'de 1-4 m².
- Sınavlar: `tools/gercek/islev.js` (rampa sürekliliği, iskelede yürüme, park arabasına binme ve çarpma), `tools/gercek/oda_park.js` (iki oyunculu odada park arabası), `rampa.js`, `fps.js`.
- **Gerçek iPhone'da denenmedi.** Doğrulanamayanlar: Migros güney cephesi (görüntü yok), bazı binaların kat ve rengi (`emin: 0`), 5M girişinin ve lamba direklerinin tam yeri.
- Geri dönüş: `assets/gercek.json` boş verilirse binalar, otopark ve kıyı eski hâline döner; yol ağı düzeltmeleri ayrı commit'te.

## Dev 41: yola taşan ağaç, duvar ve binalar; içine girilen Nevada Kafe (2026-12-23, dal `calisma/e5-sahil`)

- **Neden taşıyordu:** eşya ve duvarın yeri uydudan doğru alınmıştı, ama oyunun yolu gerçeğinden geniş. Artık gerçek yerinden gelen her duvar, eşya ve park sırası `yolDisi(x, z, pay)` ile yolun (kaldırım dahil) kenarından dışarı çekilir; ağaç kaldırımda, bordürün 1 m içinde durur. `buildTrees` yolun içine düşen her ağacı atar (parklara rastgele serpilen eski ağaçlar da yola taşıyordu).
- Eklenen 12 bina yolun kenarından kesildi, biri (sokağın ortasındaki) silindi. Haritanın kendi (OSM) binalarındaki eski taşmalar duruyor: `__game.zOverlap(x, z)`.
- **İçine girilen kafe:** `ek` kaydında tür 5 (`[köşeler, h, renk, çatı, 0, 5, "AD"]`, ilk kenar yola bakar) → `kafeKur`. Duvar ve çatı `Yapi` ile, masa ve sandalyeler işletme takımından örneklenmiş (`esyaDiz`): 110 sandalye, 141 bin üçgen, 39 çizim. Başka restoranı açmak için kayıt eklemek yeter.
- **Oturma:** `otur` / `kalk`, ağda `ot: 1`. E / Bin tuşu ile oturulur; yürüyünce, zıplayınca, silah çekince kalkılır. Dolu sandalyeler yerden türediği için herkes aynı müşteriyi görür.
- **Ölçüm:** telefon taklidi Nevada önü ve içi 60 FPS, Orta 60; Yüksek'te Nevada önü 53 → 40, içi 47 → 44 (içerideki insanların gölgesi 3 ms yiyordu, kapatıldı). Sınav: `node tools/gercek/tasma.js [tel]`. Gerçek iPhone'da denenmedi.

## Dev 42: Marmara Park meydanı, Bauhaus, Migros girişi, Köfteci'nin içi, metrobüs üst geçitleri (2026-12-23, dal `calisma/e5-sahil`)

- **Arkadan kaybolan bariyer:** metrobüs bariyerinin yalnız yola bakan yüzü yazılmıştı, E-5'ten bakınca havada bir çizgi kalıyordu. Arka yüz ve uç kapakları eklendi (`rnUc`), metrobüs ile E-5 arasına 300 m'de bir boşluklu ince bariyer geldi. Bulucu: `node tools/gercek/arkayuz.js <etiket> [resim] [surum=<commit>]` (metrobüs boyunca 76.759 → 5.831 piksel; kalanı çatı kenarı ve asansör kulesinin içine giren kamera). **Ders:** bulucunun kendisini de sağla. Bir ara her yerde 0 verdi, bilinen hatalı sürümde de 0 verince bozuk olduğu anlaşıldı.
- **Üst geçit (`fbBuild`) ve durak (`stnBuild`):** sokak görünümüne göre baştan: bej çelik kiriş, gerçek basamak, parmaklık, çift ayak, koyu camlı asansör kulesi, peron üstünde camlı hol. Durakta kavisli çatı, cam bölme, sarı çizgi, otobüs kapısı boşlukları (`i % 6` 2 ve 3), gişe. Metrobüs eklenirse kapılar bu boşluklara denk gelsin.
- **Yardımcılar:** `kiris` (iki nokta arası eğik kiriş), `yuz4` (yönlü dörtgen), `Levha` (parmaklık, tel, cam: hepsi tek ağ, iki yüzlü), `kavis` (kavisli çatı), `zeminAg` (kendi dokulu, araziye kesilmiş zemin), `agBir` (malzeme başına tek ağ).
- **Marmara Park:** `marmaraPlaza` (meydan 1,15 m, E-5'te basamak, Bauhaus Caddesi'nde rampa ve duba), `marmaraCephe` (gümüş çerçeve, mor cephe, parabol kemerli asıl giriş), `carrefour`. E-5 kenarındaki eski uydurma giriş ve küp kafeler kaldırıldı. Kafeler haritada 10 m güneydeydi, uydudaki yerlerine alındı. Bu bölgede haritadaki dükkan noktaları kutu dükkan kurmaz (`MP_DUKKANSIZ`).
- **Bauhaus:** `bauhausKur`, otopark verisi `tools/gercek/veri/marmara.json`. **Migros kuzeybatı girişi:** haritada yol yoktu, `tools/gercek/yol_ekle.js` ile eklendi (ilk nokta var olan yolun düğümü olmalı), üstü `migrosGiris`.
- **Girilebilen beş mekan** (`KAFE`): Nevada, Köfteci Yusuf, Gloria Jean's, Happy Moon's, Kahve Sarayı. İç döşeme ortak `salon`. İç yalnız 22 m (telefonda 14 m) yakında çizilir, uzakta camın arkasında tek dörtgen (`perde`); müşteri yalnız en yakın mekanda.
- **Ölçüm:** telefon taklidi ve Orta bütün noktalarda 58-61 FPS. Yüksek: meydan 57 → 44, basamaklar 52 → 46, Bauhaus 53 → 46, durak 43 → 34, Nevada önü 51 → 39. Telefon açılış belleği: sayfa 582 (asıl 587), kart 620 (612) MB. Şehir paketi 32,0 MB.
- Sınavlar: `tasma.js [tel]` (beş mekana yürüyerek girip oturur, basamak, rampa ve Migros girişinden geçer), `islev.js`, `oda_park.js`. Gerçek iPhone'da denenmedi.

## Dev 43: Perlavista, Gloria Jean's, Keleş Plaza; yoldan çekilen binalar ve titremeyen duvarlar (2026-12-23, dal `calisma/e5-sahil`)

- **Yolda duran engeller (bütün harita):** `node tools/gercek/yoltara.js [kaynak]` asfaltın gerçek ağına bakar, içine düşen her çarpışma çizgisini türü ve kaynak satırıyla yazar (30 sn). Bina 2.671 → 6 nokta, trafik ışığı 28 → 0, lamba 225 → 10, ağaç 39 → 2, eşya 118 → 20 (kalanı bilinçli: Innovia kapısının ayakları, Bauhaus saçağının ayakları).
  - `yoldanKes(R)`: haritadaki bina yola taşıyorsa yol kenarından düz kesilir, geriye ev kalmıyorsa kurulmaz. Sebep, oyunun yolunun gerçeğinden geniş olması.
  - `yolBos(x, z, m)`: noktanın asfaltın (kavşak zemini dahil) en az m dışında olup olmadığı. **Kural:** yol kenarına konan her yeni eşya bununla sınanır; `onCarriage` kavşak zeminini görmez.
  - **Ders:** satılık evlerin kimliği (`HOUSES[].id`) yerinden türer. Bina 1 cm kayınca kimlik değişti, sahibi evini kaybederdi. `yoltara.js` ilk satırda asıl sitedeki 40 kimliği denetler (`tools/arac/is/gercek/evler.json`).
- **Görünmez duvar (kök sebep):** orta refüj bariyerinin çarpışması, genişliği köşeden köşeye basamaklı okuyordu; bariyer ise düz çiziliyor. 49 yerde yolun içinde metrelerce sapan görünmez duvar kalmıştı. `rnCollF` artık çizimle aynı noktalardan (`rnNokta`) geçer: 49 → 0. Bulucu: `yoltara.js gorunmez` (`salon`, tabela direği ve uçak satırları aletin göremediği uzak parçalar).
- **Doğuş yeri:** yeni oyuncu ve ölen oyuncu Perlavista'nın girişinin önünde doğar (`bosYer`: bina içi, yol ve engel elenir). Eskiden AVM'nin içine düşebiliyordu.
- **Titreyen duvarlar (bütün harita):** `node tools/gercek/titreme.js` aynı düzlemde üst üste binen farklı renkli yüzeyleri bulur (6 sn): 1.914 → 29 m². Kök çözüm: `addGeo`, `Model.box` ve `Yapi.k` kutuyu rengine göre 1-14 mm büyütür (`payOf`, lib/isletme.js), böylece iki farklı renk aynı düzleme düşmez. Çok sayıda yeni renk eklenirse çarpan yeniden seçilebilir (`CIFT=dosya`).
- **Yardımcılar:** `Serit` (eğri duvar şeridi ve kapak, malzeme başına tek ağ), `yay3`, `kusak`, `noktada`, `camCephe`, `kureLamba`, `budama`.
- **Perlavista (`perlaKur`):** ayak izi haritadan, kuleler uydudan (AVM'nin iki yanında, 66 m, dış yüzleri kavisli), cephe kullanıcının resimlerinden: LED ekranlı giriş bloğu, ahşap kafesli saçak, iki cam silindir, sağda çelik kafes, kafe terası, rezidans kapısı, Halkbank, arkada beyaz MMM Migros cephesi, yangın merdivenleri ve otopark. AVM kapısı (`p.giris`) saçağın altına taşındı.
- **Girilebilen mekan yedi oldu:** Gloria Jean's (`kafeKur` `koyu`: siyah pergola, üst kat) ve Özsüt (`cam`: camlı pavyon) eklendi. Opet istasyonu yenilendi, Opet Market çalışıyor.
- **Keleş Plaza (`mcdPlaza`):** güneş kırıcılı güney cephe, 12 dükkanlık sıra, McDonald's batı yüzü (teras, kurye motorları, kemerli direk). **Noter sırası (`noterSira`):** 5545 ve 5546 numaralı binalar.
- **Çizim yükü, telefon taklidi (yeni / eski):** Perlavista önü 175 / 182 çizim ve 290 / 314 bin üçgen, arkası 255 / 218, Gloria önü 209 / 146, Keleş batısı 175 / 146.
- **Sınavlar:** `ulas.js` (doğuş yeri, AVM kapısı, 12 dükkan ve sandalyelere yürünerek varış), `tasma.js [tel] [1|2]` (yedi mekan), `islev.js`, `oda_park.js`. Ekran kartı yoksa `KUCUK=1` küçük pencere ve düşük ayarla çalıştırır.
- **Eksik ölçüm:** bu bilgisayarda ekran kartı sürücüsü durduğu için (kod 43) FPS ölçülemedi; Yüksek'te çizim yükü eskiyle aynı seviyede (Perlavista önü 523 / 542 çizim, Gloria önü 855 / 711). Gerçek iPhone'da denenmedi.

## Dev 44: renk filtresi (bilgisayar ve telefon) ve boşaltılan tuvaller (2026-12-23, dal `calisma/e5-sahil`)

- **Hedef:** kullanıcının boyattığı resim. Yol, çim ve gök koyulaşır, araba ve insan parlak kalır. Tek filtre hepsini karartıyordu; bu yüzden zemin kendi malzemesinde (`GU.uYer`, zemin türü başına), yaprak `crownM` renginde, gök ve doygunluk en sonda. Değerler `FILTRE`, uygulama `filtreUygula(gun)`: gece ve iç mekanda kapanır.
- **Bilgisayar (Orta/Yüksek):** gök ve doygunluk var olan son geçişte (`uFil`). **Telefon:** son geçiş yok; aynı hesap `CustomToneMapping` içinde, gök için `ShaderLib.backgroundCube` içinde. Güç, var olan iki değerle taşınır (`toneMappingExposure` = 0,82 + 10k, `backgroundIntensity` tam kısmı = 10k): ek geçiş, doku, tampon yok. Telefonun asfaltı zaten koyu olduğu için kendi değerleri var.
- **Ayar:** Ayarlar > Grafik > Renk filtresi (`GFX.fil`: kapalı, hafif, orta, güçlü; başlangıç orta), telefonda ve bilgisayarda. Eski "Sinematik renk" kutusunun yerine geçti; kapalı, son renk geçişini de kapatır.
- **Bellek:** `tuvalDoku(w, h, ciz)` tabela tuvalini ancak karta yüklenirken çizer, yüklenince boşaltır; bağlantı kopup gelirse three resmi yeniden isteyince yine çizilir (denendi). Telefonda tabela dokusu yarım, yazı atlası 256 px. Telefon açılışı: sayfa tepe 554-576 MB (asıl 555-612), ekran kartı tepe 515-516 MB (asıl 521-548; bu düzeltmeden önce 600). **Kural:** tabela ve desen dokusunu `new CanvasTexture` ile değil `tuvalDoku` ile yap.
- Araçlar: `node tools/gercek/filtre.js <etiket> [saat] [kalite] [x,z,hx,hz] [tel]` (dört seviye yan yana, FPS, renk), `node tools/gercek/dokular.js [git ref]` (doku ve ağ dökümü), `node tools/yerel.js` (oyunu http://localhost:8080 adresinde açar).
- Telefon taklidinde Orta ve Düşük 60 FPS. Gerçek iPhone'da denenmedi.

## Dev 45: gece aydınlatması (2026-12-23, dal `calisma/gece-isik`)

- Kodu kullanıcı ChatGPT'ye yaptırdı (`lib/beykent.js`, `tools/beykent-bake.cjs`, `assets/beykent/`), buradan sınanıp alındı. Ayrıntı: [beykent-night.md](beykent-night.md). Yanan pencereler, ara sokaklarda 11.746 lamba, ışık havuzu, arabada yansıma ve neon; yalnız gece açılır (`beykentNight.step(1 - gündüz)`), iç mekanda kapanır.
- **Kural:** `map.json`'da yol, bina ya da oynanabilir alan değişirse `node tools/beykent-bake.cjs` ile ışık parçaları yeniden üretilir ve `assets/beykent` commit'lenir. `node tools/night-check.cjs` denetler.
- Lambalar süs: çarpışmaları yok. Oyunun kendi yol ağıyla (`yolBos`) sınandı: yolda 0, bina ya da eşya içinde 7.
- `?beykent=1` deneme görünümü yalnız `127.0.0.1` adresinde çalışır, sitede etkisizdir. `Beykent.cmd` onu açar.

## Dev 46: online (2026-12-24, dal `calisma/online`)

- **Rakibin donması:** paketler sırasız gelebiliyor (PeerJS `reliable: false`) ve 0,12 sn'den eski pakette araba geriye çekiliyordu. Artık her durum paketi karenin anını (`T`), sürülen araba hızını ve dönüşünü (`cv`) taşır; kuran başkasının durumunu yaşıyla (`ya`) aktarır. `lib/ag.js`: `saat` (gönderenin saatini en hızlı pakete bağlar), `ornek`, `tahmin` (hızla ileri taşır, paket kesilirse yavaşlar, geri gitmez). Eski paket `sonT` ile atılır, kuyruk 32 KB'ı geçerse o tur gönderilmez.
- **Yerde yatarak gezme:** ölüm klibi (`tut`) uzak oyuncuda bırakılmıyordu; `updateOthers` dirilince `fallPose(…, false)` çağırır.
- **Biniş, iniş, araba çalma:** durum paketinde `bn` [trafik mi, araba, hareketin saniyesi, bayrak]. Duruş ve kapı kendi binişimizle aynı hesaptan (`boardAt`) çizilir (`arkadasBin`). Kuran, çalınan trafik arabasını bekletir.
- **FPS birikmesi (kök sebep):** `updatePeds` yayayı yalnız en yakın oyuncuya sayıyordu; iki oyuncu yan yanayken yaya 24 sn'de 8 → 46 oluyordu (telefon taklidinde kare işi 9,5 ms). Artık yakındaki herkese sayılır: 10'da sabit, 5,5 ms.
- **Araba listesi:** park eden araba sayısı telefonda 12, bilgisayarda 19 olduğu için numaralar kayıyor, arkadaşın arabası görünmüyor ya da başka araba oluyordu. Katılan, listeyi kurandan alır (jant, plaka, modifiye, hasar dahil). Sürücüsüz arabanın yeri 0,6 sn'de bir kurana uyar. **Kural:** `cars` numarası iki tarafta aynı arabayı göstermeli.
- **Öteki:** katılanın iniş animasyonu eski paketle kesiliyordu; arkadaşın fren lambası; havuzdan atılan kıyafet ağı giyen varken silinmez (`kiyR`).
- **Sınav (`tools/online`, yerel, internete çıkmaz):** `node oda.js [git ref] [kalite]` arka planda iki oyunculu oda açar (`TERS=1`: telefon kurar), sonra `yaris.js` (gecikmeli, kayıplı ağda akıcılık), `durum.js`, `olum.js`, `binme.js <etiket>`, `yaya.js`, `uclu.js [kuransiz]`, `uzun.js`, `uzunyaris.js`, `olay.js`. Oyunsuz hesap sınavı: `node ag-sina.mjs [takil]`. **Kural:** ağ koduna dokununca bunlar çalıştırılır.
- Gerçek iki telefonla denenmedi. Eski sürümle aynı odada çalışır, akıcılık iki taraf da yeni sürümdeyken tam olur.

## Dev 47: arkadaşın sesi, nitrosu, dumanı; hafif aile sesi (2026-12-24, dal `calisma/online`)

- **Arkadaşın arabası:** durum paketinde `cs` [devir, gaz, vites, nitro, lastik sesi, kayma]. `uzakIz` bunu kendi arabamızın işlevlerine verir: `arabaIz` (duman, nitro), `egzoz` (patlama), `aracSes`. Ayrı bir efekt yazılmadı, iki ekranda aynı şey görünür. Görüntü 90 m, ses 80 m içinde; ses uzaklaştıkça kısılır, geldiği yönden duyulur, ben de sürüyorsam 0,6 ile çarpılır (`stepUzakSes`).
- **Hafif ses:** Clio, Corolla, Egea (taksi dahil), 408 ve Punto `HAFIF` sınıfında (`lib/araclar.js`). `node tools/surus/seviye.js [git ref]` oyunun ses zinciriyle dB ölçer: Clio tam gazda -23 → -32, sakin gazda -27 → -38, tizi de yarıya indi. Eskiden sakin gazda M3 ile aynı düzeydeydi ve ondan tizdi.
- **Hayalet sürücü:** "indi" haberinden sonra gelen eski paket sürücüyü geri yazıyordu, araba katılanda dolu kalıyordu (kötü ağda 12 inişte 3). Artık listede olmayan arabanın sürücüsü silinir.
- **Zıplayan araba** yalnız kuranda görünüyordu; yükseklik artık herkese aktarılır.
- **Sınav:** `tools/online/iz.js [araba] [H|K]` (ses, alev, duman, zıplama iki yönde), `inme.js` (hayalet sürücü). `durum.js` ve `iz.js` yarış sınavından sonra can düşük kalabildiği için temiz odada çalıştırılır.

## Dev 48: jant ve lastik, mat ve saten boya, mobil nişan, inme kilidi (2026-12-24, dal `calisma/online`)

- **Jant ve lastik (`lib/jant.js`):** kollar eskiden bulanık bir resim olarak diske basılıydı, lastik köşeliydi. Artık her jant ölçülerinden 3 boyutlu kurulur (kol, dudak, bijon, kapak, fren diski, dişli lastik). `T` = tasarımlar (her arabanın kendi jantı + sanayideki sekiz jant), `TEKER` = araba başına [tasarım, lastiğin dış yüzü, en, jant oranı]. Dosya indirmez. Teker telefonda 2-2,9 bin, bilgisayarda 2,7-4,5 bin üçgen, uzakta 126. Tek yüzlüdür, öbür yanda `TERS` ile çevrilir. Yeni araba eklenince `TEKER`e satır yazılır.
- **Çamurluk levhası** ön tekerin ortasından geçiyor, direksiyon kırılınca lastiği kesiyordu; tekerin arkasına alındı.
- **Zemin yüksekliği (`ZKAT`, `zkat`):** `groundH` yalnız yolu ve kaldırımı biliyordu; çimde 4,5 cm, meydanda 8 cm gömülme vardı. Çizilen düz zeminler (y < 0,115) 5 m karelere yazılır, şehir kurulduktan sonra okunur (eşya yerleri değişmez).
- **Boya türü:** `mods.bo` 0 metalik, 1 saten, 2 mat; `boyaTur` (gölgelendirici), sanayide Boya sekmesi. Oyundaki arabaya `pmk` 20-21. bitle gider (köşe verisi sınırı dolu). Online `cc` ile yayılır.
- **Reflektörler (`refl`):** sekiz arabada dokudaki bulaşık kırmızı yerine keskin çizim; yerleri dokudan ölçüldü.
- **Mobil ateş:** tabanca ve keleşte ateş tuşu nişanı da açar (`gun.oto`), bırakınca ~1 sn sonra kapanır; AWP dürbünü ayrı tuşta. Ateş eden parmak sürüklenince kamera döner. Nişanda yürüyüş 0,8 m/sn (`NISAN_V`), iki platformda aynı.
- **İnme kilidi (kök sebep):** biniş hareketi sürerken başka yoldan arabaya geçilince (garajdan çağırma, online'da çift basış) `STEAL` yarım kalıyordu; o sürede inme tuşu çalışmıyor, ölünce araba kopmuyordu. `enterCar`/`enterRide`/ışınlanma `birak()` çağırır, araba isteği yoldayken ikincisi başlamaz (`net.bekliyor`), vazgeçilen araba kuranda da boşalır (`geriVer`).
- **Ortam gölgesi (PC Yüksek):** arabalar araziyle iki kez kaydığı için yokuşta havada gölge izi, foto modunda gökyüzü kutusu yüzünden ekranın yarısında karanlık perde vardı. Arabalar `ARABA_K` katmanında ayrı çizilir, hesap sırasında arka plan kapanır.
- **Ölçüm:** 20 M3 ekranda 10,1 → 9,9 ms, 20 Golf 10,5 → 10,4 ms; sayfa tepe 572 → 575 MB, oyunda 569 → 565 MB. Gerçek iPhone'da denenmedi.
- **Sınav ve çekim:** `tools/online/kilit.js [sn] [tohum]` (rastgele tuş), `nisan.js`; `tools/arac/olc/jant.js <tip,...|jantlar>`, `boya.js <tip>`.

## Dev 49: keskin arabalar (2026-12-24, dal `calisma/online`)

- **Kök neden:** plastik, krom, cam çerçevesi ve amblem sınırları 2048 piksellik boya resmindeydi (1 piksel ~2,5 mm, sıkıştırma kareleri de üstünde). Volvo tavanındaki kareler kabartma resminin kayıplı sıkıştırmasıydı.
- **Çözüm (`tools/arac/keskin.py`):** resimdeki sınır düz çizgilere çevrilip modele kesilir, renk köşede durur. Kenar her uzaklıkta ve her ayarda keskin, `_renk.webp` dosyaları kalktı (ekran kartında araba başına doku yarıya indi). Kapı ve kaput aralığı kabartmanın alfasında "çizgiye uzaklık" olarak durur, gölgelendirici 3,4 mm'lik çizgiyi oradan çizer.
- **Elle yapılanlar (`tools/arac/keskin_el.py`):** kapı kolları, yakıt kapakları, krom egzoz uçları (yuvarlak, oval, köşeli), VW, Porsche ve Toyota armaları, Navigator plaka yuvası, Golf bagaj aralığı, dolmuşun yan camları (alt yarısı eskiden beri siyaha düşmüştü).
- **Uzaklık kademesi:** telefonda 14 m, bilgisayarda 24 m'den sonra gövde, kabin ve teker hafif hâliyle çizilir (`ortaAg`, `wheelO`). Köşeler yakın modelle ortaktır, yalnız üçgen listesi ayrı (kopyası 18 MB tutuyordu). 3 kat yakınlaştırınca bile geçiş seçilmiyor.
- **Açılış:** `clipGeo` her düzlemde bütün ağı kopyalıyordu, artık yalnız kesilen üçgenlere bakar. Araba kurulumu 2,3 → 1,8 sn (üçgen üç katına çıktığı hâlde).
- **Ölçüm (telefon taklidi, 20 araba ekranda, eski → yeni):** Punto 9,9 → 9,7 ms, M3 9,4 → 9,2 ms, Golf 10,0 → 10,3 ms (ölçüm payı ±0,4). Doku 86 → 80 MB. Sayfa belleği +20 MB, ekran kartı belleğiyle toplamı aynı (~1.110 MB). Açılış 17 sn, aynı. İndirme (ilk giriş): telefonda 6,1 → 7,7 MB, bilgisayarda 12,8 → 14,6 MB. Gerçek iPhone'da denenmedi.
- **Bakış:** `node tools/arac/olc/tara.js <açı,açı> [tel|pc] [ayar] [#renk] [tip,...]` bir açıyı bütün arabalarda çeker (açılar: arka, on, yan, yakit, ust, cam, plaka, egzoz, arma, kose, kapi, kopuk, gece...). Kusur en çok beyaz boyada görünür.

## Dev 50: sanayi, temas gölgesi, pürüzsüz yansıma (2026-12-24, dal `calisma/online`)

- **Yere gömülen teker (kök neden):** dükkan levhaları (`Model.plane`, 11-20 cm) çiziliyor ama `groundH` bilmiyordu; sanayi, galeri, silah, kargo ve Getir'de araba ve insan 7-20 cm gömülüydü. Artık `plane` kendini `hPoly` ile zemine yazar (0,1-0,3 m). Denetim: `node tools/gercek/zemin.js` (basılan / çizilen yükseklik).
- **Sanayi:** yarısı düz arsada, yarısı 1,5 m yokuştaydı, `terrFlat` ile düz. Masa gibi duran sarı kutular iki direkli lift oldu; tezgâh, takım dolabı, iki renk duvar. **Galeri ve silah dükkanında `terrFlat` yapma:** yandaki satılık arsayı 1 m eğiyor. Büyük zemini `box` ile koyma: yalnız köşeleri araziye uyar, ortası havada kalır; `plane` kullan.
- **Temas gölgesi (`temasCiz`):** gerçek gölge yalnız Yüksek'te var; Orta, Düşük ve telefonda her şey havada duruyordu. Araba, insan, sabit araba ve duran insan için tek `InstancedMesh` (tek çizim).
- **Buruşuk cam (`camDuz`):** ön ve arka camın yönleri cama oturan 4. derece eğriden. **Dalgalı kaput:** kabartmadaki 4'er basamak ağaç damarı gibi yansıyordu; gölgelendirici düz yerde dokunun küçük hâlini okur (`textureLod`), dosya büyümez. **Siyah plastik** mat (cam fitili bembeyaz parlıyordu). Kıvrımda parlama yayılır (kesik beyaz noktalar gitti).
- **Kare parlama lekesi:** parlama ekranın 1/8'inde tek nokta örnekliyordu; 16 noktalı, çakan pikseli bastıran ortalama.
- **Otopark:** `PARK.hi` metrekare ister, 14 ve 22 yazılmıştı: 4-5 m ötedeki araba uzak modeliyle yırtık çiziliyordu. Şimdi telefonda 14 m, bilgisayarda 30 m (telefonda +0,9 ms, bilgisayarda ölçüm payı içinde).
- **Arabalar (`keskin_el.py`):** M3 spoyler, BMW armaları, ///M3 yazısı, tek parça böbrek çerçevesi (`halka`); Golf arka VW ve bagaj aralığı; CLA kaput arması ve egzoz; Corolla ve dolmuş sis farları; Peugeot aslanı; Proace ön arması ve sarkan taban. Tampon üstü (`raf`) araba ekseninde düzleşir.
- **Ölçüm (telefon taklidi, 20 araba, eski → yeni):** M3 10,9 → 10,1 ms, Golf 11,3 → 10,9 ms (pay ±0,4; artış sayma). Doku 81 MB aynı, araba dosyaları +0,07 MB. Gerçek iPhone'da denenmedi.
- **Bakış:** `tools/arac/olc/yakin.js` (sanayide istenen açı), `tools/arac/olc/ciz.js` (modelin ızgaralı ölçekli çizimi, `keskin_el.py` ölçüleri buradan).

## Dev 51: tünelde sallanan kabin, CLA camı ve egzozu, kapılar (2026-12-24, dal `calisma/tunel-ve-cla`)

- **FPS'te kabin sallantısı (kök neden, bütün rampalar):** göz, arabanın bir önceki karedeki yüksekliğiyle ve gövdeden ayrı kuruluyordu; yokuşta her karede birkaç santim fark, kare süresi oynadıkça titreme. Arabanın duruşu artık `arabaPoz(c)` içinde, karede bir kez; `updateCamera` onu çizimden önce çağırır, `gozYeri` gözü gövdeye bağlar. Bakış yolun eğimini yumuşak izler (`c.egP/egR`), yayın küçük sallantısı bakışa geçmez. Devrilen arabada eski yol kullanılır.
- **Gövde rampayı gecikmeli izliyordu** (hızda ~8 cm havada): zeminin kendi eğimi gövdeye anında geçer, yumuşatma yalnız basamak (bordür) içindir. **Yaylar:** rampa hızı yanlış karenin süresine bölünüyordu (`tekerYer`), yaylar boş yere 6 cm oynuyordu.
- **Rampa ağzındaki basamak:** düz yolun ucundaki yuvarlak pay (yol yarı eni kadar) rampanın üstüne taşıyordu, araba 4-6 m havada düz gidip 6-8 cm düşüyordu. `groundH`: eğimli parça varsa düz yolun uç payı sayılmaz. Kavşağa 6-12 cm farkla giren rampa ilk 12 m'de düzlenir (`rnBuild`).
- **Temas gölgesi** yolun eğimine yatar (düz durunca yarısı yolun altında kalıyordu).
- **CLA arka camı "boş":** cam vardı; iç modelin tavan döşemesi (`cla_ic.py` `TZ`) arka camın dörtte üçünü siyah levha gibi kapatıyordu. Döşeme tavan sacının bittiği yerde (-0,84) biter; `film: 1` arka camı iki kat çizer (fabrika filmi, ayrı malzeme yok).
- **Egzoz çokgen olabilir:** `EGZ` köşe yarıçapı yerine nokta listesi alır (`CLA_EGZ`, kullanıcının fotoğrafından). Eski ucun boşluğu siyah levhayla kapanır.
- **Kapı üst kenarı** yan camın altını izler (`camAlti`): cam altı arkaya doğru 6-10 cm yükselir, düz kesilince şerit/krom çıta havada kalıyordu (13 arabada). **Eğri kapı kenarı** üçgenleri de keser (`clipGeo` eğik düzlem alır), Golf ve Corolla'da testere bitti. Yüksek'teki ortam gölgesi açık kapıyı bilir (`partMat(nm, 'ao')`).
- **Hilux ızgarası ve plakalığı, Sprinter yazısı:** `SADE` dokudaki yırtık deseni kesimden önce siler (dosya küçülür), `sil` üçgen atar.
- **Araçlar:** `node tools/gercek/tunel_kam.js <araba> <fps> <tünel sayısı>` (kabin ve gövde sallantısı, `DEG=game.js=eski.js` ile eski sürüm), `node tools/gercek/rampa_basamak.js` (rampalarda zemin basamağı, bütün tüneller).
- **Ölçüm (Perlavista rampası, 61 km/s, eski → yeni):** kabinin göze göre gezinmesi CLA 87 → 0 mm, M3 145 → 0 mm; tek karede en büyük zıplama M3 110 → 0 mm; yay gezinmesi 58-74 → 5-8 mm. Rampalarda orta şerit basamağı 6 tünelde vardı, 1 tünelde 3 cm kaldı (E-5 @3745,-179; gövde yumuşatır). Metrobüs yolunda (#7951) iki yolun üst üste bindiği yer duruyor. Hız, telefon taklidi Orta, 20 CLA, ters sırayla ikişer kez: eski 10,6 ve 11,3 ms, yeni 10,6 ve 10,1 ms (fark yok). Online `iz`, `durum`, `inme`, `binme` temiz (`binme` taze oda ister, ötekilerden sonra yanlış BOZUK verir). Gerçek iPhone'da denenmedi.

## Dev 52: yeni erkek karakter, koşu, biniş ve iniş (2026-12-24, dal `calisma/yeni-karakter`)

- **Gövde:** kullanıcının Meshy modeli (455 bin üçgen) oyunun iskeletine oturtuldu: kafa 6,6 bin, kollar 9,4 bin üçgen; ayrıntı 4K'dan pişirilen renk ve kabartmada. Kemik adları ve dönüşleri eskisiyle aynı, uzunluklar kendi gövdesinden; bütün eski hareketler çalışır. `?yk=0` eski karakteri açar (yan yana ölçüm için).
- **Üretim sırası (`tools/karakter/`):** `yeni_govde` → `yeni_pisir` → `yeni_boya` → `yeni_kumas` + `yeni_dikim` (tişört, kot) → `yeni_paket`. Çalışma klasörü `tools/arac/is/karakter/cik` (git dışı).
- **Kıyafet:** tişört ve kot Blender kumaş benzetiminden; yaka bandı, dikiş, cep ve solma dokuda. Öteki parçalar (hırka, bomber, palto, takım, kazak, gömlek, eşofman, kumaş) şimdilik eski modelden aynı iskelete giyilir (`kiyEski`); altındaki ten `uYaka` ve `uBel` ile kesilir. Yeni dikilen parça `ykKendi` listesine eklenir.
- **Saç:** kabuk saç (`ykSac`, telefonda 7, bilgisayarda 12 katman, tek çizim), boy `YK_SAC`. Göz kırpma ve kazınmış saç gölgesi kabartmanın alfasında.
- **Koşu (`lib/kosu.js`):** hazır klip değil, koşu mekaniğinden kurulur (basan ayak yerde sabit, iki kemikli hesap). Depar klibi oyunun gerçek hızına (9 m/sn) göre: tur 0,54 sn, dik diz, topuk kalçaya, gövde öne yatık (kullanıcı dik gövdeyi istemiyor, Dev 34). İlk sürüm 6,2 m/sn'ye göreydi, 1,5 kat hızlı oynuyordu ve arkadan eski koşudan ayırt edilmiyordu. Sınav: `node tools/karakter/kosu_sina.mjs` (oyun açmadan 1 sn). Oyunda basan ayağın kayması 0,05 m/sn.
- **Koşunun ağırlığı (`stepAgirlik`, `agirlikBas`):** virajda gövde içeri yatar (en çok 15°), kalkışta öne atılır, baş dönülen yere önce bakar. Bırakınca `YK_Dur` klibi: ön ayak basar, dizler emer, arka ayak yetişir (eskiden bacaklar yarım saniye yerinde koşuyordu). Hareketin hızı ve anında kalkış aynı; yalnız görüntü. İki koşu klibi tek adım sayacıyla (`R.faz`) döner, sıklık gidilen yoldan çıkar.
- **Biniş ve iniş (`boardAt` + `binPoz`):** el kapı kolunda, ayaklar yerde sabit, sağ bacak eşikten geçer, kalça oturur, baş tavanın altından girer, sol bacak gelir; dolu arabada iki elle şoförü çeker. Hepsi zamanın işlevi: inişte geriye oynar, arkadaşın ekranında aynısı çizilir, kadın karakterde de çalışır. Süre 1,71 → 1,86 sn.
- **Bilek (`bilekBurul`):** elin dönüşünün %62'sini ön kol alır; hepsi bileğe binince bilek büzülüyordu.
- **Ölçüm (telefon taklidi, Orta):** karakter kareye 0,2 ms ekler, eskisi de 0,2 ms. Üçgen 23,5 → 42,5 bin (17 bini saç), çizim 5 → 7, doku 16 MB aynı. İndirme telefonda +0,9 MB. Gerçek iPhone'da denenmedi.
- **Eksik:** kadın karakter, öteki kıyafetlerin yeni dikimi, sakal, FPS silah tutuşunun yenilenmesi, arabada oturan şoför.

## Dev 53: scooter (Arora Cappucino S50) ve gerçek sürücü (2026-12-25, dal `calisma/yeni-karakter`)

- **Model:** kullanıcının renksiz Meshy GLB'si (9.156 üçgen, yalnız kabartma). `tools/arac/skuter.py` keser ve boyar: gövde, gidonla dönen takım (`on`), yeni teker, 3.179 üçgenlik uzak hali. Renkler fotoğraftan, bölgeler model ölçüsünden (yan ve ön çizim pikseli). Çıktı `assets/cars/arora.bin` + `arora_renk` (alfa: 1 boya, 0,5 sabit renk) + `arora_kabart` (rg kabartma, b pürüz), telefonda `_m`. Yazılar ve plaka dokuda.
- **Oyunda:** `lib/skuter.js` (`skuterMat`, `skuterKur`, `onTeker`, `gidonda`). `moto` ve `kurye` aynı kasa; kuryede kutu ve boya Getir moru. Gidon, çatal ve ön teker aynı eksende döner; park ayağı binince kalkar, park ederken motor sola yatık durur.
- **Sürücü gerçek karakter:** `motoPoz` (stepRigs içinde, `rig.sur` ile): kalça selede, eller gidonla döner, durunca sol ayak yerde, virajda baş dik. Oyuncu, arkadaşı ve yakındaki kurye (`stepKurye`: telefonda 1, bilgisayarda 3, 45 m) böyle; uzaktakiler hafif bez şoför. Arabalardaki şoför hâlâ eski.
- **Biniş ve iniş:** `SK_BIN` 1,2 sn, `q` 0-1; inişte geriye oynar, arkadaşın ekranında da aynı. Motorun insanı itme yarıçapı 0,95 yerine 0,36 m.
- **Tuzak:** `arabaPoz` drawCars'tan sonra çağrılırsa (kare sayacı ilerlemiş olur) araç sonraki karede bir kare geride çizilir: karakter hızla 1,2 m ayrılıyordu.
- **Yük:** aynı turda motor 44,6, araba 43,5 FPS (bilgisayar), telefon profili 60. Telefonda bir motor 10,6 bin üçgen, doku 0,36 MB, model 0,24 MB. Sınav: `node tools/online/durum.js motor`.
- **Eksik:** hız ve ivme eski motosikletinki (158 km/sa), kask yok, plaka hepsinde aynı, arkadaki yolcu sınanmadı.

## Dev 54: nişan kutusu, ateşte yakınlaşma, koşarken yumruk (2026-12-25, dal `calisma/yeni-karakter`)

- **Nişan kutusu (`updateCross`):** üçüncü şahısta silah eldeyken görünmez; nişan alınca ya da ateş edince çıkar, ateşten ~1 sn sonra kalkar. Birinci şahısta hep açık. Görünürlüğün tek yeri burası.
- **Ateşte yakınlaşma:** üçüncü şahısta sol tık da nişanı açar (dokunmatikte zaten açıyordu, `gun.oto`). O sırada sağ tık nişanı elde tutar. Bilgisayarda birinci şahısta ateş yakınlaştırmaz. AWP hariç: dürbünü ayrı tuşta.
- `gun.aimHold` tek atışta kurulmuyordu (tabanca ateş edince `gun.fire` aynı karede siliniyordu): 3. şahısta tabanca kalkmadan ateş ediyor, telefonda nişan hemen kapanıyordu.
- **Koşarken yumruk (`klipPoz` `dik`):** boks klibi koşan kalçanın üstüne biniyordu; gövde artık klipteki yönünde kalır. Yatma 28,7° → 5,2°, başın yana savrulması 27,6 → 9,4 cm (düz koşuda 4,2° ve 10,2 cm). Koşarken gard üç kat çabuk iner.
- **Sınav:** `node tools/atolye/de.js -f tools/atolye/savas_sina.js` (atölye `--gizli`, telefon için `--tel`), ~20 sn. İkisi de temiz. Gerçek iPhone'da denenmedi.

## Dev 55: M3'ün ayrıntılı kabini, direksiyonda kendi karakterin, nişanda koşu (2026-12-25, dal `calisma/yeni-karakter`)

- **Kabin:** BMW M3 E92'nin içi fotoğraftan yeniden (24 bin üçgen + direksiyon 6 bin, 640 KB, binince iner). Tarif, ölçüler ve dersler: [ARAC-ICI.md](ARAC-ICI.md).
- **Telefon ve bilgisayar:** aynı model. Telefonda ortam yansıması olmadığı için metal parçalara ucuz gök yansıması, deri damarı yalnız bilgisayarda. Ölçüm: bilgisayar Yüksek'te kabin açık 52-55, kapalı 51 FPS; telefon taklidi iki halde 60.
- **Sürücü:** oyuncunun kendi kolları, bacakları (`surucuPoz`). Arkadaşının M3'ünde yolcuysan onun karakteri de direksiyonda.
- **Nişanda koşu:** keleş ve tabancada nişan alırken koşma tuşu 4,5 m/sn koşturur (`NISAN_KOS`; yürüme 0,8, normal koşu 9). Bacaklar gidilen yöne döner, geri giderken adımlar tersine oynar (`R.yon`, `bacakYon`). Koşarak nişanda isabet yürümeye göre düşük. Ağda `m: 4`.
- Araba içinde birinci şahısta nişan artısı kalktı.
- **Sınav:** `kabin_sina.js` 9 direksiyon açısında temiz (bilgisayar ve telefon profili); `durum.js kabin,nisankos,kosma,motor,yolcu` temiz. Gerçek iPhone'da denenmedi.
- **Geri dönüş:** `CAR_SPECS.m3` içindeki `kokpit` silinirse M3 hazır kabine döner.

## Dev 56: bütün kıyafetler yeni gövdeye oturtuldu (2026-12-25, dal `calisma/yeni-karakter`)

- **Sorun:** tişört ve kot dışındaki 12 parça eski karaktere göreydi: kaslı gövde, kollar yana açık (T duruşu), başka eklem yerleri. Omuz başı fırlıyor, koltuk altı çöküyor, belde şişiyordu.
- **Araç:** `tools/karakter/yeni_oturt.py` (~65 sn) `kiyafet.glb`'yi yeni iskelete ve gövdeye çevirir → `erkek_kiyafet.glb` (983 KB, telefonda da iner). Oyun `RIG.kiy.y` ile yalnız yeni erkek karakterde kullanır; kadın ve eski model aynı.
- **Kurallar:** yumuşatma ağa göre değil **yere göre** (iç ve dış kat, dikişin iki yanı birlikte kayar); kumaşın kol payı eski dikimden en çok 0,10 ayrılır (yoksa kol kalkınca koltuk altı ters döner); palto ve takımın eteği kalçadan düz iner; üstün örttüğü pantolon çizilmez (`kiyBirles`).
- **Sınav:** `tools/atolye/kiyafet_sina.js` (omuz, bel, etek eni tişörtle kıyaslanır), `tools/atolye/kiyafet_bak.js` (7 üst, dört yönden tek resim). Bilgisayar ve telefon profilinde temiz. Gerçek iPhone'da denenmedi.
- **Tişört (aynı gün):** benzetimde büzülen etek ve kol ağzı yüklenirken düzlenir (`ucDuz`), örtülen pantolon her kombinde kesilir (`RIG.yeni.etek`).
- **Kalan:** paltoda nişan alırken koltuk altında çok küçük bir parlama. Beş vücut tipine de bakıldı (hırka, gömlek, takım): omuzlar düzgün.

## Dev 57: bütün arabaların ayrıntılı içi (2026-12-25, dal `calisma/yeni-karakter`)

- **Ne:** Golf R, 911, CLA, XC90, Egea (taksi de), Corolla, Clio, 408, Punto, Hilux, Navigator, Proace, dolmuş. Her birinin direksiyonu, çalışan ibreleri, orta ekranı, vitesi ve kapısı kendi fotoğrafından; sarı maket el yerine karakterin elleri. Arka koltuk ve tavan hazır kabinden.
- **Araç:** `tools/arac/kabin` ortak parça takımı, tarif [ARAC-ICI.md](ARAC-ICI.md). Dosya başına ~0,6 MB, **yalnız bindiğin arabanınki iner**.
- **Cam:** `camKat` iki ağı üst üste binen camı tek parça örer (golf, p911, navi, xc90).
- **Bilinen eksik:** düz vitesli arabada gösterge yine P/R/D yazar (oyunun vitesi otomatik). 408'in göstergesi gerçeğindeki gibi simidin üstünde değil.
- **Geri dönüş:** `CAR_SPECS.<tip>.kokpit` silinirse o araba hazır kabine döner.

## Dev 58: Hastane ve Opet'te gündüz grafiği (ChatGPT/Codex, 2026-12-25, dal `calisma/gunduz-chatgpt`, sürüm `20261225j`)

- **Bölge:** `lib/gunduz.js`, merkez (-812, -2288), 384 m; kenarda 48 m'de eski görünüme geçer (`dayFactor`). Gece değişmez (`dyPower` gündüz ışığıyla çarpılır).
- **Neden ucuz:** gölge her karede hesaplanmaz. Yüklenirken bina, ağaç ve direkler tek resme çizilir (telefon 768, bilgisayar 1024 px); saat 9, 13, 17'nin gölgesi resmin kırmızı, yeşil, mavi kanalında, aradaki saat karışımdır. Zemin tek örnekle okur. "Yüksek" ayarda bu kapalı, gerçek gölge çalışır.
- **Doku:** tek 384 px resim (kırmızı asfalt, yeşil kesme taş, mavi çim); hangisinin okunacağını `surf` numarası seçer.
- **Gökyüzü:** eski bulut resmi yeniden renklenir ve **en son** çizilir, yalnız görünen gök pikseli boyanır. Camdaki gök yansıması bakış yönünden hesaplanır, ek çizim yok.
- **Temas gölgesi:** oyuncu ve arabanın altındaki leke güneşe göre uzar (`temasCiz`).
- **Genel hız:** sürerken (`drivingLOD`, düşük/orta ayar) uzak kademe erken başlar; 15 arabanın lamba gölgelendiricisi tek programda toplandı (`lmP`), yeni araba görününce takılmaz; ekran dışı uzak trafiğin yokuş hesabı atlanır; ilk kare giriş açılmadan çizilir.
- **Ölçüm** (`tools/arac/olc/gunduz.js pc|tel yeni|main`, aynı noktalar): telefon taklidi 60 (önce 59-60). Bilgisayar yüksek ayar Hastane 41-44 (önce 40-45), Opet gece 37 (önce 33). Şehir parçalarının hiçbiri değişmedi. Gerçek iPhone'da denenmedi.
- **Bütün haritaya yaymak için:** zemin, cam, gök ve ışık kuralları zaten genel, onları yalnız bölge maskesi tutuyor. Bölgeye özel olan üç şey var: gölge resmi (384 m), elle yazılmış kaldırımlar (`promenade`), hastane cephesi. Yol: gölge resmi oyuncuyla kayan bir pencere olsun ve ilerledikçe parça parça yeniden çizilsin; doku boyu ve kare başı maliyet aynı kalır. Önce ölçülecek: telefonda bir pencerenin çizim süresi (hızlı arabada ~2 sn'de yetişmeli).
- **Dikkat:** `lib/gunduz.js` `?v=` almadan çağrılıyor (`game.js` ve `lib/beykent.js`); yayından sonra değişirse ikisine de sürüm ekle.
- `Gunduz.cmd` yerelde eski/yeni kıyas düğmeleriyle açar (`?gunduz=1`, yalnız 127.0.0.1).

## Dev 59: harita turu ve büyük optimizasyon, nitro alevi (2026-12-25, dal `calisma/gunduz-chatgpt`, sürüm `20261225k`)

- **Nitro:** alev doğduğu karede bir de araba hızıyla ilerliyordu; 204 km/s'de egzozun 1,9 m içine giriyordu. Artık her karede borunun ucundan hesaplanır (`boruYer`). Sınav: `node tools/arac/olc/nitro.js`.
- **Gezerken donma (telefonda asıl dert):** yükleme ekranında yalnız görünen malzemeler hazırdı, geri kalanı yolda ilk görüldüğü karede derleniyordu (telefon profili 24 program, 60-700 ms). `derle()` oyun açılınca hepsini arkada, karede bir tane hazırlar. Sınav: `tools/arac/olc/derleme.js` (24 → 3).
- **Araba dokusu:** 2048'lik resim araba ilk göründüğünde açılıyordu; `resimAc` arka planda açar (Safari'de tarayıcının kendi ön açması).
- **Yüksek, ortam gölgesi:** şehir yalnız derinlik için ikinci kez çiziliyordu (karenin yarısı). Artık ilk çizimin derinliğinden okunur (`derinlikYon`). 1-2 piksellik kenarda yön güvenilmez, orası gölgesiz geçer; yoksa ince bordür boyunca kara nokta çıkar.
- **Zemin:** tünel ağzı olmayan parça piksel silen kodu taşımaz (`deliksiz`; `discard` varken kart arkada kalanı eleyemiyor), aniso 8 → 4 ve 2 (yan yana ayırt edilmiyor), leke dokusunda aniso yok.
- **Çizim sırası:** şehir parçaları yakından uzağa (`group.renderOrder`). Hepsinin merkezi (0,0,0) olduğu için kütüphane aynı uzaklıkta sanıyordu. Numaralar negatif kalmalı: arazi en son çizilir.
- **Saydam iki yüzlü malzeme** tek geçişte çizilir (`forceSinglePass`); her karede baştan aranan program 65 → 12.
- **Ölçüm (aynı yollar, sürerken; asıl site → yeni):** telefon profili Orta 160 km/s: 57-59 → 61 FPS, en uzun kare 684 → 74 ve 426 → 31 ms. Bilgisayar Orta, oyundaki gibi (otomatik ayar açık): E-5 Haramidere 45,5 → 49, Marmara Park 39 → 60. Yüksek, zorlama: 28-29 → 38.
- **Ders:** bu dizüstünde işlemci ve ekran kartı gücü paylaşıyor; kart dolunca işlemci hızı %196'dan %136'ya iniyor, aynı bakış 15 ile 34 ms arasında oynuyor. Ölçerken ChatGPT gibi uygulamalar kapalı olsun, eski ve yeniyi arka arkaya ölç, tek sayıya güvenme.
- **Açık:** (1) E-5 Haramidere (3270, -1180) bilgisayar Orta'da hâlâ 60'ın altında. (2) Zorlamalı taramada test sayfası üç kez çöktü, sebebi bulunamadı; eski sürümlerin canlı denetiminde de arada görülüyordu. (3) Gerçek iPhone'da denenmedi.
- **Araçlar** (`tools/arac/olc`): `tur.js` (haritada sürüş, `GERCEK=1` oyundaki koşul), `profil.js` (`UZUN=1` donan karelerde ne çalışmış), `ayrim.js` (bakışın yükü malzeme malzeme), `cizim.js`, `harita_tara.js`.

## Dev 60: tünellerin üstünü kapatan çimen, kabinde önü kapatan göğüs (2026-12-25, dal `calisma/gunduz-chatgpt`, sürüm `20261225l`)

- **Tüneller:** Dev 59'daki `deliksiz` zemin parçalarına yollardan önce soruyordu; o anda tünel listesi boş olduğu için bütün zemin "deliksiz" kaldı ve bütün tünellerin üstünü çimen örttü. Artık zemin malzemesi `holeBuild()`'den sonra seçilir (100 parçanın 7'si delik kodu taşır). Sınav: `node tools/gercek/tunel_ust.js` (`TELEFON=1`, `KALITE=yuksek`).
- **Kabin, yokuş:** `surucuPoz` kemikleri arazi için kaydırılmış eksende tek tek kuruyordu, yokuşta gövde arabaya göre 4 cm yatıyordu. Poz artık arabanın kendi ekseninde kurulur, kaydırma en sonda bütün gövdeden birden geri alınır (`g.matrixAutoUpdate` kapalı; `updateCamera` her karede açar).
- **Kabin, göğüs:** göz göğsün hemen üstünde olduğundan koyu üst kıyafet önü kapatıyordu. Kendi kabininde yalnız kollar ve belden aşağısı çizilir (`govsuz`, `rigLod` takar). Üst kıyafetin yalnız kolu kalır, paltonun eteği de çizilmez. İnince ve 3. şahısta gövde bütündür. Sınav: `node tools/arac/olc/kabin_yokus.js [araba]`.
- **Ölçüm:** bilgisayar Orta, oyundaki gibi: Marmara Park 60,7; E-5 Haramidere'nin ilk 22 saniyesi 46 (Dev 59'un sayıları tünel üstü kapalıyken alınmıştı, fark yok denecek kadar az). Gerçek iPhone'da denenmedi.

## Dev 61: kadın karakter, saçlar, sakal, yeni dikim ve yaka (2026-12-25, dal `calisma/kadin-karakter`, sürüm `20261225m`)

- **Kadın gövdesi:** kullanıcının Meshy modeli, erkekle aynı üretim hattı: `KISI=kadin` ortam değişkeniyle `yeni_govde` → `yeni_pisir` → `yeni_boya` → `yeni_kumas` + `yeni_dikim` → `yeni_paket` → `yeni_oturt`. Bel %11, kol ve bacak %6-10 inceltildi; Meshy'nin parmak arasına ördüğü perde kesildi; göz altı, kaş, dudak ve kirpik dokuda bakım gördü (kaşın iç ucunu 1,4 mm'den çok kaldırma, üzgün duruyor).
- **Önbellek:** `assets/chars` dosyaları `?v=CHR_V` ile çağrılır; dosya değişince `CHR_V`yi artır.
- **Bellek:** kadının dosyaları ilk kadın karakter gerektiğinde iner (`ykKadin`), her saç modeli ayrı dosya (400-580 KB), yalnız takılan iner. Oyunda kadın yoksa telefona hiç girmez. Ölçüler `YK_OLC`, gövde seçimi `ykB(o)`.
- **Saç (`yeni_sac.py`, `yeni_sac.sh`, `yeni_sac_doku.js`):** kafa derisinden çıkan şeritler başa, omuza ve sırta çarparak düşer; altı model (uzun, dalgalı, kâküllü, küt, at kuyruğu, topuz). Işık `ykSacK`'ta tele göre; koşarken uçlar savrulur (`stepSac`, karede bir vektör). Kapüşon ve yaka saçı `YK_ITME` kadar iter.
- **Sakal:** yedi seçenek (`SAKALLAR`, `YK_SK`). Bölge yüzün kendi ölçüsünden (`YK_SAKAL`), deride gölge + kabuk kıl (`ykSakal`). Kayıtta ve online paketinde `sb`.
- **Tişört ve kot baştan:** kalıp ayrıntılı gövdeden, daha az bolluk (göğüsten eteğe büzgü bolluktandı), kol kesimi yalnız koldan (gövdenin yanını kesince koltuk altı deliniyordu), etek ucu düz, uçta yön kıvrıma dönmez (koyu testere bandı). `ucDuz` kalktı.
- **Öteki kıyafetler (`yeni_oturt.py`):** kumaş kemikle değil **ten yüzeyine bağlanarak** taşınır (`bagli`); boşluk da orada verilir. Kol inince koltuk altında en yakın nokta kol mu gövde mi karışıyor, kumaş katlanıyordu. Yumuşatmada kaybolan hacim geri verilir.
- **Palto ve takım yakası (`yaka.py`):** eski parçalar atıldı. Yaka ceketin kendi kenarından doğar: V kenarından klapa, boyun kenarından devrik yaka, çentikte 4 mm bindirme.
- **Tuzak:** pişen kabartmada tek sıfır yön (burun deliği) parlamaya bulaşıp ekranı tümden karartıyor. Sınav: `node tools/karakter/yon_sina.js`; `yeni_boya` ve `yeni_oturt` artık temizler.
- **Sınavlar:** `yon_sina.js`, `menu_bak.js [tel]`, `tools/online/gorunum.js` (iki oyuncu birbirini doğru görüyor mu), `tools/atolye/kiyafet_sina.js` (iki cinsiyet), `tools/atolye/karakter_bak.js` (istenen görünümü istenen yönden çeker).
- **Eksik:** gerçek iPhone'da denenmedi; yayalar hâlâ eski hafif model; kadının yürüyüşü erkekle aynı klip.

## Dev 62: FPS donması, üç kamera, ölçülü silah tutuşu, kapüşon ve saç, simge (2026-12-25, sürüm `20261225n`)

- **FPS'te yumrukta ekran donması:** yavaşlık değil, her karede hataydı. `stepTek` `R.w` okuyor, birinci şahıs kolunun (`VMR.R`) `w`'si yoktu; kare çizilmeden kesiliyordu. Ders: `R` alan bir işleve yeni alan ekleyince `VMR.R`'yi de doldur. Sınav: `node tools/arac/olc/fps_giris.js pc|tel e|k` (adım adım en uzun kare, hata, yeni program).
- **İlk silahta 0,5 sn takılma:** kollar, üç silah ve namlu alevi `vmIsit` ile yükleme ekranının arkasında bir kez çizilir (karakter değişince yine). Yalnız derlemek yetmiyor: ekran kartı programı ilk gerçek çizimde hazırlıyor, üstelik kameranın arkasında kalan nesne hiç çizilmiyor. 441-586 ms → 29-35 ms.
- **Kamera:** `kam` 0 normal, 1 yakın, 2 birinci şahıs (`fps` eskisi gibi yalnız 2'de doğru). V ve telefondaki kamera düğmesi sırayla gezer. Yakın kamera yayada omuz üstü, arabada %15 daha yakın (`KAMY` yumuşak geçiş).
- **Silah tutuşu elle yazılmaz:** `tools/atolye/tutus_coz.js` silahın yüzeyinden uzaklık haritası çıkarır, elin gerçek deri köşelerini değene kadar kapatır, avcun yerini, parmakları ve başparmağı arar; `GUN_HOLD` onun çıktısıdır (`kad`: kadının küçük eli). Eskiden parmak uçları kabzadan 2-3 cm uzaktaydı, tetik parmağı havadaydı. `globalThis.__c = { sina: 1 }` oyundaki tutuşu milimetreyle ölçer. Silah modeli ya da el değişirse yeniden çöz.
- **Yumruk eli:** klipteki parmaklar yeni elde ortası açık simit gibi kalıyordu; `yumrukSik` parmakları avuca kapatır, başparmak `{ yumruk: 1 }` ile çözüldü. Uzun kollu kıyafette kolun kesik ucu görünmesin diye birinci şahısta pazu da çizilir.
- **Sınav dersi:** kamera artık üç kademeli, `toggleCam()` bir kez çağrılınca FPS açılmaz. Betiklerde `while (!g.fps) g.toggleCam()` kullan.
- **Birinci şahısta el/silah oranı:** kollar silaha göre %30 büyüktü (silah 0,68, kol 1,1). `vmArms` kolu silahın üçüncü şahıstaki oranına ölçekler.
- **Nişan duruşu:** gez gözün 7 cm sağında ve 3 cm altındaydı, dipçik omuzdan 9-14 cm öndeydi. `GUN_AIM.n` ölçülerek değişti: göz gezin tam arkasında, yanak dipçikte.
- **Kapüşon ve uzun saç:** `YK_ITME` saçı dışarı itiyor, saç kapüşonu delip göğüste kopuk tutam bırakıyordu. Hırkada uzun, dalgalı ve kâküllü saç kapüşonun içine girer (`uKap`: ağzın açıya göre yüksekliği ve yarıçapı `kiyafet.glb`'den ölçüldü, altı çizilmez). Palto, bomber ve takımda öndeki tutam yaka kıvrımında 24 mm öne alınır.
- **Simge:** `assets/ui/simge.png` (`node tools/simge/simge.js`), iPhone için `apple-touch-icon`. iPhone simgeyi eklerken kaydeder: eskiden eklenmiş kısayol silinip yeniden eklenmeli.
- **Test dersi:** aynı anda iki atölye penceresi ve tam oyun açılınca sayfa bellekten çöküyor. Atölye tek pencere olsun, tam oyun testleri sırayla.

## Dev 63: Lamborghini Aventador LP 700-4 (2026-12-27, sürüm `20261227a`)

- **Kasa GLB'siz, dört fotoğraftan yapıldı** (`tools/arac/aventador/`, tarif `OKU.md`): 80 kadar nokta dört fotoğrafta işaretlendi, `cam.py` dört kameranın yerini ve noktaların gerçek yerini birlikte çözdü, `kasa.py` kafesi bu noktalardan kurar, `yap.py` bölüp yumuşatır ve oyun dosyasını yazar (~6 sn). Foto modu çözülen kameraya konunca oyun görüntüsü fotoğrafla yan yana karşılaştırılabiliyor.
- **Parça numarası dosyada (`kp`):** normalin boş 4. baytı kapı, kaput, tampon ve ayna numarasını taşır. `partify` kutuyla kesmek yerine bunu kullanır; parça derz çizgisinden ayrılır. Numara yazılmamış eski arabalar eskisi gibi çalışır.
- **Makas kapı:** `CAR_SPECS.makas: [y, z]` menteşe. `boardAt` elin hedefini de yukarı taşır. **Fabrika boyası:** `bo: 2` arabayı mat doğurur, sanayide ücretsiz "fabrika" seçeneği olur.
- **Hız:** 241 km/sa, isteyerek M3'ten hızlı. Tek istisna bu araba, `tools/surus/dene.mjs` bunu bilir.
- **Ölçüm (yazılım çizimi, telefon profili, 20 araba):** M3 334,9 ms ve 713 bin üçgen, Aventador 341,0 ms ve 618 bin üçgen, bellek 101 / 103 MB. İki oyunculu oda sınavı geçti (`tools/arac/olc/online.js`; bulutta `CHROME=/yol/chrome`).
- **Dersler:** (1) Malzeme sınırı kendiliğinden kırık çizgi olmasın, kırıklar elle verilsin (`KESKIN`), yoksa kenar dalgalanır. (2) Çamurluk ağzını gerçek çembere oturt, elle nokta koyma. (3) Derz dokusunun yönünü üçgenin parça adından al. (4) Kapı camının çerçevesi ve kolu da kapının parçasıdır; açınca havada kalır. (5) Lamba çizimi yüzün 4 mm içinde kalsın, taşarsa üst saca beyaz leke düşer. (6) Alçak kasada hazır kabin sacdan taşar: `icO`. (7) `lamba` alanı `doku`'dan önce yazılmalı, `lamba.mjs` öyle arıyor. (8) Boya içeriden görünmez (tek yüzlü): cam altı ile kapı döşemesi arasından çimen görünüyordu, `detay.py` cam çevresine içe bakan fitil ve koltuk arkasına duvar koyar. (9) Yazılım çiziminde oda sınavının beklemeleri kısa kalıyor, `CHROME` verilince uzar.
- **Eksik:** gerçek telefonda ve gerçek ekran kartında denenmedi. **Geri dönüş:** `CAR_SPECS.aventador` ve `GAL_LIST` satırını kaldırmak arabayı oyundan çıkarır.

## Dev 64: Mazda RX-7 FD (2026-12-27, sürüm `20261227c`)

- **Kasa dört parçaya bölünerek yapıldı** (`tools/arac/rx7/`, sözleşme `OKU.md`): ana dal kameraları ve sınır noktalarını (`iskelet.py`) çözer, üst, kapı, ön ve arka ayrı dosyalarda aynı anda çizilir, `kasa.py` birleştirip çift, ters ve açık kenarı sınar, `kur.py oyun` oyun dosyasını yazar. Burun, ötekilerden farklı bir (gümüş) arabanın fotoğrafına göre.
- **Ek yerleri (`dikis.py`):** yumuşak bölme ek yerini yüzey içinde kıvırıyor, kapı açılınca kenar testere çıkıyordu. Ek yeri kendi düzgün eğrisine kaydırılır. Yuvarlak kalacak kenarlar `DUZ` listesinde.
- **Yeni alanlar:** `kapi.dip` (kapı sacının alt kenarı `[z, y]`, hazır döşeme yuvarlak köşeden taşmasın), dosyada ön plaka yeri `null` ise önde plaka çizilmez. RX-7 iki kişiliktir.
- **Hız:** 0-100 2,68 sn, son hız 194 (M3 2,18 ve 205), `tools/surus/dene.mjs`.
- **Dersler:** (1) `CAR_SPECS.kemer` yazılmazsa hazır davlumbaz (yarıçap 0,45) alçak çamurluktan dışarı taşar, siyah hilal görünür. (2) `siluet.py` pürüzsüz ağın siluetini fotoğrafa çizer; kafesi çizmekten daha doğru gösterir. (3) Lamba kutusu (`lamba.on`, `boy`) ile doku aynı anda değişmeli. (4) `paketle.js` bulutta yetişmiyordu: şehir her karede bir parça sıkışıyor, yazılım çizimi 2 FPS. Artık çizmeden bekler, bulutta 98 saniye.
- **Eksik:** gerçek telefon ve gerçek ekran kartında denenmedi, FPS ölçülmedi. F fotoğrafına göre karşı ön çamurluk 8-12 cm içeride duruyor; kaput ve çamurluk kullanıcı isteğiyle bırakıldı. **Geri dönüş:** `CAR_SPECS.rx7` ve `GAL_LIST` satırını kaldırmak arabayı oyundan çıkarır.

## Dev 65: gündüz ışığı, şekle göre gölge, duvar, ağaç ve hız (2026-12-27, sürüm `20261227f`)

- **Parçalar ve bağlantı yerleri:** [GRAFIK-PARCALAR.md](GRAFIK-PARCALAR.md). Gündüz ve gölge `lib/gunduz.js`, duvar `lib/cephe.js` + `assets/cephe`, ağaç ve çit `lib/yesil.js` + `assets/yesil`, hız `lib/hiz.js`. Her parça adresten kapanır: `?kapat=cephe,yesil,hiz,gunduz` (tek tek: `deniz, zemin, duman, doku, gizle`).
- **Gölge:** bina, ağaç, lamba, araba ve insan gölgesi her kalitede şekle göre düşer, Ayarlar > Gölgeler kapatır. Perlavista çatısının, oyun parkının, tabela ve bankların Yüksek dışında gölgesi yok.
- **Mat boya:** gece duvarlarla aynı oranda kısılır (`lib/beykent.js`, `BOYA_TUR`), renksiz bir kısma; mavimsi kısma mat beyazı maviye çeviriyordu.
- **İşin başına göre (bulut, yalnız çizim ve üçgen, araba ve yaya oynaması içinde):** telefon Orta 7 bakış çizim %-11 ile %+3, üçgen %-27 ile %-50. Bilgisayar Orta 5 bakış çizim %-1 ile %-15, üçgen %-27 ile %-56. Yüksek 3 bakış çizim %-13 ile %-17, üçgen %-32 ile %-58. Doku telefonda +3 MB, bilgisayarda +12 ile +35 MB. Zemin ve duvarlarda piksel başına ek doku okuması var, bedeli çizim sayısında görünmez.
- **Dersler:** (1) Arazinin köşe rengi Düşük'te yok, zemin gölgelendiricisi orada bağlanmayıp zemini yok etti: her değişiklikte `tools/arac/olc/golgelendirici.js` üç kalitede. (2) Bulutta yakın bina ayrıntısı yavaş kurulur, önce ve sonra sayıları %15 oynar: `bakis.js` sahne oturana dek çizimi durdurur. (3) `tools/online/durum.js` bulutta 5 FPS'te savrulma, selede oturma, araba çalma ve fren lambası maddelerini BOZUK gösterir; çizim çağrıları boşa alınınca (14 FPS ve üstü) hepsi temiz. (4) `zShot` kendi kamerasıyla çizer, `?kapat=gizle` ile çalıştır.
- **Eksik:** gerçek telefon, gerçek ekran kartında FPS, yaprakların telefonda üst üste çizim yükü ve ekran kartı kaybından dönüş denenmedi. İki cadde ağacının gövdesi yolun kenarına değiyor (3164,-1234 ve -1930,-3414). **Geri dönüş:** ilgili parçayı `?kapat=` ile sına, kalıcı olarak game.js'teki `acik(...)` çağrısını kapat.

## Dev 66: yokuşta silahın namlusu (2026-12-27, dal `claude/project-thread-0tgebe`)

- **Hata:** üçüncü şahısta nişandayken sağa sola dönünce namlu kalkıp iniyordu. %12,6 yokuşta 14,3° oynuyordu, düz yolda 0°.
- **Neden:** fizik düz, araziyi gölgelendirici köşe köşe ekler. Uzun silahın ucu ile dipçiği farklı yükseklikte araziye denk gelir, silah yokuş kadar eğilir. Kısa parçalarda göze batmaz.
- **Çözüm:** `namluTers` bakılan yöndeki eğimi ölçer, `aimPose` göğüs, baş ve silahı o kadar ters açar. Eller silaha IK ile bağlı olduğu için birlikte gider. Arkadaşın karakteri de aynı işlevden geçer, ağ mesajı değişmedi.
- **Ölçüm:** nişanda üç silahta da 0° (bilgisayar, telefon profili, karşı ekran). Silah aşağıda tutulup yürürken %10 yokuşta 8,3° → 1,7°. Mermi artıya gider (en çok 0,5 piksel), birinci şahıs aynı. Sınav: `node tools/online/namlu.js` (oda açıkken).
- **Ders:** yokuşta eğik duran uzun parçayı düz yolda arama; `terrH` eklenmiş yüksekliği ölç.
- **Eksik:** gerçek telefonda denenmedi. Tabancada kol tam açık: %10 yokuş aşağıda sağ el en çok 0,6 cm daha geride kalır. **Geri dönüş:** `namluTers` 0 döndürsün.

## Dev 67: takılma ve bellek (2026-12-27, dal `claude/project-thread-j6psdx`)

- **Dokular (`lib/hiz.js`, `dokuAc`, `sirayaKoy`):** araba ve karakter resimleri tek karede karta gidip oyunu donduruyordu. Artık işçide açılır, 1 MB'lık şeritlerle, karede bir şerit yüklenir. Karttaki sonuç eskisiyle bire bir aynı.
- **Küçük harita (`mmZemin`, `lib/harita.js` `arkada`):** arka kare ayrı iş parçacığında çizilir, oyun yalnız kopyalar. İşçi açılamazsa eski yol sürer.
- **Tabelalar:** yazı ölçümü azaltıldı (`sigdir`), yakındaki tabelalar sırayla önceden hazırlanır (`stepTuval`), `updateSigns` karede en çok 2 ms çalışır.
- **Bellek:** şehir kurulunca yol ağı (`RN`) bırakılır, `hGrid`, `colGrid`, `roadGrid` sıkıştırılır. Test betikleri `RN` okur: `?peerhost` ve `?debug` varken kalır, `?yol=0` bırakır, `?yol=1` her durumda tutar.
- **Çöp toplama:** yüklemeden kalan ~90 MB oyunun ortasında toplanıyordu. `start()` içinde `warmUp` öncesi dokunulmayan büyük bir dizi istenir, Chrome toplamayı yükleme ekranında yapar (yalnız bilgisayarda).
- **Otomatik çözünürlük (`dynQual`):** iki adım netlik düşürmek 2 FPS kazandırmadıysa ve kare hızı 50'nin üstündeyse netlik geri gelir, bir dakika denenmez.
- **Zemin sırası (`ustten`):** zemin üstten alta çizilir, örtülen katman boyanmaz. Bulutta sokakta zeminin boyanan pikseli yaklaşık yarıya indi, GeForce 840M'de ölçülebilir kazanç çıkmadı; kullanıcı kalmasını istedi. `?kapat=sira` kapatır.
- **Ölçüm (bulut, kart süresi yok, sürüş):** 16 ms'yi geçen kare bilgisayar Orta'da 14 → 2 (son 25 sn'lik sürüş), telefon Orta'da 7 → 0. JS belleği telefon görünümünde 194 → 141 MB.
- **Ders:** `getImageData` ile çizimi zorlamak bulutta bedava görünüyordu, gerçek bilgisayarda parça başına 11-42 ms sürdü. Tuval ve doku yükleme bedelini bulutta ölçme.
- **Eksik:** gerçek telefonda denenmedi. Chrome'un kendi çöp toplaması seyrek de olsa tek kareyi uzatabilir. **Geri dönüş:** `?kapat=hiz` ve `?kapat=sira`; kalanı için bu dalın commit'leri tek tek geri alınabilir.

## Dev 68: yaya aklı, Recast yol bulma (2026-12-28, sürüm `20261228a`, dal `claude/project-thread-qkk32e`)

- **Ne değişti (`lib/yaya.js`, `stepPeds`):** yaya artık 35-110 m ötede bir kaldırım noktası seçer ve oraya gerçek yol bularak yürür: kaldırımdan gider, binanın çevresinden dolanır, yolu zebradan ya da dik keser, araba geliyorsa kenarda bekler, önündeki yayanın ve oyuncunun yanından geçer. Kaçarken duvara sürtmez, açık yöne koşar. Kavgada araya duvar girince çevresinden dolanır.
- **Nasıl:** Recast/Detour ayrı işçide (`lib/recast/isci.js`, kaynağı `tools/yaya/isci.js`, üretimi `node tools/yaya/kur.mjs`). Oyun yalnız gereken 48 m'lik karonun duvarlarını, binalarını ve yollarını yollar (karede en çok bir karo). `addSeg` / `delSeg` ilgili karoyu eskitir. Harita dosyası üretilmez, elle güncellenecek bir şey yok.
- **Alan maliyeti:** kaldırım 1, zebra 1,1, boş zemin 1,6, ara geçiş şeridi 4 (zebrasız yolda ~20 m'de bir, yalnız hesapta), araç yolu 30, E-5 90. Kaçarken yol serbest.
- **Online:** yalnız odayı kuran hesaplar, mesajlar değişmedi. **Geri dönüş:** `?kapat=yaya` eski düz yürüyüş; işçi açılamazsa kendiliğinden ona düşer.
- **Ölçüm (`node tools/yaya/olc.js - perla,cadde 60`, eski kod için `-` yerine git ref; bulut, 60 sn, ~12-15 yaya):** ani dönüş/dk Perla 4 → 0,5, cadde 1,6 → 0,4, Sezen 2,7 → 1,0; duvara değen kare %4,6 → 0,9, %2,5 → 0,3, %1,8 → 0,2; yolda boylamasına/çapraz yürüme %1,4 → 0,5, %0,2 → 0, %13,4 → 0,5; panikte takılı %21,5 → 1,9, %1,3 → 0, %5,9 → 0. Telefon taklidinde yaya işi kare başına 0,030 → 0,046 ms, karo hazırlama en çok 0,9 ms, işçi belleği 6 MB, indirme ~180 KB (sıkıştırılmış).
- **Karakter ağları (`tools/karakter/sirala.mjs`, meshoptimizer):** üçgenler kartın önbelleğine göre sıralandı; üçgen başına köşe işi yaya gövdesinde 1,49 → 0,71 (16'lık önbellek modeliyle hesap, kart süresi değil). Üçgenler ve köşeler birebir aynı, betik bunu sınar. Yeni karakter dosyası üretilince en son bu çalışır.
- **Tuzaklar:** recast-navigation 0.44'te `buildPolyMeshDetail` düz dünyada bellek dışına taşıyor: kullanılmıyor. Paketin wasm'ı 64 MB ile açılıyor, `kur.mjs` 6 MB'a indirir. Yol yalnız "pahalı" olunca yaya onu 45 m çapraz kesiyordu: dik geçiş şeritleri bunun için.
- **Gerçek bilgisayar (GeForce 840M, Orta, 1366x768, görünmez Chrome, iki tur, eski → yeni FPS):** cadde 60/59,8 → 59/60, Perla 59,6/59,4 → 58,3/59,7, Marmara Park 60/60 → 58,6/58,8. Marmara'da 12 sn'de 34 ms'yi geçen kare 0/0 → 7/3, sebebi bulunmadı: karo hazırlama 0,2 ms, kurulan yaya sayısı aynı. Hedefi oyuncunun 100 m yakınına sınırlamak denendi, yayalar beklemeye ve yola taşmaya başladı, geri alındı.
- **Bilinen:** trafik yayaya Dev 75'ten beri yavaşlar. Park etmiş araba ağda yok, yanından dolanılır. Gerçek telefonda denenmedi.

## Dev 69: Jolt Physics denendi, geri alındı (2026-12-28)

- M3'ün motoru, vitesi, yayları ve lastikleri bir sürümlüğüne (`20261228b`, yalnız test sitesi, commit `4c47c48`) Jolt'a geçti. Kullanıcı bizim sürüşü daha iyi buldu, kod ve dosyalar silindi. FPS farkı yoktu (GeForce 840M: ~59,8 / ~59,8), telefona 0,88 MB ek indirme getiriyordu. Yeniden denenecekse o commit'teki `lib/jolt.js` ve tuzak notları oradan alınır.

## Dev 70: M3'te arkadan çekiş (2026-12-28, sürüm `20261228c`; `20261228d`'de araç/yaya kamerası eklendi: `kamArac`)

- **Ne değişti (`lib/surus.js`):** motorun itişi lastiğin tuttuğunu aşınca arka tekerler yoldan hızlı döner (`c.bos`, m/s, kesici sınırlar): devir fırlar, duman çıkar, tekerler gözle görülür döner. O sırada direksiyon kırıksa kıç açar (var olan drift hesabı, `c.sl` boşa dönmeyle beslenir), gaz ya da direksiyon bırakılınca toplar. Viraj da tutuş yer: aynı gaz virajda daha kolay döndürür.
- **Hangi araba:** yalnız `SURUS.m3.arka`. Öteki arabaların hesabı aynı.
- **Sayılar (`node tools/surus/dene.mjs`, 30 ve 60 FPS):** düz kalkışta en çok 7,5 m/s boşa dönme, 1,3 sn'de tutunur, 0-100 2,2 sn (değişmedi). Kalkıp tam gaz dönünce kıç 22° açar ve toplar; gazı bırakınca 0,4 sn. Yarım gazda dönmez. Stage 3 düz kalkışta 15,7 m/s; 50 km/sa'ten tam gaz virajda 22°.
- **Gerçek bilgisayar (GeForce 840M, Orta, 1366x768, görünmez Chrome, 30 sn sürekli tam gaz kalkış ve viraj, birer tur):** çekiş kapalı 59,0 FPS, 25 ms'yi geçen kare 31; açık 59,3 FPS, 21; 50 ms'yi geçen yok.
- **Ses:** gazla kıç açması sessiz (`c.kdG`); kullanıcı daha önce lastik sesini istemedi. El freniyle drift eskisi gibi.
- **Geri dönüş:** `?kapat=cekis`. **Eksik:** gerçek telefon; arkadaşın ekranında duman görünür ama tekerin fazla dönüşü görünmez.

## Dev 71: Yazısız, simgeli telefon düğmeleri ve kamera geçişi (2026-12-28)

- **Kamera:** oyuna yakın kamerayla girilir. Araca (ya da yolcu koltuğuna) binince normal, inince yakın kamera (`kamArac`, `updateCamera` içinden). V / göz düğmesiyle seçilen kamera bir sonraki biniş ya da inişe kadar kalır. Bilgisayarda da aynı.
- **Düğmeler:** `#touch .tus` (index.html), yer `--r` sağdan, `--b` alttan. Joystick kauçuk başlıklı, gaz ve fren metal pedal. Basınca yalnız içteki resim oynar, dokunma alanı değişmez. Resimler SVG ve CSS; yalnız silah resimleri dosya (`assets/ui/silah1..3.webp`, toplam 11 KB, oyundaki modellerden: `tools/silah/tus_resmi.js`).
- **Simgeler:** `lib/tus.js` (`TUS`, `tusCiz`). Material Design Icons (Apache 2.0) ve Phosphor (MIT).
- **Duruma göre:** `tusGuncel` ipucuyla birlikte 80 ms'de bir bakar, simge değişmediyse sayfaya dokunmaz. Sarı düğme (`tIs`) yalnız yapılacak iş varken çıkar: `PLACES` kaydındaki `ik`, işletmede `IS_IK`. Yeni yer eklerken `ik` yaz, yazılmazsa el simgesi çıkar.
- Araba düğmesi (`tCar`) artık yalnız biner ve iner. Eskiden benzinlikte aynı düğme yakıt menüsünü açtığı için telefonda pompanın yanında inilemiyordu.
- Dükkân ve ev içindeyken `nearestCar` boş döner (iç mekân yolun üstünde kurulu, alttaki arabaya binilebiliyordu).
- **Sınav:** `node tools/tus_sina.js [klasör]`: 844x390, 667x331 ve dikey 390x750'de düğmeler üst üste binmiyor, yazı yok, parmakla basma çalışıyor. Chrome'da telefon taklidi; gerçek iPhone ve Android'de denenmedi, telefonda FPS ölçülmedi.

## Dev 72: silah artıya bakar, birinci şahısta gölge yürür (2026-12-28, dal `claude/project-thread-i67sra`)

- **Silah yukarı bakıyordu (üçüncü şahıs):** namlu `me.pitch` eğimindeydi, kamera ise omzun üstünden bakıp daha aşağıya dönüyor (`updateCamera`, `lookAt`). Fark normal kamerada 6,3°, yakın kamerada 9,4°, üç silahta da. `me.nisP`: kameranın baktığı çizgide 25 m ileri nokta; `gunDraw` ve ağdaki `p` bunu kullanır. Şimdi fark 1,2° ve altı.
- **Birinci şahıs:** nişan alınca gez, göz ve artı zaten aynı çizgideydi (0°), değişmedi. Nişan almazken silah gözün 4 cm altındaydı ve namlu ucu ufka değiyordu; 3 cm indirildi, namlu 2,9° aşağı eğildi (`VM` yeri, `view.rotation`).
- **Gölge donuktu:** birinci şahısta `mesh.visible` kapalı, `stepRigs` görünmeyeni atlıyordu: gölge hep son duruşta kalıyordu. `golgeBen()` iken iskelet canlı kalır. Yüksek ayarda gölge haritası da görünmeyeni çizmediği için gölge hiç yoktu: `shadowMap.render` sırasında gövde bir an açılır, ekrana çizilmez.
- **Ders:** `shadowMap.render` içinde `this` kullanıyor; sararken `apply(S, a)` gerekir, yoksa yalnız Yüksek ayarda her kare hata verir. Gölge değişikliğini iki ayarda da dene.
- **Sınav:** `node tools/atolye/de.js -f tools/atolye/golge_sina.js` (atölye `--gizli` açıkken); eski kodda altı hata verir.
- **Eksik:** gerçek telefon ve gerçek ekran kartı denenmedi. Orta ve Düşük'te gölgede silahın kendisi yok, yalnız kolların duruşu var (eskisi gibi). **Geri dönüş:** `me.nisP` yerine `me.pitch`, `golgeBen` false.

## Dev 73: Görev kuralları ve taksi durağı (2026-12-28)

- **Görevde ışınlanma yok:** harita, garaj ve işletme ışınlanmalarının hepsi `isinlan` işlevinden geçer, `JOB` varken orada durur ("Görevdesin, ışınlanamazsın"). Haritadaki Işınlan düğmesi o sırada kapalı. Eskiden "Görev noktası"na ışınlanınca paket anında bonuslu teslim oluyordu.
- **Görev iptali:** işte kullanılan araç patlar ya da batarsa, ya da oyuncu ölürse iş biter (`stepJob` her karede bakar, `jobEnd(false, sebep)`). Kasadaki yatmamış para yanar. Sağlam şirket aracı kaldırılır, enkaz yerinde kalır.
- **İşi bırakma:** haritada "Görev noktası" seçilince düğme "İşi bırak" olur. Işınlanma kapanınca şubeye dönmeden bırakmanın başka yolu kalmıyordu.
- **Taksi durağı:** Marmara Park meydanı, `LM.taksi`, iş türü `JOBK.taksi`. Yolcu kaldırımda bekler, araba 8 m içinde durunca arka kapıya yürüyüp biner (`taksiAdim`, `stepYolcu`), varınca iner. Kendi garaj arabanla ücretin tamamı, durağın Egea'sıyla %60'ı senin (`pay`). Çalıntı araba sayılmaz. Vardiya 2, 4 ya da 8 yolcu, para durağa dönünce %10 bonusla yatar.
- **Durağın yeri:** sarı kulübe E-5 yan yolunun üstünde duruyordu, iki taksi Bauhaus tabelasının direğine giriyordu. Kulübe çime alındı, o iki taksi kalktı.
- **Bilinen:** yolcu yalnız taksicinin ekranında görünür, ağ mesajı yok. Bekleyen yolcuya araba çarpmaz, içinden geçer. İki kişilik arabada yolcu öne oturur.
- **Sınav:** `node tools/is_sina.js kural` ve `taksi` (~1 dk, yan yana çalışabilir), telefon taklidi `--tel`. Gerçek telefonda ve iki oyuncuyla denenmedi.

## Dev 74: Kuran düşünce oda sıradaki oyuncuya geçer (2026-12-28)

- **Neden:** oda, kuranın cihazında çalışır. Kuran çıkınca herkes tek başına kalıyordu; kuran habersiz kaybolursa ya da başka sekmeye/uygulamaya geçerse ötekiler donmuş bir odada bekliyordu.
- **Ne değişti (`lib/oda.js`, oyun tarafı `net` içinde `karsila`, `ayril`, `katildi`, `devraldi`, `tekKal`):** kurandan 5 sn ses gelmezse katılanlar önce 3 sn eski kuranı arar, bulamazsa sıradaki (odaya giriş sırası) odayı devralır, ötekiler ona bağlanır. O da yoksa 5 sn sonra bir sonraki dener. Kuran menüden çıkar ya da sayfayı kapatırsa `bye` gider ve beklenmez.
- **Adres:** `KOD`, devirden sonra `KOD-1`, `KOD-2`. Bir adresi sinyal sunucusu tek kişiye verdiği için iki kişi birden devralamaz. Devralan ilk adresi (`KOD`) de almaya çalışır (`kapiAc`); yeni gelen dördünü birlikte arar, davet linki çalışmaya devam eder.
- **İki oda kalmasın:** uyuyan ya da birini habersiz yitiren kuran sonraki adreslere bakar (`halef`), orada oda varsa yanındakileri de alıp (`tasi`) katılan olarak girer. Arka plandaki sayfa (oyun döngüsü durmuş, `uyur`) geri bağlananı `yok` diye çevirir ve oda devralmaz.
- **Kalanlar:** oyuncu numarası değişmez (`metadata.pid`), araba, yolcu koltuğu, arsa ve can olduğu gibi kalır. Trafik devralanın cihazında yeniden doğar. Dönen eski kuranın arabası yeni odada yoksa arabadan iner.
- **Sınav:** `node tools/online/devir.js [senaryo,...]` (oyunsuz, 9 senaryo, ~1 dk), `node tools/online/devir_oyun.js` (tam oyun, üç oyuncu, bulutta ~3 dk). **Kural:** `lib/oda.js` ya da `net`e dokununca ikisi de çalışır.
- **Ölçüm (yerel sinyal sunucusu, aynı bilgisayar):** habersiz kaybolmada oda ~8,5 sn'de, haberli çıkışta 1 sn'den kısa sürede devam etti. Gerçek internette ve iki gerçek cihazda ölçülmedi.
- **Bilinen:** odayı eski sürümle açan katılan devredemez, eskisi gibi tek başına kalır. Kuranın telefonu yeni uyuduysa sinyal sunucusu ilk adresi bir süre daha onda sayar; yeni gelen o arada `KOD-1`'den girer.

## Dev 75: Trafik insana kademeli frenle durur (2026-12-28)

- **Sorun:** trafik yayaları hiç görmüyordu, içlerinden geçiyordu. Oyuncu önüne çıkınca da hep 9 m/s² ile, bir anda duruyordu (25 m öndeyken bile, frene 1,1 sn geç başlayıp).
- **Ne değişti (`lib/trafik.js`, `stepTraffic`, `yolInsanlari`):** araba 45 m öndeki oyuncuyu, arkadaşı ve yayayı görür; asfaltta kendi şeridine doğru yürüyene de o girmeden yavaşlar. Fren, 2 m boşluk bırakıp durduracak kadardır: yer varsa 2,2 m/s², sıkışıkta 5,5, yalnız başka türlü çarpacaksa 9. Köprünün üstündeki insan alttaki arabayı durdurmaz.
- **Ölçüm (`node tools/trafik/olc.js 307d788` ve `-`, gerçek oyun kodu, 36 km/sa, eski → yeni):** 25 m önde beliren oyuncu: en sert fren 9 → 2,4 m/s². 12 m: 9 → 5,5. 7 m: 9 → 9 (yer yok, iki halde de ucu ucuna). Karşıya geçen yaya 20 m önde: eskiden 36 km/sa ile içinden geçiyordu, şimdi 3,1 sn'de durup 2 m kala bekliyor; 30 m önde: 10 km/sa'e kadar yavaşlayıp o geçince hızlanıyor.
- **Kalabalık (`node tools/trafik/akis.js cadde 90`, eski hali `EKSORGU='&kapat=yayafren'`):** ortalama hız 9,90 → 9,86 m/s, hesap kare başına 0,036 → 0,051 ms (bulut bilgisayarı).
- **Sınav:** `node tools/trafik/dene.mjs` (~1 sn, oyunsuz, 20 ve 60 FPS).
- **Tuzak:** arabanın gövdesi yoldaki noktasının v/6 m gerisinden gelir (`tPos`, `c.tx2`): mesafe o noktadan ölçülmezse araba durduktan sonra 1,7 m daha kayıyor.
- **Eksik:** araba arabaya hâlâ eskisi gibi sert fren yapar (takip mesafesi trafik Faz 2 işi). Zebrada kaldırımda bekleyene yol vermez, yalnız yola inene. Dönüşten hemen sonraki yayayı ancak dönünce görür. **Geri dönüş:** `?kapat=yayafren`. Yalnız odayı kuran hesaplar, ağ mesajları değişmedi.

## Dev 76: Harita görünüşlü telefon düğmeleri ve parmağın altında çıkan çubuk (2026-12-28)

İstek: Dev 71 simgeleri beğenilmedi; harita ekranının kalitesinde olsun. Yürürken çubuk parmağın değdiği yerde çıksın, arabada sabit kalsın.

- **Görünüş (`index.html`, `#touch .tus`):** kabartmalı kauçuk ve metal kalktı. Hep duran tuş koyu cam ve açık çizgi, işe yarayan tuş renkli daire ve koyu çizgi (`.renk`, renk `--r2`). `tIs` rengini `lib/tus.js` içindeki `RENK` verir, haritanın `HRENK` renkleriyle aynıdır. Basılan ya da açık tuş sarı olur. Pedallar aynı düz stilde.
- **Simgeler (`lib/tus.js`):** 256'lık ızgara, iki katman: `.a` açık dolgu, üstünde çizgi. Kaynak Phosphor duotone (MIT). Kapı, inme, ters araba, drift, maske, NOS, farlar, korna, mermi, şarjörler, tabanca, buzdolabı ve zıplama elde çizildi (`.c` çizgi, kalınlık 16; küçültülen grupta `stroke-width` büyütülür ki çizgi incelmesin).
- **Çubuk (`setupTouch`):** yayayken `#lookzone` içinde solda %42, üstten %35'in altına değen ilk parmak `#stick`i oraya koyar; bırakınca kaybolur. Kalan her yer kamera. Arabada (`#touch.arac`) çubuk eski yerinde durur.
- **Bulunan hatalar:** binerken çubuk basılıysa yürüme yönü direksiyona geçiyordu; şimdi binince ve inince `cubukBirak`. Parmak menü açıkken kalkarsa çubuk takılı kalmasın diye `lostpointercapture` da dinlenir.
- **Sınav:** `node tools/tus_sina.js` (~75 sn) çubuğun yeri, yürüme, ikinci parmakla kamera, menü sonrası ve biniş için genişledi. Gerçek telefonda denenmedi.

### Dev 72-76 birlikte, gerçek bilgisayarda (2026-12-28, sürüm `20261228i`, dal `claude/project-thread-xvutlc`)

- **FPS (GeForce 840M, Orta, 1366x768, görünmez Chrome, `307d788` ile dönüşümlü ikişer tur, 14'er sn):** yürüyüş eski 55,9 ve 56,4, yeni 55,9 ve 55,9; M3 ile sürüş eski 57,0 ve 57,1, yeni 56,9 ve 57,2. 50 ms'yi geçen kare yok. Tek yerde ölçüldü.
- **Oda devretme, gerçek PeerJS sunucusuyla (aynı bilgisayarda iki sayfa):** kuran donunca öteki 9,7 sn'de devraldı, dönen kuran 3,8 sn'de aynı odadaydı. İki ayrı cihaz ve gerçek telefon denenmedi.

## Dev 77: üçüncü şahısta şarjör değişimi, birinci şahısta ateş nişan açmaz (2026-12-28, dal `claude/project-thread-i67sra`)

- **Birinci şahısta ateş:** telefonun ateş düğmesi nişanı da açıyordu (`gun.dok`). Artık açmaz, nişan yalnız kendi düğmesinde. Üçüncü şahıs aynı: ateş nişan açar (AWP hariç).
- **Şarjör değişimi:** üçüncü şahısta hiç yoktu. `relAnim` birinci şahıstaki kareleri (`RELK`, ortak okuma `relKare`) karakterin silahına uygular: silah göğse kalkar ve yatar, sol el şarjörü çıkarır, belden yenisini alıp takar, sürgü kapanır. Süre silahın kendi değişim süresi.
- **Online:** durum paketinde `rl: 1` (yalnız değişim sürerken); karşı taraf süreyi kendisi sayar. Eski sürümdeki arkadaş görmez, oyunu bozulmaz.
- **Ders:** `o.target` paketlerin üst üste yazılmış hali. Pakete isteğe bağlı alan ekleyince `stDefaults`'a da yaz, yoksa ilk gelen değer sonsuza kadar kalır (`rl` öyle takılmıştı, `sarjor.js` yakaladı).
- **Sınav:** `tools/atolye/sarjor_sina.js` (atölye), `node tools/online/sarjor.js` (oda açıkken, iki yön ve telefonun birinci şahıs ateşi).
- **Eksik:** gerçek telefon ve iki ayrı cihaz denenmedi; arkadaşın şarjör sesi yok. **Geri dönüş:** `gunDraw`'a `rel` verme; ateş için koşulu `(gun.dok || !fps)` yap.

## Dev 78: bilgisayar da şehri bölge bölge açar (2026-12-29, dal `claude/project-thread-usaelg`)

- **Önce:** bilgisayar 1120 karenin (250 m) hepsini açılışta kurup bellekte tutuyordu. Kameranın dışını çizmeme (`gizle`) zaten vardı, değişmedi.
- **Şimdi:** telefondaki hazır şehir (Dev 31, `PKT`) bilgisayarda da açık. Kareler görüşün 450 m ötesinde önden açılır, 800 m ötesinde silinir (telefonda 220 ve 480). Telefondan farkı: şehrin kalanı oyun sırasında arkadan inmez (`pktIndir` yalnız telefonda), inen kareler yine depoda kalır.
- **Paket:** sade şehir (`RN_LITE`: telefon, bilgisayarda Düşük ve 4 ya da daha az çekirdekli Orta) `assets/sehir`; bayt bayt aynı olduğu ölçüldü. Ayrıntılı şehir (Yüksek, çok çekirdekli Orta) `assets/sehir/tam`, 33,7 MB. `paketle.js` ikisini birlikte yazar (~95 sn).
- **Tuzak:** paket sürüme bağlı. Yerel sunucuda (atölye, sınavlar) bilgisayar paketi kullanmaz, kod değişince şehir hemen değişir; `?bolge=1` açar. `?kapat=bolge` her yerde eski yola döner.
- **Sınav:** `node tools/sehir/bolge_sina.js orta|yuksek yeni|eski [Mbit]`, sonra `karsilastir`. Bulutta 10 Mbit'lik yavaş internette, 324 km/s düz gidişte görüş içinde eksik kare çıkmadı. Resim farkı beş yerde piksellerin %0,05'inin altında (köşe konumu 1 mm'ye yuvarlanıyor).
- **Bellek (bulut, 9 sn sonra):** Orta'da sayfa 765 → 406 MB, Yüksek'te 791 → 407 MB; şehir kareleri 358 → 11 ve 393 → 16 MB. Açılış aynı makinede 33,0 → 29,4 ve 41,9 → 39,2 sn (yazılım çizimi, gerçek süre değil).
- **Gerçek bilgisayar (GeForce 840M, 4 iş parçacığı, Orta, görünmeyen Chrome, sırayla iki kez eski ve yeni):** sayfa belleği girişte 719 ve 718 → 369 ve 371 MB; boş önbellekle açılış 32,1 ve 29,2 → 23,3 ve 23,0 sn. FPS aynı (59,3-59,7; ekran 60'ta sınırlı, kart kare başına zaten ~15 ms dolu), 25 ms'yi geçen kare de aynı düzeyde (yeni yol 13-14 → 11-15).
- **Ders:** ilk denemede kalan şehir oyun sırasında arkadan iniyordu; Perlavista yolunda 25 ms'yi geçen kare 14-76 yerine 85-140 çıktı. Kapatılınca eski düzeye indi (ilk ölçümde bilgisayar genel olarak da daha yavaştı).
- **Denenmedi:** gerçek bilgisayarda Yüksek ayar, 4'ten çok çekirdek, gerçek yavaş internet, uzun oyun. İnternet oyun ortasında kesilirse daha önce gidilmemiş yerde şehir eksik görünür (telefondaki gibi, uyarı çıkar).
- **Paketleyici:** `?kapat=gizle` ile kurar; gösterilen karelerin üçgen sırası değiştiği için aynı şehir iki pakette farklı dosya veriyordu. Arka arkaya iki paket artık aynı.

## Dev 79: E-5, metrobüs yolu ve Köfteci Yusuf dörtyolu (2026-12-29, dal `claude/project-thread-7any4a`)

- **Köfteci Yusuf'a dönülemiyordu:** harita sınırı (`MAP.mask`) Haramidere yoncasının ortasından geçiyordu, araba "Harita sınırı"nda duruyordu. Yol zaten gerçekti; sınır doğuya x = 3920'ye kadar genişledi, eksik 105 yol ve 270 bina Overture'dan geldi. Yeni kavşak uydurulmadı. Üretimi `tools/overture/e5.py <ov klasörü> [map.json]`.
- **Şeritler:** OSM orta çizgileri oyundaki yol genişliklerinden yakındı (1-5 m iç içe). `e5.py` E-5, metrobüs ve yan yolu yan yana dizip 300 yolu kaydırır, uçlar ortak kalır (7702 ortak uç, kopan yok). Çift yönlü metrobüs yolu iki tek yön oldu; durak adaları ve Belediye tüneli kendi aralığını korur.
- **Duvar (`rnBuild` adım 6, `rnDraw`, `e5Yan`):** her E-5 noktası yanındaki aynı kottaki yolu bilir (`E.YL/E.YR`). Metrobüsün ortasında duvar yok, dışında tek ve kesintisiz duvar var, E-5 ile yan yol arasında tek duvar. Aradaki boşluk asfaltla dolar.
- **Görünmez duvar:** mermi her çarpışma çizgisini 40 m yüksek sayıyordu. Artık alçak duvarın boyu (`sg.th`) var, `rayHit` üstünden geçen mermiyi durdurmaz.
- **Siyah araba:** trafik şeridi ham çizgi ± tam genişlikti. `tPay` duvara kalan payı bir kez ışınla ölçüp saklar, `tPos` şeridi ona sığdırır.
- **Sınavlar:** `e5_sina.js` (atölye `--yer=1500,-2000,2700`): 10.838 duvar noktasında boşluk yok; ortada yalnız Belediye tünelinin ada ucu (4 nokta); 85.820 trafik adımının 32'si duvara değiyor, hepsi x ~ 3700'deki kuzey-güney yolunda, E-5'te yok. `dortyol_sina.js` oyunun arabasını sürer: 7 yolun 7'si vardı. `yoltara.js`: yolun içindeki nokta 9399'dan 4609'a indi. `titreme.js` 282 → 269 m².
- **İkinci tur (`e5_yuzey.js`):** ilk turda duvar sayılmıştı ama asfaltın üstüne bakılmamıştı. Yeni sınav 261 bin noktada asfaltın üstünde duran yüzeyi ve deliği arar. Bulunup düzeltilenler: rampada komşu yolun beton tabanı metrobüs asfaltının üstüne kaldırım gibi çıkıyordu (taban artık düz durur), alt geçit duvarının başlığı üstten geçen yolu kesiyordu (`rnTrench`, `ust`), köprü ayrımında iki korkuluk çapraz kesişiyordu (`open`), güverteler arasından aşağısı görünüyordu (uçlarda ortak dik `E.uc`, altta ikinci kat). Trafik ışığı direği asfalttan en az 0,7 m uzakta durur. Kalan 778 nokta (binde 3) çoğunlukla aynı kuzey-güney yolunun köprülerinde.
- **Yük (telefon profili, E-5 bacağı, bulut):** çizim 128 / 127, üçgen 209 bin / 203 bin, işlemci 12,3 / 11,2 ms (önce / sonra).
- **Eksik:** gerçek telefon, gerçek ekran kartında FPS ve iki cihazla online denenmedi. E-5 ana yolundan doğuya giderken x = 2860'tan sonra yan yola çıkış yok; gerçek çıkışlar haritanın dışında. **Geri dönüş:** `map.json`, `game.js` ve `assets/beykent` 20261229a haline döndürülür (birlikte).

## Dev 80: Arabayla yayaya çarpma ve savrulma (2026-12-29, dal `claude/project-thread-b0mt8x`)

- **Sorun (ölçüldü, `node tools/carpma/olc.js f3c612d`):** çarpma kodu vardı ama çalışmıyordu. `pushFromCars` yayayı her karede arabanın önüne itiyor, çarpma sınırı (merkezden 2,35 m) burnun gerisinde kalıyordu: tam ortadan 90 km/sa ile bile yaya 26 m itiliyordu. Gezen yayalar da 1,1 sn önceden kaçtığı için 72 denemede bir kez bile değmedi.
- **Çarpma (`yayayaCarp`):** arabanın kendi kutusuna bakılır (`degdi`, bir karede alınan yol dahil), itmeden önce. 8 km/sa altında eskisi gibi iter. Zarar hızla artar (`carpmaZarar`): 50 km/sa ve üstü öldürür, altında yaya yerden kalkıp kaçar. Hız kaybı araba %5, motor %20. Ses, sarsıntı ve 6 m/s üstünde küçük göçük eklendi.
- **Kaçma (`KACIS`):** yayaların yarısı arabayı görmez, dörtte biri 0,45 sn, dörtte biri 0,8 sn kala kenara atlar. Aynı 72 deneme: 30 km/sa 15/24, 60 ve 100 km/sa 12/24.
- **Savrulma (`lib/savrul.js`):** 15 noktalı bez bebek (konum tabanlı dinamik, 120 Hz). Çarpma anındaki duruştan başlar; araba `CAR_SPECS` profiliyle (kaput, cam, tavan) hesaba girer, o yüzden sedan, dolmuş ve motor farklı savurur. Diz, dirsek, kalça ve boyun sınırlı; duvar `rayDist`, zemin `groundH`. Yatan gövdeye araba yaklaşınca hesap yeniden uyanır.
- **Kalkış:** yerdeki duruş 0,5 sn'de `LayToIdle` klibine karışır (`savKalkis`).
- **Online:** çarpan taraf kendi ekranında hemen hesaplar, kurana `pk` gönderir; kuran sonucu yaya paketinde yayar (yeni durum `savrul`, sona eklenen çarpma hızı). Sınav `node tools/carpma/online.js` (oda açıkken): dört durumda da iki ekranda sonuç aynı. Ölen gövdenin yeri iki ekranda ayrı hesaplanır; en çok 7,4 m fark görüldü (telefon 70 km/sa ile çarpınca).
- **Maliyet (bulut işlemcisi, 10 yaya birden savrulurken, kare başına):** bilgisayar profili 0,57 ms (aynı yayalar yürürken 0,49), telefon profili 0,25 ms (yürürken 0,53). Yatan gövde 0,01 ms.
- **Dersler:** hız sınavını yalnız sayıyla değil film şeridiyle de yap (`bak.js`): ayağın yüze değmesi ve bacakların 180° açılması yalnız resimde görüldü. Çok kısa karede (dt ~ 0) hız = yol / süre patlar, `adim` 2 ms'den kısa kareleri biriktirir. Karıştırıcı değişmeyen kemiği yeniden yazmaz: savrulma bitince kemiklerin eski hali geri konur (`savBirak`).
- **Eksik:** gerçek telefon, iki ayrı cihaz ve kullanıcının bilgisayarında FPS denenmedi. Trafikteki arabalar yayaya çarpmaz (frenler), yerinde duran dekor insanlara (`DURAN`) çarpılmaz. **Geri dönüş:** `?kapat=savrul` (çarpma kalır, eski dönme animasyonu).

## Dev 78, 79 ve 80 birlikte (sürüm `20261229c`, 2026-12-29)

- **Gerçek bilgisayar (GeForce 840M, Orta, 1366x768, görünmeyen Chrome, canlıdaki `20261227h` ile sırayla ikişer kez; FPS):** yürüyüş 55,6 / 55,6 → 53,8 / 55,5; E-5 batı 55,7 / 55,6 → 55,6 / 56,4; E-5 doğu 49,8 / 54,1 → 56,4 / 51,7; Köfteci Yusuf 55,6 / 55,6 → 55,6 / 57,4. İki sürümde de arada bir 230-470 ms'lik tek takılma var. Açılış 28,8 / 30,2 → 24,8 / 24,8 sn, bellek 843 / 859 → 524 / 725 MB.
- **Gerçek sunucuda oda (aynı bilgisayarda iki sayfa, `20261229b`):** kuran donunca oda 9,0 sn'de devredildi, eski kuran 8,1 sn'de geri döndü.
- **Telefon görünüşü (bulut, canlı → yeni):** bellek 331 → 342 MB, çizim E-5 batıda 104 → 120, öteki dört yerde en çok 5 fark.
- **Sınav tuzağı:** arka plandaki sekme saniyede 1-2 kare çizer; ölçülen sayfa önde olmalı. Öyle ölçülünce katılan oyuncu kuranı görmüyor sandım, eski sürümde de aynıydı, sekme öne gelince düzeldi.
- **Denenmedi:** gerçek telefon, iki ayrı cihaz, bilgisayarda Yüksek ayar.

## Dev 83: Telefon tuşlarına boyut ayarı (2026-12-29, dal `claude/project-thread-wmszrf`)

İstek: simgeler biraz küçülebilsin; şimdiki hali Büyük olsun, yanına Normal ve Küçük gelsin.

- **Ayar:** duraklatma > Ayarlar > Kontroller > Tuş boyutu (yalnız dokunmatikte görünür). Hemen uygulanır, `bdz_tus` ile kaydedilir. Açılışta Normal.
- **Nasıl (`TUS_BOY` game.js, `--k` index.html):** Büyük 1 (Dev 76 boyu), Normal 0,86, Küçük 0,74. Tuşların boyu ve köşeye uzaklığı aynı çarpanla küçülür. Üst sıra 30 pikselin altına inmez; `::after` dokunma alanını tuşların arasına yayar. Çubuk küçülmez, direksiyon hassasiyeti değişmesin.
- **Sınav:** `node tools/tus_sina.js klasör kucuk|normal|buyuk`, üç boyda da geçti (telefon taklidi). Gerçek telefonda denenmedi.

## Dev 84: Üç yeni erkek, üç yeni kadın yüzü (2026-12-29, dal `claude/project-thread-wfc2e8`)

İstek: kadın ve erkeğe 3'er farklı yüz tipi, yakışıklı ve güzel olsun. Eski yüz "Klasik" adıyla duruyor, kayıtlı karakterler değişmedi.

- **Yüzler (`lib/yuz.js`, `YUZLER`):** erkek Keskin, Yumuşak, Karizmatik; kadın Zarif, Tatlı, Çekici. Karakter oluştururken ve gardıropta (U) "Yüz" bölümünden seçilir, ücretsiz. Kayıtta ve online paketinde `yz`.
- **Nasıl:** yeni model ve doku inmez. Aynı kafa ağı yumuşak fırçalarla yoğrulur (`yuzAg`: çene, elmacık, burun, göz, dudak, kaş; en çok 7 mm). Kayma ayrı köşe verisi (`yzD`), `position` yerinde kalır: göz kırpma, sakal ve boya bölgeleri kaymaz, sakal kabuğu aynı fırçadan geçer. Göz rengi, dudak, kaş, makyaj, çil ve kirli sakal izini silme gölgelendiricide (`YUZ_GLSL`).
- **Kafa boyu, saçlı deri ve ense oynamaz** (sınavda 0,00 mm): saç, şapka ve araba tavanı hesabı etkilenmez.
- **Yeni yüz eklemek:** `YUZLER`'e bir satır. Bakmak: atölyede `karakter_bak.js`, `yon` içinde kamera `'yuz'`, uzaklık ~2,7 (dar açılı portre).
- **Dersler:** (1) Burnu yalnız kanattan daraltınca kıvrım izi kalıyor; bütün burnu ortaya doğru ölçekle. (2) Ten boyası dokunun kendi yanak renginden ölçülsün, gözle seçilen renk çenede kırmızı leke yaptı. (3) Kaşın iç ucunu ayrıca kaldırma, üzgün duruyor. (4) Atölyede dar açı `camera.fov` ile olmaz, oyun her karede `SET.fov`'a çeker.
- **Sınavlar:** `node tools/karakter/yuz_sina.mjs` (~1 sn), `menu_bak.js [tel]`, `tools/online/gorunum.js`: hepsi temiz.
- **Ölçüm (bulut, yazılım çizimi, telefon taklidi, yüz yakından):** Klasik 232 ve 238 ms, Çekici 259 ve 244 ms; aynı yüzün iki ölçümü arasında da 6 ile 15 ms oynuyor. Çizim sayısı, üçgen ve doku artmaz; yüz başına ~95 KB köşe verisi.
- **Denenmedi:** gerçek telefon, gerçek ekran kartında FPS; bilgisayar kare süresi bulutta 80 saniyeye sığmadı, ölçülmedi. **Geri dönüş:** `YUZLER`'de ilk satır dışındakileri silmek herkesi Klasik'e döndürür.

## Dev 85: Arabaya binerken tavandan çıkan baş (2026-12-29, dal `claude/project-thread-9zzc23`)

- **Sorun (ölçüldü, `tools/atolye/kafa_sina.js`):** `binPoz` tavanı `CAR_SPECS.H` diye olmayan bir alandan okuyordu, her arabayı 1,45 m sanıyordu. Baş, orta boyda Aventador'da 41, M3'te 39, Egea'da 33 cm dışarı çıkıyordu; oturduktan sonra bile Aventador'da 16 cm. Tam boyda (1,08) 56 cm.
- **Tavan haritası (`tavanKur`, `tavanY`):** kasa ve cam üçgenlerinden bir kez, 4 cm ızgara; şoför kapısı ve aynası sayılmaz. Yeni arabada elle ayar gerekmez. Ağlar indeksli olabilir (`g.index`): indeksi okumayan ilk deneme delik deşik harita verdi, yarım saat yanlış sayıya bakıldı.
- **İlk deneme (20261229f) beğenilmedi:** baş tavanın altında kalıyordu ama boyun 32°, gövde 50° bükülüyordu. Sınav yalnız taşmaya baktığı için "temiz" dedi. Taban artık eski doğal biniş; ona yalnız gerektiği kadar pay ekleniyor.
- **Duruş (`binGovde`, `binEgim`), 20261229g:** iki pay her araba ve boy için bir kez hesaplanır. `h.y` alçak tavanda koltukta geriye yaslanma, `h.g` kapıdan geçerken kalçanın erken inmesi ve gövdenin biraz daha eğilmesi. Baş zaten sığıyorsa ikisi de 0'dır, biniş eskisi gibi oynar. Boyna ek bükülme verilmez. İnişte geriye oynar, online'da aynı. Makas kapıda sol el eşiğin önüne iner (kapı yukarıda, el boşta kalıyordu).
- **Sayılar nasıl bulundu:** zamanlamalar 17 araba x 3 boyda taşma, gövde açısı ve başın hızını azaltan rastgele aramayla. Yalnız taşmaya bakan arama komik duruş bulur; eklem açısını da ölçüye kat ve film şeridini eski hareketle yan yana koyup bak.
- **Sınav (`node tools/atolye/de.js -f tools/atolye/kafa_sina.js`, ~15 sn):** 17 araba, üç boy, kadın ve erkek; 3 cm saç payıyla. İlk hâlde 102 denemenin 89'u taşıyordu, en çok 64 cm. Şimdi 95'i sıfır, 7'si 1-2 cm (hepsi en uzun boy). Boyun en çok 19° (eski binişte ölçülen dört arabada 13-26°, 20261229f'de 31-32°); 22°'yi geçerse sınav uyarır. Başın bekleme hareketi yüzünden iki koşu arasında 1-2 cm oynar.
- **Tuzak:** `sed -i` dosyayı yenisiyle değiştirir, atölye izlemeyi kaybeder ve eski kod çalışır. Dosyayı yerinde yaz ya da atölyeyi yeniden aç.
- **Eksik:** sınav tavana ve boyna bakar; kalça alçak arabada eşiğin, gövde arka kapı kenarının içinden çok kısa geçebilir. Gerçek telefon ve iki cihazla online denenmedi. **Geri dönüş:** `binPoz`, `boardAt` 20261229e haline döndürülür.

## Dev 86: Dört hikâye karakteri ve menüleri (2026-12-29, dal `claude/project-thread-mxdtlt`)

İstek: dört arkadaş (Maruf 180, Mert 184, Emre 186, Erdem 177 cm) fotoğraflarına olabildiğince benzesin, her birinin kendi menüsü olsun. Yarış, takım savaşı ve görevler daha yok; menüde "Hazırlanıyor" yazar.

- **Menü:** C tuşu, telefonda duraklatma > Karakterler. İçerik `lib/hikaye.js` (`HIKAYE`), ekran `hkMenu`, sahne ve kapanış gardıropla ortak (`STYLE`, mod `hikaye`). 1-4 ve ok tuşları karakter değiştirir. "Maruf ol" o karakterle gezdirir (`HK_SEC`, `benLook`): hesaptaki görünüm değişmez, sayfa yenilenince kendi karakterin gelir.
- **Yüz:** `YUZLER` 4-7, `gizli: 1` (yüz seçme menüsünde çıkmaz). Fotoğraftaki yüz noktaları modelin aynı noktalarına en küçük kareyle oturtuldu, kalan ortalama hata 2,0-3,3 mm; son elle ayardan sonra yeniden ölçülmedi. Sakal kişiye özel: `HK_GLSL`.
- **Saç:** `tools/karakter/erkek_sac.py` → `assets/chars/erkek_sac_*.glb` (4 dosya, 546-837 KB), **üst:** `tools/karakter/hikaye_kiyafet.py` → `hikaye_kiyafet.glb` (233 KB). Hepsi yalnız o karakter görününce iner. Dövme, göğüs yazısı `hkKat` (yalnız bu karakterin gölgelendiricisine eklenir), saat `hkSaat`.
- **Yük (çizim, üçgen):** normal erkek 7 / 54.725, uzun sakallı 8 / 77.757; Maruf 11 / 54.981, Mert 8 / 76.323, Emre 7 / 55.929, Erdem 8 / 77.757.
- **Sınavlar:** `yuz_sina.mjs`, `hikaye_bak.js [tel]` (menü, geçiş, geri dönüş), `tools/online/gorunum.js` (karşı oyuncu hikâye karakterini görüyor), `tus_sina.js`: temiz. `kosu_sina.mjs` "SORUN 4" der, bu işten önce de aynıydı.
- **Dersler:** (1) Atölyede gölgelendirici metni değişince eski derlenmiş hâli kalır (anahtar aynı), pencereyi yeniden aç. (2) Kapüşon gibi başka kıyafetten kesilen parçanın kesik kenarını gövdenin içine göm, yoksa dişli görünür. (3) Etek lastiğini ikinci kat olarak koyma, titreşir; aynı kumaşı kesip ayrı renge ver. (4) Açık fermuarda boyun ağı göğüs kumaşını deler: tenin alt sınırını yalnız ortada indir.
- **Denenmedi:** gerçek telefon, gerçek ekran kartında FPS, iki gerçek cihaz. **Fotoğraflar depoya konmaz.** **Geri dönüş:** `karakterler()` çağrılarını (C tuşu, `pKarB`) kaldırmak menüyü kapatır, gerisi hiç inmez.

## Dev 87: Karakter değişince siyah kare ve donma (2026-12-30, dal `claude/project-thread-mxdtlt`)

- **Şikâyet:** "Maruf ol", "Erdem ol" deyince ekran bir an siyah oluyor, sonra düzeliyor. Sahibinin bilgisayarında (GeForce 840M, Orta) yakalandı, iki ayrı neden çıktı.
- **Siyah kare:** şeritli saçın (`yk_sacK`: dört hikâye karakteri ve kadın saçları) gölgelendiricisi `pow(vColor.r, 1.4)` alıyordu. Kenar yumuşatmada renk sıfırın altına taşabiliyor, eksi sayının kuvveti bozuk piksel (NaN) veriyor. Parlama (`BLOOM`) o tek pikseli bütün ekrana yayıp bir kareyi tam siyah yapıyordu. Yalnız "ol" deyince değil, saç ekrandayken arada hep çıkıyordu. Parçalar tek tek gösterilerek bulundu: yalnız saç 154 karede 28 bozuk, öteki parçaların hepsi 0.
- **Düzeltme:** kuvvetten önce `max(vColor.r, 0.0)`. Ayrıca parlamanın ilk adımı okuduğunu `clamp(…, 0.0, 6e4)` ile sınırlar: ileride başka bir malzeme bozuk piksel üretirse en çok o piksel bozuk görünür.
- **Donma:** "ol" deyince sahnedeki karakter silinip aynısı baştan kuruluyordu. Silinince boyama programları da gidiyor, 7-10 program yeniden derleniyordu. Artık sahnedeki karakter kalır (`styleDone`), silinen karakterin son 48 malzemesi biraz daha durur (`mlzSil`), menüde yeni karakterin programları görünmeden önce arkada derlenir (`hkGoster`, `compileAsync`).
- **Ölçüm (840M, Orta, 1240 genişlik):** "ol" deyince en uzun kare 1226 / 925 / 914 / 300 ms idi, 118 / 79 / 106 / 70'in altı ms oldu (Maruf, Mert, Emre, Erdem). Siyah kare: önce 5 sn'de 1-3, sonra dört karakterde 668 karede 0; bozuk piksel 493 karede 0. Menüde ilk kez açılan karakterde 0,1-0,5 sn'lik takılma sürüyor (model ve doku ilk kez yükleniyor).
- **Sınav:** `node tools/karakter/kararma.js [pc|tel]`. Siyah kare bulutun yazılım çiziminde hiç çıkmadı: bulutta yalnız yeniden derleme sayısı yakalanır, siyahı gerçek ekran kartında ara (`composer.renderTarget1` yarım kesirli okunur, üssü 31 olan değer bozuktur).
- **Denenmedi:** gerçek telefon (telefonda parlama ve bu son geçiş yok, siyah kare beklenmez; donma düzeltmesi orada da çalışır), Yüksek ayar gerçek kartta. **Geri dönüş:** `mlzSil`, `styleDone`'daki `hikaye` koşulu ve `hkGoster`'deki `compileAsync` parçası birbirinden bağımsız kaldırılabilir.

## Dev 88: M3'ün çekişi bütün arabalarda (2026-12-30, dal `claude/project-thread-6gxnet`)

- **Ne değişti:** 16 arabanın hepsinde tam gazda arka tekerler boşa döner; direksiyon kırıksa kıç açar, sonra kendiliğinden toplar (Dev 70 yalnız M3'teydi). Gerçekte önden çekişli olanlar da (Golf, Punto, Corolla...) arkadan çeker: kullanıcı bütün arabaları M3 gibi istedi. Scooter ayrı hesapta, değişmedi.
- **`arka` artık sayı (`lib/araclar.js`):** arka lastiğin tutuş payı. 1 = M3, küçüldükçe daha kolay boşa döner. Yalnız `arka: 1` yazınca zayıf arabada kıç 4-11° açıyordu, gözle görülmüyordu; 0,6-0,85 ile 10-19° oldu. Yarım gazda pay etkisiz kalır (gazın karesiyle), motor güçlendikçe azalır (Stage 3 zaten döndürüyor).
- **Gazla açılan kıçın açısı (`gk`, `lib/surus.js`)** `kay` değerine bakmaz ve kısa 1. vitesli arabada daha erken açılır. El freniyle drift ve M3 aynı.
- **Uçurum:** pay 0,05-0,1 daha küçülürse araba tam gazda hiç toplamaz, daire çizer (ör. Corolla 0,75 toplar, 0,70 yokuşta toplamaz). Değer değişirse `dene.mjs` çalıştır: düz yol, yokuş, Stage 3, 30 ve 60 FPS'e bakar.
- **Sayılar (oyunun içinde, `tools/atolye/cekis_sina.js`; kalkışta boşa dönme m/s, kıç açısı fabrika / Stage 3):** M3 7,5, 22°/25° · Aventador 10,0, 20°/23° · RX-7 9,5, 19°/25° · CLA 7,0, 19°/24° · 911 10,6, 18°/25° · Golf 10,6, 17°/25° · SUV 7,0, 16°/24° · XC90 7,7, 16°/25° · Navigator 6,3, 16°/23° · Corolla 6,9, 15°/23° · hatchback 5,9, 14°/22° · pikap 4,3, 14°/21° · sedan ve taksi 6,5, 13°/21° · Proace 6,0, 11°/18° · Punto 5,7, 10°/22° · minibüs 3,5, 10°/14°. 0-100 en çok 0,1 sn uzadı, son hızlar aynı.
- **Yakalanan hata:** `stepCar` `P.arka && acik('cekis')` geçiriyordu, yani sayı yerine `true`; `dene.mjs` temizken oyunda paylar işlemiyordu. Ders: hesap sınavı yetmez, değerin oyuna ulaştığını oyunun içinde ölç (`cekis_sina.js` bunun için).
- **Geri dönüş:** `?kapat=cekis` (hepsi) ya da arabanın satırından `arka`'yı sil. **Denenmedi:** gerçek telefon, gerçek ekran kartında FPS. Arkadaşın ekranında duman görünür ama tekerin fazla dönüşü görünmez (Dev 70'teki gibi).

## Dev 89: Çarpışınca arabalar savruluyor (2026-12-30, dal `claude/project-thread-cvtxor`)

İstek: yayalar nasıl savruluyorsa çarpılan arabalar da öyle güzel savrulsun.

- **Eskisi:** çarpılan araba düz itiliyor, 7 m/s² ile duruyordu; dönmesi elle seçilmiş bir çarpandı, burnu kalkmıyor, havalanmıyordu. Takla yalnız kendi ekseninde bir sarkaçtı. Yoldaki trafik çarpılınca kendi hızını da kaybediyordu.
- **Şimdi (`lib/carpis.js`):** iki arabanın gerçek kutusu nerede değdi (`kutuDeg`), hızlar momentum ve dönme eylemsizliğiyle nasıl değişti (`coz`), çarpılan araba üç boyutlu gövde olarak nasıl uçtu (`Govde`: dört yaylı teker, on iki sac köşesi, 120 Hz). Köşeden vurunca döner, yandan sert vurunca devrilir, tekerinin, yanının ya da tavanının üstünde durur. Jolt değil, kendi hesabımız; sürüş hesabı (`lib/surus.js`) değişmedi.
- **Bağı (game.js):** `carBump`, `pushCar`, `stepPushed`, `gvd*`. `c.gvd` varken arabanın yeri ve eğimi gövdeden gelir (`gvdYaz`), çizim `gvdPoz` ile arazi eğimine yatar. Dik durunca `c.gvd` silinir, devrik kalan onunla yatar. Çarpılan araba başkasına çarpınca o da savrulur.
- **Kendi arabam:** hafif çarpışmada direksiyon hep bende. Sert darbede (yana 6,5 m/s ya da toplam 11 m/s üstü hız farkı) araba gövdeye geçer, dört tekerin üstüne oturunca kaldığı hızla sürüş geri gelir (`benSavrul`; sınavda 0,5-0,6 sn). Araç içi göz gövdeyle döner.
- **Ölçüm (`node tools/carpma/araba.js`, M3 duran Egea'ya, 60 FPS, eski → yeni):** arkadan 50 km/sa yol 6,4 → 10,5 m; arkadan 100, yarım kapaktan dönüş 69° → 147°; kafa kafaya 100, 40 cm kaçık dönüş 41° → 102°; yandan 80 yol 16 → 18,4 m, takla iki halde de var, ama eskisi düz kayarken yerinde dönüyordu.
- **Online:** çarpan taraf gövdenin tam halini gönderir (`cp` içinde `b`), herkes aynı yerden hesaplar; durunca kuranın son duruşu geçerlidir (`ce` `gv`). Sınav `araba_online.js` (oda açıkken): dört durumda iki ekran arası 0 m.
- **Maliyet (bulut işlemcisi):** 10 araba birden savrulurken kare başına 0,14-0,22 ms.
- **Yan düzeltme:** patlayan arabanın fırlaması bir `//` yorumunun arkasında kalmış, hiç çalışmıyordu; şimdi çalışıyor.
- **Dersler:** (1) Değme noktası derine girince kol kısalıyor: 20 FPS'de aynı çarpışma takla attırmıyordu. Nokta çarpılan yüzeye taşındı. (2) `node --check game.js` çift tanımı yakalamadı; `.mjs` kopyasında yakalar. (3) `olcu` araba ölçülerini saklar, model inince silinir (`_lp` ile aynı yerde).
- **Sınavlar:** `node tools/carpma/araba.mjs` (~1 sn, 768 çarpışma), `araba.js [git ref]`, `araba_hal.js` (trafik, zincir, devrilip çevirme, patlama; `TEL=1`), film şeridi `araba_bak.js` (atölyede).
- **Denenmedi:** gerçek telefon, kullanıcının bilgisayarında FPS, iki ayrı cihaz. Motosikletler eski usulde itilir. Savrulan araba yayalara çarpmaz, iter. **Geri dönüş:** `?kapat=takla` (yeni itme kalır, üç boyutlu savrulma ve takla kapanır).

## Dev 90: Kıyafet rengi karakterde akmıyordu (2026-12-30, dal `claude/project-thread-10f8sv`)

İstek: gardıropta ve mağazada bazı kıyafetlerin (örneğin tişört) rengi seçilince renk geçişi çalışmıyordu.

- **Bulgu:** 9 renkli kıyafet ve ayakkabı, erkek ve kadında denendi. Tişört, kot ve ayakkabıda karttaki resim boyanıyor ama karakterdeki kumaş hiç değişmiyordu; yeni renk ancak karakter yeniden kurulunca (kaydetme, başka bölüm) görünüyordu. Hırka, palto, takım, kazak, gömlek, eşofman ve kumaş pantolon sağlamdı.
- **Neden:** menü rengi `kiyM` listesinden akıtır. Dev 61'de gelen yeni gövdenin kendi tişörtü, kotu ve ayakkabısı (`ykKumas`, `ykAyak`) bu listeye yazılmıyordu.
- **Çözüm (game.js):** `rigKiyafet` listeyi başta açar, `ykKumas` ve `ykAyak` kendi malzemesini ekler. Ayakkabının tabanı da renge göre koyu/açık olduğundan birlikte akar (`tabanR`). Karakter modeli daha inmediyse `stSet` karakteri yeni renkle baştan kurar.
- **Kural:** rengi oyuncunun seçtiği yeni bir kumaş kendi malzemesiyle gelirse `sc.userData.kiyM`'e yazılmalı.
- **Sınav:** `node tools/atolye/de.js -f tools/atolye/renk_sina.js` (~1 sn): 32 deneme, renk bir karede arada, sonunda baştan kurulan karakterle aynı olmalı. Düzeltmeden önce tişört, kot ve ayakkabıda hata, sonra bilgisayar ve telefon profilinde temiz.
- **Denenmedi:** gerçek telefon. **Geri dönüş:** 20261229h (a8f3ef5).

## Dev 91: Duvar boyasına önizleme (2026-12-30, dal `claude/project-thread-l0b6b7`)

İstek: restoranda duvar boyası seçilince önizleme tuşu gelsin.

- **Nasıl:** Boya sekmesinde seçilen renk ya da desen bakılan duvardakinden farklıysa "Önizle" tuşu (`#bbOn`) çıkar. Açıkken duvar o boyayla parasız görünür; başka renk, desen ya da duvar seçilince önizleme de değişir. Tekrar basınca, sekme değişince ya da Bitti deyince eski duvar geri gelir. Boyamak eskisi gibi duvara dokunarak ya da "Üç duvarı boya" ile. Lokanta, kahveci ve fabrikada aynı.
- **Kod (`boyaFark`, `boyaOnizle`, game.js):** asıl duvar ağı gizlenir, yerine geçici ağ konur (üst üste binme yok, titreme olmaz). `b.dk` değişmez: kayda ve arkadaşların ekranına gitmez. `dekorKur` duvarı yeniden kurarsa önizleme de yeniden kurulur.
- **Sınav:** `node tools/boya_sina.js [--tel] [--resim=klasör]`; bilgisayar ve yatay telefon görünüşünde.
- **Sınav tuzağı:** bulutta görünmeyen Chrome'un bilgisayar resminde yapım çubuğu açıkken üstte siyah bant çıkıyor. Önceki sürümde de var; oyunun tuvali okununca orası dolu, yani resim almanın kusuru görünüyor. Gerçek bilgisayarda bakılmadı.
- **Denenmedi:** gerçek telefon, gerçek ekran kartı, iki gerçek cihazla online. **Geri dönüş:** `#bbOn` tuşunu `index.html`'den ve `renderBuildBar`'daki satırını kaldır.

## Dev 92: Online'da çarpılan oyuncu yayalar gibi savrulur (2026-12-30, dal `claude/project-thread-fy0zxq`)

İstek: yayaya çarpma mekaniği online'da oyuncuların karakterlerinde de olsun. Araba oyuncuya çarpınca diye okundu.

- **Eski hâl (ölçüldü, gecikmeli ağ, 40-70 ms):** eski bir savurma vardı ama 30 km/sa'te iki denemenin birinde hiç çalışmadı. Neden Dev 80'deki ile aynı: çarpılanın kendi ekranında `pushFromCars` onu her karede arabanın önüne itiyordu. Çalıştığında gövde tek klipte 1-3 m gidiyordu.
- **Şimdi:** gövde `lib/savrul.js` ile hesaplanır, kendi oyuncum `me.sv`, arkadaş `o.sv`; ikisi de yayanın `stepSavrulan` / `savKalk` işlevlerini kullanır. Hız kaybı, ses, göçük yayanınkiyle ortak (`carpEtki`).
- **Gecikme:** haber gelene kadar araba gövdenin içinden 3 m geçiyordu. Artık çarpan (`hitPlayers`) da çarpılan (`banaCarpar`) da kendi ekranında değdiği anda başlatır, `fl` yollar. Kuran ilk gelen haberi işler, 1,2 sn içindeki ikinciyi atar (`FLH`): zarar bir kez.
- **Yer:** çarpılanın kendi hesabı esastır (durum paketinde `rg: 3`). Ötekilerde gövde oraya yumuşakça çekilir (`stepSavUzak`), o kalkınca kalkar.
- **Değişmeyen:** oyuncunun aldığı zarar (`(hız - 5) * 4,5`, tam can ~98 km/sa'te biter; yaya 50'de ölür) ve 11 km/sa altında yalnız itilme.
- **Birinci şahıs:** savrulurken kamera dışarı çıkar, kalkınca geri döner. Yerdeyken ateş, yumruk ve arabaya binme kapalı.
- **Ölçüm (bulut, çizim kapalı, 60 kare):** 30, 60 ve 110 km/sa, iki yönde: iki ekranda da savruluyor, kalkınca yer farkı 0,0 m. Üç oyuncuda da herkes görüyor, başlama farkı en çok 128 ms, zarar bir kez. Sınavlar: `node tools/carpma/oyuncu.js`, `node tools/carpma/uclu.js` (önce `tools/online/oda.js`). Yayaya çarpma sınavı `online.js` dört durumda temiz.
- **Sınav tuzağı:** bulutta çizim açıkken 6-13 kare çıkar, oyun ağır çekime düşer ve arkadaşın arabası ekranda 4-6 m önde görünür. Zamanlama ölçerken çizimi kapat (`g.renderer.render = () => {}`).
- **Denenmedi:** gerçek telefon, iki ayrı cihaz, scooterla oyuncuya çarpma, scooter süren oyuncuya çarpılması (o hâlâ araç çarpışmasıdır).
- **Kapatma:** `?kapat=savrul` eski savurmaya döner.

## Dev 93: Anlık FPS düşüşleri, 200 km/sa ile harita turu (2026-12-30, dal `claude/project-thread-rf1xsm`)

İstek: "Orta ayarda bu PC'de sabit 60 oynuyordum, şimdi 40'lar". Kullanıcının bilgisayarında (GeForce 840M, 4 iş parçacığı, 1366x768, Orta) Chrome penceresi açılıp 200 km/sa ile gezildi.

- **Bulunan:** ortalama 58-59 FPS, sabit 40 hiç görülmedi. Bazı saniyeler 33-47'ye düşüyor; sebep kart değil, tek uzun kareler. 27, 29 ve 30 Aralık sürümlerinde de var: ilk iki madde yeni değil, üçüncüsü 29 Aralık'ta (Dev 78) geldi.
- **Scooter (`lib/skuter.js`):** iki 2048'lik resim scooter ilk göründüğü karede birden karta gidiyordu, 0,28 sn. Şimdi arabalar gibi parça parça (`resimAc` → `dokuAc`, renkli resim için sRGB eklendi). Bilgisayarda yükleme ekranında başlar; telefonda ilk scooter yaklaşık 10 kare düz renk görünebilir.
- **Marmara Park'ın mor camı:** 2048x512 tuval tek karede 0,1 sn. Artık hazır resim `assets/tex/mp_cam.webp` (çizimi ve üretimi `tools/marmara_cam.js`).
- **Şehir kareleri (`lib/goz.js`):** paketten gelen karenin kutusu, gözleri ve zemin sırası sayfada hesaplanıyordu (kare başına 25-55 ms). Şimdi şehir işçisinde; sayfada araziyi ekleyen kısa yarı kaldı. 1518 ağda sonuç eskisiyle birebir aynı.
- **Motor sesi (`lib/motorses.js`):** dalgalar işçide hesaplanır. Bulutta sayfadaki iş 92 ms'den 3 ms'ye. İşçi açılamazsa eski yol.
- **Ölçüm (aynı üç yol, 45'er sn, ikişer tur, eski 20261230f → yeni):** en uzun kare 300 ve 417 → 133 ve 133 ms; en kötü saniye 43 ve 36 → 48 ve 41 FPS. Ortalama değişmedi (58-60): kart zaten kare başına 10-13 ms dolu.
- **Bellek:** 10 yere 4 tur gidilip dönülünce artmıyor (bulut: bilgisayar 443 MB, telefon profili 366 MB). `tools/arac/olc/bellek.js`; kim tutuyor `bellek_kim.js`, çöpü kim üretiyor `cop.js`.
- **Kalan:** tarayıcının bellek temizliği yaklaşık dakikada bir 0,05-0,1 sn; oyuna girer girmez arabaya binince gölgelendirici beklemesi 0,13 sn (bir kez).
- **Dersler:** (1) Tek tur yanıltır: bilgisayarda o an başka iş varsa aynı sürüm 57 de 60 da çıkar, sürüm başına en az iki tur. (2) Resim `TextureLoader` ile yüklenirse çözülmesi de karta gitmesi de ilk çizildiği kareye biner: büyük resmi `resimAc` ile aç. (3) Büyük tuvalin çizimi `getContext` çağrılarında değil karta giderken sürüyor.
- **Ölçüm betiği:** `tools/arac/olc/pc/surumler.js` (sürümleri yan yana), `gez.js` (200 km/sa turu), `doku_iz.js` (uzun yüklemeler).
- **Denenmedi:** gerçek telefon, bilgisayarda Yüksek ve Düşük, iki gerçek cihazla online. **Geri dönüş:** 20261230f (02a5419).

## Dev 94: Akıcı araba kamerası (2026-12-31, dal `claude/project-thread-ha1wmn`)

İstek: "araba kullanırken daha akıcı bir kamera gelsin, bizimki çok kötü duruyor, döndüremediğimi farz et, heleki mobil için". Eller kamerada değilken kendi başına iyi duran bir takip kamerası diye okundu.

- **Eski hâl (ölçüldü):** araba ekranın tam ortasına çakılıydı, dünya onun etrafında dönüyordu. Dönüş hızı kareden kareye sıçrıyordu. Alçak bariyerin yanında kamera tek karede 1,9 m öne atlıyordu. Binince tek karede 6 m ve 66°, inince 2,5 m sıçrıyordu. Bilgisayarda fare kilitliyken scooterda ve yolcuyken kamera arkaya hiç dönmüyordu. Yukarı ya da aşağı bakınca öyle kalıyordu.
- **Şimdi (`lib/kamera.js`, saf hesap; game.js'te `stepKam`, `takipKam`, `gecis`):** her değer salınmayan yayla gider (`yay`: konum da hız da sürekli, kare süresinden bağımsız). Viraja girerken kamera arabanın biraz gerisinden döner, kasanın yanı görünür; uzun virajda hafifçe içeri bakar. Kayarken burnun değil gidilen yönü izler. Yokuşun eğimini izler, kaldırımda zıplamaz. Duvara yaklaşınca çabuk girer, açılınca ağır çıkar. Kendinden alçak bariyeri saymaz (`rayDist` son değer, `th`).
- **Elle bakış:** fare ya da parmak kamerayı çevirince karışmaz; bırakınca 0,7 sn bekler, sonra yan ve dikey açıyı yumuşakça toplar. Araba dururken hiç dönmez.
- **Biniş ve iniş:** eski yerinden yenisine 0,6 sn'de kayar.
- **Aynı kalan:** kullanıcının M3'te seçtiği uzaklık, yükseklik ve görüş açısı (`kam`), birinci şahıs, yakın kamera. Yolcu da şoförle aynı kamerayı görür. `kam.don` kalktı.
- **Ölçüm (atölye, aynı yol, 60 kare, M3, üç yol; eski → yeni):** dönüşteki titreme 70 / 358 / 44 → 60 / 180 / 32 °/sn², eğim ivmesi 35 / 35 / 35 → 7 / 31 / 4 °/sn². Scooter sayıları 20261230h'den. Scooter yolunda bariyer sıçraması 190 cm → 0,2 cm; scooterın dönüş titremesi ise 33 → 82 arttı, çünkü eskisi arabanın 28° gerisinde kalıyordu (şimdi en çok 21°). Biniş 601 → 20 cm ve 66° → 2,7° (kare başına), iniş 256 → 16 cm.
- **Ayar:** `AYAR` (`don` dönme çabukluğu, `geride` virajda geride kalma (eksi = içeri bakar), `bekle`, `egim`, `yokus`, `yat`).
- **Sınav:** `node tools/kamera/sina.mjs` (~1 sn, 30 ve 60 FPS). Atölye açıkken `de.js -f tools/kamera/olc.js` (yol ölçümü ve film şeridi) ve `gecis.js` (biniş, iniş, elle bakış, scooter, dolmuş).
- **Dersler:** (1) Arkadaşın arabasında `c.v` tutulmaz, yolcu kamerası `rvx/rvz` kullanır. (2) `rayDist` `COLY`'ye bakar; kamera ışınından önce oyuncunun yüksekliği yazılmalı, yoksa tünelde üstteki duvara takılır. (3) Bulutta iki atölyeyi bilgisayar boyunda aynı anda açma, yazılım çizimi ikisini de kilitliyor.
- **Denenmedi:** gerçek telefon, gerçek ekran kartında his, iki cihazla yolculuk. **Geri dönüş:** 20261230g (4cb288b).
- **KURAL (kullanıcı, 2026-12-31): araba her zaman ekranın ortasında durur.** İlk hâl (20261230h) bakışı virajın içine kaydırıyor, araba yarım ekranın %12-17'si kadar yana açılıyordu; geri çevrildi. Merkeze bakmak da yetmedi: araba yan dönünce kameraya yakın ucu büyüyor, gövde yana taşmış görünüyor. 20261230i'de `takipKam` dört köşenin ekrandaki ortasına bakar; görünen gövdenin ortası en çok %3 / %5 / %3 sapar. Bunu bir yayla yumuşatmak sapmayı %12'ye çıkarıyor, köşelerin tam en büyüğünü almak titretiyor (891 °/sn²): yumuşak en büyük (`Math.exp`) ikisini de çözdü. Yalnız biniş ve inişteki 0,6 sn'lik geçişte ortada olmayabilir.
- **Ayar: Araba kamerası, Klasik ya da Akıcı (20261230k).** Kullanıcı akıcı kameraya alışamadı ve eskisini geri istedi; oyun **Klasik** ile açılır, akıcı kamera Duraklat > Ayarlar > Oyun ve ses'ten seçilir (`bdz_akam`, `SET.eskiKam`, `sKam`). Klasik = 20261230g'deki kamera, birebir (`eskiDon`, `eskiYay`, `eskiKam`): biniş kayması, alçak bariyer ve eğim düzeltmeleri bilerek yalnız akıcıda. Ölçüm: aynı hareket iki sürüme verildi, kameranın yeri, yönü ve görüş açısı M3 (dış ve iç), scooter, M3 yolcusu ve dolmuş yolcusunda 4 ondalığa kadar aynı; M3'ün iki yoldaki `olc.js` sayıları da aynı. `olc.js` için `window.KAM_ESKI = 1 / 0`. Duraklat ekranındaki seçme kutuları telefonda 20 px yüksekti, 42 px oldu.
- **Ders:** `setupPause` dosya yüklenirken çalışır; aşağıda tanımlanan bir `const`'a (ör. `KAM`) orada dokunmak bütün oyunu açılmaz yapar. Ayarı baştaki `SET`'e koy.

## Dev 95: Ofis ve 12 arabalık garaj (2026-12-31, dal `claude/project-thread-bkcujp`)

İstek: "ofisi ekle, beraber araba garajı gelsin, orada sahip olduğumuz arabaları görebilelim, kapasitesi 12 olsun, sonrasında jetle helikoptere bakarız."

- **Yer:** Keleş Plaza'nın (Perlavista dörtyolu, McDonald's binası) boş duran doğu cephesi: ofis kapısı ve araç asansörü (`ofisCephe`). Plazada gerçekte böyle bir ofis ve asansör yok, oyun için kondu. Çatısı düz: ileride helikopter pisti için uygun.
- **Kurallar (`OFIS`):** 10. seviye, ₺2.000.000, satınca %80. Almadan gezilebilir. Kayıt `ECO.ofis`. Değiştirmek için `OFIS.sv` ve `OFIS.fiyat`.
- **Garaj:** `garage()` listesinin ilk 12'si bölmelerde (`garajDiz`, yalnız değişen bölme kurulur). Arabanın yanında E ya da ekran tuşu: bin ve çık (`garajdan`). Arabayla asansöre gelince garaja koyar (`garajaKoy`), yakıtı kaydedilir. Sokakta kalan arabanın bölmesi boştur, oradan garaja çektirilir. 12'den fazlası G menüsünde kalır; garaj doluyken getirilen araba son bölmedekiyle yer değişir.
- **İç mekân:** `lib/ofis.js`, şehrin 400 m üstünde bir `INT`. Tek ağ, ışığı Blender'da pişirilmiş (`tools/ofis/ofis.py` → `assets/ofis`), yani oyunda ek ışık ve gölge haritası yok. Zemindeki altıgen lamba yansıması gölgelendiricide hesaplanır. Pencere, plazanın çatı katından oyunun kendisiyle çekilmiş gündüz ve gece manzarası (`tools/ofis/manzara.js`). Kapıya 60 m kala iner. İçerideyken `camera.far` 60 m: altındaki şehir çizilmez.
- **Yük (bulut, telefon taklidi, 12 araba):** garaj 206 çizim ve 441 bin üçgen, önündeki sokak 128 ve 223 bin. Oda üç ağ, 54 bin üçgen; arabalar uzaktaki bölmelerde orta kademeye iner (`garajKademe`, telefonda 7 m, bilgisayarda 12 m).
- **Sınav:** `node tools/ofis/sina.js [--tel] [--resim=klasör]` (satın alma, gezme, 14 araba, bölmeden çıkma, garaja koyma, çektirme, satma, bellek). İki kişilik oda: `tools/ofis/online.js` (yerel ağ, iki tarayıcı: temiz). Görünüş: atölye `--yer=mcd,250` açıkken `de.js -f tools/ofis/bak.js`.
- **Dersler:** (1) Blender'da ince ışık tüpleri çok kumlu pişer; aynı yere alan ışığı koyup tüpü yalnız oyunda parlat. (2) `__game.INT` bir işlevdir: `INT()`. (3) İçeride `scene.environment` şehrin göğü kalırsa arabalar mavi parlar; oda kendi küçük yansımasını verir (`ortam`).
- **Telefonda düzelen iki şey:** gece içeride güneş ufuktaydı, insan yandan aydınlanıp önü kapkara kalıyordu (`stepTod`, yalnız ofiste ışık tavandan). Parke derzi ince olduğu için siyah nokta nokta görünüyordu (altına düz renk serildi).
- **Denenmedi:** gerçek telefon, gerçek ekran kartında FPS, iki gerçek cihazla online. **Geri dönüş:** 20261230h (50d3c8a).
