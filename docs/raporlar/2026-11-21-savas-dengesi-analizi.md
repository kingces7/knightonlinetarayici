# Savaş dengesi analizi (2026-11-21)

Salt okuma. Hiçbir veri, kod ya da dosya değiştirilmedi. SQL taslağı yalnızca bu raporda; `araclar/sunucu/denge-taslagi.sql` yazılmadı.
Kaynaklar: `oyun-dosyalari/derleme/LILITH_Game-Server/GameServer` (Unit.cpp, Npc.cpp, User.cpp, MagicInstance.cpp, UserLevelExperienceSystem.cpp, UserDurationSkillSystem.cpp, UserHealtMagicSpSystem.cpp, UserAbilityHandler.cpp, NpcThread.cpp), veritabanı `LILITH_MYKO` (SELECT), karşılaştırma için açık kaynak `Knight-Online-Project-master/Source/GameServer`.

## 0. Yöntem ve sınırlar (önce bunu oku)

- Bakılan: `K_MONSTER` 2167 kayıt; haritada yerleşik (K_NPCPOS1098'de en az 1 yuva) **334** kayıt, bunların saldırgan (`byActType=1`, seviye>0) **320**'si; 3394 yuva; `LEVEL_UP` 83 satır; `COEFFICIENT` 24; `DAMAGE_SETTINGS` 1 satır; MAGIC/TYPE1/2/3 (mage ve rahip/savaşçı/hırsız beceri satırları).
- **Oyuncu tarafı bir MODELDİR, ölçüm değil.** Veritabanında gerçek karakter yok (kayıtlar silindi). Statü dağılımı (savaşçı STR %60 / STA %40, hırsız DEX, büyücü CHA), silah hasarı (`5 + 1,7×seviye`, 1 el kılıç; ITEM'daki en yüksek 1 el kılıç mor eşya 150) ve zırh AC'si (`seviye + 8,5×seviye×sınıf katsayısı`, ITEM'daki en yüksek takım ≈745) benim varsayımım. Sayılar **sınıflar ve seviyeler arası göreli karşılaştırma** içindir. Mutlak "kaç vuruşta ölür" değerine kesin gözle bakma; gerçek test karakteriyle doğrulanmadı.
- Formüller **sunucu kodundan** okundu (aşağıda 1. bölüm). Bu kısım kesin.
- İksir/HP-MP yenilenmesi kısmen incelendi (bkz. 8. Bakılmayanlar).

## 1. Sunucuda savaş formülleri (koddan okunan)

| Konu | Formül / değer | Kaynak |
|---|---|---|
| Oyuncu AP | savaşçı/büyücü/rahip: `((0,005×güç×(STR+40)) + katsayı×güç×seviye×STR + 3)×bonus + max(STR−150,0)`; hırsız DEX ile. `güç` = sağ el + sol el/2 | UserAbilityHandler.cpp:158-160 |
| Oyuncu AC | `COEFFICIENT.Ac(=1,0) × (seviye + eşya AC)` + STA>100 fazlası | UserAbilityHandler.cpp:170,315 |
| Ham hasar | `hit_B = 200×AP / (hedef AC + 240)` | Unit.cpp:417 (temp_hit_B) |
| Oyuncu normal vuruş | `0,75×hit_B + 0,3×rand(0..hit_B)` (ort. 0,9); **rahip** `0,15×hit_B + 0,2×rand` (ort. 0,25); **seviye>30 ve rahip değil: ×`rdamage`(0,2)** | Unit.cpp:359-377 |
| Canavara hasar | normal ve fiziksel beceri sonucu **×`montakedamage` (2,5)**; büyü (Tip 3) bu çarpandan **geçmez** | Unit.cpp:412 (yalnız GetDamage) |
| Beceri (Tip 1) | `hit_B × sHit/100`, + `0,3×rand(0..hit/10)`; Tip 1 becerisi **hiç ıskalamaz** (FAIL→SUCCESS) | Unit.cpp:312-321 |
| Okçu becerisi (Tip 2) | `0,6×hit_B×AddDamage/100 + rand(0..temp/10)` | Unit.cpp:333-339 |
| Büyücü büyüsü | `555×(|FirstDamage|×CHA/102,5)/(direnç+515)×0,85`, **−(asa hasarı×0,8+…)**; savaşçı canavara büyü ×0,5 | MagicInstance.cpp:5464-5650 |
| Isabet | `GetHitRate(oran)`: oran≥5 → %2 ıska … oran<0,2 → %50 ıska; "büyük başarı" payı oran yüksekse %35'e kadar | Unit.cpp:1091-1180 |
| Canavar→oyuncu | `hit_B = 200×sDamage/(AC+240)`; büyük başarı ×1,5; ortalama ≈ hit_B; tavan `2,6×sDamage` | Unit.cpp:788-845 |
| Canavar saldırı hızı | `sAttackDelay` ms (bandlarda 1200-3500, tipik 1500); `sStandtime` = 1000 ms (yerleşik 319/320) | Npc.cpp:1260,1273,3086 |
| Agro | hepsi `byActType=1` (saldıran); arama `bySearchRange`, takip `byTracingRange`, vuruş `byAttackRange`; 12 sn hasar almazsa takibi bırakır, yuvaya döner | Npc.cpp:1397,1870,3194-3200 |
| Yuva | merkez (LeftX,TopZ) ± `iRange` metre kare; `RegTime` sn | NpcThread.cpp:300-360 |
| Oyuncu max HP | `HpKatsayı×seviye²×STA + 0,1×seviye×STA + STA/5 + eşya HP + 20`, tavan `maxplayerhp`=14000 | UserHealtMagicSpSystem.cpp:237 |
| Oturarak HP | her 5 sn `seviye×(1+seviye/30)+3` (L60 → 183); ayaktayken HP yenilenmez (yalnız MP) | UserDurationSkillSystem.cpp:63-96 |
| Ölümde exp kaybı | `maxExp/20` (%5), seviye<6 yok, savaş bölgesinde yok, harita `ExpLost` ister | UserHealtMagicSpSystem.cpp:705-730, UserLevelExperienceSystem.cpp:10-20 |
| Altın | `iMoney × rand(70..100)/100`, tek düşüşte tavan 32000 | Npc.cpp:6235 |
| Max seviye | çalışan sunucu `calistir/GameServer.ini` GAMEMAXLEVEL=80 (Depo kopyasında 65) | ini |

`DAMAGE_SETTINGS` (tek satır): `montakedamage=2,5`, `rdamage=0,2`, `mondef=1,0`, `magemagicdamage=1,0`, `uniqueitem=1,3`, `highclassitem=1,1`, `rogue-mage=1,1`, `mage-warrior=1,4`, geri kalan sınıf çarpanları 1,0. (Sütun adları/sırasına göre elle eşleştirdim.)

## 2. Seviye bandı tablosu (yerleşik saldırgan canavarlar, medyan)

| Band | Tür | Yuva | Canavar sayısı | HP (min-maks) | Hasar (medyan) | AC | Exp | Altın | Isabet/Kaçınma | Vuruş arası (ms) | Agro/Takip/Menzil | Doğuş (sn) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1-10 | 19 | 166 | 282 | 40 (7-1500) | 6 | 41 | 37 | 22 | 3 / 5 | 2000 | 4 / 40 / 5 | 30 |
| 11-20 | 23 | 442 | 750 | 190 (30-1500) | 16 | 83 | 124 | 42 | 10 / 15 | 1700 | 5 / 45 / 5 | 30 |
| 21-30 | 20 | 101 | 504 | 745 (415-6000) | 60 | 207 | 1356 | 118 | 26 / 56 | 1500 | 5 / 45 / 5 | 30 |
| 31-40 | 36 | 169 | 721 | 1564 (214-4077) | 164 | 288 | 2625 | 150 | 44 / 103 | 1500 | 7 / 45 / 5 | 30 |
| 41-50 | 37 | 247 | 783 | 3255 (920-36451) | 341 | 324 | 5250 | 200 | 63 / 155 | 1500 | 10 / 50 / 5 | 30 |
| 51-60 | 49 | 310 | 1152 | 4664 (1452-55005) | 800 | 405 | 6212 | 239 | 104 / 211 | 1500 | 10 / 45 / 7 | 30-40 |
| 61-70 | 31 | 223 | 894 | 12668 (2155-43112) | 1259 | 504 | 13750 | 289 | 165 / 200 | 1500 | 10 / 45 / 5 | 30-45 |
| 71-83 | 27 | 827 | 1200 | 31496 (1000-89485) | 1805 | 576 | 13797 | 289 | 226 / 361 | 1500 | 15 / 45 / 5 | 30-40 |
| 84+ (olay/boss) | 78 | 1925 | 2379 | 55005 (1380-2,8M) | 2800 | 720 | 27343 | 1435 | 386 / 649 | 1500 | 15 / 45 / 5 | 3600 |

Gözlemler: agro menzili seviye arttıkça artıyor (4 → 15), takip 45 m sabit, saldırı menzili 5 (okçu/büyücü canavarlarda 25-35), 320 canavarın tamamı saldırgan. Altın 60. seviyeden sonra sabit (≈289). Medyan canavar HP'si 10→20: ×2,6; 20→30: ×2,8; 40→50: ×1,6; 50→60: ×1,4; 60→70: ×2,7. Seviye 84+ canavarlar (78 tür, 1925 yuva) haritada çoğunlukla olay/özel bölgelerde (Krowaz 75, Juraid 87, Savaş bölgeleri 105-111) ve Luferson/El Morad'ın üst bölümünde (Stone Golem L100 ×55, Giant golem L110 ×20 vb.).

Hunting bölgeleri (yuvaya göre canavar seviyesi): bölge 21 (Moradon) 0-34, 18 Kecoon Valley 5-24, 1 Luferson 24-60 yoğun / 70 / 80, 2 El Morad aynı, 71 (haritada adsız) 40-100, 72 Ardream 35-100, 32/33 Abyss 20-70. **Zayıf nokta:** bölge 1/2'de seviye 71-79 arası canavar yok (yalnız L70 ve L80 var); 61-64 arası yalnız L60 ve L65.

## 3. İlerleme eğrisi

### 3a. Seviye başına exp için kaç canavar (LEVEL_UP / yakın seviyedeki medyan canavar exp'i; boss ve 10208 yer tutucuları hariç)

| Seviye | LEVEL_UP exp | Canavar exp (medyan) | Gereken canavar | Birikimli |
|---|---|---|---|---|
| 5 | 81 | 31 | 3 | 8 |
| 10 | 711 | 54 | 13 | 44 |
| 20 | 7 355 | 231 | 32 | 245 |
| 30 | 51 750 | 1 645 | 31 | 448 |
| 40 | 332 800 | 3 500 | 95 | 914 |
| 50 | 2 140 164 | 6 562 | 326 | 2 559 |
| 53 | 3 598 558 | 6 212 | 579 | 4 328 |
| **54** | **23 883 413** | 5 250 | **4 549** | 8 877 |
| 55 | 35 662 560 | 5 250 | 6 793 | 15 670 |
| 60 | 82 250 242 | 7 437 | 11 060 | 66 521 |
| 65 | 505 247 349 | 13 133 | 38 472 | 214 404 |
| 70 | 1 005 247 349 | 13 750 | 73 109 | 518 132 |
| 75 | 180 742 047 | 10 500 | 17 214 | 746 751 |

Çarpanlar (olay/premium/parti bonusu hariç; sunucuda `ExpChange` içinde premium, event, klan, perk yüzdeleri toplanarak eklenir). Canavar başına 20-30 sn varsayımıyla L54 ≈ 25-38 saat, L60 ≈ 80-90 saat, L70 ≈ 500+ saat. 51-53 arası yumuşak (350-580), **54'te ani ×8 zıplama**.

**LEVEL_UP tablosundaki açık düzensizlikler** (kanıt: `SELECT level,Exp FROM LEVEL_UP`):
- 53 (3 598 558) < 52 (3 714 597): azalıyor.
- 54: 3,6 M → 23,9 M (×6,64); 60: 82,25 M, 59'un yalnız ×1,03'ü; 62: ×2,03.
- **73-83 hepsi 180 742 047**; 72'de 1 305 247 349 idi → 73'te düşüş ×0,14, sonra 11 seviye aynı değer. Çalışan sunucu en çok 80 seviyeye izin veriyor (GAMEMAXLEVEL=80).
- Not: önceki belgelerde (`docs/YAPILACAKLAR.md` satır 94) "deneyim eğrisi sunucu LEVEL_UP'tan, orijinale çevrildi" yazıyor. Yani bu tablo **orijinal kabul edilmişti**; ben orijinal Myko değerini doğrulayamadım (elimde kıyas kaynağı yok). Bu yüzden öneri B2 bir karardır, "kesin hata" değil. Zıplama ve düşüşler yine de veri açısından açıktır.
- Dikkat: exp istemciye 32 bit gidiyor olabilir; LEVEL_UP'ı 2,1 milyarın üstüne çıkarma (kontrol edilmedi).

### 3b. Karakter-canavar karşılaşması (MODEL; seviyeye uygun medyan canavar, `±2` seviye)

"Beceri vuruşu" = o seviyedeki en yüksek `sHit`'li saldırı becerisi (savaşçı/hırsız: L<10 %45-50, L30 %70, L50 %90-100, L60 %130, L80 %200; rahip %40-80); büyücü = tek büyü (seviyeye göre en iyi sürekli büyü, cooldown'sız). "Ölüm" = canavar karakteri öldürene kadar canavar vuruşu.

| Seviye | Canavar HP / hasar / AC | Sınıf | Normal vuruş | Beceri vuruşu | Canavarı öldürmek için beceri vuruşu | Canavarın karakteri öldürmesi için vuruş | Karakter HP |
|---|---|---|---|---|---|---|---|
| 10 | 100 / 11 / 50 | Savaşçı | 31 | 24 | 4,1 | 24 | 132 |
| | | Hırsız | 46 | 36 | 2,7 | 29 | 121 |
| | | Büyücü | 20 | büyü 26 | 3,8 | 19 | 116 |
| | | Rahip | 6 | 11 | 9,5 | 22 | 124 |
| 30 | 1108 / 89 / 210 | Savaşçı | 92 | 93 | 11,9 | 19 | 603 |
| | | Hırsız | 140 | 142 | 7,8 | 20 | 470 |
| | | Büyücü | 38 | büyü 214 | 5,2 | 10 | 407 |
| | | Rahip | 16 | 39 | 29 | 14 | 484 |
| 40 | 1992 / 229 / 345 | Savaşçı | **24** | 124 | 16 | 15 | 1017 |
| | | Hırsız | **37** | 188 | 10,6 | 13 | 751 |
| | | Büyücü | 8 | büyü 338 | 5,9 | 6,5 | 627 |
| | | Rahip | 19 | 63 | 32 | 9,5 | 776 |
| 50 | 4056 / 520 / 360 | Savaşçı | 39 | 218 | 18,6 | 11 | 1580 |
| | | Hırsız | 57 | 323 | 12,6 | 9,4 | 1119 |
| | | Büyücü | 11 | büyü 425 | 9,5 | 4,6 | 904 |
| | | Rahip | 28 | 90 | 45 | 7,1 | 1156 |
| 60 | 4885 / 919 / 432 | Savaşçı | 63 | 461 | 10,6 | 10 | 2312 |
| | | Hırsız | 93 | 681 | 7,2 | 8,5 | 1584 |
| | | Büyücü | 12 | büyü 1401 | 3,5 | 4,8 | 1584 |
| | | Rahip | 41 | 135 | 36 | 6,7 | 1801 |
| 70 | 21167 / 1259 / 504 | Savaşçı | 88 | 643 | 33 | 12 | 3410 |
| | | Hırsız | 127 | 933 | 23 | 9,8 | 2272 |
| | | Büyücü | 14 | büyü 1629 | 13 | 5,6 | 2272 |
| | | Rahip | 54 | 175 | 121 | 7,9 | 2617 |
| 80 | 31496 / 1918 / 500 | Savaşçı | 128 | 1440 | 22 | 12 | 4810 |
| | | Hırsız | 184 | 2080 | 15 | 9,8 | 3131 |
| | | Büyücü | 17 | büyü 1857 | 17 | 5,2 | 3131 |
| | | Rahip | 74 | 239 | 132 | 7,6 | 3642 |

Anlam (modelden):
1. **L30→L31 uçurumu:** `rdamage=0,2` seviye>30 oto-vuruşu 5 kat düşürür. Savaşçı L40'ta canavarı normal vuruşla öldürmek ≈82 vuruş, beceriyle 16. Beceri kullanmayan oyuncu 31. seviyeden sonra ilerleyemez. Bu kural "orijinal" değil (bkz. B4).
2. **Hırsız savaşçıdan ≈1,5 kat hızlı** her seviyede (çift hançer: sol el güç/2 eklenir; zırh daha zayıf, ölüm vuruşu sayısı biraz düşük). Beceri/DPS oranları (savaşçı=1): hırsız 1,45-1,5; rahip L20 0,57 → L40 0,5 → L60 0,29 → L80 0,17 (rahip beceri tablosu basit modellendi, destek sınıfı olduğu için tasarım olabilir).
3. **Büyücü:** L20-60 tek büyü canavarı 1,4-9 büyüde öldürür (savaşçıdan hızlı), L70-80'de 13-17 büyü (savaşçıdan yavaş çünkü büyü `montakedamage` çarpanından geçmiyor, fiziksel beceri ×2,5 alıyor). Cooldown ve MP sınırı modelde yok; büyücü en çok MP ile sınırlı. Büyücünün karakteri öldürme vuruşu en düşük (4,6-10): canavar vuruşu AC düşük sınıfa daha sert.
4. Canavarın karakteri öldürme vuruşu: 15-24 (L10-30), 10-15 (L40-60), 12 (L70-80) savaşçıda; yani canavar 10-12 vuruşta öldürüyor. Canavar vuruş hızı 1,5 sn → bir canavarla baş başa kalan savaşçı L60-80'de ≈15-18 sn dayanır, karakter canavarı 10-22 sn'de öldürür: **dengeli, çok sıkı**. İksirsiz bir canavardan fazlasına dayanılmaz.

(Modelin zayıfı: rahip ve hırsız beceri tabloları kaba; gerçek gear/statüyle ±%50 sapabilir.)

## 4. Seviye farkı (canavar seviyesi − oyuncu seviyesi)

| Etki | Bu sunucu | Orijinal (Knight-Online-Project-master) | Uyumlu mu |
|---|---|---|---|
| Hasar | yok (yalnız AC/AP/seviye katsayısı) | aynı | evet |
| Isabet/ıska | `GetHitRate(oran)` oranı karakter isabeti/canavar kaçınması; `+1,0` eklenmiş | `+1,0` yok, ıska daha sık | kısmen (ıska azaltılmış) |
| Beceri ıskası | Tip 1 hiç ıskalamaz, Tip 2 %25 kurtarma | normal | **özelleştirilmiş** |
| Exp çarpanı (solo) | **`GetRewardModifier` ilk satırda `return 1.0f;`** — orijinal 0,2/0,5/0,8 kuralı devre dışı | seviye farkı ≤−14 → 0,2; −13..−8 → 0,5; −7..−2 → 0,8 | **HAYIR** (B3) |
| Parti exp çarpanı | sabit 1 (`GetPartyRewardModifier` çağrılmıyor) | 2/5/8 fark → 1,2/1,5/2,0 | **HAYIR** |
| Parti exp bölünmesi | her üye **tam** exp alır | `exp × (1+0,3×(n−1)) × seviye / toplamSeviye` | **HAYIR** (B1) |

## 5. Canavar yoğunluğu, doğuş, agro

- Yuva başına medyan 5 canavar (hırsız/yürüyen), alan 2×iRange karesi; bölge 1/2'de yoğunluk 100 m² başına p25/medyan/p75 = 125/125/125, p95 = 255 (yani 20×20 m'de ≈5 canavar). Üst uç: bölge 1'de `Dark eyes L31` ve `Stinger L34` yuvaları, 5 canavar 6×6 m'de (1389) — 7 yuva; küçük, ama aynı anda çekiliyor.
- Doğuş (RegTime) medyan 30 sn tüm bandlarda; 41-83 bölge 1/2'de 40-45 sn; bossler 32000 sn (Antares/Hyde, 5'er adet bölge 1) veya 3600 sn. **Tutarlı** (30→45), seviye arttıkça doğuş hafif uzar.
- `sStandtime`: yerleşik 319/320 canavarda 1000 ms (ihtiyatla önceki gezinme düzeltmesinden), 1 canavar 10000 ms.
- Agro/takip/saldırı menzili bandlara göre artan ve tutarlı (4→15 arama; takip 45 m). 17 canavarda arama 100 (boss/olay), 27'de takip 100.
- `iRange=0` (aynı noktada doğan) 78 yuva (çoğu bölge 71-83 band; sorun değil).

