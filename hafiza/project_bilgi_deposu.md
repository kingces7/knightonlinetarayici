---
name: project-bilgi-deposu
description: "Windows 2026-11-30'da yeniden kuruldu, C:'deki hafıza ve SQL veritabanı silindi; kalıcı proje bilgisi docs/bilgi/ ve docs/kurulum.md'de tutulur"
metadata:
  node_type: memory
  type: project
  originSessionId: 0e0895b2-abe8-4b07-a07e-fcd071191dac
  modified: 2026-11-30T04:35:35.209Z
---

Windows 2026-11-30 sabahı yeniden kuruldu. C:'deki ajan hafızası, SQL Server veritabanı ve GM hesap şifreleri kayboldu. Veritabanı 19 Kasım yedeğinden ve sonraki betiklerden yeniden kuruldu; kingces'in 19 Kasım sonrası ilerlemesi kayıp (kullanıcı "böyle kalabilir" dedi).

**Why:** Hafıza dizini C:'de durduğu için Windows yeniden kurulunca siliniyor. Depo E:'de ve GitHub'da durduğu için kalıcı.

**How to apply:** Kalıcı bilgiyi (oyun dosyası envanteri, tuzaklar, kurulum adımları) hafızaya değil depoya yaz: `docs/bilgi/<ajan>.md`, `docs/bilgi/genel-envanter.md`, `docs/kurulum.md`. Hafızada yalnız kullanıcı tercihleri ve kısa işaretçiler dursun. Sıfırdan kurulum gerekirse önce docs/kurulum.md'yi oku. Ekip hafızası artık depo içindeki `hafiza/` klasöründe (E: + GitHub); bkz. [[feedback-hafiza-github]]. Ayrıca bkz. [[feedback-tam-yetki]].
