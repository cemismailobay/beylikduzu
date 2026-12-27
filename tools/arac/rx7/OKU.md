# Mazda RX-7 FD: ortak iskelet (kasa işi Claude'lara bölündü)

- **Ad:** `rx7` her yerde (`CAR_SPECS.rx7`, `SURUS.rx7`, `TEKER.rx7`, `assets/cars/rx7*.bin|webp`, iç `rx7_ic`). Direksiyon solda (x > 0).
- **Eksen:** metre; +z ileri, +y yukarı, +x sol. Başlangıç: yerde, iki aksın ortası. Yalnız **sol yarı** yazılır, sağ yarı ayna.
- **Ölçü:** aks z ±1,2125 · en 1,76 · burun (dudak) z 2,11 · tampon arkası z −2,205 · tavan y 1,19 · kaput dibi z 0,64 y 0,805 · marşpiyel altı y 0,15 · lastik R 0,318 · jant yüzü |x| ön 0,843, arka 0,862 (fotoğraftan).
- **Kameralar:** `cam.json` (F ön sol, L arka sol, S arka sağ; fotoğraflar `/mnt/project-files/rx7/{F,L,S}.jpg`, git'te yok). L ile S birbirinin aynası gibi durur, yan yüzde derinlik ancak F + L birlikte verir.

| Parça | Dosya | Kapsam |
|---|---|---|
| üst gövde | `ust.py` | ön cam, tavan, direkler, arka cam + çerçeve, arka çamurluk |
| kapı | `kapi.py` | kapı sacı, yan cam, kapı altı marşpiyel; ekler: ayna, kapı kolu, cam fitili |
| ön | `on.py` | kaput, far kapakları, ön çamurluk, tampon, dudak, ızgara |
| arka | `arka.py` | bagaj, stop çevresi, arka tampon; ekler: kanat, egzoz, anten, plaka yuvası |
| ortak | `iskelet.py`, `kasa.py`, `kur.py` | **salt okunur**, yalnız ana dal değiştirir |

## Her parça dosyasında
`N` nokta (ad x y z), `F` yüzler `{'malzeme:parça no': ['nokta nokta nokta ...']}` (dışarıdan bakınca saat yönünün tersi), `KESKIN` kırık çizgiler, `YUM` kavisli dönen noktalar. Şu an hepsinde çalışan kaba bir taslak var: incelt, silme. Yeni nokta adına parçanın önekini koy (`u_`, `k_`, `o_`, `a_`) ki çakışmasın. Sınır noktası yanlışsa değiştirme, ana dala yaz. Sınır kenarını ortadan bölme (karşı parçada delik açar).

## Denetim (saniyeler)
`python3 kasa.py` (çift/ters/açık kenar) → `python3 kontrol.py /mnt/project-files/rx7 <klasör> F1 F2 L1 L2 S1 S2` (kafes fotoğraf üstünde) → `python3 kur.py` (yumuşak ağ, `/tmp/w/ag.npz`) → `blender -b --factory-startup -P ../aventador/bak.py -- /tmp/w/ag.npz /tmp/w/b F S gri rx7 5,1,0,0,.6,0,45`. Fotoğraftan nokta: `python3 nokta.py` (girdi satırı `ad F2:x,y L1:x,y x=.80`).

## Sculta
Kasa sacına uymuyor (denendi): `subsurf` noktadan geçmiyor, kenar kenar kırık çizgi alamıyor, yalnız kapalı katı veriyor. Ekler (kanat, ayna, egzoz, anten, plaka tutucu) onunla: `ekler/<ad>.sculta`, metre, Sculta z yukarı → oyun (x, z, −y); malzeme adları kasadakiler.

## Ekleri takma
Parça dosyasına `def ek(p, o, P, mz)` yaz; `ek.py` çağırır. `p`: sol yarı (kendisi aynalar), `o`: iki yan olduğu gibi. `p.cok('siyah', [noktalar], yön)`, `p.serit(m, halka1, halka2, lambda orta: yön)`, Sculta için `for m, T in glb(yol).items(): [p.uc(m, *t) for t in T]` (`from ek import glb, isinla, yama` işlevin İÇİNDE). Malzeme `ad:parça`: kapıyla oynayan her şey `:1`, ayna `:12` (kabuğu `ayna` malzemesi), ön tampon `:6`, arka tampon `:7`, gerisi `:0`. Boyalı ek `govde` değil `ayna` malzemesiyle (dokusuz boya). Renkler `yap.PK` + `kur.py`: siyah, koyu, metal, metalK, krom, egzoz, izgara, cam, turuncu, kirmizi, lastik.
Çerçeveler (ön, arka cam), silecek, armalar, turuncu sinyal ve taban `ek.py`'de hazır. `.glb` git'e girsin, `.sculta` kaynağı yanında dursun; toplam ek bütçesi parça başına ~900 üçgen.

## Gümüş fotoğraf (burun)
`/mnt/project-files/rx7/G.jpg` (679x452). Arabanın sağı görünür: resim yatay çevrilir, sonra X = x·2,3564 − 80, Y = y·2,3564 + 8 ile 1440x1080 düzene geçer. Kamera (cam.json düzeni): `[9.3343, 0.7079, 10.1955, -2.3939, 0.0044, -0.0, 1.7119, 0, 0]`. Araba başka (stok) olduğundan noktalar bizim kasadan 1-5 cm sapabilir; yalnız burun buna göre.
