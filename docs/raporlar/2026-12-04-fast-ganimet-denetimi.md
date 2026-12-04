# Ganimet denetimi: oynanabilir 7 bölge (2026-12-04)

Moradon, Luferson, El Morad, Eslant, Delos, Desperation Abyss ve Ronark Land'de sahada duran **205 canavar türüne** bakıldı. Bu rapor yazılırken hiçbir şey değiştirilmemişti.

> **Kararlar uygulandı (2026-12-04):** 2 (Wood Staff kaldırıldı), 4 (Werewolf: Upgrade Scroll %1), 5 (Monster Stone ve 1 TL Voucher bütün düşüşlerden çıktı), 6'dan yalnız Smilodon, 8 (ad düzeltildi). 3 (solucanlar) olduğu gibi kaldı; Harpy ve Giant golem'e dokunulmadı (Giant golem'den yalnız Monster Stone çıktı). **1. madde (hiç düşürmeyenler) açık.** Aşağıdaki metin, değişiklikten önceki durumu anlatır.

**Düzeltmek için:** `http://localhost:5173/ganimet.html` → canavarı numarasıyla ara → değiştir → **Kaydet** → GM karakterle sohbete `+reloaddrops`. Toplu işleri (aşağıda "ben yaparım" yazanlar) söylemen yeterli.

## Özet

| # | Sorun | Önem |
|---|---|---|
| 1 | 8 canavar türü (5'i boss) hiç eşya düşürmüyor | Yüksek |
| 2 | Lycan, Dark eyes, Dire wolf %15–20 ihtimalle **Wood Staff(+6)** düşürüyor | Yüksek |
| 3 | Moradon'daki solucanlar sık sık +5 / +6 düşürüyor | Orta |
| 4 | Werewolf adı boş, zayıf 4 silah düşürebiliyor | Orta |
| 5 | Monster Stone ve 1 TL Voucher düşüyor | Karar senin |
| 6 | Karus ile El Morad'da aynı canavarın düşüşü farklı (2 örnek) | Düşük |
| 7 | Giant golem'in iki farklı düşüş listesi var | Düşük |
| 8 | "Hunter's Bow" oyunda "Hunter? Bow" yazıyor | Düşük |

## 1. Hiç eşya düşürmeyenler (yalnız para)

| Canavar | No | Seviye | Nerede (kaç tane) |
|---|---|---|---|
| attila (boss) | #1450 | 85 | El Morad (1) |
| Manticore (boss) | #1824 / #1874 | 85 | El Morad (7) / Luferson (7) |
| Centaur (boss) | #2602 / #2652 | 90 | El Morad (7) / Luferson (7) |
| Antares | #956 | 50 | Luferson (5) |
| Hyde | #1055 | 45 | Luferson (5) |
| Ganesa | #451 | 36 | Moradon (1) |

**Öneri:** Ne düşüreceklerine sen karar ver. Beğendiğin bir canavarın listesini düzenleyicideki **"Başka canavara kopyala"** ile aktarabilirsin.

**Neredeyse hiç düşürmeyenler** (bir kesimde eşya gelme ihtimali %2 ya da daha az):

| Canavar | No | Nerede | Şu anki durum |
|---|---|---|---|
| Atross (boss) | #1402 | Ronark | Gold Coin %1, Monster Stone %1 |
| Riote | #1311 | Ronark | Gold Coin %1, Monster Stone %1 |
| Blood seeker, Beast | #512, #612 | Ronark | yaklaşık binde 1 |
| Cardinal | #1211, #6910 | Ronark | yaklaşık binde 1 |
| HOBGOBLIN, SUCCUBUS (listeleri ortak) | #2958, #2959 | Ronark | yaklaşık binde 1 |
| Orc hunter | #1689 | Luferson | %1 |
| Stinger | #955 | Luferson | yaklaşık %1 |

## 2. Wood Staff(+6): oran çok yüksek

Düzenleyicide **"Eşya grubu 4848"** satırı. İçinde yalnız Wood Staff(+6) (Rare, sarı) var.

| Canavar | No | Seviye | Oran |
|---|---|---|---|
| Lycan | #501 (El Morad), #551 (Luferson) | 25 | %15 |
| Dark eyes | #554 | 31 | %18 |
| Dire wolf | #505 (El Morad), #555 (Luferson) | 33 | %20 |

Yani 5–7 kesimde bir +6 asa. Aynı satırı bugün Werewolf'tan kaldırtmıştın.
**Öneri:** satırı sil ya da %1'in altına indir. Beş canavarda ayrı ayrı yapılır.

## 3. Moradon solucanları: sık +5 / +6

Worm #750, Earth Worm #751, Blood worm #752 (seviye 1–4):
- Eşya grubu 9001 (%20): en basit silahlar, +1…+6 eşit şansla
- Eşya grubu 9002 (%25): en basit zırhlar, +1…+6 eşit şansla

Her 100 kesimde yaklaşık **15 tane +5 ya da +6** eşya çıkıyor.
**Öneri:** iki oranı da düşür (ör. %8). Ya da yalnız +1…+3 veren gruplar isterseniz ben hazırlarım.

**Karşılaştırma** (100 kesimde +5/+6 sayısı, seviye 35'e kadar): Carrion crawler #754 ve Snatcher #755 yaklaşık 5; Gavolt, Bulcan, Bandicoot, Kecoon aileleri 1–5; Orc Watcher #1671 2. Bunlar aşırı görünmüyor. Seviye 35 üstünde bu sayı 2'nin altında.

## 4. Werewolf #550: adı boş 4 silah

"Eşya grubu 9101" (%5) içinde bir Upgrade Scroll (Low Class item) ve 4 kayıt var (810582000, 810584000, 810587000, 810590000). Bu dördü:
- veritabanında **adsız**; oyunda Two-Handed Sword, Bow, Wood Staff, Maul diye görünüyor,
- **+8 değil**, zayıf düz silah (beyaz eşya kuralına da aykırı).

20 Kasım'da "+8" diye eklenmişlerdi. Gerçek +8'leri **zar düşüşü** veriyor; o doğru.
**Öneri:** Werewolf'ta grup 9101 satırını sil, yerine "+ Eşya ekle" ile **Upgrade Scroll (Low Class item), %1** koy (scroll şansı aynı kalır).

## 5. Monster Stone ve 1 TL Voucher

| Eşya | Kim düşürüyor | En yüksek ihtimal | Not |
|---|---|---|---|
| Monster Stone (unique işaretli) | 115 canavar türü, seviye 24'ten başlıyor; çoğunda on binde 3 | yaklaşık %1 (Giant Golem Ronark, Atross, Riote) | Açıklaması "canavar yuvasına ışınlar". Tarayıcı oyununda bunu kullanan bir özellik görmedim (denenmedi). |
| 1 TL Voucher | 24 canavar türü, seviye 50+ | %1 (Giant Golem #2422) | Açıklaması "[Vendor]Hemes'ten bozdurulur" diyor; büyük olasılıkla eski sunucu sahibinin kuponu. |

**Öneri:** ikisini de ganimetten çıkarmak. Grupların içinde de oldukları için düzenleyiciden temiz yapılamaz; **ben yaparım**.

## 6. Karus / El Morad farkı

| Canavar | El Morad'daki | Karus'taki | Öneri |
|---|---|---|---|
| Smilodon (sv 37) | #600: Potion of Sagacity **%0** (hiç düşmez) | #650: %5 | #600'e %5 yaz |
| Harpy (sv 70) | #2201: Eşya grubu 307 (Mirage Dagger(+1)) %0,15 | #2251: %2 | Hangisi doğruysa eşitle |

## 7. Giant golem #2452: iki farklı liste

Veritabanında bu canavarın iki satırı var; sunucu büyük olasılıkla ilkini kullanıyor (düzenleyici de onu gösteriyor).

| | Blessed Enchant Scroll grubu (1626) | Iron Bow(+1) | Chitin zırh grubu (308) | Monster Stone | Potion of Soul | Rastgele büyülü/nadir (8888) |
|---|---|---|---|---|---|---|
| 1. satır | %3 | %0,12 | %1 | %0,03 | %5 | %0,01 |
| 2. satır | %3 | yok | %3 | %0,03 | %15 | %0,5 |

**Öneri:** düzenleyicide aç, istediğin hale getirip Kaydet (en az bir değer değişmeli). İki satır aynı olur.

## 8. Bozuk görünen ad

"Hunter's Bow" (bütün +N'leri) oyunda **"Hunter? Bow"** yazıyor. 42 canavar türünden rastgele grupla düşebiliyor. **Ben düzeltirim.**

## Sorun çıkmayanlar

- Olmayan eşyaya ya da boş gruba bağlı düşüş: **yok**.
- Yerde boş kare ya da "Item 12345" çıkaracak eşya: **yok** (düşebilen 10.892 eşyanın hepsinin adı ve simgesi var).
- +6'dan yüksek: yalnız Werewolf'un zar ödülleri (+8, senin isteğin).
- Beyaz eşya: yalnız 4. maddedeki 4 kayıt.
- Zar düşüşleri (Werewolf, Orc Watcher, silan): ödül eşyaları geçerli.

## Eski bir not yanlışmış: "8888 grubu boş"

Boş değil. Sunucu bu numarayı ayrı bir tablodan okuyor; içinde **10.468 büyülü (mavi) ve nadir (sarı) eşya** var, +1…+6. 42 canavar türü kullanıyor, hepsi seviye 45 ve üstü:
- Ronark'takiler ve çoğu diğer canavar: on binde 1,
- Ronark dışındaki Deruvish, Apostle, Harpy: %0,5,
- Ronark dışındaki Raven Harpy, Crimson Wing, Falcon, DARK MARE #3051: %1,
- DARK MARE (Anti AFK) #9805: %5.

## Nasıl bakıldı, neye bakılmadı

- Veritabanı ve sunucunun düşüş kodu (`Npc.cpp`, `GiveNpcHaveItem`) okunarak hesaplandı. **Oyunda kesim yapılarak denenmedi.**
- Oranlar premium ve etkinlik bonusu olmadan.
- Para miktarları ve etkinlikle sonradan ortaya çıkan canavarlar kapsam dışı.
