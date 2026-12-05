# Mage skill efektleri — ara rapor (bugger, 2026-12-06)

## Sonuç
- Skill ↔ efekt **numaralarında** değişiklik yok. 1298 tablosuyla tek fark: Stroke ve üç Manes skill'i (bizim istemcinin kendi efektleri).
- Sorunlar yine efekt oynatıcısındaydı. Düzeltmeler bütün sınıfları etkiler.
- Sorulacak yeni karar yok.

## Bu turda düzeltilenler
| Sorun | Etkisi |
|---|---|
| Dönen ışık parçacıkları (kullanıcı kararı: b) | Pillar of fire, Supernova gibi efektlerde ve Rogue'un Hide / Stealth / Evade / Safety / Scaled skin'inde parçacıklar karakterin etrafında döner |
| Parçacığın saçılma yönü, yayıcının gidiş yönünü izlemiyordu | Great / Massive healing parıltıları artık aşağı akar; Manes of thunder yönü düzeldi |
| Mesh animasyonunda tam yarım turdaki kare atlanıyordu (dosyaya yuvarlama hatası) | Dönen mesh'lerdeki bir anlık sıçrama gitti |
| Düz resim parçaları (Rogue turu): eğim, boyut ivmesi, dik eksen, zemine oturma, biten doku | Mage'de de geçerli |

## Skill'ler
Görüntüler: her efekt üç anda (0,1 / 0,35 / 0,9 sn). Sunucusuz çizim: efekt kendi karakterimizin **ayağında** oynatıldı. Oyunda hedefte, elde ya da uçarken görünür; el ve uçan efektleri burada küçük kalır.

Görüntü sayfaları: [1](2026-12-06-bugger-efekt-mage/efektler-1.jpg) · [2](2026-12-06-bugger-efekt-mage/efektler-2.jpg) · [3](2026-12-06-bugger-efekt-mage/efektler-3.jpg)

### Ateş
| Skill | Hazırlık | Uçan | Hedef |
|---|---|---|---|
| Flame, Burn, Blaze | 2101 | — | 101 |
| Fire ball | 2101 | 191 | 101 |
| Ignition | 2101 | — | 111 |
| Vampiric Fire | 2101 | 192 | 131 |
| Fire spear | 2102 | 192 | 102 |
| Fire burst | 2102 | 191 | 101 |
| Fire blast | 2102 | 193 | 102 |
| Hell fire | 2102 | — | 131 |
| Specter of fire | 2102 | — | 102 |
| Inferno | 2102 | — | 2911 |
| Manes of fire | 2102 | — | 32078 |
| Pillar of fire, Fire Thorn, Incineration | 2103 | — | 113 |
| Fire Impact | 2103 | 193 (yalnız terfi) | 113 |
| Igzination | 2103 | — | 131 |
| Supernova, Meteor Fall | 2103 | — | 2901 |
| Fire Armor | 2103 | — | 3208 |
| Magic blade, Fire blade, Fire Staff | — | — | 102 |

### Buz
| Skill | Hazırlık | Uçan | Hedef |
|---|---|---|---|
| Cold wave, Freeze, Chill | 2201 | — | 201 |
| Ice arrow | 2201 | 291 | 201 |
| Solid | 2201 | — | 202 |
| Ice orb / Ice blast | 2202 | 292 / 293 | 202 |
| Ice burst | 2202 | 291 | 201 |
| Frostbite | 2202 | — | 231 |
| Specter of Ice | 2202 | — | 202 |
| Blizzard | 2202 | — | 2912 |
| Manes of Ice | 2202 | — | 32079 |
| Ice comet, Prismatic | 2203 | — | 213 |
| Ice Impact | 2203 | 293 | 213 |
| Freezing Distance | 2203 | 293 | 241 |
| Frost nova, Ice storm | 2203 | — | 2902 |
| Ice Armor | 2701 | — | 3209 |
| Frozen blade, Ice Staff | — | — | 211 |

### Yıldırım
| Skill | Hazırlık | Uçan | Hedef |
|---|---|---|---|
| Spark, Charge | 2301 | — | 301 |
| Counter spell, Lightning | 2301 | — | 311 |
| Static hemisphere | 2301 | — | 313 |
| Thunder | 2302 | — | 302 |
| Thunder burst / Thunder blast | 2302 | 391 | 302 / 313 |
| Discharge | 2302 | — | 331 |
| Specter of thunder | 2302 | — | 313 |
| Thundercloud | 2302 | — | 2913 |
| Manes of thunder | 2302 | — | 32087 |
| Static orb, Static Thorn, Thunder Impact | 2303 | 392 | 313 |
| Stun Cloud | 2303 | — | 302 |
| Static nova, Chain lightning, Light Shock, Minor Resist | 2303 | — | 2903 |
| Lightning Armor | 2303 | — | 3207 |
| Charged blade / Light Staff | — | — | 302 / 313 |

### Diğer
| Skill | Hazırlık | Hedef |
|---|---|---|
| Stroke | — | 10002 |
| Flash / Shiver | 2601 | 101 / 201 |
| Resist, Endure, Frozen armor, Frozen shell, Ice barrier, Mana Shield | 2701 | 701 |
| Immunity fire / cold / lightning | 2702 | 701 |
| Instantly Magic | — | 701 |
| Summon friend, Gate, Escape | 2401 | 401 |
| Guard Summon | 32044 | — |
| Blink, Absolute power | — | 10123 |
| Bright Dew | — | 10121 |
| Determination, Belief | — | 32038 |
| Whipping | — | 10029 |

## Görseli olmayanlar
- Absoluteness, Matchless: anlık skill, atanın efekti oynamaz ve hedef efekti yok.
- Anger Explosion oyundan çıkarıldı (kullanıcı kararı).

## Açık kalanlar
- Manes of fire (32078): parçacık yolunu veren mesh dosyası oyun dosyalarında yok; o parçacıklar düz çıkar.
- Uçan efektte "zemine otur" ayarlı parça (yalnız Thunder burst) zeminde değil uçuş yüksekliğinde çizilir.
- Efektler gerçek 1298 istemcisiyle yan yana karşılaştırılmadı; kurallar sızmış istemci kaynağından alındı.
- Bu tur sunuculu canlı oyunda denenmedi.
