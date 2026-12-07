---
name: zar-kaldirildi
description: "Zar düşüş mekaniği kullanılmayacak; editörlerden kalktı, oyunda tablo boş (2026-12-08)"
metadata:
  node_type: memory
  type: project
  originSessionId: f822a934-9e89-4bd5-8689-123625fd638b
  modified: 2026-12-07T21:52:02.523Z
---

Zar mekaniği (sayaçlı, zarlı ganimet kutusu) artık kullanılmayacak: editörlerden kaldırılıyor, oyunda da kapalı (kullanıcı kararı, 2026-12-08, müdür iletti).

**Why:** kullanıcı bu mekaniği oyunda istemiyor.

**How to apply:** yeni drop işlerinde zar önerme ya da ekleme. Sunucu kodu duruyor, geri alma `araclar/sunucu/zar-kapat-2026-12-08.sql` başında yazılı. Geri açılırsa [[zar-gizli]] kuralı yine geçerli.
