# Araç içi (ayrıntılı kabin) tarifi

İlk örnek BMW M3 E92 (2026-12-25). Yeni bir arabaya başlamadan bunu baştan sona oku; sıradaki arabalar bu sırayla ve bu sınavlarla yapılır.

## Kapsam (kullanıcının kararı)
Sürücünün gördüğü her şey arabaya özel: direksiyon, çalışan hız ve devir ibreleri, torpido, orta ekran, vites, kapının üstü. Sarı maket eller yerine oyuncunun kendi karakteri oturur. Arka koltuk ve tavan oyunun hazır kabininden kalır. Ayrıntılı kabin yalnız bindiğin arabada, birinci şahısta ve kapılar kapalıyken çizilir, dosyası binince iner.

## Parçalar
| İş | Yer |
|---|---|
| Model + pişmiş ışık | `tools/arac/m3_ic.py` → `assets/cars/m3_ic.bin` (Blender, tam kalite ~45 sn, deneme için `-- hizli` ~6 sn, Blender görüntüsü için `-- bak`) |
| Çizim, malzeme, kadran/düğme dokusu, ibreler | `lib/kokpit.js` (`ciz`, `malzeme`, `kokpitCiz`) |
| Oyuna bağlama | `game.js`: `CAR_SPECS.m3.kokpit`, `KOK`, `kokSec`, `kokCiz`, `surucuPoz`, `basGizle`; arkadaşın arabasında yolcuyken `updateOthers` içindeki `kd` |
| Sınav | `tools/atolye/kabin_sina.js` (tutuş), `tools/online/durum.js kabin` (iki oyuncu) |

## Sıra
1. **Fotoğraf bul.** Doğru kasa ve yıl. Wikimedia Commons iyi kaynak (`"<araba> interior"`, `dashboard`, `Innenraum`). Üç bakış gerek: karşıdan torpido (soldan direksiyonlu), kadran yakından, direksiyon karşıdan. Tarayıcıda açıp bakılır; fotoğraf projeye ya da siteye konmaz.
2. **Ölç.** Atölyede `CAR_SPECS` ve `CARG` ölçüleri (`belt`, `zA`, cam sınırları, `seats`, `entry`). Hazır kabini al: `node tools/atolye/de.js "globalThis.__ty = 'golf'"`, sonra `node tools/atolye/de.js -f tools/atolye/kabin_eski.js > tools/arac/is/golfic/eski.json` (git dışı, her zaman yeniden üretilir; betikteki `eski` bölümü bunu okur ve ön tarafı atar).
3. **Modelle.** `m3_ic.py`'yi kopyala, şekilleri değiştir. Yardımcılar hazır: `kutu`, `torna`, `boru`, `yuzey`, `etiket` (atlas parçası), `serit` (dikiş).
4. **Kadranı çiz.** `lib/kokpit.js` `ciz`: sayı yerleri fotoğraftan **açıyla** ölçülür (`HIZ_A`, `DEV_A`); ibre aynı işlevi kullanır, böylece sayıyı tam gösterir. M3 dışındaki arabada bu tablo ve çizim arabaya göre ayrılacak (şu an tek araba var).
5. **Bak, sına, düzelt.** Atölyede `tools/atolye/kabin_bak.js` (8 bakış tek resimde: ileri, aşağı, sağ, sol, kırık, gece, eller) ve `kabin_sina.js`; ikisini `--tel` ile de çalıştır; sonra tam oyunda `node tools/arac/olc/kabin.js pc <araba>` ve `tel <araba>` (bin, sür, in, kabin açık ve kapalı FPS). Resmi kullanıcıya bunlar temizken göster.

## Ortak kabin takımı (`tools/arac/kabin`): yeni araba böyle eklenir

M3 kendi betiğinde kaldı; öteki 13 araba tek parça takımıyla kuruldu. Bir araba ~40 satırlık tek dosyadır.

1. **Ölçü:** `tools/atolye/kabin_olcu.js` → `tools/arac/is/m3ic/olcu.json`, `tools/atolye/kabin_eski.js` → `tools/arac/is/kabin/<tip>.json` (hazır kabin; arka koltuk ve tavan buradan kalır). İkisi de git dışı, atölyeden yeniden üretilir.
2. **Şekil:** `tools/arac/kabin/<ad>.py`. En yakın örnekten başla: `golf.py` (otomatik), `sedan.py` (düz vites, iki kadran), `p911.py` (beş kadran), `xc90.py` (dikey ekran), `navi.py` (krem, ahşap), `minibus.py` (kule). Çizim uzayı her arabada aynı: göz (.36, 1.14, −.19), x sol. Kapı, ön direk, torpidonun cam kenarı arabanın kendi camından ölçülür, elle yazılmaz.
3. **Pişir:** `blender -b --factory-startup -P tools/arac/kabin/yap.py -- <ad> [hizli]` → `assets/cars/<ad>_ic.bin` (hızlı ~5 sn deneme, tam ~30 sn yayın). `cla` dosyası `cla_kabin_ic.bin` olur (`cla_ic` adı kasanın kendi iç modelinde).
4. **Bağla:** `CAR_SPECS.<tip>.kokpit = '<ad>_ic'`. Yayınlanmış bir `_ic.bin` değişirse `CAR_MDL_V` artar.
5. **Bak ve sına:** atölyede `globalThis.__ty = '<tip>'`, sonra `kabin_bak.js` (8 bakış) ve `kabin_sina.js` (TEMİZ olmalı).

