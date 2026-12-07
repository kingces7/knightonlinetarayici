---
name: project-kullanici-hesaplari
description: "Kullanıcının gerçek oyun hesapları admin, admin2, batu, batu2; karakter, banka ve klan bankalarına dokunulmaz, şifreler yalnız git dışı donusturulmus/kullanici-hesaplari.json'da"
metadata:
  node_type: memory
  type: project
  originSessionId: 0e0895b2-abe8-4b07-a07e-fcd071191dac
  modified: 2026-12-07T18:40:14.761Z
---

Kullanıcının gerçek hesapları: `admin` (karakterleri kingces, admin), `admin2` (2026-12-04'te kullanıcı isteğiyle açıldı; içinde oynamak istediği karakterler olacak) ve `batu`, `batu2` (müdürün ilettiği 2026-12-07 kuralı).

**Why:** Kullanıcı: "Karakterleri de silme. İçinde oynamak istediğim karakterler olacak." 2026-12-07'de 1098 eşya temizliğinde de bu hesapların eşyaları kalacak dendi. Hafıza ve depo herkese açık olduğu için şifreler burada değil.

**How to apply:** Bu hesaplar ve karakterleri testte kullanılmaz, hiçbir temizlik ya da geri alma betiği envanter, banka ve klan bankalarına yazmaz, oyundalarsa test karakterleri/ajanlar onlara takas/parti isteği göndermez. İstisna (kullanıcı isteği 2026-12-08): oyundaki 50 bot, normal oyun davranışı olarak kullanıcının karakterlerine parti daveti yollayabilir ve onun davetini cevaplayabilir; botlar kullanıcının (ve partisinin) vurduğu canavara vurmaz (KS yok). Şifre gerekirse yerel `donusturulmus/kullanici-hesaplari.json` (git dışı). Kural EKIP.md'de de yazılı. Hesap açma yöntemi: admin'in TB_USER ve CHECK_ACCOUNT satırları kopyalanır (CHECK_ACCOUNT satırı yoksa giriş "Account not found" der).
