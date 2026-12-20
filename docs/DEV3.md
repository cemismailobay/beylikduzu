# Beylikdüzü Dev 3

Yerel sürüm. Dev 2 arşivde tutulur. Yeni değişiklikler için Dev 3 arşivlenir ve Dev 4 açılır.

## Sonraki oyun testinde hatırlat

- [ ] Araç çalınca ve ateş edince polis takibini ayrı ayrı dene.
- [ ] Space ile drift ve virajdan çıkışta tutunmayı kontrol et.
- [ ] Gece U ile gardırobu açıp karakterin ışığını kontrol et.

## Araç kontrolü

E ile sürücü kapısına yaklaşma, kapı koluna uzanma, açılma, eğilme ve oturma. V ile içeriden hız, yakıt ve ekranlı araçlarda harita. Yolcu olarak katılma ve araçtan iniş için mevcut sistem kullanılır.

Egea, Corolla, Clio, 408, taksi, dolmuş, Hilux, Punto, XC90, CLA ve Proace için gövde, döşeme, cam, menteşe ve koltuk kontrolleri yapıldı. İki motosikletin geometrileri ayrıca kontrol edildi. Dolmuş ve Hilux için iki ön kapı modellenir. Dolmuşun sürgülü yolcu kapısı kapsam dışıdır.

Geliştirici testi oyun klasöründe çalışır.

```
node --preserve-symlinks --preserve-symlinks-main tools/car-audit.cjs --sheet
node --expose-internals --preserve-symlinks-main tools/dev-check.cjs
```

264 normal sürücü binişi ve 33 ek durum simüle edildi. Ek durumlar iptal, sürücülü trafik ve kopmuş kapı. Testler hareket sürelerini ve model verilerini kontrol eder. Yazılımla çizilen önizleme ışıklandırmayı ve dinamik ekranları göstermez. Tarayıcıda Egea için kapı açılması, poz, kapanma ve kabin ekranları doğrulandı.

Kalan görsel kontroller arasında dar park yerleri, eğimli zemin, farklı boylarda el teması ve özellikle dolmuş, CLA ve Proace üzerinde gövde ile döşemenin kesişme ihtimali var.
