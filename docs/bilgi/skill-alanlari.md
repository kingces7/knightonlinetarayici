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
- Bu komutlar kaynaktan okundu, **canlı denenmedi** (client sohbetinden `+` komutu dahil).

## 5. Client: kaydedince ne yenilenmeli
1. `powershell -ExecutionPolicy Bypass -File araclar\sunucu\oyuncu-disa-aktar.ps1` → `donusturulmus/web/oyun/oyuncu.json`, sonra sayfayı yenile.
   - `beceri[no]`: `msp`, `yenidenKullanim` (ReCastTime), `hazirlik` (CastTime), `menzil` (Range), `moral`, `seviye`, `sayfa`, `ayakta`, `tip1`, `tip2v`, `tip3`, `tip4`, `tip7`. Yalnız sınıf sayfaları (1010–1040 / 2010–2040, `SkillLevel` > 0; 1050–1129 / 2050–2129).
   - `yavaslatma[no]`: `TYPE4.BuffType` + `Speed`.
2. **Tuzak:** skill penceresi ve ipucundaki "MP n" yazısı `oyuncu.json`'dan değil, `.tbl`'den üretilen `beceri/beceriler.json`'dan gelir (`oyunArayuzu.ts` ~1626, ~2241). Mana değişince yazı eski kalır; yazı `kurallar.beceri[no].msp ?? b.msp` olmalı. Skill açıklama metni de `.tbl`'den gelir, sayı içeriyorsa güncellenmez.
3. `npm run beceriler` yalnız `.tbl` değişirse gerekir.
4. `icelightrate` client'a gitmez.

## Doğrulanmayanlar
- NULL `icelightrate`'in kodda 0 okunduğu varsayımı (canlı sonuçla uyumlu).
- Yay eşyasındaki menzil sayısının birimi.
- Type 3 hasar formülünde ayrıca bir ıska zarı olup olmadığı.
