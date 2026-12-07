# +reloaddrops ile anlık yükleme (2026-12-07)

**Durum:** Hazır, henüz kurulmadı. Kurulunca GM'in `+reloaddrops` yazması Drop, Exchange, Skill ve Item editörlerinin değişikliklerini sunucu yeniden başlamadan oyuna getirir. Map Editor yeniden başlatma istemeye devam eder.

| Editör | Tablolar | Anlık mı | Not |
|---|---|---|---|
| Drop | `K_MONSTER_ITEM`, `MAKE_ITEM_GROUP`, `ZAR_DUSUSU` | Güvenle | Zaten yükleniyordu |
| Exchange | `DEGISIM_LISTESI` | Güvenle | Zaten yükleniyordu |
| (takas) | `KE_TAKAS_ACIK` | Güvenle | Editör kaydedince liste kendiliğinden hesaplanır |
| Item, Drop fiyatları | `ITEM` | Dikkatle | Giyili eşyanın yeni değeri çıkarıp takınca ya da yeniden girişte işler. Silinen eşya yeniden başlatmaya kadar kalır |
| Skill | `MAGIC`, `MAGIC_TYPE1..9` | Dikkatle | Yükleme sırasında (yaklaşık 1 saniye) yapılan skill reddedilebilir |
| Map | `K_NPCPOS1098`, `K_NPC`, `K_MONSTER`, harita çarpışma dosyası | Yalnız yeniden başlatma | Canlı yenilemek için oyundaki bütün NPC'leri silip doğurmak gerekir; hayalet NPC ve çökme riski var |

Editörü olmayanlar değişmedi: `ITEM_EXCHANGE` (`+reloadtables`), `NEW_UPGRADE` (`+reloadupgrade`), NPC dükkan listeleri `ITEM_SELLTABLE` (yeniden başlatma).

**Neden editör kendisi yüklemiyor:** Komutu yalnız oyundaki bir GM gönderebiliyor. Editör veritabanına yazar ve `+reloaddrops` yazmanı söyler; kimse oyundan atılmaz.

## Kurulum sırası

1. `node araclar/oyun/takas-listesi.ts` (listeyi yazar; sunucu başlatma betiği de çalıştırır)
2. `araclar/sunucu/yamalar/takas-acik.patch`
3. `araclar/sunucu/yamalar/reload-hepsi.patch`
4. Derle, kur, yeniden başlat
5. Hemen ardından `git apply araclar/sunucu/yamalar/reload-editor.patch` (editör metinleri ve Item Editor "Uygula"sı)
