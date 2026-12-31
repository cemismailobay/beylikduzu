# Beylikdüzü: Açık Dünya — Claude için çalışma rehberi

Tarayıcıda çalışan açık dünya oyunu, gerçek Beylikdüzü haritası. three.js r160 (lib/), PeerJS ile en fazla 4 kişi online.
Canlı: https://cemismailobay.github.io/beylikduzu/ (GitHub Pages, `main` dalından otomatik yayın).
Kod neredeyse tamamen tek dosyada: `game.js` (~5.5k uzun satır). `index.html` = arayüz/CSS. `map.json` = harita verisi.

## Kurallar (proje sahibi İsmail'in isteği)
- Kullanıcıyla Türkçe, samimi konuş. Her değişiklikten sonra hangi dosyada/bölümde neyi neden değiştirdiğini kısa maddelerle yaz.
- Çalışan mekanikleri bozma; yalnız ilgili sistemde hedefli, temiz değişiklik yap.
- Birden fazla kişi çalışıyor: kendi dalında (branch) çalış, PR aç. Başlamadan `git pull` ve aşağıdaki kontrol.
- Her yayında `index.html` içindeki `game.js?v=...` sürümünü artır (önbellek). `map.json` değişirse onun `?v=`'sini de artır.
- Sürümü artırdıktan sonra `node tools/sehir/paketle.js` çalıştır ve `assets/sehir/` değişikliklerini de commit'le (telefonun ve bilgisayarın hazır şehir paketi, sürüme bağlı). Unutulursa cihaz şehri eskisi gibi kendisi kurar: oyun bozulmaz ama iPhone'da bellek dolabilir. Şehri değiştirip sürümü artırmazsan sitede eski şehir görünür; yerel sunucuda bilgisayar paketi kullanmaz (`?bolge=1` açar).

## Her geliştirmede mobil ve bilgisayar desteği

Başlamadan [mobil ve bilgisayar geliştirme rehberini](docs/MOBIL-VE-PC.md) oku. Bu ilkeleri yeni özelliklere, modellere ve hata düzeltmelerine uygula.

- Her eylem için dokunmatik ve klavye/fare kullanımını birlikte tasarla. Telefon ve bilgisayarda aynı dünya, fizik ve çok oyunculu oyun kuralları korunmalı.
- Bilgisayarda görsel kaliteyi, mobilde kararlılığı ve akıcılığı koru. Telefonu hızlandırmak için yüksek masaüstü profilini kısma. `PHONE` ile `IS_TOUCH` ayrımına dikkat et.
- Değişiklikten önce çalışan sürümü arşivle. Sonra iki platformdaki sonuçları, gerçek cihazda denenmeyen noktaları ve geri dönüş yolunu bildir. Yeni ölçümlerle rehberi güncelle.

## KUSURSUZ: hedef ve öğrenilenler (önce bunu oku)
Proje sahibinin hedefi oyunun **kusursuz** olması. Ayrıntılı rehber, kaynaklar, tuzaklar ve açık işler: **[docs/KUSURSUZ.md](docs/KUSURSUZ.md)**. Yeni bir ders öğrendiğinde oraya ekle. En kritikleri:
- **Önce ölç, sonra yap, sonra tekrar ölç** (dedektörler + `zPerf`). Tahminle "düzeldi" deme; kök nedeni düzelt. Oyuncu gibi, durulan yerden ileri geri yürüyerek bak.
- **Gerçek yerler:** haritadaki gerçek ayak izine koy (findSpot değil). Kaynaklar: OSM + uydu (yer ve boyut) + sokak görünümü (cephe ve giriş) + kullanıcının fotoğrafları. Bir binada birden fazla işletme varsa her birinin hangi cepheye baktığını ayrı kontrol et.
- **Zemin katmanları ≥ 1.5 cm arayla** ve arazi ızgarasına kesilmiş (`triUp` / `polyFlat` / `Model.plane`). Yol işaretleri asfaltın 3 mm üstünde, kendi aralarında 2 mm.
- **Telefon önce:** yazılar `invSign` atlasında (`signOn` tabela başına 6 çizim yapar), Model parçaları `mergeModel` ile birleşik, gökdelen yakın detayı `hd` ile sınırlı, bina dokuları 512 px. Zemin katmanları için mobil rehberdeki profil değerlerini kullan.
- Yokuşta yere değen ekler (kapı, basamak, yol) yerel zemine bağlanır, binaya (`tb`) değil.
- Tek satırlık kodda satır sonuna `//` koyma (arkasındaki kodu yutar); `/* */` kullan.

