# KUSURSUZ rehberi: bu projede öğrenilenler

Hedef: oyunu **kusursuz** yapmak. Bu dosya, 2026-12'de yapılan zemin, yol işaretleri, Innovia ve Perlavista çalışmalarında öğrenilenlerin hepsi. Yeni gelen (insan ya da Claude) baştan uğraşmasın, aynı hataları yaşamasın diye yazıldı. Yeni bir ders öğrendiğinde buraya ekle.

## 1. Temel ilke: önce ölç, sonra yap, sonra tekrar ölç
- Tahminle düzeltme yapma. İki kez yanlış teori kuruldu ("suçlu asfalt", "uzak koordinat hassasiyeti"); ikisini de ölçüm çürüttü. Ölçmeden "düzeldi" deme.
- Her değişiklikten önce ve sonra aynı ölçümü al (dedektör sayısı, `zPerf`). Sayı düşmüyorsa düzelmemiştir.
- Kök nedeni düzelt: hataları tek tek yamama, onları üreten fonksiyonu düzelt (bir satır, bütün harita).
- Oyuncu gibi kontrol et: oyuncunun durduğu yerden ileri geri yürü; ışınlanıp tek kare bakmak yetmez. Kullanıcının fotoğrafları ve gösterdiği yer her şeyden değerli.

## 2. Gerçek bir yeri yaparken iş akışı
1. **Haritadaki veri:** `map.json` → `b` (bina: `[yükseklik, kaide, alan, kodlu ayak izi]`), `a` (alan), `w` (su/havuz), `p` (yerler: `[ad, sınıf, alt sınıf, x, z]`), `r` (yollar). Kod çözme: `dec()` (delta / 4).
2. **OSM, ayrıntı için:** Overpass `nwr(güney,batı,kuzey,doğu); out geom;` ile çekilir. Sunucu dolu derse (502) bekleyip tekrar dene. OSM'de blok adları, kat sayısı (`building:levels`), site sınırı (`landuse`), kapılar, ışıklı yaya geçitleri olabilir. Ama site içi detay (havuz, saha, kapı) çoğu zaman yoktur.
3. **Koordinat dönüşümü** (oyun ↔ enlem/boylam): `x = (lon − 28.635) × 84020.64`, `z = −(lat − 40.995) × 110574`. **z eksi = kuzey.**
0. **Hazır aletler (önce bunlar):** `node tools/gercek/uydu.js X Z genişlik cikti.jpg` uydunun üstüne oyunun yolunu ve bina numaralarını çizer (`KIYI=1` kıyı çizgisi, `VERI=dosya.json` kendi verin); `kare.js` oyundan aynı yeri çeker; `gez.js` E-5'i sürücü gözüyle dolaşır; `rampa.js` bütün rampaları denetler. Ölçüler `tools/gercek/veri/*.json`'a yazılır. `tasma.js` yola taşan ağaç, duvar, eşya ve binayı sayar (0 olmalı), kafeye yürüyüp masaya oturur. `arkayuz.js` tek yüzlü yazılmış, arkadan kaybolan duvarı bulur.
4. **Uydu, yer ve boyut için:** Esri World Imagery döşemeleri (`server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`) oyun koordinatlı bir ızgarayla üst üste konup ölçülür. Görüntü oyuna konmaz, sadece referanstır. Kışın çekilmiş görüntüde havuzların üstü mor veya lila örtülü görünebilir.
5. **Sokak görünümü, cephe ve giriş için:** Google Maps panorama adresi `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=LAT,LON&heading=H` açılır, yönlenen adresten panorama kimliği (`!1s<panoid>!`) alınır, düz görüntü `https://streetviewpixels-pa.googleapis.com/v1/thumbnail?cb_client=maps_sv.tactile&w=900&h=600&pitch=0&panoid=<id>&yaw=<derece>` ile bakılır. Arka plan sekmesinde 3B panorama çizilmez ama bu düz görüntü çalışır. Yedek kaynaklar: Yandex panoramaları, İBB Panorama, Isometric Istanbul (İBB 3B modeli). İBB'nin ortofoto ve LOD2/3 bina modelleri ücretli.
   - **Yeri kullanıcıdan ekran görüntüsü bekleyerek değil, sokakta gezerek bul** (proje sahibinin isteği): tarayıcıda Google Street View'ı aç, oklarla sokak sokak ilerle, binayı bulunca her cephesine ayrı noktalardan bak.
   - Google Maps yetmezse ya da açılmazsa Instant Street View: `https://www.instantstreetview.com/@LAT,LON,<yön>h,<eğim>p,1z` (çerezleri reddet). Enlem/boylam 3. maddedeki formülün tersiyle bulunur. Bazen sokak yerine bir işletmenin iç fotoğrafını açar: küçük haritadaki sarı adamı yola sürükle. Köşedeki çekim tarihine bak, görüntü eski olabilir.
   - Görüntüler yalnız referanstır; oyuna konmaz, toplu indirilmez.
6. **Panoramayla karşılaştır:** Oyun kamerasını panoramanın tam konumuna ve yönüne koy. Oyunda yaw ile Google heading dönüşümü: kamera yönü `−(sin yaw, cos yaw)` = `(sin h, −cos h)`.
7. **Mimari doğruluk kontrol listesi:**
   - Bina gerçek ayak izinde mi (findSpot ile "yakında boş yer" değil)?
   - Kat sayısı doğru mu (OSM `building:levels`, ilanlar, fotoğraf)?
   - **Bir binada birden fazla işletme varsa her birinin hangi cepheye baktığı ayrı ayrı kontrol edildi mi?** (Gloria yola, Opet market benzinliğe bakıyordu; ilk sürümde ikisi yanlışlıkla aynı cepheye konmuştu.)
   - Dükkân ayrı bina mı, bir plazanın zemin katı mı? (McDonald's, Keleş Plaza'nın zemin katıydı.)
   - Girişler doğru cephede mi? Yokuşta yere oturuyor mu?
   - Tabela yerden görünüyor mu? (Pergola çatısının arkasında kalıyordu; yükseltildi.)
