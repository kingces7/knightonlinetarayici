# Komple veri taraması — 2026-11-21 (hata-tarayici)
Salt okuma; hiçbir veri değişmedi. Araç çıktısı: `tarama-2026-11-21.md/.json`. 0 kritik, 0 yüksek, 4 orta (araç), 13 düşük.

## Açık bulgular (önem sırasıyla)
| # | Önem | Bulgu | Zorluk |
|---|---|---|---|
| Y-2 | Orta | NEW_UPGRADE: 413 satırda sonuç eşya ITEM'da yok (yükseltme olmayan eşya üretir); 1.244 satırda kaynak eşya yok | Orta |
| Y-3 | Orta | ITEM_EXCHANGE 622 satır olmayan eşyaya bağlı, 111 çıkışsız takas; QUEST_HELPER 14 satır (Hapa 14301 ×13, Moira 16047 ×1) takas satırı yok | Orta |
| Y-4 | Orta | 6 yerleşik canavarın iMagic'i MAGIC'te yok (9316 Gavolt, 9317 Bulture, 9318 Werewolf, 9322 Zombie, 9323 Skeleton bölge 92; 6751 Guard tower bölge 31) | Kolay |
| Y-5 | Orta | 706 skill, 121 efekt kimliğine bağlı; `efekt/fx/<id>.json` yok (21 dosya var) — skill görsel efektleri eksik | Zor |
| Y-6 | Orta | NPC konuşma/menü metinlerinde Korece kaybı: QUEST_TALK_US 478/12.060, QUEST_MENU_US 363/3.006; 44479 Scout Chief, Hemes (45034) | Kolay (2 NPC) / Orta (hepsi) |
| Y-7 | Düşük | QUEST_MENU_US 10 satır ve QUEST_TALK_US 58 satırda "�" | Kolay |
| Y-1 | Orta (araç) | Tarama aracı MAKE_ITEM_GROUP_RANDOM'u görmüyor: DB-DROP-03 (44 mob) yanlış alarm. `araclar/tarama/veritabaniKontrol.ts` ~146 | Kolay |
| DB-ITEM-01/11 | Orta/Düşük | 3 tamamen NULL satır, 3 birebir kopya | Kolay |
| DB-ITEM-04/03 | Orta/Düşük | 229 bozuk/boş adlı eşya; 0'ı normal esnafta, 7'si GM Market'te | Kolay |
| DB-ITEM-06 | Orta | 19 eşyanın client Item_Org_us karşılığı yok (910248000 War wing, 999000000 Pus Beginner Box, tattoo voucher'lar) | Orta |
| DB-ITEM-05/12 | Düşük | 940 NBSP/boşluk, 25 adda Türkçe harf ("[x GÜNLÜK]") | Kolay |
| Y-8/9 | Düşük | Ölü ganimet grupları (24 grup/428 slot), 5 satır eşya %0, 87 mobun ganimet satırı boş, sound.csv'de 290 eksik .ogg, Zones.csv'de 14 mini harita + 3 harita dosyası yok | Düşük |
| DB-POS/SHOP/DROP | Düşük | 80 ölü doğuş, 5 yerleşmemiş NPC, 26 bağlantısız mağaza slotu, 104 yerleşmemiş mob | Düşük |

## Yanlış alarm / sorun olmayanlar
- K_MONSTER_ITEM yüzde toplamı >10000: her yuva bağımsız atılıyor, sorun yok.
- Beyaz giyilebilir eşya: ITEM_SELLTABLE'da yalnız grup 999000 (GM Market); canavardan +7 üstü düşmez.
- Kural dışı yol yok (grup 9101 +8 istisnaları kullanıcı isteği).

## Temiz geçenler
ITEM min/max hasar, negatif fiyat, giyilebilir Duration/Ac, ganimet eşya numaraları, K_NPCPOS1098 sınırları, kapılar (94), USERDATA alt tabloları, web çıktısı (1.172 JSON okunuyor, 12.978 başvuruda eksik 0).

## Bakılmayanlar
Lua görev metinleri, UI doku içi Korece, paketli client klasörleri (Item/, fx/, UI/) başvuruları, NEW_UPGRADE/ITEM_EXCHANGE'in sunucuda işlenişi.
