# Warrior skill efektleri — ara rapor (bugger, 2026-12-05)

## Sonuç
- Skill ↔ efekt **numaraları** doğru; Warrior'da değiştirilen eşleşme yok. El Morad numaraları Karus ile aynı.
- Yanlış görünmenin asıl sebebi **efekt oynatıcısıydı**. Düzeltmeler bütün sınıfları etkiler.

## Düzeltilenler
| Sorun | Etkisi |
|---|---|
| Anlık skill'de atanın altın hazırlık efekti oynuyordu | Kaldırıldı (kullanıcı kararı: orijinal gibi) |
| Uçan efekt uçuş yönüne dönmüyordu | Ok ve ateş topları artık hedefe bakıyor |
| Mesh şeklinin kendi ölçeği, dönüşü, animasyonu atlanıyordu | Blade of hate'te solda donup kalan dev balta artık savruluyor |
| Mesh dokuları dikey ters, tekrarsız ve akmıyordu | Akan dokular (Boldness, Determination, Blade of Hell…) çalışıyor |
| Zemin çemberleri dönmüyordu | Dönüyor |
| Bazı zemin karışımları tanınmıyordu | Wall of Iron'daki siyah kare arka plan gitti |
| Mesh dönüş yönü ters | Orijinal sıra ve yön |
| Yay skill'lerinin ikinci efektini izleyenler de görüyordu | Yalnız atan görüyor |
| Boldness efekti hiç gelmiyordu | Sunucu paketi (0x6C) işleniyor; canlı denenmedi |

## Görüntüler
Her karede üç an (0,15 / 0,6 / 1,3 sn). Sunucusuz çizim: efekt kendi karakterimizin üstünde oynatıldı; oyunda hedefte ya da tıklanan noktada görünür.

| Skill | Efekt | Görüntü |
|---|---|---|
| Stroke, Slash, Crash, Piercing ve diğer vuruşlar | 10002 vuruş kıvılcımı | [hedef-1](2026-12-05-bugger-efekt-warrior/hedef-1.jpg) |
| Sprint, Whipping | 10029 | hedef-1 |
| Defense, Rise, Outrage, Blaze Killer, Frenzy, Berserker, HP Booster | 701 | hedef-1 |
| Restoration, Return to life | 601 | hedef-1 |
| Sacrifice | 602 | hedef-1 |
| Blooding, Hell blade, Scream, Exceed Break, Shock Stun, Inevitable muderus | 10124 | hedef-1 |
| Anger Explosion | 31094 | [hedef-2](2026-12-05-bugger-efekt-warrior/hedef-2.jpg) |
| Blade of hate | 32050 / 32051 | hedef-2 |
| Blade of Hell | 32052 | hedef-2 |
| Berserk Echo | 32053 | hedef-2 |
| Cry Echo | 32033 | hedef-2 |
| Determination, Belief, Battle Cry | 32038 | [hedef-3](2026-12-05-bugger-efekt-warrior/hedef-3.jpg) |
| Battle Cry (hazırlık) | 32037 | hedef-3 |
| Wall of Iron | 2708 | hedef-3 |
| Provoke (hazırlık) | 2601 | hedef-3 |
| Boldness | 10121 | hedef-3 |

## Görseli olmayanlar (orijinalde de böyle)
- Gain, Regeneration: kendine kıvılcım gösterilmiyor (kullanıcı kararı).
- Descent: ışınlanma, tablo efekt vermiyor.
- Pasif skill'ler kullanılmaz.
- Anger Explosion: anlık olduğu için atanın efekti (31095) oynamaz; patlama (31094) hedef noktada.

## 1298 tablosuyla farklar (değiştirilmedi)
| Skill | Fark | Neden bırakıldı |
|---|---|---|
| Stroke | 1298: kendinde 2701, hedefte 10029 (koşu efekti) | Kendinde parıltı yok kararı var; hedefte koşu efekti anlamsız |
| Pain killer | 1298: hedefte 701 | Bizim sunucuda saldırı skill'i; kıvılcım doğru |
| Blade of hate / Hell | 1298: yalnız kıvılcım | Bizim istemcinin kendi alan efektleri |
| Restoration | Eklem numarası bozuk (7012) | O efekt zaten oynamıyor |

## Açık kalanlar
- Complete healing ve Determination'ın bir mesh dokusu (`mesh_r003g`) iki istemcide de yok; o parça görünmüyor.
- Mesh efektlerinin boyutu ve hızı orijinal koddan hesaplandı; gerçek 1298 istemcisiyle yan yana karşılaştırılmadı.
