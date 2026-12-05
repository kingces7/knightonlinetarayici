# Ustalık (Master) eşyaları

Çıkaran: bugger, 2026-12-05. Yalnız veriden okundu; görevler oyunda yapılıp denenmedi.

## İki ayrı şey

1. **Ustalık = seviye 60 sınıf yükseltme** (105 → 106, 107 → 108, 109 → 110, 111 → 112; El Morad 2xx). Master panosu bunu gösterir.
2. **Skill açma görevleri** (`MAGIC.Etc` 334–390): usta **olduktan sonra** tek tek skill açar. Ustalık değildir (aşağıda ikinci tablo).

## 1. Ustalık: Mastermind NPC'si (kullanıcı kararı, 2026-12-05)

Usta olmanın tek yolu **Mastermind** (K_NPC 29991; Luferson, El Morad, Colony Zone). Şart: ilk terfi (sınıf % 100 = 5, 7, 9 ya da 11), seviye ≥ 60 ve aşağıdaki eşyalar, **her meslekte ayrıca Gold bar ×2** (379068000). Coin istenmez (kullanıcı kararı, 2026-12-05; önceki bedel 200.000.000 Coin idi). İki ulus aynı eşyaları ister. Gold bar dışındakiler orijinal ustalık görevinin eşyaları.

| Meslek | İstenen (eşya no), Gold bar ×2 hariç |
|---|---|
| Savaşçı | Lobo Pendant ×1 (320410011), Lupus Pendant ×1 (320410012), Lycaon Pendant ×1 (320410013), Magic Jewel Powder ×1 (379236000) |
| Rogue | Tail of Shaula ×1 (379040000), Tail of Lesath ×1 (379041000), Fang of Bakirra ×1 (379042000), Magic Jewel Powder ×1 (379236000) |
| Büyücü | Kekuri Ring ×1 (330310014), Feather of Harpy Queen ×1 (379046000), Zombie Eye ×50 (379044000), Magic Jewel Powder ×2 (379236000) |
| Rahip | Holy water of Temple ×1 (379047000), Magic Jewel Powder ×1 (379236000), Silver bar ×1 (379067000) |

