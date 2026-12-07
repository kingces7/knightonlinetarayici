# Alt seviye kuralı: ganimet ve dükkanlar (fast, 2026-12-07)

Kural: low class en az +6, middle en az +3, high en az +1. Unique ve takılar değişmez.
SQL: `araclar/sunucu/alt-seviye-ganimet-dukkan-2026-12-07.sql` (**uygulandı, 2026-12-07 20:42**). Eşleme tablosu bugger'ın `KE_ALT_SEVIYE`'si.

Kurulum sonrası: mağaza ve Moradon ganimeti dışa aktarıldı, fiyat uyuşmayan 0. "Sunucu ITEM'inde olmayan 26" eski bir durum (değişiklikten önceki yedekte aynı 26 yuva): 101000, 101001 ve 201000 dükkan grupları; oyunda bunları açan NPC yok.

## Değişen yerler
| Yer | Tablo | Değişen yuva |
|---|---|---|
| Doğrudan canavar düşüşü | K_MONSTER_ITEM | 9 |
| Eşya grupları (Dragon/boss grupları dahil) | MAKE_ITEM_GROUP | 809 |
| Büyük rastgele grup (8888; 16 canavar yuvası) | MAKE_ITEM_GROUP_RANDOM | 6242 değişir, 28 silinir |
| Değişim ve kutu listeleri | ITEM_EXCHANGE | 435 (5'i girdi) |
| Deneyimli değişim | ITEM_EXCHANGE_EXP | 20 |
| NPC dükkanları ve GM Market | ITEM_SELLTABLE | 430 |
| Zar ödülleri, NPC düşüşü | ZAR_DUSUSU, K_NPC_ITEM | 0 (zaten uygun) |

Oranlar ve yuva düzeni değişmez (tek istisna aşağıdaki silme). Dükkanlarda dönüşümden doğan çift eşya yok.

## Silinen 28 low class silah (kullanıcı kararı, 2026-12-07)
Grup 8888'den çıkar (10468 → 10440 girdi): Combined Blade, Bastard Sword, Two-Handed Sword, Twei Hander, Battle Sword, War Sword, Great Sword, Giant Sword, Claymore, Flamberge, Bow, Short Bow, Bamboo Bow, Rapt Bow, Hunter's Bow, Composite Bow, Horn Bow, Crossbow, Wood/Orc/Wizard/Red Eye/Mythril/Bone/Mage/Alchemy Staff (+4'lü seri, +6'sı yok).
Yerine satır eklenmez. Gruptan seçim eşit olduğu için kalan her satırın şansı kendiliğinden binde 3 kadar artar.

## Karşılığı olmayan, dokunulmayan eşyalar
- **GM Market'te (dükkan grubu 999000) satılmaya devam eden 9 artısız low class silah:** iki Dagger, iki Short Sword, iki Priest Mace, üç boss/deneme silahı. Kalacaklar (kullanıcı kararı, 2026-12-07). Düşüş ve kutu listelerinde +6'sız low silah kalmaz.
- Dükkanda ayrıca (low class dışı ya da süs): Matchlock, Halloween Cane, Karus Guardian's Weapon, Tooth of Smilodon, süs eşyaları.
- Değişim listesinde: süs eşyaları.

## Dokunulmayanlar (düşüş ya da dükkan değil)
Canavar/NPC'nin elindeki silah görünümü (K_MONSTER, K_NPC), örs tarifleri (NEW_UPGRADE), sunucunun kullanmadığı ITEM_GROUP, MERCHANT_BOT_ITEM, Cinderella etkinlik setleri. Oyuncu eşyaları, TRASH_ITEMLIST ve BOT_MERCHANT_DATA bugger'ın `alt-seviye-ceviri-2026-12-07.sql` dosyasında. Görev betiklerinin doğrudan verdiği eşyalar taranmadı.

## Kurulum sırası (tek bakım penceresi; botlar, GameServer ve LogInServer kapalı)
1. `ke-alt-seviye-2026-12-07.sql` (kurulu), bugger'ın `alt-seviye-ceviri-2026-12-07.sql` dosyası, sonra bu SQL.
2. `araclar` klasöründe: `sunucu\magaza-disa-aktar.ps1` + `npm run magaza`; `sunucu\ganimet-disa-aktar.ps1 -Bolge 21` + `npm run ganimet`; `node oyun/magaza-fiyat-dogrula.ts`.
3. Sunucular yeni exe ile açılır.

Not: Drop Editor geçmişinden bundan önceki bir değişikliği geri almak eski (düşük artılı) numaraları geri getirir.