## 6. Bulgular

Önem sırası. "Etkilenen / bakılan" ve kanıt belirtildi.

### B1 — Parti deneyimi bölünmüyor, her üye tam exp alıyor — YÜKSEK
- Etkilenen: tüm parti kazançları (8 kişilik parti = 8× toplam exp).
- Kanıt: `User.cpp` RecvUserExp, parti bölümü: `fPartyModifierXP = 0.3f` tanımlı ama exp için kullanılmıyor; her üyeye `pUser->ExpChange(..., nFinalExp)` (aynı sayı). NP satırı (`nFinalLoyalty * (1 + fPartyModifierNP*(n-1)) * level/nTotalLevel`) doğru bölünüyor. Orijinal kaynak (`Knight-Online-Project-master/Source/GameServer/User.cpp:1907`): `(nFinalExp*(1+fPartyModifierXP*(n-1))) * GetLevel()/nTotalLevel`.
- Oyuna etkisi: parti ile çiftçilik tek oyuncudan 3-8 kat hızlı; parti-solo dengesi bozuk.
- Çözüm: C++ düzeltmesi (`GameServer`, yeniden derleme, sunucu yeniden başlatma). Orijinal formülü exp'e uygula; parti seviye çarpanı için `GetPartyRewardModifier` yeniden bağla.
- Risk: orta (kod + derleme; test için iki karakterle parti). **Karar gerek:** evet (kullanıcı "orijinal kural" dediği için büyük olasılıkla evet).

