# Skill alanları (Skill Editor için)

Çıkaran: bugger, 2026-12-05. Sunucu kaynağı (`oyun-dosyalari/derleme/LILITH_Game-Server`), DB ve client kodu **okunarak**; yalnız yavaşlatma şansı canlı denendi. Satır numaraları yaklaşıktır. `MI` = `GameServer/MagicInstance.cpp`.

## 1. Editörde ne gösterilmeli

| Ayar | Gerçekten etki eden sütun | Gösterme (okunmuyor ya da etkisiz) |
|---|---|---|
| İsabet (ok skill'i, Type 2) | `MAGIC_TYPE2.HitRate` | |
| İsabet (yakın dövüş, Type 1) | **yok**: skill ıskalamaz | `MAGIC_TYPE1.HitRate` |
| Başarı oranı (genel) | **yok** | `MAGIC.SuccessRate`, `TYPE6.SkillSuccessRate`, `TYPE7.shHitrate`, `TYPE9.Hitrate` |
| Yavaşlatma / sersemletme tutma şansı | `MAGIC.icelightrate` | |
| Menzil (büyü, hedefli skill) | `MAGIC.Range` | yakın dövüşte `MAGIC.Range` |
| Menzil (ok) | `MAGIC_TYPE2.AddRange` (%) | |
| Alan yarıçapı | `TYPE3.Radius`, `TYPE4.Radius`; yakın dövüş alanı `TYPE1.Range` | |
| Mana | `MAGIC.Msp` | `MAGIC.sSp` (yalnız Kurian; oyunda yok) |
| Bekleme | `MAGIC.ReCastTime` | |
| Hazırlık süresi | `MAGIC.CastTime` (dikkat, aşağıda) | |

`TYPE4.HitRate` / `AvoidRate` skill'in isabeti **değil**, buff'ın hedefe verdiği isabet/kaçınma yüzdesidir.

## 2. Kurallar

### İsabet
- **Type 1:** `HitRate` okunur ama ıskalama sonucu hemen "başarılı"ya çevrilir ve diğer sonuçlar aynı hasarı verir (`Unit.cpp` ~305–360).
- **Type 2** (`Unit.cpp` ~325):
  - `HitType` 1 ya da 2: `HitRate <= rastgele(0..100)` ise ıska; ıskaların %25'i yine isabet sayılır.
  - `HitType` 0: (saldıranın isabeti / hedefin kaçınması) × `HitRate`/100 oranıyla `GetHitRate` tablosu.
- **Type 3** (hasar büyüsü): tablosunda isabet sütunu yok.

### Yavaşlatma tutma şansı (`MI` ~3661 `CheckIceLightSpeed`, ~3850)
- Yalnız: Type 4, **hedef oyuncu**, `Moral` 7 ya da 10 (düşman), `TYPE4.BuffType` 6 (SPEED), 40 (SPEED2, buz) ya da 47 (STUN). Atılma (rush) skill'leri ve kodda yazılı birkaç numara hariç.
- Şans ≈ (`icelightrate` − 3 × R) / 10000. R = hedefin direnci (40'ta buz, 6/47'de şimşek), 250 üstünden yüzdeye çevrilmiş (0–100). 10000 ≈ her zaman, 1000 ≈ %10.
- **NULL ya da 0 = oyuncuda hiç tutmaz** (Cold wave 103007 ile canlı görüldü: hasar var, yavaşlatma yok).
- Sayım (`Moral` 7/10 olan): BuffType 6 → 1 skill (boş: 1), 40 → 92 (boş: 56), 47 → 111 (boş: 81).
- Canavarlar bu orandan bağımsız yavaşlar. Freeze (22) için zar yok.
- Diğer düşman buff'larında şans sütunu yok (hedefte lanet engeli/yansıtma yoksa tutar).

### Menzil (birim metre; `MI` ~95, ~205–245, ~1466)
- Hedefli skill'de sunucunun izin verdiği uzaklık `Range` + 9 (asa +10 dururken / +17 yürürken, drain +5; hazırlıklı skill'in etki aşamasında `Range` × 2).
- **Hazırlıksız yakın dövüş (Type 1, `CastTime` 0): sabit 12 m (yürürken 18 m)**; `Range` yok sayılır.
- Alan skill'i (hedefsiz): tıklanan noktaya uzaklık ≤ `Range` + 4 (stomp +9).
- Ok (`MI` ~2895–2960): ayrıca `AddRange`% × taban. Taban: `NeedArrow` > 0 ise **yayın menzili**, 0 ise `MAGIC.Range`.
- Client: büyüde `Range`'i (toleranssız) kullanır; yakın dövüşte hedef boyuna göre sabit, okta sabit 35 m (`client/src/main.ts` ~755). Yani yakın dövüş ve ok için `MAGIC.Range` değiştirmek oyunda görünmez.

