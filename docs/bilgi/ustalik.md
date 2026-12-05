# Ustalık (Master) eşyaları

Çıkaran: bugger, 2026-12-05. Yalnız veriden okundu; görevler oyunda yapılıp denenmedi.

## İki ayrı şey

1. **Ustalık = seviye 60 sınıf yükseltme** (105 → 106, 107 → 108, 109 → 110, 111 → 112; El Morad 2xx). Master panosu bunu gösterir.
2. **Skill açma görevleri** (`MAGIC.Etc` 334–390): usta **olduktan sonra** tek tek skill açar. Ustalık değildir (aşağıda ikinci tablo).

## 1. Ustalık için istenenler

Şart: ilk terfi yapılmış (sınıf % 100 = 5, 7, 9 ya da 11) ve seviye ≥ 60. Coin istenmiyor. İki ulus aynı eşyaları ister.

| Meslek | İstenen (eşya no) | NPC (El Morad / Karus) |
|---|---|---|
| Savaşçı | Lobo Pendant ×1 (320410011), Lupus Pendant ×1 (320410012), Lycaon Pendant ×1 (320410013), Magic Jewel Powder ×1 (379236000) | [Warrior Master] Skaki (14201 / 24201) |
| Rogue | Tail of Shaula ×1 (379040000), Tail of Lesath ×1 (379041000), Fang of Bakirra ×1 (379042000), Magic Jewel Powder ×1 (379236000) | [Secret Agent] Clarence (14202 / 24202) |
| Büyücü | Kekuri Ring ×1 (330310014), Feather of Harpy Queen ×1 (379046000), Zombie Eye ×50 (379044000), Magic Jewel Powder ×2 (379236000) | [Archmage] Drake (14203 / 24203) |
| Rahip | Holy water of Temple ×1 (379047000), Magic Jewel Powder ×1 (379236000), Silver bar ×1 (379067000) | [Priest] Minerva (14204 / 24204) |

NPC'ler haritada kayıtlı: Karus 24xxx bölge 1, El Morad 14xxx bölge 2 (`K_NPCPOS1098`).

### Kanıt

- `QUEST_HELPER`: görev no `sEventDataIndex = 273`, `bLevel = 60`, `nExchangeIndex` = 461 (savaşçı), 462 (rogue), 463 (büyücü), 464 (rahip).
- `ITEM_EXCHANGE` 461–464: yukarıdaki eşya ve adetler (`nOriginItemNum/Count`).
- Sunucunun çalıştırdığı betikler (`calistir/Quests/<NPC>_*.lua`): `EVENT 532` seviye ve sınıf şartı, `EVENT 536` aynı eşyaları sayar, `EVENT 537` alır ve `PromoteUser` çağırır.
- `../Knight-Online-Project-master` (başka sunucu sürümü) farklı eşyalar kullanıyor (8100900xx); bizim veriyle ilgisi yok, kullanılmadı.

## Client dosyası

`npm run ustalik` (araclar/) → `donusturulmus/web/oyun/ustalik.json`:

```json
{ "101": { "seviye": 60, "npc": "[Warrior Master] Skaki", "esyalar": [ { "no": 320410011, "adet": 1 } ] } }
```

Anahtar `ulus × 100 + meslek` (ulus 1 Karus, 2 El Morad; meslek 1 savaşçı, 2 rogue, 3 büyücü, 4 rahip). Coin istenirse `para` alanı gelir (şu an hiçbirinde yok). Eşyaların hepsi `esya/tum.json`'da var.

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