### B2 — LEVEL_UP eğrisi: 53<52, 54'te ×6,6 zıplama, 73-80 sabit — YÜKSEK/ORTA
- Etkilenen: 83 satırın 33'ü (53, 54, 60-62, 73-83).
- Kanıt: bölüm 3a. Gereken canavar sayısı 51 → 357, 53 → 579, 54 → 4 549, 60 → 11 060, 70 → 73 109.
- Oyuna etkisi: 54. seviyede ilerleme fiilen durur; 61-72 arası aşırı yavaş; 73+ aniden kolay (13 k canavar/seviye).
- Çözüm: SEÇENEK A (minimum): yalnız 53'ü düzelt ve 73-80'i 72'nin devamı yap — ama 54-72 aşırı yüksek kalır. SEÇENEK B (önerilen, bkz. 7. bölüm SQL): 51-80'i "canavar exp × hedef sayı" ile düzgün artan yap (51'de 357, 60'ta 600, 70'te 1000, 80'de 1450 canavar/seviye). SEÇENEK C: hiç dokunma.
- Risk: B orta — tüm oyuncuların seviye dağılımını etkiler (şu an kayıt yok, bu yüzden en uygun zaman). 2,1 milyarı aşma.
- **Karar gerek:** evet (orijinal LEVEL_UP'ı bilen kullanıcıya sorulmalı: bu tablo Myko'nun orijinali mi?).

