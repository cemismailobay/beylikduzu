# Yeni araba tarifi

GLB (renksiz, düşük poligonlu) ve gerçek fotoğraflardan oyuna araba. Örnekler: `egea_doku.py`, `clio_doku.py`. GLB'siz, sıfırdan kasa: `punto/OKU.md`.
Dış kasanın şekli **değişmez**. Yalnız boyanır, cam ve kapı kenarından kesilir, görünmeyen iç üçgenler atılır.

## Ağır iş sırası
Blender ve oyun testi **her zaman** `sira.sh` ile çalışır. Bellek 14 GB, iki iş aynı anda açılırsa oyun çöker ("Target crashed").
```
bash tools/arac/olc/sira.sh <en çok saniye> <komut>
```
Çıkış kodu 75: sıra dolu, biraz sonra yeniden dene. Sırayı atlama, başkasının tarayıcısını ya da Blender'ını kapatma.

`BL="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"` ; her Blender komutu: `"$BL" -b --factory-startup -P <betik> -- ...`

## Adımlar
1. **Ölç:** `olc.py -- <ad> <glb> <gerçek boy>` dört yönden çizer (`tools/arac/is/<ad>/`). `kirp.js` ile ızgaralı büyüt, bütün noktaları oradan oku. Fotoğrafları da aynı araçla büyüt.
2. **Teker ve lamba yuvası:** `olc.py -- <ad> <glb> <boy> ön_z,arka_z,aks_y,yarıçap on:... ar:...`. Sapması 4 dereceden çok olan teker kullanılmaz (`a.tek`). Lamba kutusunu yuvayı 2-5 cm payla saracak kadar seç.
3. **Taslak:** `tools/arac/taslak/<ad>.json`: `{"tip","sil":[],"lamba":{on,ar,boy,yazi,x,z,nokta},"kapi":{zF,onEgri,bp,zR,egri,kol,kolY,ust,alt},"dokuRenk","kemer"}`. `game.js`'e girmeden önce bütün değerler burada durur, testler buradan okur.
4. **Lamba:** `lamba/sablon.mjs` kopyala, çiz, `node tools/arac/lamba.mjs <ad>`.
5. **Boya:** `sablon_doku.py` kopyala, doldur, pişir: `-- <glb> tools/arac/is/<ad>/cik`. Teker modelden alınmaz: `lib/jant.js` içine arabanın jantını (`T`) ve ölçülerini (`TEKER`) yaz.
   Sonra **keskinleştir** (Dev 49, kural): `node tools/arac/olc/olcu.js` (ölçüleri oyundan döker), `"$BL" -b --factory-startup -P tools/arac/keskin.py -- <5. adımın klasörü> <çıktı> <ad>`. Çıkan `.bin`, `_kabart.webp`, `_kabart_m.webp` oyuna girer, `_renk.webp` girmez. Kol, egzoz ucu, arma, yakıt kapağı, düz yer: `keskin_el.py`. İlk 14 arabanın kaynağı (renk dokulu hâli) git'te `2b0855e` sürümündeki `assets/cars`.
6. **Bak:** `node tools/arac/olc/tara.js` (bütün arabalar tek açıdan) ve `node tools/arac/olc/cek.js <ad> <küme>`; kümeler `genel yakin kapi far ic`. Resimleri aç, kusur ara, düzelt, yeniden çek. Telefon Orta'dan sonra Düşük ve bir de koyu ya da kırmızı boya (`tel dusuk '#7d1d1d'`).
7. **Hız:** `node tools/arac/olc/hiz.js <ad> orta origin/main`.
8. **Oyuna alma (yalnız usta yapar):** taslaktaki değerler `game.js` `CAR_SPECS`'e, `cik` dosyaları `assets/cars`'a, `CAR_MDL_V` ve `index.html` sürümü artar, taslak dosyası silinir.