### Mana
- `Msp`: sunucu denetler ve düşer (`MI` ~383, ~851, ~2645). Client da denetler (`main.ts` ~741, `oyuncu.json`).
- `Type` 0 olan skill'de `Msp` = 0 yapılırsa client onu **pasif skill** sanar.

### Bekleme ve hazırlık
- Bekleme = `ReCastTime` × **90 ms** (sunucu `MI` ~493; client aynı çarpan). Savaşçı/rahip hazırlıksız vuruş skill'inde ek denetim × 102 ms (`MI` ~1626).
- Ayrıca aynı türden iki skill arasında sunucuda ortak bir kısa bekleme var (~0,4–0,65 sn, `MI` ~1700–1745); tablodan ayarlanmaz.
- Hazırlık = `CastTime` × ~0,1 sn; sunucu en az `CastTime` × 88 ms ister (49 üstünde × 80). 0–255 arası. **0 ↔ sıfır dışı geçişi menzil ve doğrulama mantığını değiştirir.**
- Bazı skill'lerde `CastTime` sunucu kodunda ezilir (`shared/database/MagicTableSet.h`: provoke, battlecry, blood drain, vampiric touch, illusion, throwing knife, smoke screen, stealth, 4902xx).

## 3. Sınıf eşlemesi (`MAGIC.Skill`)
- `Skill / 10` = sınıf kodu (1xx Karus, 2xx El Morad), `Skill % 10` = sayfa.
- Meslek (son iki hane): 01/05/06 Warrior · 02/07/08 Rogue · 03/09/10 Mage · 04/11/12 Priest. 01–04 başlangıç, tek sayılar (05, 07, 09, 11) ilk terfi, çiftler (06, 08, 10, 12) usta.
- Sayfa 0 = temel (`SkillLevel` = karakter seviyesi); 5, 6, 7 = ağaçlar, 8 = usta ağacı (`SkillLevel` = o ağaçtaki puan).
- `Skill` bu aralıkta değilse canavar/eşya/etkinlik skill'idir.

## 4. Sunucu ne zaman okur
- Açılışta (`GameServerDlg.cpp` ~304). Kayıttan sonra yeniden okutmak için:
  - oyun sohbetine `+reloadmagics` (GM karakter yeter) ya da `+reload_table MAGIC`;
  - sunucu penceresine `/reloadmagics`.
- Yeniler: `MAGIC` ve `MAGIC_TYPE1–6, 8, 9`. **`MAGIC_TYPE7` temizlenmeden yüklenir: onun değişikliği için yeniden başlatma gerekir.**
- Yenileme sürerken skill'ler kısa süre reddedilir.
- **`+reloadmagics` canlı denendi** (2026-12-05, odin): Sprint 101002 `ReCastTime` 60 → 300 yazıldı; komuttan önce sunucu eski bekleme ile kabul etti, komuttan sonra 13 sn'de ikinci atışı reddetti, geri alıp yeniden okutunca eski hâline döndü. Komut **onay iletisi yollamaz**. Deneme sohbet paketiyle yapıldı (client'ın sohbet kutusundan yazılmadı). `/reloadmagics` ve `+reload_table MAGIC` denenmedi.
- Deneme ipucu: **GM karakterden mana düşmez** (`CUser::MSpChange`); mana değişikliğini GM ile doğrulayamazsın. Bekleme GM'e de uygulanır.

## 5. Client: kaydedince ne yenilenmeli
1. `powershell -ExecutionPolicy Bypass -File araclar\sunucu\oyuncu-disa-aktar.ps1` → `donusturulmus/web/oyun/oyuncu.json`, sonra sayfayı yenile.
   - `beceri[no]`: `msp`, `yenidenKullanim` (ReCastTime), `hazirlik` (CastTime), `menzil` (Range), `moral`, `seviye`, `sayfa`, `ayakta`, `tip1`, `tip2v`, `tip3`, `tip4`, `tip7`. Yalnız sınıf sayfaları (1010–1040 / 2010–2040, `SkillLevel` > 0; 1050–1129 / 2050–2129).
   - `yavaslatma[no]`: `TYPE4.BuffType` + `Speed`.
