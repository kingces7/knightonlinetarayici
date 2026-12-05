# Rogue skill efektleri — ara rapor (bugger, 2026-12-06)

## Sonuç
- Skill ↔ efekt **numaralarında** değişiklik yok. 1298 tablosuyla farklar bizim istemcinin kendi efektleri (aşağıda).
- Yanlış görünüm yine **efekt oynatıcısından** geliyordu. Düzeltmeler bütün sınıfları etkiler.
- Kullanıcıya sorulacak **1 karar** var (dönen parçacıklar).

## Bu turda düzeltilenler
| Sorun | Etkisi |
|---|---|
| Düz resim parçalarının (billboard) sabit eğimi uygulanmıyordu | Dik duran ışık çizgileri artık eğik |
| Boyut ivmesi atlanıyordu (bütün skill'lerde parçaların yarısı) | Halka ve parlamalar orijinal hızda büyüyor / küçülüyor |
| "Yalnız dik eksende dön" ve "zemine otur" ayarları yoktu | Cat's eyes, Cure disease gibi parçalar dik duruyor |
| Biten doku son karede ekranda kalıyordu | Kısa parlamalar (ör. Guided arrow vuruşu) hemen kayboluyor |

Warrior turundaki düzeltmeler (anlık skill'de atanın efekti yok, ok uçuş yönüne döner, çoklu ok yelpazesi, mesh animasyonları, yay skill'lerinin ikinci efekti yalnız atana) Rogue için de geçerli.

## Kullanıcı kararı: dönen parçacıklar
Hide, Stealth, Evade, Safety, Scaled skin'de ışık parçacıklarını görünmez bir yol üretiyor. Dosyadaki yol, karakterin **etrafında tam tur** atıyor.

| Seçenek | Görünüş |
|---|---|
| a) Şimdiki | Parçacıklar karakterin ortasından çıkar |
| **b) Dönerek (öneri)** | Parçacıklar karakterin etrafında döner (Evade / Safety / Scaled skin'de sarmal) |
| c) Sızmış kaynak koddaki gibi | Yol ilk karede donar; parçacıklar 0,75 m yanda tek noktadan çıkar. Büyük olasılıkla o koddaki bir hata |

Gerçek 1298 istemcisinde hangisinin göründüğü doğrulanmadı.

## Skill'ler
Görüntüler: her efekt üç anda (0,1 / 0,35 / 0,9 sn). Sunucusuz çizim: efekt kendi karakterimizin **ayağında** oynatıldı. Oyunda hedefte, elde ya da uçarken görünür; bu yüzden ok ve el efektleri burada çok küçük ya da görünmez.

Görüntü sayfaları: [1](2026-12-06-bugger-efekt-rogue/efektler-1.jpg) · [2](2026-12-06-bugger-efekt-rogue/efektler-2.jpg) · [3](2026-12-06-bugger-efekt-rogue/efektler-3.jpg)

| Skill | Hazırlık | Uçan | Hedef | Sayfa |
|---|---|---|---|---|
| Stroke, Stab, Jab, Pierce, Shock, Thrust, Cut, Spike, Blow Arrow, Bloody Beast, Blinding, Beast Hiding, Critical Point | — | — | 10002 | 2 |
| Sprint, Whipping | — | — | 10029 | 2 |
| Archery, Through shot, Perfect shot, Arc shot, Counter Strike | 500 | 532 (El Morad 531) | 551 | 1, 2 |
| Multiple shot, Arrow shower | 500 | 10064 | 551 | 1, 2 |
| Guided arrow, Shadow shot, Shadow hunter, Dark pursuer | 500 | 592 | 550 | 1, 2 |
| Blinding Strafe | 500 | 10125 | 550 | 1, 3 |
| Fire arrow, Fire shot | 10109 | 10110 | 101 | 1, 3 |
| Poison arrow, Poison shot | 10115 | 10116 | 801 | 2, 3 |
| Explosive shot | 146 + 147 | 10110 / 10117 (usta) | 148 | 1, 3 |
| Viper | 155 + 156 | 10116 / 10120 (usta) | 157 | 1, 3 |
| Ice shot | 143 + 144 | 10118 | 145 | 1, 3 |
| Lighting shot | 152 + 153 | 10119 | 154 | 1, 3 |
| Power Shot | 158 + 159 | 10125 | 160 | 1, 3 |
| Throwing Knife | — | 32040 | 32042 | 3 |
| Eskrima | — | — | 32043 | 3 |
| Swift, Strength of wolf, Concentration | 2701 | — | 702 | 2 |
| Light feet | — | — | 702 | 2 |
| Blood drain, Vampiric touch, Weapon Cancelation | 2202 | — | 801 | 2 |
| Illusion | 3101 | — | 801 | 2 |
| Hide / Stealth | 2704 / 2705 | — | — | 2 |
| Minor healing | — | — | 601 | 2 |
| Evade / Safety / Scaled skin | — | — | 2706 / 2707 / 2708 | 2 |
| Cat's eyes, Lupine Eyes | 2701 | — | 3200 | 2 |
| Cure curse / Cure disease | 2701 | — | 32064 / 32063 | 3 |
| Determination, Belief | — | — | 32038 | 3 |
| Smoke Screen, Source Marking | 10059 | 10060 | 10045 | 2 |
| Valor | — | — | 10121 | 3 |
| Magic Shield | 10122 | — | 10123 | 3 |

## Görseli olmayanlar (orijinal kural)
- Wild advent, Absoluteness, Matchless: anlık skill, atanın efekti oynamaz ve hedef efekti yok.
- Pasif skill'ler kullanılmaz.
- Anger Explosion oyundan çıkarıldı (kullanıcı kararı).

## 1298 tablosuyla farklar (değiştirilmedi)
| Skill | 1298'de | Bizde |
|---|---|---|
| Archery ve düz atışlar, Multiple shot, Arrow shower | uçan 590, hedef 550 | ırka göre ok modeli, hedef 551 |
| Explosive shot, Viper | genel ateş / zehir efekti | kendi özel efektleri |
| Cure curse, Cure disease | hedef 702 | kendi özel efektleri |
| Cat's eyes, Lupine Eyes | hedef efekti yok | 3200 |
| Stroke | kendinde parıltı, hedefte koşu efekti | yalnız vuruş kıvılcımı |

## Açık kalanlar
- Usta okçu hazırlıklarında (143, 146, 152, 155) çok büyük, kısa süreli ışık şeritleri var. Dosyadaki veri böyle; gerçek istemciyle yan yana bakılmadı.
- Efektler gerçek 1298 istemcisiyle karşılaştırılmadı; kurallar sızmış istemci kaynağından alındı.
- Bu tur sunuculu canlı oyunda denenmedi.