## Tuzaklar (hepsi başımıza geldi)
- Kapı eğrisi (`onEgri`, `egri`: `[y, z]`, y azalan) modelden **aynı eğriyle** kesilmeli; yoksa açık kapının kenarı testere olur.
- `W` bel hizasındaki genişliktir. Büyük olursa iç kapı döşemesi dışarı çıkar, kemer çizgisinde kesik siyah çizgi görünür.
- `kemer` `[|x|, yarıçap]` çamurluk ağzından küçük olmalı; büyükse tekerin arkasında paçalık gibi sarkar ya da kasada ince siyah yay çıkar.
- `zC, zD, hIn` iç döşemenin sınırı. Arkası alçalan kasada tavandan ve arka camın kenarından dışarı taşar: arka üstten bak.
- Yan cam boyası aynayı da boyar: önde `|x|` sınırını aynanın iç kenarından küçük tut.
- Ön cam kesimi yan camı, arka cam kesimi sileceği içine alabilir; içeriden (`ic`) bak, görüşü kapatan parça kalmasın.
- Cam ile siyah bant arasında beyaz kalan şerit: bandı `gen()` ile büyüt, cam dibindeki siyah plastiği üstten görünüşten ayrıca boya.
- Lamba yatağının noktaları lamba çizimiyle aynı olmalı; değilse lambanın yanında siyah sivri uç çıkar.
- İnce derzi `derz()` ile çiz, `boya()` ile değil: başka renk boyada kenarı beyazlaşır.
- `kesit()` tek üçgenin içinde kalan küçük şekli kesemez. Amblem için dokulu disk ekle (`a.arma`).
- Buruşuk ızgara: üç tekerin boşalan doku yerine `yeni_uv` ile taşı, kabartmasını düzle, deseni çiz (Egea).
- Amblemdeki yazı önde ve arkada ters çıkabilir, ikisine de bak.
- Fotoğraftaki galeri yazısı, filigran, plaka çizilmez. Sonradan takma parça (cam rüzgârlığı gibi) eklenmez.
- Kapıda, tavanda küçük koyu leke: GLB dokusunda parçalar 1-3 piksel arayla dizili, komşunun siyahı sızıyor. `bitir()` boşlukları kendisi doldurur; görünen iki parça komşuysa `a.doldur()` ile birini koru (Clio).
- Dokunun dört köşesi değişmez: oyunun dokusuz parçaları köşeyi okur, boyanırsa çamurluk içinde soluk yay çıkar.
- Siyah çukurun (sis yuvası, ızgara) sınırını da `kesit()` ile kes; yalnız `boya()` yetmez, kenar üçgeni boya sayılıp güneşte parlar.
- Jantı özel boyamak için `a.jant = f(b, d)` (b: jant noktaları, d: göbeğe uzaklık). Yumuşak geçiş kir gibi durur, keskin sınır kullan.

## Çalışma düzeni
- Makinede `python` komutu yok: Python betiği Blender ile, gerisi node ile çalışır.
- `cek.js` aynı adlı resmin üstüne yazar. Öncesini karşılaştıracaksan önce kopyala.
- Kusur ararken en çok birkaç çekim: en güçlü nedeni düzelt, bir kez pişir, bir kez bak.
- Pikap: kasanın içine lamba ve stop yatağı boyası yansır; `lamba.x` ve yatak boyası iç duvarı dışarıda bırakmalı. Çift kabinde `bed` alanı silinirse dört kapı ve arka koltuk gelir.
- 1,6 metreden yüksek araçta `olc.py` çizimi tavanı kesiyor; kabin üstünü ayrıca, merkezi yukarı alıp çiz.
- Son kontrol BEYAZ boya ve Düşük ayarla yapılır: boya taşması koyu renkte görünmez (Hilux: tavanda haç, bagaj kapağında üçgen, çamurluk içi). Hepsi birden: `olc/hepsi.js dusuk`. Koyu leke görünce önce `a.C` rengini ölç, ışık yönüyle uğraşma.
- **Keskin kenar:** siyah bölge, cam ve şerit boyayla değil kesimle yapılır. `hazirla` içinde `a.bolge(eksen, çokgen, sec, renk)`, sonrasında `a.hat(...)`: çizgi modele işlenir, içi düz renk olur, kenar her uzaklıkta keskin kalır. Köşe için `yuvar()`.
- Neredeyse düz yüzeydeki sınırı (tavan ile cam arası) üstten (0, 2) çiz; önden y ile çizilirse yırtılır (M3).
- `govde` her zaman açık renk (`#f1f2f1`) olur, gerçek renk `cols`'ta durur.
- Teker çok geniş çıkarsa (`genislik`) fren ya da davlumbaz parçası karışmıştır: `a.tx0`'ı büyüt (M3).
- Gövdede dokusu beyaz ama oyunda siyah görünen parça iç döşemedir: `zC`, `zD`, `hIn` küçült (Sprinter plaka çukuru).
- Birden çok küme tek oturumda: `cek.js <ad> genel,yakin,kapi,far`. Oda testi: `online.js`. Çok arabayı döngüyle pişirirken her birinin GLB'sini yazdır (CLA'ya Corolla kasası pişmişti).

Dev 50: `keskin_el.py` türleri: `amblem` (üst üste renkli çokgen), `halka` (tek parça çerçeve), `yuzey` (kesmeden boya: `sec(orta, yön)`), `tasi` (köşe taşıma), `levha` (aralığın arkasını kapatma). Ölçüyü `olc/ciz.js` ile çıkar, sonucu `olc/yakin.js` ile güneşte ve mavi boyada gör (mavi, çiziği ve dalgayı beyazdan iyi gösterir).
