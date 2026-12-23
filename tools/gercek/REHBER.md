# Keşif rehberi (Beylikdüzü oyunu, gerçek yerle karşılaştırma)
Sen keşif yardımcısısın. KOD YAZMA, projedeki hiçbir dosyayı değiştirme, git komutu çalıştırma. Yalnız gerçek yere bakıp ölçü ve not çıkar.
Çalışma klasörü (S): `tools/gercek/kesif` (JSON); uydu kareleri git'e konmaz, `tools/arac/is/gercek/` altına yaz.

## Koordinat
Oyun metre: x doğu +, z güney + (z eksi = kuzey). lon = x/84020.64 + 28.635 ; lat = 40.995 - z/110574. Yön (heading): 0 kuzey, 90 doğu.

## Aletler
1. Uydu + oyundaki harita (Bash): `node tools/gercek/uydu.js <merkezX> <merkezZ> <genişlik m> <adın>_1.jpg` sonra Read ile bak. Camgöbeği = oyundaki binalar (450 m'den dar karede numaralı), sarı/turuncu/yeşil/mavi = oyundaki yollar, mor = metrobüs, kırmızı = köprü, siyah = tünel. Beşinci parametre `bos` verirsen çizgisiz uydu gelir. Kenarlarda x ve z yazar. 250-400 m genişlik en iyisi.
2. Oyundaki binaların listesi: `node tools/gercek/binalar.js x0 z0 x1 z1`
3. Sokak görünümü (built-in tarayıcı, `mcp__Claude_Browser__*`; şeması yoksa ToolSearch ile yükle). BAŞKALARI DA AYNI TARAYICIDA ÇALIŞIYOR: önce `tabs_create` ile KENDİ sekmeni aç, dönen tabId'yi HER çağrıda ver, başkasının sekmesine dokunma, işin bitince kendi sekmeni kapat.
   - Adım A: navigate `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=LAT,LON&heading=0`, 5 sn bekle, javascript_tool ile `(decodeURIComponent(location.href).match(/!1s([\w-]{15,})!/)||[])[1] + ' ' + (location.href.match(/@([\d.]+),([\d.]+)/)||[]).slice(1)` oku. Kimlik gelmezse 3 sn daha bekle; yine yoksa o noktada görüntü yoktur, noktayı yolun tam üstüne kaydır (yol çizgilerini uydu.js gösterir). Çerez penceresi çıkarsa reddet.
   - Adım B: navigate `https://streetviewpixels-pa.googleapis.com/v1/thumbnail?cb_client=maps_sv.tactile&w=900&h=600&pitch=0&panoid=KIMLIK&yaw=0`, sonra javascript_tool ile dört yönü tek sayfaya diz: `document.body.innerHTML=[0,90,180,270].map(h=>'<img width=640 src="https://streetviewpixels-pa.googleapis.com/v1/thumbnail?cb_client=maps_sv.tactile&w=900&h=600&pitch=0&panoid=KIMLIK&yaw='+h+'">').join('');document.body.style.margin=0;1` , 1,5 sn bekle, computer screenshot. (resize_window ile sekmeni 1300x880 yap ki dördü sığsın.)
   - browser_batch ile bu adımları tek çağrıda yap (hızlı ve ucuz). CIHM/AF1Q ile başlayan kimlikler kullanıcı fotoğrafıdır, thumbnail'i açılmayabilir; başka nokta dene.
   - Google bir doğrulama (captcha) isterse ÇÖZME, dur ve raporunda söyle.
Görüntüler yalnız bakmak içindir: indirme, projeye koyma.

## Tutum
- Oyundan resim çekme (makineyi ben kullanıyorum). Aynı anda tek komut çalıştır.
- Gördüğünü yaz, görmediğini uydurma. Emin değilsen `emin: 0` koy.
- Pahalıya kaçma: bölgen için en çok ~12 uydu karesi ve ~25 panorama. Önce uyduyla tara, sokak görünümünü önemli yerlere sakla (yola bakan sıra, büyük yapılar, köprüler, otoparklar).
- Yol kenarındaki (ilk sıra) binalar en önemlisi; arka sokaktaki sıradan apartmanları tek tek yazma.

## Çıktı: `<adın>.json` (geçerli JSON; Write ile yaz, sonra `node -e "JSON.parse(require('fs').readFileSync('<adın>.json','utf8'))"` ile doğrula)
{
 "bina": [{"no": 1234, "kat": 5, "h": 16, "renk": "#e8dcc8", "cati": "duz|kirma", "catiRenk": "#a5513b", "cam": "normal|serit|giydirme", "dukkan": 1, "tabela": [{"yazi":"...", "bg":"#c8102e", "fg":"#ffffff", "yon": "kuzey|güney|doğu|batı|E-5|sahil"}], "not": "kısa", "emin": 1}],
 "eksikBina": [{"kose": [[x,z],...], "h": 9, "renk": "...", "cati": "duz|kirma", "not": "..."}],
 "silBina": [{"no": 1234, "neden": "gerçekte yok / otopark"}],
 "otopark": [{"kose": [[x,z],...], "zemin": "asfalt|parke", "siraYon": <park sırası çizgisinin uzandığı yön, derece>, "sira": [[x1,z1,x2,z2],...], "dolu": 0.8, "not": "sira = araçların yan yana dizildiği hattın iki ucu; çift sıra (burun buruna) ise ikisinin ortası ve \"cift\":1"}],
 "duvar": [{"cizgi": [[x,z],...], "tur": "beton|taş|tel çit|demir çit|çit bitkisi|bariyer|ses paneli", "h": 1.2, "renk": "#...", "ustunde": "demir çit 1 m"}],
 "zemin": [{"kose": [[x,z],...], "tur": "çimen|parke|asfalt|beton|kum|taş dolgu|toprak", "not": ""}],
 "esya": [{"x":0,"z":0,"tur":"direk|lamba|ağaç|palmiye|bank|heykel|büfe|totem|reklam panosu|bayrak|iskele|tekne|oyun alanı|trafo", "h": 8, "yon": 0, "not": ""}],
 "yolHata": [{"x":0,"z":0,"ne":"oyundaki yol gerçekte nerede farklı: eksik, fazla, kaymış, şerit sayısı, köprü/tünel yanlış", "dogru": [[x,z],...], "emin":1}]
}
Kullanmadığın alanı boş dizi bırak. Koordinatları uydu karesinden 1-2 m hassasiyetle oku (piksel → metre: x = x0 + px*genişlik/1400).

## Son mesajın
En çok 25 satır Türkçe özet: en önemli farklar (önem sırasıyla), kaç panorama/uydu baktın, göremediğin yerler, dosyanın yolu. JSON'u mesaja yapıştırma.