8. **Telefon önce gelir:** Doku 512 px (CC0, `assets/tex`, emeği geçenlere yaz), parçalar birleşik, önce ve sonra `zPerf`.
   - **Mobil bellek ve grafik kurtarma** için [Dev 4–6 yöntemlerine ve test listesine](MOBIL-VE-PC.md) bak. Telefonda Düşük veya Orta seçilir. MSAA kapalıdır. WebGL kaybında otomatik yenileme yoktur. Önceki Chromium testinde yaklaşık 1 GB JS belleği ve geometri sayısında 45’ten 530’a artış gözlendi. Bu eski ölçümü iPhone’un bellek sınırı olarak kullanma.

## 3. Çizim kuralları (ihlali titreme, yırtık ya da FPS kaybı demek)
- **Zemin katmanları en az 1.5 cm arayla.** 1 cm uzaktan titreşiyor. Kullanılan değerler:
  - Alan katmanları 0.02–0.08 (`AREA_Y`).
  - Innovia çim 0.05, yürüme yolu 0.065, döşeme 0.08, saha zemini 0.095, havuz suyu 0.10, saha çizgisi 0.11.
  - Yol bandı 0.15 (metrobüs 0.17), kavşak zemini y − 0.01, küme dolgusu y − 0.02, kaldırım y + 0.11.
  - Patika 0.09 / 0.10 / 0.116 / 0.108.
