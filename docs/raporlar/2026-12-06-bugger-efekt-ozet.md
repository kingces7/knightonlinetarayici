# Skill efektleri turu — özet (bugger, 2026-12-06)

## Ne yapıldı
- Warrior, Rogue, Mage ve Priest'in efektleri tek tek gözden geçirildi. Kurian skill'i oyunda yok.
- Skill ↔ efekt **numaraları** doğru çıktı. Yanlış görünümün sebebi efekt oynatıcısıydı; dört yama halinde düzeltildi.
- Sınıf raporları: [Warrior](2026-12-05-bugger-efekt-warrior.md) · [Rogue](2026-12-06-bugger-efekt-rogue.md) · [Mage](2026-12-06-bugger-efekt-mage.md) · [Priest](2026-12-06-bugger-efekt-priest.md)

Bütün kontroller **sunucusuz çizimle** yapıldı. Aşağıdaki liste oyunda birlikte bakılmalı.

## Oyunda bakılacaklar

### Tek karakterle
| # | Ne yap | Ne görmelisin |
|---|---|---|
| 1 | Rogue: Hide, Stealth, Evade, Safety, Scaled skin | Işık parçacıkları karakterin etrafında döner |
| 2 | Rogue: Archery, Multiple shot | Ok uçtuğu yöne bakar; çoklu atış yelpaze gibi açılır |
| 3 | Warrior: Blade of hate, Blade of Hell | Dev silah savrulur, patlama vuruş anında çıkar |
| 4 | Warrior: Wall of Iron | Siyah kare arka plan yok |
| 5 | Mage: Inferno, Blizzard, Thundercloud | Efekt tıkladığın yerde |
| 6 | Mage: Fire burst, Thunder burst | Top hedefe uçup patlar |
| 7 | Mage / Priest: Gate | Portal görünür |
| 8 | Priest: Great healing, Massive healing | Parıltılar aşağı doğru akar |
| 9 | Herhangi bir hazırlıklı büyüde yürü | Eldeki hazırlık efekti hemen söner |

### İki karakterle (biri atar, biri izler)
| # | Ne yap | Ne görmelisin |
|---|---|---|
| 10 | Mage büyüsü at | İzleyende: elde hazırlık, uçan top, hedefte patlama |
| 11 | Rogue: Explosive shot ya da Viper | Okun bırakılışındaki ikinci efekt yalnız atanda |
| 12 | Priest: grup iyileştirmesi | Efekt bütün parti üyelerinde |
| 13 | Priest: diriltme | Efekt ölü oyuncuda |
| 14 | Warrior: Boldness | Efekt çıkar (ayrı sunucu paketiyle gelir) |
| 15 | Mage: yavaşlatan buz büyüsü | Karşıdaki yavaşlar |
| 16 | El Morad savaşçısı: Blade of hate | Karakter donmaz, vuruş hareketi oynar |

## Kalan bilinen sapmalar
| Sapma | Not |
|---|---|
| Uçan efekt yalnız sağa-sola döner | Çok yukarıdaki / aşağıdaki hedefe giderken eğilmez |
| Thunder burst'ün zemine oturan parçası havada | Uçuş yüksekliğinde çizilir |
| Manes of fire'ın bir parçacık yolu dönmüyor | Yolu veren dosya oyun dosyalarında yok |
| Complete healing ve Determination'da bir parça eksik | Dokusu iki istemcide de yok |
| Blade of hate / Hell hareketi | Orijinalde boş; silah vuruşu oynatmak bizim kararımız |
| Atış sunucudan reddedilirse (menzil, zamanlama) izleyen yine ok görür | Yalnız izleyenin ekranında. Ok yetersizliği artık atışı baştan engeller (Multiple shot 3, Arrow shower 5 ok) |
| Bazı efektler 1298'den farklı | Bizim istemcinin kendi efektleri; bilerek bırakıldı |
| Boyut, hız ve görünüm gerçek 1298 istemcisiyle karşılaştırılmadı | Kurallar sızmış istemci kaynağından alındı |

## Efekt dışı
- Eklendi: Stealth, Hide, Cat's eyes ve Lupine Eyes için sağ üstte buff simgesi (süresi: 80 / 40 / 50 / 50 sn; bozulunca ya da süre bitince kalkar). Hide, Stealth ve Cat's eyes canlı sunucuda doğrulandı; Lupine Eyes (parti yayılımı dahil) denenmedi.
