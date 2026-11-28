## Görev: Bütün can (HP) ve mana (MP) iksirleri kullanılabilir (bugger, 2026-11-28)

### 1. Değiştirilen dosyalar
- `araclar/oyun/iksirler.ts` (yeni) + `araclar/package.json` (`npm run iksirler`): veritabanından (MAGIC + MAGIC_TYPE3 + ITEM) bütün can/mana iksirlerini, client `SkillMagicTable_us.tbl`'den efekt ve süre alanlarını alıp `donusturulmus/web/oyun/iksir.json` üretir (PowerShell'den çalıştırılır).
- `donusturulmus/web/efekt/fx/` (git dışı): `npm run efekt -- 358 601 602 701 702 2202 2401 2601 2602` ile 9 efekt (602, 702, 2602, 358, 2202, 2401 yeni).
- `client/src/oyun/veri.ts` (ortak): `IksirKurali`, `iksirEsya`, `iksirBeceri`, `iksirleriYukle`.
- `client/src/main.ts` (ortak, cerrahi): `iksirKullan`; envanter sağ tık ve skill çubuğu → iksir; sunucu BECERI paketinde iksir dalı (kendinde/başkasında efekt); yükleme listesine `iksirleriYukle`; arayüze `iksir` bağlamı.
- `client/src/arayuz/oyunArayuzu.ts` (**ross'un dosyası**, küçük bağlama): `ArayuzBaglami.iksir`; `cubugaKoy` iksiri kabul eder; `cubukCiz` iksir simgesi çizer (çantada kalmadıysa soluk); envanterden çubuğa sürükle-bırak.
- `kopru/protokol/envanter.ts` + test: `esyaAdediDegisti` (WIZ_ITEM_COUNT_CHANGE 0x3D) gerçek biçime göre düzeltildi (kayıt başına 23 bayt, `u32` adet, dayanıklılık okunuyor); iksir örneğiyle yeni test.
- `client/scripts/iksirTesti.mjs` (yeni): sunucuya bağlı headless test (port 9465, `?sessiz`, ptah).
- `araclar/sunucu/ptah-iksir-test.sql` (yeni, şifresiz): test karakteri `ptah`'ı seviye 60 / can 50 / mana 50 / 11 çeşit iksir ×10'a getirir. Yedek: `USERDATA_YEDEK_PTAH_20261128`.
- **Veritabanı:** ptah hesabına protokolle ana karakter `ptah` (Karus, Wrinkle Tuarek Mage) açıldı ve yukarıdaki SQL ile test durumuna getirildi. Sunucu kaynağı ve başka hiçbir karakter değişmedi; GameServer yeniden başlatılmadı.

### 2. Yapılan işlemler
**Sunucu kuralı (kaynak + veritabanı, tahmin yok):**
- İksir = MAGIC satırı: `ItemGroup 9`, `Type1 3`, `Type2 0`, `Moral 1` (kendine), `UseItem` = tüketilen eşya.
- MAGIC_TYPE3 alanları:
  - `DirectType 1` can, `2` mana;
  - `FirstDamage` = anında eklenen **mutlak** miktar (yüzde değil);
  - `TimeDamage/Duration` = süreli iyileştirme.
- Uygulama: `ExecuteType3` → `HpChangeMagic` / `MSpChange`. Miktar azami cana/manaya kırpılıyor.
- **Bekleme:** `PLAYER_POTION_REQUEST_INTERVAL = 2400 ms` (User.h). `FirstDamage > 0` olan bütün can/mana iksirlerinde ORTAK (`t_timeLastPotionUse`). Erken basılanı sunucu `MAGIC_FAIL` −103 ile reddediyor ve eşyayı harcamıyor.
- Eşya: `ConsumeItem` → `RobItem` bir adet düşüyor; yeni adet client'a `0x3D` ile geliyor. Tür 255 eşyalarda (Premium Potion) kullanım hakkı dayanıklılıkta tutuluyor.
- Yayın: ETKİ paketi oyuncuda `SendToRegion` (`BuildAndSendSkillPacket`); çevredeki oyuncular da alıyor.

**Orijinal client davranışı** (OpenKO `MagicSkillMng.cpp`):
- İksir "hareketsiz büyü" (tablo `iSelfAnimID1 = −1`): karakter animasyonu yok.
- Basınca kendi efekti `iSelfFX1` (2601 küçük / 2602 büyük) oynuyor; `iCastTime/10` (0,5 sn) sonra `MAGIC_EFFECTING` gidiyor.
- Sunucu onaylayınca `iTargetFX` oynuyor (can 601/602, mana 701/702).
- Bütün hareketsiz büyüler tek bekleme sayacını paylaşıyor (`m_fRecastTimeNonAction`, `iReCastTime/10` = 2,0 sn).
- Can/mana doluyken içmeye engel yok.
- Çubuğa iksirin skill'i (`dwEffectID1`) konuyor.

**Client'ta yapılan:**
- **Kullanım:** envanterde sağ tık, skill çubuğunda tık ve rakam tuşu (iksir envanterden çubuğa sürüklenir).
- **Akış:** kendi efekti → 0,5 sn sonra paket. Can, mana ve adet **yalnız sunucunun cevabıyla** değişiyor (0x17 / 0x18 / 0x3D; client kendi hesabını yapmıyor). Yerel modda aynı kural client'ta uygulanıyor.
- **Bekleme:**
  - tek ortak sayaç; süre = en çok(tablo ReCastTime 2,0 sn, sunucu 2,4 sn) → **2,4 sn**;
  - böylece client, sunucunun reddedeceği basışı hiç göndermiyor;
  - bekleme dolmadan basılırsa hiçbir şey olmuyor (orijinalde de);
  - çubuktaki bütün iksirlerde aynı süpürme göstergesi görünüyor.
- **Efekt–bekleme uyumu:** kendi efekti 0,5 sn, hedef efekti en çok 2 sn; ikisi de 2,4 sn beklemenin içinde bitiyor. Efekt sürerken yeniden içilemiyor.
- **Başkası içince:** ETKİ paketiyle o oyuncunun üzerinde hedef efekti oynuyor; animasyon yok.
- **Ölüyken** kullanılmıyor (orijinal `IsDead`). Çantada yoksa sessizce kullanılmıyor (orijinal `CheckValidCondition`).
- Client tablosunda olmayan 22 iksir için süreler sunucunun MAGIC satırından alındı. Efektleri tablodaki düzene göre varsayılan: can ≤ 180 → 601, büyük can → 602; mana ≤ 480 → 701, büyük mana → 702.

### 3. Bağımlı olduğu sistemler
- WIZ_MAGIC_PROCESS (0x31) ETKİ/BAŞARISIZ, WIZ_HP_CHANGE (0x17), WIZ_MSP_CHANGE (0x18), WIZ_ITEM_COUNT_CHANGE (0x3D).
- `donusturulmus/web/oyun/iksir.json` (`npm run iksirler`, PowerShell) ve `efekt/fx/*.json` (`npm run efekt -- …`). Veritabanındaki iksir değerleri değişirse `npm run iksirler` yeniden çalıştırılmalı.
- Sunucu değişikliği gerekmedi.

### 4. Test sonuçları
- `kopru`: `tsc` temiz, `npm test` 114/114 (yeni 0x3D testi dahil).
- `client`: `tsc` temiz (bu pakette `npm test` yok). Botlar 26/26.

**Protokol ölçümü** (Node, ptah, sunucu paketleri; başlangıç can 50/402, mana 50/1868):

| İksir | Sonuç (sunucu paketi) | Hesap |
|---|---|---|
| Holy water (+45 HP) | `CAN 95/402` | 50 + 45 = 95 |
| Potion of spirit, 0,3 sn sonra | `BECERI komut 4, −103`; adet düşmedi | 2,4 sn ortak bekleme |
| Potion of spirit, 2,9 sn sonra | `MANA 50 → 170` | 50 + 120 = 170 |
| Water of favors (+720 HP) | `CAN 402/402` | 95 + 720 = 815 → sınır 402 |
| Potion of soul (+1920 MP) | `MANA 1868/1868` | 197 + 1920 = 2117 → sınır 1868 |
| Potion of soul, mana doluyken | yine harcandı (`0x3D` adet 9 → 8) | sunucu harcıyor |

Yeniden girişte adetler kalıcı.

**Tarayıcı testi** `PTAH_SIFRE=… node scripts/iksirTesti.mjs` (headless Edge 9465, `?sessiz`): **SONUÇ: bütün denetimler geçti (14/14)**, sayfa hatası 0.

| Adım | Sonuç |
|---|---|
| Holy water, sağ tık | can 50 → 95; adet 10 → 9 |
| Bekleme dolmadan Potion of spirit | adet 10 → 10; mana değişmedi |
| Potion of spirit | mana 77 → 197 (+120) |
| Water of favors | can 95 → 402 (95 + 720 = 815 → sınır 402) |
| Potion of wisdom: envanterden çubuğa **gerçek fare sürüklemesi** + rakam tuşu | mana 224 → 1184 (+960); efekt 2 aktif; çubukta bekleme göstergesi görünüyor |
| Potion of soul | mana 1211 → 1868 (1211 + 1920 = 3131 → sınır 1868) |

Ekran görüntüsünde efekt karakterin üzerinde ve iksir simgesi çubukta görünüyor. Tarayıcı kapatıldı.

**Doğrulanmadı:**
- başka oyuncunun içtiği iksirin efekti (kaynakta bölge yayını var; iki iksirli test karakteri yok);
- süreli iksirler (Potion of recovery, Green Pearl, Abyss Blessing; sunucu süre boyunca 0x17 yolluyor);
- tür 255 Premium iksirlerin kalan kullanım gösterimi;
- 22 varsayılan efektli iksirin orijinal görünümü.

### 5. Bilinen hatalar
- Tür 255 iksirlerde (Premium Potion HP/MP) kalan kullanım hakkı dayanıklılıkta. Çanta sayısı (ross'un çizimi) adedi gösteriyor, hakkı göstermiyor. Kullanım ve harcama sunucuda doğru.
- Efektlerin bağlanma noktası (`iSelfPart1` / `iTargetPart`) kullanılmıyor; efekt karakterin kökünde oynuyor. 701'in 3 mesh parçası dönüştürücüde atlanıyor (dönüştürücünün mevcut sınırı).
- Süreli iyileştirme (HoT) iksirlerinde buff simgesi gösterilmiyor (orijinal `AddMagic`; UI işi).

### 6. Diğer ajanların dikkat etmesi gereken noktalar
- **ross:** `oyunArayuzu.ts`'te yapılanlar:
  - `ArayuzBaglami.iksir` (yeni isteğe bağlı alan);
  - `cubugaKoy` başında iksir dalı;
  - `cubukCiz`'de iksir simgesi ve soluklaştırma (imzaya `ikVar` eklendi);
  - `envanterSurukleKur`'da `{tur:'cubuk'}` hedefi ve çubuğa bırakma.

  Çubuktaki iksir kaydı MAGIC numarasıdır (ör. 490019), mevcut localStorage biçimiyle aynı. İstersen: çubukta iksir adedi, tür 255 kullanım hakkı, HoT buff simgesi.
- **bold:** `iksirTesti.mjs` port 9465 kullanıyor; şifre `PTAH_SIFRE` ortam değişkeninden okunuyor.
- **müdür:**
  - `ptah` karakteri açık ve test durumunda (seviye 60, iksirli). Tanrı adlı ana karakter olduğu için silinmedi.
  - Karakterin coin'i 2.100.000.000 görünüyor: varuna'daki gibi GM tetikleyicisinden olmalı; ben vermedim, **doğrulanmadı**.
  - `YAPILACAKLAR.md`'ye ekleme yapmadım.

### Ek: iksir tablosu (veritabanı + client tablosu; `npm run iksirler` çıktısı)
Anında = FirstDamage (mutlak). Süreli = TimeDamage / Duration. Bekleme = client tablosu / sunucu ortak aralığı (client ikisinin büyüğünü kullanır). Efekt = kendi (iSelfFX1) → hedef (iTargetFX).

| Eşya | Ad | Tür | Anında | Süreli | MAGIC | Hazırlık | Bekleme (tablo / sunucu) | Efekt (kendi → hedef) |
|---|---|---|---|---|---|---|---|---|
| 389059000 | Potion of recovery | HP | – | 6000 / 180 sn | 490059 | 2 sn | 15 / – sn | 2401 → 602 |
| 379108000 | Green Pearl | HP | – | 750 / 30 sn | 490210 | 0.5 sn | 2.5 / – sn | 2601 → 602 |
| 700040000 | Drain Restore | HP | – | 1000 / 20 sn | 490231 | 0 sn | 60 / – sn | 2202 → 358 |
| 389010000 | Holy water | HP | 45 | – | 490010 | 0.5 sn | 2 / 2.4 sn | 2601 → 601 |
| 910012000 | Holy water | HP | 45 | – | 500012 | 0.5 sn | 2 / 2.4 sn | 2601 → 601 |
| 389011000 | Water of life | HP | 90 | – | 490011 | 0.5 sn | 2 / 2.4 sn | 2601 → 601 |
| 389060000 | Water of life(Store) | HP | 90 | – | 490060 | 0.5 sn | 2.5 / 2.4 sn | 2601 → 601 |
| 900770000 | Water of life | HP | 90 | – | 492002 | 0.5 sn | 2 / 2.4 sn | 2601 → 601 |
| 910001000 | Water of life(Coloseum Event) | HP | 90 | – | 500001 | 0.5 sn | 2.5 / 2.4 sn | 2601 → 601 |
| 389012000 | Water of love | HP | 180 | – | 490012 | 0.5 sn | 2 / 2.4 sn | 2601 → 601 |
| 389061000 | Water of love(Store) | HP | 180 | – | 490061 | 0.5 sn | 2.5 / 2.4 sn | 2601 → 601 |
| 900780000 | Water of love | HP | 180 | – | 492003 | 0.5 sn | 2 / 2.4 sn | 2601 → 601 |
| 910002000 | Water of love(Coloseum Event) | HP | 180 | – | 500002 | 0.5 sn | 2.5 / 2.4 sn | 2601 → 601 |
| 389001000 | Pink Rice Cake (small) | HP | 200 | – | 490001 | 0 sn | 0 / 2.4 sn | null → 601 |
| 389013000 | Water of grace | HP | 360 | – | 490013 | 0.5 sn | 2 / 2.4 sn | 2601 → 602 |
| 389062000 | Water of grace(Store) | HP | 360 | – | 490062 | 0.5 sn | 2.5 / 2.4 sn | 2601 → 602 |
| 900790000 | Water of grace | HP | 360 | – | 492004 | 0.5 sn | 2 / 2.4 sn | 2601 → 602 |
| 910003000 | Water of grace(Coloseum Event) | HP | 360 | – | 500003 | 0.5 sn | 2.5 / 2.4 sn | 2601 → 602 |
| 389002000 | Pink Rice Cake (middle) | HP | 400 | – | 490002 | 0 sn | 0 / 2.4 sn | null → 601 |
| 379204000 | Tyon Meat | HP | 400 | – | 490095 | 0.5 sn | 6 / 2.4 sn | 2601 → 702 |
| 800055000 | Cake | HP | 500 | – | 490094 | 0.5 sn | 2.5 / 2.4 sn | 2602 → 602 |
| 389014000 | Water of favors | HP | 720 | – | 490014 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 389063000 | Water of favors(Store) | HP | 720 | – | 490063 | 0.5 sn | 2.5 / 2.4 sn | 2602 → 602 |
| 399284000 | Water of favors | HP | 720 | – | 490074 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 900817000 | Premium Potion HP | HP | 720 | – | 492025 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 910004000 | Water of favors(Coloseum Event) | HP | 720 | – | 500004 | 0.5 sn | 2.5 / 2.4 sn | 2601 → 602 |
| 389310000 | Premium Potion HP | HP | 720 | – | 500139 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 389320000 | Premium Potion HP (1000) PRE + PUS | HP | 720 | – | 500140 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 389330000 | Premium Potion HP (5000) PUS | HP | 720 | – | 500141 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 389390000 | Premium Potion HP (5000) | HP | 720 | – | 500145 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 810265000 | Holy Water of Grace | HP | 720 | – | 500230 | 0.5 sn | 2.5 / 2.4 sn | 2602 → 602 |
| 810267000 | Holy Water of Grace | HP | 720 | – | 500231 | 0.5 sn | 2.5 / 2.4 sn | 2602 → 602 |
| 810269000 | Holy Water of Grace | HP | 720 | – | 500232 | 0.5 sn | 2.5 / 2.4 sn | 2602 → 602 |
| 810272000 | Holy Water of Grace | HP | 720 | – | 500233 | 0.5 sn | 2.5 / 2.4 sn | 2602 → 602 |
| 389003000 | Pink Rice Cake (large) | HP | 800 | – | 490003 | 0 sn | 0 / 2.4 sn | null → 602 |
| 800082000 | Pink Rice Cake (large) | HP | 800 | – | 491016 | 0 sn | 0 / 2.4 sn | null → 602 |
| 389210000 | Holy Water of Ancient Grace | HP | 810 | – | 490601 | 0.5 sn | 2.5 / 2.4 sn | 2602 → 602 |
| 389070000 | Water of Ibexs [Limited Edition] | HP | 1080 | – | 490071 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 389071000 | Ibex potion [Limited] | HP | 1080 | – | 490073 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 800124000 | Water of Ibexs [Limited Edition] | HP | 1080 | – | 490152 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 800126000 | Water of Ibexs [Limited Edition] | HP | 1080 | – | 490156 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 935019000 | Easter Egg | HP | 1080 | – | 492074 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 810189000 | Ibexs potion [Limited edition] | HP | 1080 | – | 500082 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 810247000 | Water of Ibexs [Limited Edition] | HP | 1080 | – | 500213 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 900486000 | Water of Ibexs [Limited Edition] | HP | 1080 | – | 500218 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 814679000 | Water of Ibexs | HP | 1080 | – | 500313 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 389015000 | Water of bless | HP | 1440 | – | 490015 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 389064000 | Water of bless(Store) | HP | 1440 | – | 490064 | 0.5 sn | 2.5 / 2.4 sn | 2602 → 602 |
| 810947000 | Polluted Holy Water | HP | 1440 | – | 490410 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 910005000 | Water of bless(Coloseum Event) | HP | 1440 | – | 500005 | 0.5 sn | 2.5 / 2.4 sn | 2601 → 602 |
| 810691000 | Potion of Draki (S) | HP | 3000 | – | 492070 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 379104000 | Abyss Blessing | HP | 3600 | 3000 / 60 sn | 490207 | 0.5 sn | 2.5 / 2.4 sn | 2602 → 602 |
| 810692000 | Potion of Draki (L) | HP | 7000 | – | 492071 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 389016000 | Potion of Spirit | MP | 120 | – | 490016 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 389078000 | Potion of spirit | MP | 120 | – | 490078 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 910006000 | Potion of spirit(Coloseum Event) | MP | 120 | – | 500006 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 389004000 | Green  Rice Cake (small) | MP | 200 | – | 490004 | 0 sn | 0 / 2.4 sn | null → 701 |
| 389017000 | Potion of Intelligence | MP | 240 | – | 490017 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 389079000 | Potion of intelligence | MP | 240 | – | 490079 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 900800000 | Potion of Intelligence | MP | 240 | – | 492005 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 910007000 | Potion of intelligence(Coloseum Event) | MP | 240 | – | 500007 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 389005000 | Green  Rice Cake (middle) | MP | 400 | – | 490005 | 0 sn | 0 / 2.4 sn | null → 701 |
| 389018000 | Potion of Sagacity | MP | 480 | – | 490018 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 389080000 | Potion of sagacity | MP | 480 | – | 490080 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 900810000 | Potion of Sagacity | MP | 480 | – | 492006 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 910008000 | Potion of sagacity(Coloseum Event) | MP | 480 | – | 500008 | 0.5 sn | 2 / 2.4 sn | 2601 → 701 |
| 389006000 | Green  Rice Cake (large) | MP | 800 | – | 490006 | 0 sn | 0 / 2.4 sn | null → 702 |
| 800081000 | Green  Rice Cake (large) | MP | 800 | – | 491015 | 0 sn | 0 / 2.4 sn | null → 702 |
| 389019000 | Potion of Wisdom | MP | 960 | – | 490019 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 389081000 | Potion of wisdom | MP | 960 | – | 490081 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 900820000 | Potion of Wisdom | MP | 960 | – | 492007 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 910009000 | Potion of wisdom(Coloseum Event) | MP | 960 | – | 500009 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 389020000 | Potion of Soul | MP | 1920 | – | 490020 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 389082000 | Potion of soul | MP | 1920 | – | 490082 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 399285000 | Potion of Soul | MP | 1920 | – | 490140 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 900818000 | Premium Potion MP | MP | 1920 | – | 492026 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 910010000 | Potion of soul(Coloseum Event) | MP | 1920 | – | 500010 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 389340000 | Premium Potion MP | MP | 1920 | – | 500142 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 389350000 | Premium Potion HP (1000) PRE + PUS | MP | 1920 | – | 500143 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 389360000 | Premium Potion MP (5000) PUS | MP | 1920 | – | 500144 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 389400000 | Premium Potion MP (5000) | MP | 1920 | – | 500146 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 810264000 | Spirit Potion | MP | 1920 | – | 500226 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 810266000 | Spirit Potion | MP | 1920 | – | 500227 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 810268000 | Spirit Potion | MP | 1920 | – | 500228 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 810271000 | Spirit Potion | MP | 1920 | – | 500229 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 900186000 | Bundle of Soul Potions | MP | 1920 | – | 610127 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 900119000 | Bundle of Soul Potions (Large) | MP | 1920 | – | 610129 | 0.5 sn | 2 / 2.4 sn | 2602 → 602 |
| 389220000 | Potion of Ancient Spirit | MP | 2160 | – | 490701 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 389130000 | Crisis potion [Limited edition] | MP | 2880 | – | 490072 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 389072000 | Crisis potion [Limited] | MP | 2880 | – | 490075 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 800125000 | Potion of Crisis [Limited Edition] | MP | 2880 | – | 490154 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 800127000 | Potion of Crisis [Limited Edition] | MP | 2880 | – | 490160 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 810192000 | Potion of Crisis [Limited Edition] | MP | 2880 | – | 500083 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 810248000 | Potion of Crisis [Limited Edition] | MP | 2880 | – | 500214 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 900487000 | Potion of Crisis [Limited Edition] | MP | 2880 | – | 500219 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 814680000 | Potion of Crisis | MP | 2880 | – | 500312 | 0.5 sn | 2 / 2.4 sn | 2601 → 702 |
| 800019000 | Clarity potion | MP | 3600 | 3000 / 60 sn | 500037 | 0 sn | 0 / 2.4 sn | 2601 → 702 |

Client tablosunda olmayan 22 iksir (tabloda yukarıdaki satırlar arasında; süreler sunucunun MAGIC satırından, efekt varsayılan):

- 492002 (Water of life): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 601
- 492003 (Water of love): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 601
- 492004 (Water of grace): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 602
- 492025 (Premium Potion HP): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2602 → 602
- 500230 (Holy Water of Grace): client skill tablosunda yok → süreler sunucudan (5/25), efekt varsayılan 2602 → 602
- 500231 (Holy Water of Grace): client skill tablosunda yok → süreler sunucudan (5/25), efekt varsayılan 2602 → 602
- 500232 (Holy Water of Grace): client skill tablosunda yok → süreler sunucudan (5/25), efekt varsayılan 2602 → 602
- 500233 (Holy Water of Grace): client skill tablosunda yok → süreler sunucudan (5/25), efekt varsayılan 2602 → 602
- 492074 (Easter Egg): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2602 → 602
- 500313 (Water of Ibexs): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2602 → 602
- 490410 (Polluted Holy Water): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2602 → 602
- 492070 (Potion of Draki (S)): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2602 → 602
- 492071 (Potion of Draki (L)): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2602 → 602
- 492005 (Potion of Intelligence): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 701
- 492006 (Potion of Sagacity): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 701
- 492007 (Potion of Wisdom): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 702
- 492026 (Premium Potion MP): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 702
- 500226 (Spirit Potion): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 702
- 500227 (Spirit Potion): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 702
- 500228 (Spirit Potion): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 702
- 500229 (Spirit Potion): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 702
- 500312 (Potion of Crisis): client skill tablosunda yok → süreler sunucudan (5/20), efekt varsayılan 2601 → 702