### B3 — Seviye farkı exp çarpanı kapalı (orijinal kural devre dışı) — ORTA
- Kanıt: `Npc.cpp:675-688` `GetRewardModifier`: ilk satır `return 1.0f;` ardından orijinal 0,2/0,5/0,8 mantığı ölü kod. Parti yolunda `float fModifier = 1;` ve `GetPartyRewardModifier` yorum satırı (User.cpp RecvUserExp).
- Etkisi: seviye 60 oyuncu L10 canavardan hâlâ tam exp alır (şu an exp'ler seviyeyle ölçeklendiği için sınırlı), özellikle aykırı yüksek exp'li düşük seviyeli canavarlar (B5) çiftçilenebilir.
- Çözüm: `return 1.0f;` satırını kaldır (kod, yeniden derleme); isteğe bağlı parti çarpanını da yeniden bağla.
- Risk: düşük-orta; B1 ile aynı derlemeye konur. **Karar gerek:** evet (orijinale dönüş).

### B4 — `DAMAGE_SETTINGS`: `montakedamage=2,5`, `rdamage=0,2` orijinalden sapıyor, L30 uçurumu — ORTA
- Kanıt: kod bölüm 1; orijinal normal vuruş `0,85×hit_B + 0,3×rand(0..hit_B)` (ort. 1,0×), çarpan yok. Burada: L≤30 normal = 0,9×2,5 = **2,25× orijinal**; L>30 (rahip dışı) = 0,9×0,2×2,5 = **0,45× orijinal**; rahip her seviyede 0,25×2,5 = 0,625×; Tip 1 fiziksel beceri ≈ orijinalin 2,2×'i; Tip 2 ≈ 1,6×; büyü (Tip 3) 1× (çarpandan geçmiyor); savaşçı canavara büyü ×0,5.
- Etkisi: oto-vuruş L30→31'de 5× düşer; beceri ≫ oto-vuruş; fiziksel sınıflar canavara büyücüye göre L70-80'de avantajlı.
- Çözüm (kararlı): (a) hiç dokunma ve belgele; (b) `rdamage` 0,2 → 0,4 (oto-vuruş L>30 yarı yarıya düzelir; **PvP'de de çarpan etkili**, çünkü `rdamage` hedef türüne bakmaz); (c) orijinale dön: `montakedamage=1,0`, `rdamage=1,0` — bu durumda tüm canavar HP/hasar değerleri yeniden gözden geçirilmeli (canavar HP medyanları 2,5× yüksek olduğu için tasarımı bozar).
- Risk: (b) düşük, geri alınabilir tek satır; (c) çok yüksek. **Karar gerek:** evet.

### B5 — K_MONSTER aykırı exp/altın (yerleşik) — ORTA
Aynı bandın medyanından ≥3× büyük/küçük: 81 canavar; yarısı olay/quest bölgesi (75, 87, 105-111, 76, 84). Oyuncu avlanma bölgelerinde asıl sorunlular (kanıt: K_MONSTER+K_NPCPOS1098 sorgusu):
| sSid | Ad | Seviye | HP | Exp | Band medyanı exp | Yer |
|---|---|---|---|---|---|---|
| 7001/7002 | Orc bandit / archer | **10** | 1500 | **28958 / 39796** | 37 | bölge 32-33 (37 canavar). HP/AC/hasar L~45 canavarı gibi; seviye etiketi yanlış |
| 1150 | Skeleton | 31 | 1193 | 9468 | 2625 | bölge 1 (21 canavar) |
| 503 | Shadow seeker | 29 | 1028 | 9408 | 1356 | bölge 30-33 (4) |
| 6927 | paralyzer | 37 | 1564 | 9277 | 2625 | bölge 72 (20) |
| 602 | Wild smilodon | 39 | 1769 | 16415 | 2625 | bölge 71 (1) |
| 2802/2805/2808 | Orc bandit Warrior/archer/Sorcerer | 60 | 1452-3630 | 53088-69423 (altın 2585) | 6212 | bölge 72 (26) |
| 2803/2806/2809 | aynı, L70 | 70 | 2155-5389 | 53088-69423 (altın 3560) | 13750 | bölge 72 (15) |
| 1691 | Orc sniper | 60 | 1669 | 38844 | 6212 | bölge 13 (5) |
| 9258, 9254 | Tarantula / Wandering Knight Ghost | 50 | 34145 / 36451 | 10208 / 52154 | 5250 | bölge 35 (47), altın 4978 |
- Ayrıca **`exp = 10208` yer tutucu gibi**: 13 yerleşik/146 tüm kayıtta (Tarantula, Goblin L40 hp214, Summons Bridge L12 ×360, boss Ultima/Isiloon/Felankor, [Quest] canavarları). Bunlarda exp gerçek değer değil (boss exp'i 10208 ama HP 800 000-2,8 M).
- Çözüm: `7001/7002` seviyesini ≈45'e çek ve exp/altını bandın medyanına indir; 1150, 503, 6927, 602, 1691 ve Orc bandit elitlerini band medyanına çek (7. bölüm SQL); yer tutucu 10208 bossları için exp'i gerçek değere (kararla) değiştir. Quest/olay bölgelerini kullanıcıya sor.
- Risk: düşük (tek canavar satırı), geri alınabilir. **Karar gerek:** yalnız olay/boss exp'leri için.

### B6 — Boss 5 saniyede doğuyor — ORTA
- Kanıt: `K_NPCPOS1098`: `NpcID 32601` (Kekurikekukaka L30, HP 6000, exp 3465, altın 1200) ve `32600` (Dragon tooth Mentor L68, HP 12668, exp 61818, altın 2019), bölge 21, `RegTime=5`. Aynı bandın boss/elit canavarları 1800-32000 sn.
- Etkisi: 5 sn'de bir doğan, 61818 exp veren canavar (L68 bandında medyanın 4,5×'i) → tek noktada sınırsız çiftçilik.
- Çözüm: `RegTime` 5 → 1800 (ya da kullanıcının istediği). Test amaçlı konmuşsa kaldır.
- Risk: çok düşük. **Karar gerek:** bunlar kasıtlı test canavarı mı?

### B7 — Aynı ad, tutarsız varyantlar — DÜŞÜK/ORTA
- `Troll Warrior L80`: sSid 1722/1772 hasar **3760**, 1742 hasar **6016** (HP 45828), 6918 hasar 1260. 6016 hasarlı olan (bölge 71-73, 30 canavar) modelde L80 karakteri ≈4 vuruşta öldürür; diğerleri 6-12. `Zindan Monster` (3710) da aynı 45828/6016 (savaş bölgesi 105-111, olay).
- `Deruvish L60` HP 18890 (band medyanı ×4,1) exp 10500/17500; L60'ta exp/HP oranı 0,55; L60 diğerleri 1,8. Çiftçilik değeri düşük.
- Çözüm: 1742'yi 3760'a çek; Deruvish HP'sini ya da exp'ini dengele (karar). Risk düşük.

### B8 — Seviye kapsama boşlukları — DÜŞÜK
Bölge 1/2'de 71-79 arası ve 61-64 arası canavar yok; 21-23'te yok. Boşlukta oyuncu bir üst/alt seviye canavarla avlanır (kill/seviye 17k, bkz. 3a). Çözüm: B2'den sonra gerekirse canavar ekle. Karar: yok.

### B9 — Ölüm kaybı yüksek exp'lerle çarpılıyor — BİLGİ
`maxExp/20`: L54'te 1,19 M exp (≈237 canavar), L60'ta 4,1 M (≈550 canavar). B2'nin sonucu olarak ölüm cezası çok ağır; B2 çözülünce kendiliğinden normale döner. Yalnız not.

### B10 — Tek vuruşluk/yenilemeyen canavarlar — TEMİZ (bilgi)
- Tek vuruşta ölen: `Worm` (HP 7), `Bandicoot` (11), `Earth Worm` (14) — L1-2 bölge 21; kasıtlı başlangıç canavarı, sorun yok.
- Hasarı 0 / isabeti 0 yerleşik "canavar": `Old Box` (8614, bölge 75), `Treasure Chest` (8634), `Guard tower` 6751 (bölge 31, HP 100 000): hareketsiz nesne; saldırmaz, exp'i 3000/0. Kasıtlı olabilir.
- Öldürülemez: yok (en yüksek 2,85 M HP Ultima/Felankor, bossa özel bölgede; L80 savaşçıda ≈2000 beceri vuruşu).

## 7. Önerilen DENGE PAKETİ (taslak; hiçbir şey uygulanmadı)

Her kalem tek başına uygulanıp geri alınabilir. Önce yedek: `SELECT * INTO <TABLO>_YEDEK_20261121 FROM <TABLO>` (LEVEL_UP, K_MONSTER, K_NPCPOS1098, DAMAGE_SETTINGS). Tablo değişikliklerinden sonra GameServer yeniden başlatılmalı (tablolar açılışta yüklenir; GM `reloadtables` yetkisi var ama kullanılmadı).

| # | Değişiklik | Etkilenen | Zorluk | Risk | Karar |
|---|---|---|---|---|---|
| P1 | Parti exp'i orijinal formüle çevir (kod: `User.cpp` RecvUserExp) | tüm parti | orta (derleme) | orta | evet (B1) |
| P2 | `GetRewardModifier` içindeki `return 1.0f;` sil (kod: `Npc.cpp:677`) + parti çarpanı | tüm exp | düşük (derleme) | düşük-orta | evet (B3) |
| P3 | LEVEL_UP 51-80'i düzgün artan yap (SQL aşağıda) | 30 satır | düşük | orta | evet (B2) |
| P4 | Aykırı yerleşik canavar exp/altın/seviye düzelt (SQL) | 12 canavar | düşük | düşük | kısmen |
| P5 | `32600`/`32601` doğuşu 5 → 1800 sn (SQL) | 2 yuva | çok düşük | çok düşük | evet (B6) |
| P6 | `1742` hasar 6016 → 3760 (SQL) | 1 canavar | çok düşük | düşük | hayır |
| P7 | `rdamage` 0,2 → 0,4 (SQL) | tek ayar | çok düşük | düşük (PvP etkisi var) | evet (B4) |

### SQL taslağı (çalıştırma; değerleri onaydan sonra kesinleştir)

```sql
-- 0) YEDEKLER (hepsi, önce)
SELECT * INTO LEVEL_UP_YEDEK_20261121        FROM LEVEL_UP;
SELECT * INTO K_MONSTER_YEDEK_20261121       FROM K_MONSTER;
SELECT * INTO K_NPCPOS1098_YEDEK_20261121B   FROM K_NPCPOS1098;
SELECT * INTO DAMAGE_SETTINGS_YEDEK_20261121 FROM DAMAGE_SETTINGS;

-- P3) LEVEL_UP 51..80 (hedef: canavar/seviye 357 -> 600(L60) -> 1000(L70) -> 1450(L80); 2,1 milyarın altında)
UPDATE LEVEL_UP SET Exp = CASE level
 WHEN 51 THEN 2353000   WHEN 52 THEN 2565000   WHEN 53 THEN 2782000   WHEN 54 THEN 3005000
 WHEN 55 THEN 3232000   WHEN 56 THEN 3464000   WHEN 57 THEN 3700000   WHEN 58 THEN 3942000
 WHEN 59 THEN 4189000   WHEN 60 THEN 4440000   WHEN 61 THEN 4736000   WHEN 62 THEN 5032000
 WHEN 63 THEN 6696000   WHEN 64 THEN 8512000   WHEN 65 THEN 10480000  WHEN 66 THEN 11113000
 WHEN 67 THEN 11757000  WHEN 68 THEN 12411000  WHEN 69 THEN 13075000  WHEN 70 THEN 13750000
 WHEN 71 THEN 14379000  WHEN 72 THEN 15009000  WHEN 73 THEN 15640000  WHEN 74 THEN 16272000
 WHEN 75 THEN 16905000  WHEN 76 THEN 17539000  WHEN 77 THEN 18173000  WHEN 78 THEN 18809000
 WHEN 79 THEN 19445000  WHEN 80 THEN 20083000 END
WHERE level BETWEEN 51 AND 80 AND RebithLevel = 0;   -- 81-83 dokunma
-- Not: LEVEL_UP'ta 83 satır var, tek RebithLevel=0 satırı/ seviye. Bu hesap 51-60 canavar exp'ini 6500-7400, 65+ için 13100-13800 varsayıyor.
-- Seçenek A (yalnız 53 ve 73-80 düzelt): UPDATE LEVEL_UP SET Exp=4000000 WHERE level=53 AND RebithLevel=0;  (+ 73..80 = 1,4 .. 2,1 milyar; önerilmez, bkz. B2)

-- P4) aykırı exp/altın (band medyanına çek; seviye etiketini bandın gerçek gücüne çek)
UPDATE K_MONSTER SET sLevel=45, iExp=5250,  iMoney=200 WHERE sSid IN (7001,7002);       -- Orc bandit / archer (L10 -> L45)
UPDATE K_MONSTER SET iExp=2625  WHERE sSid IN (1150,6927,602);                         -- L31/37/39 medyan
UPDATE K_MONSTER SET iExp=1356  WHERE sSid=503;                                        -- L29
UPDATE K_MONSTER SET iExp=6212  WHERE sSid=1691;                                       -- Orc sniper L60
UPDATE K_MONSTER SET iExp=8750,  iMoney=300 WHERE sSid IN (2802,2805,2808);            -- Orc bandit L60 elitleri
UPDATE K_MONSTER SET iExp=13750, iMoney=400 WHERE sSid IN (2803,2806,2809);            -- Orc bandit L70 elitleri
-- Karar bekleyenler: 9258/9254 (Delos bossları), 10208 yer tutucu bossları (Ultima 9888, Isiloon 5551/5701, Felankor 5702/7035, Ashiton), quest/olay bölgeleri

-- P5) boss doğuş süresi
UPDATE K_NPCPOS1098 SET RegTime=1800 WHERE NpcID IN (32600,32601) AND RegTime=5;       -- 2 satır

-- P6) varyant tutarsızlığı
UPDATE K_MONSTER SET sDamage=3760 WHERE sSid=1742 AND sDamage=6016;

-- P7) oto-vuruş uçurumu (PvP etkisi var; geri al: 0.2)
UPDATE DAMAGE_SETTINGS SET rdamage = 0.4;
```

Kod değişiklikleri (P1, P2) taslak:
```
// Npc.cpp ~677  GetRewardModifier: şu satırı sil
    return 1.0f;
// User.cpp RecvUserExp parti bölümü: her üye için
    TempValue = (nFinalExp * (1 + fPartyModifierXP * (nPartyMembers - 1))) * (double)pUser->GetLevel() / (double)nTotalLevel;
    // (+ GetPartyRewardModifier(nTotalLevel, nPartyMembers) ile çarp)
```

## 8. Bakılmayanlar (sorun yok DEMİYORUM)

- **İksir/yenilenme:** oturarak HP/MP formülü okundu; iksir değerleri örnekle bakıldı (Premium HP iksiri 720 HP/2 sn, MP 1920) ama seviye bazlı normal HP/MP iksir tablosu ve alım fiyatı ayrıntılı çıkarılmadı. İksir ile oynanış ("savaşçı L60'ta kaç iksir harcar") hesaplanmadı.
- **Hırsız okçu (Tip 2) becerileri, rahip hasar becerileri (Tip 3 −960 vb.), kurian sınıfı** tam DPS modeline girmedi; rahip modelinde yalnız temel+kaba Tip 1.
- **Büyücü MP sınırı ve cooldown'ları** (`ReCastTime` 4-60 sn) modele girmedi; büyü sayıları cooldown'suz tek vuruş hesabı.
- **PvP sınıf çarpanları** (`DAMAGE_SETTINGS` `warrior-rogue` vb.) kısaca tablo olarak okundu; `mage-warrior = 1,4` ve `rogue-mage = 1,1` dışında 1,0. PvP dengesi incelenmedi.
- **Premium/olay/klan/perk exp bonusları** hesaba katılmadı (ExpChange içinde toplanıyor).
- **Ganimet/eşya drop dengesi** (K_MONSTER_ITEM) bu rapor kapsamı dışı.
- Quest/olay bölgelerinin (75, 76, 84, 87, 105-111) bandları ayrı analiz edilmedi; yalnız not edildi.
- Çalışan `GameServer.exe`'nin kaynaktan derlenmiş olduğu varsayıldı (kaynak `calistir` ile tutarlı ini kontrol edildi, ikili karşılaştırma yapılmadı).

## 9. Temiz geçenler
- Yuva yoğunluğu (3394 yuva, hepsi `iRange` ve `NumNPC` ile makul; yalnız 7 küçük yoğun nokta).
- Doğuş süresi bandlar arası tutarlı (30 → 45 sn).
- Agro/takip/saldırı menzili bandlarda artan, tutarlı.
- Yerleşik canavarda HP≤0 / seviye≤0: yok (yalnız Old Box/Treasure Chest/Guard tower hasar 0, nesne).
- `sStandtime` 1000 ms (319/320 yerleşik).

## 10. Önerilen sonraki adım
1. Kullanıcıya sor: LEVEL_UP (B2), parti exp (B1) ve oto-vuruş (B4) için karar. P1+P2 aynı derlemeye konur.
2. P5, P6 ve P4'ün düşük riskli kısmı (7001/7002, 1150, 503, 6927, 602, 1691) için "uygula" onayı al.
3. Onaydan sonra gerçek bir test karakteriyle (L40/60/80, savaşçı+büyücü) modeldeki "kaç vuruşta öldürür" sayılarını doğrula ve gerekirse eğriyi ayarla.