- **Tek kaynak:** `araclar/sunucu/lua/29991_Mastermind.lua` (`SEVIYE`, `ISTENEN`). Şart değişirse burası değişir, sonra `npm run ustalik`.
- Sunucu eşyayı yalnız çantada sayar: yığılan eşyada **tek yığın**; yığılmayanda (Gold bar, `ITEM.Countable = 0`) her yuva 1 sayılır. `RobItem` tek çağrıda tek yuvadan aldığı için betik yığılmayanı tek tek alır (`YIGILMAZ`). Eksik şartta sunucu sessiz kalır; nedeni client söyler (`client/src/oyun/ustaKosulu.ts`, `ustaSayisi`).
- **Gold bar kaynağı:** Sundries (genel eşya) satıcıları, 100.000.000 Coin (dükkân grubu 255000, ilk sayfanın son sırası; vergi eklenmez). Veritabanında ödül kutuları ve çekilişlerde de geçiyor.
- Eski ücretsiz yol (usta NPC'lerinin 273 görevi) `araclar/sunucu/mastermind-2026-12-05.sql` ile kapanır.
- **Yeni NPC eklerken dikkat:** `K_NPC.byGroup = 3` sunucuda "herkese düşman" (`Nation::NONE`) demek; Kunabarl yalnız Moradon barış bölgesi olduğu için vurmuyor. İki ulusa açık NPC için `byGroup 0`, `byActType 1`.
- Sunucu ölü karakterin (HP 0) NPC tıklamasını sessizce yok sayar; test karakteri hazırlarken HP de yazılmalı.

### Orijinal görev (kapatılan yol, bilgi)

`QUEST_HELPER.sEventDataIndex = 273`, `ITEM_EXCHANGE` 461–464; Skaki / Clarence / Drake / Minerva (14201–14204, 24201–24204) betiklerinde `EVENT 532/536/537`. Coin istemiyordu.

## Client dosyası

`npm run ustalik` (araclar/) → `donusturulmus/web/oyun/ustalik.json`:

```json
{ "101": { "seviye": 60, "npc": "Mastermind", "esyalar": [ { "no": 320410011, "adet": 1 } ], "para": 200000000 } }
```

Anahtar `ulus × 100 + meslek` (ulus 1 Karus, 2 El Morad; meslek 1 savaşçı, 2 rogue, 3 büyücü, 4 rahip). Eşyaların hepsi `esya/tum.json`'da var.

## 2. Skill açma görevleri (bilgi; client dosyasında yok)

Kaynak: `QUEST_HELPER.nExchangeIndex` + `ITEM_EXCHANGE`; açılan skill'ler `MAGIC.Etc = görev no`. İki ulusta aynı. NPC'ler yukarıdakiler. Sunucu, görev bitmeden skill'i reddeder (GM hariç).

| Meslek | Seviye | Görev | Açtığı skill (örnek) | İstenen (takas no) |
|---|---|---|---|---|
| Savaşçı | 35 / 60 | 390 | (adı bozuk) | 555: Lobo Pendant ×1, Silver bar ×1, Opal ×30, Crude Sapphire ×30 |
| Savaşçı | 70 | 334 | Howling Sword, Iron Skin | 329: Stamp of Strength ×1, Nostrum of Constitution ×1, Scream Scroll ×1, Opal ×30 |
| Savaşçı | 75 | 359 | blooding, wall of Iron | 520: Nostrum of Constitution ×1, Magic Jewel Powder ×3, 10.000.000 Coin |
| Savaşçı | 80 | 365 | (adı bozuk) | 521: Stamp of Strength ×1, Magic Jewel Powder ×3, 10.000.000 Coin |
| Rogue | 70 | 335 | Dark pursuer, Bloody Beast | 330: Nostrum of Speed ×1, Stamp of Dexterity ×1, Magic Shield Scroll ×1 |
| Rogue | 72 | 347 | (adı bozuk) | 522: Tail of Shaula ×1, Tail of Lesath ×1, Fang of Bakirra ×1, Magic Jewel Powder ×3 |
| Rogue | 75 | 360 | (adı bozuk) | 523: Stamp of Dexterity ×1, Magic Jewel Powder ×3, 10.000.000 Coin |
| Rogue | 80 | 366 | (adı bozuk) | 524: Nostrum of Speed ×1, Magic Jewel Powder ×3, 10.000.000 Coin |
| Büyücü | 70 | 336 | incineration, meteor Fall | 331: Nostrum of Magic ×1, Stamp of Magic Power ×1, Absolute Power Scroll ×1 |
| Büyücü | 72 | 348 | Light Staff | 525: Zombie Eye ×50, Gavolt wing ×50, Magic Jewel Powder ×2, 10.000.000 Coin |
| Büyücü | 75 | 361 | (adı bozuk) | 526: Stamp of Magic Power ×1, Magic Jewel Powder ×2, 10.000.000 Coin |
| Büyücü | 80 | 367 | (adı bozuk) | 527: Nostrum of Magic ×1, Magic Jewel Powder ×2, 10.000.000 Coin |
| Rahip | 70 | 337 | critical restore, imposingness | 332: Nostrum of Wisdom ×1, Stamp of Intelligence ×1, Judgment Scroll ×1 |
| Rahip | 72 | 349 | (adı bozuk) | 528: Stamp of Intelligence ×1, Magic Jewel Powder ×1, 10.000.000 Coin |
| Rahip | 74 | 357 | (adı bozuk) | 529: Nostrum of Wisdom ×1, Magic Jewel Powder ×1, 10.000.000 Coin |
| Rahip | 75 | 362 | (adı bozuk) | 530: Stamp of Intelligence ×1, Magic Jewel Powder ×2, 10.000.000 Coin |
| Rahip | 76 | 363 | (adı bozuk) | 531: Nostrum of Wisdom ×1, Magic Jewel Powder ×2, 10.000.000 Coin |
| Rahip | 78 | 364 | (adı bozuk) | 532: Stamp of Intelligence ×1, Magic Jewel Powder ×3, 10.000.000 Coin |
| Rahip | 80 | 368 | (adı bozuk) | 533: Nostrum of Wisdom ×1, Magic Jewel Powder ×3, 10.000.000 Coin |

## Bakılmayanlar

- İstenen eşyaların oyunda düşüp düşmediği / alınabildiği (fast'in alanı).
- Görevlerin client'tan baştan sona yapılabildiği.