## Başlamadan: başkası çalışıyor mu?
İki kişi (İsmail ve kardeşi, ikisi de kendi Claude'uyla) aynı repoda çalışıyor; GitHub hesabı aynı olabilir, kimin olduğu daldan anlaşılır.
1. Çalışmaya başlarken kendi dalını hemen aç ve GitHub'a gönder (`git push -u origin <dal>`), adı işi anlatsın: `calisma/<kisa-konu>`. Bu, "ben bu konudayım" işaretidir.
2. Önce kontrol et: `gh api "repos/cemismailobay/beylikduzu/branches?per_page=100"` ve açık PR'lar (`gh api "repos/cemismailobay/beylikduzu/pulls?state=open"`). Main'de olmayan commit'i olan ve son ~3 saatte güncellenmiş başka bir `calisma/...` dalı varsa kullanıcıyı UYAR: "Şu an diğer tarafta <konu> üzerinde çalışılıyor (dal X, son değişiklik HH:MM). Aynı dosyalara dokunursak çakışır; bitmesini bekleyelim mi, yoksa farklı bir bölümde mi çalışalım?" Kullanıcı devam de derse, o dalın değiştirdiği bölümlerden uzak dur.
3. İş bitince PR aç; birleştikten sonra dalı sil ki "çalışıyor" görünmesin.

## Kod düzeni (game.js içinde ara)
- Arazi: `TERR`, `terrH(x,z)`. Arazi YALNIZ GÖRÜNTÜDE var: fizik dünyası düz (zemin y=0); shader her şeyi `terrH - terrFocus()` kadar kaydırır. `NOTERR` define'ı olmayan her malzeme kaydırılır. Atış ışını bu yüzden `traceBent` ile izlenir.
- Yollar: `rnBuild` / `rnDraw` / `rnTrench` (alt geçit duvarları) / `rnTrenchJoin`, `groundH(x,z,ref)` katmanlı zemin yüksekliği, `HOLE` (tünel için arazi deliği). E-5 ve metrobüs: komşu yol bilgisi `e5Yan` / `E.YL,E.YR`, trafik payı `tPay`, çizgiler `tools/overture/e5.py`, sınav `tools/atolye/e5_sina.js`, `e5_yuzey.js` ve `dortyol_sina.js` (Dev 79).
- Karakterler: `RIG` (Quaternius CC0 iskeletli modeller, assets/chars), `makeChar`, `animChar`, `rigApply`, `rigArms`, `rigAimIK` (eller silaha IK). Kemik adları: pelvis, spine_01..03, neck_01, Head, upperarm/lowerarm/hand_l|r. Karakter ileri = yerel +z, sağ = -x. Yeni erkek `RIG.yeni`, kadın `RIG.yeniK` (ilk gerektiğinde iner; ortak seçim `ykB(o)`, `yk*` işlevleri, assets/chars/erkek* ve kadin*, üretimi `tools/karakter/yeni_*.py`, kadın için `KISI=kadin`; dosya değişince `CHR_V` artar, `node tools/karakter/yon_sina.js` çalışır; Dev 61), koşusu `lib/kosu.js` (sınav `node tools/karakter/kosu_sina.mjs`), biniş/iniş `boardAt` + `binPoz` (docs/MOBIL-VE-PC.md Dev 52).
- Yüz tipleri: `lib/yuz.js` (`YUZLER`, görünümde `yz`), aynı kafayı yoğurur ve gölgelendiricide boyar, dosya inmez; sınavı `node tools/karakter/yuz_sina.mjs` (Dev 84).
- Hikâye karakterleri (Maruf, Mert, Emre, Erdem) ve menüleri: `lib/hikaye.js` (`HIKAYE`), `karakterler`, `hkMenu`, o karakterle gezme `HK_SEC`/`benLook`; üretimi `tools/karakter/erkek_sac.py` ve `hikaye_kiyafet.py`, sınavı `node tools/karakter/hikaye_bak.js [tel]`. Fotoğraflar depoya konmaz (Dev 86). Karakter değişiminde siyah kare ve donma sınavı `node tools/karakter/kararma.js` (Dev 87): gölgelendiricide eksi olabilecek sayının kuvvetini alma, `max(x, 0.0)` yaz; tek bozuk piksel parlamayla bütün ekranı karartır.
- Yaya aklı: `lib/yaya.js` (`YAY`), yol bulma işçisi `lib/recast` (Recast/Detour; kaynağı `tools/yaya/isci.js`, üretimi `node tools/yaya/kur.mjs`, sınavı `node tools/yaya/sina.mjs` ~1 sn, davranış ölçümü `tools/yaya/olc.js`). Karakter dosyası üretilince en son `node tools/karakter/sirala.mjs`. Dev 68.
- Silahlar: `WEPS`, `GUN_AIM` (nişan / alçak tutuş), `GUN_HOLD` (el kavrama noktaları, elle yazma: `tools/atolye/tutus_coz.js` çözer, Dev 62), `shoot`, `traceShot`. FPS: `vmScene`/`vmCam`, `VM`, `vmRig`, `vmArms`, `GRIP`, `RELK` (şarjör animasyonu).
- Arabalar: `CAR_SPECS`, `stepCar`, parçalı hasar `partify`/`partHit`, kapılar `doorFx`. Jant ve lastik `lib/jant.js`, boya türü `boyaTur` (docs/MOBIL-VE-PC.md Dev 48). Araba renk sınırları modele kesili (`tools/arac/keskin.py`), uzakta hafif kademe `ortaAg` (Dev 49). Temas gölgesi `temasCiz`, düzgün cam `camDuz` (Dev 50). Ayrıntılı araç içi `lib/kokpit.js` + `surucuPoz`, üretimi `tools/arac/m3_ic.py` (M3) ve ortak takım `tools/arac/kabin/` (öteki 13 araba, Dev 57); yeni arabaya başlamadan **[docs/ARAC-ICI.md](docs/ARAC-ICI.md)** oku. Arabanın o karedeki duruşu `arabaPoz` (çizim ve kamera ortak), araç içi göz `gozYeri`; rampa sınavı `tools/gercek/tunel_kam.js` (Dev 51). Fotoğraftan sıfırdan kasa, makas kapı (`makas`), dosyadan parça numarası (`kp`) ve fabrika boyası (`bo`): Aventador, `tools/arac/aventador/OKU.md` (Dev 63); dört parçaya bölünerek yapılan RX-7, `tools/arac/rx7/OKU.md` (Dev 64).
- Sürüş hesabı `lib/surus.js` (`sur`), değerleri `lib/araclar.js`, sınavı `node tools/surus/dene.mjs` (~1 sn). Bütün arabalarda arkadan çekiş: tam gazda arka teker boşa döner (`c.bos`, pay `arka`; Dev 70, 88), oyundaki sınavı `tools/atolye/cekis_sina.js`.
- Araba takip kamerası `lib/kamera.js` (`AYAR`, `takip`), game.js'te `stepKam`, `takipKam`, `gecis`; sınavı `node tools/kamera/sina.mjs`, yolda ölçüm `tools/kamera/olc.js` (Dev 94). Kural: sürerken araba hep ekranın ortasında (`ekran_yan` en çok %5). Oyun klasik kamerayla açılır (`SET.eskiKam`, `eskiDon`/`eskiYay`/`eskiKam`, 20261230g ile birebir: dokunma); akıcı olan ayarlardan seçilir.
- Trafiğin insana freni `lib/trafik.js` (`insanaYol`, `yayaFren`), sınavı `node tools/trafik/dene.mjs`, oyunda ölçüm `tools/trafik/olc.js` ve `akis.js` (Dev 75).
- Arabayla yayaya çarpma: `yayayaCarp`, `carpPed`, `stepSavrulan` (game.js), savrulan gövdenin hesabı `lib/savrul.js`, iskelete bağı `savPoz`. Sınavı `node tools/carpma/sina.mjs` (~1 sn), oyunda `olc.js`, iki oyunculu `online.js`, film şeridi `bak.js` (Dev 80). Online'da oyuncuya çarpma aynı gövdeyi kullanır: `hitPlayers`, `banaCarpar`, `me.sv` / `o.sv`; sınavı `oyuncu.js` ve `uclu.js` (Dev 92).
- Araba çarpışması ve savrulma: `carBump`, `pushCar`, `stepPushed`, `gvd*` (game.js), hesabı `lib/carpis.js`. Dokununca `node tools/carpma/araba.mjs` (~1 sn), oyunda `araba.js` ve `araba_hal.js`, iki oyunculu `araba_online.js`, film şeridi `araba_bak.js` (Dev 89).
- Biniş ve inişte baş tavanın altında kalır: `tavanKur`, `binGovde`, `binEgim`; yeni arabada ayar gerekmez. Dokununca `tools/atolye/kafa_sina.js` (Dev 85).
- Scooter: `lib/skuter.js`, sürücü duruşu `motoPoz`, trafikteki kurye `stepKurye`, üretimi `tools/arac/skuter.py` (docs/MOBIL-VE-PC.md Dev 53).
- Ekonomi/kayıt: `ECO`, `saveEco`; dükkanlar `SHOPS`; işler `JOB`; seviye `addXP`, `ACH`.
- Ofis ve 12 arabalık garaj (Keleş Plaza): `OFIS` (seviye, fiyat), `ofisCephe` (dış kapılar), `garajDiz`, `garajaKoy`, `garajdan`, `ofisAdim`; iç mekân `lib/ofis.js`, üretimi `tools/ofis/ofis.py` (Blender, ~10 dk) ve `manzara.js`, sınavı `node tools/ofis/sina.js [--tel]` (Dev 95).
- Siteler: Innovia 2/3/4 `INV` (OSM site sınırları, kapılar, harita dışı kuleler), `innoviaBuild`: kule `invTower` (building() + Innovia bantları), yarım kule `invSkeletons`, çevre duvarı/inşaat paneli `invWall`, kapı `invGate`, `mergeModel` (Model parçalarını tek ağa birleştirir). `NOGEN` poligonlarına otomatik bina/dolgu konmaz. Perlavista kavşağı: `perlaKur` (AVM, iki kule, giriş, arka cephe), `opetGloria` (Opet + girilebilen Gloria), `mcdPlaza` (Keleş Plaza + McDonald's), `noterSira`; hepsi haritadaki gerçek ayak izleri + sokak görünümü referansı (docs/MOBIL-VE-PC.md Dev 43). Belediye E-5 alt geçidi: `BLT` / `bltBuild` (tek kutu tünel, kolon sıraları, kirişler) / `bltPlaza` (üstteki meydan); kutuya giren D-100 yolları tek rampa profilinde, derin birleşmede `rnDeepIn` duvarı keser.
- İçine girilen mekanlar: `kafeKur` (bağımsız kafe, `ek` tür 5 ya da `tup` metal kabuk), `kofteciSalon`, ortak döşeme `salon`, oturma `otur`/`kalk`, `stepKafe`. Marmara Park: `marmaraPlaza`, `marmaraCephe`, `carrefour`, `bauhausKur`; Migros girişi `migrosGiris`. Metrobüs: `stnBuild`, `fbBuild`. Ayrıntı docs/MOBIL-VE-PC.md Dev 41-42.
- Telefon düğmeleri: yazısız, harita görünüşünde, yürürken çubuk parmağın altında (Dev 76), simgeler `lib/tus.js`, görünüş `#touch .tus` (index.html), duruma göre değişme `tusGuncel`, boyut ayarı `TUS_BOY` (Dev 83); yeni `PLACES` kaydına `ik` yaz. Kamera geçişi `kamArac`. Sınav `node tools/tus_sina.js`. Ayrıntı docs/MOBIL-VE-PC.md son Dev.
- Online: `net`, uzak oyuncu ve araba hareketi `lib/ag.js`, arkadaşın binişi `arkadasBin`. Kuran düşünce odanın devri `lib/oda.js` (sınavı `tools/online/devir.js`, Dev 74). Dokununca `tools/online` sınavlarını çalıştır (iki oyuncu, gecikmeli ağ). Ayrıntı docs/MOBIL-VE-PC.md Dev 46.
- Gündüz ışığı ve şekle göre gölge `lib/gunduz.js`, duvar `lib/cephe.js`, ağaç `lib/yesil.js`, hız (görünmeyeni çizmeme, doku yükleme) `lib/hiz.js`: bağlantı yerleri ve kurallar **[docs/GRAFIK-PARCALAR.md](docs/GRAFIK-PARCALAR.md)**, ayrıntı docs/MOBIL-VE-PC.md Dev 65-67. `gunduz.js?v=` numarası game.js ve beykent.js'te birlikte artar.
- Takılma: büyük resmi `TextureLoader` ile değil `resimAc` ile aç; şehir karesinin ağır hesabı işçide (`lib/goz.js`, numarası `hiz.js` ve `sehir.js`'te birlikte artar); PC'de sürüm karşılaştırma `tools/arac/olc/pc/surumler.js`, bellek sızıntısı `tools/arac/olc/bellek.js` (Dev 93).
- Gece ışıkları: `lib/beykent.js` (yanan pencere, ara sokak lambaları, zemin ve kaporta yansıması), hazır ışık parçaları `assets/beykent`. Yol ya da bina değişirse `node tools/beykent-bake.cjs`. Ayrıntı docs/MOBIL-VE-PC.md Dev 45.
- Yol ve duvar bulucuları (bütün harita, ~30 sn): `node tools/gercek/yoltara.js` yolda duran bina/direk/ağaç ve satılık ev kimlikleri, `node tools/gercek/titreme.js` aynı düzlemde titreyen duvarlar. Yol kenarına eşya koyarken `yolBos(x, z, pay)` ile sına.
- Hata ayıklama: tarayıcıda `window.__game` çoğu iç fonksiyonu dışa açar.
- Zemin titremesi bulucu: `?debug=1` ile aç (~3 dk), F8 = `zScan()` (aynı/yakın yükseklikte üst üste binen zeminler, kırmızı direk), F9 = sıradakine git. Kaynak satırı `ZS` + `DTAG` ile bulunur.
- Mimari bulucular (debug gerekmez): `__game.zOverlap(x,z)` bina yola/kaldırıma taşıyor mu, `__game.zPass()` site kapılarından yürüme/araba hattı takılıyor mu, `await __game.zPerf([[x,z,yaw],...], true)` sabit bakışlardan çizim/üçgen/FPS (true: araba/yaya gizli, tekrarlanabilir; panel görünür olmalı). Yer katmanları en az 1.5 cm arayla (1 cm uzaktan titreşir).
- Çizgi yırtığı termometresi: `__game.zShot({max:1500})` (debug gerekmez, ~1 dk): kavşak önlerinde her kare iki kez çizilir (çizgi katmanı normal / öne alınmış), fark eden piksel = yırtık. `lift:0` 3 mm yamasız, `w:128` düşük çözünürlük dener. Çizgi katmanı (`matDecal`) asfaltın 3 mm üstündedir; kaldırma, yırtıklar geri gelir.

## Atölye (önce bunu kullan, testler saniyeler sürer)
Oyunu şehrin tamamını yüklemeden açar; dosya kaydedilince değişen işlev ve veri açık oyuna takılır, sayfa yenilenmez. Oyunun koduna dokunmaz (`tools/atolye/yama.js` yalnız sunarken ekler), siteye etkisi yoktur. Kullanıcı `Atolye.cmd` ile açar: Karakter, Araba, Harita sekmeleri.
```
node tools/atolye/atolye.js                 # sunucu :8090 (kullanıcı penceresi: --ac, aynı Wi-Fi'daki telefon: --telefon)
node tools/atolye/atolye.js --gizli [--yer=perla,300]   # arkada görünmez pencere; de.js ona bağlanır (yer: LANDMARKS kimliği ya da x,z,yarıçap; --tel: telefon profili). de.js -t: bağlı gerçek telefonda çalıştırır
node tools/atolye/de.js "at.silah(1, 1); at.bak('serbest', .9); await at.bek(600); await at.foto('ak'); return at.levha('ak')"   # resim: tools/arac/is/atolye/ak.jpg
node tools/atolye/sina.js                   # parça takma sınavı, ~1 sn
node tools/atolye/de.js -f tools/atolye/savas_sina.js   # nişan kutusu, ateşte yakınlaşma, koşarken yumruk sınavı (~20 sn)
node tools/atolye/de.js -f tools/atolye/kabin_sina.js   # direksiyon tutuşu (bilek, parmak, diz) sınavı (~20 sn)
node tools/atolye/de.js -f tools/atolye/kiyafet_sina.js   # omuz, bel, etek eni sınavı; kiyafet_bak.js bütün üstleri dört yönden çeker
node tools/atolye/de.js -f tools/atolye/renk_sina.js   # gardıropta renk seçince kumaşın akması, ~1 sn (Dev 90)
```
`at`: hareket(dur|yuru|kos|viraj), silah(no, nişan), ates, sarjor, getir(araba, renk), bak(kamera, yön, eğim, uzaklık), zaman(hız), adim, saat. Komutun içinde oyunun bütün iç adları (`me`, `RIG`, `GUN_AIM`…) doğrudan kullanılır. Performans, telefon ve online ölçümü atölyede yapılmaz: onlar tam oyunla (`tools/arac/olc`, `tools/online`).

## Test (tools/)
```
cd tools && npm install          # playwright vb.
./srv.sh                         # oyun :8080, peer sunucu :9000
node ev.js 'return g.me.x'       # oyunu yükle, ifade çalıştır (g = window.__game)
node rshot.js '[["ad",x,z,dx,dy,dz,pitch,fov]]'   # /tmp/r_ad.png görüntü
node tunshot.js x z etiket       # tünel/alt geçit içinden 5 bakış
node gl3.js                      # silah tutuşu yakın çekim (NPC'lerle)
node fpsshot.js 1,2,3            # FPS görünüm + el/kol konumları
node door.js / steal.js / crash.js   # gerileme testleri (araba kapısı, çalma, kaza)
node mob.js                      # telefon bellek ölçümü
```
Chrome yolu farklıysa `CHROME=/yol/chrome` ver. Testler yavaş (yazılım GPU'su), her biri ~1 dk.
Overture harita betikleri: `tools/overture/` (fetch.py, fetch_seg.py, fetch_pl.py, conv.py → map.json), `ov/` klasörüne yazar.

## Bekleyen işler
- Trafik yapay zekâsı Faz 2 (şerit takibi, takip mesafesi, kavşak kuralları, yoğun saat, 100+ araç LOD): İsmail "başla" demeden başlama.
- Faz 3: İETT, metrobüs, taksi, kamyon, kurye, çöp kamyonu, sürücü kişilikleri, kaza + ambulans.
- Silah tutuşu için gerçek tüfek animasyonları (Mixamo vb.) gelirse IK yerine onlar kullanılacak.
