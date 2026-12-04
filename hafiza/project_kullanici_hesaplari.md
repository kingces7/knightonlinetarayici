---
name: project-kullanici-hesaplari
description: "Kullanıcının gerçek oyun hesapları admin ve admin2 (2026-12-04 açıldı); karakterlerine dokunulmaz, şifreler yalnız git dışı donusturulmus/kullanici-hesaplari.json'da"
metadata:
  node_type: memory
  type: project
  originSessionId: 0e0895b2-abe8-4b07-a07e-fcd071191dac
  modified: 2026-12-04T11:06:05.775Z
---

Kullanıcının gerçek hesapları: `admin` (karakterleri kingces, admin) ve `admin2` (2026-12-04'te kullanıcı isteğiyle açıldı; içinde oynamak istediği karakterler olacak).

**Why:** Kullanıcı: "Karakterleri de silme. İçinde oynamak istediğim karakterler olacak." Hafıza ve depo herkese açık olduğu için şifreler burada değil.

**How to apply:** Bu hesaplar ve karakterleri testte kullanılmaz, hiçbir temizlik betiğiyle silinmez, oyundalarsa onlara takas/parti isteği gönderilmez. Şifre gerekirse yerel `donusturulmus/kullanici-hesaplari.json` (git dışı). Kural EKIP.md'de de yazılı. Hesap açma yöntemi: admin'in TB_USER ve CHECK_ACCOUNT satırları kopyalanır (CHECK_ACCOUNT satırı yoksa giriş "Account not found" der).