**Bu takımda öğrenilenler**
- Direksiyon yarıçapı en çok .180: üstünde elin parmağı simitten kopar ya da simit bacağa girer.
- Gösterge simidin **içinden** görünmeli. 408'in "simidin üstünden bakılan" göstergesi oyunun göz yüksekliğinde simidin arkasında kaldı.
- Cam kenarını köşe noktalarından değil **üçgen kesitinden** ölç: seyrek ağda en yakın nokta yanlış yerdedir, ön direk yan cama sarkar.
- Hazır kabinin aynası, tavan lambası ve ön direği ayıklanır (`yap.py` içindeki `at`), yoksa yenisinin yanında ikinci parça görünür.
- Üst üste iki üçgen ağı olan camlar (golf, p911, navi, xc90) `camKat` ile tek parça örülür; tek kat silmek camda delik açar.
- Araba tek parça durur ama karakterin her noktası altındaki arazi kadar kayar. Duruş hesabı arabanın ortasını değil sürücünün yerini kullanmalı (`araziTers`): dolmuşta yokuşta eller 10 cm kopuyordu ve düz atölye alanında görünmüyordu. Yeni arabayı **tam oyunda da** aç (`tools/arac/olc/kabin.js`).
- Cam üçgenleri dışa bakmalı: içe bakan camı köşe gölgesi efekti dolu yüzey sanıp ön görüşü karartır. Efekt yavaş makinede kendiliğinden kapandığı için **sayfayı yeni açıp** bak (`tools/atolye/kabin_hepsi.js`, 15 araba tek resim, ~50 sn).
- Yukarı bakan etiket `yatik` ile konur; elle verilen üç eksenli dönüş dikine duran parça çıkarır.

## Alçak araba (Aventador)

Göz 1,14 yerine ~0,93 m'de olunca çizim uzayı 21 cm aşağı kayar, ortak takımın tabanı ve pedalları arabanın altından çıkar. `tools/arac/kabin/aventador.py` bunun örneği:
- `A.hazir = False`: hazır kabinden hiçbir şey alınmaz; tavan kasanın iç yüzünden ışınla ölçülür, arka duvar ve koltuklar dosyanın kendisinde.
- `A.H['poz']`: sürücünün kalçası ve ayakları (yatık oturuş). `lib/kokpit.js` taşır, `game.js` `surucuPoz` okur; yoksa M3 duruşu geçerli.
- `dijital` türü `avent`; logo `kalkan` ile kendi kenarından kesik, arkasında kare zemin görünmez.
- Kasa ağı gelmeden, başka arabanın `.bin` dosyasının `lo/span` değerleri ölçeklenerek geçici kasa yapılabilir; kasa gelince yalnız yeniden pişirilir.
- Kapı paneli sacın dışına taşabilir (kasanın yanı içe kıvrılıyor). `A.kapi_son(v, o)` kapı yerine oturduktan sonra çağrılır ve noktaları sacın 12 mm içine çeker. Sınırı `A.KP` üzerinde hesaplama: `yap.py` kapıyı sonradan kaydırıyor, kontrol boşa çıkar.
- Taşan parçayı gözle arama: `setDrawRange` ile üçgenleri ikiye bölerek pikseli boyayan üçgeni bul.

## Kasanın ağından ölçülen kabin (RX-7)

`tools/arac/kabin/rx7.py` (şekiller), `rx7/govde.py` (kasaya oturan her şey), `rx7/parca.sculta` (tornalanan ve tekrarlayan sert parçalar, `parca.mjs` ile `parca.json` olur). Sculta yalnız araçtır, depoda durmaz.
- **Hızlı bakış:** `CHROME=/opt/pw-browsers/chromium node tools/arac/kabin/bak.mjs rx7_ic rx7`, 3 sn. `yap.py ... hizli` ile birlikte bir deneme ~6 sn; atölyedeki `kabin_bak.js` ~50 sn, onu sonda çalıştır.
- **Tavan camın üstünde biter:** önce düz bir çizgide bitiyordu, ön camın yanlara kıvrılan kenarını örtüp görüşün üçte birini kapattı. `camust` ve `yancam` her kesitte camın kendi kenarını bulur.
- **Arka kabuk ışınla:** orta eksenden dışa ışın, sacın 18 mm içine nokta; cam sınırı ikiye bölerek bulunur, yoksa kenar testere dişi olur.
- **Kapı üstü** yan camın alt kenarını izler (`camkes`), sayı elle yazılmaz: kasa değişince yalnız yeniden pişirilir.
- `A.H['lcd']['km'] = 1`: küçük ekran canlı kilometre sayacı olur.

