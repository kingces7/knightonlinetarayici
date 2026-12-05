# Skill animasyonu denetimi — bütün sınıflar (bugger, 2026-12-05)

## Sonuç

Skill animasyonları, bir iki istisna dışında orijinal kurala ve orijinal tabloya uyuyor.
İki hata bulundu ve düzeltildi. İkisi de yalnız **başka oyuncuyu izlerken** görünüyordu.

## Neye bakıldı

- **Orijinal kural:** orijinal client kaynağı (`MagicSkillMng.cpp`, `PlayerBase.cpp`).
- **Tablo:** bizim (Myko) client tablosu ile resmî USKO 1298 tablosu karşılaştırıldı.
- **Model:** 1328 oyuncu skill'inin istediği her animasyon, onu kullanabilecek 7 ırk modelinde arandı.
- Bu bir **dosya ve kod denetimi**; skill'ler tek tek oyunda oynatılıp görüntülenmedi.

## Orijinal kural (özet)

| Skill türü | Oynayan animasyon |
|---|---|
| Anlık vuruş | tablodaki vuruş animasyonu (çok vuruşluysa art arda) |
| Anlık, vuruş olmayan (buff vb.) | yok |
| Hazırlıklı büyü | hazırlık hareketi, hazırlık boyunca son karede bekler; sonra bekleme duruşu |
| Hazırlıklı vuruş | önce hazırlık, sonra vuruş |
| Ok | yay gerilir; arbalette ayrı hareket |
| İksir, parşömen | iksirde hareket yok |

## Düzeltilen iki hata

1. **Arbalet:** başka oyuncu arbaletle ok atarken yay hareketi yapıyordu. Artık arbalet hareketi oynuyor.
2. **Uzun hazırlık:** 42 skill'de (ör. Tiny healing, Stealth, Provoke) hazırlık süresi hareketten uzun.
   İzleyende karakter hazırlık bitmeden bekleme duruşuna dönüyordu. Artık hazırlık boyunca duruyor; yürürse ya da büyü bozulursa kilit kalkıyor.

Otomatik test ve tip denetimi geçti. İki istemciyle canlı bakış henüz yapılmadı (Mage turunda yapılacak).

## Kullanıcı kararı bekleyenler

| # | Konu | Şu an | Orijinal |
|---|---|---|---|
| 1 | Ok bırakma hareketi | ok atılırken bırakma hareketi oynuyor | tablo: bekleme duruşuna dönülür (iki tabloda da) |
| 2 | Piercing (Warrior, iki ulus) | kılıç hareketi (131, Myko) | 1298 USKO: balta hareketi (114) |
| 3 | Tiny healing, Light healing, Resist poison, Brightness (Priest) | Myko'nun hazırlık hareketi | 1298 USKO'da aynı ailenin başka hareketi |
| 4 | Blade of hate / Blade of Hell / Berserk Echo, El Morad erkek ve kadın warrior | düz silah vuruşu | tablodaki hareket (136) bu iki modelde boş: karakter kıpırdamaz |
| 5 | Holy attack gibi Priest vuruşları | topuzla kılıç hareketi (131) | tablo böyle; 1298 USKO'da karşılığı yok |

Önerim: 1, 4 ve 5 olduğu gibi kalsın. 2 ve 3 için bizim client'ın tablosu (Myko) kalsın.

## Animasyon dışı bulgu: alan büyüleri (Mage turunda düzeltilecek)

- **Etkilenen:** Mage alan büyüleri (Fire burst, Inferno, Supernova, Ice burst, Blizzard, Meteor Fall, Chain lightning…),
  Light Shock, Minor Resist, Torment, Subside ve Anger Explosion.
- **Şu an:** büyü kullananın **kendi çevresinde** patlıyor.
- **Orijinal:** yerde bir halka çıkar, tıklanan **yere** atılır. Bizde bu yalnız Provoke ve Sleep Carpet'ta var.
- Blade of hate / Hell önceki kullanıcı kararıyla olduğu gibi kalır.

## Sınıf başına görüntüler

Animasyon kuralı sınıfa göre değişmediği için bu denetim tek rapor oldu.
Skill başına görüntüleri efekt turunun sınıf raporlarında vermeyi öneriyorum (her görüntüde animasyon da görünür).