2. **Tuzak:** skill penceresi ve ipucundaki "MP n" yazısı `oyuncu.json`'dan değil, `.tbl`'den üretilen `beceri/beceriler.json`'dan gelir (`oyunArayuzu.ts` ~1626, ~2241). Mana değişince yazı eski kalır; yazı `kurallar.beceri[no].msp ?? b.msp` olmalı. Skill açıklama metni de `.tbl`'den gelir, sayı içeriyorsa güncellenmez.
3. `npm run beceriler` yalnız `.tbl` değişirse gerekir.
4. `icelightrate` client'a gitmez.

## 6. Hasar ve iyileştirme (oyuncu skill'i)

Editlenebilir olanlar:

| Tür | Sütun | Anlamı |
|---|---|---|
| 1 yakın | `TYPE1.Hit` | silah vuruşunun **yüzdesi** (`Unit.cpp` ~315) |
| 1 yakın | `TYPE1.AddDamage` | üstüne **düz** hasar; oyuncuya karşı 1/3 (savaş bölgesinde 1/2) (`MI` ~2732) |
| 1 yakın | `TYPE1.AddDmgPercToUser` / `ToNpc` | sonuca yüzde çarpan; **0 = değiştirme** |
| 1 alan | `TYPE1.Range` | alan yarıçapı |
| 2 ok | `TYPE2.AddDamage` | **yüzde** (düz değil). `HitType` 1: savunmayı yok sayan vuruş |
| 2 ok | `TYPE2.AddDmgPercToUser` / `ToNpc` | yüzde çarpan; 0 = değiştirme |
| 3 büyü | `TYPE3.FirstDamage` | anlık: **eksi = hasar, artı = iyileştirme** (`DirectType` 1) |
| 3 büyü | `TYPE3.TimeDamage` + `Duration` | süreli **toplam** miktar; 2 saniyede bir, `Duration`/2 parça. `Duration` 0 = süreli yok |
| 3 büyü | `TYPE3.Radius` | alan yarıçapı |
| 3 büyü | `TYPE3.AddDmgPercToUser` / `ToNpc` | yalnız anlık kısma yüzde çarpan |
| 7 | `TYPE7.shDamage` | düz can kaybı (yenileme için restart gerekir) |

