---
name: feedback-restart-sormadan
description: Kurulum için sunucu yeniden başlatılırken kullanıcıya sorulmaz; oyundaysa da düşürülür (2026-12-08)
metadata:
  node_type: memory
  type: feedback
  originSessionId: 0e0895b2-abe8-4b07-a07e-fcd071191dac
  modified: 2026-12-08T04:19:55.085Z
---

Kullanıcı (2026-12-08), bir kurulum için yeniden başlatma sorusu sorulacakken: "bana sormadan dc at".

**Why:** Sık gelen "şimdi kuralım mı?" soruları kullanıcıyı yavaşlatıyor. Oyundan düşmeyi sorun etmiyor.
**How to apply:** Hazır ve kontrol edilmiş bir sunucu kurulumu varsa müdür beklemeden kurar: botları durdurur, sunucuyu yeniden başlatır, botları açar. Kullanıcıya sonra kısaca ne kurulduğunu söyler. Sormadan yapmak yalnız kontrol edilmiş kurulumlar için geçerli; veri silme, geri alınamaz DB işleri ve kullanıcı kararı gereken konular yine sorulur. Bkz. [[feedback-tam-yetki]].
