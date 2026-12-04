---
name: project-moradon-adlari
description: "Kullanıcının harita adlandırması — \"1098 Moradon\" = 14th_oldmoradon (bölge 21, oyunun ana Moradon'u); \"yeni Moradon\" = moradon haritası (sunucu dosyası 1098moradon_0826.smd, bölge 18/22-25)"
metadata:
  node_type: memory
  type: project
  originSessionId: 0e0895b2-abe8-4b07-a07e-fcd071191dac
  modified: 2026-12-04T10:22:30.345Z
---

Kullanıcıyla konuşurken haritaları şöyle adlandır:
- **1098 Moradon** = `14th_oldmoradon` (sunucu `old_moradon.smd`, bölge 21). Oyunun ana Moradon'u; karakterler burada doğar, düzenleyici varsayılan olarak bunu açar.
- **Yeni Moradon** = `moradon` haritası (sunucu dosyası adı `1098moradon_0826.smd` olsa da), bölge 18 ve 22-25.

**Why:** 2026-12-04'te müdür, sunucu dosya adına bakarak `moradon` haritasına "1098 Moradon" dedi; kullanıcı düzeltti: "Eski moradon yerine 1098 moradon diyelim", yeni sürümlerdeki harita ise "başka bir moradon".

**How to apply:** Kullanıcıya ve ekibe yazarken bu adları kullan; dosya adındaki "1098"e göre adlandırma. Kullanıcıya harita gösterirken `?harita=...&giris=0` linkinin girişi atlayıp o haritayı açtığını söyle; normal oyun adresi http://localhost:5173/.
