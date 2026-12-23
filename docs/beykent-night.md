# Beylikdüzü gece aydınlatması

Bu yerel çalışma ana dalın 09ab92e sürümünü kullanır. Önceki Beykent denemesinin arşivi proje klasörünün yanındaki Beykent-Pilot-09ab92e.zip dosyasındadır.

## Yerel test

Proje kökünde `node --preserve-symlinks-main tools/yerel.js 18785` çalıştırın veya Beykent.cmd dosyasını açın. Sunucu yalnızca bu bilgisayarda çalışır.

- [PC Orta · Beykent](http://127.0.0.1:18785/?beykent=1&fps=1&kalite=orta)
- [PC Orta · Balık Sokağı](http://127.0.0.1:18785/?beykent=1&fps=1&kalite=orta&yer=1)
- [Telefon görünümü · 87. Sokak](http://127.0.0.1:18785/telefon.html?beykent=1&fps=1&kalite=orta&yer=2)
- [Telefon görünümü · Onurlu Sokağı](http://127.0.0.1:18785/telefon.html?beykent=1&fps=1&kalite=dusuk&yer=3)
- [Normal giriş](http://127.0.0.1:18785/)

Gece efektleri normal oyunda saat değiştikçe tüm haritada devreye girer. Yerel test bağlantıları geçici misafirle tek kişilik oyunu başlatır. Bu bağlantılarda saat 23.00 ve araç BMW M3 E92 olarak seçilir. Oyna ile normal kameraya dönün. E veya Bin ile araca binin. Önizleme sırasında saat düğmesi gece ve gündüz arasında, konum düğmesi veya F6 eski ve yeni ışıklandırma arasında geçiş yapar. Eski görünüm ortak shader kodunu ve bellekteki dokuları kullanmaya devam eder. Performans karşılaştırması için arşivi ayrıca çalıştırın.

## Harita ve bellek

- Node 22.2 veya üzeriyle `node tools/beykent-bake.cjs` komutu ışık haritalarını üretir. Yol, bina veya oynanabilir alan değiştiğinde layout.json ve tiles klasörünü birlikte güncelleyin.
- Hesap 12.643 bina izini işler. 11.746 ek direğin tabanı oynanabilir alanda kalır. Üretici kavşakları ve bina içlerini kontrol eder. Ek direkler dekor amaçlıdır. Mevcut devrilebilir direkler ayrı kalır.
- Önceden hesaplanan PNG kanalları sırasıyla LED ışığını, cepheden sıcak yansımayı ve bina dibindeki kararmayı temsil eder. Hesap 2 boyutludur. Dinamik araç yansımaları basitleştirilmiş bir çevre dokusunu kullanır.
- 578 ışık parçası toplam 17.134.576 bayt tutar. Oyun yakın çevreyi yükler. Her parça 256 × 256 metredir. GPU üzerindeki ışık dokusu telefonda 4 × 4 parça (4 MiB), PC’de 6 × 6 parça (9 MiB) tutar. Bunlar toplam bellek kullanımı değildir. Sınır geçişlerinde yalnızca değişen parçalar yüklenir. Yeni içerik kare başına en fazla bir parça olarak GPU’ya kopyalanır.
- Yakındaki ek direkler ve ışık haleleri iki çizim çağrısında işlenir. Zemin, duvar, kaporta, ön cam ve kıyafet mevcut malzemeleri kullanır. Araç geometrileri ve mobil doku boyutları korunur.
- Test adresinde temel şehir verisinin tümünü arka planda indirme işlemi kapalıdır. Normal oyunda bu tercih korunur.

## Ölçümler

Bilgisayardaki tarayıcıda sabit kamera ve hareketli trafik ile ölçülen 10 saniyelik ortalamalar aşağıdadır. Farklı konumların yükü değişir.

| Profil | Konum | İlk 10 sn | İkinci 10 sn | Üçüncü 10 sn |
| --- | --- | ---: | ---: | ---: |
| PC Orta | Beykent | 51,0 | 58,0 | 59,2 |
| Mobil Orta | 87. Sokak | 58,5 | 60,0 | — |
| Mobil Düşük | Onurlu Sokağı | 58,7 | 59,6 | — |

PC’de 1280 × 720 ekranda otomatik ölçek son ölçümde %80’e (1024 × 576) indi. Mobil görünüm 812 × 375, dahili çizim Orta ayarda 893 × 412 ve Düşük ayarda 750 × 346 idi. Gerçek iPhone 12 mini üzerinde uzun sürüş, ısınma, ayarlar ve bellek davranışı henüz ölçülmedi.

## Kontroller

- `node --preserve-symlinks-main tools/night-check.cjs` PNG verisini, direk konumlarını ve sahte yükleyici ile önbellek davranışını kontrol eder.
- `node --expose-internals --preserve-symlinks-main tools/dev-check.cjs` sözdizimi ve simülasyon kontrollerini çalıştırır.
- `node --preserve-symlinks-main tools/fps-check.cjs` kare sınırı, dinamik ölçek ve tekerlek hesaplarını kontrol eder.