## Yerleşim ölçüleri (M3, metre; göz x .36, y 1.14, z −.19)
- Direksiyon merkezi göze göre 27 cm aşağıda, 45 cm ileride, 0,40 rad yatık; simit yarıçapı 17,2 cm, kalınlığı 3,8 cm. Hazır kabindeki direksiyon (y .71) fazla alçaktı: kadran simidin içinden değil üstünden görünüyordu.
- Kadran simidin üst iç kenarından görünmeli: göz → simit iç kenarı doğrusu kadranın üst sınırından yukarıda kalsın (hesapla, deneme yanılma değil).
- Torpido üstü ön camın altında kalmalı; arka kenarı cama kadar (yoksa kaputun altı, far halkaları görünüyor).

## Sürücü duruşu (`surucuPoz`): kullanıcının baktığı yer
- **Bilek düz.** Ön kol ile el arası en çok ~8°. 18° insan sınırı içinde ama kullanıcı "bükük" dedi. El, ön kolun geldiği yöne döndürülür (8 tur yakınsama).
- **Eller 10'a 10 kala** (yatayın ~25° üstü), simitle kilitli döner: simit, göbek ve eller tek açıdan (`kokAci`, ~65°'de yumuşakça durur). Simidi avuçta kaydırmak denendi, "direksiyonun içi fazla dönüyor" gibi göründü.
- **Parmaklar hesapla sarar**, hazır yumruk pozuyla değil: her eklem simidin kesitine teğet çizgide ilerler (dıştan arkaya, içe, öne). Yumruk pozu simidin içine giriyor ve tam sarmıyordu. Başparmak önde simit boyunca yatar.
- **Dirsek ~120°**, kol dümdüz uzanmaz. **Dizler** simidin altında, ayaklar pedalda.
- Baş kameranın yerinde olduğu için gizlenir (`basGizle`), inince geri gelir.

## Düşülen hatalar
- **Direksiyon kolu ters V olmuştu.** Kolları ayrı çubuk sanma: E92'de yan kollardan aşağı daralan tek parça V. Şekli fotoğraftan nokta nokta ölç.
- **Kadran sayıları görünmüyordu:** arka duvar ve orta panel kadranın önündeydi. Bitince her sayıyı tek tek gör.
- **Kabin simsiyahtı:** koyu renk × pişmiş ışık × oyunun pozlaması. Malzeme renkleri gerçekten bir ton açık seçildi, taban ışığı eklendi. Karakterin ışığı da kısıldı (`beykentNight.kabin`), yoksa beyaz tişört kabinde parlıyor.
- **Lekeli gölge:** az örnekle pişirme. Son sürüm `hizli` olmadan pişer; aynı köşedeki ışık ortalanır (dosya da 1,3 MB → 640 KB).
- **Kabin kayboldu:** gölgelendiricide tanımsız ad. Bilgisayarda çalışıp telefonda patlayabilir (ortam yansıması telefonda yok, `#ifdef` farklı dal). `renderer.info.programs` içinde bağlanmayan program ara, ikisinde de.
- **FPS 41 → 33:** kabin en önce çizilince (`renderOrder −50`) arkasındaki şehir hesaplanmıyor, fark sıfırlandı (açık 52-55, kapalı 51). Deri damarı tek rastgele sayıyla.
- **Sınav ortalama almasın:** dört parmağın ortalaması, dikilen bir parmağı gizledi. En kötüsü ölçülür.
- **Tahminle düzeltme:** dirsekteki koyu çizgi önce doku sanıldı. Kabartma, renk ve köşe yönü tek tek kapatılınca bulundu: modelde bir köşenin yönü tersti (`tersYon`).
- Yüklenirken çalışan işlev değişince atölye sayfası elle yenilenir; yoksa eskisini görürsün.

## Sınır
Kapı koparsa, araba hurdaysa ya da kapı açıkken hazır kabin görünür. Üçüncü şahısta ve başkasının arabasına dışarıdan bakınca da hazır kabin. Kadın karakterde aynı duruş çalışır, kendi elleri eski modelden gelir (ayrıca denenmedi).