- **Zemin üçgenleri arazi ızgarasına kesilmeli** (`triUp`, `polyFlat`, `Model.plane`). Kendi büyük üçgenini çizen bir şey araziden ayrılıp yer yer altına girer.
- **Yol işaretleri (`matDecal`):** Katman asfaltın 3 mm üstünde (`ms.position.y = 0.003`), alt katmanlar 2 mm arayla: yama ve rögar dışı 0, rögar içi +2 mm, çizgi ve ok +4 mm. Aynı yükseklikteki iki işaret birbirini yer. 3 mm kaldırılırsa yakından üçgen üçgen yırtılır (sebep: köşe noktalarının ekranda piksele yuvarlanması; düşük çözünürlükte daha kötü).
- **Köprü/rampa bantları:** Sadece gerçekten yükselen parça kesilmeden (`triEmit3`) çizilir; düz kısım araziye kesilir (`rnBand`).
- **Yazılar tek atlasta:** `invSign(x, z, y, ry, metin, w, h, arka, yazı)` + `invSignsFlush()`. `signOn` / `Model.sign` kutusu her tabelada 6 çizim yapar; 24 tabela yaklaşık 140 çizim ediyordu.
- **Model parçaları birleşik:** Düz renkli parçalar `mergeModel(m)` ile tek ağ olur; cam, tabela ve dokulu parçalar ayrı kalır.
- **Gökdelen yakın detayı:** Balkon, pencere çerçevesi gibi detaylar kule başına 40–80 bin üçgen ediyordu. Bina kaydına `hd` (detay yüksekliği, Innovia'da 16 m) verilir.
- **Yokuş:** `building()` binayı merkez noktasından oturtur (`tb`), eğilmez; altında temel duvarı var. **Yere değen ekler (kapı, basamak, saçak, yol) binaya değil yerel zemine bağlanır**; binaya bağlanınca saçak havada asılı kalıyordu.
- **Tek satırlık kodda satır sonuna `//` yorum koyma**, arkasındaki kodu yutar (üç kez oldu). Yorumlar `/* */` ile.
- **Yeni fonksiyon adı vermeden önce ara:** `courtTex` zaten vardı, çakıştı.

## 4. Dedektörler (ne zaman, nasıl)
| Araç | Ne bulur | Nasıl |
|---|---|---|
| `zScan(x, z, R)` | Zemin çakışması (aynı yükseklik / kesişme / 1 cm'den yakın), çizgi yırtığı (zemin çizginin üstüne çıkıyor), çizgi üst üste (aynı yükseklikte farklı renkli işaretler) | `?debug=1` (yaklaşık 3.5 dk yükleme), F8 / F9. Kaynak satırı `ZS.cells` + `DTAG.names[etiket]`. Bütün harita: 500 m'lik 462 kare. |
| `zShot({max, lift, w})` | Ekran kartı kaynaklı çizgi yırtığı (her kare iki kez çizilir, fark eden piksel) | Debug gerekmez, ~1 dk. `lift:0` yamasız, `w:128` düşük çözünürlük. |
| `zOverlap(x, z, R)` | Bina yola veya kaldırıma taşıyor mu (m²) | Debug gerekmez. |
| `zPass(liste)` | Site kapılarından yürüme ve araba hattı çarpışma çizgisine takılıyor mu | Debug gerekmez. |
| `zPerf(bakışlar, true)` | Sabit bakışlardan çizim / üçgen / FPS | `true`: araba ve yaya gizli, tekrarlanabilir. **Tarayıcı paneli görünür olmalı**, gizliyse FPS yanlış. |

Sonuçları okurken:
- Çizgi katmanı (`polygonOffsetUnits === −16`) ile asfalt arasındaki "AYNI" sonuçları kasıtlı, hata değil.
- Yokuşta toprağa gömülen bina detay kaidesi (0.5 m kutunun üstü) görünmez, hata değil.
- Refüjün metrobüs çizgisinin üstünde olması doğru.

## 5. Tarayıcıda test tuzakları
- Oyun menüde bekliyorsa ışınlanma hata verir; önce misafir girişi (nick boş + "Tek başına gez").
- Yükleme bitmeden ışınlanırsan eski yerin görüntüsü kalır; yükleme sonrası birkaç saniye bekle.
- Gizli veya arka plandaki sekmede oyun döngüsü ve WebGL durur: test sekmesini öne al, bitince kullanıcının sekmesini geri öne getir.
- **Kullanıcının oynadığı sekmenin üstüne katman (uydu vb.) koyma**; ayrı sekme aç.
- Saat ayarı: `window.__todH = 13` (öğle); bitince `null`.
- Grafik kalitesi: `localStorage.bdz_q` = `orta` / `dusuk`; test bitince eski haline al. Orta ve Düşük'te test et.
- Uzak landmark grupları (`lmGroups`) oyuncuya uzaksa gizlenir; havadan çekimde görünmeyebilir, yanına ışınlan.
- `git stash` sonrası dosya CRLF'ye dönebilir; Python ile değiştirirken satır sonlarını normalize et.
- `game.js` değişti ama oyun eskisi gibi görünüyorsa tarayıcı önbellekten açıyordur: `index.html` içindeki `?v=` sürümünü artır.
- `zPerf` ışınlar ve en üstteki zemine kondurur: tünel içini ölçmek için `me.x/z/y`'yi elle ver. Önce/sonra karşılaştırması için `git stash` ile eski sürümü aynı bakışlardan ölç.
- Havadan ya da tünelden bakış için `renderer.render`'ı saran geçici kamera kullan (`window.__cam = [x, y, z, bakılanX, bakılanY, bakılanZ]`, arazi kayması `terrH(x,z) - TERR.P[3]` eklenir); oyuncu yerine bırakılınca düşebilir, `me.y`'yi ver.
- Oyuncu gibi sürüş testi: `addCar` + `enterCar` + `keys.KeyW = true`, şeritte tutmak için yalnız yön düzeltilir; yükseklik ve hız günlüğü rampada kesinti, duvar ya da uçurum olup olmadığını gösterir.

## 6. Yapılanlar (kod ve veri nerede)
- **Zemin titremesi:** kavşak, dolgu, tünel, göbek, patika, su ve mekân zeminleri ayrıldı ve ızgaraya kesildi.
- **Yol işaretleri:** 3 mm kaldırma; yama, rögar ve çizgi 2 mm arayla (bütün harita 1024 m² → 0); dönüş okları gidiş yönüne göre ve şeride sığar; zebra asfaltın gerçek genişliğinde (`E.HL` / `E.HR`).
- **Innovia 2/3/4:** `INV` (OSM site sınırları, kapılar, harita sınırı dışındaki kuleler, uydudan ölçülen havuzlar ve spor alanı, blok adları), `innoviaBuild`. Kapılar oyundaki yolların site sınırını kestiği iki noktada.
- **Perlavista kavşağı:** `opetGloria`, `mcdPlaza`, `perlaEntrance`; arkadaki yarım Arluxia `invSkeletons`.
- **Belediye E-5 alt geçidi:** `BLT` (kutu: eksen, uçlar, yanlar, kolon sıraları), `bltBuild` (tek aç-kapa kutu: meydan kapağı, tavan + enine kirişler, kolon sırası + boyuna kiriş + bariyer, panel kaplı duvar, lambalar, ağızlar), `bltPlaza` (basket sahası, oyun alanı, yelken gölgelik, WC, saksılı ağaçlar; yerler uydudan).
  - Kutuya giren paralel D-100 yolları tek profilde iner (kutuda -6.7, ağızdan 94 m rampa). Rampadaki birleşme ve ayrılma düğümleri kavşak sayılmaz (`hi > -0.12` kuralı). Başka bir derin yolun asfaltına giren rampa duvarı çizilmez (`rnDeepIn`).
  - Metrobüsün tünel içi parçası `map.json`'da yoktu (OSM'de var), `rnBuild` içinde eklenir.
  - Ders: OSM'de tünel olan bir yolun haritada da tünel olduğunu kontrol et. Kısa devam yollu rampalar eskiden tünelin içinde yüzeye çıkıyordu.
  - Ders: çarpışmasız bir duvarı sürüş testi yakalamaz (araba içinden geçer). Her ağızda her şeridin önünde durup gözle bak. Ağız açıklığı döngüsü yolun <1 m'lik son ucunu atlıyordu; üç şerit duvarla kapanmıştı.
  - Ders: tünel kutusunun tamamı `groundH`'de delik sayılmalı. Sayılmayınca yollar arasında zemin yüzeyde sanılıyor, oyuncu meydana fırlıyor ve kamera sallanıyordu.
  - Kolon sıralarında tel çit var; çarpışma `hy` değeri zıplayarak geçmeyi de engeller.

- **E-5 (Köfteci Yusuf – TÜYAP, 2026-12-20):**
  - Metrobüs durakları (`STN_SPOTS`, `stnPlan`, `stnBuild`): peron, iki şerit arasındaki oyundaki gerçek boşluğa oturur.
  - Yaya üst geçitleri (`fbBuild`): OSM köprü işaretli yaya yolları eskiden yere çiziliyordu. Merdiven yönü boş alana göre seçilir; OSM'deki kısa kol merdivenin yönünü gösterir. Araç köprüsünün üstündeki ya da yanındaki kaldırım çizilmez.
  - TÜYAP ve harita kaynağında eksik büyük binalar: `EXTRA_B`, `tuyapBuild`, `tuyapFront`.
  - E-5 kesiti: beton New Jersey bariyer, ağaçsız kenar, `e5Gantries` tabela köprüleri.
  - Marmara Park, Migros AVM, CarrefourSA ve Koçtaş cepheleri (`B.marmara`, `B.migros`, `AVM_STYLE`).
  - Zebra ve trafik ışığı yalnız OSM'deki gerçek noktalarda (`assets/crossings.json`, `XING`).
  - Optimizasyon:
    - Düşük'te MSAA açık; bilgisayar Orta'da efekt yolunda 2x.
    - Masaüstünde otomatik çözünürlük düşürme oturuma özeldir, alt sınırı %70’tir. Mobilde [kademeli ölçekleme](MOBIL-VE-PC.md) uygulanır.
    - Üçüncü şahısta `near` 0.5.
    - Tabelalar tek atlas.
  - Ders: büyük yapılar için önce `B`/`LANDMARKS` içinde özel kod var mı bak (Marmara Park, Migros ve Bauhaus'ta vardı; yeni eşleştirme hiç çalışmadı).

- **Orta kalitede 60 FPS + hareket bulanıklığı (2026-12-20, AMD Radeon tümleşik, 1920×1080):** `tools/fpsbench.js` ile ölçülür.
  - Tam çözünürlükte sabit bakış: merkez 34 → 57, E-5 42 → 60, Innovia 49 → 58 FPS. Şehirde 130 km/s sürüş 32–37 → 54–59.
  - Son işlem tek geçiş (`TONE`): bulanıklık + parlama + ton eşleme + renk. Ders: `EffectComposer` tamponları MSAA'lıysa araya giren her tam ekran geçiş yeniden çözülür; sahne tamponuna geri yazma.
  - Arazi ve deniz en son, `LessDepth` ile çizilir (önce çizilince yol ve binanın altındaki pikseller boşa hesaplanıyordu).
  - Ekran dışındaki karakter donar (`rigOff`, yalnız gölgesiz kalitede): 21 yaya kadrajda olmasa da ~350 bin üçgen ediyordu.
  - `dynQual`: Orta'da 60'ın altında sahne tamponu %5'lik adımlarla en az %75'e iner, rahatlayınca çıkar. "FPS düşünce otomatik ayarla" kapalıysa çalışmaz.
  - Bulanıklık (`stepBlur`, efekt zincirinde `GFX.blur`, hafif yolda `GFX.liteBlur`) kameranın hareketinden hesaplanır; nişan alırken, foto modunda ve duraklatınca kapalı.
  - Ders: tarayıcının JS profilcisi 16 ms'de bir örnek alıp kareye kilitlenebilir, yanlış suçlu gösterir. Kronometreyle doğrula. Aynı anda iki ölçüm betiği çalıştırma.
- **Takılma avı + Yüksek hızlandırma (2026-12-20, aynı bilgisayar):** sabit rotada sürüş: `await (await import('./tools/fpsbench.js')).surus()` (merkez → E-5, 130 km/s). Ortalama FPS takılmayı gizler; `gec33` ve `kotu` sayılarına bak.
  - Orta (otomatik çözünürlük açık): 57,7 → 57,8 FPS, ama çözünürlük %75 yerine %90; 36 ms'yi geçen kare 13 → 4, en kötü kare 100 → 50 ms. Yüksek (tam çözünürlük): 23,6 → 36,3 FPS, en kötü 117 → 67 ms.
  - `warmUp`: gölgelendiriciler oyuna girerken derlenir. Işık sayısı programın anahtarında olduğu için önce farlar ve arabalar yaratılır.
  - Hazırlık işleri (`stepIdx`, `stepDetailJob`, yaya, tabela, dükkan içi) küçük dilimlere bölündü ve geç kalan karenin ardına binmez (`lagN`).
  - Uzak sade modeller: araba 75 m'den sonra iki ağ (`carLo`), karakter 25 m'den sonra (`loGeo`), balkon demirleri 85 m, trafik direkleri 450 m, vitrin arabaları 180 m.
  - Ders: `GTAOPass` her karede bütün sahneyi iki kez geziyordu (13 bin nesne, 6 ms). Kütüphane geçişlerinin işlemci süresini de ölç.
  - Ders: tümleşik kartta işlemci ve ekran kartı aynı gücü paylaşır. Eski/yeni karşılaştırmasını aynı fiş durumunda, aynı `bdz_gfx` ayarıyla, arka arkaya yap; koşudan koşuya birkaç FPS oynar.

## 7. Açık işler (bilinen, henüz yapılmadı)
- (Yapıldı, 2026-12-23) Sondurak: metrobüsün TÜYAP'taki yer altı dönüşü ve peronu.
- Beykent durağı: üst geçit peronun ucunun ötesinden geçiyor, perona merdiven inmiyor.
- (Yapıldı, 2026-12-20) Üst geçit merdivenleri ve asansörleri OSM'deki gerçek yerlerinde (`assets/crossings.json` st/el). Migros AVM'ye beton kaide ve iki otopark girişi, Marmara Park E-5 cephesine yaya bulvarı (sokak görünümüne göre), TÜYAP çatısına ışıklık sırtı, salon tonları ve koridor.
- Alt geçit kenarında yol katmanları arasında 5 mm var (tünel kapağı 0.130, bant 0.135, kavşak 0.140): uzaktan titreyebilir.
- Uzak mesafe titremesi (grup 3, derinlik hassasiyeti): `camera.near` 0.3 → 0.5 denenecek; sonra katman aralıkları; en son ters derinlik (three.js güncellemesi gerekir). Logaritmik derinlik telefonda yavaş, kullanma.
- Innovia blok kapıları tahmini (site içi yola bakan yüz); oyun içi işaretleme aracıyla gerçek yerlerine konacak. Innovia 3'e çevre duvarı yok.
- Kavşak refüjlerindeki sarı-beyaz bordürler ve budanmış ağaçlar yok.
- Beylikdüzü Belediyesi binası hâlâ sıradan ofis bloğu. Gerçeği koyu çatılı, güney ucunda beyaz üçgen giriş saçağı var (uydu). Cephe için ağaçsız bir panorama bulunmalı.
- Belediye alt geçidinde OSM'deki doğu ana yol ile metrobüs şeridi yanlamasına ~3 m üst üste biniyor (tünel dışında da öyle).
- Alt geçit içinde kapalı alana rağmen şehir çiziliyor (görünmezlik ayıklama yok): içeride 225 çizim / 800k üçgen / 44 FPS (Orta).
- Harita editörü ve işaretleme aracı (kullanıcı oyunda gezip nokta işaretler, veri dosyaya düşer) konuşuldu, yapılmadı.

## Karakter ve gerçek kıyafet (Blender)
- Oyuncu karakteri `assets/chars/kiyafet.glb` (kadın: `kiyafet_k.glb`) giyer (tişört, siyah bomber, kot, ayakkabı). Dosya elle düzenlenmez: kaynağı `tools/karakter/kiyafet.py` (depo kökünden `blender --python ...`), sonra `py tools/karakter/paketle.py` (yarıya küçültür, `kiyAc` açar). Oyunda `kiyParca` hangi parçaların giyildiğini seçer, `rigKiyafet` takar; yayalar ve birinci şahıs kolları boyalı eski kıyafette (`rigBodyMat`).
- Kumaş gövdeden türetilir, aynı iskelete bağlı kalır. Vücut tipi şekli (`RIG_SEKIL`) kumaşı **alttaki gövdenin yönünde** kaydırmalı (yön, kumaşın uv'sinde yazılı); kumaşın kendi normaliyle kayarsa etek ve fermuar dağılır. Bu yön komşularla ortalanır; ham gövde yönü kasları taşır ve iri vücutta ceketi buruşturur. Kalın kumaş önce kabartılıp uzun yumuşatılır, ceketin fermuarı ve iç tişörtü ceketin yönünü kullanır.
- Kıyafetin altındaki ten çizilmez (`ten`, `kol`, `el` yalnız görünen yerler): hem delinme olmaz hem üçgen artmaz.
- Her değişiklikten sonra beş vücut tipini, yürüme/koşma/oturma/nişan pozunu, **önden ve arkadan** oyunda bak; Blender'da düzgün duran parça oyunda vücut tipiyle bozulabilir.
- Tip ve desen renkten türetilmez (pantolon rengi değişince tipi değişiyordu): oyuncuda `pst`/`pat` sabit. Yeni menü yapılınca seçenek olarak eklenir.
- Blender MCP güvenli modu: `os`, lambda ve fonksiyonu parametre olarak çağırma yasak; betik buna göre yazıldı.
- Kadın kıyafeti ayrı çizilmez: erkek parça `kadin()` ile kadın iskeletine taşınır, gövdenin dışına itilir. Yeni kıyafet yalnız erkek gövdeye yapılır, kadını betik üretir.
- **Menü** (`renderStyle`, `KIY_KAT`): 1. aşama vücut, 2. aşama kıyafet (dış giyim, iç giyim, pantolon). Yeni kıyafet eklemek: `kiyafet.py`'ye parça (`KIYAFET`, `KOFF`) + `gorsel.py`'ye çekim (`ISLER`) + `KIY_DIS`/`KIY_IC`/`KIY_PAN` + `KIY_KAT` satırı; satılıksa `pk` ve `STYLE_PRICE`. Resimler açık renk çekilir (`assets/ui/kiyafet`), seçilen renk üstüne çarpılır: her renge ayrı resim gerekmez.
- Tişört rengi ceket varken `in`, yokken `sh` alanında durur (`icK`); kayıt ve online biçimi değişmedi.
- İri vücutta kollar `KOL_DIS` kadar dışa açılır; yürürken kolları içeri çeken ayar iri vücutta eli uyluktan geçiriyordu.
- FPS ölçerken Blender'da animasyon oynatma kapalı olsun: aynı sahne 60 yerine 30 FPS ölçüldü.
- Gövdeden türetilen parçada `custom_normal` silinir: kalırsa kumaş düz olsa bile ışık altındaki kası gösterir. Şekil düz ama gölge bozuksa önce normale bak.
- **Giyilen her şey tek ağda birleşir** (`kiyBirles`, renkler paletten): parça parça çizilince 4 oyuncuda 4-7 FPS gidiyordu, birleşince eski boyalı kıyafetten hafif oldu. Yeni malzeme adı `RENK`'e eklenmeli (en çok 16).
- Ceket altında iç giyimin yalnız görünen önü (`ic_*`) çizilir ve geri çekilir; tamamı çizilirse uç verir.
- Uzun etek (palto) uyluk kemiklerine bağlı (`ETEK`); kalçaya bağlı kalırsa yürürken bacak kumaştan çıkar. Palto ve takım göğüsten kalçaya düz iner (`DUZ`), yoksa beli sıkıp popoda açılır.
- Koyu kumaşta yaka aynı renkte kaybolur: `kiyRib` yakaya ayrı ton verir.
- Blender gizli nesneyi dışa aktarmaz; dosya yarım çıkarsa oyun o parçasız açılır. Aktarımdan sonra dosya boyuna bak.
- Gardırop: `gardirop()` (U tuşu, ekrandaki askı düğmesi, Esc menüsü). Mağaza/gardırop mantığı: `tools/karakter/menu_sinama.js`.
### Hızlı çalışma dersi (atölye)
- Oyun testlerinin süresi oyunun açılışına gidiyordu (28,6 sn, 22'si şehir). Atölye bir kez açılır, 13 görüntülük tur 10 sn sürer. Önce atölyede bak, bitince bir kez tam oyunda, telefonda ve online sına.
- **Üst gövdeye klip bindirirken** kalça başka klipte oynuyorsa (koşu) bel kemiğine kalçanın tersi verilir (`klipPoz` `dik`); yoksa bütün gövde kalçayla savrulur (yumrukta 29° yatma). Ölçüt: omuz çizgisinin yatması ve başın yana gidişi, düz koşuyla aynı olmalı.
- **Araç içi:** tarif, ölçüler ve düşülen hatalar [ARAC-ICI.md](ARAC-ICI.md). Özeti: şekli fotoğraftan nokta nokta ölç, tutuşu hesapla (hazır poz değil), en kötü parmağı ölç, kabini en önce çiz.
- Windows'ta `fs.watch` dosya yalnız okununca da haber verir: değişiklik saatine bakmadan yenileme yapma.

### Yeni gövde ve hareket dersleri (Dev 52)
- **Hareketi oyuncunun kamerasından ve gerçek hızında eskisiyle yan yana koy.** Koşu yandan kare kare güzeldi, ama oyun 9 m/sn koşarken klip 6 m/sn'ye göre yapılmıştı: bacaklar pervane gibi döndü, arkadan eskisiyle aynı göründü, kullanıcı "aynı şekilde koşuyor" dedi. Önce hareketin hızını oku, sonra klibi o hıza göre kur.
- **Kumaşı düzlemle kesince** kenarda ince üçgen kalır, kenar düzeltilince katlanıp koyu diş gibi görünür: kesikteki yakın köşeleri birleştir (`remove_doubles` 3,5 mm), içerideki sıraları da gevşet. Yakayı iki düzlemle değil tek eğri işleviyle kes.
- **İç kıvrımın dokusunu pişirme:** ışın içeriye çarpıp kararıyor. İç köşe, dış kenarın doku noktasını kullansın.
- **Yapay zekâ modelinde el ile kol farklı renkte gelir:** renk tonunu kolunkine çek, parlaklığı bilekten geçerek eşitle. Koyu teni palet rengiyle doğrudan çarpma, kiremit kırmızısı olur (`ykTenRenk`).
- **Aksesuarı (şapka, gözlük) kemiğin bağ matrisinden yerleştir,** o anki pozdan değil: bekleme hareketi 10 cm kaydırıyordu.
- **Biniş gibi eşyaya değen hareketi** açılarla değil hedef noktalarla yaz (ayak yere, el kola) ve zamanın saf işlevi yap: ters oynar, ağda taşınır, istenen anda dondurup resmi çekilir.
- **Ayak kayması ölçerken** yalnız tarağın yerde olduğu kareleri say; kaldırım basamağı ve ayağın kalkışı sayıyı şişirir.

## Silah, yumruk ve canlılık
- Silahlar: `tools/silah/silah.py` (pencere açmadan: `blender -b -P tools/silah/silah.py`), sonra `py tools/karakter/paketle.py assets/chars/guns.glb`. Parçalar: gövde, şarjör, sürgü (`surguAnim` oynatır).
- Tutuş `GUN_HOLD` (el yeri, yönü, parmak bükülmesi), duruş `GUN_AIM`. İki kamerada aynı eller kullanılır.
- Yumruk ve darbe yeme gerçek kliplerden (`rigTek`, `klipPoz`), hasar yumruk uzanınca iner (`punchHit`).
- Ses dosyası yok: `sesBuf` hesaplar. Dururken bakış `stepBakis`, göz kırpma `RIG_GOZ`.
- Şarjör değişimi `RELK` (silahın ekseninde); el, yatan silahla birlikte döner. Nişan çizgisi `gez` (silah üstündeki yükseklik).
- Sesler kulakla değil ölçüyle ayarlandı (süre, şiddet, tizlik zamanla). Ses yapısını değiştirirsen `sesBuf`'u Node'da çalıştırıp ölç: bozuk (NaN) örnek olmamalı.
- Denenmedi: gerçek iki cihazla online (tarayıcı panelinde WebRTC bağlanmıyor); yumruk mesajı `pn`, eski sürüm bilmezse görmezden gelir.
- FPS ölçerken arkada ekran kartı kullanan uygulama olmasın (ChatGPT uygulaması %38 kullanıyordu).

## Araba modelleri: Mercedes CLA dersleri (kusursuz araba örneği)
- **Önce modelin kendi çizgilerini ölç.** Uzaktan dar açılı (fov 7.5) yan çekimde 1 px ≈ 6 mm; kapı çizgileri, kollar ve teker kemeri oradan okunur. CLA'da oyunun kestiği B direği 25 cm yanlıştı (-0.42, gerçek -0.175), arka kapı kemeri izlemiyordu. Artık `CAR_SPECS.<tip>.kapi` = `{zF, bp, zR: [[y, z], ...] basamaklı arka kenar, kol, kolY}`; el modelin kendi koluna gider, eklenen gümüş kollar çizilmez.
- **Model içinde boya grubuna düşmüş iç parçalar** (eski koltuk, raf, kapı içi) kabin içinde araba renginde görünür: `icKutu` kutularındaki boya üçgenleri atılır (`triAt`). Kapı içi x 0.60-0.80'de; döşeme ancak bu temizlenince görünür.
- **Izgara/logo boyaya düşmüşse** (renk değişince ızgara da kızarıyordu): `izgara: [[cx, cy, rx, ry, renk, derinlik]]` önden bakışta bölge; üçgenler sabit renkli detaya taşınır (`izgaraAyir`). Bölgeyi önce Python'da önden derinlik haritası çizerek seç (küçük üçgen = ızgara). Logo şekli dokudaysa geometri düz kubbedir: üstüne krom halka + kollar koy (`yildiz`).
- **Teker izi:** varsayılan `W/2 - 0.2` modelde tekeri 10 cm içeride bırakıyordu; çapraz bakışta arka teker öne kaymış görünür. Kemer merkezi doğruysa (aks yüksekliğinde gövde boşluğunun ortası) sorun izdir: `lib/jant.js` `TEKER` ikinci değeri (lastiğin dış yüzü) ile çamurluk hizasına al.
- **İç mekân Blender'da** (`tools/arac/cla_ic.py` -> `assets/cars/cla_ic.glb`, paketle): oyunun koltuk/direksiyon/ekran noktalarına (`G.seats`, `G.sw.M`, `pano.dashP/navP`) göre yapılır, böylece binme animasyonu ve ekranlar değişmeden çalışır. Kapı döşemesi ayrı parça (`ic_kapi`), kapıyla açılır. Döşemenin üst kenarı camın içinde ve bel çizgisinin altında kalmalı, yoksa yandan siyah şerit görünür; C direği gibi gövdenin daraldığı yerleri dışarıdan çapraz çekimle kontrol et.
- **Blender malzemesi:** dışa aktarım `diffuse_color`'ı değil Principled `Base Color`'ı yazar; ikisini de ver, yoksa parça oyunda beyaz çıkar. Koltuk sırtı eğimi bu eksende eksi açıdır (artı açı öne yatırır).
- **Renk sınırı resimde durmaz, modele kesilir** (Dev 49, `tools/arac/keskin.py`). Kabartma kayıplı sıkıştırılmaz: %98 kalitede bile yüzey 2 dereceden çok oynar, parlak boyada kare kare görünür. Yer kazanmak için basamağı büyüt (4), kayıpsız kal.
- **Ölçüm betiğini süresinden önce kesme:** 30 sn'lik `hiz.js` 27 sn'de kesilince "Target crashed" yazar, model bozuk sanılır. İki ağır testi aynı anda çalıştırma.
- Jant ve lastik: `lib/jant.js` (Dev 48). `T` tasarım ölçüleri, `TEKER` arabaya bağlar; `jant.js` ile yandan, yerden ve direksiyon kırıkken bakılır.
- **Sürücü görüşü:** tavan döşemesinin ön kenarı ön camın üst kenarında olmalı (CLA'da z 0.02); z 0.22'deyken göz hizasının 3° üstündeydi ve camın üst yarısını kapatıyordu. Güneşlik ve ayna da camın üst kenarına. Modelin cam altında kalan eski aynası ve tavan çerçevesi de `icKutu` ile atılır (dış tavan 1.30 m üstü, dokunma). Kontrol: FPS'te yol, ağaç ve gök görünüyor mu.
- **Izgara bölgesi** çerçevenin tam içine oturmalı (üs 4, düz üst kenar); geniş tutulunca tampon üçgenleri de siyaha döner, "bir şey bulaşmış" gibi görünür.
- **Foto modunda araba içi:** yakın düzlem 0.3-0.5 m iken 15 cm ötedeki tavan döşemesi çizilmiyor, cam tavandan gök görünüyordu; foto modunda `setNear(0.1)`. İç mekânı hem FPS'ten hem foto kamerasından (yukarı ve yanlara bakarak) kontrol et. Tavan döşemesi önde ön cama, yanlarda yan camın üst kenarına değmeli, yoksa aradan ışık sızar.
- **Modelden iç parça silerken dış kabuğu delme:** düz kutu (y < sınır) tavanın alçak kenarlarını ve ön cam arkasındaki tavan şeridini de siler; dışarıdan basamaklı koyu lekeler ve delik olur. Tavan/cam altı için kutunun 7. değeri 1 (`triAt`): 5 cm hücrede en yüksek boya (tavan) ve ön/arka cam ayrı tutulur; tavanın 2 cm, camın 2.5 cm altından derindekiler silinir, cam çerçevesi kalır. Yan camları kabuğa katma (üst kenarları tavana kıvrılır). Silmeden önce Python'da üstten/yandan "silinecekler kırmızı" çizimi yap; kırmızı dışarıdan görünüyorsa kural yanlış. Siyaha boyamak da denendi: cam kenarında testere dişi oldu, vazgeçildi.
- Arka kafalık arka cama göre: cam yüksekliğini ölç (CLA'da z -1.5'te 1.13), kafalık 10 cm altında kalsın; dışarıdan üstten çekimle kontrol et.
- **Cam yansıması büzüşükse** önce camları gizle (altı temizse sorun camın kendisi). Sketchfab camlarında normallerin bir kısmı ters/çerçeveye yaslanık olabiliyor: `camNormal` ön/arka/tavan camında yüz normallerini yukarı çevirip aynı noktada ortalıyor. Ölçü: normal.y < 0 olan köşe sayısı 0 olmalı.
- **Kapı ölçümü aracı:** oyun açıkken konsolda `await import('/tools/arac/yan.js'); await __yan('corolla', 'ad', { pid: true })` düz yandan cetvelli (1 px 2,5 mm) görüntü indirir; `pid: true` kapıları renkli gösterir, yeşil nokta elin gittiği kulp. Corolla'da B direği 14 cm yanlıştı (-0.326, gerçek -0.185).
- **Çapraz arka kenar:** basamaklı kesim (`zR` basamakları) kapı açılınca gövdede beyaz merdiven bırakıyor. Kenar çaprazsa `kapi.egri: [[y, z], ...]` (y azalan) ver: aradaki düz çizgiyle sınıflanır, kesim düzlemi konmaz, modelin kendi derzi kesimi verir.
- **Kapı yüksekliği:** oyun kapıyı belin 4,5 cm üstünden keser; modelin bel çizgisi alçaksa arka kulp gövdede kalır. `kapi.ust` (camın altı) ve `kapi.alt` (eşik derzi) ile ölçülen değerleri ver.
- **Bir şey havada duruyorsa iki ayrı sebep ara (Dev 50):** önce basılan yükseklik çizilen zeminle aynı mı (`tools/gercek/zemin.js`), sonra altında temas gölgesi var mı. Kullanıcı sanayiyi gösterdi, aynı kusur beş dükkanda çıktı.
- **Uzaklık sınırları karesiyle yazılır** (`d2` ile karşılaştırılanlar). Otoparktaki sınırın karesi unutulmuştu, aylarca 5 m ötedeki arabalar yırtık göründü.
- **`terrFlat` komşuyu bozar:** kullandıktan sonra bütün `PLOTS` düz mü diye ölç.
- **Sabit arabalar (galeri, sanayi, menü)** arazide gölgelendiriciyle kayar; trafik örnekleri ortak cam/iç/teker malzemesine `NOTERR` ekler. Aynı malzemeyi paylaşınca uzaklaştıkça kasa tekerden ayrılıp kalkıyordu: `staticCar` her malzemenin `NOTERR`'siz kopyasını (`stM`) kullanır. Ölçü: sabit arabada `NOTERR` taşıyan parça 0 olmalı.
- **Bütün arabaların kapıları ölçüldü (2026-12-21):** Egea/taksi, Clio, 408, Hilux, Punto, XC90, Proace, dolmuş. B direği çoğunda 10-16 cm yanlıştı. 3 kapılı Punto: `kapi.iki` (her yanda tek uzun kapı). Dolmuşun şoför kapısı ön kenarda teker kemerini izler: `kapi.onEgri` (ön kenar çizgisi). Hilux kasalı sayıldığı için (`S.bed`) arka kapısı açılmaz, ön kapısı ölçüldü.
- **Far/stop camı eksikse** (Corolla'nın stopu krom görünüyordu): `lamba: [[cx, cy, rx, ry, renk, arka]]` arkadan/önden bakışta |x| ile iki yana aynalı bölge; yalnız detaydaki lamba üçgenleri boyanır (gövde sacı boyanınca büyük üçgenler lambanın altına sivri taşıyordu). Kırmızı stop `partify`'da 10/11 olur, frende yanar. Ölçü: `__yan(ty, ad, { view: 'arka', pid: true })` stoplar kırmızı görünmeli.

- **Kamera, izlediği şeyin o karedeki yerine bakmalı:** yükseklik çizimde, kamera çizimden önce hesaplanınca düz yolda fark edilmez, yokuşta kabin 10 cm zıplar. Hız = fark / süre yaparken farkın oluştuğu karenin süresini kullan.
- **"Cam boş" cam olmayabilir:** parçaları tek tek gizleyip bak (`layers.mask = 0`). CLA'da camın arkasındaki tavan döşemesiydi.
- **Ölçüm aracını da ölç:** yolun yerini bir kare geriden alan araç 60 karede olmayan 5 cm'lik sıçrama gösterdi.
- **Hızlandırma da görüntü sınavı ister:** `deliksiz` bütün tünelleri kapattı, FPS sınavları geçti, kimse tünele bakmadı. Zemine ya da çizim koşuluna dokununca `tools/gercek/tunel_ust.js` çalıştır.
- **Yolda duvar, boşluk ya da iç içe şerit görürsen önce veriye bak:** gerçek orta çizgiler oyundaki genişlikten yakın olabilir. Çizimi yamamak yerine çizgileri `tools/overture/e5.py` gibi ayır, sonra `yoltara.js` ile say.
- **Kısa duvarın da boyu olmalı:** çarpışma çizgisine yükseklik (`th`) vermezsen mermi boşlukta durur, oyuncu "görünmez duvar" der.
- **Sayı temiz çıkınca bir de yukarıdan bak:** duvar sınavı 10 bin noktada tek boşluk buldu, o noktanın resmi ise sınavın hiç aramadığı kaldırım parçalarını gösterdi. Yeni kusuru elle yamamadan önce onu bütün yolda arayan sınavı yaz (`tools/atolye/e5_yuzey.js`).