- **Okunmuyor:** `TYPE1.ComboType` / `ComboCount` / `ComboDamage` / `Delay`.
- **Eksi `FirstDamage`/`TimeDamage` son hasar değildir** (`MagicNum` < 400000, `MI` ~3250, ~5463 `GetMagicDamage`): büyücüde CHA ve büyü gücüyle büyür, hedefin direnciyle azalır, oyuncuya karşı 1/3. Büyücü dışında silah vuruşuyla birlikte hesaplanır. `MagicNum` ≥ 400000'de sayı olduğu gibi uygulanır.
- Artı değer (iyileştirme) düz uygulanır.
- `DirectType` (`FirstDamage`'ın anlamı): 1 can · 2 mana · 3 hedef manasına bölme · 4/13 eşya dayanıklılığı · 5, 9 can yüzdesi · 8 can emme · 11 engel tanımayan can · 16, 17 özel can/mana · 18 öfke skill'i (Kurian) · 19 Chaos Dungeon · 20, 21 coin'li can/mana. **Editör yalnız 1 ve 2'de sayı düzenletsin**, diğerlerini salt okunur göstersin. `DirectType` ve `Attribute` düzenlenmesin.
- **`MAGIC_TYPE1`'de 56 numara iki satır** (farklar yalnız `Hit` 56'sında, `Range` 6'sında). Sunucu **ilk gelen** satırı kullanır (`std::map` insert; tablo heap, sıra garanti değil ama sabit). Skill Editor yalnız sunucunun kullandığı ilk satırı yazar (`TOP (1)`, `skill-duzenle.ts`); ikinci satır etkisizdir.

### Buff'larda etkili sütun (`TYPE4`, `MagicProcess.cpp` `GrantType4Buff`)
`Duration` (sn) ve `Radius` dışında yalnız `BuffType`'ın okuduğu sütun etkilidir:
1 MaxHP/MaxHPPct/MaxMP/MaxMPPct · 2, 14 AC/ACPct · 4, 13, 19 Attack · 5 AttackSpeed · 6, 22, 40, 47 Speed · 7 Str/Sta/Dex/Intel/Cha · 8, 24 dirençler · 9 HitRate/AvoidRate · 10 MagicAttack · 11 ExpPct/SpecialAmount · 12, 15, 16 ExpPct · 28 ACPct/Speed · 41 AC.
Diğer türlerde (kör etme, sessizlik, görünmezlik…) sayı düzenletme.

## 7. Canavar skill'leri
- Kaynak: `K_MONSTER.iMagic1..3` (547 canavarda `iMagic1`) ve `K_NPC.iMagic1..3` (209 NPC) → `MAGIC`. Çoğu 300xxx; birkaç boss skill'i (502019–502031) kodda sabit. `MAGIC.Skill` sınıf taşımaz. **Bir skill'i çok canavar paylaşır** (Bach 300113: 60 canavar): değişiklik hepsini etkiler.
- Kullanılan türler yalnız 3, 3+4, 3+9, 4, 5, 9 (tür 1/2 yok).
- Etkili: `TYPE3.FirstDamage`, `TimeDamage`, `Duration`, `Radius`; `TYPE4` (yukarıdaki kural); `icelightrate` (oyuncuya yavaşlatma/sersemletme).
- Hasar **canavarın `sDamage`'ından değil** `TYPE3`'ten gelir. 400000 altında: CHA yok, direnç azaltır, oyuncuya 1/3, **ıskalayabilir**. 400000 üstünde düz sayı.
- Etkisiz (sunucu canavarda denetlemez): `Msp`, `ReCastTime`, `Range`, sınıf/seviye şartı. `CastTime` yalnız hazırlıklı atan canavarda beklemeyi belirler.
- Ne sıklıkla attığı tabloda değil: `K_MONSTER.byMagicAttack` / `byDirectAttack`'a göre kodda sabit (`Npc.cpp` ~2550–3050). İkisi de 0 olan 50 canavarda `iMagic` var ama atmaz.

## 8. İksir / parşömen skill'leri
- Kaynak: `ITEM.Effect1/Effect2` → `MAGIC` (587 skill, 612 eşya). Yığılanlar (`Countable` 1): tür 3 (iksir, 119), tür 4 (buff parşömeni, 112), tür 6 (dönüşüm). Yığılmayan eşyalardakiler takılı eşya etkileridir.
- İksir miktarı: `TYPE3.FirstDamage` (anlık, düz) ve `TimeDamage`+`Duration` (süreli). `DirectType` 1 can, 2 mana. `AddDmgPercToUser` 0 değilse anlık miktarı da çarpar.
- Parşömen: `TYPE4.Duration` ve `BuffType`'ın sütunu.
- **Sunucunun sabit aralığı:** can/mana iksiri (`MagicNum` > 400000, tür 3, kendine, `ItemGroup` 9, `FirstDamage` > 0) **2,4 sn ortak** bekleme (`User.h` ~35, `MI` ~1678). Kodda sabit, tablodan değişmez.
- **Bekleme tuzağı:** sunucu `ReCastTime` × 90 ms uygular ama client iksir beklemesini ve hazırlığını `.tbl`'den alır (`araclar/oyun/iksirler.ts`; `tabloBekleme`). Bu kod değişmeden iksirde `ReCastTime`/`CastTime` **düzenlenmesin**.
- Miktar değişince `iksir.json` yenilenmeli: `araclar` klasöründe `npm run iksirler` (PowerShell).

## Doğrulanmayanlar
- 6–8. bölümler yalnız kaynaktan ve sayımdan; oyunda denenmedi.
- Takılı eşya etkilerinin (yığılmayan) hangi sütunları okuduğu tek tek incelenmedi.
- NULL `icelightrate`'in kodda 0 okunduğu varsayımı (canlı sonuçla uyumlu).
- Yay eşyasındaki menzil sayısının birimi.
- Type 3 hasar formülünde ayrıca bir ıska zarı olup olmadığı.
